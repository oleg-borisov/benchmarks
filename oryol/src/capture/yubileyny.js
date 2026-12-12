// Юбилейный мост. Direct UV sampling of two dated views, not a city scan.
// Dimensions, fitted observations and gaps: docs/yubileyny-capture.md.
import * as T from 'three'
import { JUBILEE as bridge, clamp, mix } from '../land.js'

const commons = (file, author, license, role) => ({
  url: 'https://commons.wikimedia.org/wiki/File:' + file,
  author,
  license,
  role,
})
const zh = 'Vadim Zhivotovsky'
const dd = 'Достовалова Дарья'
const sa = 'CC BY-SA 4.0'
const ends = [-1, 1]
const H = bridge.length / 2
const landing = bridge.y + 0.04
const rail = 1.6
const span = 40
const center = 1.05
const towerH = 7
const hand = (1.12 * towerH) / 6.52
const towers = ends.map(s => center + (s * span) / 2)

export const yubileynyCoverage = {
  id: 'w33918330',
  name: 'Юбилейный мост через Орлик · до ремонта',
  sources: [
    ...[33918330, 1133543599, 36907044].map(id => ({
      url: 'https://www.openstreetmap.org/way/' + id,
      author: 'OpenStreetMap contributors',
      license: 'ODbL 1.0',
      role: 'geometry',
    })),
    commons('Пешеходный_мост,_16.04.2012_-_panoramio.jpg', zh, 'CC BY 3.0', 'geometry'),
    commons('Церковь_Богоявления,храм.jpg', dd, sa, 'texture'),
    commons('Мусор,_16.04.2012_-_panoramio.jpg', zh, 'CC BY 3.0', 'texture'),
    commons('Церковь_Богоявления,храмы.jpg', dd, sa, 'validation'),
    commons(
      'Орёл._Река_Орлик._Вид_с_Александровского_моста_на_Богоявленский_собор.jpg',
      'Minikhan Safin',
      sa,
      'validation',
    ),
    {
      url: 'https://polyhaven.com/a/asphalt_02',
      author: 'Rob Tuytel / Poly Haven',
      license: 'CC0 1.0',
      role: 'texture',
    },
  ],
  observed: [
    'Ось и контур по карте. Боковой вид 2012 года: портал, девять точек подвеса, пролёт, уклон плит к воде.',
    'Вид с настила 2023 года: 17 прутьев, стык круглого поручня, прядёный трос, красная скоба.',
    'Фотографии использованы на металле, опорах и бетонных откосах. В промежутках видна сама река.',
  ],
  inferred: [
    'Пролёт 40 м и высота портала 7 м подобраны по перспективе. Это не обмеры.',
    'Шаг прутьев вне кадра, профиль тросов, обратные стороны, щиты и освещение приближённые. Асфальт типовой.',
  ],
  missing: [
    'Нет сплошной съёмки, проектных обмеров, читаемых плакатов и модели состояния после ремонта.',
    'Со стороны Детского парка восстановлен только подход. Для павильонов нет сопоставимых современных ракурсов.',
  ],
}

// Distance along a photographed run, in ordinary picket pitches. The two
// short gaps beside the welded joint are visible in the September 2023 frame.
const run = i => i - (i >= 4 ? 0.128997296 : 0) - (i >= 5 ? 0.184999722 : 0)
export function picketProjection(i) {
  const t = run(i)
  return (56.7183256 + 101.388689 * t) / (1 + 0.0470395033 * t)
}

// Reprojection of the April 2012 oblique camera for checks in image pixels.
// Local X across the deck, Y up, Z from the park towards the church.
export function spanProjection(x, y, z) {
  const { cos, sin } = Math
  const yaw = -0.510736435,
    pitch = -0.16137882,
    roll = 0.00779111033
  const a = x + 35.1234542,
    b = y - 1.26084215,
    c = z - 19.2467453
  const along = a * cos(yaw) + c * sin(yaw),
    depth = along * cos(pitch) + b * sin(pitch)
  const X = (c * cos(yaw) - a * sin(yaw)) / depth
  const Y = (b * cos(pitch) - along * sin(pitch)) / depth
  const f = 755.750636 * (1 + 0.001632154 * (X * X + Y * Y))
  return [480 + f * (X * cos(roll) + Y * sin(roll)), 320 + f * (X * sin(roll) - Y * cos(roll))]
}

const iron = (x, y) => [x / 960, 1 - y / 1706]
const stone = (x, y) => [x / 960, 1 - y / 640]
const rect = (image, x, y, w, h) => (u, v) => image(x + w * u, y + h * (1 - v))
const strap = rect(iron, 409, 1435, 14, 183)
const metal = rect(iron, 573, 1387, 20, 10)
const ceramic = rect(iron, 466, 1418, 10, 9)
const plinth = rect(stone, 917, 246, 38, 46)
const ochre = rect(stone, 921, 563, 32, 31)
// One neutral texel, tinted below for each visible face of the
// display. Low resolution does not justify inventing a sign or lettering.
const plaque = () => stone(323.5, 570.5)
const slabs = (u, v) => stone(mix(211 + 21 * v, 538 - 48 * v, u), 634 - 52 * v)
const shade = rect(stone, 682, 109, 121, 38)
const plaster = rect(stone, 292, 586, 62, 37)
const TAU = 2 * Math.PI
// The same sun used in lens.js, rotated into the local bridge frame.
const lx = -68 * bridge.c - 124 * bridge.s,
  lz = -68 * bridge.s + 124 * bridge.c
const sx = -lx / 113,
  sz = -lz / 113
const unit = 1 / Math.hypot(lx, 113, lz)
function lit(x, y, z) {
  return 0.49 + 0.11 * y + 0.52 * Math.max(0, (x * lx + y * 113 + z * lz) * unit)
}

// One indexed mesh per source. UVs stay on the observed surfaces instead
// of projecting the sky, people, water, or the skyline onto solid quads.
class Batch {
  p = []
  uv = []
  color = []
  index = []
  grid(cols, rows, sample) {
    const start = this.p.length / 3
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const [x, y, z, uv, k = 1] = sample(i / cols, j / rows, i, j)
        this.p.push(x, y, z)
        this.uv.push(...uv)
        this.color.push(k, k, k)
        if (!i || !j) continue
        const d = start + j * (cols + 1) + i,
          b = d - cols - 1
        this.index.push(b - 1, b, d, b - 1, d, d - 1)
      }
  }
  box(x, y, z, w, h, d, tex, tint = 1) {
    for (const sign of ends) {
      this.grid(1, 1, (u, v) => [
        x + (sign * w) / 2,
        y + (v - 0.5) * h,
        z + (u - 0.5) * d,
        tex(u, v),
        lit(sign, 0, 0) * tint,
      ])
      this.grid(1, 1, (u, v) => [
        x + (u - 0.5) * w,
        y + (sign * h) / 2,
        z + (v - 0.5) * d,
        tex(u, v),
        lit(0, sign, 0) * tint,
      ])
      this.grid(1, 1, (u, v) => [
        x + (u - 0.5) * w,
        y + (v - 0.5) * h,
        z + (sign * d) / 2,
        tex(u, v),
        lit(0, 0, sign) * tint,
      ])
    }
  }
  // Tubular section in a vertical plane running along the river crossing.
  rod(x, y0, z0, y1, z1, r, sides, tex, tint = 1) {
    const len = Math.hypot(y1 - y0, z1 - z0),
      cy = (z1 - z0) / len,
      cz = (y0 - y1) / len
    this.grid(1, sides, (t, a) => {
      const nx = Math.cos(TAU * a),
        ny = Math.sin(TAU * a)
      return [
        x + r * nx,
        mix(y0, y1, t) + r * cy * ny,
        mix(z0, z1, t) + r * cz * ny,
        tex(t, 0.5 + 0.48 * ny),
        tint * lit(nx, cy * ny, cz * ny),
      ]
    })
  }
  finish() {
    const g = new T.BufferGeometry()
    for (const [name, data, size] of [
      ['position', this.p, 3],
      ['uv', this.uv, 2],
      ['color', this.color, 3],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(data, size))
    g.setIndex(this.index)
    g.computeBoundingSphere()
    return g
  }
}

// Repeat the two shorter spacings once per panel. Place a physical
// butt joint between the two staves seen beside the cable fastening.
const stations = [-H, ...Array.from({ length: 11 }, (_, i) => center + (i - 5) * 4), H]
function panels() {
  const result = []
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1],
      b = stations[i]
    const count = Math.round((b - a) / 0.145)
    const gap = (b - a) / run(count)
    const pickets = Array.from({ length: count }, (_, j) => a + gap * (run(j) + 0.5))
    result.push({ a, b, pickets, joint: (pickets[4] + pickets[5]) / 2 })
  }
  return result
}
const runs = panels()
const enamel = [
  [46, 1164],
  [120, 1151],
  [280, 1125],
  [380, 1109],
  [510, 1090],
  [640, 1075],
  [760, 1059],
  [890, 1042],
  [943, 1034],
]
function red(x, v) {
  const i = Math.max(
    1,
    enamel.findIndex(([u]) => u >= x),
  )
  const [a, y] = enamel[i - 1],
    [b, q] = enamel[i]
  return iron(x, mix(y, q, (x - a) / (b - a)) + (1 - v) * (48 - 0.022 * x))
}
function balustrade(sheet, s, detail) {
  const x = rail * s
  // Paired samples at the top and bottom account for perspective and lens
  // curvature. Use the centre of each streak, away from water behind it.
  const samples = [
    [56, 54.5, 1255, 1693, 6],
    [151.5, 151.5, 1244, 1690, 5.8],
    [238.5, 238, 1221, 1690, 4.7],
    [316.5, 319, 1212, 1662, 4.5],
    [378, 383, 1200, 1646, 4],
    [501, 502, 1183, 1600, 3.8],
  ]
  for (const { a, b, pickets, joint } of runs) {
    for (const [from, to, start, stop] of [
      [a, joint, 50, 454],
      [joint, b, 462, 922],
    ]) {
      const n = detail === 2 ? Math.ceil((to - from) * 2.5) : 1
      const m = [4, 6, 12][detail]
      sheet.grid(n, m, (u, v) => {
        const nx = Math.cos(v * TAU),
          ny = Math.sin(v * TAU)
        return [
          x + 0.037 * nx,
          hand - 0.037 + ny * 0.037,
          mix(from, to, u),
          red(mix(start, stop, u), 0.54 + 0.33 * ny),
          lit(nx, ny, 0) * 1.13,
        ]
      })
      // Rectangular rail below the grip; red foot strip at the deck.
      const band = (u, v) => {
        const px = mix(start, stop, u),
          [_, t] = red(px, 0)
        return iron(px, (1 - t) * 1706 + 2 + (1 - v) * (26 - 0.011 * px))
      }
      sheet.box(x, hand - 0.094, (from + to) / 2, 0.046, 0.054, to - from, band, 0.93)
      sheet.box(x, 0.031, (from + to) / 2, 0.076, 0.065, to - from, band, 0.8)
    }
    if (detail === 2) {
      sheet.rod(x, hand - 0.037, joint - 0.009, hand - 0.037, joint + 0.009, 0.039, 12, strap, 0.67)
      sheet.box(x, hand - 0.095, joint, 0.049, 0.059, 0.009, strap, 0.63)
    }
    for (let i = 0; i < pickets.length; i++) {
      if (!detail && i % 4) continue
      const [top, bottom, y0, y1, half] = samples[i % samples.length]
      const z = pickets[i],
        radius = !detail ? 0.024 : 0.0125
      const tex = (u, v) => iron(mix(bottom, top, v) + (u - 0.5) * 2 * half, mix(y1, y0, v))
      if (detail === 2) {
        for (const sign of ends) {
          sheet.grid(1, 1, (u, v) => [
            x + radius * sign,
            mix(0.059, hand - 0.116, v),
            z + radius * (2 * u - 1),
            tex(u, v),
            lit(sign, 0, 0),
          ])
          sheet.grid(1, 1, (u, v) => [
            x + radius * (2 * u - 1),
            mix(0.059, hand - 0.116, v),
            z + radius * sign,
            tex(u, v),
            lit(0, 0, sign),
          ])
        }
      } else {
        sheet.rod(x, 0.059, z, hand - 0.116, z, radius * 1.25, 3, (v, u) => tex(u, v))
      }
    }
  }
}

// The low central section exposes the twisted strands behind the railing.
// The other sections use the sampled rope on a plain round section.
function cable(sheet, x, y0, z0, y1, z1, detail) {
  const len = Math.hypot(y1 - y0, z1 - z0),
    cy = (z1 - z0) / len,
    cz = (y0 - y1) / len
  const close = detail === 2 && Math.min(y0, y1) < 1.19
  const steps = close ? Math.ceil(len / 0.044) : 1
  const n = close ? 12 : detail ? 7 : 4
  sheet.grid(steps, n, (t, a, i, j) => {
    const twist = close ? TAU * (a - (len * t) / 0.46) : TAU * a
    const nx = Math.cos(twist),
      ny = Math.sin(twist)
    const groove = close && j % 3 === 0
    const radius = groove ? 0.037 : 0.042
    return [
      x + radius * nx,
      mix(y0, y1, t) + radius * cy * ny,
      mix(z0, z1, t) + radius * cz * ny,
      metal((i % 2) * 0.71 + 0.12, 0.5 + 0.39 * ny),
      lit(nx, cy * ny, cz * ny) * (groove ? 0.59 : 0.88),
    ]
  })
}
function suspension(sheet, s, detail) {
  const x = s * 1.96
  balustrade(sheet, s, detail)
  let last
  for (let k = -5; k <= 5; k++) {
    const z = center + (k * span) / 10
    const y = 0.57 + (towerH - 0.57) * (k / 5) ** 2
    if (last) cable(sheet, x, ...last, y, z, detail)
    last = [y, z]
    if (Math.abs(k) === 5) {
      sheet.rod(x, y, z, 0.04, H * Math.sign(k), 0.042, detail ? 7 : 4, metal)
      continue
    }
    sheet.box(s * 1.879, -0.181, z, 0.65, 0.25, 0.19, metal, 0.62)
    sheet.box(x, -0.034, z, 0.25, 0.059, 0.25, strap, 0.79)
    if (detail) {
      // Straps wrap around the main cable and continue as two legs.
      for (const q of ends) {
        sheet.box(x + q * 0.055, (y - 0.021) / 2, z, 0.022, y + 0.032, 0.086, strap, 0.85)
        if (detail === 2) {
          sheet.box(x + q * 0.062, 0.16, z, 0.035, 0.23, 0.106, strap, 0.85)
          sheet.box(x + q * 0.085, 0.196, z, 0.016, 0.034, 0.034, metal, 0.75)
          sheet.box(x + q * 0.077, y - 0.101, z, 0.031, 0.029, 0.03, metal, 0.58)
        }
      }
      sheet.grid(detail === 2 ? 10 : 4, 1, (u, v) => {
        const a = u * Math.PI
        return [
          x + 0.066 * Math.cos(a),
          y + 0.066 * Math.sin(a),
          z + 0.086 * (v - 0.5),
          strap(v, u),
          lit(Math.cos(a), Math.sin(a), 0),
        ]
      })
      sheet.rod(x, y, z - 0.076, y, z + 0.076, 0.05, 7, metal, 1.08)
      sheet.box(x, y - 0.07, z, 0.13, 0.084, 0.013, strap, 0.62)
    } else sheet.rod(x, 0, z, y, z, 0.031, 3, strap)
  }
  // Two sagged lighting strings. No per-bulb point lights or alpha quads.
  if (!detail) return
  const path = t => [6.8 - 1.42 * (1 - t * t), center + (t * span) / 2]
  for (let i = 0; i < 24; i++)
    sheet.rod(x, ...path(i / 12 - 1), ...path((i + 1) / 12 - 1), 0.009, 3, metal, 0.45)
  for (let i = 0; i < 72; i++) {
    const [y, z] = path((i + 0.5) / 36 - 1)
    sheet.rod(x, y - 0.077, z, y, z, 0.013, 3, metal, 0.42)
    sheet.rod(x, y - 0.12, z, y - 0.064, z, 0.024, 4, ceramic, 0.95)
  }
}

function pier(sheet, x, z, detail) {
  // Retaining block and cap below the deck, then a chamfered concrete shaft.
  sheet.box(x * 0.61, -1.815, z, 2.38, 3.21, 1.42, plinth, 0.88)
  sheet.box(x * 0.61, -0.3, z, 2.43, 0.23, 1.55, plinth, 0.79)
  sheet.box(x, 0.123, z, 0.54, 0.27, 0.68, plinth, 0.8)
  const w = 0.207,
    d = 0.28,
    b = 0.019
  const corners = [
    [-w, -d + b],
    [-w + b, -d],
    [w - b, -d],
    [w, -d + b],
    [w, d - b],
    [w - b, d],
    [-w + b, d],
    [-w, d - b],
  ]
  const ys = detail
    ? [0.233, 0.33, 0.79, 1.43, 2.1, 2.76, 3.48, 4.13, 4.86, 5.51, 6.12, 6.47, 6.76, 6.845]
    : [0.233, 6.845]
  for (let i = 0; i < 8; i++) {
    const [u, v] = corners[i],
      [a, t] = corners[(i + 1) % 8]
    const len = Math.hypot(a - u, t - v)
    const light = lit((t - v) / len, 0, (u - a) / len)
    sheet.grid(detail ? 3 : 1, ys.length - 1, (p, b, k, j) => {
      const y = ys[j]
      const ao = 1 - 0.31 * Math.exp(-4 * (y - 0.23)) - 0.24 * Math.exp(-14 * (6.85 - y))
      const uv = ochre(
        0.5 + (p - 0.5) * (0.87 + 0.08 * Math.sin(7 * j)),
        j % 2 ? 0.84 + 0.14 * Math.sin(4 * j) : 0.15 + 0.11 * Math.cos(2 * j),
      )
      return [x + mix(u, a, p), y, z + mix(v, t, p), uv, light * ao * (0.98 + 0.03 * Math.cos(k * 11 + j * 5))]
    })
  }
  sheet.box(x, 6.898, z, 0.5, 0.122, 0.638, plinth, 0.88)
  sheet.box(x, 6.99, z, 0.47, 0.091, 0.578, shade, 2.4)
  if (detail) {
    for (const y of [0.404, 0.718]) {
      sheet.box(x, y, z, 0.458, 0.046, 0.592, ochre, 0.67)
      for (const q of ends) {
        sheet.box(x, y - 0.05, z + 0.303 * q, 0.39, 0.098, 0.018, plinth, 0.81)
        for (const a of ends) sheet.box(x + 0.162 * a, y - 0.05, z + 0.32 * q, 0.037, 0.036, 0.027, shade, 2)
      }
    }
    sheet.box(x, 7.079, z, 0.27, 0.124, 0.23, shade, 1.95)
    sheet.box(x, 7.132, z, 0.308, 0.112, 0.166, shade, 2.2)
    for (const q of ends) sheet.box(x, 7.144, z + 0.084 * q, 0.226, 0.069, 0.009, plaster, 1.3)
  }
}
function portal(sheet, z, detail) {
  for (const s of ends) pier(sheet, s * 1.95, z, detail)
  sheet.box(0, 6.442, z, 3.62, 0.297, 0.309, ochre)
  // The 2023 walk from the cathedral shows the +Z side of BOTH
  // panels (02:04 and 03:56). Only the blue field and its falloff
  // are distinguishable. Keep the 2012 neutral estimate on the back.
  const first = sheet.color.length
  sheet.box(0, 4.889, z, 2.95, 1.91, 0.068, plaque, 1.64)
  for (let i = first; i < sheet.color.length; i += 3) {
    if (sheet.p[i + 2] > z) {
      const t = (sheet.p[i + 1] - 3.934) / 1.91
      sheet.color[i] *= mix(0.255, 0.034, t)
      sheet.color[i + 1] *= mix(0.839, 0.34, t)
      sheet.color[i + 2] *= mix(1.122, 0.875, t)
    } else {
      sheet.color[i] *= 0.94
      sheet.color[i + 2] *= 1.28
    }
  }
  for (const q of ends) {
    sheet.box(0, 4.889 + q * 0.96, z, 3.02, 0.054, 0.096, shade, 2.12)
    sheet.box(q * 1.49, 4.889, z, 0.05, 1.92, 0.096, shade, 2.12)
    sheet.box(q * 0.981, 6.102, z, 0.036, 0.563, 0.043, shade, 2.12)
    sheet.box(q * 1.61, 4.875, z, 0.322, 0.036, 0.043, shade, 2.12)
    if (detail) {
      sheet.box(q * 0.824, 6.626, z, 0.148, 0.156, 0.223, shade, 1.79)
      sheet.box(q * 0.824, 6.747, z, 0.345, 0.141, 0.231, shade, 1.81)
      sheet.box(q * 0.824, 6.625, z + 0.197 * q, 0.245, 0.086, 0.084, plaster, 1.28)
    }
  }
}

function edge(u, points) {
  const idx = points.findIndex(p => p[0] >= u)
  const [a, y] = points[idx - 1],
    [b, w] = points[idx]
  return mix(y, w, (u - a) / (b - a))
}
// A rotated slab crosses both grid lines and the SW-NE diagonal of the
// walking surface. Clip at those edges before sampling: interpolating only
// the four slab corners lets triangles of grass pierce the middle on low.
function drape(sheet, patch, height) {
  function cut(poly, axis, at) {
    const d = poly.map(p => axis(p) - at)
    if (Math.max(...d) < 1e-6 || Math.min(...d) > -1e-6) return [poly]
    return ends.map(sign => {
      const side = []
      poly.forEach((point, i) => {
        const j = (i + 1) % poly.length
        if (sign * d[i] >= -1e-6) side.push(point)
        if ((d[i] > 1e-6 && d[j] < -1e-6) || (d[i] < -1e-6 && d[j] > 1e-6)) {
          const t = d[i] / (d[i] - d[j])
          side.push(point.map((a, k) => mix(a, poly[j][k], t)))
        }
      })
      return side
    })
  }
  let pieces = [patch]
  for (const axis of [
    p => bridge.x + bridge.c * p[0] + bridge.s * p[1],
    p => bridge.z - bridge.s * p[0] + bridge.c * p[1],
    p => bridge.x + bridge.z + (bridge.c - bridge.s) * p[0] + (bridge.s + bridge.c) * p[1],
  ]) {
    const coords = patch.map(axis)
    for (let edge = 4 * Math.ceil(Math.min(...coords) / 4); edge < Math.max(...coords); edge += 4)
      pieces = pieces.flatMap(piece => cut(piece, axis, edge))
  }
  for (const piece of pieces) {
    const start = sheet.p.length / 3
    for (const [x, z, u, v, light] of piece) {
      sheet.p.push(x, height(x, z), z)
      sheet.uv.push(u, v)
      sheet.color.push(light, light, light)
    }
    for (let i = 2; i < piece.length; i++) sheet.index.push(start, start + i - 1, start + i)
  }
}
function banks(sheet, ground, detail) {
  // Short subset of the local OSM shoreline, transformed with bridge.to().
  const shores = [
    [
      [-26.67, -15.12],
      [4.56, -12.9],
      [22.36, -14.78],
    ],
    [
      [-35.22, 9.45],
      [-15.6, 15.02],
      [4.24, 15.71],
      [7.79, 15.47],
      [14.53, 15.15],
      [24.66, 12.5],
    ],
  ]
  for (const [k, s] of ends.entries()) {
    const line = shores[k]
    const height = (x, z) => Math.min(-0.025 + Math.max(0, Math.abs(x) - 1.8) * 0.16, ground(x, z) + 0.065)
    const lip = x => edge(x, line) - s * 0.075
    const dx = 1.77
    const rows = detail ? 8 : 4
    for (let i = -7; i < 7; i++) {
      const col = i * dx
      for (let j = 0; j < rows; j++) {
        const sample = (u, t) => {
          const v = (j + t) / rows,
            x = col + dx * u,
            z = lip(x) + s * v * 7.42
          const joint = 1 - 0.21 * (1 - v)
          const ao = mix(0.63, 1, clamp((Math.abs(x) - 1.4) / 2))
          const uv = slabs(i % 2 ? 1 - u : u, j % 2 ? 1 - t : t)
          return [x, z, ...uv, joint * ao * 0.97]
        }
        drape(sheet, [sample(0, 0), sample(1, 0), sample(1, 1), sample(0, 1)], height)
      }
      // Vertical toe and butt joints, so the stone meets the water even
      // between the 4 m terrain samples. Bury top ends in the bank.
      sheet.grid(1, 1, (u, v) => {
        const x = col + dx * u,
          z = lip(x)
        return [x, height(x, z) - 2 * (1 - v), z, shade(u, v), mix(0.58, 2.25, v)]
      })
      sheet.grid(1, 1, (u, v) => {
        const x = col + dx * u,
          z = lip(x) + s * 7.42
        return [x, height(x, z) - 0.48 * (1 - v), z, plaster(u, v), 0.52]
      })
    }
    for (const dir of ends)
      sheet.grid(1, rows, (u, v) => {
        const x = dir * dx * Math.round(12 / dx),
          z = lip(x) + s * v * 7.42
        return [x, height(x, z) - 0.48 * (1 - u), z, plaster(u, v), 0.52]
      })
    // Meet the existing navigation height precisely at the ends. Return to
    // the local terrain without adding a square kerb across the walking lane.
    sheet.grid(8, 3, (u, v) => {
      const x = (u - 0.5) * (3.22 + v * 0.63),
        z = s * (H + v * 1.7)
      return [x, mix(0, ground(x, z) + 0.036, v), z, slabs(u, v), 0.78]
    })
  }
}

function structure(ground, detail) {
  const steel = new Batch(),
    concrete = new Batch()
  concrete.box(0, -0.196, 0, 3.43, 0.35, 2 * H, plaster, 0.6)
  for (const z of towers) portal(concrete, z, detail)
  for (const s of ends) {
    suspension(steel, s, detail)
    for (const { a, b } of runs) {
      concrete.box(s * 1.716, -0.18, (a + b) / 2, 0.106, 0.363, b - a, ochre, 0.8)
      if (detail) {
        steel.box(s * 1.772, -0.348, (a + b) / 2, 0.052, 0.04, b - a, metal, 0.65)
        steel.box(s * 1.742, -0.026, (a + b) / 2, 0.063, 0.071, b - a, rect(iron, 47, 1191, 17, 8), 0.63)
      }
    }
    for (const a of ends) {
      concrete.box(s * 1.905, -0.351, a * (H - 0.31), 0.597, 1.42, 0.624, plinth, 0.91)
      // Solid red cheek above the anchor, not a low exposed metal pad.
      // Keep the 3.1 m clear passage; carry the round rail over the cap.
      const cheek = (u, v) => red(90 + 273 * u, 0.25 + 0.35 * v)
      steel.box(s * 1.833, 0.536, a * (H - 0.635), 0.558, 1.069, 1.266, cheek, 0.98)
    }
  }
  if (ground) banks(concrete, ground, detail)
  return [steel.finish(), concrete.finish()]
}

const deckWidth = 3.456
function paving() {
  const out = new Batch()
  const secondary = []
  out.grid(8, 60, (a, b) => {
    const x = (a - 0.5) * deckWidth,
      z = (b - 0.5) * 2 * H
    secondary.push(a, b)
    const light = 1 - 0.12 * Math.abs(2 * a - 1) ** 5 + 0.034 * Math.cos(0.41 * z + 2.35 * x)
    return [x, 0, z, [(x + 0.19 * z) / 3.78, (z - 0.19 * x) / 3.78], light]
  })
  const g = out.finish()
  g.setAttribute('uv1', new T.Float32BufferAttribute(secondary, 2))
  return g
}

// Static visibility from the sun, in deck metres. The orientation of the
// non-tiling map is independent of the rotated asphalt UVs. No alpha layers.
function visibility(low) {
  const w = low ? 96 : 192,
    h = low ? 2048 : 4096
  const data = new Uint8Array(w * h)
  const posts = runs.flatMap(panel => panel.pickets)
  const clampShadows = stations.slice(2, -2)
  const penumbra = low ? 0.024 : 0.012
  for (let i = 0; i < w; i++) {
    const x = deckWidth * ((i + 0.5) / w - 0.5)
    const height = (x + rail) / sx
    const trim = Math.min(Math.abs(x - rail), Math.abs(x + rail))
    const contact = 1 - 0.44 * clamp(1 - trim / 0.16) ** 2
    const edge = height > 0.035 && height < hand - 0.092
    const grip = clamp(1 - (Math.abs(height - hand + 0.069) - 0.064) / 0.036)
    const main = contact * (1 - 0.39 * grip)
    let index = 0,
      tie = 0
    for (let j = 0; j < h; j++) {
      const z = 2 * H * ((j + 0.5) / h - 0.5)
      const foot = z - height * sz
      while (index + 1 < posts.length && posts[index + 1] + posts[index] < 2 * foot) index++
      const offset = foot - ((1.96 - rail) * sz) / sx
      while (tie + 1 < clampShadows.length && clampShadows[tie + 1] + clampShadows[tie] < 2 * offset) tie++
      let light = main
      if (edge) light *= 1 - 0.39 * clamp(0.5 + (0.0125 - Math.abs(foot - posts[index])) / penumbra)
      const tower = Math.min(Math.abs(offset - towers[0]), Math.abs(offset - towers[1]))
      if (tower < 0.36) light *= 1 - 0.56 * clamp((0.36 - tower) / 0.09)
      const y = 0.57 + (towerH - 0.57) * ((clampShadows[tie] - center) / (span / 2)) ** 2
      if (x + 1.96 < y * sx && Math.abs(offset - clampShadows[tie]) < 0.055)
        light *= 1 - 0.32 * clamp((0.055 - Math.abs(offset - clampShadows[tie])) / 0.023)
      const rope = 0.57 + (towerH - 0.57) * ((offset - center) / (span / 2)) ** 2
      light *= 1 - 0.26 * clamp((0.092 - Math.abs(x + 1.96 - rope * sx)) / 0.053)
      data[i + j * w] = Math.round(255 * light)
    }
  }
  const ao = new T.DataTexture(data, w, h, T.RedFormat)
  ao.channel = 1
  ao.magFilter = T.LinearFilter
  ao.minFilter = T.LinearMipmapLinearFilter
  ao.generateMipmaps = true
  ao.needsUpdate = true
  return ao
}

async function photo(url, repeat = false) {
  const texture = typeof document === 'undefined' ? new T.Texture() : await new T.TextureLoader().loadAsync(url)
  texture.name = url
  texture.colorSpace = T.SRGBColorSpace
  if (repeat) {
    texture.wrapS = texture.wrapT = T.RepeatWrapping
    texture.anisotropy = 4
  } else {
    // Mips of the entire source would blend water/sky into a 9 px picket.
    texture.minFilter = T.LinearFilter
    texture.generateMipmaps = false
  }
  return texture
}

async function bridgeModel({ land, baseURL = './yubileyny-capture/', quality = 'balanced' } = {}) {
  const [steel, concrete, asphalt] = await Promise.all([
    photo(baseURL + 'iron-2023.jpg'),
    photo(baseURL + 'abutment-2012.jpg'),
    photo(baseURL + '../m/asphalt_02.webp', true),
  ])
  const ground = land?.ground && ((x, z) => land.ground(...bridge.from(x, z)) - landing)
  const levels = new Map()
  function geometry(id) {
    if (!levels.has(id)) levels.set(id, structure(ground, id))
    return levels.get(id)
  }
  const group = new T.Group()
  group.name = 'Юбилейный мост · w33918330'
  group.position.set(bridge.x, landing, bridge.z)
  group.rotation.y = bridge.angle
  function mesh(name, geometry, map, aoMap = null) {
    const m = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({
        map,
        vertexColors: true,
        side: T.DoubleSide,
        toneMapped: false,
        aoMap,
      }),
    )
    m.name = name
    group.add(m)
    return m
  }
  let level = quality === 'low' ? 1 : 2
  // Warm smaller buffers once. Ordinary camera movement must not compile
  // a fresh set of beams on crossing the first LOD boundary.
  geometry(0)
  geometry(1)
  const [a, b] = geometry(level)
  const railing = mesh('Перила и тросы · 2023', a, steel)
  const stonework = mesh('Порталы и берега · 2012', b, concrete)
  const path = mesh('Настил', paving(), asphalt, visibility(quality === 'low'))
  let evening = false
  group.userData.update = (position, q = quality, moving = false, dusk = false) => {
    const [u, v] = bridge.to(position.x, position.z)
    const dist = Math.hypot(u, Math.max(0, Math.abs(v) - H)) + (moving ? 1 : 0)
    // Hysteresis around the footprint, not its centre: keep both entrances.
    const horizon = q === 'low' && moving ? 46 : 63
    const next = dist > horizon + (level === 0 ? -6 : 6) ? 0 : q === 'low' || dist > (level === 2 ? 26 : 19) ? 1 : 2
    if (next !== level) {
      const [a, b] = geometry(next)
      railing.geometry = a
      stonework.geometry = b
      level = next
    }
    if (evening !== !!dusk) {
      evening = !!dusk
      for (const m of group.children) m.material.color.setRGB(...(evening ? [0.71, 0.59, 0.56] : [1, 1, 1]))
      path.material.aoMapIntensity = evening ? 0.47 : 1
    }
  }
  group.userData.dispose = () => {
    for (const pair of levels.values()) for (const g of pair) g.dispose()
    path.geometry.dispose()
    path.material.aoMap.dispose()
    for (const mesh of group.children) {
      mesh.material.map.dispose()
      mesh.material.dispose()
    }
    levels.clear()
  }
  return { group, coverage: [yubileynyCoverage], replaces: ['w33918330'] }
}

// The other landmark in this pack is a separate, independently culled node.
// The fitting targets are the actual columns of the magistrate, NOT the
// footprint of the adjoining banking complex. Source positions are in metres.
const theatreSurvey = {
  id: 'r1454632',
  name: 'Городской магистрат · театр «Свободное пространство»',
  sources: [
    {
      url: 'https://www.openstreetmap.org/relation/1454632',
      author: 'OpenStreetMap contributors',
      license: 'ODbL 1.0',
      role: 'geometry',
    },
    commons('Здание_Городской_думы_(магистрата)_Орел.jpg', 'Sergey Sebelev', sa, 'texture'),
    commons('Орёл,_площадь_К._Маркса,_2_(3).jpg', 'Sviraman', sa, 'texture'),
    commons('Орёл,_площадь_К._Маркса,_2_(2).jpg', 'Sviraman', sa, 'geometry'),
    commons('Орёл,_площадь_К._Маркса,_2_(1).jpg', 'Sviraman', sa, 'validation'),
  ],
  observed: [
    'Площадь Карла Маркса, 2. Три ракурса 2021 и 2023 годов: восемь колонн, фриз, барабан с окнами, шпиль, входы и примыкание двух крыльев.',
    'Внешний контур и внутренний двор по карте. Наиболее подробно восстановлен вид с площади.',
  ],
  inferred: [
    'Оси колонн и высоты оценены общей подгонкой трёх камер. Окна на крыльях, фрагменты украшений и обратные стороны колонн повторены по видимым образцам.',
    'Башня сцены и кровля за ротондой приближены по силуэту, без чертежей.',
  ],
  missing: ['Нет полной съёмки боковых улиц, двора, тыльного фасада, кровли и интерьеров.'],
}
const cameras = [
  [-6.70304, 1.53403, 48.08674, -0.15591661, 0.22116073, -0.00385317, 745.45213],
  [-29.41593, 1.72394, 72.13553, -0.28602398, 0.15641905, -0.00323499, 1557.0444],
  [12.08973, 1.77333, 50.04075, 0.16130967, 0.26085819, -0.001041295, 970.49011],
  // Fourth view: fixed model, camera fitted only on door, corners and spire.
  [-9.004012, 1.656505, 102.458789, -0.094913456, 0.113611039, -0.002658208, 1645.50468],
]
const rotX = 0.5665,
  rotZ = 0.06856
const localCentre = [-232.1793054, 319.46888315]
const orientation = 2.638162338
const { cos, sin, PI } = Math
const porticoFace = 6.36

export function theatreView(i, x, y, z) {
  const [a, b, c, yaw, pitch, roll, f] = cameras[i]
  const u = cos(yaw) * (x - a) - sin(yaw) * (z - c)
  const w = -sin(yaw) * (x - a) - cos(yaw) * (z - c)
  const v = sin(pitch) * w - cos(pitch) * (y - b)
  const k = f / (cos(pitch) * w + sin(pitch) * (y - b))
  return [
    480 + k * (cos(roll) * u - sin(roll) * v),
    [270, 360, 360, 304][i] + k * (sin(roll) * u + cos(roll) * v),
  ]
}
export function theatreColumn(i) {
  const theta = (i < 4 ? -1 : 1) * (0.22177424 + 0.3764059 * Math.floor(Math.abs(3.5 - i)))
  return [rotX + 7.805506 * sin(theta), rotZ + 7.805506 * cos(theta)]
}

const front = (x, y) => [x / 960, 1 - y / 540]
const wing = (x, y) => [x / 960, 1 - y / 720]
const cream = rect(front, 475, 341, 32, 12)
const ivory = rect(front, 459.5, 334, 11, 65)
const brick = rect(front, 458, 446, 13, 5)
const zinc = rect(front, 463, 131, 19, 17)
const blade = rect(front, 470, 91, 5, 21)
const pin = rect(front, 470, 58, 4, 8)
const riser = rect(front, 409, 456, 155, 11)

// Surfaces of revolution. Every step and horizontal moulding has a return;
// unlike camera billboards, the spaces between columns stay open from either side.
function turn(sheet, x, z, profile, tex, n = 40, arc = TAU, offset = -arc / 2) {
  sheet.grid(n, profile.length - 1, (u, v, i, j) => {
    const [r, h, k = 1] = profile[j],
      theta = offset + u * arc
    const light = 0.914 + 0.086 * cos(theta + 0.68)
    return [x + r * sin(theta), h, z + r * cos(theta), tex(u, v, theta, r, h), light * k]
  })
}
function shaft(sheet, index, detail) {
  const [x, z] = theatreColumn(index),
    n = detail ? 16 : 9
  sheet.box(x, 0.97, z, 1.48, 0.37, 1.48, brick, 1.53)
  turn(
    sheet,
    x,
    z,
    [
      [0.68, 1.14],
      [0.67, 1.21],
      [0.595, 1.26],
      [0.61, 1.35],
      [0.515, 1.398],
    ],
    brick,
    n,
  )
  turn(
    sheet,
    x,
    z,
    [
      [0.516, 1.398, 0.72],
      [0.507, 1.64, 0.94],
      [0.463, 6.51],
      [0.423, 9.33, 0.89],
      [0.454, 9.41, 0.7],
    ],
    (u, v, theta, r, h) => {
      const x = 464.7 + (1.15 - 0.033 * h) * 7.3 * sin(theta)
      const y = mix(438, 325, (h - 1.398) / 8.012)
      return front(x, y)
    },
    n,
  )
  // Visible Corinthian capital of the fourth column. The back borrows the
  // same carving; the large volutes are modelled by a folded perimeter.
  const crown = [
    [0.455, 9.4],
    [0.492, 9.51],
    [0.525, 9.72],
    [0.572, 9.97],
    [0.698, 10.22],
    [0.736, 10.43],
    [0.724, 10.52],
  ]
  const steps = detail ? 28 : 12
  sheet.grid(steps, crown.length - 1, (u, v, i, j) => {
    const [r, h] = crown[j],
      theta = TAU * u
    const rim = r * (1 + (0.022 + 0.045 * v) * cos(theta * 8))
    return [
      x + rim * sin(theta),
      h,
      z + rim * cos(theta),
      front(464.7 + r * 15.3 * sin(theta), 293 - (h - 9.4) * 20),
      0.97 + 0.1 * cos(theta),
    ]
  })
  sheet.box(x, 10.563, z, 1.42, 0.125, 1.42, ivory, 1.32)
}

// The stone wall is set back behind the shafts. Several different bays
// borrow the exposed section around the central door, never the columns.
function wallRotunda(sheet, detail) {
  const start = -1.85,
    end = 1.85
  for (let i = -4; i <= 4; i++) {
    const centre = i * 0.404
    const a = i === -4 ? start : centre - 0.202,
      b = i === 4 ? end : centre + 0.202
    const door = i % 2 === 0 && Math.abs(i) < 4
    const base = door ? [477.8, 384, 29.3, 67.1] : [435.8, 383.8, 20.7, 37.8]
    const layers = [
      [0.76, 2.1, 448, 430],
      [2.1, 4.87, 430, 382],
      [4.87, 6.03, 382, 360],
      [6.03, 6.93, 360, 340],
      [6.93, 9.81, 340, 288],
      [9.81, 10.64, 288, 278],
    ]
    for (const [bottom, top, row0, row1] of layers) {
      sheet.grid(detail ? 5 : 3, 1, (u, v) => {
        const t = mix(a, b, u),
          y = mix(bottom, top, v)
        // Continuous horizontal stucco bands, without projecting foreground
        // cables and columns onto the inside of the rotunda.
        const uv = bottom < 5 ? front(427 + 7 * u, mix(row0, row1, v)) : cream(u, v)
        return [
          rotX + porticoFace * sin(t),
          y,
          rotZ + porticoFace * cos(t),
          uv,
          (bottom > 9 ? 0.71 : 0.95) * (0.91 + 0.08 * cos(t * 3)),
        ]
      })
    }
    function inset(t0, t1, y0, y1, tex) {
      // A trolley wire crosses the upper glass. Skip its row via two UV
      // ranges; the underlying photos are not painted over.
      const segments = tex
        ? [[0, 1, tex]]
        : [
            [0, 0.586, rect(front, 479, 313, 27, 24)],
            [0.586, 1, rect(front, 479, 294, 27, 16)],
          ]
      for (const [a, b, uv] of segments)
        sheet.grid(3, 1, (u, v) => {
          const t = mix(t0, t1, u)
          return [
            rotX + (porticoFace + 0.028) * sin(t),
            mix(y0, y1, mix(a, b, v)),
            rotZ + (porticoFace + 0.028) * cos(t),
            uv(u, v),
            1.01,
          ]
        })
      for (const q of ends) {
        const t = q < 0 ? t0 : t1
        sheet.grid(2, 1, (u, v) => {
          const r = porticoFace + 0.02 + 0.083 * sin(PI * u)
          return [
            rotX + r * sin(t + (u - 0.5) * 0.021),
            mix(y0, y1, v),
            rotZ + r * cos(t + (u - 0.5) * 0.021),
            ivory(u, v),
            0.65 + 0.21 * q,
          ]
        })
      }
    }
    if (Math.abs(i) < 4) {
      const w = door ? 0.135 : 0.095
      inset(centre - w, centre + w, door ? 0.78 : 2.27, 4.37, rect(front, ...base))
      inset(centre - 0.126, centre + 0.126, 6.94, 9.62)
    }
  }
  for (const y of [5.4, 5.63, 6.95])
    turn(
      sheet,
      rotX,
      rotZ,
      [
        [6.36, y - 0.042, 0.65],
        [6.46, y - 0.012, 0.89],
        [6.46, y + 0.07],
        [6.36, y + 0.085],
      ],
      ivory,
      detail ? 42 : 21,
      3.7,
    )
}

function entablature(sheet, detail) {
  // The identification frieze and the mouldings use the iPhone camera model.
  // Limit angular projection to visible parts, fold back over the rear.
  const wrap = (u, v, t, r, y) => {
    if (y <= 10.618) return ivory(u, 0.69)
    const a = Math.asin(sin(t + 0.14) * 0.92) - 0.14
    const [px, py] = theatreView(0, rotX + r * sin(a), y, rotZ + r * cos(a))
    return front(px, py)
  }
  const n = detail ? 96 : 48
  turn(
    sheet,
    rotX,
    rotZ,
    [
      [6.2, 10.618, 0.66],
      [8.49, 10.618, 0.84],
      [8.49, 10.81],
      [8.38, 10.88],
      [8.36, 11.2],
      [8.23, 11.26],
      [8.14, 11.4],
      [8.15, 12.58],
      [8.35, 12.63],
      [8.5, 12.82],
      [8.76, 12.89],
      [8.8, 13.21],
      [9.1, 13.29],
      [9.16, 13.52],
      [9.08, 13.73],
      [8.63, 13.77],
      [8.54, 13.91],
      [6.64, 13.95],
      [6.64, 14.61],
      [6.61, 16.33],
      [6.92, 16.46],
      [6.92, 16.7],
      [6.65, 16.82],
    ],
    wrap,
    n,
  )
  // Domed roof, polygonal lantern and separate weather vane.
  turn(
    sheet,
    rotX,
    rotZ,
    [
      [6.69, 16.78, 0.74],
      [6.89, 17.1],
      [6.85, 17.26],
      [6.36, 17.51],
      [6.07, 18.05],
      [5.16, 18.98],
      [3.58, 19.78],
      [1.45, 20.44],
      [1.29, 20.53],
    ],
    (u, v, t) => zinc(0.5 + 0.47 * sin(12 * t), v),
    n,
  )
  turn(
    sheet,
    rotX,
    rotZ,
    [
      [1.31, 20.48, 0.65],
      [1.36, 20.78, 0.44],
      [1.09, 21.02, 0.74],
      [1.09, 22.58, 0.81],
      [1.25, 22.73, 0.46],
      [1.24, 22.94, 0.37],
      [0.93, 23.1, 0.42],
    ],
    zinc,
    8,
  )
  for (let k = 0; k < 8; k++) {
    sheet.box(
      rotX + 1.079 * sin((k * PI) / 4),
      21.84,
      rotZ + 1.079 * cos((k * PI) / 4),
      0.075,
      1.66,
      0.076,
      blade,
      0.71,
    )
  }
  turn(
    sheet,
    rotX,
    rotZ,
    [
      [0.98, 23],
      [0.81, 23.34],
      [0.236, 26.91],
      [0.226, 27.17],
    ],
    blade,
    12,
  )
  turn(
    sheet,
    rotX,
    rotZ,
    [
      [0.26, 27.13],
      [0.294, 27.34],
      [0.13, 27.56],
      [0.196, 27.91],
      [0.07, 28.24],
      [0.226, 28.35],
      [0.297, 28.58],
      [0.174, 28.84],
      [0.042, 28.9],
    ],
    pin,
    10,
  )
  sheet.box(rotX, 29.87, rotZ, 0.061, 2.02, 0.061, blade, 0.97)
  sheet.box(rotX, 29.97, rotZ, 1.39, 0.068, 0.058, pin, 1.21)
  if (detail) {
    // Thin open ironwork on the lower ledge.
    for (const y of [14.08, 14.58])
      turn(
        sheet,
        rotX,
        rotZ,
        [
          [8.22, y],
          [8.22, y + 0.033],
        ],
        blade,
        64,
        3.45,
      )
    for (let i = -24; i <= 24; i++) {
      const a = i * 0.071
      sheet.box(rotX + 8.21 * sin(a), 14.29, rotZ + 8.21 * cos(a), 0.037, 0.69, 0.038, blade)
    }
  }
}

function stairs(sheet, detail) {
  const n = detail ? 60 : 34
  const p = []
  for (let j = 0; j < 6; j++) {
    const r = 10.22 - j * 0.29
    p.push([r, j * 0.13 - 0.003, j === 0 ? 0.73 : 0.97], [r, (j + 1) * 0.13, 0.77])
  }
  p[0][1] = -0.91
  p.push([0.28, 0.78])
  turn(sheet, rotX, rotZ, p, (u, v, t) => front(392 + 54 * (1 + sin(7 * t)), 455.2 + v * 0.92), n, 3.53)
  sheet.box(rotX, 0.05, -0.388, 20.27, 1.45, 2.531, riser, 1.5)
}

function theatreFacade(sheet, detail) {
  for (const s of ends) {
    const left = s < 0
    const xmin = left ? -11.6 : 6.62,
      xmax = left ? -5.75 : 13.02
    // Four corners rectified separately on each side of the entrance.
    const corners = left
      ? [
          [280, 451],
          [341, 450],
          [292, 267],
          [344, 266],
        ]
      : [
          [606, 451],
          [650, 450],
          [603, 276],
          [643, 276],
        ]
    sheet.grid(5, 12, (u, v) => {
      const px = mix(mix(corners[0][0], corners[1][0], u), mix(corners[2][0], corners[3][0], u), v)
      const py = mix(mix(corners[0][1], corners[1][1], u), mix(corners[2][1], corners[3][1], u), v)
      return [mix(xmin, xmax, u), mix(0.75, 12.69, v), -1.67, front(px, py), 0.96]
    })
    sheet.box((xmin + xmax) / 2, -0.26, -1.79, xmax - xmin, 2.03, 0.22, brick, 1.55)
    const tower = (xmin + xmax) / 2
    for (const [y, height, w] of [
      [5.45, 0.19, 0.32],
      [7, 0.09, 0.22],
      [11.3, 0.16, 0.34],
      [12.68, 0.37, 0.45],
      [13.31, 0.45, 0.69],
      [13.76, 0.16, 0.93],
    ])
      sheet.box(tower, y, -1.72, xmax - xmin + 0.26, height, w, ivory, 1.43)
    sheet.box(tower, 13.25, -1.82, xmax - xmin + 0.25, 1.15, 0.42, cream, 1.36)
  }
  sheet.box(0.7, 6.3, -1.931, 24.51, 13.3, 0.28, cream, 1.4)
  stairs(sheet, detail)
  wallRotunda(sheet, detail)
  for (let i = 0; i < 8; i++) shaft(sheet, i, detail)
  entablature(sheet, detail)
  return sheet.finish()
}

// Both street wings are long; only their first bays are clear of trees.
// Relief and window spacing on the remaining run are therefore estimates.
// The roof is triangulated around the OSM courtyard, not over it.
function theatreWings(footprint, detail) {
  const local = ([x, z]) => [
    (x - localCentre[0]) * cos(orientation) - (z - localCentre[1]) * sin(orientation),
    (x - localCentre[0]) * sin(orientation) + (z - localCentre[1]) * cos(orientation),
  ]
  const ring = footprint.p.map(local)
  const polygon = [...ring.slice(0, 3), ...ring.slice(12)]
  const court = footprint.holes.map(h => h.map(local))
  const s = new Batch()
  const finish = rect(wing, 380, 557, 6, 36),
    base = rect(wing, 363, 623, 23, 14),
    roof = rect(wing, 623, 237, 17, 14)
  const cornice = rect(wing, 385, 401, 11, 4)
  function wall(a, b, seen) {
    const [x, z] = a,
      [x1, z1] = b
    const l = Math.hypot(x1 - x, z1 - z)
    const n = seen ? Math.max(1, Math.round(l / 4.44)) : 1
    const at = (u, d) => [mix(x, x1, u) + ((z1 - z) * d) / l, mix(z, z1, u) - ((x1 - x) * d) / l]
    const layers = [
      [-4.5, 0.9, base, 0.75],
      [0.9, 5.45, seen ? rect(wing, 358, 516, 23, 97) : finish, 0.88],
      [5.45, 5.7, cornice, 0.92],
      [5.7, 11.46, seen ? rect(wing, 357, 423, 25, 87) : finish, 0.92],
      [11.46, 12.69, finish, 1],
      [12.69, 13.09, cornice, 0.92],
      [13.09, 13.53, cornice, 0.99],
      [13.53, 13.76, roof, 1.34],
    ]
    for (let i = 0; i < n; i++)
      for (const [y0, y1, uv, light] of layers) {
        const decorated = detail && seen && (y0 === 0.9 || y0 === 5.7)
        const profile = decorated
          ? [
              [0, 0],
              [0.277, 0],
              [0.278, -0.126],
              [0.727, -0.126],
              [0.728, 0],
              [1, 0],
            ]
          : [
              [0, 0],
              [1, 0],
            ]
        const upper = seen && y0 === 5.7
        const ranges = upper
          ? [
              [0, 0.278, 510, 480],
              [0.278, 0.51, 476, 462],
              [0.51, 1, 458, 429],
            ]
          : [[0, 1, 0, 1]]
        for (const [base, top, bottomPixel, topPixel] of ranges)
          s.grid(profile.length - 1, 1, (u, v, k) => {
            const [t, d] = profile[k],
              [px, pz] = at((i + t) / n, d)
            const x = 360 + 18 * t
            const src = upper ? wing(x, mix(bottomPixel, topPixel, v) - 5.8 * t) : uv(t, v)
            return [px, mix(y0, y1, mix(base, top, v)), pz, src, light * (seen ? 1 : 0.75) * (d < 0 ? 0.85 : 1)]
          })
      }
    if (seen) {
      for (const y of [5.52, 11.52, 12.68, 13.43]) {
        const profile = [
          [0, y - 0.12, 0.62],
          [0.19, y - 0.09, 0.84],
          [0.19, y + 0.087, 0.93],
          [0, y + 0.11, 1.22],
        ]
        s.grid(n, profile.length - 1, (u, v, i, j) => {
          const [d, h, l] = profile[j],
            [px, pz] = at(u, d)
          return [px, h, pz, cornice(i % 2, v), l]
        })
      }
    }
  }
  for (const [i, p] of polygon.entries())
    if (i !== 2) wall(p, polygon[(i + 1) % polygon.length], i === 1 || i === 3)
  for (const hole of court) hole.forEach((p, i) => wall(p, hole[(i + 1) % hole.length], false))
  const vectors = pts => pts.map(([x, z]) => new T.Vector2(x, z))
  const faces = T.ShapeUtils.triangulateShape(vectors(polygon), court.map(vectors))
  const start = s.p.length / 3
  for (const [x, z] of [...polygon, ...court.flat()]) {
    s.p.push(x, 13.76, z)
    s.uv.push(...roof(0.5 + 0.47 * sin(x), 0.5 + 0.45 * cos(z)))
    s.color.push(0.88, 0.88, 0.88)
  }
  for (const face of faces) s.index.push(...face.map(i => start + i))
  // Rear stage tower and pediment visible to the left on the September view.
  const tan = rect(wing, 372, 306, 24, 21)
  s.box(1.71, 18.79, -30.36, 20.86, 10.18, 13.56, tan, 1.35)
  s.box(1.71, 23.99, -30.36, 21.21, 0.33, 13.79, cornice, 1.32)
  for (const y of [16.12, 20.37, 20.74]) s.box(1.71, y, -30.36, 21.12, 0.217, 13.78, cornice, 1.19)
  for (const q of ends) {
    s.box(1.71 + q * 10.15, 19.05, -23.53, 0.81, 9.31, 0.27, tan, 1.28)
    s.box(1.71 + q * 7.62, 18.42, -23.53, 0.45, 4.21, 0.25, roof, 0.66)
    s.box(1.71 + q * 6.37, 18.42, -23.53, 0.45, 4.21, 0.25, roof, 0.66)
  }
  s.grid(32, 1, (u, v) => {
    const a = PI * u,
      r = 2.62 + 0.77 * v
    return [1.71 + r * cos(a), 20.89 + r * sin(a), -23.304, cornice(u, v), 0.75 + 0.24 * v]
  })
  s.box(1.71, 18.86, -23.49, 4.9, 3.62, 0.24, roof, 0.62)
  for (const side of ends) {
    s.grid(1, 1, (u, v) => [1.71 + side * 10.83 * u, 27.28 - 3.13 * u, -23.32 - 13.95 * v, roof(u, v), 1.01])
    s.grid(1, 1, (u, v) => [1.71 + side * 10.83 * u, 27.28 - 3.13 * u - 0.34 * v, -23.29, cornice(u, v), 1.15])
    const i = s.p.length / 3
    for (const [x, y, u, v] of [
      [-10.61, 24, 0, 0],
      [10.61, 24, 1, 0],
      [0, 27.18, 0.5, 1],
    ]) {
      s.p.push(x + 1.71, y, side < 0 ? -37.24 : -23.5)
      s.uv.push(...tan(u, v))
      s.color.push(0.93, 0.93, 0.93)
    }
    s.index.push(i, i + 1, i + 2)
  }
  return s.finish()
}

async function theatre(footprint, land, baseURL, quality) {
  const maps = await Promise.all([photo(baseURL + 'magistrate-2021.jpg'), photo(baseURL + 'wing-2023.jpg')])
  const group = new T.Group()
  group.name = 'Магистрат · r1454632'
  group.position.set(localCentre[0], land.ground(...localCentre), localCentre[1])
  group.rotation.y = orientation
  const levels = new Map()
  function get(high) {
    if (!levels.has(high)) levels.set(high, [theatreFacade(new Batch(), high), theatreWings(footprint, high)])
    return levels.get(high)
  }
  let detailed = quality !== 'low',
    night = false
  get(false)
  for (const [i, g] of get(detailed).entries()) {
    const m = new T.Mesh(
      g,
      new T.MeshBasicMaterial({ map: maps[i], side: T.DoubleSide, vertexColors: true, toneMapped: false }),
    )
    m.name = i ? 'Крылья и коробка сцены' : 'Полуротонда и портик'
    group.add(m)
  }
  group.userData.update = (p, q, moving, dusk) => {
    const d = Math.hypot(p.x - localCentre[0], p.z - localCentre[1])
    const near = q !== 'low' && d < (detailed ? 112 : 91)
    if (near !== detailed) {
      get(near).forEach((g, i) => (group.children[i].geometry = g))
      detailed = near
    }
    if (night !== !!dusk) {
      night = !!dusk
      for (const m of group.children) m.material.color.setRGB(...(night ? [0.73, 0.61, 0.58] : [1, 1, 1]))
    }
  }
  group.userData.dispose = () => {
    for (const pair of levels.values()) for (const g of pair) g.dispose()
    for (const t of maps) t.dispose()
    for (const mesh of group.children) mesh.material.dispose()
    levels.clear()
  }
  return group
}

export async function build({ map, land, baseURL = './yubileyny-capture/', quality = 'balanced' } = {}) {
  const footprint = map?.buildings?.find(b => b.id === 'r1454632')
  const crossing = bridgeModel({ land, baseURL, quality })
  if (!footprint || !land?.ground) return crossing
  const [span, theater] = await Promise.all([crossing, theatre(footprint, land, baseURL, quality)])
  const group = new T.Group()
  group.name = 'Юбилейный мост и городской магистрат'
  group.add(span.group, theater)
  group.userData.update = (...args) => {
    for (const node of group.children) if (node.visible) node.userData.update(...args)
  }
  group.userData.dispose = () => group.children.forEach(node => node.userData.dispose())
  return { group, coverage: [...span.coverage, theatreSurvey], replaces: [...span.replaces, theatreSurvey.id] }
}
