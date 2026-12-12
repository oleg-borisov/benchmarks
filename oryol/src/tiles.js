import * as T from 'three'

// Clip the *inside* of long static meshes, not just their (often city-sized)
// bounding sphere. Keep a single draw and original triangle order per material.
// The map and collision tests always see the original, uncut index.
function partition(mesh, index) {
  const geo = mesh.geometry
  const p = geo.attributes.position
  const ix = index.array
  const step = mesh.name === 'Рельеф' ? 16 : 9
  const buckets = new Map(),
    runs = []
  let run
  const corner = new T.Vector3()
  for (let i = 0; i < ix.length; i += 3) {
    // The first point selects a bin. All three points expand its bounds: no
    // loss on the horizon, curved spans, long triangles or concave footprints.
    const a = ix[i]
    const key = Math.floor(p.getX(a) / step) * 65536 + Math.floor(p.getZ(a) / step)
    let cell = buckets.get(key)
    if (!cell) {
      cell = { box: new T.Box3(), visible: false }
      buckets.set(key, cell)
    }
    for (let k = i; k < i + 3; k++) cell.box.expandByPoint(corner.fromBufferAttribute(p, ix[k]))
    if (cell !== run?.cell) {
      run = { cell, start: i, end: i + 3 }
      runs.push(run)
    } else run.end += 3
  }
  if (buckets.size < 3) return null
  const buffer = new T.BufferAttribute(new ix.constructor(ix.length), 1).setUsage(T.DynamicDrawUsage)
  const sector = { buffer, count: 0, bins: [...buckets.values()], runs }
  for (const bin of sector.bins) bin.box.expandByScalar(0.35)
  return sector
}

export function clipTiles() {
  const models = new WeakMap()
  const changed = []
  const seen = new WeakSet(),
    shared = new WeakSet()
  let initialized = false
  function inspect(o) {
    if (!o.isMesh) return
    if (seen.has(o.geometry)) shared.add(o.geometry)
    seen.add(o.geometry)
  }
  const frustum = new T.Frustum(),
    vp = new T.Matrix4(),
    clip = new T.Matrix4()
  function apply(o) {
    const g = o.geometry,
      ix = g.index
    if (
      // Shader-driven or camera-relative objects (especially the sky
      // dome, which follows the eye inside draw) have no fixed world AABB.
      o.material?.isShaderMaterial ||
      o.isInstancedMesh ||
      shared.has(g) ||
      !ix ||
      ix.usage !== T.StaticDrawUsage ||
      ix.count < 2700 ||
      g.groups.length ||
      g.drawRange.start ||
      g.drawRange.count < ix.count
    )
      return
    let rec = models.get(g)
    if (!rec) {
      rec = { variants: new WeakMap(), g }
      models.set(g, rec)
    }
    if (!rec.variants.has(ix)) rec.variants.set(ix, partition(o, ix))
    const sector = rec.variants.get(ix)
    if (!sector) return
    const { buffer, runs, bins } = sector
    // Evaluate the planes in this object's coordinates; the bridge is rotated,
    // the cathedral is translated, and many buildings use world coordinates.
    o.updateWorldMatrix(true, false)
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(vp, o.matrixWorld))
    let update = false,
      total = 0
    for (const cell of bins) {
      const visible = frustum.intersectsBox(cell.box)
      if (cell.visible !== visible) update = true
      cell.visible = visible
      total += +visible
    }
    if (total === bins.length) return
    if (update) {
      let out = 0
      const src = ix.array,
        dst = buffer.array
      for (const { cell, start, end } of runs)
        if (cell.visible) {
          if (end - start < 15) for (let k = start; k < end; k++) dst[out++] = src[k]
          else {
            dst.set(src.subarray(start, end), out)
            out += end - start
          }
        }
      sector.count = out
      if (out) {
        buffer.clearUpdateRanges()
        buffer.addUpdateRange(0, out)
        buffer.needsUpdate = true
      }
    }
    rec.original = ix
    rec.count = g.drawRange.count
    changed.push(rec)
    g.setIndex(buffer)
    g.setDrawRange(0, sector.count)
  }
  function restore() {
    for (const rec of changed) {
      rec.g.setIndex(rec.original)
      rec.g.setDrawRange(0, rec.count)
    }
    changed.length = 0
  }
  return {
    begin(camera, scene) {
      if (!initialized) {
        scene.traverse(inspect)
        initialized = true
      }
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    },
    apply,
    restore,
  }
}
