import * as T from 'three'

const color = new T.Color(),
  transform = new T.Object3D()
export class Faces {
  constructor() {
    this.xyz = []
    this.uv = []
    this.idx = []
    this.rgb = []
  }
  tri(a, b, c, uv, tint = 0xffffff) {
    const base = this.xyz.length / 3
    this.xyz.push(...a, ...b, ...c)
    this.uv.push(...uv)
    this.idx.push(base, base + 1, base + 2)
    color.set(tint)
    for (let i = 0; i < 3; i++) this.rgb.push(color.r, color.g, color.b)
  }
  quad(a, b, c, d, uv = [0, 0, 1, 0, 1, 1, 0, 1], tint = 0xffffff) {
    const base = this.xyz.length / 3
    this.xyz.push(...a, ...b, ...c, ...d)
    this.uv.push(...uv)
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
    color.set(tint)
    for (let i = 0; i < 4; i++) this.rgb.push(color.r, color.g, color.b)
  }
  shape(p, holes, y, tint = 0xffffff) {
    const points = [...p, ...holes.flat()]
    const v = (p) => p.map(([x, z]) => new T.Vector2(x, z))
    for (const f of T.ShapeUtils.triangulateShape(v(p), holes.map(v))) {
      const [a, b, c] = f.map((k) => [points[k][0], y, points[k][1]])
      this.tri(a, c, b, [a[0], a[2], c[0], c[2], b[0], b[2]], tint)
    }
  }
  mesh(mat, cast = true, receive = true) {
    if (!this.idx.length) return null
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    g.setIndex(this.idx)
    g.computeVertexNormals()
    const o = new T.Mesh(g, mat)
    o.castShadow = cast
    o.receiveShadow = receive
    return o
  }
  put(group, ...args) {
    const o = this.mesh(...args)
    if (o) group.add(o)
    return o
  }
}

// Reuse shape buffers and submit thousands of pieces with a handful of draws.
export class Parts {
  constructor() {
    this.parts = new Map()
  }
  add(key, x, y, z, w, h, d, tint, angle = 0, rx = 0, rz = 0) {
    let list = this.parts.get(key)
    if (!list) this.parts.set(key, (list = []))
    list.push([x, y, z, w, h, d, tint, angle, rx, rz])
  }
  box(...args) {
    this.add('box', ...args)
  }
  round(x, y, z, r, h, tint) {
    this.add('cylinder', x, y, z, r, h, r, tint)
  }
  ball(x, y, z, r, tint) {
    this.add('globe', x, y, z, r, r, r, tint)
  }
  put(parent, material, cast = true) {
    for (const [key, items] of this.parts) {
      const g =
        key === 'box'
          ? new T.BoxGeometry()
          : key === 'cylinder'
            ? new T.CylinderGeometry(1, 1, 1, 10)
            : new T.SphereGeometry(1, 10, 7)
      const mesh = new T.InstancedMesh(g, material, items.length)
      items.forEach(([x, y, z, w, h, d, c, ry, rx, rz], i) => {
        transform.position.set(x, y, z)
        transform.rotation.set(rx, ry, rz, 'YXZ')
        transform.scale.set(w, h, d)
        transform.updateMatrix()
        mesh.setMatrixAt(i, transform.matrix)
        mesh.setColorAt(i, color.set(c))
      })
      mesh.castShadow = cast
      mesh.receiveShadow = true
      mesh.computeBoundingSphere()
      parent.add(mesh)
    }
  }
}

export function paint(width, height, fn, linear = false) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  fn(c.getContext('2d'), width, height)
  const texture = new T.CanvasTexture(c)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.anisotropy = 4
  if (!linear) texture.colorSpace = T.SRGBColorSpace
  return texture
}

export async function materials(onProgress) {
  const urls = {
    cobble: 'cobblestone_03',
    normal: 'cobblestone_03-nor_gl',
    rough: 'cobblestone_03-rough',
    roadNormal: 'asphalt_02-nor_gl',
    roadRough: 'asphalt_02-rough',
    wallNormal: 'plastered_wall_02-nor_gl',
    wallRough: 'plastered_wall_02-rough',
    brickNormal: 'brick_wall_02-nor_gl',
    brickRough: 'brick_wall_02-rough',
    stone: 'concrete_pavers_02',
    road: 'asphalt_02',
    brick: 'brick_wall_02',
    path: 'brick_pavement_03',
    grass: 'leafy_grass',
    soil: 'grass_ground',
    wall: 'plastered_wall_02',
    sky: 'sky',
    daySky: 'day-sky',
  }
  const textures = {}
  const loader = new T.TextureLoader()
  let done = 0
  await Promise.all(
    Object.entries(urls).map(async ([key, name]) => {
      const t = await loader.loadAsync('./m/' + name + '.webp')
      if (!/(normal|rough)$/i.test(key)) t.colorSpace = T.SRGBColorSpace
      if (key === 'sky' || key === 'daySky') t.mapping = T.EquirectangularReflectionMapping
      else {
        t.wrapS = t.wrapT = T.RepeatWrapping
        t.anisotropy = key === 'normal' ? 2 : 4
      }
      textures[key] = t
      onProgress(++done / Object.keys(urls).length)
    }),
  )
  return textures
}
