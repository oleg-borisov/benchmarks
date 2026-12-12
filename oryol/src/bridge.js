// Александровский мост, Орёл. Positive Z goes from Lenina to the south bank.
// Coordinates, visual references and intentional simplifications: docs/bridge.md.
import * as THREE from 'three'

const TAU = Math.PI * 2
const mix = (a, b, t) => a + (b - a) * t
const UP = [0, 1, 0]
const lerp3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t))
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
const diff = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1))
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const radial = (x, y, z, r, a) => [x + r * Math.cos(a), y, z + r * Math.sin(a)]
const SIDES = [-1, 1]
function generator(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

// Only the generated color/alpha maps use Canvas. The geometry works without a DOM.
function painted(w, h, draw, repeat = false) {
  const c =
    typeof document !== 'undefined'
      ? document.createElement('canvas')
      : typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(w, h)
        : null
  if (!c) return null
  c.width = w
  c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g) return null
  draw(g, w, h, generator(18482))
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping
  return map
}

function grit(g, w, h, random, strength, grains = false) {
  const im = g.getImageData(0, 0, w, h)
  const bytes = im.data
  for (let i = 0; i < bytes.length; i += 4) {
    let v = strength * (random() + random() - 1)
    if (grains && random() < 0.045) v *= 2.45
    bytes[i] += v
    bytes[i + 1] += v
    bytes[i + 2] += v
  }
  g.putImageData(im, 0, 0)
}

function aggregate(g, w, h, rand) {
  g.fillStyle = '#b7b2ac'
  g.fillRect(0, 0, w, h)
  // Coarse clouds over fine aggregate. Draw wrapped copies for seamless sampling.
  for (let i = 0; i < 245; i++) {
    const x = w * rand(),
      y = h * rand(),
      r = 5 + rand() ** 3 * 145
    for (let u = -w; u <= w; u += w)
      for (let v = -h; v <= h; v += h) {
        const px = x + u,
          py = y + v
        if (px + r < 0 || px - r >= w || py + r < 0 || py - r >= h) continue
        const col = g.createRadialGradient(px, py, 0, px, py, r)
        col.addColorStop(0, i % 2 ? '#3d393210' : '#f1efea22')
        col.addColorStop(1, '#a9a69f00')
        g.fillStyle = col
        g.fillRect(px - r, py - r, r * 2, r * 2)
      }
  }
  for (let i = 0; i < 19500; i++) {
    g.fillStyle = i % 2 ? '#e5e3dd44' : '#51493f39'
    g.fillRect(rand() * w, rand() * h, 1 + rand() * 1.8, 1 + rand())
  }
  grit(g, w, h, rand, 35, true)
}

// Sample the analytical bevel rather than the high-frequency albedo grain. The
// height field for the iron follows alpha + local relief in the generated panel.
function reliefMaps(map, iron = false) {
  if (!map) return {}
  const c = map.image
  const w = c.width,
    h = c.height
  const source = c.getContext('2d').getImageData(0, 0, w, h).data
  const random = generator(10331)
  const height = new Float32Array(w * h)
  const n = new Uint8Array(4 * w * h),
    rough = new Uint8Array(4 * w * h)
  const tex = (data) => {
    const t = new THREE.DataTexture(data, w, h)
    t.flipY = true
    t.generateMipmaps = true
    t.anisotropy = 4
    t.minFilter = THREE.LinearMipmapLinearFilter
    t.magFilter = THREE.LinearFilter
    t.wrapS = map.wrapS
    t.wrapT = map.wrapT
    t.needsUpdate = true
    return t
  }
  for (let y = 0; y < h; ++y)
    for (let x = 0; x < w; ++x) {
      const offset = y * w + x,
        i = 4 * offset
      if (iron) {
        height[offset] = (source[i + 3] / 255) * (0.68 + source[i + 1] / 245) + random() * 0.047
      } else {
        const col = (x * 19) / w,
          row = (y * 22) / h + 0.5 * (Math.floor(col) % 2)
        const edge = Math.min(
          (Math.abs(col - Math.round(col)) * w) / 19,
          (Math.abs(row - Math.round(row)) * h) / 22,
        )
        height[offset] = Math.min(1, edge / 2.3) + 0.05 * random()
      }
      const value = iron
        ? 196 + random() * 38 - source[i + 1] * 0.38
        : 244 - height[offset] * 38 + random() * 9
      rough[i] = rough[i + 1] = rough[i + 2] = value
      rough[i + 3] = 255
    }
  for (let y = 0; y < h; ++y)
    for (let x = 0; x < w; ++x) {
      const i = y * w + x
      const dx = height[y * w + ((x + w - 1) % w)] - height[y * w + ((x + 1) % w)]
      const dy = height[((y + 1) % h) * w + x] - height[((y + h - 1) % h) * w + x]
      const factor = 127.5 / Math.sqrt(dx * dx + dy * dy + 1)
      n[i * 4] = 127.5 + dx * factor
      n[i * 4 + 1] = 127.5 + dy * factor
      n[i * 4 + 2] = 127.5 + factor
      n[i * 4 + 3] = 255
    }
  return { normalMap: tex(n), roughnessMap: tex(rough) }
}

function grain(g, w, h, rand) {
  g.fillStyle = '#efe7d3'
  g.fillRect(0, 0, w, h)
  for (let j = 0; j < 570; ++j) {
    const y = h * rand(),
      x = w * rand() - 150
    const len = 42 + w * rand(),
      d = 7 * rand()
    g.beginPath()
    g.moveTo(x, y)
    g.bezierCurveTo(x + 0.24 * len, y + d, x + 0.56 * len, y - d, x + len, y)
    g.strokeStyle = j % 3 ? '#80644542' : '#f6f0dd6c'
    g.lineWidth = 0.4 + 1.65 * rand()
    g.stroke()
  }
  grit(g, w, h, rand, 18)
}

function pavers(g, w, h, rand) {
  const cols = 19,
    rows = 22
  const dx = w / cols,
    dy = h / rows
  g.fillStyle = '#675f59'
  g.fillRect(0, 0, w, h)
  for (let i = 0; i < cols; ++i)
    for (let j = -1; j < rows; ++j) {
      const x = i * dx,
        y = (j + (i % 2) * 0.5) * dy
      const red = i < 3 || i >= cols - 3
      const light = rand() * 16
      g.fillStyle = red ? '#c09487' : '#c9c4b8'
      g.fillRect(x + 0.55, y + 0.55, dx - 1.2, dy - 1.2)
      g.fillStyle = red
        ? 'rgb(' + (145 + light) + ',' + (80 + light) + ',' + (72 + light) + ')'
        : 'rgb(' + (144 + light) + ',' + (141 + light) + ',' + (133 + light) + ')'
      g.fillRect(x + 1.65, y + 1.8, dx - 2.65, dy - 2.8)
      g.fillStyle = '#51403752'
      g.fillRect(x + dx - 1.65, y + 1.2, 1.2, dy - 1.6)
    }
  grit(g, w, h, rand, 28)
}

function stonework(g, w, h, rand) {
  const dx = w / 4,
    dy = h / 8
  g.fillStyle = '#9b938b'
  g.fillRect(0, 0, w, h)
  for (let j = 0; j < 8; j++)
    for (let i = -1; i < 4; i++) {
      const x = (i + 0.5 * (j % 2)) * dx,
        y = j * dy
      const k = rand() * 30 + 193
      g.fillStyle = '#f9f0e2'
      g.fillRect(x + 0.5, y + 0.6, dx - 2, dy - 2.5)
      g.fillStyle = 'rgb(' + k + ',' + (k - 8) + ',' + (k - 14) + ')'
      g.fillRect(x + 2, y + 2.5, dx - 4.5, dy - 5)
    }
  grit(g, w, h, rand, 29)
}

// A pierced casting, not a photograph. Small scrolls and the wreath are in the
// depth-tested fretwork layer. Rail caps, turned posts, feet and rims are solid.
function fretwork(g, w, h, rand) {
  const k = w / 1050
  g.scale(k, h / 462)
  g.lineJoin = g.lineCap = 'round'
  function stroke(path, thickness, color = '#87969a') {
    for (const [extra, col] of [
      [2.6, '#2b383b'],
      [0, color],
      [-thickness * 0.69, '#a9b5b3'],
    ]) {
      g.lineWidth = thickness + extra
      g.strokeStyle = col
      g.stroke(path)
    }
  }
  function oval(x, y, rx, ry, t) {
    const p = new Path2D()
    p.ellipse(x, y, rx, ry, 0, 0, TAU)
    stroke(p, t)
  }
  function rosette(x, y, radius) {
    g.save()
    g.translate(x, y)
    g.scale(radius / 15, radius / 15)
    for (let j = 0; j < 7; ++j) {
      g.rotate(TAU / 7)
      g.beginPath()
      g.ellipse(0, 10, 4.4, 8.6, 0, 0, TAU)
      g.fillStyle = '#72858a'
      g.fill()
      g.lineWidth = 2
      g.strokeStyle = '#39484b'
      g.stroke()
    }
    const l = g.createRadialGradient(-3, -3, 0, 0, 0, 8)
    l.addColorStop(0, '#d7e0da')
    l.addColorStop(1, '#344247')
    g.fillStyle = l
    g.beginPath()
    g.arc(0, 0, 8, 0, TAU)
    g.fill()
    g.restore()
  }
  for (const y of [6, 96, 453]) stroke(new Path2D('M0 ' + y + ' h1050'), 11)
  for (let i = 0; i < 8; i++) {
    const x = (i + 0.5) * 131.25
    for (const dir of SIDES) {
      g.save()
      g.translate(x, 0)
      g.scale(dir, 1)
      stroke(new Path2D('M0 94 C0 56 13 13 43 14 C68 14 64 59 44 59 Q29 58 38 44'), 10)
      stroke(new Path2D('M0 85 C26 47 32 92 61 85'), 5)
      g.restore()
    }
    rosette(x, 75, 12)
  }
  for (let i = 0; i < 8; i++) {
    const x = 119 + i * 116
    oval(x, 274, 107, 175, 11)
    if (i !== 3 && i !== 4) {
      rosette(x - 106, 273, 22)
      rosette(x, 103, 13)
    }
  }
  // Wreathed oval medallion and the little castle and bird device.
  g.beginPath()
  g.ellipse(525, 268, 125, 172, 0, 0, TAU)
  g.fillStyle = '#46565b'
  g.fill()
  oval(525, 268, 124, 174, 13)
  oval(525, 268, 102, 153, 5)
  for (let j = 0; j < 25; j++) {
    const a = (j * TAU) / 25
    rosette(525 + 115 * Math.cos(a), 268 + 164 * Math.sin(a), 12)
  }
  stroke(new Path2D('M447 208 V307 Q454 351 525 376 Q597 351 603 307 V208 Z'), 6)
  for (const x of [459, 509, 559]) {
    const y = x === 509 ? 229 : 254
    g.save()
    g.translate(x, y)
    g.fillStyle = '#6e8283'
    g.fillRect(0, 0, 32, 326 - y)
    stroke(new Path2D('M0 10 H33 M0 3 V-8 H6 V0 H14 V-8 H21 V0 H28 V-8 H33 V3'), 4)
    g.fillStyle = '#303d3e'
    g.fillRect(13, 18, 7, 12)
    g.restore()
  }
  for (let y = 282; y < 332; y += 9) {
    g.fillStyle = '#617877'
    g.fillRect(463, y, 128, 7.5)
    for (let x = 469 + (y % 2) * 7; x < 589; x += 16) {
      g.fillStyle = '#394946'
      g.fillRect(x, y, 1.8, 8)
    }
  }
  g.fillStyle = '#394345'
  const gate = new Path2D('M511 334 V297 Q525 270 539 297 V334 Z')
  g.fill(gate)
  stroke(gate, 4)
  stroke(new Path2D('M477 343 H571 M489 351 H560 M454 278 H596'), 5)
  const bird = new Path2D(
    'M453 190 L532 170 Q535 150 549 152 L569 156 L555 163 Q567 195 537 206 L537 220 H541 L526 220 L522 206 L497 201 L468 202 Z',
  )
  g.fillStyle = '#829494'
  g.fill(bird)
  stroke(bird, 4)
  for (let x = 463; x < 510; x += 8) stroke(new Path2D('M' + x + ' 199 l20 -13'), 2)
  // Paint is thinner over high points; narrow brown chips stay within the
  // silhouette, including on the raised lip of the cast medallion.
  g.globalCompositeOperation = 'source-atop'
  for (let i = 0; i < 2450; i++) {
    g.fillStyle = i % 4 ? '#6347337c' : '#f2efe27b'
    g.fillRect(rand() * 1050, rand() * 462, 0.6 + rand() ** 3 * 5, 0.6 + rand() * 2.2)
  }
  grit(g, w, h, rand, 21)
}

// Mottled enamel common to the rail caps, lamp pedestals, cast-iron panels and
// brackets; the tiny exposed undercoat and scratches have a separate roughness.
function weathered(g, w, h, rand) {
  g.fillStyle = '#edece5'
  g.fillRect(0, 0, w, h)
  for (let n = 0; n < 128; n++) {
    const x = rand() * w,
      y = rand() * h,
      r = 2 + rand() * 22
    const fleck = g.createRadialGradient(x, y, 0, x, y, r)
    fleck.addColorStop(0, n % 2 ? '#7456372e' : '#ffffff66')
    fleck.addColorStop(1, '#85736000')
    g.fillStyle = fleck
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  for (let n = 0; n < 350; n++) {
    const x = rand() * w,
      y = rand() * h
    g.fillStyle = n % 4 ? '#77432a8a' : '#757c8270'
    g.fillRect(x, y, 0.6 + rand() * 1.65, 1 + rand() ** 3 * 7)
    g.fillStyle = '#ffffffe5'
    g.fillRect(x - 0.65, y, 0.75, 0.7 + rand())
  }
  grit(g, w, h, rand, 25, true)
}

function heraldry(g, w, h) {
  g.scale(w / 300, h / 300)
  g.lineJoin = g.lineCap = 'round'
  function raised(cmd, weight, fill) {
    const path = new Path2D(cmd)
    if (fill) {
      g.fillStyle = fill
      g.fill(path)
    }
    for (const [offset, color] of [
      [5, '#533819'],
      [0, '#b68034'],
      [-0.61 * weight, '#ffdb78'],
    ]) {
      g.lineWidth = weight + offset
      g.strokeStyle = color
      g.stroke(path)
    }
  }
  raised(
    'M40 107 L53 227 Q58 250 151 280 Q249 250 252 224 L268 87 M65 125 L80 219 Q140 266 225 220 L236 116',
    12,
  )
  for (let i = 0; i < 25; i++) {
    const t = (Math.PI * i) / 24
    g.save()
    g.translate(150 + 108 * Math.cos(t), 120 + 141 * Math.sin(t))
    g.rotate(t + 1.08)
    raised('M0 0 L-9 -18 Q2 -17 0 0 Q11 -24 14 -11 Z', 5, '#ce984b')
    g.restore()
  }
  raised('M89 212 V152 H109 V169 H124 V141 H179 V169 H194 V142 H216 V212 Z', 11, '#96662b')
  raised('M140 214 V193 Q149 171 162 193 V214 M150 143 L169 89', 8)
  raised(
    'M14 92 L116 73 L188 65 Q173 33 155 43 Q178 9 205 35 Q236 58 218 95 L184 126 L96 109 Z',
    9,
    '#bc8c45',
  )
  for (let i = 0; i < 6; i++) raised('M' + (32 + i * 16) + ' ' + (110 + i * 4) + ' l56 -27', 5)
  raised('M166 45 L151 50 L162 39', 6, '#c48c32')
}

// One baked outer face common to HD troughs and their travel silhouettes:
// rolled lip, two vertical ribs, fasteners, water staining and soft side shading.
function trough(g, w, h, rand) {
  const edge = g.createLinearGradient(0, 0, w, 0)
  ;['#998f84', '#e6e5df', '#f7f7f3', '#e5e3d9', '#948a7e'].forEach((value, i) =>
    edge.addColorStop([0, 0.045, 0.36, 0.95, 1][i], value),
  )
  g.fillStyle = edge
  g.fillRect(0, 0, w, h)
  const lip = g.createLinearGradient(0, 0, 0, h)
  for (const [t, col] of [
    [0, '#ffffff28'],
    [0.065, '#ffffff90'],
    [0.08, '#292824bb'],
    [0.155, '#64605733'],
    [0.52, '#fefefa00'],
    [0.9, '#a6a29652'],
    [1, '#514f4bb8'],
  ])
    lip.addColorStop(t, col)
  g.fillStyle = lip
  g.fillRect(0, 0, w, h)
  for (let i = 0; i < 38; i++) {
    g.fillStyle = '#5048310c'
    g.fillRect(rand() * w, 10, 1 + rand() * 5, rand() ** 3 * h)
  }
  for (const x of [0.18 * w, 0.82 * w]) {
    g.fillStyle = '#39352d88'
    g.fillRect(x - 1, 10, 2, h - 12)
    g.fillStyle = '#fffffe95'
    g.fillRect(x + 1, 10, 1.2, h - 12)
    for (const [radius, shift, color] of [
      [3, 0, '#56554e'],
      [2, -0.6, '#deded5'],
    ]) {
      g.fillStyle = color
      g.beginPath()
      g.arc(x + shift, 19 + shift, radius, 0, TAU)
      g.fill()
    }
  }
  grit(g, w, h, rand, 16)
}

function garden(g, w, h, rand) {
  // Four disjoint patches in one atlas, shared by hanging troughs and centre tubs.
  for (let j = 0; j < 4; j++) {
    g.save()
    g.translate(((j % 2) * w) / 2, (Math.floor(j / 2) * h) / 2)
    g.scale(w / 1024, h / 512)
    g.beginPath()
    g.rect(3, 5, 506, 246)
    g.clip()
    for (let n = 0; n < 220; n++) {
      const x = 26 + rand() * 460,
        y = (n / 220) * 122 + 67 + 20 * Math.sin(x * 0.032) + rand() * 19
      g.save()
      g.translate(x, y)
      g.rotate((rand() - 0.5) * 2.9)
      const shade = g.createLinearGradient(-9, -15, 11, 28)
      shade.addColorStop(0, n % 2 === 0 ? '#aac256' : '#7b9d33')
      shade.addColorStop(1, '#173711')
      g.fillStyle = shade
      g.beginPath()
      g.ellipse(0, 0, 9 + rand() * 8, 18 + rand() * 13, 0, 0, TAU)
      g.fill()
      g.beginPath()
      g.moveTo(0, -17)
      g.quadraticCurveTo(2, 1, 0, 23)
      g.lineWidth = 1.15
      g.strokeStyle = '#d7e68570'
      g.stroke()
      g.restore()
    }
    const palette = [
      ['#fa669e', '#e31c75', '#ffecfa'],
      ['#fff8dd', '#ee5d96', '#ff96cd'],
      ['#f51079', '#ffe8fd', '#b50175'],
      ['#f2a0f4', '#ba36b0', '#f8faf2'],
    ][j]
    for (let n = 0; n < 13 + 2 * j; n++) {
      const x = 31 + rand() * 450,
        y = 44 + 17 * Math.sin(x * 0.031) + rand() ** 1.35 * 122
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + 24 * rand() - 12, y + 34)
      g.lineWidth = 3
      g.strokeStyle = '#65782d'
      g.stroke()
      g.save()
      g.translate(x, y)
      const sc = 0.63 + 0.51 * rand()
      g.scale(sc, sc * (0.55 + 0.5 * rand()))
      g.rotate(rand() * 4)
      const shade = g.createRadialGradient(0, 0, 2, 0, 0, 24)
      shade.addColorStop(0, '#7b2845')
      shade.addColorStop(0.28, palette[n % 3])
      shade.addColorStop(0.8, palette[n % 3])
      shade.addColorStop(1, '#ffaac4')
      g.fillStyle = shade
      for (let i = 0; i < 5; i++) {
        g.rotate(TAU / 5)
        g.beginPath()
        g.ellipse(10, 0, 12, 10, 0, 0, TAU)
        g.fill()
        g.beginPath()
        g.moveTo(0, 0)
        g.lineTo(15, 0)
        g.lineWidth = 0.92
        g.strokeStyle = '#790d434c'
        g.stroke()
      }
      g.restore()
    }
    g.restore()
  }
  grit(g, w, h, rand, 16)
}

// Merge by material while constructing the mesh; no Object3D per individual casting,
// flower, stone or board. Hard edges use split vertices; turned profiles share normals.
class Faces {
  constructor(name, options, shared) {
    this.name = name
    this.material =
      shared ||
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.86,
        ...options,
      })
    if (!shared) this.material.name = 'Orlik · ' + name
    this.pos = []
    this.normals = []
    this.colors = []
    this.uv = []
    this.indices = []
    this.tone = new THREE.Color()
  }
  quad(a, b, c, d, color, uv = [0, 0, 1, 1], normals) {
    const n = this.pos.length / 3
    this.indices.push(n, n + 1, n + 2, n, n + 2, n + 3)
    this.pos.push(...a, ...b, ...c, ...d)
    if (normals) this.normals.push(...normals[0], ...normals[1], ...normals[2], ...normals[3])
    else {
      const normal = unit(cross(diff(b, a), diff(d, a)))
      this.normals.push(...normal, ...normal, ...normal, ...normal)
    }
    if (Array.isArray(color)) {
      for (const value of color) {
        const c = this.tone.set(value)
        this.colors.push(c.r, c.g, c.b)
      }
    } else {
      const { r, g, b: blue } = this.tone.set(color)
      for (let i = 0; i < 4; i++) this.colors.push(r, g, blue)
    }
    if (uv.length === 8) this.uv.push(...uv)
    else this.uv.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3])
  }
  // Extrude an XZ footprint between two Y coordinates.
  slab(ring, low, high, color, tile = 3.2, bottom = true) {
    const below = ring.map(([x, z]) => [x, low, z])
    const top = ring.map(([x, z]) => [x, high, z])
    const flat = ring.flatMap(([x, z]) => [x / tile, z / tile])
    const reverse = [flat[6], flat[7], flat[4], flat[5], flat[2], flat[3], flat[0], flat[1]]
    const ccw = cross(diff(top[1], top[0]), diff(top[3], top[0]))[1] > 0
    this.quad(...(ccw ? top : top.slice().reverse()), color, ccw ? flat : reverse)
    if (bottom) this.quad(...(ccw ? below.slice().reverse() : below), color, ccw ? reverse : flat)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      const a = ccw ? i : j,
        b = ccw ? j : i
      this.quad(below[a], below[b], top[b], top[a], color, [
        0,
        low / tile,
        Math.hypot(...diff(below[i], below[j])) / tile,
        high / tile,
      ])
    }
  }
  block(x, y, z, width, height, depth, color, tile, bottom) {
    this.slab(
      [
        [x - width / 2, z - depth / 2],
        [x + width / 2, z - depth / 2],
        [x + width / 2, z + depth / 2],
        [x - width / 2, z + depth / 2],
      ],
      y - height / 2,
      y + height / 2,
      color,
      tile,
      bottom,
    )
  }
  bar(a, b, width, color, height = width) {
    const t = unit(diff(b, a))
    const u = mul(unit(cross(t, Math.abs(t[1]) < 0.99 ? UP : [0, 0, 1])), width / 2)
    const v = mul(unit(cross(t, u)), height / 2)
    const rect = [add(u, v), diff(u, v), mul(add(u, v), -1), diff(v, u)]
    for (let i = 0; i < 4; i++) {
      const k = rect[i],
        l = rect[(i + 1) % 4]
      this.quad(add(a, k), add(a, l), add(b, l), add(b, k), color, [
        0,
        0,
        Math.hypot(...diff(k, l)) / 0.53,
        Math.hypot(...diff(b, a)) / 0.53,
      ])
    }
  }
  turn(x, y, z, profile, segments, color, tile = 1, smooth = true) {
    for (let j = 0; j < profile.length - 1; j++) {
      const [y0, r0] = profile[j],
        [y1, r1] = profile[j + 1]
      for (let i = 0; i < segments; ++i) {
        const a = (i * TAU) / segments,
          b = ((i + 1) * TAU) / segments
        const surface = (angle) => unit([(y1 - y0) * Math.cos(angle), r0 - r1, (y1 - y0) * Math.sin(angle)])
        const len = (Math.PI * (r0 + r1)) / tile / segments
        const normals = smooth ? [surface(a), surface(a), surface(b), surface(b)] : undefined
        let uv = [len * i, y0 / tile, len * i, y1 / tile, len * (i + 1), y1 / tile, len * (i + 1), y0 / tile]
        if (Math.abs(y0 - y1) < Math.abs(r0 - r1)) {
          const planar = (r, t) => [(r * Math.cos(t)) / tile, (r * Math.sin(t)) / tile]
          uv = [...planar(r0, a), ...planar(r1, a), ...planar(r1, b), ...planar(r0, b)]
        }
        this.quad(
          radial(x, y + y0, z, r0, a),
          radial(x, y + y1, z, r1, a),
          radial(x, y + y1, z, r1, b),
          radial(x, y + y0, z, r0, b),
          color,
          uv,
          normals,
        )
      }
    }
  }
  flush(group, matrices) {
    if (!this.indices.length) return
    const meshGeo = new THREE.BufferGeometry()
    for (const [label, arr, size] of [
      ['position', this.pos, 3],
      ['normal', this.normals, 3],
      ['color', this.colors, 3],
      ['uv', this.uv, 2],
    ]) {
      meshGeo.setAttribute(label, new THREE.Float32BufferAttribute(arr, size))
      arr.length = 0
    }
    meshGeo.setIndex(this.indices)
    this.indices.length = 0
    meshGeo.computeBoundingSphere()
    const mesh = matrices
      ? new THREE.InstancedMesh(meshGeo, this.material, matrices.length)
      : new THREE.Mesh(meshGeo, this.material)
    if (matrices) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      matrices.forEach((value, i) => mesh.setMatrixAt(i, value))
      mesh.computeBoundingSphere()
    }
    mesh.name = 'Orlik · ' + this.name
    // The solid deck below these two coplanar finishes already casts its shadow.
    // Avoid self-shadowing on expansive, nearly grazing asphalt and grout.
    mesh.castShadow = !this.material.transparent && this.name !== 'asphalt' && this.name !== 'pavement'
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
}

function repeated(group, p, keys, label, positions, layOut) {
  const part = {}
  for (const key of keys) part[key] = new Faces(label + ' ' + key, null, p[key].material)
  layOut(part)
  return Object.values(part)
    .map((batch) => batch.flush(group, positions))
    .filter(Boolean)
}

// The full fixtures and the travel silhouettes use the very same transforms.
// No camera-facing sprites: the glass, little flower cups and wires are cutouts
// fixed in space, so their reflections remain in the correct place.
function travelPalette(p) {
  const pearl = painted(64, 64, (ctx) => {
    const halo = ctx.createRadialGradient(22, 17, 3, 32, 32, 31)
    halo.addColorStop(0, '#fffdf1')
    halo.addColorStop(0.71, '#efe6c8')
    halo.addColorStop(1, '#bca984')
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(32, 32, 31, 0, TAU)
    ctx.fill()
  })
  const cable = painted(
    128,
    48,
    (ctx) => {
      ctx.fillStyle = '#363934'
      ctx.fillRect(0, 0, 128, 5)
      ctx.fillRect(59, 2, 10, 22)
      ctx.fillStyle = '#fff2c6'
      ctx.beginPath()
      ctx.ellipse(64, 30, 9, 12, 0, 0, TAU)
      ctx.fill()
    },
    true,
  )
  const shared = (key, material) => {
    material.name = 'Orlik · travel ' + key
    return new Faces('travel ' + key, null, material)
  }
  const opts = { vertexColors: true, side: THREE.DoubleSide }
  const lit = new THREE.MeshLambertMaterial(opts)
  const cut = (map, brightness) =>
    new THREE.MeshBasicMaterial({
      ...opts,
      map,
      alphaTest: 0.23,
      color: new THREE.Color().setScalar(brightness),
    })
  return {
    form: shared('form', lit),
    petals: shared(
      'petals',
      new THREE.MeshLambertMaterial({ ...opts, map: p.flowers.material.map, alphaTest: 0.4 }),
    ),
    lamp: shared('glass', cut(pearl, 0.98)),
    string: shared('string', cut(cable, 0.91)),
    crest: new Faces('travel eagle', null, p.crest.material),
  }
}

function travelingLamp(p, tall) {
  const { form, lamp, crest } = p
  const y = WALK,
    stem = tall ? IVORY : SHAFT
  const h = tall ? 8.46 : 5.97
  const r = tall ? 0.79 : 0.498
  const n = tall ? 6 : 4
  const base = tall ? 0.89 : 0.44
  const shade = tall ? BURNISH : RAIL
  form.block(0, y + 0.536, 0, base, 1.072, base, stem)
  form.turn(
    0,
    y,
    0,
    tall
      ? [
          [1.07, 0.42],
          [1.44, 0.303],
          [7.68, 0.248],
        ]
      : [
          [1.07, 0.19],
          [1.55, 0.11],
          [5.75, 0.075],
        ],
    tall ? 10 : 6,
    stem,
  )
  form.turn(
    0,
    y,
    0,
    tall
      ? [
          [7.68, 0.3],
          [8.49, 0.592],
          [8.62, 0.16],
          [10.23, 0.026],
        ]
      : [
          [5.75, 0.1],
          [6.02, 0.21],
          [6.29, 0.061],
          [6.84, 0.041],
        ],
    6,
    shade,
  )
  if (tall)
    crest.quad(
      [-0.363, y + 10.1, 0],
      [0.363, y + 10.1, 0],
      [0.363, y + 10.82, 0],
      [-0.363, y + 10.82, 0],
      0xffffe7,
    )
  function globeAt([x, g, z]) {
    const d = tall ? 0.18 : 0.196
    lamp.quad(
      [x - d, g - 0.209, z],
      [x + d, g - 0.209, z],
      [x + d, g + 0.209, z],
      [x - d, g + 0.209, z],
      0xffffff,
    )
    lamp.quad(
      [x, g - 0.209, z - d],
      [x, g - 0.209, z + d],
      [x, g + 0.209, z + d],
      [x, g + 0.209, z - d],
      0xffffff,
    )
  }
  if (!tall) globeAt([0, y + 7.008, 0])
  for (let i = 0; i < n; ++i) {
    const a = (TAU * i) / n + 0.324
    const at = (d, t) => radial(0, y + h + t, 0, d * r, a)
    form.quad(at(0.1, 0.025), at(1, 0.468), at(1, 0.615), at(0.1, 0.23), shade)
    globeAt(at(1, 0.759))
  }
}

// Bake all 45 board joints, fastening heads and the canopy in a single plan
// texture. This keeps the silhouettes affordable even while passing a seat.
function ringTexture(g, w, h, rand, gardenMap) {
  g.fillStyle = '#fff'
  g.fillRect(0, 0, w, h)
  g.save()
  g.translate(w / 2, h / 2)
  const span = TAU / 45
  const pine = ['#6c4c3a', '#755247', '#674435', '#7b5745', '#684d42', '#604034']
  for (let i = 0; i < 45; i++) {
    g.rotate(span)
    g.save()
    g.beginPath()
    g.moveTo(0, 0)
    g.arc(0, 0, 252, -span / 2, span / 2)
    g.closePath()
    g.fillStyle = pine[Math.floor(rand() * pine.length)]
    g.fill()
    g.strokeStyle = '#321e15'
    g.lineWidth = 1.35
    g.stroke()
    g.clip()
    for (let n = 0; n < 18; n++) {
      const y = rand() * 32 - 16
      g.strokeStyle = n % 2 ? '#deab7f40' : '#160c0840'
      g.lineWidth = 0.2 + rand()
      g.beginPath()
      g.moveTo(134, y * 0.58)
      g.quadraticCurveTo(195, y * 0.81 - 2 * rand(), 250, y)
      g.stroke()
    }
    g.fillStyle = '#322926'
    g.beginPath()
    g.arc(222, 0, 1.9, 0, TAU)
    g.fill()
    g.restore()
  }
  g.beginPath()
  g.arc(0, 0, 123, 0, TAU)
  g.fillStyle = '#244e13'
  g.fill()
  g.clip()
  for (let n = 0; n < 7; n++) {
    g.rotate(TAU / 6)
    g.drawImage(
      gardenMap.image,
      (n % 2) * 512,
      Math.floor((n % 4) / 2) * 256,
      512,
      256,
      -94,
      n === 6 ? -56 : -143,
      188,
      112,
    )
  }
  g.restore()
  grit(g, w, h, rand, 16)
}

function travelingSeat(p) {
  const { form, petals } = p
  const gardenMap = petals.material.map
  form.material = form.material.clone()
  form.material.name = 'Orlik · travel stone and pine'
  if (gardenMap)
    form.material.map = painted(512, 512, (g, w, h, rand) => ringTexture(g, w, h, rand, gardenMap))
  form.turn(
    0,
    0,
    0,
    [
      [0, 0.54],
      [0.713, 0.54],
      [0.713, 0.442],
    ],
    12,
    0xcac0b4,
  )
  form.turn(
    0,
    0,
    0,
    [
      [0.38, 1.016],
      [0.45, 1.016],
    ],
    15,
    0x664636,
  )
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5
    form.quad(
      radial(0, 0.042, 0, 0.54, a),
      radial(0, 0.119, 0, 0.54, a),
      radial(0, 0.39, 0, 0.88, a),
      radial(0, 0.39, 0, 0.97, a),
      0x312c29,
    )
  }
  form.uv.fill(0)
  const planStart = form.pos.length / 3
  form.turn(
    0,
    0,
    0,
    [
      [0.45, 1.016],
      [0.45, 0.54],
    ],
    15,
    0xffffff,
  )
  form.turn(
    0,
    0,
    0,
    [
      [0.713, 0.448],
      [0.808, 0.306],
      [0.937, 0.002],
    ],
    8,
    0xb5bea3,
  )
  for (let n = planStart; n < form.pos.length / 3; ++n) {
    form.uv[n * 2] = 0.5 + form.pos[n * 3] / 2.1
    form.uv[n * 2 + 1] = 0.5 + form.pos[n * 3 + 2] / 2.1
  }
  for (let i = 0; i < 6; i++) {
    const t = (i * TAU) / 6
    bouquet(
      { flowers: petals },
      radial(0, 0.691, 0, 0.49, t - 0.728),
      radial(0, 0.686, 0, 0.49, t + 0.728),
      0.343,
      i % 4,
    )
  }
  for (const a of [0.22, 1.79])
    bouquet({ flowers: petals }, radial(0, 0.732, 0, 0.45, a), radial(0, 0.733, 0, -0.45, a), 0.381, 1)
}

// Compact only transforms whose LOD actually changed, never regenerate geometry.
// Hysteresis and staggered cutoffs prevent simultaneous popping along the two rows.
function instanceSwitch(high, proxy, matrices, type) {
  for (const mesh of proxy) mesh.visible = false
  const flags = new Uint8Array(matrices.length).fill(1)
  const near = [],
    far = []
  function apply(meshes, rows) {
    for (const mesh of meshes) {
      mesh.visible = rows.length > 0
      mesh.count = rows.length
      if (!rows.length) continue
      for (let i = 0; i < rows.length; i++) mesh.setMatrixAt(i, rows[i])
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0, rows.length * 16)
      mesh.instanceMatrix.needsUpdate = true
      // Matrices remain a subset of the original set: the original sphere is
      // conservative. Re-fit partial sets to cull close detail behind the camera.
      mesh.computeBoundingSphere()
    }
  }
  return (x, z, limits) => {
    const threshold = limits ? limits[type] : Infinity
    let dirty = false
    near.length = far.length = 0
    for (let i = 0; i < matrices.length; i++) {
      const m = matrices[i].elements,
        dx = m[12] - x,
        dz = m[14] - z
      const r = threshold * (1 + (flags[i] ? 0.062 : -0.062) + (Math.abs(m[14]) % 7) * 0.006)
      const useHigh = +(dx * dx + dz * dz < r * r)
      if (flags[i] !== useHigh) dirty = true
      flags[i] = useHigh
      ;(useHigh ? near : far).push(matrices[i])
    }
    if (!dirty) return
    apply(high, near)
    apply(proxy, far)
  }
}

// The road fills up to half of a walking view. In low / moving only, use
// a single albedo sample instead of 3 albedos + normal + roughness. Keep UV,
// lighting, shadows and the same distant average so a stop barely shifts colour.
function travelAsphalt(surface) {
  const preview = new THREE.MeshLambertMaterial({
    name: 'Orlik · travel asphalt',
    vertexColors: true,
    side: surface.side,
    map: surface.map,
    color: surface.color.clone().multiplyScalar(1.055),
  })
  if (surface.map && !surface.bumpMap) {
    preview.customProgramCacheKey = () => 'orlik-macadam-travel'
    preview.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        vec3 stone = texture2D(map, vMapUv).rgb;
        float fade = smoothstep(4.,36.,length(vViewPosition));
        diffuseColor.rgb *= mix(stone,vec3(.132,.126,.118),.56+.23*fade);
      `,
      )
    }
  }
  return preview
}

function bridgeLevels(group, p, silhouette, smallLamps, bigLamps, seats, rand) {
  const switches = []
  function pair(type, markers, high, keys, draw) {
    const proxy = repeated(group, silhouette, keys, 'travel ' + type, markers, draw)
    for (const mesh of proxy) mesh.castShadow = type !== 'posts' && !mesh.material.alphaTest
    switches.push(instanceSwitch(high, proxy, markers, type))
  }
  const posts = p.metal.posts
  pair(
    'posts',
    posts,
    repeated(group, p, ['metal', 'speckle'], 'baluster', posts, (part) => railPost(part, [0, 0, 0])),
    ['form'],
    ({ form }) => {
      form.quad([-0.063, 0, 0], [0.063, 0, 0], [0.063, 1.168, 0], [-0.063, 1.168, 0], RAIL)
      form.quad([0, 0, -0.063], [0, 0, 0.063], [0, 1.168, 0.063], [0, 1.168, -0.063], RAIL)
    },
  )
  pair(
    'lamps',
    smallLamps,
    repeated(group, p, ['metal', 'gold', 'opal'], 'lantern', smallLamps, (part) =>
      lantern(part, 0, 0, false),
    ),
    ['form', 'lamp'],
    (part) => travelingLamp(part, false),
  )
  pair(
    'tall',
    bigLamps,
    repeated(group, p, ['metal', 'gold', 'opal', 'pale', 'crest'], 'corona', bigLamps, (part) =>
      lantern(part, 0, 0, true),
    ),
    ['form', 'lamp', 'crest'],
    (part) => travelingLamp(part, true),
  )
  const detailedSeats = repeated(
    group,
    p,
    ['planter', 'metal', 'speckle', 'slats', 'shade'],
    'seats',
    seats,
    (part) => bench(part, 0, 0, rand),
  )
  // The cheap contact shadows are permanent so the vats never appear to float.
  pair(
    'seats',
    seats,
    detailedSeats.filter((m) => m.material !== p.shade.material),
    ['form', 'petals'],
    travelingSeat,
  )
  for (const kind of [0, 1]) {
    const positions = seats.filter((_, i) => (i % 5 < 3 ? 0 : 1) === kind)
    const blooms = repeated(group, p, ['blooms'], 'petunias-' + kind, positions, (part) =>
      petunias(part, rand, kind),
    )
    switches.push(instanceSwitch(blooms, [], positions, 'seats'))
  }
  const fullOnly = [],
    farOnly = []
  const fastAsphalt = travelAsphalt(p.macadam.material)
  let road
  for (const [key, batch] of Object.entries(p)) {
    const mesh = batch.flush(group)
    if (!mesh) continue
    if (key === 'macadam') road = mesh
    if (['planter', 'flowers', 'wire', 'opal', 'shoes'].includes(key)) fullOnly.push(mesh)
  }
  for (const batch of Object.values(silhouette)) {
    const mesh = batch.flush(group)
    if (!mesh) continue
    mesh.castShadow = false
    mesh.visible = false
    farOnly.push(mesh)
  }
  const travel = { posts: 0, lamps: 0, tall: 0, seats: 0 }
  const rest = { posts: 8, lamps: 8, tall: 11, seats: 6 }
  const walk = { posts: 18, lamps: 17, tall: 21, seats: 13 }
  const inspect = { posts: 20, lamps: 19, tall: 23, seats: 14 }
  let mode = null,
    lastX = Infinity,
    lastZ = Infinity
  return ([u, v], quality = 'balanced', moving = false) => {
    const limits =
      quality === 'low' ? (moving ? travel : rest) : quality === 'balanced' ? (moving ? walk : inspect) : null
    if (mode === limits && (!limits || limits === travel || Math.abs(u - lastX) + Math.abs(v - lastZ) < 0.52))
      return
    if (mode !== limits) road.material = limits === travel ? fastAsphalt : p.macadam.material
    if (Boolean(mode) !== Boolean(limits)) {
      for (const m of fullOnly) m.visible = !limits
      for (const m of farOnly) m.visible = !!limits
    }
    mode = limits
    lastX = u
    lastZ = v
    for (const change of switches) change(u / group.scale.x, v / group.scale.z, limits)
  }
}

function palette() {
  const gritMap = painted(1024, 1024, aggregate, true)
  const pulp = painted(
    512,
    512,
    (g, w, h, rand) => {
      g.fillStyle = '#e4dfd9'
      g.fillRect(0, 0, w, h)
      grit(g, w, h, rand, 119, true)
    },
    true,
  )
  const penumbra = painted(128, 128, (g) => {
    const c = g.createRadialGradient(64, 64, 4, 64, 64, 62)
    c.addColorStop(0, '#000000bd')
    c.addColorStop(0.43, '#000000a6')
    c.addColorStop(0.73, '#00000035')
    c.addColorStop(1, '#00000000')
    g.fillStyle = c
    g.fillRect(0, 0, 128, 128)
  })
  const patina = painted(256, 256, weathered, true)
  const enamel = { metalness: 0.21, roughness: 0.72, map: patina, roughnessMap: patina }
  const relief = { alphaTest: 0.38, metalness: 0.2, roughness: 0.89 }
  const pavement = painted(512, 1024, pavers, true)
  const panel = painted(1024, 512, fretwork)
  const wood = painted(512, 256, grain, true)
  return {
    macadam: new Faces('asphalt', { map: gritMap, bumpMap: gritMap, bumpScale: 0.011 }),
    tiled: new Faces('pavement', {
      map: pavement,
      ...reliefMaps(pavement),
      normalScale: new THREE.Vector2(0.47, 0.47),
    }),
    masonry: new Faces('dressed stone', { map: painted(512, 512, stonework, true) }),
    speckle: new Faces('granite aggregate', { map: pulp }),
    stucco: new Faces('rendered soffits', { map: gritMap, shadowSide: THREE.BackSide }),
    pale: new Faces('fluted columns', { roughness: 0.72 }),
    metal: new Faces('painted cast iron', enamel),
    gold: new Faces('gilt bronze', { map: patina, metalness: 0.42, roughness: 0.42, roughnessMap: patina }),
    crest: new Faces('eagle', { map: painted(256, 256, heraldry), ...relief }),
    lattice: new Faces('openwork', { map: panel, ...relief, ...reliefMaps(panel, true) }),
    opal: new Faces('opal glass', { roughness: 0.26, emissive: 0xffc674, emissiveIntensity: 0.21 }),
    wire: new Faces('festoon', { roughness: 0.6 }),
    planter: new Faces('troughs', { roughness: 0.73 }),
    pots: new Faces('planter fronts', { map: painted(256, 96, trough), roughness: 0.74 }),
    slats: new Faces('pine', { map: wood, bumpMap: wood, bumpScale: 0.0018, roughness: 0.68 }),
    blooms: new Faces('centre garden', { roughness: 0.82 }),
    flowers: new Faces('petunias', { map: painted(1024, 512, garden), alphaTest: 0.48 }),
    shade: new Faces('contact', {
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      map: penumbra,
      opacity: 0.73,
    }),
  }
}

function shadow(p, x, y, z, dx, dz = dx) {
  p.shade.quad([x - dx, y, z - dz], [x + dx, y, z - dz], [x + dx, y, z + dz], [x - dx, y, z + dz], 0xffffff)
}

const WALK = 0.115
const SIDEWALK = 2.35
const RAIL = 0x67767c
const LIP = 0x94a1a8
const SHAFT = 0x485259
const BRASS = 0xb18a4d
const METAL = 0x716042
const IVORY = 0xf2eee3
const BURNISH = 0x997442
const SKEW = -0.54
const N_PIER = 16.8
const S_PIER = 61.8

function roadway(p, half, north, end1, end2, sw, se, rand) {
  const { macadam, stucco, tiled, speckle, metal } = p
  const joints = [-1, 1]
  // The straight part and the approach share texture coordinates at the skew joint.
  for (const ring of [
    [
      [-half, north],
      [half, north],
      [half, end2],
      [-half, end1],
    ],
    [[-half, end1], [half, end2], se, sw],
  ]) {
    stucco.slab(ring, -0.54, -0.022, 0xe7d9cb)
    const corners = ring.map(([x, z]) => [x, 0, z])
    macadam.quad(
      ...corners,
      0xb4b5b4,
      ring.flatMap(([x, z]) => [x / 4.8, z / 4.8]),
    )
  }
  for (const [z, skew] of [
    [N_PIER, SKEW],
    [S_PIER, SKEW],
    [-33.5, 0],
  ]) {
    for (const s of joints) {
      const a = z + s * 0.044,
        x = half - SIDEWALK
      metal.quad(
        [-x, 0.003, a - x * skew],
        [x, 0.003, a + x * skew],
        [x, 0.003, a + x * skew + 0.023],
        [-x, 0.003, a - x * skew + 0.023],
        0x56514e,
      )
    }
  }
  // Worn longitudinal hot joint; a very subdued hairline, not a lane marking.
  let seamX = 0.045
  for (let z = north + 0.05; z < end1 - 1; z++) {
    const next = 0.02 + rand() * 0.04
    const w = 0.007 + rand() * 0.015
    metal.quad(
      [seamX, 0.002, z],
      [seamX + w, 0.002, z],
      [next + w, 0.002, z + 1],
      [next, 0.002, z + 1],
      0x6a6661,
    )
    seamX = next
  }
  for (const s of SIDES) {
    const end = s < 0 ? end1 : end2
    const [farX, farZ] = s < 0 ? sw : se
    for (const [x0, z0, x1, z1] of [
      [s * half, north, s * half, end],
      [s * half, end, farX, farZ],
    ]) {
      const a = (x, y, z, out) => [x - s * out, y, z]
      const strip = (b, c, y, batch, color, len = 4.4) => {
        batch.quad(a(x0, y, z0, b), a(x0, y, z0, c), a(x1, y, z1, c), a(x1, y, z1, b), color, [
          0,
          z0 / len,
          1,
          z1 / len,
        ])
      }
      strip(0.31, SIDEWALK - 0.145, WALK, tiled, 0xffffff)
      strip(0, 0.31, WALK, speckle, 0xbfb8ab)
      strip(SIDEWALK, SIDEWALK + 0.14, 0.0017, macadam, 0x85807a, 2.5)
      const n = Math.round((z1 - z0) / 1.15)
      for (let i = 0; i < n; ++i) {
        const zA = mix(z0, z1, i / n),
          zB = mix(z0, z1, (i + 1) / n)
        const xA = mix(x0, x1, i / n),
          xB = mix(x0, x1, (i + 1) / n)
        const color = [0xd3c7b9, 0xbfb9af, 0xcac1b6, 0xcfc4bb][Math.floor(rand() * 4)]
        const curb = (margin, y) => [a(xA, y, zA, SIDEWALK - margin), a(xB, y, zB, SIDEWALK - margin)]
        const top = curb(0.145, WALK),
          lip = curb(0.012, WALK),
          edge = curb(0, WALK - 0.015)
        const base = curb(0, -0.002)
        speckle.quad(top[0], lip[0], lip[1], top[1], color, [0, 0, 0.33, 2.25])
        speckle.quad(lip[0], edge[0], edge[1], lip[1], color, [0, 0, 0.06, 2.25])
        speckle.quad(edge[0], base[0], base[1], edge[1], color, [0, 0, 0.22, 2.25])
        metal.quad(
          add(top[0], [0, 0.001, 0]),
          add(lip[0], [0, 0.001, 0]),
          add(lip[0], [0, 0.001, 0.007]),
          add(top[0], [0, 0.001, 0.007]),
          0x655e55,
        )
      }
      stucco.slab(
        [
          [x0, z0],
          [x0 - 0.2 * s, z0],
          [x1 - 0.2 * s, z1],
          [x1, z1],
        ],
        -0.31,
        WALK - 0.006,
        0xf9ead9,
      )
      stucco.slab(
        [
          [x0 + 0.045 * s, z0],
          [x0 - 0.1 * s, z0],
          [x1 - 0.1 * s, z1],
          [x1 + 0.045 * s, z1],
        ],
        -0.115,
        0.052,
        0xfff6e8,
      )
      // A low contrast strip of baked occlusion just inside the railing.
      strip(0.27, 0.33, WALK + 0.0013, speckle, 0xa59f94, 1.4)
    }
  }
}

// The main span is a single low girder, not an arch over the water. Only the
// approaches have vaults. Local skew allows through routes parallel to the quay.
function substructure(p, half, north, sw, se, rand) {
  const { masonry, stucco, metal, speckle } = p
  const edge = half - 0.23
  const abutments = []
  function pier(x0, x1, start, stop, skew, y0, y1, batch, color, tile) {
    const ring = [
      [x0, start + x0 * skew],
      [x1, start + x1 * skew],
      [x1, stop + x1 * skew],
      [x0, stop + x0 * skew],
    ]
    batch.slab(ring, y0, y1, color, tile)
    if (y0 < -5.08 && y1 >= -5.08) abutments.push(ring)
  }
  for (const s of SIDES) {
    const x = s * (edge - 0.28)
    pier(x - 0.2, x + 0.2, N_PIER, S_PIER, SKEW, -1.35, -0.48, stucco, 0xd7b39f, 2.15)
    pier(x - 0.28, x + 0.28, N_PIER, S_PIER, SKEW, -1.47, -1.34, metal, 0x7d6151)
    for (const z of [N_PIER, S_PIER]) {
      const centre = z + x * SKEW
      speckle.block(x, -0.62, centre, 1.15, 0.16, 1.46, 0xf6e8d6)
      speckle.block(x, -0.77, centre, 0.96, 0.16, 1.16, 0xe9d7c6)
      speckle.block(x, -0.93, centre, 0.84, 0.19, 0.97, 0xe4cbb9)
    }
  }
  for (let i = -3; i <= 3; ++i) {
    const x = (i * (half - 2)) / 3
    pier(x - 0.115, x + 0.115, N_PIER, S_PIER, SKEW, -1.44, -0.52, metal, 0x5a4d49)
    pier(x - 0.31, x + 0.31, N_PIER, S_PIER, SKEW, -1.55, -1.44, metal, 0x584741)
  }
  for (const [at, dir] of [
    [N_PIER, -1],
    [S_PIER, 1],
  ]) {
    const a = Math.min(at, at + dir * 1.8),
      b = Math.max(at, at + dir * 1.8)
    pier(-edge, edge, a, b, SKEW, -3.72, -0.47, stucco, 0xecbeab, 3.2)
    pier(-edge - 0.018, edge + 0.018, a - 0.04, b + 0.04, SKEW, -5.08, -3.72, masonry, 0xca7e67, 1.78)
    pier(-edge - 0.045, edge + 0.045, a - 0.08, b + 0.08, SKEW, -3.77, -3.55, speckle, 0xcbb8a4)
    pier(-edge - 0.08, edge + 0.08, a - 0.12, b + 0.12, SKEW, -8.7, -5.08, masonry, 0x847b76, 2.4)
    pier(-edge - 0.15, edge + 0.15, a - 0.16, b + 0.16, SKEW, -5.11, -4.97, speckle, 0xa39b8d)
  }

  function arcade(z, skew, span, r) {
    const step = Math.PI / 20
    const axis = -1.19 - r
    function arch(x, a, radius) {
      return [x, axis + radius * Math.sin(a), z + x * skew + radius * Math.cos(a)]
    }
    const last = span / 2
    for (const s of SIDES) {
      const a = Math.min(s * last, r * s),
        b = Math.max(s * last, r * s)
      for (const [y0, y1, batch, tone] of [
        [-8.3, -4.93, masonry, 0x8e8079],
        [-4.93, axis, masonry, 0xbb846e],
        [axis, -0.51, stucco, 0xe8c5b4],
      ]) {
        pier(-edge, edge, z + a, z + b, skew, y0, y1, batch, tone, 2.2)
      }
    }
    for (let i = 0; i < 20; i++) {
      const start = step * i,
        stop = step * (i + 1)
      const hA = arch(-edge, start, r),
        hB = arch(edge, start, r)
      const hC = arch(edge, stop, r),
        hD = arch(-edge, stop, r)
      masonry.quad(hA, hB, hC, hD, 0x9d8e82, [0, i * 0.235, edge * 0.92, (i + 1) * 0.235])
      for (const s of SIDES) {
        const x = edge * s,
          a = arch(x, start, r),
          b = arch(x, stop, r)
        stucco.quad(a, b, [x, -0.51, b[2]], [x, -0.51, a[2]], 0xe6bfae, [
          a[2] / 3,
          a[1] / 3,
          b[2] / 3,
          b[1] / 3,
          b[2] / 3,
          0,
          a[2] / 3,
          0,
        ])
        const raised = (angle, radius, depth) => add(arch(x, angle, radius), [depth * s, 0, 0])
        const color = [0xecd7bd, 0xe2cbae, 0xf8e5c9, 0xd9c4a8][Math.floor(rand() * 4)]
        const outer = r + 0.415 + (i === 9 || i === 10 ? 0.11 : 0)
        const va = raised(start + 0.003, r - 0.039, 0.077)
        const vb = raised(stop - 0.003, r - 0.039, 0.077)
        const vc = raised(stop - 0.003, outer, 0.077)
        const vd = raised(start + 0.003, outer, 0.077)
        speckle.quad(va, vb, vc, vd, color)
        speckle.quad(va, vb, b, a, 0xb9a892)
        speckle.quad(vc, vd, raised(start, outer, -0.005), raised(stop, outer, -0.005), 0xbfb29c)
        speckle.quad(vb, vc, raised(stop, outer, 0), b, 0x968579)
      }
    }
    for (const s of SIDES)
      for (const d of SIDES) {
        const x = s * edge
        const centre = z + skew * x + (d * (last + r)) / 2
        for (const [y, depth, width, clr] of [
          [axis, 0.23, 0.15, 0xdac6af],
          [axis + 0.12, 0.08, 0.1, 0xe1cebb],
          [-4.93, 0.12, 0.1, 0xa79784],
        ]) {
          speckle.block(x, y, centre, 0.34, depth, last - r + width, clr)
        }
      }
  }
  for (let n = -2; n < 4; n++) arcade(-15.8 + 8 * n, 0, 8, 3.19)
  for (let n = 0; n < 4; n++) arcade(66.35 + 8.03 * n, SKEW, 8.03, 3.17)
  // Retaining walls behind the two sloping approaches; don't obstruct the streets.
  pier(-edge, edge, north, -35.8, 0, -7.5, -0.5, stucco, 0xdcbca5, 2.8)
  const approach = []
  for (const s of SIDES) {
    const x = edge * s
    const extent = N_PIER + SKEW * x
    if (extent > 12.2) {
      stucco.block(x - s * 0.23, -4, (extent + 12.2) / 2, 0.44, 7.0, extent - 12.2, 0xe5bdab)
    }
    const next = s < 0 ? sw : se
    const end = s < 0 ? 95.6 : 81
    const split = 94.46 + SKEW * x
    const xx = mix(x, next[0], Math.max(0, (split - end) / (next[1] - end)))
    approach.push([xx, split])
  }
  const ramp = [...approach, [se[0] - 0.22, se[1]], [sw[0] + 0.22, sw[1]]]
  masonry.slab(ramp, -8.1, -0.5, 0xd5b9a2, 2.6)
  abutments.push(ramp, [
    [-edge, 12.2],
    [edge, 12.2],
    [edge, N_PIER + SKEW * edge],
    [-edge, N_PIER - SKEW * edge],
  ])
  return abutments
}

function globe(p, x, y, z, ceremonial) {
  const scale = ceremonial ? 0.171 : 0.192
  const a = ceremonial ? 1.24 : 1.05
  const profile = []
  for (let j = 0; j <= 9; j++) {
    const t = Math.PI * (0.125 + (0.81 * j) / 9)
    profile.push([-scale * a * Math.cos(t), scale * Math.sin(t)])
  }
  p.opal.turn(x, y, z, profile, 14, 0xfff8dd)
  const c = ceremonial ? BRASS : METAL
  p.gold.turn(
    x,
    y,
    z,
    [
      [-0.306, 0.046],
      [-0.269, 0.055],
      [-0.207, 0.093],
      [-0.194, 0.118],
      [-0.158, 0.119],
      [-0.156, 0.072],
    ],
    10,
    c,
  )
  if (ceremonial) {
    p.pale.turn(
      x,
      y,
      z,
      [
        [0.188, 0.082],
        [0.207, 0.085],
        [0.27, 0.046],
        [0.286, 0.013],
      ],
      8,
      0xe9e0ca,
    )
    p.gold.turn(
      x,
      y,
      z,
      [
        [0.193, 0.086],
        [0.205, 0.085],
      ],
      10,
      BURNISH,
    )
  } else
    p.opal.turn(
      x,
      y,
      z,
      [
        [0.19, 0.05],
        [0.202, 0.004],
      ],
      8,
      0xfff8de,
    )
}

// The tall posts have an open six-light crown, not a row of equally sized
// street lamps. The bird is a small punched-metal finial on the tapered spire.
function lantern(p, x, z, main) {
  const { pale, gold, metal, crest } = p
  const y = WALK
  if (main) {
    for (const [low, high, width, color] of [
      [0, 0.084, 0.94, 0xd5ccbc],
      [0.084, 0.124, 0.91, IVORY],
      [0.124, 0.914, 0.81, 0xe3ded3],
      [0.914, 0.996, 0.89, IVORY],
      [0.996, 1.035, 0.915, 0xd8d0bf],
      [1.035, 1.12, 0.88, IVORY],
    ])
      pale.block(x, y + (low + high) / 2, z, width, high - low, width, color)
    for (const s of SIDES)
      for (const axis of SIDES) {
        const fx = axis > 0 ? s : 0,
          fz = axis < 0 ? s : 0
        for (const [a, b, d, color] of [
          [0.62, 0.6, 0.409, IVORY],
          [0.522, 0.522, 0.417, 0xc3bfb9],
          [0.493, 0.495, 0.424, 0xd7d3ca],
        ]) {
          pale.block(x + fx * d, y + 0.511, z + fz * d, fx !== 0 ? 0.013 : a, b, fz !== 0 ? 0.013 : a, color)
        }
      }
    pale.turn(
      x,
      y,
      z,
      [
        [1.12, 0.404],
        [1.205, 0.412],
        [1.247, 0.356],
        [1.306, 0.355],
        [1.334, 0.405],
        [1.385, 0.392],
        [1.428, 0.339],
        [1.532, 0.304],
      ],
      24,
      IVORY,
    )
    // Flute returns are geometric to keep a scalloped silhouette against the sky.
    const n = 20
    const r = [0.306, 0.306, 0.293, 0.281, 0.293]
    for (let i = 0; i < 5 * n; ++i) {
      const a = (TAU * i) / (5 * n),
        b = (TAU * (i + 1)) / (5 * n)
      const u = r[i % 5],
        v = r[(i + 1) % 5]
      pale.quad(
        radial(x, y + 1.52, z, u, a),
        radial(x, y + 7.578, z, u * 0.83, a),
        radial(x, y + 7.578, z, v * 0.83, b),
        radial(x, y + 1.52, z, v, b),
        [0xf8f5ed, IVORY, 0xd4d0c8, 0xdfdad0, IVORY][i % 5],
      )
    }
    for (const elev of [6.25, 6.41, 7.16]) {
      const rad = 0.32 - (elev - 1.5) * 0.0084
      metal.turn(
        x,
        y + elev,
        z,
        [
          [0, rad],
          [0.017, rad],
        ],
        24,
        0x645c54,
      )
    }
    pale.turn(
      x,
      y,
      z,
      [
        [7.57, 0.258],
        [7.6, 0.28],
        [7.666, 0.3],
        [7.7, 0.27],
      ],
      20,
      IVORY,
    )
    gold.turn(
      x,
      y,
      z,
      [
        [7.694, 0.289],
        [7.735, 0.333],
        [7.78, 0.315],
        [7.86, 0.33],
        [8.073, 0.416],
        [8.147, 0.511],
        [8.182, 0.515],
        [8.213, 0.435],
      ],
      18,
      BURNISH,
    )
    for (let i = 0; i < 12; ++i) {
      const a = (TAU * i) / 12
      const foot = radial(x, y + 7.74, z, 0.325, a)
      const tip = radial(x, y + 8.193, z, 0.53, a)
      const l = radial(x, y + 8.035, z, 0.443, a - 0.16)
      const r = radial(x, y + 8.035, z, 0.443, a + 0.16)
      const ridge = radial(x, y + 8.057, z, 0.534, a)
      gold.quad(foot, l, tip, ridge, 0xcc9b52)
      gold.quad(foot, ridge, tip, r, 0x90723d)
      gold.bar(foot, ridge, 0.025, 0xe8c16d)
    }
    gold.turn(
      x,
      y,
      z,
      [
        [8.211, 0.521],
        [8.246, 0.552],
        [8.303, 0.542],
        [8.32, 0.5],
        [8.385, 0.49],
        [8.43, 0.596],
        [8.483, 0.61],
        [8.514, 0.32],
      ],
      6,
      BRASS,
      1,
      false,
    )
    gold.turn(
      x,
      y,
      z,
      [
        [8.47, 0.277],
        [8.588, 0.204],
        [8.616, 0.146],
        [8.684, 0.095],
        [9.814, 0.029],
        [10.029, 0.028],
        [10.079, 0.073],
        [10.129, 0.076],
        [10.188, 0.032],
        [10.256, 0.034],
      ],
      12,
      0xd8a24d,
    )
    for (const offset of [-0.023, 0.023]) {
      crest.quad(
        [x - 0.363, y + 10.1, z + offset],
        [x + 0.363, y + 10.1, z + offset],
        [x + 0.363, y + 10.82, z + offset],
        [x - 0.363, y + 10.82, z + offset],
        0xffffe7,
      )
    }
    gold.turn(
      x,
      y,
      z,
      [
        [10.21, 0.018],
        [10.647, 0.018],
      ],
      8,
      BRASS,
    )
  } else {
    metal.block(x, y + 0.5, z, 0.427, 1, 0.427, SHAFT)
    for (const [h, d] of [
      [0.045, 0.512],
      [0.163, 0.45],
      [0.928, 0.475],
      [1.031, 0.476],
    ]) {
      metal.block(x, y + h, z, d, 0.084, d, RAIL)
    }
    for (const s of SIDES) {
      metal.block(x + s * 0.217, y + 0.534, z, 0.022, 0.594, 0.318, LIP)
      metal.block(x + s * 0.231, y + 0.534, z, 0.013, 0.561, 0.276, SHAFT)
    }
    metal.turn(
      x,
      y,
      z,
      [
        [1.061, 0.197],
        [1.118, 0.209],
        [1.172, 0.156],
        [1.198, 0.186],
        [1.266, 0.182],
        [1.315, 0.126],
        [1.396, 0.112],
        [1.436, 0.151],
        [1.529, 0.123],
        [1.733, 0.102],
        [3.939, 0.077],
        [4.08, 0.104],
        [4.145, 0.084],
        [5.686, 0.064],
        [5.74, 0.096],
        [5.822, 0.137],
        [5.95, 0.18],
        [6.006, 0.221],
        [6.088, 0.202],
        [6.188, 0.123],
        [6.314, 0.055],
        [6.803, 0.051],
      ],
      12,
      SHAFT,
    )
    for (const a of [1.15, 3.94, 5.816]) {
      const r = a < 2 ? 0.178 : 0.103
      gold.turn(
        x,
        y + a,
        z,
        [
          [-0.04, r],
          [0, r * 1.285],
          [0.03, r * 1.285],
          [0.08, r],
          [0.138, r * 0.98],
        ],
        12,
        0x927547,
      )
    }
    globe(p, x, y + 7.008, z, false)
  }
  const arms = main ? 6 : 4
  const radius = main ? 0.79 : 0.498
  const h = y + (main ? 8.46 : 5.97)
  const batch = main ? gold : metal
  const metalColor = main ? 0xb68b47 : RAIL
  for (let i = 0; i < arms; i++) {
    const a = (TAU * i) / arms + 0.324
    const at = (r, dy) => radial(x, h + dy, z, r * radius, a)
    const pin = at(1, 0.492)
    const next = radial(x, h + 0.492, z, radius, a + TAU / arms)
    const mid = add(lerp3(pin, next, 0.5), [0, -0.057, 0])
    batch.bar(at(0.21, 0.02), at(0.74, 0.139), 0.067, metalColor)
    batch.bar(at(0.74, 0.139), pin, 0.063, metalColor)
    batch.bar(at(0.12, 0.32), pin, 0.04, metalColor)
    batch.bar(pin, mid, 0.033, metalColor)
    batch.bar(mid, next, 0.033, metalColor)
    // Spiral under the candle cup.
    let prev = at(0.68, 0.132)
    for (let j = 1; j <= 11; j++) {
      const t = j / 11,
        q = t * TAU * 1.18,
        r = mix(0.162, 0.027, t)
      const pt = at(0.672 + r * Math.sin(q), 0.261 - r * Math.cos(q))
      batch.bar(prev, pt, 0.031, metalColor)
      prev = pt
    }
    globe(p, pin[0], h + 0.759, pin[2], main)
  }
}

// A soft additive pool follows the raised path and the lower asphalt separately.
// This avoids dozens of point lights, and never illuminates the water or banks.
function duskWash() {
  const falloff = painted(128, 128, (g) => {
    const k = g.createRadialGradient(64, 64, 0, 64, 64, 63.5)
    k.addColorStop(0, '#ffffffff')
    k.addColorStop(0.38, '#ffffffae')
    k.addColorStop(0.76, '#ffffff34')
    k.addColorStop(1, '#ffffff00')
    g.fillStyle = k
    g.fillRect(0, 0, 128, 128)
  })
  const mat = new THREE.MeshBasicMaterial({
    map: falloff,
    color: 0xffc686,
    transparent: true,
    blending: THREE.AdditiveBlending,
    opacity: 0.087,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  mat.name = 'Orlik · lamplight'
  mat.forceSinglePass = true
  return new Faces('lamplight', null, mat)
}

function pool(wash, pos, z, north, south, tall) {
  const r = tall ? 6.56 : 5.57
  const start = Math.max(z - r, north),
    end = Math.min(z + r, south)
  for (const [low, high, y] of [
    [0.04, SIDEWALK, WALK + 0.012],
    [SIDEWALK, r, 0.012],
  ]) {
    const at = (depth, inset) => [pos(depth, inset), y, depth]
    const uv = (depth, inset) => [0.5 + (inset - 0.26) / (2 * r), 0.5 + (depth - z) / (2 * r)]
    wash.quad(at(start, low), at(start, high), at(end, high), at(end, low), 0xffffff, [
      ...uv(start, low),
      ...uv(start, high),
      ...uv(end, high),
      ...uv(end, low),
    ])
  }
}

function festoon(p, a, b) {
  const len = Math.hypot(...diff(b, a))
  const n = Math.max(12, Math.round(len / 0.46))
  const dip = Math.min(1.48, 0.036 * len)
  const at = (t) => add(lerp3(a, b, t), [0, -4 * t * (1 - t) * dip, 0])
  const spans = Math.max(6, Math.ceil(len / 2.5))
  for (let i = 0; i < spans; ++i) {
    const q = at(i / spans),
      r = at((i + 1) / spans)
    p.wire.travel.quad(add(q, [0, -0.153, 0]), add(r, [0, -0.153, 0]), r, q, 0xffffff, [
      (i * n) / spans,
      0,
      ((i + 1) * n) / spans,
      1,
    ])
  }
  for (let i = 1; i <= n; i++) {
    const u = at((i - 1) / n),
      v = at(i / n)
    p.wire.bar(u, v, 0.016, 0x49453f)
    if (i === n) continue
    const [x, y, z] = v
    p.wire.bar(v, [x, y - 0.066, z], 0.032, 0x514b44)
    // Small faceted glass drop at the end of each lampholder.
    p.opal.turn(
      x,
      y - 0.078,
      z,
      [
        [-0.058, 0.006],
        [-0.024, 0.031],
        [0.016, 0.018],
      ],
      4,
      0xf7dfb0,
    )
  }
}

function bouquet(p, a, b, height, variety, tint = 0xffffff) {
  const x = 0.5 * (variety % 2),
    y = 0.5 * Math.floor(variety / 2)
  p.flowers.quad(a, b, add(b, [0, height, 0]), add(a, [0, height, 0]), tint, [
    x + 0.001,
    y + 0.001,
    x + 0.499,
    y + 0.498,
  ])
}

function hangingPlanter(p, a, b, normal, rand) {
  const { planter } = p
  const tone = [0x848682, 0x808886, 0x767d80][Math.floor(rand() * 3)]
  // The 2025 summer boxes face the footway, not the river. Leave 4 cm
  // clearance behind the player limit; the lip hangs just below the rail.
  const v = (t, h, out) => add(lerp3(a, b, t), add([0, h - 0.074, 0], mul(normal, -0.86 * out)))
  const right = v(1, 1, 0.273),
    left = v(0, 1, 0.273)
  const corners = [left, right, v(1, 1, 0.052), v(0, 1, 0.052)]
  const base = [v(0.045, 0.78, 0.246), v(0.955, 0.78, 0.246), v(0.955, 0.78, 0.078), v(0.045, 0.78, 0.078)]
  for (let k = 1; k < 4; k++) {
    const j = (k + 1) % 4
    planter.quad(base[k], base[j], corners[j], corners[k], tone)
  }
  planter.quad(...base, tone)
  planter.quad(...corners, 0x404628)
  planter.bar(left, right, 0.021, 0x65665e)
  for (const t of [0.18, 0.82]) {
    const anchor = v(t, 1.202, 0.042)
    planter.bar(v(t, 1.202, -0.047), anchor, 0.014, 0x555853)
    planter.bar(anchor, v(t, 0.972, 0.064), 0.019, 0x51534b)
  }
  const variant = Math.floor(rand() * 4)
  const travel = p.planter.travel
  p.pots.quad(base[0], base[1], right, left, tone)
  bouquet({ flowers: travel.petals }, v(-0.08, 0.889, 0.245), v(1.09, 0.889, 0.245), 0.347, variant)
  bouquet(p, v(-0.06, 0.946, 0.262), v(1.08, 0.95, 0.261), 0.263 + 0.041 * rand(), variant)
  bouquet(p, v(-0.05, 0.96, 0.107), v(1.06, 0.94, 0.08), 0.256 + 0.062 * rand(), (variant + 1) % 4)
  const u = (variant % 2) * 0.5,
    t = Math.floor(variant / 2) * 0.5
  for (const flowers of [p.flowers, travel.petals])
    flowers.quad(
      v(-0.05, 1.098, 0.035),
      v(1.046, 1.112, 0.039),
      v(1, 1.107, 0.302),
      v(0, 1.105, 0.312),
      0xffffef,
      [u, t, u + 0.5, t + 0.5],
    )
}

function railPost(p, [x, y, z]) {
  const { metal, speckle } = p
  if (metal.posts) {
    metal.posts.push(new THREE.Matrix4().makeTranslation(x, y, z))
    return
  }
  speckle.block(x, y + 0.019, z, 0.18, 0.038, 0.188, 0xb5ab9d)
  metal.turn(
    x,
    y,
    z,
    [
      [0.033, 0.082],
      [0.055, 0.087],
      [0.12, 0.081],
      [0.15, 0.06],
      [0.18, 0.059],
      [0.204, 0.065],
      [0.224, 0.055],
      [1.01, 0.055],
      [1.031, 0.067],
      [1.071, 0.067],
      [1.129, 0.076],
      [1.145, 0.055],
      [1.175, 0.038],
      [1.179, 0.005],
    ],
    9,
    RAIL,
  )
}

function railing(p, a, b, side, rand, hanging = false) {
  const axis = unit(diff(b, a))
  const normal = mul(unit(cross(UP, axis)), side)
  const len = Math.hypot(...diff(b, a))
  const n = Math.max(1, Math.round(len / 2.43))
  const { metal, lattice } = p
  railPost(p, a)
  const at = (centre, y, off = 0) => add(centre, add([0, y, 0], mul(normal, off)))
  for (const [height, depth, width, color] of [
    [1.09, 0.09, 0.064, RAIL],
    [1.123, 0.098, 0.014, LIP],
    [1.034, 0.065, 0.014, LIP],
    [0.861, 0.048, 0.032, RAIL],
    [0.128, 0.043, 0.048, RAIL],
  ])
    metal.bar(at(a, height), at(b, height), depth, color, width)
  for (let k = 0; k < n; k++) {
    const left = lerp3(a, b, k / n),
      right = lerp3(a, b, (k + 1) / n)
    railPost(p, right)
    for (const s of SIDES) {
      const o = s * 0.013
      lattice.quad(at(left, 0.146, o), at(right, 0.146, o), at(right, 1.059, o), at(left, 1.059, o), 0xd9e3e5)
    }
    for (const t of [0.21, 0.5, 0.79]) {
      const m = lerp3(left, right, t)
      p.shoes.bar(at(m, 0), at(m, 0.11), 0.039, RAIL)
      p.shoes.bar(at(m, 0.041, -0.047), at(m, 0.041, 0.047), 0.085, RAIL, 0.022)
    }
    if (!hanging || len / n < 1.65) continue
    const count = Math.max(2, Math.round(len / n / 0.72))
    for (let j = 0; j < count; ++j) {
      const anchor = lerp3(left, right, (j + 0.5) / count)
      const half = Math.min(0.333, (len / n / count) * 0.445)
      hangingPlanter(p, add(anchor, mul(axis, -half)), add(anchor, mul(axis, half)), normal, rand)
    }
  }
}

function stairs(p, entry, rand) {
  const { x, z, width, run, drop } = entry
  const s = Math.sign(x)
  const landing = 1.35
  const outer = x + s * (width / 2 - 0.09)
  const inner = x - s * (width / 2 - 0.08)
  const z0 = z - landing,
    z1 = z - run
  const m = Math.round((drop + WALK) / 0.168),
    dy = (drop + WALK) / m
  const dz = (run - landing) / m
  p.stucco.block(x, WALK - 0.22, z, width, 0.42, landing * 2, 0xddcdb3)
  p.tiled.quad(
    [x - width / 2, WALK, z0],
    [x + width / 2, WALK, z0],
    [x + width / 2, WALK, z + landing],
    [x - width / 2, WALK, z + landing],
    0xfffcf6,
    [0, 0, 1, (landing * 2) / 4.4],
  )
  for (let j = 0; j < m; ++j) {
    const top = WALK - dy * (j + 1)
    const mid = z0 - (j + 0.5) * dz
    p.speckle.block(x, top - 0.224, mid, width, 0.448, dz, j % 3 === 1 ? 0xbcb4a7 : 0xb9b0a7)
    p.speckle.block(x, top - 0.022, mid - dz / 2, width, 0.044, 0.051, 0xdcd1bc)
  }
  const west = x - width / 2,
    east = x + width / 2
  for (const t of SIDES) {
    const a = t < 0 ? west : east
    p.stucco.quad(
      [a, WALK - 0.154, z0],
      [a, -drop, z1],
      [a, -drop - 0.57, z1],
      [a, WALK - 0.69, z0],
      0xf0cdad,
      [0, 0, run / 2.5, 0.21],
    )
  }
  p.stucco.quad(
    [west, WALK - 0.69, z0],
    [east, WALK - 0.69, z0],
    [east, -drop - 0.57, z1],
    [west, -drop - 0.57, z1],
    0xd5b6a1,
    [0, 0, 0.9, run / 2.5],
  )
  railing(p, [outer, WALK, z0], [outer, WALK, z + landing], s, rand)
  railing(p, [inner, WALK, z + landing], [outer, WALK, z + landing], s, rand)
  railing(p, [outer, -drop, z1], [outer, WALK, z0], s, rand)
  railing(p, [inner, -drop, z1], [inner, WALK, z0], -s, rand)
  p.masonry.block(x, WALK - (drop + 0.9) / 2, z, width - 0.39, drop + 0.5, 1.98, 0xccb598, 2.2)
}

// At arm's length the plants are actual folded leaves and five-lobed trumpet
// flowers rather than the atlas used outboard of the rails. Two colourways share
// one set of leaves each; a different rotation breaks up the repetition.
function petunias(p, rand, variety) {
  const bed = p.blooms
  const rose = variety
    ? [0xed2770, 0xee749d, 0xfff0ec, 0xe9a4cd, 0xfff4ea]
    : [0xc42368, 0xa53585, 0xe74c88, 0xfff0e2, 0xce2873]
  const greens = [0x62912f, 0x85a941, 0x77962b, 0x5d7826, 0x8caa40, 0x405d20]
  const stem = (i, count) => {
    const t = Math.sqrt((i + rand()) / count)
    const a = i * 2.39996323 + 0.33 * rand()
    const h = 0.756 + 0.225 * Math.sqrt(1 - t * t) + 0.064 * rand()
    const dir = unit([t * Math.cos(a), 0.86 - t * 0.66, t * Math.sin(a)])
    const at = radial(0, h, 0, t * 0.461, a)
    return { dir, at }
  }
  bed.turn(
    0,
    0,
    0,
    [
      [0.669, 0.406],
      [0.787, 0.437],
      [0.862, 0.364],
      [0.912, 0.265],
      [0.957, 0.123],
      [0.962, 0.001],
    ],
    19,
    0x24451d,
  )
  for (let i = 0; i < 448; ++i) {
    const { dir, at } = stem(i, 448)
    const axis = unit(add(dir, [rand() * 1.8 - 0.9, rand() - 0.68, rand() * 1.8 - 0.9]))
    const out = mul(axis, 0.041 + rand() * 0.047)
    const across = mul(unit(cross(axis, UP)), 0.021 + rand() * 0.015)
    const start = diff(at, mul(dir, 0.054))
    const tip = add(at, out)
    const mid = lerp3(start, tip, 0.56)
    const raised = add(mid, [0, 0.009, 0])
    const g = new THREE.Color(greens[Math.floor(rand() * greens.length)]).multiplyScalar(
      0.82 + 0.25 * Math.sin(2.952 * i),
    )
    bed.quad(start, diff(mid, across), tip, raised, [0x163415, g, g, 0x97ad54])
    bed.quad(start, raised, tip, add(mid, across), [0x1c3614, 0x75923d, g, g])
  }
  for (let i = 0; i < 68; ++i) {
    const { dir, at } = stem(i, 68)
    const axis = unit(add(dir, [rand() * 0.81 - 0.4, rand() * 0.81 - 0.28, rand() * 0.81 - 0.4]))
    const base = add(at, mul(dir, 0.028))
    const right = unit(cross(axis, UP)),
      up = cross(axis, right)
    const radius = 0.034 + rand() * 0.017
    const roseTone = rose[Math.floor(rand() * rose.length)]
    const color = new THREE.Color(roseTone)
    const rim = color.clone().lerp(new THREE.Color(0xffdfef), 0.22)
    const crease = color.clone().multiplyScalar(0.66)
    const throat = color.clone().multiplyScalar(0.075)
    // Five softly folded petals. Independent lean and curl break up the
    // regular sunburst at the tip of each trumpet.
    const petals = 15
    const points = []
    for (let k = 0; k < petals; k++) {
      const angle = (TAU * k) / petals + i
      const dir = add(mul(right, Math.cos(angle)), mul(up, Math.sin(angle)))
      const point = (r, h) => add(base, add(mul(dir, r * radius), mul(axis, h * radius)))
      const fold = k % 3 === 0
      const curl = 0.071 * Math.sin(angle * 4 + i)
      points.push({
        root: point(0.072, 0.023),
        inside: point(0.31, 0.783),
        lip: point(fold ? 0.796 : 1 + 0.4 * curl, (fold ? 0.935 : 1.07) + curl),
        inner: fold ? crease : color,
        edge: fold ? color : rim,
        normal: unit(add(axis, mul(dir, fold ? -0.43 : -0.095 + curl))),
      })
    }
    for (let k = 0; k < petals; k++) {
      const a = points[k],
        b = points[(k + 1) % petals]
      bed.quad(a.root, b.root, b.inside, a.inside, [throat, throat, b.inner, a.inner])
      bed.quad(a.inside, b.inside, b.lip, a.lip, [a.inner, b.inner, b.edge, a.edge], undefined, [
        a.normal,
        b.normal,
        b.normal,
        a.normal,
      ])
    }
  }
}

function bench(p, x, z, rand) {
  const { speckle, planter, metal } = p
  shadow(p, x, 0.009, z, 1.52)
  // Washed stone annulus, return and visible dark soil.
  speckle.turn(
    x,
    0,
    z,
    [
      [0, 0.518],
      [0.062, 0.542],
      [0.694, 0.546],
      [0.713, 0.535],
      [0.713, 0.467],
      [0.687, 0.457],
      [0.594, 0.457],
    ],
    40,
    0xe9dfd4,
    0.45,
  )
  planter.turn(
    x,
    0,
    z,
    [
      [0.611, 0.455],
      [0.611, 0.001],
    ],
    30,
    0x3e3825,
  )
  metal.turn(
    x,
    0,
    z,
    [
      [0.357, 0.94],
      [0.398, 0.94],
    ],
    45,
    0x312c29,
  )
  for (let j = 0; j < 5; j++) {
    const t = (j * TAU) / 5
    const foot = radial(x, 0.054, z, 0.544, t)
    const head = radial(x, 0.389, z, 0.946, t)
    metal.bar(foot, head, 0.037, 0x342f2b)
    metal.bar(foot, radial(x, 0.39, z, 0.551, t), 0.044, 0x342f2b)
    metal.bar(head, radial(x, 0.39, z, 0.538, t), 0.037, 0x342f2b)
  }
  const slats = [0x77523e, 0x805f51, 0x79594b, 0x846355, 0x73574c, 0x6a493c]
  for (let j = 0; j < 45; j++) {
    const a = (TAU * j) / 45 + 0.0034,
      b = (TAU * (j + 1)) / 45 - 0.0034
    const c = slats[Math.floor(rand() * slats.length)]
    const board = (y, inner, outer) => [
      radial(x, y, z, inner, a),
      radial(x, y, z, outer, a),
      radial(x, y, z, outer, b),
      radial(x, y, z, inner, b),
    ]
    const top = board(0.452, 0.551, 1.014),
      base = board(0.396, 0.55, 1.023)
    const returnEdge = board(0.444, 0.551, 1.023)
    const phase = (j * 0.31953) % 1
    p.slats.quad(...top, c, [0, phase, 0.88, phase, 0.88, phase + 0.34, 0, phase + 0.19])
    planter.quad(...base, 0x503b2d)
    planter.quad(top[1], top[2], returnEdge[2], returnEdge[1], 0x9b7662)
    planter.quad(returnEdge[1], returnEdge[2], base[2], base[1], c)
    planter.quad(top[0], top[1], base[1], base[0], 0x574032)
    planter.quad(top[2], top[3], base[3], base[2], 0x523b2e)
    const f = radial(x, 0.453, z, 0.916, (a + b) / 2)
    metal.quad(
      add(f, [-0.007, 0, -0.007]),
      add(f, [0.007, 0, -0.007]),
      add(f, [0.007, 0, 0.007]),
      add(f, [-0.007, 0, 0.007]),
      0x443d36,
    )
  }
  // The plants share the same matrices but are batched separately by variety.
}

/**
 * @param {number} length  north curb to the midpoint of the skew joint (m)
 * @param {number} width   outer straight deck width (m)
 * @param {{road?: THREE.Texture, roadNormal?: THREE.Texture, roadRough?: THREE.Texture}} textures
 * @param {(x:number,z:number)=>number} [groundY] optional local terrain elevation
 * @returns {THREE.Group} Coordinates in userData are local metres, inclusive of scaling.
 */
export function buildBridge(length = 176.63, width = 16.4, textures = {}, groundY, capturedRails = false) {
  const rand = generator(33918329)
  const group = new THREE.Group()
  group.name = 'Александровский мост · Орлик'
  const sx = width / 16.4,
    sz = length / 176.63
  const half = 8.2,
    north = -88.315,
    westEnd = 95.6,
    eastEnd = 81
  const sw = [-6, 141],
    se = [18.3, 137.7]
  const flare = [[half, eastEnd], se, [7.6, 139.1], sw, [-half, westEnd]]
  const scaled = ([x, z]) => [x * sx, z * sz]
  const obstacles = []
  const flights = [
    { x: -9.45, z: -28.5, width: 2.5, run: 13.9, drop: 4.47 },
    { x: 9.45, z: -21, width: 2.5, run: 7.8, drop: 4.98 },
  ]
  for (const f of flights) {
    if (typeof groundY !== 'function') continue
    const level = groundY(f.x * sx, (f.z - f.run) * sz)
    if (Number.isFinite(level) && level < -0.5) f.drop = -level
  }
  const p = palette()
  const silhouette = travelPalette(p)
  p.shoes = new Faces('iron feet', null, p.metal.material)
  p.planter.travel = silhouette
  p.wire.travel = silhouette.string
  if (textures?.road) {
    const m = p.macadam.material
    m.map = textures.road
    m.bumpMap = null
    m.normalMap = textures.roadNormal || null
    m.normalScale.set(0.275, 0.275)
    m.roughnessMap = textures.roadRough || null
    m.roughness = 1
    m.color.setScalar(2.42)
    // Asphalt_02 has a distinctive deep crack. Break up both the recognizable
    // repetition and the long-distance shimmer rather than tiling the mark over
    // the whole 229 m approach. Preserve fine aggregate close to the camera.
    m.customProgramCacheKey = () => 'orlik-macadam-v2'
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        vec2 st = vMapUv;
        vec2 st2 = mat2(.96,.51,-.51,.96) * st + vec2(.31, .75);
        vec2 st3 = mat2(-.24,.71,-.71,-.24) * st + vec2(.23, .42);
        vec3 coarse = texture2D(map,st).rgb;
        vec3 fine = texture2D(map,st2).rgb;
        vec3 wear = texture2D(map,st3).rgb;
        float q = .44 + .24 * sin(st.x*3.13 + cos(st.y*2.7)) * cos(st.y*1.35);
        vec3 mixStone = mix(mix(coarse, fine, q), wear, .31);
        float fade = smoothstep(4.,36.,length(vViewPosition));
        float tarShade = .98 + .042*cos(st.x*1.73 - cos(st.y*2.142))
          + .023*cos(st.x*3.612+st.y*2.36);
        diffuseColor.rgb *= mix(mixStone,vec3(.132,.126,.118),.21+.53*fade) * tarShade;
      `,
      )
    }
  }
  const smallLamps = [],
    bigLamps = [],
    seats = []
  const wash = duskWash()
  p.metal.posts = []
  roadway(p, half, north, westEnd, eastEnd, sw, se, rand)
  const abutments = substructure(p, half, north, sw, se, rand)
  for (const { x, z, width } of flights) {
    const l = width / 2 - 0.195
    abutments.push([
      [x - l, z - 0.99],
      [x + l, z - 0.99],
      [x + l, z + 0.99],
      [x - l, z + 0.99],
    ])
  }
  for (const entry of flights) stairs(p, entry, rand)
  for (const side of SIDES) {
    const end = side < 0 ? westEnd : eastEnd
    const [farX, farZ] = side < 0 ? sw : se
    const pos = (z, inset) =>
      side * (half - inset) + (farX - side * half) * Math.max(0, (z - end) / (farZ - end))
    const at = (z) => [pos(z, 0.154), WALK, z]
    const gate = side < 0 ? flights[0].z : flights[1].z
    const shift = side * (half - 0.478) * SKEW
    const rows = [
      [-83, false],
      [-63.6, false],
      [-44.4, false],
      [-15.8, false],
      [1.32, false],
      [N_PIER + shift, true],
      [S_PIER + shift, true],
      [79.7, false],
      [98.6, false],
      [116.8, false],
      [134.2, false],
    ]
    const gaps = [[gate - 1.35, gate + 1.35]]
    let last
    for (const [z, main] of rows) {
      const x = pos(z, main ? 0.478 : 0.264)
      const size = main ? 0.473 : 0.243
      ;(main ? bigLamps : smallLamps).push(new THREE.Matrix4().makeTranslation(x, 0, z))
      pool(wash, pos, z, north, farZ, main)
      gaps.push([z - size, z + size])
      obstacles.push({ x, z, r: main ? 0.56 : 0.33 })
      const support = [x, main ? 6.454 : 5.2, z]
      if (last && !capturedRails) festoon(p, last, support)
      last = support
    }
    const panels = (from, to) => {
      if (capturedRails || from >= to - 0.05) return
      if (from < end && to > end) {
        railing(p, at(from), at(end), side, rand, true)
        railing(p, at(end), at(to), side, rand, true)
      } else railing(p, at(from), at(to), side, rand, true)
    }
    let from = north
    for (const [a, b] of gaps.sort((u, v) => u[0] - v[0])) {
      panels(from, a)
      from = b
    }
    panels(from, farZ)
  }
  for (let i = 0; !capturedRails && i < 20; ++i) {
    const z = i * 10 - 79
    const x = Math.max(0, (z - 88.315) * 0.112)
    seats.push(new THREE.Matrix4().makeRotationY(rand() * TAU).setPosition(x, 0, z))
    obstacles.push({ x, z, r: 1.032 })
  }
  let update
  if (capturedRails) {
    // Stairs keep their physical treads, short guardrails and solid footprints.
    // The survey module owns the deck rails, lanterns and their visible posts.
    const posts = p.metal.posts
    if (posts.length)
      repeated(group, p, ['metal', 'speckle'], 'stair baluster', posts, (part) => railPost(part, [0, 0, 0]))
    const fast = travelAsphalt(p.macadam.material)
    for (const [key, batch] of Object.entries(p)) {
      const mesh = batch.flush(group)
      if (key === 'macadam' && mesh)
        update = (_, quality, moving) => {
          mesh.material = moving && quality === 'low' ? fast : p.macadam.material
        }
    }
  } else update = bridgeLevels(group, p, silhouette, smallLamps, bigLamps, seats, rand)
  const lightPools = wash.flush(group)
  lightPools.visible = false
  const opal = p.opal.material
  group.scale.set(sx, 1, sz)
  group.userData = {
    update,
    setDusk(enabled) {
      silhouette.lamp.material.color.setScalar(enabled ? 2.45 : 0.98)
      silhouette.string.material.color.setScalar(enabled ? 2.45 : 0.91)
      lightPools.visible = Boolean(enabled)
      opal.emissiveIntensity = enabled ? 2.45 : 0.21
    },
    footprint: [[-half, north], [half, north], ...flare].map(scaled),
    abutments: abutments.map((poly) => poly.map(scaled)),
    flare: flare.map(scaled),
    stairs: flights.map((f) => ({
      ...f,
      x: f.x * sx,
      z: f.z * sz,
      width: f.width * sx,
      run: f.run * sz,
      landing: 1.35 * sz,
      steps: Math.round((f.drop + WALK) / 0.168),
    })),
    obstacles: obstacles.map(({ x, z, r }) => ({ x: x * sx, z: z * sz, r: r * Math.max(sx, sz) })),
    sidewalkY: WALK,
    sidewalkWidth: SIDEWALK * sx,
  }
  return group
}
