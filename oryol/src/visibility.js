import * as T from 'three'

// Shared world-coordinate static batches. Keep one call per original material;
// repack only the index or instance prefix when a 3 m / ~5° sector changes.
// Conservatively include the rear fringe for local shadows and mirrors.
export function visibility() {
  const batches = []
  function add(mesh, reach, cell = 32) {
    if (!mesh) return
    const bins = new Map(),
      g = mesh.geometry,
      attr = g.attributes.position
    const instanced = !!mesh.isInstancedMesh
    if (!instanced && !g.index) return
    const src = instanced ? mesh.instanceMatrix.array.slice() : g.index.array.slice()
    const colors = instanced && mesh.instanceColor ? mesh.instanceColor.array.slice() : null
    const n = instanced ? mesh.count : g.index.count / 3
    for (let i = 0; i < n; i++) {
      const j = instanced ? i * 16 : 3 * src[i * 3]
      const x = instanced ? src[j + 12] : attr.array[j]
      const z = instanced ? src[j + 14] : attr.array[j + 2]
      const ix = Math.floor(x / cell),
        iz = Math.floor(z / cell),
        key = ix + iz * 10000
      let bin = bins.get(key)
      if (!bin) {
        bin = { x: (ix + 0.5) * cell, z: (iz + 0.5) * cell, radius: cell * 0.72, ranges: [], on: null }
        bins.set(key, bin)
      }
      const last = bin.ranges.at(-1)
      if (last && last[1] === i) last[1]++
      else bin.ranges.push([i, i + 1])
      if (instanced) {
        bin.radius = Math.max(
          bin.radius,
          Math.hypot(bin.x - x, bin.z - z) + Math.hypot(src[j], src[j + 2], src[j + 8], src[j + 10]),
        )
      } else {
        for (let l = 0; l < 3; l++) {
          const k = 3 * src[i * 3 + l]
          bin.radius = Math.max(bin.radius, Math.hypot(bin.x - attr.array[k], bin.z - attr.array[k + 2]))
        }
      }
    }
    const data = instanced ? mesh.instanceMatrix : g.index
    data.setUsage(T.DynamicDrawUsage)
    if (colors) mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    batches.push({ mesh, reach, bins: [...bins.values()], src, colors, data, instanced })
  }
  function within(group, reach, cell) {
    group.traverse((o) => {
      if (o.isMesh) add(o, reach, cell)
    })
  }
  let lastX = Infinity,
    lastZ = Infinity,
    lastYaw = Infinity,
    lastQ = '',
    lastA = 0
  function update(camera, quality, moving, force) {
    const { x, z } = camera.position,
      yaw = camera.rotation.y
    const key = quality + (moving ? '*' : '')
    if (
      !force &&
      lastQ === key &&
      Math.abs(lastX - x) < 3 &&
      Math.abs(lastZ - z) < 3 &&
      Math.abs(yaw - lastYaw) < 0.085 &&
      lastA === camera.aspect
    )
      return
    lastX = x
    lastZ = z
    lastYaw = yaw
    lastQ = key
    lastA = camera.aspect
    const fx = -Math.sin(yaw),
      fz = -Math.cos(yaw)
    const grade = quality === 'low' ? 0 : quality === 'balanced' ? 1 : 2
    const spread = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect)
    const cos = Math.cos(Math.min(Math.PI * 0.5, spread + 0.31 + Math.abs(camera.rotation.x) * 0.5))
    const rear = grade === 0 ? 48 : grade === 1 ? 80 : 155
    for (const { mesh, reach, bins, src, colors, data, instanced } of batches) {
      let changed = false
      const far = reach[grade]
      for (const b of bins) {
        const dx = b.x - x,
          dz = b.z - z,
          d = Math.hypot(dx, dz)
        const on = d < far + b.radius && (d < rear + b.radius || dx * fx + dz * fz > d * cos - b.radius - 8)
        if (on !== b.on) {
          changed = true
          b.on = on
        }
      }
      if (!changed) continue
      const stride = instanced ? 16 : 3
      let pos = 0
      for (const b of bins)
        if (b.on)
          for (const [a, end] of b.ranges) {
            data.array.set(src.subarray(a * stride, end * stride), pos * stride)
            if (colors) mesh.instanceColor.array.set(colors.subarray(a * 3, end * 3), pos * 3)
            pos += end - a
          }
      mesh.visible = pos > 0
      if (instanced) mesh.count = pos
      else mesh.geometry.setDrawRange(0, pos * 3)
      if (pos === 0) continue
      data.clearUpdateRanges()
      data.addUpdateRange(0, pos * stride)
      data.needsUpdate = true
      if (colors) {
        mesh.instanceColor.clearUpdateRanges()
        mesh.instanceColor.addUpdateRange(0, pos * 3)
        mesh.instanceColor.needsUpdate = true
      }
    }
  }
  return { add, within, update }
}

// Only during fast movement, collapse the generic opaque PBR program to a
// diffuse programme. Keep the albedo, shadows, fog, vertex tint, night lights,
// double-sided cutouts and the terrain's land-mask hook. Custom glass, foliage,
// water and monument shaders are not rewritten. Never mutate the source
// material, even briefly: the dusk/lighting controllers keep references to it.
export function previewLighting(scene) {
  const quick = new WeakMap()
  const changed = [],
    original = []
  function make(src) {
    const m = new T.MeshLambertMaterial({
      color: src.color,
      side: src.side,
      vertexColors: src.vertexColors,
      alphaTest: src.alphaTest,
      map: src.map,
      alphaMap: src.alphaMap,
      emissiveMap: src.emissiveMap,
      fog: src.fog,
      shadowSide: src.shadowSide,
      depthWrite: src.depthWrite,
      polygonOffset: src.polygonOffset,
      polygonOffsetFactor: src.polygonOffsetFactor,
      polygonOffsetUnits: src.polygonOffsetUnits,
    })
    m.onBeforeCompile = src.onBeforeCompile
    quick.set(src, m)
    return m
  }
  function apply(obj) {
    if (!obj.isMesh) return
    const src = obj.material
    if (
      !src.isMeshStandardMaterial ||
      src.transparent ||
      src.metalness > 0.38 ||
      (src.onBeforeCompile !== T.Material.prototype.onBeforeCompile && !src.userData.terrain)
    )
      return
    const mat = quick.get(src) || make(src)
    mat.emissive.copy(src.emissive)
    mat.emissiveIntensity = src.emissiveIntensity
    mat.color.copy(src.color).multiplyScalar(1.13)
    changed.push(obj)
    original.push(src)
    obj.material = mat
  }
  return (enable, draw) => {
    if (!enable) return draw()
    scene.traverseVisible(apply)
    try {
      return draw()
    } finally {
      for (let i = 0; i < changed.length; i++) changed[i].material = original[i]
      changed.length = original.length = 0
    }
  }
}
