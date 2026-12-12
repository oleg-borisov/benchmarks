// Two mapped shelters, one photographed architectural profile. No render of
// the unconfirmed Autodrome. Extents and blind spots: docs/garden-capture.md.
import * as T from 'three'

const ids = ['w1133013132', 'w1133013133']
const tau = 2 * Math.PI
const source = {
  url: 'https://commons.wikimedia.org/wiki/File:Беседка2.jpg',
  author: 'NatalieLezhe',
  license: 'CC BY-SA 4.0',
  role: 'texture',
}
const secondView = {
  url: 'https://www.youtube.com/watch?v=KKi7s1abE1w',
  author: 'Природа и культура, кадр обложки',
  license: 'Сверка формы, изображение не распространяется',
  role: 'validation',
}
const control = {
  url: 'https://commons.wikimedia.org/wiki/File:Oryol,_city_park,_view_from_the_embankment.jpg',
  author: 'Владимир Бруман',
  license: 'CC BY-SA 3.0',
  role: 'validation',
}
function record(id, i) {
  return {
    id,
    name: 'Городской парк · ' + (i ? 'юго-западная' : 'северо-восточная') + ' ротонда',
    sources: [
      source,
      control,
      secondView,
      {
        url: 'https://www.openstreetmap.org/way/' + id.slice(1),
        author: 'OpenStreetMap contributors',
        license: 'ODbL 1.0',
        role: 'geometry',
      },
    ],
    observed: [
      'Круглый навес на бровке у Оки, положение и диаметр по отдельному контуру OSM.',
      'Общий тип двух павильонов сверён по двум видам на обложке видео.',
      'На снимке парка 2016 года: белые колонны, дробный карниз, лепные гирлянды, балясины и серая кровля с фальцами.',
    ],
    inferred: [
      'У снимка нет координат конкретной беседки. Для двух равных контуров использован один профиль.',
      'Шесть опор, высоты, разворот, шаг фальцев и тыльный парапет оценены по пропорциям и симметрии.',
    ],
    missing: [
      'Не проверены различия между двумя павильонами, их интерьер, отделка после 2016 года и профиль склона.',
    ],
  }
}

// Trace a surface of revolution through measured ledges. Image coordinates
// refer to the unmodified 960 x 540 Commons thumbnail, origin at top left.
// A row is [height, radius, image Y, source half-width, light multiplier].
function pavilion(material, radius, quality) {
  const p = [],
    uv = [],
    rgb = [],
    index = []
  const detail = quality === 'low' ? 1 : 2
  function vertex(x, y, z, u, v, light) {
    p.push(x, y, z)
    uv.push(u / 960, 1 - v / 540)
    rgb.push(light, light, light)
    return p.length / 3 - 1
  }
  function section(rows, x = 0, z = 0, cx = 200, steps = 24 * detail, begin = 0, end = tau, arc = false) {
    for (const [j, [height, r, py, spread, l = 1]] of rows.entries()) {
      for (let k = 0; k <= steps; k++) {
        const angle = begin + ((end - begin) * k) / steps
        const c = Math.cos(angle),
          s = Math.sin(angle)
        const i = vertex(
          x + r * c,
          height,
          z + r * s,
          cx + spread * (arc ? (2 * k) / steps - 1 : c),
          py,
          l * (0.93 + 0.07 * c),
        )
        if (k && j) {
          const a = i - steps - 1
          index.push(a - 1, a, i, a - 1, i, i - 1)
        }
      }
    }
  }
  function cap(y, r, cx, py, shade, steps = 24 * detail) {
    const center = vertex(0, y, 0, cx, py, shade)
    for (let k = 0; k <= steps; k++) {
      const a = (tau * k) / steps,
        c = Math.cos(a),
        s = Math.sin(a)
      const i = vertex(r * c, y, r * s, cx + 5 * c, py + 3 * s, shade)
      if (k) index.push(center, i - 1, i)
    }
  }

  const col = radius - 0.705,
    shaft = 0.358
  section([
    [-0.75, radius - 0.16, 415, 22, 0.58],
    [0.095, radius - 0.16, 413, 22, 0.69],
    [0.14, radius - 0.21, 411, 22, 0.8],
  ])
  cap(0.14, radius - 0.21, 198, 397, 0.73)
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6,
      x = col * Math.cos(a),
      z = col * Math.sin(a)
    section(
      [
        [0.122, 0.4, 416, 10, 0.75],
        [0.218, 0.4, 413, 10, 0.88],
        [0.245, shaft, 410, 9],
        [4.16, 0.332, 284, 9],
        [4.19, 0.348, 282, 10],
        [4.24, 0.348, 281, 10],
        [4.255, 0.333, 280, 10, 0.77],
        [4.28, 0.362, 279, 10],
        [4.31, 0.362, 278, 10],
        [4.34, 0.432, 276, 12],
        [4.46, 0.432, 272, 12],
        [4.49, 0.447, 271, 12],
      ],
      x,
      z,
      153,
      detail === 1 ? 8 : 12,
    )
    // Each bay follows the arched frieze visible at x=165..250.
    section(
      [
        [4.47, radius - 0.32, 269, 41, 0.85],
        [4.54, radius - 0.32, 267, 41],
        [4.565, radius - 0.355, 266, 41],
        [5.26, radius - 0.355, 245, 41],
        [5.3, radius - 0.23, 243, 40, 0.84],
        [5.39, radius - 0.21, 241, 40],
        [5.45, radius - 0.05, 237, 40, 0.88],
        [5.53, radius - 0.05, 235, 40],
        [5.57, radius, 232, 40],
        [5.63, radius, 229, 40],
        [5.67, radius - 0.18, 225, 40],
      ],
      0,
      0,
      208,
      4 * detail,
      a,
      a + tau / 6,
      true,
    )
  }
  cap(4.47, radius - 0.32, 211, 247, 0.47)

  // Solid rear parapet, with a much lighter balustrade on the lawn side.
  section(
    [
      [0.13, col + 0.1, 403, 20],
      [0.99, col + 0.1, 381, 20],
      [1.04, col + 0.13, 380, 20],
      [1.11, col + 0.13, 379, 20],
      [1.11, col - 0.13, 379, 20],
      [0.13, col - 0.13, 403, 20],
    ],
    0,
    0,
    195,
    12 * detail,
    Math.PI,
    tau,
    true,
  )
  const za = col * Math.sqrt(0.75),
    run = col / 2
  const sill = [
    [0.137, 0.085, 417],
    [0.205, 0.085, 415],
    [0.22, 0.065, 414],
    [0.284, 0.059, 413],
    [0.344, 0.1, 410],
    [0.419, 0.1, 408],
    [0.46, 0.072, 406],
    [0.756, 0.043, 397],
    [0.805, 0.078, 396],
    [0.87, 0.078, 395],
  ]
  for (let i = -2; i <= 2; i++) {
    section(
      sill.map(([h, r, v]) => [h, r, v, 2.1]),
      i * 0.392,
      za,
      201,
      6 * detail,
    )
  }
  const rail = [
    [-0.12, 0.842, 394],
    [0.12, 0.842, 394],
    [0.12, 0.894, 393],
    [0.146, 0.925, 392],
    [0.146, 1.032, 388],
    [-0.146, 1.032, 388],
    [-0.146, 0.925, 392],
    [-0.12, 0.894, 393],
    [-0.12, 0.842, 394],
  ]
  for (let j = 0; j < rail.length; j++) {
    const [dz, y, py] = rail[j]
    const k = vertex(-run, y, za + dz, 166, py, 0.98)
    vertex(run, y, za + dz, 237, py, 1)
    if (j) index.push(k - 2, k - 1, k, k, k - 1, k + 1)
  }

  // Standing seam panels. Raised edges and changes of pitch are actual
  // profile vertices. Only a clear wedge of the roof is sampled.
  const panels = 16
  for (let i = 0; i < panels; i++) {
    const a = (i * tau) / panels,
      b = ((i + 1) * tau) / panels
    const roof = [
      [0.09, 7.07, 191, 217, 1],
      [1.33, 6.6, 203, 225, 4],
      [2.67, 5.91, 217, 242, 10],
      [radius - 0.18, 5.67, 225, 246, 13],
    ]
    for (const [j, [r, y, v, u, w]] of roof.entries()) {
      for (const [k, f] of [0, 0.054, 0.946, 1].entries()) {
        const t = a + f * (b - a),
          rib = k === 0 || k === 3
        const h = vertex(
          r * Math.cos(t),
          y + (rib || j === 0 ? 0.03 : 0),
          r * Math.sin(t),
          u + w * (f * 2 - 1),
          v,
          rib ? 0.48 : 1,
        )
        if (k && j) index.push(h - 5, h - 4, h, h - 5, h, h - 1)
      }
    }
  }
  cap(7.1, 0.09, 218, 191, 0.8, panels)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return new T.Mesh(geo, material)
}

export async function build({ map, land, baseURL = './garden-capture/', quality = 'balanced' }) {
  const group = new T.Group(),
    coverage = [],
    replaces = []
  group.name = 'Городской парк и дом на Тургенева'
  group.userData.circles = []
  const load = async (file) =>
    typeof document === 'undefined'
      ? null
      : new T.TextureLoader().loadAsync(new URL(file, new URL(baseURL, document.baseURI)).href)
  const [sourceMap, wallMap] = await Promise.all([load('rotunda-2016.jpg'), load('turgeneva-2023.jpg')])
  if (wallMap) {
    wallMap.colorSpace = T.SRGBColorSpace
    wallMap.anisotropy = 6
  }
  if (sourceMap) {
    sourceMap.colorSpace = T.SRGBColorSpace
    sourceMap.anisotropy = 4
  }
  const material = new T.MeshBasicMaterial({
    map: sourceMap,
    side: T.DoubleSide,
    vertexColors: true,
    toneMapped: false,
  })
  const marks = ids.map((id) => {
    const row = map.buildings.find((b) => b.id === id)
    const p = row.p,
      n = p.length
    const sx = p.reduce((s, t) => s + t[0], 0) / n,
      sz = p.reduce((s, t) => s + t[1], 0) / n
    const radius = p.reduce((s, t) => s + Math.hypot(t[0] - sx, t[1] - sz), 0) / n
    return { sx, sz, radius }
  })
  // Radius is taken from each 19-point survey ring. Positive local Z faces
  // the lawn, perpendicular to the line between the two viewing platforms.
  const yaw = Math.atan2(marks[0].sz - marks[1].sz, marks[1].sx - marks[0].sx)
  for (const [i, id] of ids.entries()) {
    const { sx, sz, radius } = marks[i]
    const shell = pavilion(material, radius, quality)
    shell.name = id
    shell.position.set(sx, land.ground(sx, sz), sz)
    shell.rotation.y = yaw
    group.add(shell)
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6 - yaw
      group.userData.circles.push([
        sx + (radius - 0.705) * Math.cos(a),
        sz + (radius - 0.705) * Math.sin(a),
        0.395,
      ])
    }
    coverage.push(record(id, i))
    replaces.push(id)
  }
  const wall = new T.MeshBasicMaterial({
    map: wallMap,
    side: T.DoubleSide,
    vertexColors: true,
    toneMapped: false,
  })
  group.add(
    avenue(
      map.buildings.find((b) => b.id === avenueID),
      land,
      wall,
    ),
  )
  replaces.push(avenueID)
  coverage.push(avenueRecord)
  return { group, coverage, replaces }
}
const avenueID = 'w115951053'
const avenueRecord = {
  id: avenueID,
  name: 'Тургенева, 4 · Георгиевский переулок',
  sources: [
    {
      url: 'https://commons.wikimedia.org/wiki/File:Орёл,_Тургенева,_4.jpg',
      author: 'Sviraman',
      license: 'CC BY-SA 4.0',
      role: 'texture',
    },
    {
      url: 'https://www.openstreetmap.org/way/115951053',
      author: 'OpenStreetMap contributors',
      license: 'ODbL 1.0',
      role: 'geometry',
    },
  ],
  observed: [
    'Кадр 12.07.2023: охристая штукатурка, белые угловые лопатки, два видимых яруса окон, вывески и серый скат кровли.',
    'Основной фасад и западный торец совмещены с двумя смежными рёбрами; на плане сохранены оба крыла и выемка двора.',
  ],
  inferred: [
    'Высота до карниза 7,45 м, глубина проёмов, положение конька, размеры труб и цоколя получены по пропорциям, не обмерены.',
    'Тег OSM указывает три этажа. Над видимыми двумя не добавлен третий ряд окон.',
  ],
  missing: [
    'Тыльные стены и дальняя часть кровли не сняты. Деревья перед фасадом и провода частично остались в снимке; за ними не дорисованы окна.',
  ],
}

// Perspective correction for two measured planes, in a 960 × 504 reference
// frame (the shipped image is double size). See the four controls per plane
// in the survey notes; these are not the pose of a calibrated stereo pair.
function project(x, y, side = false) {
  const h = side
    ? [6.07334, -2.041269, 63.198737, -11.179354, -30.111223, 390.03436, -0.03664283, -0.01268511]
    : [46.718752, 1.513326, 179, 11.317535, -42.544108, 433, 0.03303972, 0.00610243]
  const d = h[6] * x + h[7] * y + 1
  return [(h[0] * x + h[1] * y + h[2]) / d, (h[3] * x + h[4] * y + h[5]) / d]
}
function avenue(b, land, material) {
  const p = [],
    uv = [],
    rgb = [],
    index = []
  const [x0, z0] = b.p[1],
    [ex, ez] = b.p[2]
  const yaw = Math.atan2(z0 - ez, ex - x0)
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const ring = b.p.map(([x, z]) => [(x - x0) * c - (z - z0) * s, (x - x0) * s + (z - z0) * c])
  const width = ring[2][0],
    depth = -ring[0][1]
  function quad(corners, pixels, shade = 1) {
    const k = p.length / 3
    for (let i = 0; i < 4; i++) {
      p.push(...corners[i])
      uv.push(pixels[i][0] / 960, 1 - pixels[i][1] / 504)
      rgb.push(shade, shade, shade)
    }
    index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  const fill = (u, v, w = 4, h = 6) => [
    [u, v],
    [u + w, v],
    [u + w, v + h],
    [u, v + h],
  ]
  // Each observed aperture is set into (not overlaid onto) the photo surface.
  // Reveals take the adjoining edge pixels rather than a synthetic frame.
  function plane(a, b, y0, y1, z = 0, isSide = false, shade = 1) {
    if (b <= a || y1 <= y0) return
    const nearFloor = (x) => (isSide ? 0.16 * (1 - x / depth) : (-0.56 * x) / width)
    const at = (x, y) => (isSide ? [0, y, x - depth] : [x, y, z])
    const tex = (x, y) => project(x, Math.max(nearFloor(x) + 0.015, y), isSide)
    const steps = Math.max(1, Math.ceil((b - a) / 1.4))
    for (let j = 0; j < steps; j++) {
      const left = a + ((b - a) * j) / steps,
        right = a + ((b - a) * (j + 1)) / steps
      // Split off the below-ground skirt. Merely clamping UVs at its
      // lower edge would vertically stretch the wall between openings.
      const l0 = y0 < -0.58 ? nearFloor(left) : y0,
        r0 = y0 < -0.58 ? nearFloor(right) : y0
      if (y0 < -0.58)
        quad(
          [at(left, l0), at(right, r0), at(right, y0), at(left, y0)],
          [tex(left, l0), tex(right, r0), tex(right, r0), tex(left, l0)],
          0.74,
        )
      const xys = [
        [left, y1],
        [right, y1],
        [right, r0],
        [left, l0],
      ]
      quad(
        xys.map(([x, y]) => at(x, y)),
        xys.map(([x, y]) => tex(x, y)),
        shade,
      )
    }
  }
  function strip(a, b, y0, y1, z0, z1, shade) {
    const steps = Math.ceil((b - a) / 1.4)
    for (let j = 0; j < steps; j++) {
      const l = a + ((b - a) * j) / steps,
        r = a + ((b - a) * (j + 1)) / steps
      quad(
        [
          [l, y0, z0],
          [r, y0, z0],
          [r, y1, z1],
          [l, y1, z1],
        ],
        [project(l, y0), project(r, y0), project(r, y1), project(l, y1)],
        shade,
      )
    }
  }
  function jamb(x, y0, y1, z, shade) {
    const bot = project(x, y0),
      top = project(x, y1)
    quad(
      [
        [x, y0, 0],
        [x, y0, z],
        [x, y1, z],
        [x, y1, 0],
      ],
      [bot, bot, top, top],
      shade,
    )
  }
  function relief(a, b, y0, y1, z) {
    plane(a, b, y0, y1, z)
    strip(a, b, y0, y0, 0, z, 0.54)
    strip(a, b, y1, y1, 0, z, 0.92)
    jamb(a, y0, y1, z, 0.69)
    jamb(b, y0, y1, z, 0.78)
  }
  function band(bottom, top, openings) {
    let last = 0
    for (const [x, w, low, high, d] of openings) {
      const a = x - w / 2,
        b = x + w / 2
      plane(last, a, bottom, top)
      plane(a, b, bottom, low)
      relief(a, b, low, high, -d)
      plane(a, b, high, top)
      last = b
    }
    plane(last, width, bottom, top)
  }
  // Only directly legible openings are inset; foliage stays on the base plane.
  band(-0.84, 3.54, [
    [2.19, 1.02, 0.04, 2.4, 0.15],
    [4.71, 1, 0.29, 2.38, 0.13],
    [7.28, 1, 0.32, 2.37, 0.13],
    [9.6, 0.76, 0.17, 2.39, 0.16],
    [12.25, 0.98, 0.69, 2.44, 0.14],
    [14.5, 0.88, -0.03, 2.13, 0.14],
    [20.4, 1.31, 0.13, 2.45, 0.18],
    [23.25, 1.3, 0.15, 2.46, 0.17],
    [32.6, 1.1, 0.56, 2.36, 0.1],
    [35.4, 1.08, -0.03, 2.42, 0.15],
    [38.1, 1.02, 0.66, 2.46, 0.11],
    [40.6, 0.94, 0.64, 2.43, 0.11],
  ])
  const upper = [2.09, 4.76, 7.36, 9.82, 12.31, 14.7, 17.26, 20.32, 26.5, 30.26, 32.23, 34.49]
  band(
    3.54,
    7.45,
    upper.map((x) => [x, 1.05, 4.36, 6.065, 0.125]),
  )
  for (const x of upper) relief(x - 0.64, x + 0.64, 4.27, 4.355, 0.118)
  plane(0, depth, -0.84, 7.45, 0, true)
  relief(0.56, 8.52, 2.59, 3.46, 0.127)
  relief(13.55, 18.57, 2.5, 3.39, 0.151)
  for (const [a, b] of [
    [0, 0.78],
    [width - 1.08, width],
  ])
    relief(a, b, -0.59, 7.15, 0.048)
  for (const [low, high, out] of [
    [3.569, 3.707, 0.088],
    [6.76, 6.828, 0.063],
    [6.98, 7.12, 0.118],
    [7.15, 7.33, 0.217],
    [7.355, 7.45, 0.308],
  ])
    relief(0, width, low, high, out)
  // Rear wing: a single unornamented substrate, not an invented third storey.
  for (let i = 2; i < ring.length; i++) {
    const [x, z] = ring[i],
      [u, v] = ring[(i + 1) % ring.length]
    quad(
      [
        [x, 7.45, z],
        [u, 7.45, v],
        [u, -0.84, v],
        [x, -0.84, z],
      ],
      fill(210, 179, 19, 38),
      0.72,
    )
  }
  const metal = fill(339, 120, 23, 5)
  const lead = fill(154, 270, 5, 4)
  const hip = 3.12
  const profile = [
    [0, 7.45, 0.31],
    [hip, 8.59, -4.58],
    [0, 7.45, -depth],
  ]
  for (let i = 0; i < 2; i++) {
    const a = profile[i],
      b = profile[i + 1]
    quad([a, b, [width - b[0], b[1], b[2]], [width - a[0], a[1], a[2]]], metal, i ? 0.67 : 1.04)
  }
  for (const x of [0, width]) {
    const k = p.length / 3
    for (const [offset, y, z] of profile) {
      p.push(x ? width - offset : offset, y, z)
      uv.push(355 / 960, 1 - 123 / 504)
      rgb.push(0.78, 0.78, 0.78)
    }
    index.push(k, k + 1, k + 2)
  }
  for (const [l, r, front, back] of [
    [ring[7][0], width, -depth, ring[6][1]],
    [ring[4][0], width, ring[5][1], ring[3][1]],
  ])
    quad(
      [
        [l, 7.45, front],
        [r, 7.45, front],
        [r, 7.45, back],
        [l, 7.45, back],
      ],
      metal,
      0.83,
    )
  // Position the visible stacks by intersecting the ridge line with their
  // bearings. No roof equipment is added on the unphotographed return.
  for (const [x, w, h] of [
    [5.34, 0.77, 1.23],
    [10.39, 0.73, 1.08],
    [18.53, 0.81, 1.14],
    [23.6, 0.73, 1.13],
    [33.5, 0.71, 1.05],
  ]) {
    const top = 8.59 + h
    const poly = [
      [x - w / 2, -4.28],
      [x + w / 2, -4.28],
      [x + w / 2, -4.88],
      [x - w / 2, -4.88],
    ]
    for (let j = 0; j < 4; j++) {
      const [a, b] = poly[j],
        [c, d] = poly[(j + 1) % 4]
      quad(
        [
          [a, top, b],
          [c, top, d],
          [c, 8.395, d],
          [a, 8.395, b],
        ],
        [
          [288, 68],
          [303, 68],
          [303, 104],
          [288, 104],
        ],
        j === 0 ? 1 : 0.73,
      )
    }
    quad(
      poly.map(([u, v]) => [u, top, v]),
      lead,
      0.53,
    )
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, material)
  mesh.name = avenueID
  mesh.position.set(x0, land.ground(x0, z0), z0)
  mesh.rotation.y = yaw
  return mesh
}
