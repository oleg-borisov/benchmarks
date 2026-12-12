import * as T from 'three'

// Coordinates come from the local OSM extract. The volumes are studies of
// the sites, not scans of the sculptures. See docs/places.md.
const TAU = Math.PI * 2
const v = (x, y, z) => new T.Vector3(x, y, z)
const iron = 0x3e403d,
  granite = 0x797470,
  bronze = 0x49453a,
  gold = 0xd7ae58

function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}

function grain() {
  const rand = random(410)
  const data = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < data.length; i += 4) {
    const x = (i / 4) % 256,
      y = Math.floor(i / 1024)
    const vein = Math.sin((TAU * x) / 64 + 2.5 * Math.cos((TAU * y) / 128))
    const p = Math.min(255, 221 + 4 * vein + 46 * rand() - 76 * rand() ** 7)
    data.set([p, p, p, 255], i)
  }
  const tex = new T.DataTexture(data, 256, 256)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

// Keep each site independently cullable; merge the stonework, foliage and
// relief details by material rather than submitting one draw per component.
class Site {
  constructor(node, ground, angle, materials) {
    const [x, z] = node.p
    this.group = new T.Group()
    this.group.position.set(x, ground(x, z), z)
    this.group.rotation.y = angle
    this.group.name = node.t.name || 'Сухой фонтан'
    this.group.userData.osm = node.id
    this.materials = materials
    this.batches = new Map()
    this.drops = []
    this.rand = random(Number(node.id.slice(1)))
    this.y = (u, w) =>
      ground(x + u * Math.cos(angle) + w * Math.sin(angle), z - u * Math.sin(angle) + w * Math.cos(angle)) -
      this.group.position.y
  }
  batch(type) {
    if (!this.batches.has(type)) {
      this.batches.set(type, { position: [], normal: [], uv: [], color: [], index: [] })
    }
    return this.batches.get(type)
  }
  panel(a, b, c, d, color, type = 'stone') {
    const dest = this.batch(type),
      i = dest.position.length / 3
    const n = new T.Vector3().subVectors(b, a).cross(new T.Vector3().subVectors(c, a)).normalize()
    const tint = new T.Color(color)
    for (const p of [a, b, c, d]) {
      dest.position.push(p.x, p.y, p.z)
      dest.normal.push(n.x, n.y, n.z)
      const shade = type === 'plant' && p === a ? 0.34 : 1
      dest.color.push(tint.r * shade, tint.g * shade, tint.b * shade)
    }
    dest.uv.push(0, 0, 1, 0, 1, 1, 0, 1)
    dest.index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  add(g, color, type = 'stone') {
    const b = this.batch(type)
    const offset = b.position.length / 3
    const c = new T.Color(color)
    const { position, normal, uv } = g.attributes
    for (let j = 0; j < position.count; j++) {
      b.position.push(position.getX(j), position.getY(j), position.getZ(j))
      b.normal.push(normal.getX(j), normal.getY(j), normal.getZ(j))
      b.uv.push(uv.getX(j), uv.getY(j))
      b.color.push(c.r, c.g, c.b)
    }
    const n = g.index ? g.index.count : position.count
    for (let j = 0; j < n; j++) b.index.push(offset + (g.index ? g.index.getX(j) : j))
    g.dispose()
  }
  box(x, y, z, w, h, d, color, type, angle = 0) {
    this.add(new T.BoxGeometry(w, h, d).rotateY(angle).translate(x, y, z), color, type)
  }
  ring(x, y, z, r, h, color, type, rt = r, n = 48) {
    this.add(new T.CylinderGeometry(rt, r, h, n).translate(x, y, z), color, type)
  }
  oval(x, y, z, w, h, d, color, type, tilt = 0) {
    this.add(new T.SphereGeometry(1, 16, 10).scale(w, h, d).rotateZ(tilt).translate(x, y, z), color, type)
  }
  curve(points, r, color, type, n = 14) {
    const spline = new T.CatmullRomCurve3(points.map((p) => v(...p)))
    this.add(new T.TubeGeometry(spline, n, r, 6), color, type)
  }
  strip(a, b, y, h, w, tint, type) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1]
    this.box(
      (a[0] + b[0]) / 2,
      y,
      (a[1] + b[1]) / 2,
      Math.hypot(dx, dz) + 0.025,
      h,
      w,
      tint,
      type,
      -Math.atan2(dz, dx),
    )
  }
  // Cross-sections are [x, y, z, radiusX, radiusZ]. The seam is shared.
  loft(rows, color, type, folds = 0) {
    const n = 24,
      p = [],
      uv = [],
      idx = []
    for (let i = 0; i < rows.length; i++) {
      const [x, y, z, rx, rz] = rows[i]
      for (let j = 0; j < n; j++) {
        const a = (j * TAU) / n,
          d = 1 + folds * Math.sin(a * 7 + i * 0.38)
        p.push(x + rx * Math.sin(a) * d, y, z + rz * Math.cos(a) * d)
        uv.push(j / n, i / (rows.length - 1))
        if (i) {
          const b = i * n + j,
            c = i * n + ((j + 1) % n)
          idx.push(b - n, c - n, b, c - n, c, b)
        }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    this.add(g, color, type)
  }
  finish() {
    for (const [type, b] of this.batches) {
      const g = new T.BufferGeometry()
      for (const key of ['position', 'normal', 'uv', 'color']) {
        g.setAttribute(key, new T.Float32BufferAttribute(b[key], key === 'uv' ? 2 : 3))
      }
      g.setIndex(b.index)
      const mesh = new T.Mesh(g, this.materials[type])
      mesh.name = this.group.name + ' · ' + type
      mesh.castShadow = type !== 'jet' && type !== 'water'
      mesh.receiveShadow = true
      this.group.add(mesh)
    }
    if (this.drops.length) {
      const g = new T.BufferGeometry()
      const packed = new T.InterleavedBuffer(new Float32Array(this.drops), 7)
      g.setAttribute('position', new T.InterleavedBufferAttribute(packed, 3, 0))
      g.setAttribute('trajectory', new T.InterleavedBufferAttribute(packed, 4, 3))
      g.computeBoundingSphere()
      g.boundingSphere.radius += 5
      const mist = new T.Points(g, this.materials.mist)
      mist.name = this.group.name + ' · брызги'
      this.group.add(mist)
    }
    return this.group
  }
}

function stones(s, rows) {
  for (const [lo, hi, w, d, c] of rows) {
    s.box(0, (lo + hi) / 2, 0, w, hi - lo, d, c)
  }
}

function blooms(s, x, y, z, tint, size = 1) {
  const h = size * (0.14 + s.rand() * 0.115),
    base = v(x, y, z)
  const head = v(x + 0.06 * (s.rand() - 0.5), y + h, z + 0.06 * (s.rand() - 0.5))
  const dx = 0.007 * size
  s.panel(base, v(x + dx, y, z), v(head.x + dx, head.y, head.z), head, 0x46602b, 'plant')
  for (let j = 0; j < 11; j++) {
    const a = j * 2.4 + s.rand() * 0.4,
      u = Math.cos(a),
      w = Math.sin(a)
    const l = size * (0.05 + 0.116 * s.rand()),
      r = l * 0.306
    const mid = base
      .clone()
      .lerp(head, 0.18 + 0.052 * j)
      .add(v(l * 0.53 * u, 0.015, l * 0.53 * w))
    const tip = mid.clone().add(v(l * 0.47 * u, 0.025 + 0.04 * (s.rand() - 0.65), l * 0.47 * w))
    const side = v(w * r, 0.013, -u * r)
    s.panel(
      base,
      mid.clone().add(side),
      tip,
      mid.clone().sub(side),
      s.rand() > 0.5 ? 0x64792a : 0x364d20,
      'plant',
    )
  }
  for (let j = 0; j < 6; j++) {
    const a = (j * TAU) / 6 + 0.22 * s.rand(),
      u = Math.cos(a),
      w = Math.sin(a)
    const l = size * (0.04 + 0.026 * s.rand())
    const mid = head.clone().add(v(l * 0.56 * u, 0.024, l * 0.56 * w))
    const side = v(w * l * 0.36, 0.009, -u * l * 0.36)
    const tip = head.clone().add(v(l * u, 0.021 + 0.029 * s.rand(), l * w))
    s.panel(head, mid.clone().add(side), tip, mid.clone().sub(side), tint, 'plant')
  }
}

// The two standing sculptures are immobile silhouettes. Their faces and
// reliefs are deliberately abstract rather than copies of portrait statues.
function standing(s, y, scale, coat) {
  const row = (list) =>
    s.loft(
      list.map(([x, h, z, w, d]) => [x * scale, y + h * scale, z * scale, w * scale, d * scale]),
      bronze,
      'metal',
      0.059,
    )
  const oval = (x, h, z, w, d, l) =>
    s.oval(x * scale, y + h * scale, z * scale, w * scale, d * scale, l * scale, bronze, 'metal')
  const trim = (points, width) =>
    s.curve(
      points.map(([x, h, z]) => [x * scale, y + h * scale, z * scale]),
      width * scale,
      0x595043,
      'metal',
    )
  for (const k of [-1, 1]) {
    const step = k * 0.038
    oval(k * 0.069, 0.026, 0.029 + step, 0.04, 0.027, 0.087)
    row([
      [k * 0.071, 0.03, step, 0.042, 0.04],
      [k * 0.07, 0.065, step, 0.051, 0.059],
      [k * 0.061, 0.19, step, 0.04, 0.049],
      [k * 0.061, 0.265, step + 0.02, 0.044, 0.052],
      [k * 0.058, 0.411, 0.0, 0.057, 0.065],
      [k * 0.051, 0.54, 0, 0.06, 0.076],
    ])
  }
  const hem = coat ? 0.227 : 0.444
  row([
    [0, hem, -0.018, 0.003, 0.003],
    [0, hem, -0.018, 0.143, 0.098],
    [0, hem + 0.063, -0.019, 0.147, 0.099],
    [0, 0.6, -0.008, 0.112, 0.085],
    [-0.005, 0.727, -0.004, 0.124, 0.085],
    [-0.008, 0.804, -0.005, 0.136, 0.073],
    [-0.01, 0.84, -0.003, 0.06, 0.058],
    [-0.01, 0.872, 0.004, 0.038, 0.044],
  ])
  row([
    [-0.011, 0.841, 0.016, 0.034, 0.032],
    [-0.011, 0.868, 0.028, 0.039, 0.048],
    [-0.01, 0.911, 0.021, 0.055, 0.061],
    [-0.01, 0.956, 0.015, 0.053, 0.061],
    [-0.01, 0.987, 0.01, 0.035, 0.044],
    [-0.01, 0.999, 0.01, 0.005, 0.006],
  ])
  for (const k of [-1, 1]) {
    trim(
      [
        [k * 0.042, 0.84, 0.047],
        [k * 0.063, 0.779, 0.067],
        [k * 0.009, 0.678, 0.088],
      ],
      0.008,
    )
    const arm = coat
      ? [
          [k * 0.097, 0.789, 0.004],
          [k * 0.14, 0.735, 0.003],
          [k * 0.152, 0.657, 0.07],
          [k * 0.068, 0.661 + k * 0.021, 0.103],
          [-k * 0.051, 0.683 + k * 0.043, 0.102],
        ]
      : k < 0
        ? [
            [-0.11, 0.784, 0.002],
            [-0.161, 0.765, 0.015],
            [-0.239, 0.717, 0.065],
            [-0.314, 0.698, 0.122],
          ]
        : [
            [0.105, 0.785, 0.004],
            [0.151, 0.72, 0.022],
            [0.153, 0.68, 0.054],
            [0.103, 0.732, 0.092],
            [0.079, 0.784, 0.093],
          ]
    s.curve(
      arm.map(([x, h, z]) => [x * scale, y + h * scale, z * scale]),
      0.041 * scale,
      bronze,
      'metal',
      18,
    )
    const [x, h, z] = arm.at(-1)
    oval(x, h, z + 0.014, 0.031, 0.025, 0.049)
  }
}

function square(s) {
  // This bed is aligned with the square's diagonal axes, OSM w1132946123.
  const h = 1.12
  s.box(0, 0.08, 0, 11.84, 0.25, 11.84, 0x787777)
  const bed = new T.CylinderGeometry(3.5, 8.13, h, 4).rotateY(Math.PI / 4).translate(0, h * 0.5 + 0.18, 0)
  s.add(bed, 0x484128)
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2
    for (let i = 0; i < 116; i++) {
      const t = (i % 58) / 58
      const w = 5.68 - 3.23 * t,
        u = (i < 58 ? 1 : -1) * (w * (1 - 2 * t) + s.rand() * 0.1)
      const x = u * Math.cos(a) + w * Math.sin(a)
      const z = w * Math.cos(a) - u * Math.sin(a)
      blooms(s, x, 0.229 + 1.09 * t, z, s.rand() > 0.24 ? 0xf4eee2 : 0xdda335, 1.14)
    }
  }
  stones(s, [
    [1.24, 1.51, 4.52, 4.52, 0x787774],
    [1.5, 1.69, 3.54, 3.54, 0x454947],
    [1.67, 1.83, 3.18, 3.18, 0x2d312d],
    [1.82, 1.95, 2.96, 2.96, 0x626765],
    [1.94, 4.47, 2.77, 2.77, 0x777776],
    [4.46, 5.63, 2.81, 2.81, iron],
    [5.61, 6.16, 2.77, 2.77, 0x8c8a83],
    [6.15, 6.41, 2.28, 2.28, granite],
    [6.4, 6.53, 1.89, 1.79, bronze],
  ])
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2
    for (let j = 0; j < 11; j++) {
      const x = (j - 5) * 0.241
      const point = (u, y, z) => [u * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - u * Math.sin(a)]
      const [px, py, pz] = point(x, 5.05, 1.425)
      s.box(px, py, pz, 0.231, 0.91, 0.062, 0x504d43, 'metal', a)
      s.curve(
        [
          point(x - 0.103, 4.65, 1.48),
          point(x + 0.059, 4.96, 1.5),
          point(x - 0.068, 5.31, 1.51),
          point(x + 0.085, 5.48, 1.47),
        ],
        0.041,
        0x665d4c,
        'metal',
        9,
      )
    }
  }
  standing(s, 6.51, 4.14, false)
}

function writer(s) {
  stones(s, [
    [-0.68, 0.39, 3.51, 3.33, 0x80766b],
    [0.38, 0.62, 3.19, 3.01, 0x756e66],
    [0.6, 0.77, 2.73, 2.55, 0x59534c],
    [0.76, 0.83, 2.46, 2.29, bronze],
    [3.03, 3.19, 2.12, 1.99, iron],
    [3.17, 3.32, 2.32, 2.23, 0x62594d],
    [3.31, 3.52, 2.02, 1.95, bronze],
  ])
  s.add(
    new T.CylinderGeometry(1.38, 1.73, 2.23, 4).rotateY(Math.PI / 4).translate(0, 1.93, 0),
    0x594e43,
    'metal',
  )
  const plaque = lettering(s, ['БУНИНУ', 'ИВАНУ АЛЕКСЕЕВИЧУ'], 1.48, 0.33, 2.53, 1.044, 0xb09768)
  if (plaque) plaque.rotation.x = -0.111
  for (let j = 0; j < 24; j++) {
    const a = (TAU * j) / 24
    s.oval(0.61 * Math.cos(a), 3.559, 0.54 * Math.sin(a), 0.132, 0.081, 0.088, 0x776947, 'metal', a)
  }
  standing(s, 3.55, 3.05, true)
}

function lettering(s, lines, width, height, y, z, color) {
  if (typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = Math.max(100, Math.round((768 * height) / width))
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const h = canvas.height / lines.length
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold ' + Math.floor(h * 0.8) + 'px Georgia, serif'
  lines.forEach((text, i) => ctx.fillText(text, 384, h * (i + 0.5), 750))
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  const mat = new T.MeshStandardMaterial({ color, map, alphaTest: 0.39, roughness: 0.48 })
  const label = new T.Mesh(new T.PlaneGeometry(width, height), mat)
  label.position.set(0, y, z)
  label.receiveShadow = true
  s.group.add(label)
  return label
}

function stele(s) {
  const w = 3.2,
    d = 1.46
  stones(s, [
    [-0.25, 0.23, 5.28, 3.79, 0x777069],
    [0.22, 0.38, 4.74, 3.23, 0xb6ac9c],
    [0.37, 0.57, 3.68, 1.94, 0x89857e],
    [0.56, 26.98, w - 0.04, d - 0.04, 0x665f58],
  ])
  const h = (27 - 0.55) / 23
  for (let i = 0; i < 23; i++) {
    const y = 0.55 + h * (i + 0.5)
    for (let j = 0; j < 4; j++) {
      const tint = new T.Color(0xb9afa4).multiplyScalar(0.89 + s.rand() * 0.19)
      s.box(((j - 1.5) * w) / 4, y, 0, w / 4 - 0.014, h - 0.017, d, tint)
    }
  }
  // Two long loops on the Orlik side. The reverse bears a stylised gilt
  // badge and only the anniversary dates, not a fictional chronology.
  s.curve(
    [
      [-0.33, 9.12, -0.817],
      [0.86, 16.3, -0.817],
      [0.94, 23.5, -0.817],
      [0.54, 25.39, -0.817],
      [0.01, 24.13, -0.817],
      [-0.55, 19.22, -0.817],
    ],
    0.081,
    gold,
    'metal',
    72,
  )
  s.curve(
    [
      [-0.55, 19.22, -0.817],
      [-0.88, 22.09, -0.817],
      [-0.61, 23.31, -0.817],
      [0.0, 22.74, -0.817],
      [0.82, 18.3, -0.817],
    ],
    0.065,
    gold,
    'metal',
    56,
  )
  s.box(0, 22.14, 0.774, 1.49, 1.86, 0.095, 0x645346, 'metal')
  s.box(0, 21.85, 0.867, 0.89, 0.75, 0.115, gold, 'metal')
  for (let k = -1; k <= 1; k++) {
    s.box(k * 0.31, 22.27, 0.894, 0.185, 0.27, 0.12, gold, 'metal')
    s.curve(
      [
        [0, 22.5, 0.882],
        [k * 0.27, 22.71, 0.89],
        [k * 0.56, 22.57, 0.9],
      ],
      0.049,
      gold,
      'metal',
    )
  }
  lettering(s, ['1566', '1966'], 1.79, 1.84, 12.35, 0.741, 0x575250)
}

function foundation(s) {
  const r = 3.46
  // Follow the hillside along the entire edge, not just at the marker.
  const border = (a) => s.y(r * Math.cos(a), r * Math.sin(a)) + 0.154
  const radial = (a, dist, y) => v(Math.cos(a) * dist, y, Math.sin(a) * dist)
  for (let i = 0; i < 64; i++) {
    const a = (i * TAU) / 64,
      b = ((i + 1) * TAU) / 64
    const top = (t) => radial(t, r + 0.096, border(t))
    const bottom = (t) => radial(t, r + 0.096, border(t) - 0.29)
    const inner = (t) => radial(t, r, border(t))
    const near = (t) => radial(t, 1.11, 1.1)
    s.panel(bottom(b), bottom(a), top(a), top(b), 0x837b70)
    s.panel(inner(b), top(b), top(a), inner(a), 0xbcb2a7)
    s.panel(near(b), inner(b), inner(a), near(a), 0x384325)
  }
  s.ring(0, 0.95, 0, 1.11, 0.31, 0x3f4328)
  for (let i = 0; i < 610; i++) {
    const a = s.rand() * TAU,
      dist = 1.17 + s.rand() * 2.23
    const y = 1.1 + ((border(a) - 1.1) * (dist - 1.11)) / (r - 1.11)
    blooms(s, Math.cos(a) * dist, y - 0.014, Math.sin(a) * dist, s.rand() > 0.18 ? 0xb82c1a : 0xee5031, 1.55)
  }
  const boulder = new T.IcosahedronGeometry(1, 5)
  const p = boulder.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const noise = 0.076 * Math.sin(x * 7 + y * 4) * Math.cos(z * 8) + 0.04 * Math.sin(x * 19 - z * 14)
    p.setXYZ(
      i,
      1.26 * x * (1 - 0.21 * y + noise) - 0.1 * y,
      1.74 + 1.02 * (y + noise - 0.11 * x),
      Math.min(0.647, z * (1 + noise - 0.16 * y)),
    )
  }
  boulder.computeVertexNormals()
  s.add(boulder, 0x696565)
  s.box(0, 1.94, 0.646, 1.32, 0.56, 0.035, 0x4c4946)
  lettering(
    s,
    ['ЗДЕСЬ', 'В 1566 ГОДУ', 'БЫЛА ЗАЛОЖЕНА', 'ОРЛОВСКАЯ КРЕПОСТЬ'],
    1.215,
    0.495,
    1.94,
    0.667,
    0xe3d6c1,
  )
}

// All jets share the same shader. uv.x is progress along the arc and uv.y
// stores the pavement / basin level, so movement never detaches a nozzle.
function stream(s, x, z, y, height, dx, dz, radius) {
  const points = []
  for (let i = 0; i <= 16; i++) {
    const t = i / 16
    points.push(v(x + dx * t, y + 4 * height * t * (1 - t), z + dz * t))
  }
  const g = new T.TubeGeometry(new T.CatmullRomCurve3(points), 26, radius, 5)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, y)
  s.add(g, 0xd5f5ff, 'jet')
  for (let i = 0; i < 28; i++) {
    const variance = 0.16 + 0.28 * s.rand()
    s.drops.push(
      x,
      y,
      z,
      dx + (s.rand() - 0.5) * variance,
      dz + (s.rand() - 0.5) * variance,
      height * (0.72 + 0.27 * s.rand()),
      s.rand(),
    )
  }
}

function dryFountain(s) {
  s.ring(0, -0.046, 0, 5.78, 0.19, 0xb5ab9a, 'stone', 5.78, 96)
  s.ring(0, 0.051, 0, 4.67, 0.019, 0x696362, 'stone', 4.67, 96)
  s.ring(0, 0.063, 0, 3.87, 0.016, 0x455158, 'water', 3.87, 96)
  for (let i = -10; i <= 10; i++) {
    const x = 0.36 * i,
      span = Math.sqrt(3.87 ** 2 - x * x) * 2
    s.box(x, 0.072, 0, 0.012, 0.003, span, 0x26373e, 'water')
    s.box(0, 0.072, x, span, 0.003, 0.012, 0x26373e, 'water')
  }
  for (let i = 0; i < 96; i++) {
    const a = (i * TAU) / 96,
      u = Math.cos(a),
      w = Math.sin(a)
    s.strip([u * 4.74, w * 4.74], [u * 5.73, w * 5.73], 0.048, 0.008, 0.014, 0x6d6761)
    s.box(u * 3.93, 0.064, w * 3.93, 0.224, 0.015, 0.069, iron, 'metal', -a + Math.PI / 2)
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16
    const x = 2.71 * Math.cos(a),
      z = 2.71 * Math.sin(a)
    s.ring(x, 0.073, z, 0.136, 0.013, 0xb7b9b3, 'metal', 0.136, 20)
    s.ring(x, 0.082, z, 0.061, 0.012, 0x333739, 'metal', 0.061, 16)
    stream(s, x, z, 0.082, 1.55 + s.rand() * 1.05, -0.74 * x, -0.74 * z, 0.019)
    stream(s, x, z, 0.079, 1.48 + s.rand() * 0.93, -0.73 * x, -0.72 * z, 0.009)
  }
  for (let i = 0; i < 21; i++) {
    const a = i * 2.4,
      r = 0.11 + i * 0.027,
      x = r * Math.cos(a),
      z = r * Math.sin(a)
    stream(s, x, z, 0.076, 2.9 + s.rand() * 1.2 - r, x * 0.41 + 0.15, z * 0.61, 0.016 + 0.012 * s.rand())
  }
}

function horses(s, basin) {
  if (!basin) return
  const { x, z } = s.group.position
  const p = basin.p.map(([u, w]) => [u - x, w - z])
  const shape = new T.Shape(p.map(([u, w]) => new T.Vector2(u, -w)))
  s.add(new T.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, 0.381, 0), 0x6e9495, 'water')
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length]
    s.strip(a, b, 0.137, 0.61, 0.41, 0x89887e)
    s.strip(a, b, 0.47, 0.12, 0.52, 0xd4cbb9)
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]))
    for (let j = 0; j < n; j++) {
      const t = j / n
      s.box(
        a[0] + (b[0] - a[0]) * t,
        0.527,
        a[1] + (b[1] - a[1]) * t,
        0.014,
        0.009,
        0.516,
        0x928879,
        'stone',
        -Math.atan2(b[1] - a[1], b[0] - a[0]),
      )
    }
  }
  // Two very simplified, differently posed ceramic silhouettes.
  for (const raised of [false, true]) {
    const form = new T.Shape()
    form.moveTo(-0.77, 0.31)
    form.lineTo(-0.77, 1.22)
    form.bezierCurveTo(-0.61, 1.44, 0.37, 1.25, 0.48, 0.91)
    form.lineTo(0.36, 0.31)
    form.lineTo(1.11, 0.31)
    form.bezierCurveTo(1.3, 1.38, 1.27, 1.86, 0.75, 1.97)
    form.quadraticCurveTo(-0.1, 1.89, -0.77, 2.13)
    if (raised) {
      form.bezierCurveTo(-0.56, 2.71, -0.81, 3.13, -1.03, 3.27)
      form.lineTo(-1.04, 3.52)
      form.lineTo(-1.19, 3.35)
      form.lineTo(-1.91, 3.33)
      form.lineTo(-1.89, 3.14)
      form.lineTo(-1.33, 3.01)
      form.bezierCurveTo(-1.49, 2.64, -1.4, 2.19, -1.28, 1.76)
    } else {
      form.bezierCurveTo(-1.42, 2.15, -1.83, 1.13, -1.96, 0.68)
      form.lineTo(-1.81, 0.42)
      form.lineTo(-1.66, 0.47)
      form.bezierCurveTo(-1.55, 0.92, -1.25, 1.49, -1.17, 1.48)
    }
    form.lineTo(-1.12, 0.31)
    form.closePath()
    const g = new T.ExtrudeGeometry(form, {
      depth: 0.34,
      bevelThickness: 0.06,
      bevelSize: 0.055,
      bevelSegments: 3,
      curveSegments: 16,
    })
    g.translate(0, 0, -0.17)
    if (raised) g.rotateY(Math.PI)
    s.add(g.translate(0, 0, raised ? -0.39 : 0.34), raised ? 0xf8f5e9 : 0xb9dbdb)
  }
  // Cobalt edging and inset pieces suggest the mosaic, not a traced mural.
  for (const dz of [0.106, 0.574]) {
    for (const offset of [0, 0.16]) {
      s.curve(
        [
          [-1.79, 0.66, dz],
          [-1.49, 1.36, dz],
          [-0.94, 1.9 - offset, dz],
          [-0.08, 1.62 - offset, dz],
          [0.39, 1.84 - offset, dz],
          [0.94, 1.57 - offset, dz],
          [0.96, 0.6, dz],
        ],
        0.033,
        0x315678,
        'stone',
        37,
      )
    }
    for (let i = 0; i < 30; i++) {
      const x = -1.02 + i * 0.065
      s.box(x, 1.6 + 0.089 * Math.cos(i * 0.47), dz, 0.045, 0.053, 0.025, 0x48748b)
    }
  }
  for (let i = 0; i < 17; i++) {
    const a = (i * TAU) / 17
    const u = -4.81 + Math.cos(a) * 2.61,
      w = 0.71 + Math.sin(a) * 2.16
    for (let k = 0; k < 4; k++) {
      stream(
        s,
        u + s.rand() * 0.15,
        w + s.rand() * 0.15,
        0.38,
        0.32 + 0.47 * s.rand(),
        s.rand() * 0.42 - 0.23,
        s.rand() * 0.36 - 0.19,
        0.013 + s.rand() * 0.02,
      )
    }
  }
}

function waterJets(clock) {
  const mat = new T.MeshPhongMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    opacity: 0.63,
    emissive: 0x546a6e,
    specular: 0xffffff,
    shininess: 74,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFlow = clock
    shader.vertexShader =
      'uniform float uFlow; varying float vGlint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
       float wave = uFlow * 1.7 + position.x * .23 - position.z * .37;
       float height = max(0., position.y - uv.y);
       transformed.y -= height * (.15 + .145 * sin(wave));
       transformed.x += height * .013 * sin(uFlow * 3.1 + uv.x * 17.);
       vGlint = uv.x * 49. - uFlow * 8.;`,
      )
    shader.fragmentShader =
      'varying float vGlint;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.a *= .72 + .26 * sin(vGlint);',
      )
  }
  return mat
}

function droplets(clock) {
  const mat = new T.PointsMaterial({
    size: 0.023,
    color: 0xf1fbff,
    transparent: true,
    opacity: 0.63,
    depthWrite: false,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFlow = clock
    shader.vertexShader =
      'uniform float uFlow; attribute vec4 trajectory;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
       float t = fract(trajectory.w + uFlow * (1.21 - .12 * trajectory.z));
       transformed.xz += trajectory.xy * t;
       transformed.y += 4. * t * (1. - t) * trajectory.z;`,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.a *= 1.0 - smoothstep(.3,.5,length(gl_PointCoord-vec2(.5)));',
    )
  }
  return mat
}

/** Return the static sites in OSM space, plus collision circles [x, z, r]. */
export function buildPlaces(map, ground) {
  const group = new T.Group()
  group.name = 'Орёл · памятные места и фонтаны'
  const obstacles = (group.userData.obstacles = [])
  const nodes = new Map(map.points.map((n) => [n.id, n]))
  const clock = { value: 0 }
  const mapStone = grain()
  const materials = {
    stone: new T.MeshStandardMaterial({
      vertexColors: true,
      map: mapStone,
      bumpMap: mapStone,
      bumpScale: 0.011,
      roughness: 0.69,
    }),
    metal: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0.38 }),
    water: new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.16,
      metalness: 0.28,
      bumpMap: mapStone,
      bumpScale: 0.024,
    }),
    plant: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide }),
    mist: droplets(clock),
    jet: waterJets(clock),
  }
  function site(id, yaw, radius, build) {
    const node = nodes.get(id)
    if (!node) return
    const s = new Site(node, ground, yaw, materials)
    build(s)
    group.add(s.finish())
    if (radius) obstacles.push([...node.p, radius])
  }
  site('n1165131655', 0.865, 6.35, (s) => {
    square(s)
    const { x, z } = s.group.position
    for (let i = 0; i < 4; i++) {
      const a = s.group.rotation.y + Math.PI / 4 + (i * Math.PI) / 2
      obstacles.push([x + 6.25 * Math.sin(a), z + 6.25 * Math.cos(a), 1.81])
    }
  })
  site('n1257658174', 2.19, 2.24, writer)
  site('n1349255329', Math.PI / 2, 2.85, stele)
  site('n10572594442', -0.52, 3.6, foundation)
  site('n10674835237', 0, 0, dryFountain)
  const basin = map.areas.find((a) => a.id === 'w1147205356')
  if (basin)
    site('n10674835238', 0, 0, (s) => {
      horses(s, basin)
      // Cover the basin and the far corners of its asymmetric footprint.
      const { x, z } = s.group.position
      obstacles.push([x - 3.23, z + 0.37, 5.55], [x + 0.67, z + 0.14, 4.35], [x - 6.02, z + 2.67, 4.49])
      basin.p.forEach(([u, w], i) => {
        const [a, b] = basin.p[(i + 1) % basin.p.length]
        const n = Math.ceil(Math.hypot(a - u, b - w) / 1.27)
        for (let j = 0; j < n; j++) obstacles.push([u + ((a - u) * j) / n, w + ((b - w) * j) / n, 0.78])
      })
    })
  group.userData.update = (position, time = 0, quick = false) => {
    clock.value = time
    for (const site of group.children) {
      const distance = Math.hypot(position.x - site.position.x, position.z - site.position.z)
      site.visible = distance < (site.userData.osm === 'n1349255329' ? 510 : quick ? 71 : 310)
    }
  }
  return group
}
