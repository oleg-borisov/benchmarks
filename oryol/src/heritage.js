import * as THREE from 'three'

// These are the visible street elevations, not cadastral heights or floor counts.
// The address key refers to Lenina Street. See docs/heritage.md for references.
export const heritagePalette = {
  6: ['#bbd5ae', 11],
  8: ['#e99f85', 11.5],
  9: ['#f1d7a1', 10.8],
  10: ['#edcc91', 14.5],
  11: ['#f0d7b6', 10.5],
  13: ['#edc9a9', 10.1],
  15: ['#ddc186', 10.7],
  '16/20': ['#f8eed8', 13],
  17: ['#e0cabe', 13],
  19: ['#ecd095', 9],
  21: ['#ebd39e', 8.8],
  22: ['#f3e5cd', 9],
  '24/26': ['#f0d7a2', 13],
  25: ['#c2d1a7', 9.5],
  30: ['#b2a69a', 12.5],
  '32/34': ['#f0ebdd', 12.6],
  36: ['#c2aa8b', 22],
  39: ['#f2dfad', 14.9],
  43: ['#eac898', 16.8],
}

// [Facade ID, left and right point indices in the **unmodified** OSM ring].
// Looking out from the wall the normal is (-dz,0,dx). Adjacent collinear
// spans form one elevation. No new address tags are written to the map.
export const heritageEdges = {
  w116713952: [['6', 2, 1]],
  w116713949: [['8', 5, 0]],
  w1137582717: [
    ['9', 4, 3],
    ['9-bridge', 5, 4],
  ],
  w116713951: [['10', 2, 1]],
  w115951049: [['11', 0, 3]],
  w115951050: [['13', 0, 3]],
  w115951032: [['15', 0, 3]],
  w116713955: [['16/20', 3, 1]],
  w115951025: [
    ['17', 0, 6],
    ['17-side', 6, 5],
  ],
  w115951076: [
    ['19', 0, 10],
    ['19-side', 1, 0],
  ],
  w115951095: [['21', 0, 9]],
  w115951078: [['22', 0, 2]],
  w115951072: [['24/26', 3, 1]],
  w115951059: [['25', 2, 1]],
  w115951086: [['30', 0, 2]],
  w115951029: [['32/34', 0, 2]],
  w115951110: [
    ['36', 3, 2],
    ['36-square', 4, 3],
    ['36-street', 2, 1],
  ],
  w115951083: [
    ['39', 4, 3],
    ['39-side', 5, 4],
    ['39-gorky', 3, 2],
  ],
  w115951041: [
    ['43', 12, 11],
    ['43-side', 11, 10],
  ],
}
export const heritageWays = Object.fromEntries(
  Object.entries(heritageEdges).map(([way, faces]) => [way, faces[0][0]]),
)

const ivory = '#fff4da'
const chalk = '#fffbef'
const shadow = '#736554'
const iron = '#262a2b'
const stone = '#756861'
const pine = '#47604c'
const gold = '#c69d55'
const wood = '#663b2d'
const blue = '#344b5c'
const PI = Math.PI
const colors = new Map()
function paint(hex) {
  if (!colors.has(hex)) colors.set(hex, new THREE.Color(hex))
  return colors.get(hex)
}
const variation = (v) => {
  const x = Math.sin(v * 7.177 + 4.42) * 7945.198
  return x - Math.floor(x)
}
function bays(n, left, right, fn) {
  const step = (right - left) / n
  for (let i = 0; i < n; i++) fn(left + step * (i + 0.5), i, step)
}

// Grain and tall streaks are generated once; no image requests or copied photos.
// Broad, dark sill undersides + per-face colour offsets keep depth on low settings.
function plaster() {
  const size = 256
  const pixels = new Uint8Array(size * size * 4)
  const streaks = Array.from({ length: size }, (_, i) => variation(i) ** 4)
  for (let i = 0; i < size * size; i++) {
    const x = i % size,
      y = Math.floor(i / size)
    const patina =
      7 * Math.sin(0.12272 * x + 2 * Math.sin(0.049087 * y)) + 4 * Math.cos(0.024544 * y) + 10 * streaks[x]
    const c = Math.min(255, Math.round(244 - patina - 26 * variation(i + x * 8)))
    pixels.set([c, c, c, 255], i * 4)
  }
  const map = new THREE.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.magFilter = THREE.LinearFilter
  map.generateMipmaps = true
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.needsUpdate = true
  return map
}

// An abstract reflection of the opposite tree line. A moving highlight can
// still be supplied by the scene's environment map on the Standard material.
function reflection() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  const sky = ctx.createLinearGradient(0, 0, 0, 512)
  sky.addColorStop(0, '#9db7d2')
  sky.addColorStop(0.51, '#d6dbd8')
  sky.addColorStop(0.83, '#77765f')
  sky.addColorStop(0.91, '#515356')
  sky.addColorStop(1, '#939487')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 1024, 512)
  for (let i = 0; i < 5; i++) {
    const top = 198 + variation(i) * 68
    ctx.fillStyle = i % 2 ? '#c1bab0' : '#bda793'
    ctx.fillRect(i * 210, top, 210, 432 - top)
    ctx.fillStyle = '#76716b'
    ctx.fillRect(i * 210, top, 210, 5)
    ctx.fillRect(i * 210, top + 7, 210, 2)
    for (let j = 0; j < 6; j++)
      for (let k = 0; k < 4; k++) {
        const x = i * 210 + j * 34 + 8,
          y = top + 19 + k * 39
        ctx.fillStyle = '#e3daca'
        ctx.fillRect(x, y, 17, 28)
        ctx.fillStyle = '#485460'
        ctx.fillRect(x + 1, y + 1, 15, 6)
        ctx.fillRect(x + 1, y + 8, 7, 18)
        ctx.fillRect(x + 9, y + 8, 7, 18)
        ctx.fillStyle = '#7b6855'
        ctx.fillRect(x - 1, y + 28, 19, 2)
      }
  }
  for (let i = 0; i < 5; i++) {
    const x = i * 205 + 48
    ctx.strokeStyle = '#353630'
    for (let m = 0; m < 8; m++) {
      const a = i * 8 + m
      const u = x + 113 * (variation(a) - 0.5),
        v = 125 + variation(2 * a) * 170
      ctx.lineWidth = 2 + variation(a) * 4
      ctx.beginPath()
      ctx.moveTo(x, 451)
      ctx.quadraticCurveTo(x, 338, u, v)
      ctx.stroke()
      for (let j = 0; j < 125; j++) {
        const t = a * 425 + j
        const r = Math.sqrt(variation(t))
        ctx.fillStyle = ['#353d3c', '#495044', '#6c745d', '#555841', '#868968'][j % 5]
        const xx = u + 58 * r * Math.cos(t),
          yy = v + 93 * r * Math.sin(t)
        ctx.beginPath()
        ctx.ellipse(
          xx,
          yy,
          0.6 + variation(t + 2) * 3.2,
          1.2 + variation(t + 3) * 3.3,
          variation(t) * PI,
          0,
          2 * PI,
        )
        ctx.fill()
      }
    }
  }
  // One map, two rows: houses above, shop rooms below. Recesses, shelves,
  // pendant lights and folded curtains are drawn *behind* a thin reflection.
  const sheet = document.createElement('canvas')
  sheet.width = 2048
  sheet.height = 1024
  const p = sheet.getContext('2d')
  const rect = (x, y, w, h, tint) => {
    p.fillStyle = tint
    p.fillRect(x, y, w, h)
  }
  const packages = ['#d59158', '#e8dbbd', '#88a7aa', '#6e4541', '#88a992', '#cac1a5', '#784336']
  for (let i = 0; i < 16; i++) {
    p.save()
    p.translate((i % 8) * 256, i < 8 ? 0 : 512)
    p.beginPath()
    p.rect(0, 0, 256, 512)
    p.clip()
    const base = p.createLinearGradient(0, 0, 0, 512)
    base.addColorStop(0, i < 8 ? '#899aaf' : '#65493b')
    base.addColorStop(0.33, i < 8 ? '#43515c' : '#261e19')
    base.addColorStop(1, '#161b23')
    rect(0, 0, 256, 512, base)
    if (i < 8) {
      // The room reads as a dark recess; textile colour and opening vary by bay.
      for (const side of [-1, 1]) {
        const w = 14 + variation(i * 17 + side) * 101
        for (let x = 0; x < w; x++) {
          const a = Math.round(110 + 44 * Math.sin(x * 0.31 + i) + 22 * Math.cos(x * 0.42))
          rect(side === 1 ? x : 255 - x, 0, 1, 512, 'rgb(' + a + ',' + (a - 5) + ',' + (a - 10) + ')')
        }
      }
      if (i % 3 === 0) {
        rect(15, 382, 226, 11, '#443933')
        rect(84, 328, 57, 51, '#ab7653')
        for (let j = 0; j < 39; j++) {
          const u = 77 + 65 * variation(i * 9 + j),
            v = 274 + 69 * variation(j * 5)
          rect(u, v, 6, 9, '#516044')
        }
      }
    } else {
      const shelves = i === 10 || i === 13
      if (shelves)
        for (let k = 0; k < 4; k++) {
          const y = 250 + k * 59
          rect(0, y, 256, 12, '#201915')
          rect(0, y, 256, 4, '#c49365')
          for (let j = 0; j < 12; j++) {
            const n = i * 100 + k * 11 + j,
              x = 3 + j * 21
            const h = 14 + variation(n) * 31,
              w = 8 + variation(n * 7) * 10
            rect(x, y - h, w, h, packages[Math.floor(variation(n + 10) * 7)])
            rect(x + 1, y - h, w - 2, 3, '#e1c59a')
            rect(x + 1, y - h * 0.7, w - 2, h * 0.33, '#dbc9ad')
            rect(x + w - 4, y - h, 4, h, '#332b2744')
          }
        }
      else if (i === 9 || i === 12) {
        for (const x of i === 9 ? [51, 179] : [131]) {
          rect(x - 52, 331, 113, 11, '#ae805e')
          rect(x - 7, 342, 11, 101, '#493531')
          rect(x - 31, 312, 9, 83, '#76482b')
          rect(x - 31, 385, 67, 13, '#76482b')
          rect(x - 18, 308, 22, 22, '#efe0c3')
          rect(x + 11, 290, 12, 39, '#666959')
          rect(x + 6, 284, 21, 8, '#92624c')
        }
      } else if (i === 11) {
        // Lit pastry case, two counters and a brass rail.
        for (const z of [0, 1]) {
          const y = 338 + z * 55
          rect(0, y, 256, 11, '#aa7851')
          rect(0, y + 1, 256, 3, '#ffe49e')
          for (let k = 0; k < 6; k++) {
            p.fillStyle = k % 2 ? '#875635' : '#cf8954'
            p.beginPath()
            p.ellipse(k * 42 + 24, y - 12, 18, 10, 0.05, 0, Math.PI * 2)
            p.fill()
          }
        }
      } else if (i === 15) {
        rect(0, 218, 256, 5, '#b09a78')
        for (let j = 0; j < 7; j++) {
          const x = j * 40
          rect(x + 8, 218, 3, 18, '#8e775d')
          rect(x - 6, 237, 33, 145 - variation(j) * 50, packages[j])
          rect(x + 1, 242, 5, 85, '#594e4b66')
        }
      } else {
        // A vestibule: the second door is recessed behind the street glazing.
        rect(44, 190, 168, 250, '#28292c')
        rect(51, 199, 71, 235, i === 8 ? '#48515b' : '#5c4c42')
        rect(131, 199, 74, 235, i === 8 ? '#42494b' : '#5a5043')
        rect(109, 303, 7, 42, '#bea47a')
        rect(138, 303, 7, 42, '#bea47a')
      }
      rect(0, 443, 256, 10, '#4e372b')
      for (const x of [59, 201]) {
        rect(x, 0, 4, 126, '#392b23')
        const y = 115 + variation(x * i) * 47
        const glow = p.createRadialGradient(x, y, 6, x, y, 72)
        glow.addColorStop(0, '#ffdea4ce')
        glow.addColorStop(1, '#ffbd6500')
        rect(x - 74, y - 74, 148, 148, glow)
        rect(x - 19, y - 17, 38, 16, '#7c5940')
        rect(x - 17, y - 2, 34, 8, '#fff5ce')
      }
    }
    p.globalAlpha = i < 8 ? 0.26 + variation(i) * 0.45 : 0.16 + variation(i) * 0.21
    p.drawImage(canvas, Math.floor(740 * variation(i + 5)), i < 8 ? 0 : 112, 206, 392, 0, 0, 256, 512)
    p.globalAlpha = 0.46
    const edge = p.createLinearGradient(0, 0, 256, 0)
    edge.addColorStop(0, '#141115')
    edge.addColorStop(0.12, '#26263600')
    edge.addColorStop(0.49, '#faf6db21')
    edge.addColorStop(0.93, '#67594b00')
    edge.addColorStop(1, '#141115')
    rect(0, 0, 256, 512, edge)
    p.restore()
  }
  const map = new THREE.CanvasTexture(sheet)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.MirroredRepeatWrapping
  map.anisotropy = 4
  return map
}

let masonry, glazing, brick, metal
function materials(tex) {
  if (masonry && (!tex?.wall || tex.wall === masonry.map)) return
  masonry = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    ...(tex?.wall
      ? {
          map: tex.wall,
          normalMap: tex.wallNormal,
          roughnessMap: tex.wallRough,
          normalScale: new THREE.Vector2(0.72, 0.72),
          color: new THREE.Color(1.9, 2.1, 2.32),
        }
      : { map: plaster() }),
  })
  brick = tex?.brick
    ? new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.91,
        map: tex.brick,
        normalMap: tex.brickNormal,
        roughnessMap: tex.brickRough,
        normalScale: new THREE.Vector2(0.61, 0.61),
      })
    : masonry
  metal ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.26 })
  if (!glazing) {
    glazing = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.19,
      metalness: 0.1,
      map: reflection(),
    })
    // Only on near glass. Let the shop interior slide behind the fixed frame
    // as the viewer passes by. The offsets stay within that shop's UV cell.
    glazing.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        #include <project_vertex>
        #ifdef USE_MAP
          vec3 localView = normalize(mvPosition.xyz);
          vMapUv += vec2(dot(localView,normalize(modelViewMatrix[0].xyz)),
                         dot(localView,normalize(modelViewMatrix[1].xyz))) * vec2(.007,.009);
        #endif
      `,
      )
    }
  }
}

// Emit directly into indexed batches. No individual window/column Object3Ds,
// and no temporary BufferGeometry allocations or thousands of merge copies.
class Batch {
  pos = []
  uv = []
  rgb = []
  index = []
  face(points, color, shade = 1, uvs) {
    const start = this.pos.length / 3,
      c = paint(color)
    const flat = !uvs && points.every((p) => p[1] === points[0][1])
    for (let i = 0; i < points.length; i++) {
      const [x, y, z] = points[i]
      this.pos.push(x, y, z)
      this.uv.push(...(uvs ? uvs[i] : flat ? [x / 3.2, z / 3.2] : [(x + z) / 3.2, y / 3.2]))
      const s = Array.isArray(shade) ? shade[i] : shade
      this.rgb.push(c.r * s, c.g * s, c.b * s)
      if (i > 1) this.index.push(start, start + i - 1, start + i)
    }
  }
  flush(group, mat, cast) {
    if (!this.pos.length) return
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.rgb, 3))
    g.setIndex(this.index)
    g.computeVertexNormals()
    const mesh = new THREE.Mesh(g, mat)
    mesh.castShadow = cast
    mesh.receiveShadow = true
    group.add(mesh)
  }
}

class Front {
  solid = new Batch()
  glass = new Batch()
  labels = []
  relief = []
  bricks = new Batch()
  zinc = new Batch()
  constructor(w, h, color, grade = [0, 0]) {
    const [left, right] = grade
    this.ground = (x) => left + ((right - left) * x) / w + 0.12
    this.bottom = Math.min(left, right, -0.07) - 0.36
    this.w = w
    this.h = h
    this.color = color
  }
  // Coordinates from the left pavement corner; z = front edge of the trim.
  rect(x, y, w, h, z, c, s = 1) {
    const l = x - w / 2,
      r = x + w / 2,
      t = y + h
    this.solid.face(
      [
        [l, y, z],
        [r, y, z],
        [r, t, z],
        [l, t, z],
      ],
      c,
      s,
    )
  }
  box(x, y, w, h, z, c, back = 0, s = 1) {
    const l = x - w / 2,
      r = x + w / 2,
      t = y + h
    if (
      z > 0.15 &&
      z > back &&
      ((z > 0.236 && w * h > 0.09) || (z > 0.65 && w * h > 0.05) || (h > 1.07 && w > 0.08 && w < 0.28))
    )
      this.relief.push([x, y, w, h, z])
    this.rect(x, y, w, h, z, c, s)
    this.solid.face(
      [
        [l, y, back],
        [l, y, z],
        [l, t, z],
        [l, t, back],
      ],
      c,
      0.86,
    )
    this.solid.face(
      [
        [r, y, z],
        [r, y, back],
        [r, t, back],
        [r, t, z],
      ],
      c,
      0.86,
    )
    this.solid.face(
      [
        [l, t, z],
        [r, t, z],
        [r, t, back],
        [l, t, back],
      ],
      c,
    )
    this.solid.face(
      [
        [l, y, back],
        [r, y, back],
        [r, y, z],
        [l, y, z],
      ],
      c,
      0.62,
    )
  }
  line(x, y, u, v, width, z, color) {
    const s = width / (2 * Math.hypot(u - x, v - y)),
      a = (v - y) * s,
      b = (x - u) * s
    this.solid.face(
      [
        [x + a, y + b, z],
        [u + a, v + b, z],
        [u - a, v - b, z],
        [x - a, y - b, z],
      ],
      color,
    )
  }
  // Arc on a facade; radii may differ for segmental arches.
  bow(x, y, rx, ry, thickness, z, c, n = 14, from = 0, to = PI) {
    const point = (t, r) => [x + (rx + r) * Math.cos(t), y + (ry + r) * Math.sin(t), z]
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / n,
        b = from + ((to - from) * (i + 1)) / n
      this.solid.face([point(a, 0), point(a, thickness), point(b, thickness), point(b, 0)], c)
    }
  }
  semicircle(x, y, rx, ry, z, c, n = 14) {
    for (let i = 0; i < n; i++) {
      const a = (i * PI) / n,
        b = ((i + 1) * PI) / n
      this.solid.face(
        [
          [x, y, z],
          [x + rx * Math.cos(a), y + ry * Math.sin(a), z],
          [x + rx * Math.cos(b), y + ry * Math.sin(b), z],
        ],
        c,
      )
    }
  }
  column(x, y, z, r, h, c, n = 12) {
    this.relief.push([x, y, r * 1.86, h, z + r * 0.74])
    const rings = [
      [0, 1.31],
      [0.05, 1.31],
      [0.075, 1],
      [0.89, 0.88],
      [0.911, 1.04],
      [0.95, 1.04],
      [1, 1.36],
    ]
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * PI) / n,
        b = ((i + 1) * 2 * PI) / n
      const pt = (t, j) => [
        x + Math.cos(t) * r * rings[j][1],
        y + h * rings[j][0],
        z + Math.sin(t) * r * rings[j][1],
      ]
      for (let j = 0; j < rings.length - 1; j++)
        this.solid.face([pt(b, j), pt(a, j), pt(a, j + 1), pt(b, j + 1)], c, j === 4 ? 0.8 : 1)
    }
    this.box(x, y + h - 0.05, r * 2.88, 0.16, z + 1.44 * r, c, z - 1.44 * r)
  }
  wall(registers = [], skirting = 0.47, base = stone) {
    this.box(this.w / 2, this.bottom, this.w, this.h - this.bottom, 0.046, this.color, -0.06)
    for (let i = 0; i < registers.length; i++) {
      const [y, t, c] = registers[i]
      const floor = y === 0 ? this.bottom : y
      this.rect(this.w / 2, floor, this.w, t - floor, 0.055 + i * 0.001, c, [0.9, 0.9, 1, 1])
    }
    const l = this.ground(0),
      r = this.ground(this.w)
    this.solid.face(
      [
        [0, this.bottom, 0.081],
        [this.w, this.bottom, 0.081],
        [this.w, r + skirting, 0.081],
        [0, l + skirting, 0.081],
      ],
      base,
      [0.38, 0.38, 0.91, 0.91],
    )
    this.solid.face(
      [
        [0, l + skirting, 0.081],
        [this.w, r + skirting, 0.081],
        [this.w, r + skirting, 0.045],
        [0, l + skirting, 0.045],
      ],
      base,
    )
    const n = Math.round(this.w / 0.823)
    bays(n, 0, this.w, (x, i, d) => {
      const y = this.ground(x)
      this.rect(x, y - 0.05, 0.015, skirting + 0.05, 0.083, base, 0.43)
      this.rect(x, y - 0.05, d, 0.048, 0.083, base, 0.32)
    })
  }
  brickwork(y, top, color) {
    this.bricks.face(
      [
        [0, y, 0.063],
        [this.w, y, 0.063],
        [this.w, top, 0.063],
        [0, top, 0.063],
      ],
      color,
      1,
      [
        [0, 0],
        [this.w / 1.82, 0],
        [this.w / 1.82, (top - y) / 1.82],
        [0, (top - y) / 1.82],
      ],
    )
  }
  band(y, height = 0.13, z = 0.17, c = ivory, x = this.w / 2, w = this.w) {
    this.rect(x, y - 0.09, w, 0.09, 0.069, shadow, [0.63, 0.63, 0.94, 0.94])
    this.box(x, y, w, height, z, c, 0.035)
  }
  crown(dentils = false, c = ivory) {
    const y = this.h
    this.band(y - 0.45, 0.09, 0.16, c)
    this.band(y - 0.26, 0.17, 0.27, c)
    this.band(y - 0.09, 0.145, 0.43, c)
    this.box(this.w / 2, y + 0.055, this.w, 0.045, 0.44, stone)
    if (dentils)
      bays(Math.round(this.w / 0.42), 0, this.w, (x) => this.box(x, y - 0.385, 0.16, 0.13, 0.223, c, 0.039))
  }
  pier(x, y, w, h, c = ivory, z = 0.25) {
    if (y === 0) {
      const offset = this.ground(x) - 0.19
      h -= offset
      y = offset
    }
    this.box(x, y, w, h, z, c, 0.043)
    this.box(x, y, w * 1.14, 0.21, z + 0.05, c, 0.044)
    this.box(x, y + h - 0.21, w * 1.12, 0.13, z + 0.048, c, 0.043)
    this.box(x, y + h - 0.11, w * 1.24, 0.12, z + 0.09, c, 0.043)
  }
  gable(x, y, w, h, c = this.color, hole = 0, z = 0.18) {
    const l = x - w / 2,
      r = x + w / 2
    this.solid.face(
      [
        [l, y, z],
        [r, y, z],
        [x, y + h, z],
      ],
      c,
    )
    this.solid.face(
      [
        [r, y, -0.22],
        [l, y, -0.22],
        [x, y + h, -0.22],
      ],
      c,
    )
    for (const edge of [l, r]) {
      const a = Math.min(edge, x),
        b = Math.max(edge, x),
        u = a === x ? y + h : y,
        v = b === x ? y + h : y
      this.solid.face(
        [
          [a, u, z],
          [b, v, z],
          [b, v, -0.22],
          [a, u, -0.22],
        ],
        ivory,
      )
      this.line(a, u, b, v, w > 4 ? 0.24 : 0.105, z + 0.023, chalk)
      this.line(a, u + 0.13, b, v + 0.13, 0.055, z + 0.034, stone)
      if (w > 4) this.line(a, u - 0.24, b, v - 0.24, 0.074, z + 0.029, ivory)
    }
    if (hole) {
      this.bow(x, y + h * 0.38, 0.01, 0.01, hole, z + 0.015, iron, 20, 0, 2 * PI)
      this.bow(x, y + h * 0.38, hole, hole, 0.1, z + 0.03, ivory, 20, 0, 2 * PI)
    }
  }
  steps(x, w, n, z = 0.28) {
    const base = this.ground(x)
    for (let i = 0; i < n; i++) {
      const end = z + (n - i) * 0.3
      this.box(x, base - 0.29, w, 0.29 + (i + 1) * 0.157, end, stone, 0.05, i % 2 ? 0.91 : 1)
      this.box(x, base + (i + 1) * 0.157 - 0.035, w, 0.035, end + 0.025, '#ac9984', end - 0.255)
    }
  }
  // y is the sill. The masonry opening, reveal and fanlight have separate
  // depths so that the window keeps a readable silhouette at street level.
  window(x, y, w, h, opt = {}) {
    const {
      arch = 0,
      trim = 0.095,
      frame = chalk,
      casing = ivory,
      z = 0.105,
      panes = 2,
      door = false,
      shop = false,
      grille = false,
      fan = false,
    } = opt
    // Keep the main order horizontal; let pavement openings step up the hill.
    if (y < 1.78) {
      const rise = this.ground(x)
      if (rise > 0) h = Math.max(arch + 1.02, h - 0.78 * rise)
      else h += Math.min(h * 0.195, -rise * 0.35)
      y += rise
    }
    const l = x - w / 2,
      r = x + w / 2,
      t = y + h - arch,
      f = Math.min(0.073, w * 0.045)
    this.rect(x, y, w + 0.05, t - y, z, '#282721')
    if (trim > 0) {
      for (const edge of [l - trim * 0.5, r + trim * 0.5])
        this.box(edge, y, trim, t - y, z + 0.087, casing, 0.041)
      if (arch) this.bow(x, t, w / 2, arch, trim, z + 0.087, casing)
      else this.box(x, t, w + 2 * trim, trim, z + 0.085, casing, 0.042)
    }
    if (arch) {
      if (trim > 0) this.reveal(x, t, w / 2, arch, 0.062 + z, trim, z + 0.087, casing)
      this.bow(x, t, w / 2 - f, arch - f, f + 0.01, z + 0.055, frame)
      if (fan)
        for (let i = 1; i < 6; i++)
          this.line(
            x,
            t,
            x + w * 0.5 * Math.cos((i * PI) / 6),
            t + arch * Math.sin((i * PI) / 6),
            f * 0.85,
            z + 0.057,
            frame,
          )
    }
    const tone = variation(13 * x + y)
    const display = shop || door
    const c = display
      ? tone > 0.46
        ? '#fff1d2'
        : '#d8dfe4'
      : tone > 0.73
        ? '#ecdbc9'
        : tone > 0.36
          ? '#c1d9e7'
          : '#9daebf'
    const variant = variation(x * 7 + y + this.w)
    const rooms = door
      ? this.address === '6'
        ? [2, 5, 6]
        : [0, 6]
      : this.address === '11'
        ? [2, 5]
        : this.address === '15'
          ? [3, 0, 3]
          : ['19', '21', '36', '39'].includes(this.address)
            ? [0, 1, 4, 6]
            : this.address === '22' || this.address === '43'
              ? [0, 6]
              : [0, 1, 2, 3, 4, 5, 6, 7]
    const panel = display ? rooms[Math.floor(variant * rooms.length)] : Math.floor(variant * 8)
    const u = panel / 8 + 0.009
    const v = (display ? 0 : 0.5) + 0.013 + tone * 0.018
    const dv = 0.452 / h
    const top = v + (t - y) * dv,
      end = u + 0.107
    if (arch) this.fanlight(x, t, w / 2, arch, z + 0.016, c, u, top, end - u, dv)
    this.glass.face(
      [
        [l, y, z + 0.016],
        [r, y, z + 0.016],
        [r, t, z + 0.016],
        [l, t, z + 0.016],
      ],
      c,
      [0.65, 0.7, 1.14, 1.04],
      [
        [u, v],
        [end, v],
        [end, top],
        [u, top],
      ],
    )
    for (let j = 0; j <= panes; j++) {
      const xx = l + f * 0.5 + ((w - f) * j) / panes
      this.box(xx, y, f, t - y, z + 0.05, frame, z + 0.01)
      this.rect(xx + f * 0.62, y, 0.013, t - y, z + 0.023, '#574d40')
    }
    for (const yy of [y, t - f]) this.box(x, yy, w, f, z + 0.051, frame, z + 0.014)
    if (!door && tone > 0.6 && w > 1.08) {
      // Curtains/blinds, differing from bay to bay.
      const closed = 0.16 + (tone - 0.6) * 0.5
      const len = (t - y) * closed
      this.rect(x, t - len, w - 0.054, len, z + 0.021, '#a69b84', 0.82)
      for (let j = 0; j < len / 0.069; j++)
        this.rect(x, t - len + j * 0.069, w - 0.051, 0.013, z + 0.026, '#756d60')
    }
    if (!arch && !shop && h > 1.3) this.rect(x, t - h * 0.27, w, f, z + 0.052, frame)
    if (door) {
      this.box(x, y, w, 0.29, z + 0.059, frame, 0.07)
      for (const d of [-1, 1]) {
        this.box(x + d * 0.115, y + 1, 0.035, 0.28, z + 0.13, gold, z + 0.079)
        for (const yy of [y + 1.02, y + 1.24])
          this.box(x + d * 0.115, yy, 0.045, 0.04, z + 0.111, gold, z + 0.017)
      }
      this.box(x, y - 0.035, w + 0.052, 0.035, z + 0.173, stone, 0.056)
      this.rect(x, y + 0.28, w, 0.024, z + 0.062, '#5d503e')
    } else {
      this.box(x, y - 0.082, w + trim * 2 + 0.09, 0.084, z + 0.169, casing, 0.04)
      this.rect(x, y - 0.135, w + trim * 2, 0.056, 0.073, shadow)
      // Tapered mineral stains are concentrated where water leaves the sill.
      if (tone > 0.25)
        for (const edge of [l, r]) {
          const run = 0.09 + 0.46 * variation(edge + y)
          const tint = this.color
          this.solid.face(
            [
              [edge - 0.029, y - 0.13 - run, 0.071],
              [edge + 0.018, y - 0.13 - run, 0.071],
              [edge + 0.095, y - 0.13, 0.071],
              [edge - 0.075, y - 0.13, 0.071],
            ],
            tint,
            [0.91, 1, 0.48, 0.76],
          )
        }
    }
    if (grille) {
      bays(Math.floor(w * 6), l, r, (xx) => this.box(xx, y, 0.022, t - y, z + 0.09, iron, z + 0.058))
      for (const yy of [y + 0.23, t - 0.23]) this.box(x, yy, w, 0.026, z + 0.1, iron, z + 0.075)
    }
    return y + h
  }
  balcony(x, y, w, classical = false) {
    const front = 1.04,
      c = classical ? ivory : iron
    this.box(x, y - 0.18, w, 0.18, front, ivory, 0.043)
    this.box(x, y - 0.22, w - 0.14, 0.052, front - 0.07, stone, 0.043)
    this.box(x, y + 0.82, w, 0.075, front, c, front - 0.1)
    this.rect(x, y + 0.14, w, 0.05, front - 0.03, c)
    for (const d of [-1, 1]) {
      const x0 = x + d * (w / 2 - 0.05)
      this.box(x0, y, 0.07, 0.87, front, c, front - 0.07)
      this.box(x0, y + 0.82, 0.08, 0.075, front, c, 0.17)
      this.box(x0, y - 0.45, 0.2, 0.24, 0.63, ivory, 0.036)
      for (let i = 0; i < 4; i++) this.box(x0, y, 0.046, 0.83, 0.3 + i * 0.186, c, 0.253 + i * 0.186)
    }
    bays(Math.floor(w / (classical ? 0.32 : 0.166)), x - w / 2, x + w / 2, (xx) => {
      if (classical) {
        this.box(xx, y, 0.095, 0.85, front - 0.02, c, front - 0.115)
        this.box(xx, y + 0.15, 0.175, 0.2, front, c, front - 0.18)
        this.box(xx, y + 0.58, 0.14, 0.08, front, c, front - 0.155)
      } else {
        this.rect(xx, y, 0.034, 0.85, front - 0.025, c)
        this.rect(xx, y + 0.54, 0.078, 0.073, front - 0.021, c)
      }
    })
  }
  canopy(x, y, w, c = '#704236', depth = 1.45) {
    const l = x - w / 2,
      r = x + w / 2
    this.solid.face(
      [
        [l, y, depth],
        [r, y, depth],
        [r, y + 0.64, 0.087],
        [l, y + 0.64, 0.087],
      ],
      c,
    )
    this.solid.face(
      [
        [l, y + 0.64, 0.087],
        [r, y + 0.64, 0.087],
        [r, y, depth],
        [l, y, depth],
      ],
      c,
      0.56,
    )
    this.box(x, y - 0.18, w, 0.18, depth + 0.025, c, depth - 0.025, 0.9)
    bays(Math.round(w / 0.23), l, r, (xx, i, step) => {
      if (i % 2 === 0) this.rect(xx, y - 0.181, step, 0.18, depth + 0.03, c, 0.72)
    })
  }
  label(text, x, y, w, h, z, color, bg = null, serif = false) {
    if (typeof document !== 'undefined') this.labels.push({ text, x, y, w, h, z, color, bg, serif })
  }
  // Cornice outlets, downpipes, joint collars and dark vent grilles. Their
  // heights follow pavement levels even when the upper floors stay level.
  pipe(x, color) {
    const bottom = this.ground(x)
    const strips = [
      [0.19, 0.61, 0.077],
      [0.22, 0.58, 0.084],
      [0.35, 0.31, 0.073],
      [0.54, 0.272, 0.072],
      [this.h - 0.89 - bottom, 0.272, 0.072],
      [this.h - 0.62 - bottom, 0.48, 0.073],
      [this.h - 0.34 - bottom, 0.49, 0.088],
      [this.h - 0.07 - bottom, 0.49, 0.143],
    ]
    const tube = ([y, z, r], [t, d, s], c) => {
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6,
          b = ((i + 1) * PI) / 6
        const pt = (u, v, k, q) => [x + Math.cos(u) * q, bottom + v, k + Math.sin(u) * q]
        this.zinc.face([pt(b, y, z, r), pt(a, y, z, r), pt(a, t, d, s), pt(b, t, d, s)], c)
      }
    }
    for (let i = 1; i < strips.length; i++) tube(strips[i - 1], strips[i], color)
    const count = Math.floor((this.h - bottom) / 2.58)
    for (let i = 0; i < count; i++) {
      const y = 0.79 + i * 2.52
      tube([y, 0.272, 0.083], [y + 0.048, 0.272, 0.083], '#81796e')
      this.box(x, y + bottom, 0.063, 0.041, 0.24, iron, 0.05)
    }
    this.rect(x, bottom + 0.25, 0.163, this.h - bottom - 0.38, 0.061, '#998777', [0.54, 0.59, 0.78, 0.67])
  }
  hardware(id) {
    const { w, h } = this
    if (['22', '36', '39', '43'].includes(id.split('-')[0])) return
    const metal = ['9', '15', '19', '30', '32/34'].includes(id) ? '#73716c' : '#e5ddd0'
    for (const x of [0.21, w - 0.21]) this.pipe(x, metal)
    // Roofline safety parapets and chimney pots visible on several photos.
    if (['6', '8', '13', '17', '24/26'].includes(id)) {
      for (const y of [h + 0.33, h + 0.77]) this.box(w / 2, y, w - 0.47, 0.036, -0.32, '#696967', -0.37)
      bays(Math.round(w / 2.5), 0, w, (x) => this.box(x, h, 0.036, 0.82, -0.32, '#6a6862', -0.37))
    }
    const flues = {
      6: [0.23, 0.56, 0.82],
      8: [0.63, 0.69],
      10: [0.16, 0.52, 0.83],
      15: [0.23],
      '32/34': [0.5, 0.74],
    }
    for (const t of flues[id] || []) {
      const x = w * t
      this.box(x, h, 0.76, 1.31, -0.27, '#aba79f', -1.11)
      this.box(x, h + 1.31, 0.86, 0.09, -0.22, '#686459', -1.16)
      this.rect(x, h + 0.78, 0.59, 0.395, -0.243, iron)
      for (let i = 0; i < 6; i++) this.rect(x, h + 0.8 + i * 0.063, 0.59, 0.024, -0.241, '#aeaeaa')
    }
    if (['6', '8', '10', '13', '15', '16/20', '17', '19', '24/26', '25', '30', '32/34'].includes(id)) {
      const n = Math.round(w / 7)
      bays(n, 0.52, w - 0.52, (x, i, d) => {
        if (i % 2 === 0) return
        const u = x - d * 0.42,
          y = this.ground(u) + 0.14
        this.box(u, y, 0.61, 0.25, 0.102, '#656059', 0.07)
        this.rect(u, y + 0.02, 0.55, 0.215, 0.106, iron)
        for (let j = 0; j < 4; j++) this.rect(u, y + 0.06 + j * 0.047, 0.53, 0.012, 0.109, '#9b9686')
      })
    }
  }
  // Returns on the arched opening: the plaster fades into the reveal, not
  // just a semicircle decal suspended at the front of a window.
  reveal(x, y, w, h, depth, t, z, color) {
    const n = 14
    const point = (a, r, v) => [x + (w + r) * Math.cos(a), y + (h + r) * Math.sin(a), v]
    for (let i = 0; i < n; i++) {
      const a = (i * PI) / n,
        b = ((i + 1) * PI) / n
      this.solid.face(
        [point(a, 0, z), point(b, 0, z), point(b, 0, z - depth), point(a, 0, z - depth)],
        color,
        0.62,
      )
      this.solid.face(
        [point(a, t, z - depth), point(b, t, z - depth), point(b, t, z), point(a, t, z)],
        color,
        0.9,
      )
    }
  }
  fanlight(x, y, w, h, z, c, u, v, du, dv) {
    const vertex = (a) => [x + w * Math.cos(a), y + h * Math.sin(a), z]
    const uv = (a) => [u + du * (0.5 + 0.5 * Math.cos(a)), v + h * dv * Math.sin(a)]
    for (let i = 0; i < 14; i++) {
      const a = (PI * i) / 14,
        b = (PI * (i + 1)) / 14
      this.glass.face([[x, y, z], vertex(a), vertex(b)], c, 1.08, [[u + 0.5 * du, v], uv(a), uv(b)])
    }
  }
  signs(group) {
    if (!this.labels.length) return
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 128 * this.labels.length
    const ctx = canvas.getContext('2d'),
      faces = new Batch()
    for (const [i, { text, x, y, w, h, z, color, bg, serif }] of this.labels.entries()) {
      if (bg) {
        ctx.fillStyle = bg
        ctx.fillRect(0, i * 128, 1024, 128)
        ctx.strokeStyle = color
        ctx.lineWidth = 2
        ctx.strokeRect(7, i * 128 + 7, 1010, 114)
      }
      ctx.fillStyle = color
      ctx.font = 'bold ' + (bg ? 80 : 105) + 'px ' + (serif ? 'Georgia,serif' : 'Arial,sans-serif')
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const width = ctx.measureText(text).width
      ctx.save()
      ctx.translate(512, i * 128 + 69)
      // Preserve the font's aspect ratio for short address plaques.
      ctx.scale(Math.min(970 / width, Math.max(1, (7.6 * h) / w)), 1)
      ctx.fillText(text, 0, 0)
      ctx.restore()
      const u = 1 - (i + 1) / this.labels.length,
        v = 1 - i / this.labels.length
      faces.face(
        [
          [x - w / 2, y, z],
          [x + w / 2, y, z],
          [x + w / 2, y + h, z],
          [x - w / 2, y + h, z],
        ],
        '#ffffff',
        1,
        [
          [0, u],
          [1, u],
          [1, v],
          [0, v],
        ],
      )
    }
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 4
    faces.flush(group, new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, roughness: 0.74 }), false)
  }
  finish(id, tex) {
    materials(tex)
    const group = new THREE.Group()
    group.name = 'Ленина · ' + id
    this.solid.flush(group, masonry, true)
    this.glass.flush(group, glazing, false)
    this.zinc.flush(group, metal, true)
    this.bricks.flush(group, brick, false)
    this.signs(group)
    for (const m of group.children) m.position.x -= this.w / 2
    return group
  }
}

// Lower slope, from the bridge up to the crossing of Brestskaya.
function mint(f) {
  const { w } = f
  f.wall([[0, 3.54, '#46534a']], 0.59, '#3a443b')
  f.band(3.49, 0.18)
  f.band(4.29, 0.085)
  f.rect(w / 2, 0.77, w, 0.062, 0.088, ivory)
  f.crown()
  bays(16, 1, w - 1, (x, i, step) => {
    const balcony = i % 2 === 0
    f.window(x, 4.52, 1.34, 2.1, { trim: balcony ? 0.075 : 0.16 })
    f.window(x, balcony ? 7.48 : 7.76, 1.32, balcony ? 2.37 : 2.09, { trim: balcony ? 0.05 : 0.135 })
    if (balcony) f.balcony(x, 7.48, 2.13, true)
    else {
      f.gable(x, 6.83, 1.94, 0.39, ivory)
      f.band(10.03, 0.14, 0.31, chalk, x, 1.94)
      f.band(9.92, 0.1, 0.235, ivory, x, 1.79)
      f.rect(x, 3.71, 1.22, 0.55, 0.09, ivory)
      bays(7, x - 0.54, x + 0.54, (xx) => f.rect(xx, 3.75, 0.046, 0.46, 0.106, '#cec6b1'))
      f.window(x, 0.04, Math.min(2.28, step * 0.74), 2.82, {
        arch: 1.04,
        door: true,
        panes: 2,
        shop: true,
        trim: 0.17,
        fan: true,
      })
    }
  })
  for (const i of [5, 11]) f.pipe(1 + ((w - 2) * i) / 16, chalk)
  // The cut stone joints and yellow corner fascia are both visible in ST22.
  for (let j = 0; j < 12; j++) {
    const y = 3.45 - j * 0.46
    f.rect(w / 2, y, w, 0.029, 0.084, '#2c3633')
    f.rect(w / 2, y - 0.019, w, 0.017, 0.087, '#627064')
    for (let i = 0; i < Math.floor(w / 1.26); i++) {
      const x = (i + 0.23 + (j % 2) * 0.5) * 1.26
      if (j > 0 && y > f.ground(x) + 0.59) f.rect(x, y, 0.021, 0.46, 0.085, '#293631')
    }
  }
  const shop = 1 + (1.5 * (w - 2)) / 16
  f.box(shop, 3.04, 5.86, 0.75, 0.41, '#d7ad1e')
  f.label('ИНФОРМАТ', shop, 3.06, 5.43, 0.68, 0.424, '#242622', '#ebc731')
  f.label('6', 0.72, 3.75, 0.39, 0.33, 0.15, iron, chalk)
  for (const sign of [-1, 1]) {
    f.box(shop + sign * 1.98, 3.78, 0.09, 0.16, 0.29, iron, 0.05)
    f.box(shop + sign * 1.98, 3.83, 0.24, 0.13, 0.43, '#795d36', 0.23)
  }
}
function salmon(f) {
  const { w } = f
  f.wall(
    [
      [0, 4.2, '#a4a19b'],
      [4.2, 7.51, '#df8e75'],
    ],
    0.58,
    '#6b6d6f',
  )
  f.band(4.2)
  f.band(7.5, 0.087)
  f.crown()
  bays(10, 0.47, w - 0.47, (x, i) => {
    for (const y of [4.67, 8.05]) f.window(x, y, 1.2, 1.94, { trim: 0.052 })
    f.band(10.32, 0.08, 0.19, ivory, x, 1.33)
    const shop = i > 6,
      door = i === 3 || i === 7
    if (shop) f.rect(x, 1, (w - 0.94) / 10, 3.16, 0.068, '#dee0d6')
    if (i !== 5)
      f.window(x, door ? 0.11 : 0.89, shop ? 1.57 : 1.24, door ? 2.71 : 2.17, {
        arch: shop ? 0.3 : 0,
        trim: shop ? 0.135 : 0.046,
        door,
        shop,
      })
    if (i === 7) f.steps(x, 1.97, 1)
  })
  f.pipe(w * 0.5, chalk)
  f.label('КОФЕ    ·    ВЫПЕЧКА', w * 0.833, 3.4, w * 0.29, 0.58, 0.21, ivory, '#392b23', true)
}
// The elevation facing the bridge is not a continuation of the grilles on
// the street. The March 2012 view shows an awning, raised terrace and gable.
function bridgeNine(f) {
  const { w, h } = f,
    c = w / 2,
    step = (w - 0.95) / 6,
    door = w - 2.58
  const landing = f.ground(door) + 0.785,
    red = '#904437',
    zinc = '#696963'
  f.wall([[0, 3.54, red]], 0.72, '#716960')
  f.band(3.54, 0.07, 0.155, '#e1c8a4')
  f.band(6.78, 0.06, 0.135, '#d8bf90')
  f.crown()
  bays(6, 0.475, w - 0.475, (x, i) => {
    for (const y of [4.03, 7.53])
      f.window(x, y, 1.08, 1.93, { frame: '#765142', trim: 0.04, casing: '#b08b6e' })
    if (i < 5) f.window(x, 0.79, step - 0.33, 2.14, { shop: true, trim: 0.077, casing: red, frame: wood })
  })
  f.window(door, 0.79, 1.35, 2.14, { door: true, trim: 0.087, casing: red, frame: wood })
  // Cast-stone plinth, openings in the rail, and stair at the east corner.
  f.box(c, f.bottom, w, landing - f.bottom, 1.54, '#908e84', 0.05)
  f.steps(door, 1.81, 5, 1.55)
  for (const [a, b] of [
    [0.06, door - 0.95],
    [door + 0.95, w - 0.06],
  ]) {
    f.box((a + b) / 2, landing, b - a, 0.31, 1.59, '#a4a19a', 1.31)
    f.box((a + b) / 2, landing + 0.83, b - a, 0.06, 1.54, '#b78369', 1.47)
    bays(Math.max(1, Math.round((b - a) / 0.33)), a, b, (xx) => {
      f.box(xx, landing + 0.31, 0.029, 0.54, 1.524, '#ad705b', 1.488)
      f.bow(xx, landing + 0.62, 0.114, 0.139, 0.023, 1.537, '#c18269', 10, 0, 2 * PI)
    })
  }
  for (const x of [0.23, 3.46, 6.46, 9.46, door - 0.95, door + 0.95, w - 0.22]) {
    f.box(x, landing, 0.36, 0.95, 1.61, '#beb8a8', 1.28)
    f.box(x, landing + 0.95, 0.102, 2.18 - landing, 1.49, '#d4d1c5', 1.39)
  }
  f.canopy(c, 3.17, w, zinc, 1.87)
  // A pair of folded sheet roof planes behind the triangular gable.
  const y = h + 0.1,
    tip = y + 2.72
  f.gable(c, y, w, tip - y, f.color, 0, 0.19)
  f.box(c, y + 1.28, 1.01, 0.76, 0.213, wood)
  f.rect(c, y + 1.33, 0.93, 0.66, 0.218, iron)
  f.box(c, y + 1.33, 0.064, 0.66, 0.232, zinc, 0.19)
  for (let i = 0; i < 2; i++) {
    const a = i * c,
      b = a + c,
      u = i ? tip : y,
      v = i ? y : tip
    f.zinc.face(
      [
        [a, u + 0.06, 0.2],
        [b, v + 0.06, 0.2],
        [b, v + 0.06, -17.1],
        [a, u + 0.06, -17.1],
      ],
      zinc,
    )
    for (let j = 0; j < 21; j++) {
      const z = -0.82 * j
      f.zinc.face(
        [
          [a, u + 0.075, z],
          [b, v + 0.075, z],
          [b, v + 0.075, z - 0.044],
          [a, u + 0.075, z - 0.044],
        ],
        '#504f4c',
      )
    }
  }
  f.solid.face(
    [
      [w, y, -17.1],
      [0, y, -17.1],
      [c, tip, -17.1],
    ],
    f.color,
  )
}
function cornerNine(f, id) {
  if (id === '9-bridge') return bridgeNine(f)
  const { w } = f
  f.wall([[0, 3.49, '#ded8c9']], 0.44, '#99897a')
  f.crown()
  for (let i = 1; i < 7; i++) f.rect(w / 2, i * 0.49, w, 0.028, 0.086, '#988d7f')
  f.band(3.5, 0.075, 0.15, '#d0b998')
  f.band(6.78, 0.06, 0.135, '#d8bf90')
  bays(7, 0.5, w - 0.5, (x, i) => {
    f.window(x, 0.58, 1.2, 2.03, { grille: true, trim: 0.04, frame: wood })
    if (i !== 3) f.window(x, 4.03, 1.19, 1.97, { trim: 0.07 })
    f.window(x, 7.53, 1.19, 2.06, { trim: 0.09 })
  })
}
function ten(f) {
  const { w } = f
  f.wall(
    [
      [0, 4.38, '#ca7753'],
      [4.38, 7.56, '#de9777'],
    ],
    0.79,
    '#938a85',
  )
  f.band(4.23, 0.17)
  f.rect(w / 2, 1.47, w, 0.095, 0.086, ivory)
  f.rect(w / 2, 3.06, w, 0.095, 0.086, ivory)
  f.crown()
  bays(21, 0.5, w - 0.5, (x, i, d) => {
    if (i === 14 || i === 4) {
      const portal = f.window(x, 0.14, 1.91, 3.52, {
        door: true,
        trim: 0.23,
        arch: 0.44,
        frame: ivory,
        fan: true,
      })
      f.gable(x, portal + 0.2, 2.8, 0.72, ivory, 0, 0.26)
      f.band(portal + 0.05, 0.13, 0.36, chalk, x, 2.8)
      f.steps(x, 2.6, 1)
    } else {
      const head = f.window(x, 1.12, 1.52, 2.23, { arch: 0.33, trim: 0.145, frame: '#68483a' })
      f.box(x, head - 0.13, 0.24, 0.31, 0.236, chalk, 0.057)
    }
    for (const y of [5.06, 8.29, 11.61])
      f.window(x, y, 1.26, 1.82, { trim: 0.036, frame: y < 7 ? wood : chalk })
    if (i % 4 === 0 || i === 20) f.pier(x + d * (i === 20 ? 0.36 : -0.36), 7.8, 0.35, 6.32)
  })
}
function pharmacy(f) {
  const { w } = f
  f.wall([[0, 2.24, '#c38f68']], 0.29, '#7d5e51')
  f.crown(true)
  const step = w / 13
  for (const [first, n] of [
    [0, 2],
    [5, 3],
    [11, 2],
  ]) {
    const c = (first + n / 2) * step
    f.rect(c, 2.25, n * step, 8.21, 0.074, '#f3d9b3')
    for (const d of [-1, 1]) f.pier(c + d * ((n * step) / 2 - 0.385), 0, 0.76, 10.46, chalk, 0.336)
    f.gable(c, 10.47, n * step + 0.13, n === 3 ? 1.22 : 0.91, '#f1d0a6', n === 3 ? 0.227 : 0)
  }
  bays(13, 0, w, (x, i) => {
    const balcony = i === 3 || i === 9
    const entrance = i === 0 || i === 11 || i === 1 || i === 12
    if (entrance) return
    f.window(x, balcony ? 2.46 : 3.28, 1.34, balcony ? 2.85 : 2.03, { trim: 0.107 })
    f.window(x, balcony ? 6.46 : 7.3, 1.34, balcony ? 2.79 : 1.95, { trim: 0.107 })
    if (balcony) {
      f.balcony(x, 2.46, 2.27)
      f.balcony(x, 6.46, 2.27)
    }
    if (i < 8) f.window(x, 0.09, step * 0.79, 1.94, { door: i === 3, shop: true, trim: 0.07 })
    else f.rect(x, 0.32, step * 0.7, 0.95, 0.101, '#61453a')
  })
  for (const x of [step, w - step]) {
    f.window(x, 0.585, 1.6, 2.82, { door: true, frame: wood, trim: 0.17, arch: 0.3 })
    f.steps(x, 2.76, 4)
    f.window(x, 6.78, 1.54, 2.18, { trim: 0.095 })
  }
  const x = w - step
  f.label('АПТЕКА', x, 3.91, 3.9, 0.78, 0.2, '#175039', null, true)
  const cross = x + 1.47
  f.box(cross, 3.51, 0.049, 0.05, 1.02, iron)
  f.box(cross, 2.89, 0.22, 0.66, 1.09, '#107248', 0.94)
  f.box(cross, 3.1, 0.66, 0.22, 1.1, '#107248', 0.94)
  f.label('11', x - 1.49, 2.16, 0.63, 0.45, 0.2, ivory, '#694633')
}
function thirteen(f) {
  const { w } = f
  f.wall([[0, 2.12, '#6b3529']], 0.31, '#412f29')
  f.brickwork(0.33, 2.11, '#aa785c')
  f.band(2.13, 0.185, 0.27, '#49362c')
  f.band(5.47, 0.095, 0.15)
  f.crown()
  for (let j = 0; j < 7; j++)
    bays(24, 0, w, (x, i, d) => {
      if (variation(j * 24 + i) > 0.58) f.rect(x, 0.34 + j * 0.237, d * 0.973, 0.226, 0.069, '#b67650', 0.7)
    })
  bays(7, 0.6, w - 0.6, (x, i) => {
    f.window(x, 2.48, 1.24, 2.28, { trim: 0.052, grille: i % 3 === 0 })
    f.window(x, 6.87, 1.17, 2.08, { trim: 0.076 })
    if (i === 3) f.window(x, 0.045, 1.54, 1.91, { trim: 0.1, frame: wood, door: true, arch: 0.35, fan: true })
    else if (i % 2 === 0)
      f.window(x, 0.4, 0.73, 1.04, { trim: 0.1, arch: 0.31, frame: '#6e3828', casing: '#824833', panes: 1 })
  })
  f.label('У  МОСТА', w * 0.5, 2.02, 2.35, 0.44, 0.302, ivory, '#532f25', true)
}
function fifteen(f) {
  const { w } = f
  f.wall([[0, 2.42, '#a66748']], 0.42, '#786050')
  f.brickwork(0.4, 2.36, '#dfaa87')
  f.band(2.38)
  f.band(6.56)
  f.crown()
  // Irregular missing plaster along the cornice and near the end wall.
  for (let i = 0; i < 115; i++) {
    const x = variation(i * 4) * (w - 0.72) + 0.36
    const y = 10.1 - 0.39 * variation(i * 15) ** 3 - (x > w * 0.85 ? 1.3 * variation(i) : 0)
    f.rect(
      x,
      y,
      0.13 + 0.52 * variation(i + 5),
      0.09 + 0.22 * variation(i + 3),
      0.06 + i * 0.000046,
      i % 4 === 0 ? '#a46545' : '#b99b6d',
    )
  }
  bays(16, 0.4, w - 0.4, (x, i, d) => {
    const door = i === 4 || i === 12
    if (door) {
      f.window(x, 0.27, 1.62, 2.92, { door: true, trim: 0.17, frame: i === 4 ? chalk : wood })
      f.steps(x, d * 0.96, 2)
      f.band(3.25, 0.12, 0.58, ivory, x, d)
    } else {
      f.window(x, 0.58, 1.14, 1.55, { trim: 0.072, shop: true })
      f.window(x, 3.46, 1.36, 2.28, { trim: 0.135 })
      f.band(5.87, 0.13, 0.235, ivory, x, 1.91)
      f.rect(x, 2.61, 1.47, 0.54, 0.092, ivory)
      f.rect(x, 2.68, 1.27, 0.39, 0.098, '#cca864')
    }
    f.window(x, 7.76, 1.13, 1.78, { trim: 0.088 })
  })
  f.label('КОНДИТЕРСКАЯ', w * 0.895, 2.24, w * 0.19, 0.45, 0.29, wood, ivory, true)
}

// Long ranges with a monumental order at the first floor and shops below.
function arcade(f, id) {
  const { w } = f,
    is24 = id === '24/26'
  const n = is24 ? 29 : 23,
    d = (w - 0.92) / n,
    at = (i) => 0.46 + d * (i + 0.5)
  const centers = is24 ? [5, 23] : [5, 17]
  f.wall([[0, 4.52, is24 ? '#e19a61' : '#a76253']], 0.58, is24 ? '#91522e' : '#77362d')
  for (let i = 1; i < 6; i++) f.rect(w / 2, 0.56 + i * 0.58, w, 0.058, 0.081, ivory)
  f.band(4.5, 0.17, 0.22)
  f.band(4.72, 0.085)
  f.crown(true)
  for (const i of centers) {
    const x = at(i),
      span = d * 5
    f.gable(x, 12.78, span, 2.14, f.color, 0.31, 0.234)
    f.band(12.7, 0.2, 0.43, ivory, x, span + 0.18)
    for (const a of [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]) f.pier(x + a * d, 4.74, 0.5, 7.77)
  }
  bays(n, 0.46, w - 0.46, (x, i) => {
    const portal = centers.includes(i)
    const shop = i % 6 === 1 || i % 6 === 3
    if (portal) {
      const head = f.window(x, 0.04, d * 1.22, 3.98, {
        trim: 0.14,
        arch: 1.04,
        door: true,
        frame: iron,
        casing: ivory,
        shop: true,
      })
      f.box(x, head - 0.14, 0.34, 0.45, 0.27, ivory, 0.055)
    } else {
      const head = f.window(x, shop ? 0.18 : 0.86, d * 0.72, shop ? 3.36 : 2.71, {
        trim: 0.145,
        arch: d * 0.33,
        door: shop,
        shop: true,
        panes: 2,
        frame: shop ? iron : wood,
      })
      f.box(x, head - 0.035, 0.22, 0.21, 0.23, ivory, 0.042)
    }
    for (const y of [5.26, 9.23]) {
      f.window(x, y, portal ? 1.65 : 1.28, 2.28, { trim: 0.09 })
      if (y > 7 && portal && is24) f.balcony(x, y, 2.28, true)
    }
  })
  if (!is24) {
    f.canopy(w * 0.81, 3.54, w * 0.19, '#af8762')
    f.label('КАФЕ', w * 0.65, 3.82, 3.22, 0.49, 0.18, ivory, '#713930', true)
  } else {
    f.label('ОРЛОВСКИЙ  СУВЕНИР', w * 0.627, 3.73, 9.5, 0.61, 0.255, '#7a322c', null, true)
    f.canopy(w * 0.92, 3.36, w * 0.116, '#863d29')
  }
}
function trading(f, id) {
  const { w } = f,
    side = id === '17-side',
    n = side ? 17 : 9
  f.wall([[0, 5.02, '#c87362']], 0.69, '#744a43')
  for (let i = 1; i < 7; i++) f.rect(w / 2, 0.7 + i * 0.52, w, 0.045, 0.089, ivory)
  f.band(5.05, 0.17, 0.24)
  f.crown(true)
  bays(n, 0.2, w - 0.2, (x, i, d) => {
    const end = i === 0 || i === n - 1
    const entrance = side ? i === 0 || i === 9 : i === n - 1 || i === 1
    const half = Math.floor(n / 2)
    if (end || i === half) {
      for (const sign of [-1, 1]) f.pier(x + sign * (d / 2 - 0.23), 4.97, 0.46, 7.62, chalk, 0.295)
      f.gable(x, 13.43, d * 1.014, 0.72, f.color)
      f.box(x, 12.62, d, 1, 0.176, f.color)
      f.band(13.45, 0.14, 0.257, chalk, x, d)
    }
    f.window(x, entrance ? 0.45 : 1.63, d * 0.72, entrance ? 4.12 : 2.96, {
      arch: d * 0.35,
      trim: 0.17,
      door: entrance,
      frame: entrance ? ivory : wood,
      shop: true,
      fan: true,
    })
    if (entrance) f.steps(x, d * 0.87, 3)
    const large = side && i === half
    if (large) f.window(x, 5.38, d * 0.68, 6.4, { arch: 0.98, panes: 3, fan: true })
    else {
      f.window(x, 5.86, 1.44, 2.37, { trim: 0.13 })
      f.window(x, 9.74, 1.43, 2.02, { trim: 0.087, arch: end ? 0.65 : 0 })
      if (i % 2 === 0 && !end) f.gable(x, 8.48, 1.96, 0.49, ivory)
      if (i === 1 || i === n - 2) f.balcony(x, 5.76, 1.94)
    }
  })
  f.label('ТОРГОВЫЙ  ДОМ', w * 0.5, 4.17, 6.2, 0.72, 0.28, wood, ivory, true)
}
function jordan(f, id) {
  const { w } = f,
    side = id === '19-side',
    is21 = id === '21'
  const n = side ? 12 : is21 ? 9 : 18
  f.wall([[0, 4.25, '#e1ba86']], 0.76, '#7a7981')
  f.band(4.32, 0.16)
  f.band(4.58, 0.07)
  f.crown()
  bays(n, 0.32, w - 0.32, (x, i, d) => {
    const door = !side && (is21 ? i === 2 : i === 5 || i === 14)
    const different = is21 && i > 2
    f.window(x, door ? 0.17 : 0.94, d * 0.65, door ? 3.27 : 2.46, {
      trim: 0.09,
      arch: different ? 0 : 0.29,
      door,
      shop: true,
      panes: door ? 2 : 1,
      frame: door ? wood : chalk,
    })
    if (!different) f.bow(x, 3.47, d * 0.5, 0.53, 0.065, 0.114, ivory)
    else f.band(3.43, 0.09, 0.19, ivory, x, d * 0.72)
    f.window(x, 5.1, d * 0.6, 2.74, { trim: 0.14, arch: different ? 0 : d * 0.3, panes: 2 })
    if (different) f.bow(x, 7.32, d * 0.4, 0.78, 0.095, 0.15, ivory)
    f.rect(x, 4.71, d * 0.72, 0.33, 0.083, chalk)
    f.rect(x, 4.77, d * 0.62, 0.21, 0.098, '#d7b982')
    if (door) {
      f.steps(x, d * 0.89, 1)
      f.canopy(x, 3.52, d * 0.99, iron, 1.32)
    } else if (i >= 5 && i <= 7 && !is21 && !side) f.canopy(x, 3.12, d * 0.82, '#276251', 0.86)
    if (i % 5 === 4 && i < n - 1) f.pipe(x + d * 0.5, '#8e8171')
  })
}
// Individually cast letters on the cinema, including their dark returns. A
// tiny alphabet drawn on a 10×10 grid avoids relying on installed fonts.
const foundry = {
  П: [
    [
      0, 0, 4, 0, 4, 1, 3, 1, 3, 8.5, 7, 8.5, 7, 1, 6, 1, 6, 0, 10, 0, 10, 1, 9, 1, 9, 9, 10, 9, 10, 10, 0,
      10, 0, 9, 1, 9, 1, 1, 0, 1,
    ],
  ],
  О: [
    [0, 2, 2, 0, 8, 0, 10, 2, 10, 8, 8, 10, 2, 10, 0, 8],
    [2.4, 2.5, 2.4, 7.5, 3.4, 8.5, 6.6, 8.5, 7.6, 7.5, 7.6, 2.5, 6.6, 1.5, 3.4, 1.5],
  ],
  Б: [
    [
      0, 0, 8, 0, 10, 2, 10, 4, 8, 6, 3, 6, 3, 8.5, 8, 8.5, 8, 7.5, 10, 7.5, 10, 10, 0, 10, 0, 9, 1, 9, 1, 1,
      0, 1,
    ],
    [3, 1.5, 3, 4.5, 7, 4.5, 7.7, 3.8, 7.7, 2.2, 7, 1.5],
  ],
  Е: [
    [
      0, 0, 10, 0, 10, 2.5, 8, 2.5, 8, 1.5, 3, 1.5, 3, 4.3, 7, 4.3, 7, 5.7, 3, 5.7, 3, 8.5, 8, 8.5, 8, 7.5,
      10, 7.5, 10, 10, 0, 10, 0, 9, 1, 9, 1, 1, 0, 1,
    ],
  ],
  Д: [
    [
      0, -1.3, 1.7, -1.3, 1.7, 0, 8.3, 0, 8.3, -1.3, 10, -1.3, 10, 1.5, 9, 1.5, 9, 9, 10, 9, 10, 10, 2, 10, 2,
      9, 3, 9, 1, 1.5, 0, 1.5,
    ],
    [3, 1.5, 4.8, 8.5, 7, 8.5, 7, 1.5],
  ],
  А: [
    [
      0, 0, 3.4, 0, 3.4, 1, 2.7, 1, 3.3, 3, 6.7, 3, 7.3, 1, 6.6, 1, 6.6, 0, 10, 0, 10, 1, 9.3, 1, 6, 10, 4,
      10, 0.7, 1, 0, 1,
    ],
    [3.75, 4.4, 5, 8.1, 6.25, 4.4],
  ],
  К: [
    [
      0, 0, 3, 0, 3, 4.4, 4.5, 4.4, 7.2, 0, 10, 0, 6.3, 5, 10, 10, 7.2, 10, 4.5, 5.8, 3, 5.8, 3, 10, 0, 10, 0,
      9, 1, 9, 1, 1, 0, 1,
    ],
  ],
  И: [
    [
      0, 0, 3, 0, 7, 6.3, 7, 0, 10, 0, 10, 1, 9, 1, 9, 9, 10, 9, 10, 10, 7, 10, 3, 3.7, 3, 10, 0, 10, 0, 9, 1,
      9, 1, 1, 0, 1,
    ],
  ],
  Н: [
    [
      0, 0, 3, 0, 3, 4.3, 7, 4.3, 7, 0, 10, 0, 10, 1, 9, 1, 9, 9, 10, 9, 10, 10, 7, 10, 7, 5.7, 3, 5.7, 3, 10,
      0, 10, 0, 9, 1, 9, 1, 1, 0, 1,
    ],
  ],
}
function castLetter(f, letter, x, y, angle, height) {
  const parts = foundry[letter].map((path) => {
    const ring = []
    for (let i = 0; i < path.length; i += 2) ring.push(new THREE.Vector2(path[i] - 5, path[i + 1] - 5))
    return ring
  })
  const cos = Math.cos(angle),
    sin = Math.sin(angle)
  const place = (p, z, offset = 0) => {
    const dx = p.x * 0.084 * height,
      dy = p.y * 0.1 * height
    return [x + cos * dx - sin * dy + offset * 0.49, y + sin * dx + cos * dy - offset, z]
  }
  const vertices = parts.flat()
  for (const tri of THREE.ShapeUtils.triangulateShape(parts[0], parts.slice(1))) {
    f.solid.face(
      tri.map((i) => place(vertices[i], 2.273, 0.084)),
      '#705a4d',
    )
    f.zinc.face(
      tri.map((i) => place(vertices[i], 2.423)),
      chalk,
    )
  }
  for (const ring of parts) {
    ring.forEach((v, i) => {
      const b = ring[(i + 1) % ring.length]
      const a0 = place(v, 2.423),
        b0 = place(b, 2.423)
      f.zinc.face([a0, place(v, 2.24), place(b, 2.24), b0], '#886652')
      f.line(a0[0], a0[1], b0[0], b0[1], 0.053, 2.414, '#937765')
    })
  }
}
// Original, non-film-specific designs in the poster cases. They are behind
// the columns (and cast no extra draw call per print).
function playbill(f, x, i) {
  const warm = i % 2 === 0,
    ink = warm ? '#77382a' : '#244664'
  f.box(x, 1.63, 1.62, 3.54, 0.249, wood, 0.06)
  f.box(x, 1.67, 1.55, 3.46, 0.262, ivory, 0.245)
  f.rect(x, 1.73, 1.42, 2.98, 0.275, ink)
  f.label(warm ? 'С К О Р О' : 'СЕГОДНЯ', x, 4.76, 1.41, 0.33, 0.287, ink)
  const y = warm ? 3.76 : 4.05
  f.bow(x, y, 0.002, 0.001, 0.55, 0.31, warm ? '#e39446' : '#9daab3', 24, 0, 2 * PI)
  for (let j = 0; j < 5; j++) {
    const u = x - 0.7 + 0.28 * j,
      v = 2.58 + 0.18 * ((i + j * 3) % 5)
    f.solid.face(
      [
        [u, 2.25, 0.331],
        [u + 0.28, 2.25, 0.331],
        [u + 0.28, v, 0.331],
        [u, v + 0.31, 0.331],
      ],
      iron,
    )
    f.rect(u + 0.14, v - 0.18, 0.065, 0.114, 0.34, '#dabb80')
  }
  for (let j = 0; j < 3; j++) f.rect(x, 1.87 + j * 0.105, 0.76 + j * 0.21, 0.04, 0.327, ivory)
}
function cinema(f) {
  const { w } = f,
    c = w / 2
  f.wall([], 1.1, '#61544c')
  f.box(c, 0.88, w, 0.24, 2.28, '#b09072')
  f.steps(c, w, 7, 2.14)
  for (const d of [-1, 1]) {
    const len = w / 2 - 3.54,
      x = c + d * (3.54 + len / 2)
    f.box(x, 6.94, len, 1.92, 2.23, ivory)
    f.band(6.88, 0.19, 2.3, chalk, x, len)
    f.band(7.85, 0.2, 2.4, chalk, x, len)
    f.band(8.13, 0.14, 2.38, ivory, x, len)
    bays(5, x - len / 2, x + len / 2, (xx) => f.column(xx, 1.08, 1.57, 0.412, 5.87, ivory, 20))
    for (let i = 0; i < 4; i++) {
      const xx = c + d * (3.54 + ((i + 1) * len) / 5)
      f.window(xx, 1.2, 1.79, 4.37, { arch: 0.78, trim: 0.115, panes: 2, door: i > 1, shop: true, fan: true })
      if (i < 2) playbill(f, xx, i + (d < 0 ? 1 : 0))
    }
  }
  f.box(c, 8.75, 8.45, 3.31, 0.048, f.color, -0.37)
  f.window(c, 1.08, 1.96, 2.97, { trim: 0.19, door: true, panes: 2 })
  for (const d of [-1, 1]) {
    f.window(c + d * 1.86, 1.21, 0.77, 2.94, { trim: 0.17, panes: 1, shop: true })
    f.pier(c + d * 2.61, 1.18, 0.44, 3.23, chalk, 0.35)
  }
  f.window(c, 4.66, 5.21, 4.87, { arch: 2.52, trim: 0.155, panes: 6, fan: true })
  for (let j = 1; j < 5; j++) f.box(c, 4.66 + j * 0.47, 5.21, 0.041, 0.183, chalk, 0.147)
  f.bow(c, 7.01, 1.23, 1.18, 0.055, 0.186, chalk, 24)
  f.bow(c, 7.01, 0.5, 0.47, 0.075, 0.188, chalk, 18)
  f.box(c, 4.32, 5.35, 0.27, 0.68, chalk)
  // The barrel-vaulted entrance cuts into the tympanum; a curved soffit
  // reaches back to the round fanlight instead of a painted black arch.
  const r = 3.54,
    top = 7.07
  for (let i = 0; i < 32; i++) {
    const a = (PI * i) / 32,
      b = (PI * (i + 1)) / 32
    const arc = (t, z, radius = r) => [c + radius * Math.cos(t), top + radius * Math.sin(t), z]
    const A = arc(a, 2.24),
      B = arc(b, 2.24)
    f.solid.face([B, arc(b, 0.052), arc(a, 0.052), A], ivory, 0.85)
    for (const z of [0.2, 0.89, 1.58]) {
      const l = a + 0.017,
        q = b - 0.017,
        radius = r - 0.026
      f.solid.face(
        [arc(q, z + 0.52, radius), arc(q, z, radius), arc(l, z, radius), arc(l, z + 0.52, radius)],
        '#b6a086',
      )
    }
    f.solid.face([B, A, [A[0], 11.32, 2.24], [B[0], 11.32, 2.24]], ivory)
  }
  // Wings of the pediment terminate at the arch rather than occluding it.
  for (const s of [-1, 1]) {
    const l = c + s * r,
      e = c + (s * w) / 2
    const a = [e, 8.82, 2.24],
      b = [l, 8.82, 2.24],
      u = [l, 12.23, 2.24]
    f.solid.face(s < 0 ? [a, b, u] : [b, a, u], ivory)
    f.line(e, 8.82, c, 13.15, 0.32, 2.29, chalk)
    f.line(e, 9.04, c, 13.37, 0.115, 2.32, stone)
    f.line(e, 8.55, c, 12.88, 0.085, 2.281, '#c7ab8e')
    const side = [
      [e, 9.04, 2.31],
      [c, 13.37, 2.31],
      [c, 13.37, -7.2],
      [e, 9.04, -7.2],
    ]
    f.zinc.face(s < 0 ? side : side.reverse(), '#625d57')
  }
  f.box(c, 11.32, 2 * r, 0.91, 2.24, ivory)
  f.solid.face(
    [
      [c - r, 12.23, 2.24],
      [c + r, 12.23, 2.24],
      [c, 13.15, 2.24],
    ],
    ivory,
  )
  f.solid.face(
    [
      [w, 9.04, -7.2],
      [0, 9.04, -7.2],
      [c, 13.37, -7.2],
    ],
    f.color,
  )
  f.bow(c, top, r, r, 0.25, 2.32, chalk, 32)
  f.bow(c, top, r + 0.27, r + 0.27, 0.09, 2.37, stone, 32)
  ;[...'ПОБЕДА'].forEach((letter, i) => {
    const a = PI * (0.755 - i * 0.102)
    castLetter(f, letter, c + 4.55 * Math.cos(a), top + 4.55 * Math.sin(a), a - PI / 2, 0.86)
  })
  ;[...'КИНО'].forEach((letter, i) => castLetter(f, letter, c - 8.08 + 0.91 * i, 9.51, 0, 0.81))
}
function philAndCafe(f) {
  // One mapped outline includes both the concert office and its neighbour.
  const { w } = f,
    a = w * 0.52,
    b = w - a,
    c = a + b / 2
  f.wall([[0, 3.34, '#a5c6a9']], 0.65, '#605e58')
  f.rect(a / 2, 0.65, a, 8.55, 0.059, '#efd5a2')
  f.band(3.45, 0.17)
  f.crown()
  for (let i = 0; i < 6; i++) f.rect(w / 2, 0.81 + i * 0.431, w, 0.031, 0.067, '#9b8c72')
  bays(11, 0.11, a - 0.11, (x, i, d) => {
    const door = i === 6 || i === 2
    f.window(x, door ? 0.155 : 0.78, door ? 1.99 : 1.27, door ? 2.78 : 1.89, {
      door,
      trim: 0.115,
      frame: door ? wood : ivory,
      grille: !door,
      arch: i === 2 ? 0.28 : 0,
    })
    f.window(x, 4.0, 1.24, 1.64, { trim: 0.09 })
    f.window(x, 6.91, 1.24, 1.63, { trim: 0.095 })
    if (door) {
      f.balcony(x, 6.84, d * 0.84)
      f.band(8.66, 0.15, 0.28, ivory, x, 1.76)
      f.steps(x, d * 0.84, 1)
    }
  })
  f.label('ФИЛАРМОНИЯ', a * 0.224, 2.81, 3.49, 0.62, 0.27, ivory, '#773429', true)
  bays(11, a + 0.12, w - 0.12, (x, i, d) => {
    const door = i === 5 || i === 0
    f.window(x, 0.23, d * 0.69, 2.98, { trim: 0.17, door, shop: true, frame: '#6b5b4a' })
    f.window(x, 5.19, 1.3, 2.6, { trim: 0.16 })
    f.bow(x, 7.91, 0.85, 0.35, 0.135, 0.198, ivory)
    f.band(4.82, 0.095, 0.21, ivory, x, 1.67)
  })
  f.band(4.01, 0.14, 0.19, ivory, c, b)
  f.gable(c, 9.36, b * 0.31, 1.45, '#ebe6cd', 0.15)
  f.balcony(c, 4.64, b * 0.25)
  f.label('Ягодка', c, 3.36, 5.9, 0.86, 0.27, '#932e2b', ivory, true)
}
function thirty(f) {
  const { w } = f
  f.wall([[0, 4.15, '#928473']], 0.32, '#542c25')
  f.band(4.19)
  f.band(11.57, 0.12)
  f.crown()
  bays(13, 0.25, w - 0.25, (x, i, d) => {
    f.window(x, 0.28, d * 0.81, 3.49, {
      trim: 0.18,
      arch: i === 0 ? 0.5 : d * 0.37,
      frame: wood,
      door: i === 2 || i === 11,
      shop: true,
    })
    for (const y of [4.93, 8.58]) f.window(x, y, d * 0.58, 2.05, { trim: 0.152, frame: wood })
    if (i === 2 || i === 11) {
      f.gable(x, 13.69, d * 2.9, 1.21, '#c1b6ab', 0, 0.227)
      f.box(x, 12.13, d * 2.85, 1.63, 0.163, '#c1b6ab')
      f.window(x, 11.71, 1.52, 1.91, { trim: 0.15, arch: 0.75, frame: wood, z: 0.209, fan: true })
      for (const sign of [-1, 1]) f.pier(x + sign * d * 1.46, 4.14, 0.44, 9.51, ivory, 0.33)
      f.balcony(x, 8.47, 2.23)
    }
  })
}
function whiteRange(f) {
  const { w } = f
  f.wall([[0, 4.07, '#e8c799']], 0.35, '#b97d61')
  f.band(4.14, 0.19)
  f.band(8.12, 0.08)
  f.crown(true)
  bays(25, 0.65, w - 0.65, (x, i, d) => {
    const cafe = i < 6
    f.window(x, cafe ? 0.27 : 1.02, d * (cafe ? 0.89 : 0.58), cafe ? 3.19 : 2.42, {
      trim: 0.084,
      shop: cafe,
      door: i === 3 || i === 14,
      frame: cafe ? wood : chalk,
    })
    f.window(x, 4.98, 1.32, 2.49, { trim: 0.155, arch: 0.202 })
    f.band(7.59, 0.093, 0.23, ivory, x, 1.74)
    f.window(x, 8.94, 1.26, 2.5, { trim: 0.134 })
  })
  const width = w * 0.243
  f.canopy(width / 2, 3.24, width, '#523d2d', 2.08)
  f.label('КОФЕЙНЯ', width / 2, 2.97, 6.44, 0.55, 2.14, ivory, '#4e3727', true)
  for (let j = 0; j < 4; j++) f.box(width / 2, 0.19 + j * 0.165, width, 0.072, 2.01, wood, 1.92)
  bays(7, 0, width, (x) => f.box(x, 0, 0.088, 3.24, 2.04, iron, 1.95))
}

// Northern gateway to the pedestrian street.
function hotel(f, id) {
  const { w } = f,
    main = id === '36'
  const left = main ? w * 0.204 : 0
  f.wall([[0, 3.98, '#776654']], 0.42, '#514c4a')
  f.band(3.83, 0.16, 0.47, stone)
  f.band(20.24, 0.23, 0.33, '#c6af8e')
  f.band(21.54, 0.2, 0.43, '#a79176')
  const count = main ? 10 : Math.round(w / 2.95)
  bays(count, left, w, (x, i, d) => {
    f.window(x, 0.26, d * 0.9, 3.42, {
      trim: 0.046,
      frame: main ? '#d2cbc0' : iron,
      panes: 3,
      shop: true,
      door: i === Math.floor(count / 2),
    })
    for (let j = 0; j < 5; j++) {
      const y = 4.52 + j * 3.14
      f.window(x, y, d * 0.77, 2.13, { trim: 0.061, panes: 3, frame: ivory })
    }
  })
  if (main) {
    // Abstract tesserae stand in for the coloured field; no mural reproduction.
    const tiles = ['#7d5140', '#9e5541', '#c49e60', '#bdaf8b', '#709387', '#dbc79e', '#494743']
    for (let j = 0; j < 60; j++)
      bays(22, 0.24, left - 0.32, (x, i, d) => {
        const v = Math.sin(i * 0.27 + j * 0.42) + Math.sin(i * 0.83 - j * 0.21) + Math.cos(j * 0.19)
        const idx = Math.floor((v + 3) * 1.12 + variation(i * j) * 0.4) % tiles.length
        f.rect(x, 4.3 + j * 0.275, d * 0.988, 0.272, 0.095, tiles[idx], 0.81 + variation(i + 132 * j) * 0.28)
      })
    for (let j = 0; j < 5; j++) {
      f.box((left + w) / 2, 4.15 + j * 3.14, w - left, 1.28, 1.165, '#c1aa89', 0.062)
      f.box((left + w) / 2, 5.4 + j * 3.14, w - left, 0.13, 1.207, '#dfceac', 0.063)
    }
    for (let i = 0; i < 6; i++) {
      const x = left + 0.17 + ((w - left - 0.52) * i) / 5
      f.pier(x, 3.96, 0.49, 17.41, '#c4ab84', 1.25)
      f.box(x, 19.82, 0.21, 0.33, 1.315, iron, 1.17)
    }
    f.box(w / 2, 3.36, w, 1.05, 1.97, '#dfdcd0')
    f.rect(w / 2, 3.41, w, 0.055, 1.99, '#ad3b29')
    f.label('САЛЮТ', w * 0.557, 3.36, 8.29, 1.13, 2.038, '#b62325')
    f.label('Г О С Т И Н И Ц А', w * 0.257, 3.62, w * 0.327, 0.46, 2.035, iron)
    f.label('Р Е С Т О Р А Н', w * 0.834, 3.62, w * 0.296, 0.46, 2.035, iron)
  } else {
    for (let i = 1; i < 5; i++) f.band(4.1 + i * 3.14, 0.11, 0.21, '#d7c3a5')
    f.box(w / 2, 3.37, w, 0.61, 1.16, '#e1ddc8')
    bays(Math.round(w / 6), 0.2, w - 0.2, (x) => f.pier(x, 0.02, 0.28, 3.34, '#c7bdab', 1.12))
  }
}

function bank(f, id) {
  const { w } = f,
    c = w / 2,
    main = id === '39',
    short = id === '39-side'
  const olive = '#778e62',
    cream = '#fff8d8',
    roof = '#3d704d'
  const n = main ? 5 : short ? 3 : 11
  f.wall([], 0.56, '#566054')
  f.crown(true, cream)
  f.band(4.87, 0.17, 0.22, cream)
  f.band(10.21, 0.25, 0.29, cream)
  bays(n, 0.25, w - 0.25, (x, i, d) => {
    const outer = i === 0 || i === n - 1
    const width = d * (outer && main ? 0.64 : 0.69)
    for (const [y, h] of [
      [0.91, 3.2],
      [5.49, 3.89],
      [11.03, 2.98],
    ]) {
      const arch = outer && main && y < 2 ? 0.98 : 0
      f.window(x, y, width, h, {
        trim: 0.135,
        arch,
        casing: cream,
        frame: cream,
        panes: main ? (outer ? 2 : 3) : 3,
        z: 0.143,
        shop: y < 2,
      })
    }
    if (!i) return
    const post = x - d / 2
    const fluted = !main || i === 1 || i === n - 1
    if (fluted) {
      f.box(post, 0, 0.81, 4.97, 0.344, olive)
      f.pier(post, 4.95, 0.74, 5.56, cream, 0.37)
      for (let j = -1; j <= 1; j++) f.rect(post + j * 0.177, 5.38, 0.038, 4.49, 0.38, '#a29264')
      f.box(post, 10.36, 1.03, 0.39, 0.39, olive)
      f.box(post, 10.74, 0.84, 0.19, 0.42, cream)
    }
  })
  for (const x of [0.33, w - 0.33]) {
    f.pier(x, 0.53, 0.52, 13.95, cream, 0.31)
    f.box(x, 0.55, 0.56, 4.24, 0.33, olive)
  }
  if (!main) return

  // Sloped, standing-seam green roof and stepped clock crest.
  const a = w * 0.408,
    b = w * 0.258
  f.solid.face(
    [
      [c - a, 14.74, 0],
      [c + a, 14.74, 0],
      [c + b, 18.86, -1.92],
      [c - b, 18.86, -1.92],
    ],
    roof,
  )
  f.solid.face(
    [
      [c - a, 14.74, -8],
      [c - a, 14.74, 0],
      [c - b, 18.86, -1.92],
      [c - b, 18.86, -6.12],
    ],
    roof,
    0.79,
  )
  f.solid.face(
    [
      [c + a, 14.74, 0],
      [c + a, 14.74, -8],
      [c + b, 18.86, -6.12],
      [c + b, 18.86, -1.92],
    ],
    roof,
    0.86,
  )
  f.solid.face(
    [
      [c - b, 18.86, -1.92],
      [c + b, 18.86, -1.92],
      [c + b, 18.86, -6.12],
      [c - b, 18.86, -6.12],
    ],
    roof,
  )
  for (let j = -20; j <= 20; j++) {
    const x = c + (j * a) / 20,
      y = c + (j * b) / 20
    f.solid.face(
      [
        [x - 0.036, 14.78, 0.036],
        [x + 0.036, 14.78, 0.036],
        [y + 0.028, 18.88, -1.87],
        [y - 0.028, 18.88, -1.87],
      ],
      '#234a37',
    )
  }
  f.box(c, 18.74, b * 2, 0.22, -1.73, roof, -2.14)
  f.box(c, 19.63, b * 1.9, 0.041, -1.86, iron, -1.94)
  bays(15, c - b * 0.94, c + b * 0.94, (x) =>
    f.bow(x, 19.32, 0.293, 0.311, 0.032, -1.87, iron, 14, 0, 2 * PI),
  )
  f.box(c, 14.31, w * 0.5, 1.02, 0.37, cream)
  f.box(c, 15, w * 0.34, 0.87, 0.38, cream)
  f.box(c, 15.46, 3.61, 0.91, 0.391, cream)
  f.semicircle(c, 16.18, 1.81, 1.19, 0.401, cream)
  for (const s of [-1, 1]) {
    f.pier(c + s * 1.94, 14.69, 0.35, 1.94, cream, 0.44)
    f.pier(c + s * 4.09, 14.74, 0.36, 0.91, cream, 0.44)
  }
  for (const s of [-1, 1]) {
    const next = c + s * 1.95
    for (let j = 0; j < 2; j++) {
      const xx = j === 0 ? next : c + s * 4.09,
        yy = j === 0 ? 16.65 : 15.65
      f.bow(xx, yy + 0.2, 0.001, 0.001, 0.21, 0.49, cream, 16, 0, 2 * PI)
      f.bow(xx, yy + 0.2, 0.2, 0.2, 0.026, 0.495, olive, 16, 0, 2 * PI)
    }
    for (let j = 0; j < 7; j++)
      f.bow(c + s * (4.57 + j * 0.61), 15.08, 0.291, 0.291, 0.031, 0.239, iron, 14, 0, 2 * PI)
    f.box(c + s * 6.37, 15.38, 4.27, 0.039, 0.249, iron, 0.2)
  }
  const cy = 15.97
  f.bow(c, cy, 0.001, 0.001, 0.935, 0.438, '#fffada', 48, 0, 2 * PI)
  f.bow(c, cy, 0.91, 0.91, 0.13, 0.453, gold, 48, 0, 2 * PI)
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6
    f.line(
      c + 0.68 * Math.sin(a),
      cy + 0.68 * Math.cos(a),
      c + 0.84 * Math.sin(a),
      cy + 0.84 * Math.cos(a),
      0.058,
      0.465,
      iron,
    )
  }
  f.line(c, cy, c - 0.39, cy + 0.24, 0.081, 0.48, iron)
  f.line(c, cy, c + 0.56, cy + 0.4, 0.065, 0.49, iron)
  f.label('ЦЕНТРАЛЬНЫЙ БАНКЕТНЫЙ ЗАЛ', c, 9.61, w * 0.495, 0.47, 0.45, '#363e3c')
}
function post(f, id) {
  const { w } = f,
    side = id === '43-side'
  const portico = Math.min(24, w * 0.46),
    x = side ? portico / 2 : w - portico / 2
  const wing = w - portico,
    a = side ? portico : 0
  const cream = '#f6dfb4'
  f.wall([[0, 4.63, '#b75640']], 0.93, '#70625a')
  for (let i = 0; i < 6; i++) f.rect(w / 2, 1.12 + i * 0.57, w, 0.045, 0.086, '#ebc4a7')
  f.band(4.56, 0.19, 0.35, cream)
  f.band(14.98, 0.17, 0.22, cream)
  f.crown(true, cream)
  const n = Math.round(wing / 3.46)
  bays(n, a + 0.47, a + wing - 0.47, (xx, i, d) => {
    f.window(xx, 1.34, d * 0.43, 2.15, { grille: true })
    for (const y of [5.67, 10.32]) f.window(xx, y, d * 0.49, 3.04, { trim: 0.102, panes: 2 })
    if (i % 2 === 0) f.pier(xx - d * 0.5, 4.81, 0.49, 10.09, cream, 0.2)
  })
  const len = portico * 0.73
  f.rect(x, 4.74, len, 10.25, 0.071, '#a58763')
  bays(5, x - len / 2, x + len / 2, (xx, i, d) => {
    const door = i === 2 && !side
    f.window(xx, door ? 0.3 : 1.31, door ? 2.15 : 1.59, door ? 3.11 : 2.28, {
      door,
      grille: !door,
      frame: door ? wood : cream,
      trim: 0.135,
    })
    f.window(xx, 5.82, d * 0.62, 3.05, { trim: 0.12, panes: 3 })
    f.window(xx, 10.4, d * 0.62, 3.42, { trim: 0.12, panes: 3 })
  })
  for (const t of [-1.5, -0.5, 0.5, 1.5]) f.column(x + t * len * 0.204, 4.98, 1.27, 0.64, 9.86, cream, 24)
  for (const sign of [-1, 1]) {
    f.pier(x + sign * (len / 2 + 0.63), 4.61, 1.53, 10.43, cream, 1.71)
    const outer = x + sign * (portico / 2 - 0.65)
    f.pier(outer, 4.72, 0.97, 10.32, f.color, 0.74)
    for (let j = 0; j < 16; j++) f.box(outer, 4.95 + 0.6 * j, 1.02, 0.06, 0.8, cream, 0.65)
  }
  f.box(x, 4.52, portico, 0.53, 2.02, cream)
  f.box(x, 14.81, portico, 1.43, 2.06, cream)
  f.box(x, 16.14, portico, 0.34, 2.31, ivory)
  f.box(x, 16.43, portico, 0.31, 2.59, stone)
  for (let j = 0; j < 27; j++) f.box(x + portico * (j / 27 - 0.48), 15.87, 0.28, 0.28, 2.28, ivory, 2.0)
  bays(53, x - len / 2, x + len / 2, (xx) => f.box(xx, 4.93, 0.11, 0.77, 1.85, cream, 1.75))
  f.box(x, 5.64, len, 0.11, 1.96, cream, 1.72)
  const attic = side ? x - 2.37 : x + 2.37
  f.box(attic, 16.74, portico - 4.74, 3.08, 0.32, f.color, -1.67)
  f.bow(attic, 16.86, 2.76, 1.72, 0.19, 0.415, cream)
  f.semicircle(attic, 16.86, 2.76, 1.72, 0.373, blue)
  for (let i = -3; i <= 3; i++)
    f.rect(attic + i * 0.71, 16.86, 0.079, 1.71 * Math.sqrt(1 - ((i * 0.71) / 2.76) ** 2), 0.42, cream)
  f.box(attic, 19.4, portico - 4.74, 0.25, 0.72, cream)
  f.box(attic, 19.65, portico - 4.74, 0.21, 0.91, stone)
  if (!side) {
    f.gable(x, 4.23, 5.42, 1.22, cream, 0, 2.14)
    f.band(4.17, 0.19, 2.29, ivory, x, 5.5)
    f.steps(x, 3.04, 2)
    f.label('ПОЧТА РОССИИ', x, 3.58, 4.44, 0.68, 2.31, chalk, '#34466b')
    // Vertical sign and post boxes follow the 2023 photo, without copying
    // logos, service details or campaign posters from the photograph.
    const tower = x + portico / 2 - 1.42
    for (const [i, word] of ['ПОЧТА', 'ТЕЛЕГРАФ', 'ТЕЛЕФОН', 'РАДИО'].entries()) {
      f.label(word, tower, 11.86 - i * 1.38, 2.38, 0.85, 0.872, '#59493d')
    }
    for (const side of [-1, 1]) {
      const pillar = x + side * 1.83
      f.box(pillar, 0.08, 0.77, 3.86, 1.77, '#8e4838', 0.09)
      for (let j = 0; j < 7; j++) f.box(pillar, 0.12 + j * 0.524, 0.91, 0.46, 1.93, '#b65b48', 0.21)
      f.box(pillar, 3.74, 1.07, 0.23, 1.99, cream, 0.19)
      const box = x + side * 2.52
      f.box(box, 1.13, 0.53, 0.58, 0.35, '#274b72', 0.06)
      f.rect(box, 1.58, 0.44, 0.066, 0.363, iron)
      f.rect(box, 1.32, 0.29, 0.12, 0.362, chalk)
    }
  }
}

const elevations = {
  6: mint,
  8: salmon,
  9: cornerNine,
  10: ten,
  11: pharmacy,
  13: thirteen,
  15: fifteen,
  '16/20': arcade,
  17: trading,
  19: jordan,
  21: jordan,
  22: cinema,
  '24/26': arcade,
  25: philAndCafe,
  30: thirty,
  '32/34': whiteRange,
  36: hotel,
  39: bank,
  43: post,
}
const aliases = { 16: '16/20', 24: '24/26', 32: '32/34' }

// Orthographic renders of these exact elevations (including sloping plinths).
// Atlas pixels: left, top, width, height; vertical bounds in local metres.
const atlasRects = {
  6: [1886, 1869, 1286, 336, -2.36, 12.25],
  8: [3495, 1481, 521, 326, -1.31, 12.85],
  9: [3203, 2238, 446, 278, -1.17, 10.9],
  10: [10, 1034, 1382, 427, -2.8, 15.76],
  11: [1382, 2238, 895, 314, -1.93, 11.73],
  13: [3669, 2238, 338, 272, -0.9, 10.91],
  15: [2297, 2238, 886, 312, -1.54, 12.02],
  17: [10, 1869, 622, 349, -0.85, 14.31],
  19: [1427, 2594, 1094, 229, -0.86, 9.11],
  21: [3339, 2594, 581, 218, -0.58, 8.9],
  22: [3192, 1869, 765, 325, -0.68, 13.43],
  25: [10, 2594, 1397, 269, -0.71, 10.97],
  30: [3004, 1034, 787, 358, -0.49, 15.06],
  36: [1070, 10, 768, 516, -0.44, 22],
  39: [3472, 547, 415, 463, -0.44, 19.68],
  43: [10, 547, 2168, 467, -0.44, 19.87],
  '36-street': [10, 10, 1040, 517, -0.49, 22],
  '36-square': [1858, 10, 1794, 516, -0.44, 22],
  '43-side': [2198, 547, 1254, 467, -0.44, 19.87],
  '16/20': [1412, 1034, 1572, 392, -2.12, 14.91],
  '24/26': [10, 1481, 2028, 368, -0.91, 15.08],
  '39-side': [3672, 10, 320, 355, -0.44, 15],
  '39-gorky': [2058, 1481, 1010, 355, -0.44, 15],
  '9-bridge': [3088, 1481, 387, 349, -1.4, 13.78],
  '17-side': [652, 1869, 1214, 339, -0.44, 14.31],
  '32/34': [10, 2238, 1352, 336, -0.63, 14],
  '19-side': [2541, 2594, 778, 229, -0.86, 9.11],
}
const atlasSize = [4096, 2880]
let lodMap, lodReady, lodMaterial
function proxyMaterial() {
  if (!lodMaterial) {
    // No browser image dependency in the geometry/route tests. A broken or
    // blocked image must leave the complete architecture, not blank planes.
    if (typeof document !== 'undefined') {
      lodReady = new Promise((resolve) => {
        lodMap = new THREE.TextureLoader().load(
          './heritage/fronts.webp',
          () => resolve(true),
          undefined,
          () => resolve(false),
        )
        lodMap.colorSpace = THREE.SRGBColorSpace
        lodMap.anisotropy = 2
      })
    }
    lodMaterial = new THREE.MeshLambertMaterial({
      map: lodMap ?? null,
      color: new THREE.Color(1.13, 1.13, 1.13),
      vertexColors: true,
      alphaTest: 0.39,
    })
  }
  return lodMaterial
}

// The common index buffer begins with a 2-triangle photographic plane, then
// extrusion strips for bays, cornices and porticos. The map provides all
// patterns. Nearby surfaces keep their individual PBR materials and glazing.
function installLOD(group, key, front, rise, scale) {
  const rect = atlasRects[key]
  if (!rect) return
  const [u, v, pw, ph, base, top] = rect
  const [tw, th] = atlasSize
  const w = front.w
  const plate = new Batch()
  function quad(points, shade = 1) {
    const uv = points.map(([x, y]) => [
      (u + 0.5 + (pw - 1) * Math.max(0, Math.min(1, x / w))) / tw,
      1 - (v + 0.5 + (ph - 1) * Math.max(0, Math.min(1, (top - y) / (top - base)))) / th,
    ])
    plate.face(points, '#ffffff', shade, uv)
  }
  const z = 0.097
  quad([
    [0, base, z],
    [w, base, z],
    [w, top, z],
    [0, top, z],
  ])
  if (key === '22') {
    // At the cinema the lettering and fanlight are separated by an entire
    // portico. Fold one continuous surface around it: projecting the sign
    // twice (at the back wall and on a box) makes the letters split apart.
    const c = w / 2,
      r = 3.54
    const columns = front.relief.filter(([, y, width, h]) => y === 1.08 && h === 5.87)
    const cuts = [0, w]
    for (const [x, , width] of columns) cuts.push(x - width / 2, x + width / 2)
    for (let i = 0; i <= 24; i++) cuts.push(c - r * Math.cos((i * PI) / 24))
    cuts.sort((a, b) => a - b)
    const lintel = (x) => 7.07 + Math.sqrt(Math.max(0, r * r - (x - c) ** 2))
    let previous = z
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1],
        b = cuts[i],
        h = lintel(a),
        k = lintel(b)
      const block = columns.some(([x, , width]) => Math.abs((a + b) / 2 - x) < width / 2)
      const d = block ? 1.83 : z
      quad([
        [a, base, 0.26],
        [b, base, 0.26],
        [b, 1.14, 0.26],
        [a, 1.14, 0.26],
      ])
      quad([
        [a, 1.14, d],
        [b, 1.14, d],
        [b, k, d],
        [a, h, d],
      ])
      if (previous !== d)
        quad(
          [
            [a, 1.14, previous],
            [a, 1.14, d],
            [a, h, d],
            [a, h, previous],
          ],
          0.8,
        )
      quad(
        [
          [a, h, d],
          [b, k, d],
          [b, k, 2.24],
          [a, h, 2.24],
        ],
        0.81,
      )
      quad([
        [a, h, 2.24],
        [b, k, 2.24],
        [b, top, 2.24],
        [a, top, 2.24],
      ])
      previous = d
    }
  } else
    for (const [x, y, width, height, depth] of front.relief) {
      const a = x - width / 2,
        b = x + width / 2,
        l = y * scale + rise,
        h = l + height * scale
      quad([
        [a, l, depth],
        [b, l, depth],
        [b, h, depth],
        [a, h, depth],
      ])
      quad(
        [
          [a, l, z],
          [a, l, depth],
          [a, h, depth],
          [a, h, z],
        ],
        0.81,
      )
      quad(
        [
          [b, l, depth],
          [b, l, z],
          [b, h, z],
          [b, h, depth],
        ],
        0.81,
      )
      quad([
        [a, h, depth],
        [b, h, depth],
        [b, h, z],
        [a, h, z],
      ])
      quad(
        [
          [a, l, z],
          [b, l, z],
          [b, l, depth],
          [a, l, depth],
        ],
        0.63,
      )
    }
  const detail = group.children.slice()
  plate.flush(group, proxyMaterial(), false)
  const proxy = group.children.at(-1)
  proxy.position.x = -w / 2
  proxy.visible = false
  proxy.name = key + ' · relief'
  const { geometry } = proxy
  let current = 0,
    ready = !lodReady
  let distance = 0,
    quality = 'native',
    moving = false
  const prominent = key === '22' || key === '39' || key === '9-bridge'
  const choose = () => {
    if (!ready) return
    const cheap = quality === 'low',
      normal = quality === 'balanced'
    const range = cheap ? (moving ? 5.7 : 12) : normal ? (moving ? 16 : 22) : quality === 'ultra' ? 100 : 55
    const cutoff = range + (prominent ? 4 : 0)
    const relief = cheap ? 39 : normal ? 62 : 138
    // A metre of hysteresis keeps one step either way from flashing details.
    const next =
      distance < cutoff + (current === 0 ? 1 : 0) ? 0 : distance < relief + (current === 1 ? 2 : 0) ? 1 : 2
    if (next === current) return
    current = next
    for (const mesh of detail) mesh.visible = next === 0
    proxy.visible = next !== 0
    const offset = next === 1 && key === '22' ? 6 : 0
    geometry.setDrawRange(offset, next === 1 ? geometry.index.count - offset : 6)
    group.userData.lod = next
  }
  group.userData.lod = 0
  group.userData.update = (d, q, m) => {
    distance = d
    quality = q
    moving = m
    choose()
  }
  group.userData.ready =
    lodReady?.then((ok) => {
      ready = ok
      choose()
      return ok
    }) ?? Promise.resolve(true)
}

/** Street wall centered on X; Y up; Z out, toward the street. Units: metres. */
export function buildHeritage(id, width, height, textures, grade) {
  const key = String(heritageWays[id] ?? aliases[id] ?? id)
  const address = key.split('-')[0]
  if (!Object.hasOwn(elevations, address) || !Number.isFinite(width) || width <= 0) return null
  const [color, h] = heritagePalette[address]
  // A higher plinth is visible at the downhill end of long ranges. Lift
  // the cornice *of the plinth*, not the whole block: the roof must stay
  // aligned with the neighbouring sides on the original building shell.
  const [left, right] = grade ?? [0, 0]
  const rise = ['6', '8', '9', '10', '11', '13', '15', '16/20'].includes(key)
    ? Math.max(0, Math.min(1.45, 0.74 * (Math.max(left, right) - 0.35)))
    : 0
  const scale = 1 - rise / h
  const front = new Front(width, h, color, [(left - rise) / scale, (right - rise) / scale])
  front.address = address
  elevations[address](front, key)
  front.hardware(key)
  const group = front.finish(key, textures)
  for (const m of group.children) {
    m.position.y = rise
    m.scale.y = scale
  }
  installLOD(group, key, front, rise, scale)
  if (Number.isFinite(height) && height > 0) group.scale.y = height / h
  return group
}
