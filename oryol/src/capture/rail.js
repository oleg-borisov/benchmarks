// The bridge is *not* a scan. Photo-constrained relief from two licensed
// cameras: see docs/rail-capture.md for the observations, errors and blind areas.
import * as T from 'three'
import { ALEX } from '../land.js'

const { cos, sin, PI } = Math
const tau = PI * 2
const lerp = (a, b, t) => a + (b - a) * t
const base = 0.129
const span = 2.24025
const sources = [
  {
    url: 'https://commons.wikimedia.org/wiki/File:Свадебные_замки,_15.04.2012_-_panoramio_(1).jpg',
    author: 'Vadim Zhivotovsky',
    license: 'CC BY 3.0',
    role: 'texture',
  },
  {
    url: 'https://commons.wikimedia.org/wiki/File:Oryol_9.jpg',
    author: 'loyna',
    license: 'CC BY-SA 3.0',
    role: 'texture',
  },
  {
    url: 'https://commons.wikimedia.org/wiki/File:Oryol_057.jpg',
    author: 'Michael E',
    license: 'CC BY 3.0',
    role: 'validation',
  },
  {
    url: 'https://commons.wikimedia.org/wiki/File:Oryol-Alexandrovsky_bridge.jpg',
    author: 'Makakaaaa',
    license: 'CC BY-SA 3.0',
    role: 'validation',
  },
  {
    url: 'https://www.openstreetmap.org/way/1132715237',
    author: 'OpenStreetMap contributors',
    license: 'ODbL 1.0',
    role: 'geometry',
  },
]
export const railCoverage = {
  id: 'w33918329',
  name: 'Александровский мост · ограда',
  sources,
  observed: [
    '9 стоек на западной стороне, медальон, два яруса литья и пятна замков на видимом участке.',
    'Мокрое мощение, каменный борт, верх поручня, потёртости краски.',
    'Силуэты столбов, молочных плафонов, венцов колонн и спаренных гирлянд.',
  ],
  inferred: [
    'Камера 2012 года оценена по стойкам высотой 1,10 м. Профиль секции повторяется вдоль обеих сторон моста.',
    'Обратные стороны литья, толщина, шаг светильников, размеры и невидимые участки восстановлены по аналогии.',
  ],
  missing: [
    'Нет сплошной съёмки всех секций. Цветы последних лет и посвящения на замках не реконструировались.',
    'Не проверялись обмерные чертежи. Фотографии 2008 и 2012 годов относятся к разным сезонам.',
  ],
}
// Local X along the photographed panel, Y up, Z towards the pavement.
// Canon EOS 40D at 17 mm; fitted to 18 points in the published 960×640 image.
export function ironProjection(x, y, z = 0) {
  const a = x - 5.09019611,
    b = 1.12894205 - y,
    c = 3.62455944 - z
  const u = 1.04082365,
    v = 0.123165582,
    r = 0.00425358796
  const D = cos(u) * c - sin(u) * a,
    X = cos(u) * a + sin(u) * c
  const Y = cos(v) * b - sin(v) * D,
    Z = sin(v) * b + cos(v) * D
  const k = (737.046912 * (1 - (0.0151770448 * (X * X + Y * Y)) / (Z * Z))) / Z
  return [480 + k * (cos(r) * X - sin(r) * Y), 320 + k * (sin(r) * X + cos(r) * Y)]
}
const image = (x, y) => [x / 960, 1 - y / 640]
const light = (x, y) => [x / 1280, 1 - y / 960]
const ref = (x, y, z = 0) => image(...ironProjection(x, y, z))
class Sheet {
  p = []
  uv = []
  c = []
  i = []
  grid(m, n, at) {
    const start = this.p.length / 3
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= m; i++) {
        const [x, y, z, uv, k = 1] = at(i / m, j / n, i, j)
        this.p.push(x, y, z)
        this.uv.push(...uv)
        this.c.push(k, k, k)
        if (!i || !j) continue
        const d = start + j * (m + 1) + i,
          b = d - m - 1
        this.i.push(b - 1, b, d, b - 1, d, d - 1)
      }
  }
  finish() {
    const g = new T.BufferGeometry()
    for (const [name, data, size] of [
      ['position', this.p, 3],
      ['uv', this.uv, 2],
      ['color', this.c, 3],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(data, size))
    g.setIndex(this.i)
    g.computeBoundingSphere()
    return g
  }
}

// The solid cross sections below correspond to edges of individual castings,
// not a camera-facing image: changes of viewpoint reveal the water *through*
// the openings. The narrow flanks borrow visible metal from the adjacent stile.
function beam(s, x0, x1, y, depth, h, uv, n = 8) {
  const cross = [
    [-1, -1],
    [-1, 0.66],
    [-0.65, 1],
    [0.65, 1],
    [1, 0.66],
    [1, -1],
    [-1, -1],
  ]
  s.grid(n, cross.length - 1, (a, b, i, j) => {
    const [q, r] = cross[j]
    return [
      lerp(x0, x1, a),
      y + r * h * 0.5,
      q * depth * 0.5,
      uv(a, r),
      [0.71, 0.98, 1.31, 1.35, 1.03, 0.82, 0.71][j],
    ]
  })
}
function loop(s, x, y, w, h, t, z, n, uv, stepped = true) {
  const edge = stepped
    ? [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ]
    : [
        [-1, 1],
        [1, 1],
      ]
  s.grid(n, edge.length - 1, (u, v, i, j) => {
    const a = tau * u,
      [r, d] = edge[j]
    const normal = Math.hypot(cos(a) / w, sin(a) / h)
    const X = x + w * cos(a) + (r * t * cos(a)) / w / normal,
      Y = y + h * sin(a) + (r * t * sin(a)) / h / normal
    return [X, Y, d * z, uv(a, r, u), (0.86 + 0.21 * sin(a)) * (d > 0 ? 1 : 0.76)]
  })
}
function solid(s, x, y, z, w, h, d, n, uv) {
  // Three bands rather than a flat crest. Keep a little thickness at the cap.
  const contour = [
    [-1, 0.093],
    [-0.62, 0.75],
    [0, 1],
    [0.62, 0.75],
    [1, 0.093],
  ]
  s.grid(n, 4, (a, b, i, j) => {
    const [rise, r] = contour[j],
      u = cos(tau * a),
      v = sin(tau * a)
    return [x + w * r * u, y + h * rise, z + d * r * v, uv(r * u, rise), 0.97 + 0.19 * rise]
  })
}
function casting() {
  const s = new Sheet()
  const postTint = (a, r) => image(765.1 + 3.1 * cos(a), 308 + 30 * sin(a) + 1.2 * r)
  beam(s, 0.018, span - 0.018, 0.996, 0.092, 0.057, (a, b) => ref(0.12 + a * 2, 0.991 + b * 0.016), 8)
  beam(s, 0.025, span - 0.025, 0.834, 0.046, 0.024, (a, b) => ref(1.63 + a * 0.43, 0.83 + b * 0.003), 8)
  beam(s, 0.025, span - 0.025, 0.134, 0.047, 0.023, (a, b) => ref(0.97 + a * 1.02, 0.134 + b * 0.001), 8)
  beam(s, 0.028, span - 0.028, 0.028, 0.041, 0.014, (a, b) => ref(1.26 + a * 0.75, 0.032 + b * 0.001), 8)
  const y = 0.475
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = span / 2 + sign * (0.309 + i * 0.204)
      loop(s, x, y, 0.205, 0.334, 0.0125, 0.018, 22, postTint)
      solid(s, x, y, 0.019, 0.049, 0.048, 0.019, 8, (u, v) => image(880 + 4 * u, 366 - 5 * v))
      for (const y0 of [y - 0.038, y + 0.035]) {
        solid(s, x, y0, 0.016, 0.032, 0.018, 0.024, 7, (u, v) => image(880 + 2.6 * u, 368 - v * 2))
      }
    }
  }
  // The central, elongated medallion occupies part of the central two arches.
  loop(s, span / 2, y, 0.192, 0.305, 0.023, 0.024, 28, postTint)
  loop(s, span / 2, y, 0.151, 0.273, 0.012, 0.029, 30, postTint)
  const p = span / 2
  // The projected pixels keep the real impression on the medal. The source
  // does not resolve its heraldic lettering: do not replace it with a logo.
  s.grid(12, 12, (u, v) => {
    const dy = (v - 0.5) * 0.51,
      dx = (u - 0.5) * 0.284 * Math.sqrt(1 - ((v - 0.5) * 1.99) ** 2)
    return [
      p + dx,
      y + dy,
      0.024 + 0.012 * (1 - 4 * (u - 0.5) ** 2),
      ref(p - 0.019 + dx * 0.75, 0.476 + dy * 0.86),
      1.07,
    ]
  })
  for (let j = 0; j < 6; j++) {
    const x = 0.238 + j * 0.352
    loop(s, x, 0.912, 0.148, 0.065, 0.012, 0.015, 14, postTint)
    loop(s, x - 0.046, 0.912, 0.025, 0.06, 0.012, 0.021, 10, postTint, false)
    loop(s, x + 0.046, 0.912, 0.025, 0.06, 0.012, 0.021, 10, postTint, false)
  }
  for (const x of [0.51, span / 2, 1.73]) {
    solid(s, x, 0.072, 0.002, 0.048, 0.046, 0.022, 9, (u, v) => image(633.5 + 2.5 * u, 375 - 3 * v))
  }
  return s.finish()
}

// Orthographic projection of the SAME perforated casting. Farther away only
// the handrail still needs a full 92 mm cap. No billboard rotates with the camera.
function outline() {
  const s = new Sheet()
  s.grid(1, 1, (a, b) => [a * span, b * 1.12, 0, [a, b]])
  s.grid(1, 1, (a, b) => [a * span, 1.024, (b - 0.5) * 0.092, [0.02 + 0.96 * a, (0.981 + b * 0.023) / 1.12]])
  s.grid(1, 1, (a, b) => [a * span, 0.975 + b * 0.048, 0.045, [0.02 + 0.96 * a, (0.979 + b * 0.025) / 1.12]])
  return s.finish()
}

function post(high) {
  const s = new Sheet()
  // Lower rust-red shoe, flat central shaft and the stepped crown. Y offsets
  // are relative to the photographed joint in the granite at (761,420).
  const cuts = high
    ? [
        [0, 0.084],
        [0.032, 0.084],
        [0.04, 0.078],
        [0.084, 0.078],
        [0.097, 0.087],
        [0.114, 0.088],
        [0.12, 0.074],
        [0.146, 0.066],
        [0.933, 0.064],
        [1.006, 0.066],
        [1.011, 0.078],
        [1.035, 0.078],
        [1.046, 0.071],
        [1.064, 0.06],
        [1.097, 0.015],
        [1.1, 0.003],
      ]
    : [
        [0, 0.087],
        [0.115, 0.087],
        [0.127, 0.064],
        [1.046, 0.064],
        [1.097, 0.013],
      ]
  s.grid(high ? 12 : 5, cuts.length - 1, (a, b, i, j) => {
    const angle = tau * a,
      [h, r] = cuts[j]
    const width = cos(angle),
      dark = 0.88 + 0.16 * sin(angle)
    const [u, v] = ironProjection(span, h, 0)
    return [width * r, h, sin(angle) * r, image(u + r * 69 * width, v - 1), dark]
  })
  return s.finish()
}

function pavement(reverse = false, high = true) {
  const s = new Sheet()
  // An unoccluded strip from the base of the rail to the lip of the curb.
  // Break into a fine grid so interpolation follows cylindrical distortion
  // rather than stretching an oblique four-corner crop across two triangles.
  const sample = (a, b, h = 0) => ref(lerp(1.08, 3.22, reverse ? 1 - a : a), h, b)
  s.grid(high ? 8 : 3, high ? 6 : 2, (a, b) => [
    a * span,
    0,
    lerp(0.109, 2.051, b),
    sample(a, lerp(0.327, 1.952, b)),
    1,
  ])
  s.grid(high ? 6 : 2, 1, (a, b) => [
    a * span,
    0,
    lerp(-0.154, 0.109, b),
    sample(a, lerp(0.15, 0.327, b)),
    0.71 + b * 0.29,
  ])
  // The cap and vertical edge of the curb have different source projections.
  s.grid(high ? 8 : 2, 1, (a, b) => [a * span, 0, lerp(2.051, 2.19, b), sample(a, lerp(1.973, 2.087, b)), 1])
  s.grid(high ? 8 : 2, 1, (a, b) => [
    a * span,
    -0.017 * b,
    lerp(2.19, 2.207, b),
    sample(a, 2.13, -b * 0.02),
    1.1,
  ])
  s.grid(high ? 8 : 2, 1, (a, b) => [
    a * span,
    -0.017 - b * 0.112,
    2.207,
    sample(a, 2.17, -0.026 - b * 0.076),
    1,
  ])
  return s.finish()
}

// Capture profiles are stored as source image rows, horizontal centre and
// half width (px). The two columns have different distances to the camera.
function lamp(main, high) {
  const s = new Sheet()
  const profile = main
    ? [
        [633, 921, 9],
        [631, 921, 9],
        [630, 921, 8],
        [607, 920, 8],
        [606, 920, 9],
        [599, 920, 9],
        [597, 920, 8],
        [595, 920, 9],
        [591, 919, 9],
        [589, 919, 7],
        [578, 919, 7],
        [510, 916, 7],
        [446, 913, 7],
        [416, 912, 6.6],
        [415, 912, 8],
        [410, 912, 8],
        [403, 911, 11],
        [401, 911, 14],
        [398, 911, 14],
        [397, 911, 6],
        [389, 910, 5],
        [386, 910, 21],
        [385, 910, 21],
        [384, 910, 3],
        [364, 909, 2],
        [342, 908, 1.4],
        [339, 908, 1.5],
      ]
    : [
        [675, 394, 16],
        [672, 394, 16],
        [668, 394, 13],
        [633, 395, 13],
        [611, 395, 11],
        [592, 395, 11],
        [586, 395, 14],
        [574, 396, 14],
        [565, 396, 16],
        [548, 396, 11],
        [514, 396, 8],
        [510, 396, 10],
        [506, 396, 8],
        [346, 398, 5.5],
        [343, 398, 9],
        [336, 398, 7],
        [322, 398, 10],
        [315, 398, 8],
        [310, 398, 5],
        [219, 400, 4.5],
        [213, 400, 8],
        [206, 400, 10],
        [196, 400, 9],
        [190, 400, 5],
        [134, 401, 4],
        [131, 401, 4],
      ]
  if (!high) {
    const keep = main ? [0, 3, 7, 10, 14, 17, 21, 24, 25] : [0, 6, 9, 10, 13, 16, 19, 21, 24]
    profile.splice(0, profile.length, ...keep.map((i) => profile[i]))
  }
  const Y = (y) => (main ? 633 - y : 675 - y) * (main ? 0.0342 : 0.0106)
  const scale = main ? 0.0342 : 0.0106
  s.grid(high ? 14 : 7, profile.length - 1, (u, v, i, j) => {
    const [row, cx, r] = profile[j]
    const c = cos(tau * u),
      z = sin(tau * u)
    const hidden = !main && row > 592
    const px = hidden ? 5 : main && row < 397 ? Math.min(3, r * 0.75) : r * 0.68
    return [
      c * r * scale,
      Y(row),
      z * r * scale,
      light((hidden ? 392 : cx) + px * c, row),
      (0.96 + 0.12 * z) * (hidden ? 1.32 : 1),
    ]
  })
  const ring = (y, r, t) => {
    s.grid(high ? 18 : 9, high ? 6 : 3, (u, v) => {
      const w = r + t * cos(tau * v)
      return [
        cos(tau * u) * w,
        Y(y) + sin(tau * v) * t,
        sin(tau * u) * w,
        main
          ? light(903 + cos(tau * u) * 7, 385.5 + sin(tau * v))
          : light(400 + cos(tau * u) * 4, 206 + sin(tau * v) * 3),
      ]
    })
  }
  ring(main ? 386 : 187, main ? 0.62 : 0.35, main ? 0.036 : 0.021)
  const count = main ? 6 : 4,
    rad = main ? 0.62 : 0.35
  for (let n = 0; n < count + (main ? 0 : 1); n++) {
    const a = (tau * n) / count,
      x = cos(a) * (n === count ? 0 : rad),
      z = sin(a) * (n === count ? 0 : rad)
    const top = n === count
    const h = main ? 375 : top ? 125 : 165,
      w = main ? 0.164 : 0.126
    const bulb = (u, v) => (main ? light(925.5 + u * 3.2, 374 - v * 5.7) : light(402 + u * 10, 125 - v * 10))
    solid(s, x, Y(h), z, w, main ? 0.238 : 0.141, w, high ? 10 : 5, bulb)
    if (top) continue
    s.grid(high ? 8 : 4, 3, (u, v, i, j) => {
      const r = [0.65, 0.96, 1, 1][j],
        k = [0.009, 0.012, 0.014, 0.025][j] * (main ? 2.45 : 1.55)
      const py = (main ? [402, 391, 385, 381] : [206, 191, 186, 177])[j]
      return [
        x * r + k * cos(tau * u),
        Y(py),
        z * r + k * sin(tau * u),
        main ? light(925.6 + cos(tau * u) * 1.8, 382 + v) : light(397 + cos(tau * u) * 3, 206 + 3 * v),
      ]
    })
  }
  if (main) {
    const cuts = [
      [338, 908, 2],
      [337, 908, 6],
      [325, 907, 7],
      [323, 906, 8],
      [322, 908, 4],
      [320, 909, 1],
    ]
    s.grid(high ? 12 : 6, cuts.length - 1, (u, v, i, j) => {
      const [row, c, r] = cuts[j]
      return [cos(tau * u) * r * scale, Y(row), sin(tau * u) * 0.041, light(c + cos(tau * u) * r * 0.9, row)]
    })
  }
  return s.finish()
}

function spanWire(s, a, b) {
  const [ax, ay, az] = a,
    [bx, by, bz] = b
  const count = Math.ceil(Math.hypot(ax - bx, az - bz) * 0.62)
  s.slope ??= []
  for (const offset of [0, 0.44]) {
    s.grid(count, 1, (u, v) => {
      const h = lerp(ay, by, u) - offset - 3.1 * u * (1 - u),
        k = 2 * v - 1
      s.slope.push(bx - ax, by - ay - 3.1 + 6.2 * u, bz - az, k)
      return [lerp(ax, bx, u), h + 0.009 * k, lerp(az, bz, u), light(395 + 2 * v, 330 + 3 * u), 1.22]
    })
  }
}

// A fixed-width black wire narrower than a pixel flickers badly from the deck.
// Keep its measured centreline in 3D, widening just its antialiased edge by
// half a physical pixel in clip space. The opacity decays with distance.
function festoon(shape, material) {
  const geometry = shape.finish()
  geometry.setAttribute('cable', new T.Float32BufferAttribute(shape.slope, 4))
  const m = material.clone()
  m.transparent = true
  m.depthWrite = false
  m.forceSinglePass = true
  const pixels = new T.Vector2(1, 1)
  m.customProgramCacheKey = () => 'rail-capture-cable-v1'
  m.onBeforeCompile = (shader) => {
    shader.uniforms.deckSize = { value: pixels }
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
     attribute vec4 cable;
     uniform vec2 deckSize;
     varying vec3 wireCover;`,
      )
      .replace(
        '#include <project_vertex>',
        `
     vec4 mvPosition = modelViewMatrix * vec4(transformed - vec3(0.,.009*cable.w,0.),1.);
     gl_Position = projectionMatrix * mvPosition;
     vec4 dc = projectionMatrix * modelViewMatrix * vec4(cable.xyz, 0.);
     vec2 tangent = (dc.xy*gl_Position.w - gl_Position.xy*dc.w)*deckSize;
     vec2 across = normalize(vec2(-tangent.y,tangent.x)+vec2(.0001));
     float width = .0045*deckSize.y*projectionMatrix[1][1]/max(.1,gl_Position.w);
     float reach = max(.56,width);
     wireCover = vec3(cable.w*(reach+.65),reach,clamp(width/.51,.18,1.));
     gl_Position.xy += across*wireCover.x*2.*gl_Position.w/deckSize;
    `,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
    varying vec3 wireCover;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
    diffuseColor.a *= wireCover.z*(1.-smoothstep(wireCover.y-.56,wireCover.y+.56,abs(wireCover.x)));`,
      )
  }
  const mesh = new T.Mesh(geometry, m)
  mesh.name = 'festoon'
  mesh.onBeforeRender = (renderer) => {
    renderer.getDrawingBufferSize(pixels)
  }
  return mesh
}

// Exposed portions of the actual deck, NOT a repeating road tile. Original
// files are kept verbatim. Pack just the needed source rectangles at runtime
// into a single 2048 × 1024 atlas; masks live on the geometry.
export const deckCoverage = {
  id: 'w1132715237',
  name: 'Александровский мост · настил',
  sources: [
    {
      url: 'https://commons.wikimedia.org/wiki/File:Ул.Ленина,_15.04.2012_-_panoramio_(3).jpg',
      author: 'Vadim Zhivotovsky',
      license: 'CC BY 3.0',
      role: 'texture',
    },
    {
      url: 'https://commons.wikimedia.org/wiki/File:Ул.Ленина,_15.04.2012_-_panoramio_(4).jpg',
      author: 'Vadim Zhivotovsky',
      license: 'CC BY 3.0',
      role: 'texture',
    },
    {
      url: 'https://commons.wikimedia.org/wiki/File:Oryol_054.jpg',
      author: 'Michael E',
      license: 'CC BY 3.0',
      role: 'texture',
    },
    { ...sources[3], role: 'texture' },
    sources[0],
    sources[1],
    sources[4],
    {
      url: 'https://www.youtube.com/watch?v=xcrPtSZnHgA&t=85s',
      author: 'Природа и культура · 24.06.2022 · 01:25–01:35',
      license: 'Публичный просмотр, кадры не использованы',
      role: 'validation',
    },
    {
      url: 'https://www.youtube.com/watch?v=VErqjmBVbJM&t=37s',
      author: 'Природа и культура · съёмка 21.04.2024, опубликовано 22.04.2024 · 00:37–00:41',
      license: 'Публичный просмотр, кадры не использованы',
      role: 'validation',
    },
  ],
  observed: [
    'Светлая плитка и бордовый пояс со стороны дороги видны на видеосъёмках 2022 и 2024 годов.',
    'Северный подход: светлый продольный след, пятна износа и тёмное мокрое пятно у восточного борта.',
    'У западного борта на пролёте: кромка покрытия по снимку со свадебными замками.',
  ],
  inferred: [
    'Камеры оценены по фокусному расстоянию и линиям бордюров. Положение вдоль оси приблизительное.',
    'Сухие участки брусчатки в тени перенесены по аналогии. Яркость и баланс цвета согласованы между снимками.',
  ],
  missing: [
    'Осевое покрытие вне видимых участков остаётся базовым материалом, а не фотосъёмкой.',
    'Нет надирной ортофотосъёмки, привязки дефектов покрытия к контрольным точкам и подтверждения состояния сегодня.',
  ],
}
// Source pixel bounds and destination top-left, in decoded image pixels.
const deckRects = [
  [0, 438, 1200, 362, 0, 0],
  [0, 570, 1280, 284, 0, 380],
  [0, 530, 1200, 270, 0, 680],
  [0, 315, 580, 325, 1350, 0],
  [230, 737, 560, 223, 1350, 350],
  [448, 386, 464, 190, 1350, 595],
]
function deckAtlas(images) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  for (const [i, [x, y, w, h, u, v]] of deckRects.entries()) {
    ctx.drawImage(images[i].map.image, x, y, w, h, u, v, w, h)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}
const ramp = (t) => Math.min(1, Math.max(0, t))
function deckSurface(images) {
  const sheet = new Sheet(),
    rgba = [],
    depths = []
  function point(index, u, h, v, x, y, tint, alpha, depth = 0) {
    depths.push(depth)
    const [px, py, w, d, ax, ay] = deckRects[index]
    const [X, Z] = ALEX.from(u, v)
    const uv = [(x - px + ax) / 2048, 1 - (y - py + ay) / 1024]
    const pad = Math.min(x - px, y - py, px + w - x, py + d - y)
    rgba.push(...tint, ramp(alpha) * ramp(pad / 6))
    return [X, h, Z, uv]
  }
  // Poses in bridge coordinates; pixel calibration here uses the common
  // 960 × 640 preview scale, not a rescaled raster at runtime. Reject all
  // foreground pedestrians by stopping each projection below their feet.
  function take(index, u0, v0, f, cx, cy, eye, near, far, tint, opacity, left = 10, right = 950) {
    sheet.grid(18, 22, (a, b) => {
      const d = near * (far / near) ** b
      const low = Math.max(-5.76, u0 + ((left - cx) * d) / f),
        high = Math.min(5.76, u0 + ((right - cx) * d) / f)
      const u = lerp(low, high, a),
        px = cx + ((u - u0) * f) / d,
        py = cy + (eye * f) / d
      const width = index === 1 ? 1280 : 1200,
        height = index === 1 ? 854 : 800
      const wet = left > 600
      const edge = ramp(Math.min(a, 1 - a) * 5) * ramp(Math.min(b, 1 - b) * 3.3)
      const area = wet ? ramp(1.7 - ((px - 763) / 80) ** 2 - ((py - 494) / 14) ** 2) : 1
      const alpha = edge * edge * (3 - 2 * edge) * opacity * area
      return point(index, u, 0.008, v0 - d, (px * width) / 960, (py * height) / 640, tint, alpha, d)
    })
  }
  take(1, 0.03, -16.3, 933, 494, 372, 1.26, 4.55, 19.5, [1.34, 1.46, 1.65], 0.7)
  take(0, 0.15, -28.15, 737, 498, 319, 1.39, 3.28, 24.5, [1.09, 1.36, 1.54], 0.86)
  take(2, -0.05, -31.85, 2384, 493, 390, 1.65, 16.4, 24.5, [0.73, 0.8, 0.76], 0.72)
  // A dark patch near the drainage line is visible beyond the unobscured middle.
  take(2, -0.05, -31.85, 2384, 493, 390, 1.65, 31.9, 45.9, [0.73, 0.8, 0.76], 0.88, 648, 840)
  // A fourth patch is constrained by the fitted camera, beside the west curb.
  sheet.grid(12, 18, (a, b) => {
    const z = lerp(2.42, 3.78, a),
      x = lerp(-4.3, 2.38, b)
    const [px, py] = ironProjection(x, -base, z)
    return point(
      3,
      z - 8.046,
      0.008,
      47.90348 - 0.98927 * x,
      px,
      py,
      [1.04, 1.13, 1.19],
      Math.min(a, 1 - a, b, 1 - b, 0.28) * 2.65,
    )
  })
  // Photographed running bonds from both approaches: a shadowed west strip
  // and an east strip. Each quadrilateral follows the two observed joints,
  // reparameterised by reciprocal depth. Long repeats are confined to the
  // regular pavers; none of the four road projections above are tiled.
  for (const side of [-1, 1]) {
    const [end, farX, farZ] = side < 0 ? [95.6, -6, 141] : [81, 18.3, 137.7]
    const band =
      side < 0
        ? [4, 299, 674, 899, 377, 591, 758, 3.12, [29.5, 17.1, 12.5]]
        : [5, 500, 714, 568, 541, 647, 450, 4.64, [22.8, 13.8, 10.1]]
    const [index, x1, x2, y1, x3, x4, y2, length, tint] = band
    let order = 0
    for (const [start, finish] of [
      [-ALEX.length / 2, end],
      [end, farZ],
    ]) {
      const n = Math.round((finish - start) / length)
      for (let i = 0; i < n; ++i) {
        const reverse = order++ % 2 === 1
        // The curb-side course is a different colour, with a sharp joint.
        // Scale the photographed shadowed pavers, never import video pixels.
        for (const stripe of [false, true]) {
          const tone = stripe ? [tint[0] * 0.79, tint[1] * 0.236, tint[2] * 0.25] : tint
          sheet.grid(stripe ? 1 : 3, 9, (x, b) => {
            const a = stripe ? lerp(0.866, 1, x) : x * 0.866
            const v = lerp(start, finish, (i + b) / n)
            const u =
              side * (8.046 - lerp(0.109, 2.051, a)) +
              (farX - side * 8.2) * Math.max(0, (v - end) / (farZ - end))
            const t = reverse ? 1 - b : b,
              k = (x2 - x1) / (x4 - x3)
            const f = (k * t) / lerp(1, k, t)
            const s = side < 0 ? a : 1 - a
            const px = lerp(lerp(x1, x2, s), lerp(x3, x4, s), f)
            const py = lerp(y1, y2, f)
            // The one measured wet area remains visible at its actual site.
            const dry = side > 0 ? 1 : ramp((Math.abs(v - 46) - 5) / 5)
            return point(index, u, base + 0.003, v, px, py, tone, stripe ? 0.97 : 0.925 * dry)
          })
        }
      }
    }
  }
  const geo = sheet.finish()
  geo.setAttribute('color', new T.Float32BufferAttribute(rgba, 4))
  geo.setAttribute('captureDepth', new T.Float32BufferAttribute(depths, 1))
  const material = new T.MeshBasicMaterial({
    map: deckAtlas(images),
    transparent: true,
    vertexColors: true,
    side: T.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  })
  material.forceSinglePass = true
  // At grazing incidence a single texel can span a large piece of roadway.
  // Approaching one of those patches reveals the base course, not giant pixels.
  material.customProgramCacheKey = () => 'rail-capture-surface-v1'
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float captureDepth;`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        #ifdef USE_COLOR_ALPHA
          float ratio = length(mvPosition.xyz)/max(.2, captureDepth);
          vColor.a *= mix(.12, 1., smoothstep(.16, .60, ratio));
        #endif`,
      )
  }
  const obj = new T.Mesh(geo, material)
  obj.name = 'Участки покрытия · фотопроекция'
  return obj
}

// The old collision layer uses these exact lamp and staircase positions.
// Unlike the arch spans below the deck, the rails follow the flared approaches.
function measureBridge() {
  const segments = [],
    posts = [],
    walk = [[], []],
    columns = [[], []],
    wires = new Sheet()
  for (const side of [-1, 1]) {
    const [end, farX, farZ, gate] = side < 0 ? [95.6, -6, 141, -28.5] : [81, 18.3, 137.7, -21]
    const north = -ALEX.length / 2,
      half = ALEX.width / 2
    const pos = (z, inset = 0.154) =>
      side * (half - inset) + (farX - side * half) * Math.max(0, (z - end) / (farZ - end))
    function between(a, b) {
      const u = side > 0 ? a : b,
        v = side > 0 ? b : a
      const [ax, az] = ALEX.from(pos(u), u),
        [bx, bz] = ALEX.from(pos(v), v)
      return new T.Matrix4().set(
        (bx - ax) / span,
        0,
        -side * ALEX.c,
        ax,
        0,
        1,
        0,
        base,
        (bz - az) / span,
        0,
        side * ALEX.s,
        az,
        0,
        0,
        0,
        1,
      )
    }
    const shift = -0.54 * side * (half - 0.478)
    const gates = [[gate - 1.35, gate + 1.35]]
    let last
    for (const v of [-83, -63.6, -44.4, -15.8, 1.32, 16.8 + shift, 61.8 + shift, 79.7, 98.6, 116.8, 134.2]) {
      const main = v === 16.8 + shift || v === 61.8 + shift
      const [x, z] = ALEX.from(pos(v, main ? 0.478 : 0.264), v)
      columns[+main].push(new T.Matrix4().makeRotationY(ALEX.angle).setPosition(x, base, z))
      const current = [x, main ? 6.454 : 5.2, z]
      if (last) spanWire(wires, last, current)
      last = current
      const gap = main ? 0.332 : 0.2
      gates.push([v - gap, v + gap])
    }
    const postAt = (v) => {
      const [x, z] = ALEX.from(pos(v), v)
      posts.push(new T.Matrix4().makeRotationY(ALEX.angle).setPosition(x, base, z))
    }
    const rail = (a, b) => {
      if (b - a < 0.07) return
      if (a < end && b > end) {
        rail(a, end)
        posts.pop()
        rail(end, b)
        return
      }
      const n = Math.max(1, Math.round((b - a) / span))
      postAt(a)
      for (let i = 0; i < n; i++) {
        const v = lerp(a, b, (i + 1) / n)
        segments.push(between(lerp(a, b, i / n), v))
        postAt(v)
      }
    }
    let start = north
    for (const [a, b] of gates.sort((a, b) => a[0] - b[0])) {
      rail(start, a)
      start = b
    }
    rail(start, farZ)
    let order = 0
    for (const [a, b] of [
      [north, end],
      [end, farZ],
    ]) {
      const n = Math.round((b - a) / 2.14)
      for (let i = 0; i < n; i++) walk[order++ % 2].push(between(lerp(a, b, i / n), lerp(a, b, (i + 1) / n)))
    }
  }
  return { segments, posts, walk, columns, wires }
}

function place(group, name, g, material, matrices) {
  const obj = new T.InstancedMesh(g, material, matrices.length)
  obj.name = name
  matrices.forEach((mat, i) => obj.setMatrixAt(i, mat))
  obj.computeBoundingSphere()
  group.add(obj)
  return obj
}
export async function addRail(scene) {
  const group = new T.Group()
  group.name = railCoverage.name
  group.userData.coverage = [railCoverage, deckCoverage]
  const [iron, lantern, cutout, wide, tele, summer, approach] = await Promise.all(
    [
      'iron-2012.jpg',
      'lanterns-2008.jpg',
      'casting-ortho.png',
      'deck-2012-wide.jpg',
      'deck-2012-tele.jpg',
      'deck-2008.jpg',
      'approach-2011.jpg',
    ].map(async (name) => {
      let map = null
      if (typeof document !== 'undefined') {
        map = await new T.TextureLoader().loadAsync(new URL('./rail-capture/' + name, document.baseURI).href)
        map.colorSpace = T.SRGBColorSpace
        map.anisotropy = 8
      }
      return new T.MeshBasicMaterial({ map, side: T.DoubleSide, vertexColors: true, toneMapped: false })
    }),
  )
  cutout.alphaTest = 0.24
  const { segments, posts, walk, columns, wires } = measureBridge()

  const slices = []
  function levels(name, matrices, material, hi, lo, extent = 1, distant = material) {
    const detail = place(group, name + ' relief', hi, material, matrices)
    const cheap = place(group, name + ' outline', lo, distant, matrices)
    detail.count = 0
    hi.computeBoundingSphere()
    lo.computeBoundingSphere()
    const sphere = hi.boundingSphere.clone().union(lo.boundingSphere)
    sphere.radius += 0.35
    const bounds = matrices.map((mat) => sphere.clone().applyMatrix4(mat))
    slices.push({
      bounds,
      detail,
      cheap,
      matrices,
      extent,
      pivot: name === 'iron' || name.startsWith('sidewalk') ? span / 2 : 0,
    })
  }
  levels('iron', segments, iron, casting(), outline(), 1, cutout)
  levels('stile', posts, iron, post(true), post(false), 1.35)

  for (let i = 0; i < 2; i++) {
    levels('sidewalk ' + i, walk[i], iron, pavement(i === 1), pavement(i === 1, false), 2.3)
    levels(i ? 'columns' : 'lamps', columns[i], lantern, lamp(i === 1, true), lamp(i === 1, false), 2.6)
  }

  const locks = new T.Mesh(padlocks(), iron)
  locks.name = 'Свадебные замки · 15.04.2012'
  group.add(locks)
  locks.geometry.computeBoundingSphere()
  const lockSite = locks.geometry.boundingSphere.center
  group.add(festoon(wires, lantern))
  group.add(deckSurface([wide, summer, tele, iron, lantern, approach]))
  let x = Infinity,
    z = Infinity,
    radius = 0,
    wasCulled = false
  group.userData.update = (p, quality = 'balanced', moving = false, dusk = false, frustum = null) => {
    locks.visible = !moving || quality !== 'low' || Math.hypot(p.x - lockSite.x, p.z - lockSite.z) < 10
    const r = (quality === 'low' ? (moving ? 2.3 : 4.5) : quality === 'balanced' ? 7 : 12) * (moving ? 0.8 : 1)
    if (!frustum && !wasCulled && radius === r && (x - p.x) ** 2 + (z - p.z) ** 2 < 1) return
    x = p.x
    z = p.z
    radius = r
    wasCulled = !!frustum
    for (const { detail, cheap, matrices, extent, pivot, bounds } of slices) {
      detail.count = cheap.count = 0
      for (let i = 0; i < matrices.length; i++) {
        if (frustum && !frustum.intersectsSphere(bounds[i])) continue
        const mat = matrices[i]
        const e = mat.elements
        const obj =
          (e[12] - x + e[0] * pivot) ** 2 + (e[14] - z + e[2] * pivot) ** 2 < (r * extent) ** 2
            ? detail
            : cheap
        obj.setMatrixAt(obj.count++, mat)
      }
      detail.instanceMatrix.needsUpdate = cheap.instanceMatrix.needsUpdate = true
    }
  }
  scene?.add(group)
  return group
}

// Centroids of the red clusters visible in the April 2012 picture. These
// are NOT 38 identified objects: a cluster may contain several touching locks.
// Crop radius in pixels, and X/Y back-projected at Z = 47 mm from the casting.
const clusters = [
  [441.3, 265.3, -1.828, 0.745, 5.0],
  [846.5, 309.4, 2.768, 0.721, 5.0],
  [365.0, 256.0, -3.994, 0.77, 5.0],
  [595.5, 276.9, 0.714, 0.771, 5.0],
  [490.7, 266.0, -0.822, 0.784, 4.6],
  [710.8, 322.3, 1.858, 0.552, 4.6],
  [279.1, 245.6, -8.129, 0.817, 4.9],
  [657.2, 290.0, 1.375, 0.72, 5.0],
  [863.1, 307.0, 2.859, 0.742, 4.4],
  [879.6, 313.6, 2.948, 0.717, 3.8],
  [502.2, 273.5, -0.619, 0.724, 4.4],
  [663.2, 273.4, 1.427, 0.836, 3.6],
  [674.3, 283.1, 1.532, 0.777, 3.4],
  [228.7, 244.8, -12.392, 0.744, 4.0],
  [402.4, 280.1, -2.822, 0.528, 3.2],
  [243.8, 247.1, -10.891, 0.727, 3.4],
  [297.2, 254.7, -7.029, 0.69, 3.4],
  [333.8, 264.6, -5.22, 0.604, 3.2],
  [448.2, 283.8, -1.674, 0.56, 3.4],
  [366.7, 271.1, -3.939, 0.576, 2.7],
  [457.5, 262.6, -1.472, 0.788, 2.7],
  [237.0, 256.4, -11.572, 0.509, 2.9],
  [210.0, 247.6, -14.67, 0.627, 2.5],
  [509.1, 264.4, -0.503, 0.812, 2.3],
  [300.0, 264.5, -6.884, 0.533, 2.3],
  [259.3, 258.0, -9.591, 0.544, 2.5],
  [251.5, 257.5, -10.233, 0.531, 2.5],
  [333.1, 273.1, -5.259, 0.479, 1.9],
  [652.4, 280.1, 1.325, 0.785, 2.3],
  [313.2, 265.4, -6.184, 0.55, 1.9],
  [278.6, 265.2, -8.201, 0.465, 2.1],
  [384.5, 265.5, -3.349, 0.675, 1.5],
  [433.5, 257.5, -2.009, 0.82, 2.1],
  [871.5, 303.5, 2.902, 0.764, 1.9],
  [345.8, 271.8, -4.725, 0.526, 1.5],
  [287.7, 263.1, -7.61, 0.527, 1.5],
  [213.5, 252.5, -14.228, 0.516, 1.5],
  [198.0, 244.1, -16.394, 0.683, 1.5],
]
function padlocks() {
  const s = new Sheet()
  for (const [u, v, x, y, px] of clusters) {
    const h = 0.028 + px * 0.003
    solid(s, x, y, 0.049, h, h * 0.73, 0.018, 7, (a, b) => image(u + a * px, v - b * px))
    // The red bodies are measured. Infer just the shackle by anchoring
    // it to the nearest cast loop or the top rail, not an arbitrary point
    // in empty air.
    const middle = (Math.floor(x / span) + 0.5) * span
    let tx = x,
      ty = 0.834,
      best = Math.abs(ty - y)
    for (const sign of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const cx = middle + sign * (0.309 + i * 0.204)
        for (let step = 0; step < 40; step++) {
          const angle = (tau * step) / 40,
            ax = cx + 0.205 * cos(angle),
            ay = 0.475 + 0.334 * sin(angle)
          const d = Math.hypot(ax - x, ay - y)
          if (d < best) {
            best = d
            tx = ax
            ty = ay
          }
        }
      }
    s.grid(8, 3, (a, b) => {
      const r = h * 0.56 + 0.004 * cos(b * tau),
        arch = sin(a * PI)
      return [
        lerp(x, tx, arch) + r * cos(a * PI),
        lerp(y, ty, arch),
        0.049 - 0.048 * arch + 0.004 * sin(b * tau),
        image(765 + 3 * cos(a * PI), 276 + 22 * arch),
      ]
    })
  }
  const g = s.finish()
  // West, near pier. Align the nearest observed post to the OSM-grounded
  // approach. Project only this short photographed run, not the whole bridge.
  const [x, z] = ALEX.from(-8.046, 47.90348)
  g.applyMatrix4(
    new T.Matrix4()
      .makeRotationY(ALEX.angle + PI / 2)
      .scale(new T.Vector3(0.98927, 1, 1))
      .setPosition(x, base, z),
  )
  return g
}
