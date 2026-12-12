// River bank, guest-side buildings and the inner courtyard, in metres in the
// photogrammetric frame: +X along the main elevation, +Y up, +Z to the Orlik.
// The world alignment is independent of the solved camera rotations. See
// docs/bank-capture.md for residuals, blind spots and photographic licences.
import * as T from 'three'
import { buildEmbankment } from '../embankment.js'
import rig from './bank-rig.json' with { type: 'json' }
import sources from './bank-sources.json' with { type: 'json' }

export const ids = ['w1212664645', 'w1212664646', 'w1212659985', 'w102396786']
import { anchor, co, si, toRiver, fromRiver } from '../riverFrame.js'
export { toRiver, fromRiver }
const refs = (names) => names.map((key) => ({ key, ...sources[key] }))
const all = Object.keys(sources).filter((k) => k !== 'guest')
export const coverage = [
  {
    id: 'w640325528',
    name: 'Правый Берег реки Орлик · склон и тротуар у банка',
    sources: [
      ...refs(['rr-look', 'bc21', 'bc14']),
      {
        url: 'https://www.orel-gov.ru/doc/64364',
        author: 'Правительство Орловской области, постановление № 469 от 16.08.2022, приложение 1',
        license: 'Числовые описания границ',
        role: 'geometry',
      },
    ],
    observed: [
      'Линия уреза и граница ОЗ-2/ЗОЛ в плане',
      'Фрагменты дерна, облицовки подпорной стенки и нижнего пояса ограды',
    ],
    inferred: [
      'Относительные высоты и переход к DSM',
      'Микрорельеф дерна по яркости фотоматериала, не обмер',
      'Размеры ограды, скрытые зоны, лестничные ступени',
    ],
    missing: ['Нивелирные отметки, участки вне видимости с моста'],
  },
  {
    id: 'w640329156',
    name: 'Левый Берег реки Орлик · нижняя дорожка',
    sources: refs(['rr-look', 'bc21']),
    observed: [
      'Граница воды и дорожка без ограды у реки',
      'Разность уровней нижней и верхней дорожек на фото',
    ],
    inferred: ['Ширина дорожек, отметки ступеней и уклон откоса'],
    missing: ['Отметки из топоплана, навесы крон'],
  },

  {
    id: ids[0],
    name: 'Орловский коммерческий банк · речной корпус и двор',
    sources: refs(all),
    observed: [
      'Фронт и правое крыло с частичной стереоглубиной',
      'Шатры, кровля, ризалиты, ворота и флигель по видимым рёбрам',
      'Верх дворового корпуса',
    ],
    inferred: [
      'Кровля со стороны двора и боковые окна флигеля за деревьями',
      'Закрытые деревьями проёмы и отливы, детали ворот и решёток',
      'Чистые участки кровель на разных скатах без повторной проекции слуховых окон',
      'Связи с задним корпусом и земляное основание',
    ],
    missing: ['Съёмка двора в круг', 'Интерьеры и невидимые стены'],
  },
  {
    id: ids[1],
    name: 'Банк · корпус по Гостиной',
    sources: refs(['bc14', 'bc11', 'bc20', 'bc26']),
    observed: ['Шатёр и конёк, видимые с моста'],
    inferred: ['Объём по контуру и высоте видимой кровли'],
    missing: ['Главный фасад к Гостиной и застройка внутри двора'],
  },
  {
    id: ids[2],
    name: 'Правый Берег реки Орлик, 26',
    sources: refs(['rr-look', 'bc19', 'bc14', 'bc31']),
    observed: ['Речная сторона и угловая грань', 'Угол карниза, ряды окон, два фронтона со слуховыми окнами'],
    inferred: [
      'Скаты, примыкания и глубина ризалитов',
      'Повтор открытых оконных секций вместо закрытых деревом, портал и цоколь',
    ],
    missing: ['Задний фасад и зоны за листвой'],
  },
  {
    id: ids[3],
    name: 'Улица Гагарина, 2',
    sources: refs(['guest', 'rr-look']),
    observed: ['Два верхних этажа с угла', 'Колонны, портик и разрыв карниза'],
    inferred: ['Завершения и высота дальнего крыла'],
    missing: ['Низ за строительным ограждением', 'Двор'],
  },
]
export const stereo = Object.fromEntries(
  Object.entries(rig.depth).map(([k, { cols, rows, valid, samples, active }]) => [
    k,
    { cols, rows, valid, samples, active },
  ]),
)
const linear = (a, b, t) => a + (b - a) * t
const blend = (a, b, t) => a.map((v, i) => linear(v, b[i], t))
const clamp = (x) => Math.min(1, Math.max(0, x))

// COLMAP SIMPLE_RADIAL. Points sent to this function are on the final 3D
// surface, not on the original reference plane. Thus view changes do not
// reproject the textures or turn whole façades to face the camera.
export function project(key, [x, y, z]) {
  const {
    R,
    t,
    lens: [f, cx, cy, k],
    crop: [x0, y0, w, h],
  } = rig.cameras[key]
  x -= t[0]
  y -= t[1]
  z -= t[2]
  const depth = R[6] * x + R[7] * y + R[8] * z
  const a = (R[0] * x + R[1] * y + R[2] * z) / depth,
    b = (R[3] * x + R[4] * y + R[5] * z) / depth
  const s = f * (1 + k * (a * a + b * b))
  return [(cx + a * s - x0) / w, 1 - (cy + b * s - y0) / h]
}

// Each material is one indexed batch. Inferred planes are separate by
// construction; no unseen side is "recovered" by copying its opposite wall.
class Survey {
  batches = new Map()
  batch(key) {
    const id = typeof key === 'string' ? key : 'inferred'
    if (!this.batches.has(id)) this.batches.set(id, { xyz: [], uv: [], rgb: [], idx: [], low: [] })
    return this.batches.get(id)
  }
  grid(key, n, m, point, shade = 1, explicit = null, tint = null) {
    const B = this.batch(key),
      off = B.xyz.length / 3,
      base = new T.Color(typeof key === 'number' ? key : 0xffffff)
    const stride = n >= 60 && m > 8 ? 3 : 1
    // Preserve the exact outside contour; only thin the regular interior.
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          v = j / m,
          p = point(u, v, i, j)
        const [a, b] = explicit ? explicit(u, v) : typeof key === 'string' ? project(key, p) : [0, 0]
        const q = typeof shade === 'function' ? shade(u, v, p) : shade
        const gain =
          tint ??
          (key === 'bc10' ? [1.1, 0.94, 0.86] : key === 'bc21' && n === 99 ? [1.08, 0.91, 0.86] : [1, 1, 1])
        B.xyz.push(...p)
        B.uv.push(clamp(a), clamp(b))
        B.rgb.push(base.r * q * gain[0], base.g * q * gain[1], base.b * q * gain[2])
        if (i && j) {
          const t = off + j * (n + 1) + i
          B.idx.push(t - n - 2, t - n - 1, t, t - n - 2, t, t - 1)
        }
        if (i && j && (i % stride === 0 || i === n) && (j % stride === 0 || j === m)) {
          const t = off + j * (n + 1) + i,
            di = i % stride || stride,
            dj = (j % stride || stride) * (n + 1)
          B.low.push(t - dj - di, t - dj, t, t - dj - di, t, t - di)
        }
      }
  }
  quad(k, a, b, c, d, shade = 1, n = 1, m = 1) {
    this.grid(k, n, m, (u, v) => blend(blend(a, b, u), blend(d, c, u), v), shade)
  }
  front(k, x, X, y, Y, z, shade = 1) {
    this.quad(
      k,
      [x, y, z],
      [X, y, z],
      [X, Y, z],
      [x, Y, z],
      shade,
      Math.max(1, Math.ceil((X - x) / 2)),
      Math.max(1, Math.ceil((Y - y) / 3)),
    )
  }
  side(k, x, y, Y, z, Z, shade = 1) {
    this.quad(
      k,
      [x, y, Z],
      [x, y, z],
      [x, Y, z],
      [x, Y, Z],
      shade,
      Math.max(1, Math.ceil((Z - z) / 2)),
      Math.max(1, Math.ceil((Y - y) / 3)),
    )
  }
  // Four-sided roofs, sills, setbacks and closed (unsurveyed) solids.
  ring(x, X, z, Z, y) {
    return [
      [x, y, Z],
      [X, y, Z],
      [X, y, z],
      [x, y, z],
    ]
  }
  volume(x, X, z, Z, y, Y, keys, top = 0x594b49, upper = null) {
    const a = this.ring(x, X, z, Z, y),
      b = this.ring(...(upper || [x, X, z, Z]), Y)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4,
        k = Array.isArray(keys) ? keys[i] : keys
      if (k == null) continue
      const n = typeof k === 'string' ? Math.ceil(Math.abs(i % 2 ? Z - z : X - x) / 1.35) : 1
      this.quad(
        k,
        a[i],
        a[j],
        b[j],
        b[i],
        typeof k === 'string' ? 1 : [1, 0.8, 0.67, 0.86][i],
        n,
        typeof k === 'string' ? Math.max(1, Math.ceil((Y - y) / 1.8)) : 1,
      )
    }
    if (top != null) this.quad(top, ...b)
  }
  // A silhouette is triangulated rather than using transparency or a cutout.
  profile(key, xy, placement, shade = 1, explicit = null) {
    const poly = xy.map(([x, y]) => new T.Vector2(x, y)),
      B = this.batch(key),
      off = B.xyz.length / 3
    for (const [x, y] of xy) {
      const p = placement(x, y),
        c = new T.Color(typeof key === 'number' ? key : 0xffffff)
      const [u, v] = explicit ? explicit(x, y) : typeof key === 'string' ? project(key, p) : [0, 0]
      B.xyz.push(...p)
      B.uv.push(clamp(u), clamp(v))
      B.rgb.push(c.r * shade, c.g * shade, c.b * shade)
    }
    for (const abc of T.ShapeUtils.triangulateShape(poly, []))
      for (const ix of [B.idx, B.low]) ix.push(...abc.map((i) => off + i))
  }
  rod(x, z, y, h, r, shade = 0x493d35, top = r) {
    this.grid(
      shade,
      8,
      1,
      (u, v) => [
        x + Math.sin(2 * Math.PI * u) * linear(r, top, v),
        y + h * v,
        z + Math.cos(2 * Math.PI * u) * linear(r, top, v),
      ],
      (u) => 0.76 + 0.22 * Math.sin(2 * Math.PI * u),
    )
  }
  async meshes(baseURL) {
    const root = new T.Group(),
      loader = typeof document === 'undefined' ? null : new T.TextureLoader()
    await Promise.all(
      Array.from(this.batches, async ([key, B]) => {
        const g = new T.BufferGeometry()
        for (const [name, v, n] of [
          ['position', B.xyz, 3],
          ['uv', B.uv, 2],
          ['color', B.rgb, 3],
        ])
          g.setAttribute(name, new T.Float32BufferAttribute(v, n))
        g.setIndex(B.idx)
        if (B.low.length < B.idx.length) {
          g.userData.high = g.index
          g.userData.low = new T.BufferAttribute(new g.index.array.constructor(B.low), 1)
        }
        g.computeBoundingSphere()
        let map = null
        if (key !== 'inferred' && loader) {
          map = await loader.loadAsync(baseURL + key + '.webp')
          map.colorSpace = T.SRGBColorSpace
          map.anisotropy = 4
        }
        const material = new T.MeshBasicMaterial({
          map,
          vertexColors: true,
          side: T.DoubleSide,
          toneMapped: false,
        })
        const mesh = new T.Mesh(g, material)
        mesh.name = 'Орлик / ' + key
        mesh.userData.survey = key
        root.add(mesh)
      }),
    )
    return root
  }
}
const red = 0x813c31,
  shaded = 0x65372f,
  tin = 0x626568,
  tile = 0x423e3e
// The camera ray at a steep roof's extremity can fall outside the roof
// on an adjacent sky pixel. Constrain these four corners to the observed
// silhouette; retain the multi-view solve for the actual surface geometry.
function roofFace(S, key, a, b, c, d, uv) {
  const [x, y, w, h] = rig.cameras[key].crop
  const control = uv.map(([u, v]) => [(u - x) / w, 1 - (v - y) / h])
  // Edge pixels on a WebP mip include sky. Stay just inside the measured
  // ridges, including the narrow chimneys, before trilinear filtering.
  for (const p of control) {
    p[0] = linear(p[0], uv.reduce((s, p) => s + (p[0] - x) / w, 0) / 4, 0.088)
    p[1] = linear(p[1], uv.reduce((s, p) => s + 1 - (p[1] - y) / h, 0) / 4, 0.093)
  }
  S.grid(
    key,
    8,
    12,
    (u, v) => blend(blend(a, b, u), blend(d, c, u), v),
    1,
    (u, v) => blend(blend(control[0], control[1], u), blend(control[3], control[2], u), v),
  )
}
function building(S) {
  const d = Object.fromEntries(
    Object.entries(rig.depth).map(([k, { displacement }]) => [
      k,
      new Int8Array(Uint8Array.from(atob(displacement), (x) => x.charCodeAt(0)).buffer),
    ]),
  )
  // Reconstruction support gets regularised into the surveyed plane at gaps.
  const field = (k, i, j) => d[k][j * stereo[k].cols + i] / 700
  function patch(k, key, rowStart, rowEnd, pt, shade = 1) {
    const { cols, rows } = stereo[k]
    S.grid(
      key,
      cols - 1,
      rowEnd - rowStart,
      (u, v, i, j) => pt(u, (rowStart + j) / (rows - 1), field(k, i, rowStart + j)),
      shade,
    )
  }
  const front = (u, v, d) => [linear(10.23, 34.25, u), linear(0.32, 12.95, v), d]
  patch('front', 'bc10', 0, 45, front, 1.055)
  patch('front', 'bc20', 45, 46, front, 1.04)
  patch('front', 'bc20', 46, 79, front, 1.04)
  // The oblique side is too foreshortened to magnify raw per-vertex
  // offsets in texture space. Use the reference plane for its UVs.
  S.grid(
    'bc21',
    99,
    54,
    (u, v, i, j) => [34.49 + field('side', i, j) * 0.62, linear(0.85, 12.1, v), linear(-21, -0.35, u)],
    0.74,
    (u, v) => project('bc21', [34.49, linear(0.85, 12.1, v), linear(-21, -0.35, u)]),
  )
  patch('rear', 'bc14', 0, 62, (u, v, d) => [linear(33.5, 48.04, u), linear(3.8, 14.46, v), -33.16 + d])
  S.front(0x592f2b, 10.23, 34.49, -2, -0.12, 0)
  S.front(0x592f2b, 10.23, 34.25, -0.12, 0.32, 0)
  S.side(shaded, 34.49, -1, 0.85, -21, -0.35)
  S.side('bc21', 34.49, 12.1, 12.95, -21, -0.35)
  S.side('bc21', 34.49, -0.1, 12.95, -0.35, 0)
  S.front('bc14', 34.25, 34.49, 0, 12.95, 0)
  S.volume(10.23, 34.49, -21, 0, -1.7, 12.94, [null, null, red, shaded], tin)
  // Stone ribbons, risalits and real balcony parapet projected on their own planes.
  for (const [y, h, r] of [
    [2.68, 0.17, 0.16],
    [7.54, 0.21, 0.23],
    [12.32, 0.19, 0.17],
    [12.73, 0.27, 0.39],
  ]) {
    const k = y >= 7.54 ? 'bc20' : 'bc14'
    S.volume(10.19, 34.56, -0.1, r, y, y + h, [k, k, null, shaded], red)
    S.volume(34.42, 34.49 + r, -21, 0.02, y, y + h, [k, 'bc21', shaded, null], red)
  }
  for (const x of [10.26, 16.75, 28.96, 33.92]) {
    const w = x === 33.92 ? 0.45 : 0.31
    S.volume(x, x + w, -0.12, 0.15, 2.77, 7.53, ['bc14', 'bc14', null, red], red)
    S.volume(x, x + w, -0.12, 0.17, 7.78, 12.7, ['bc20', 'bc20', null, red], red)
  }
  for (const [x, w] of [
    [12.08, 0.72],
    [13.62, 0.73],
    [15.18, 0.74],
    [17.95, 1.09],
    [20.7, 1.12],
    [23.25, 1.1],
    [25.83, 1.09],
    [28.33, 1.12],
    [30.99, 0.64],
    [31.9, 0.65],
  ]) {
    for (const [y, k] of [
      [8.39, 'bc20'],
      [3.79, 'bc14'],
    ]) {
      if (y < 5 && x > 30) continue
      S.volume(
        x - w * 0.5 - 0.1,
        x + w * 0.5 + 0.1,
        -0.05,
        0.17,
        y - 0.045,
        y + 0.05,
        [k, k, shaded, red],
        red,
      )
    }
  }
  S.volume(20.62, 25.25, 0.04, 1.16, 7.55, 7.77, ['bc20', 'bc20', shaded, shaded], 0x592e2c)
  for (let i = 0; i <= 27; i++) S.rod(20.65 + (4.54 * i) / 27, 1.14, 7.77, 0.91, i % 9 === 0 ? 0.04 : 0.016)
  S.volume(20.6, 25.28, 1.1, 1.18, 8.64, 8.72, 0x44332f, 0x42342e)
  for (const x of [20.68, 25.17]) S.volume(x - 0.03, x + 0.03, 0.02, 1.13, 8.64, 8.72, 0x44332f, 0x42342e)
  // The curved entrance hood has a longitudinal vault, not a feature painted on glass.
  const arch = (t) => [
    31.05 + 2.03 * Math.sin(Math.PI * (t - 0.5)),
    3.66 + 2.31 * Math.sin(Math.PI * t) + 0.64 * Math.exp(-32 * Math.abs(t - 0.5)),
  ]
  S.grid('bc14', 30, 2, (u, v) => {
    const [x, y] = arch(u)
    return [x, y + 0.16 * v, 1.27]
  })
  S.grid(0x362927, 30, 1, (u, v) => [...arch(u), 0.14 + v * 1.13])
  for (const x of [29.04, 33.06]) S.rod(x, 1.23, 0.1, 3.8, 0.047)
  // The visible roof / split towers are triangulated from distinct photographed ridges.
  S.volume(10.14, 34.6, -21.24, 0.2, 12.94, 16.65, [null, null, tin, tin], tin, [13.9, 30.77, -13.1, -7.7])
  // The actual dormers below move independently of the sheets. Isolate
  // a clear run between them to avoid a second pair painted into the roof.
  const sheet = (f, t) =>
    blend(
      blend([10.14, 12.94, 0.2], [34.6, 12.94, 0.2], f),
      blend([13.9, 16.65, -7.7], [30.77, 16.65, -7.7], f),
      t,
    )
  for (let i = 0; i < 4; i++)
    roofFace(S, 'bc14', sheet(i / 4, 0), sheet((i + 1) / 4, 0), sheet((i + 1) / 4, 1), sheet(i / 4, 1), [
      [420, 312],
      [460, 312],
      [495, 252],
      [455, 252],
    ])
  // The return is very shallow from the bank camera. Use the clean upper
  // seam run of bc20, not the spire behind it or the shadows of dormers.
  const hip = (f, t) =>
    blend(
      blend([34.6, 12.94, 0.2], [34.6, 12.94, -21.24], f),
      blend([30.77, 16.65, -7.7], [30.77, 16.65, -13.1], f),
      t,
    )
  for (let i = 0; i < 3; i++)
    S.grid(
      'bc20',
      6,
      6,
      (u, v) => hip((i + u) / 3, v),
      0.53,
      (u, v) => [linear(942, 1112, u) / 3200, 1 - linear(464, 417, v) / 1570],
    )
  for (const [x, half, h, top] of [
    [13.72, 3.19, 20.05, 0.69],
    [31.4, 2.89, 20.52, 0.126],
  ]) {
    S.volume(x - half, x + half, -3.1 - half, -3.1 + half, 12.94, h, [null, null, tile, tile], tile, [
      x - top,
      x + top,
      -3.1 - top,
      -3.1 + top,
    ])
    const [a, b, c] = S.ring(x - half, x + half, -3.1 - half, -3.1 + half, 12.94),
      [d, e, f] = S.ring(x - top, x + top, -3.1 - top, -3.1 + top, h)
    roofFace(
      S,
      'bc14',
      a,
      b,
      e,
      d,
      x < 20
        ? [
            [235, 300],
            [305, 303],
            [302, 194],
            [287, 194],
          ]
        : [
            [590, 246],
            [616, 248],
            [611, 183],
            [610, 183],
          ],
    )
    roofFace(
      S,
      'bc14',
      b,
      c,
      f,
      e,
      x < 20
        ? [
            [306, 302],
            [334, 302],
            [307, 199],
            [304, 199],
          ]
        : [
            [616, 250],
            [633, 250],
            [613, 188],
            [611, 184],
          ],
    )
    S.volume(x - top - 0.16, x + top + 0.16, -3.26 - top, -2.94 + top, h - 0.09, h + 0.13, tile, tile)
  }
  for (const [x, h, H] of [
    [13.2, 20.02, 22.43],
    [14.5, 20.02, 22.57],
    [31.41, 20.51, 23.63],
  ]) {
    S.rod(x, -3.1, h, H - h, 0.04, 0x302b28, 0.017)
    for (const b of [0.08, 0.44, 0.84]) S.rod(x, -3.1, linear(h, H, b), 0.14, 0.083, tile, 0.055)
  }
  for (const y of [20.43, 20.94]) S.volume(13.13, 14.53, -3.15, -3.06, y, y + 0.044, tile, tile)
  for (let i = 0; i <= 5; i++) S.rod(13.2 + i * 0.26, -3.1, 20.43, 0.5, 0.022, tile)
  const crest = [
    [-1.71, 12.93],
    [-1.72, 13.61],
    [-1.5, 14.33],
    [-1.15, 14.81],
    [0, 15.92],
    [1.18, 14.8],
    [1.54, 14.29],
    [1.7, 13.58],
    [1.73, 12.93],
  ]
  for (const axis of [0, 1]) {
    const pt = (a, y, v) => (axis ? [34.49 - v, y, -3.06 - a] : [31.41 + a, y, 0.05 - v])
    S.profile('bc20', crest, (a, y) => pt(a, y, 0))
    for (let i = 1; i < crest.length; i++)
      S.quad(tile, pt(...crest[i - 1], 0), pt(...crest[i], 0), pt(...crest[i], 1.3), pt(...crest[i - 1], 1.3))
  }
  for (const x of [20.14, 25.9]) {
    const xy = [
      [-0.68, 13.68],
      [-0.65, 14.57],
      [0, 15.07],
      [0.65, 14.57],
      [0.68, 13.68],
    ]
    const center = x < 23 ? 398 : 505
    S.profile(
      'bc14',
      xy,
      (a, y) => [x + a, y, -1.64],
      1,
      (a, y) => [(center + 15 * a) / 1200, 1 - (299 - (y - 13.68) * 21) / 800],
    )
    for (let j = 1; j < xy.length; j++)
      S.quad(
        0x4b4343,
        [x + xy[j - 1][0], xy[j - 1][1], -1.64],
        [x + xy[j][0], xy[j][1], -1.64],
        [x + xy[j][0], xy[j][1], -4.9],
        [x + xy[j - 1][0], xy[j - 1][1], -4.9],
      )
  }
  for (const [x, y, w] of [
    [18.7, 17.1, 1.35],
    [20.26, 17.12, 1.3],
    [23.72, 17.56, 0.86],
    [28.37, 16.97, 0.91],
  ]) {
    S.volume(x, x + w, -9.6, -8.7, 16.08, y, ['bc14', 'bc14', red, red], tile)
    S.volume(x - 0.07, x + w + 0.07, -9.68, -8.62, y - 0.13, y + 0.03, tile, tile)
  }
}
function wings(S) {
  // Two deep gatehouses; the opening, archivolt and the solid piers are separate.
  for (const [x, X, h] of [
    [2.33, 7.89, 4.23],
    [38.28, 43.76, 4.52],
  ]) {
    const c = (x + X) / 2,
      w = (X - x) / 2,
      r = w * 0.61
    for (const [a, b] of [
      [x, c - r],
      [c + r, X],
    ])
      S.volume(a, b, -2.72, 0.03, -0.83, h, [0x9b4436, red, red, shaded], red)
    const arch = (t) => [c - r * Math.cos(Math.PI * t), 2.28 + 1.06 * Math.sin(Math.PI * t)]
    S.grid(0x9b4436, 22, 2, (u, v) => {
      const [a, b] = arch(u)
      return [a, linear(b, h, v), 0.03]
    })
    S.grid(shaded, 22, 1, (u, v) => [...arch(u), 0.03 - 2.75 * v])
    // The full gate projection carried a tree across the archivolt and a
    // stripe of grass on the doors. Keep only the clean metal inset in bc10.
    S.grid(
      'bc10',
      4,
      4,
      (u, v) => [linear(c - r, c + r, u), linear(-0.1, 3.38, v), -0.3],
      0.95,
      (u, v) => [linear(519, 562, u) / 757, 1 - linear(325, 294, v) / 423],
    )
    S.grid(
      0x71322b,
      22,
      1,
      (u, v) => {
        const [a, b] = arch(u)
        return [c + (a - c) * (1 + v * 0.21), b + v * 0.26 * Math.sin(Math.PI * u), 0.054]
      },
      (u, v) => 0.79 + 0.2 * v,
    )
    for (const sign of [-1, 1]) {
      const x = c + sign * (r + 0.18)
      S.volume(x - 0.18, x + 0.18, -0.13, 0.14, -0.27, 2.29, 0x88392d, shaded)
      S.volume(x - 0.22, x + 0.22, -0.14, 0.18, 2.18, 2.29, red, shaded)
    }
    S.volume(x - 0.04, X + 0.04, -0.3, 0.21, h - 0.09, h - 0.03, red, shaded)
    for (let i = 0; i < 5; i++) {
      const offset = linear(x + 0.15, X - 0.15, (i + 0.5) / 5),
        half = (X - x - 0.48) / 10
      const peak = [
        [-half, h - 0.05],
        [-half, h + 0.13],
        [0, h + 0.5],
        [half, h + 0.13],
        [half, h - 0.05],
      ]
      S.profile(0x8d3c2c, peak, (a, b) => [a + offset, b, 0.19])
      for (let j = 1; j < peak.length; j++) {
        const pt = (i, z) => [offset + peak[i][0], peak[i][1], z]
        S.quad(tile, pt(j - 1, 0.19), pt(j, 0.19), pt(j, -0.1), pt(j - 1, -0.1))
      }
    }
    S.volume(x - 0.12, X + 0.12, -2.87, 0.15, h - 0.05, 7.37, [null, tile, tile, tile], tile, [
      x + 0.91,
      X - 0.91,
      -2.07,
      -0.76,
    ])
    // The projected right slope would otherwise include the rear building.
    // Keep both knees inside the observed roofing, above the trees.
    roofFace(
      S,
      'bc14',
      [x - 0.12, h - 0.05, 0.15],
      [X + 0.12, h - 0.05, 0.15],
      [X - 0.91, 7.37, -0.76],
      [x + 0.91, 7.37, -0.76],
      [
        [80, 467],
        [154, 467],
        [144, 422],
        [94, 422],
      ],
    )
    for (const a of [x + 0.92, X - 0.94]) S.rod(a, -0.87, 7.31, 1.36, 0.055, tile, 0.018)
    for (const y of [7.4, 8.01]) S.volume(x + 0.9, X - 0.9, -0.9, -0.84, y, y + 0.05, tile, tile)
    for (let i = 0; i < 4; i++) {
      const m = linear(x + 0.92, X - 0.94, (i + 0.5) / 4)
      S.grid(0x37302f, 16, 1, (u, v) => [
        m + (0.4 + 0.035 * v) * Math.cos(2 * Math.PI * u),
        7.72 + (0.254 + 0.04 * v) * Math.sin(2 * Math.PI * u),
        -0.85,
      ])
    }
  }
  // Leafless 2012 elevation: rail infill and brick piers stand forward
  // of the gatehouses. Rails stop each side of the two arches.
  for (const [x, X, n] of [
    [0.05, 3.33, 1],
    [6.79, 39.31, 13],
    [42.73, 55.39, 5],
  ]) {
    const l = (X - x) / n
    for (let i = 0; i <= n; i++) {
      const a = x + l * i
      S.volume(a - 0.115, a + 0.115, 1.66, 1.93, -0.12, 1.93, 0x633930, 0x343331)
      S.volume(a - 0.142, a + 0.142, 1.63, 1.96, 1.87, 1.99, 0x413b36, 0x454239)
      S.rod(a, 1.79, 1.99, 0.18, 0.079, 0x40342e, 0.005)
      if (i === n) continue
      S.volume(a + 0.11, a + l - 0.11, 1.73, 1.87, -0.08, 0.32, shaded, 0x543b32)
      for (const h of [0.46, 1.56, 1.65])
        S.volume(a + 0.11, a + l - 0.11, 1.77, 1.81, h, h + 0.036, 0x3f3831, 0x403d37)
      for (let j = 1; j <= 14; j++) {
        const k = a + 0.073 + ((l - 0.146) * j) / 15
        S.quad(
          0x363836,
          [k - 0.014, 0.32, 1.79],
          [k + 0.014, 0.32, 1.79],
          [k + 0.014, 1.77, 1.79],
          [k - 0.014, 1.77, 1.79],
        )
      }
    }
  }
  S.volume(47.59, 55.42, -9.7, 0.14, -1.1, 7.11, ['bc14', null, shaded, red], tin)
  // The near end wall is occluded by foliage on the 2020 shot.
  // Preserve only the observed cornice and eaves; do not project the tree.
  S.side(0x75372d, 55.42, -1, 5.64, -9.7, 0.14)
  S.side(0x75372d, 55.42, 5.64, 7.11, -9.7, 0.14)
  for (const z of [-8.7, -8.16, -5.24, -4.7, -1.24]) {
    S.volume(55.42, 55.52, z, z + 0.23, 0.3, 6.91, shaded, red)
  }
  for (const z of [-7.88, -1.94]) {
    S.volume(55.42, 55.51, z, z + 0.71, 4.52, 6.51, 0x4c3a36, shaded)
    S.volume(55.52, 55.54, z + 0.04, z + 0.67, 4.64, 6.46, 0x322c2e, 0x322c2e)
    S.volume(55.54, 55.57, z + 0.33, z + 0.37, 4.64, 6.46, 0xb7af9c, 0x5b4743)
  }
  for (const y of [0.37, 2.24, 4.35, 6.91]) S.volume(55.39, 55.56, -9.76, 0.17, y, y + 0.12, shaded, red)
  S.volume(47.45, 55.53, -9.83, 0.24, 7.08, 9.12, ['bc14', null, tin, tin], tin, [51.18, 51.57, -7.17, -2.8])
  roofFace(
    S,
    'bc14',
    [55.53, 7.08, 0.24],
    [55.53, 7.08, -9.83],
    [51.57, 9.12, -7.17],
    [51.57, 9.12, -2.8],
    [
      [1032, 434],
      [1089, 434],
      [1029, 401],
      [1020, 401],
    ],
  )
  for (const [x, X] of [
    [0, 2.33],
    [7.89, 10.23],
    [34.49, 38.28],
    [43.76, 47.59],
  ])
    S.volume(x, X, -0.35, 0.04, -1, 1.85, ['bc14', red, red, red], tile)
  // The low courtyard link sits behind the eastern gate and below the
  // double arches, not on the red forward wall.
  S.volume(36.8, 41.8, -29, -20.3, -1, 9.41, [null, shaded, red, red], tin)
  roofFace(
    S,
    'bc11',
    [36.8, 3.8, -20.3],
    [41.8, 3.8, -20.3],
    [41.8, 9.41, -20.3],
    [36.8, 9.41, -20.3],
    [
      [1555, 1538],
      [1663, 1537],
      [1663, 1388],
      [1555, 1388],
    ],
  )
  S.front(shaded, 36.8, 41.8, -1, 3.8, -20.3)
  S.volume(41.8, 49.12, -29, -14.5, -1, 6.83, ['bc21', shaded, red, red], tin)
  S.volume(42.4, 49.4, -29.3, -14.35, 6.8, 7.37, tin, tin, [42.5, 49.2, -26, -17])
  // Rear wing. Only upper storeys have reliable multi-view correspondences.
  S.volume(30.89, 52.1, -44.18, -33.16, -2.5, 14.69, [null, red, red, red], tin)
  S.front(shaded, 30.89, 52.1, -1.72, 3.8, -33.16)
  S.front(shaded, 30.89, 33.5, 3.8, 8.51, -33.16)
  S.front('bc21', 30.89, 33.5, 8.51, 14.69, -33.16, 0.88)
  S.front(0x794139, 48.04, 52.1, 3.8, 8.42, -33.16)
  roofFace(
    S,
    'bc21',
    [48.04, 8.42, -33.16],
    [52.1, 8.42, -33.16],
    [52.1, 14.69, -33.16],
    [48.04, 14.69, -33.16],
    [
      [1488, 616],
      [1542, 588],
      [1541, 514],
      [1486, 519],
    ],
  )
  S.front('bc14', 33.5, 48.04, 14.46, 14.69, -33.16)
  S.volume(30.81, 52.21, -44.31, -33.06, 14.68, 16.77, [null, tin, tin, tin], tin, [34.64, 47.3, -40, -38.9])
  roofFace(
    S,
    'bc14',
    [30.81, 14.68, -33.06],
    [52.21, 14.68, -33.06],
    [47.3, 16.77, -38.9],
    [34.64, 16.77, -38.9],
    [
      [825, 307],
      [917, 307],
      [891, 297],
      [821, 297],
    ],
  )
  S.volume(30.9, 47.68, -33.32, -32.95, 14.49, 14.77, ['bc14', 'bc14', red, red], 0x666064)
  S.volume(28.25, 34.32, -59.2, -55.9, 15.51, 19.65, [null, red, red, red], tile)
  roofFace(
    S,
    'bc14',
    [28.25, 15.51, -55.9],
    [34.32, 15.51, -55.9],
    [34.32, 19.65, -55.9],
    [28.25, 19.65, -55.9],
    [
      [758, 295],
      [831, 287],
      [819, 275],
      [761, 276],
    ],
  )
  S.volume(
    28.09,
    34.45,
    -59.37,
    -55.75,
    19.64,
    20.36,
    [red, red, red, red],
    tile,
    [31.29, 31.54, -58.72, -56.1],
  )
  // The far wing is registered by the contour and rooftop only.
  S.volume(20.56, 51.83, -65.36, -44.14, -3, 14.11, red, tin)
  S.volume(20.43, 51.96, -65.42, -44.04, 14.11, 17.3, tin, tin, [24.1, 48.2, -56, -54])
  S.volume(
    31.52,
    40.86,
    -69.84,
    -60.45,
    15.95,
    24.31,
    [null, tile, tile, tile],
    tile,
    [34.3, 38.07, -67.61, -63.8],
  )
  roofFace(
    S,
    'bc14',
    [31.52, 15.95, -60.45],
    [40.86, 15.95, -60.45],
    [38.07, 24.31, -63.8],
    [34.3, 24.31, -63.8],
    [
      [842, 275],
      [902, 291],
      [883, 235],
      [850, 235],
    ],
  )
  S.volume(34.15, 38.24, -67.72, -63.67, 24.28, 24.51, tile, tile)
  for (const x of [34.4, 38.0]) S.rod(x, -65.65, 24.45, 1.32, 0.037, tile)
  S.volume(34.34, 38.07, -65.69, -65.61, 25.45, 25.51, tile, tile)
  S.volume(0.1, 12.81, -37.89, -15.51, -3, 9.6, red, tin)
  S.volume(12.81, 26.27, -37.89, -28.95, -3, 10.38, red, tin)
}

// Guest photo measured at 760px wide; House 26 measured in native crops.
// Homographies for two distinct perpendicular planes of the corner building.
function fit(quad, width = (760 * 1700) / 1920, height = (760 * 850) / 1920) {
  const [[a, b], [c, d], [e, f], [g, h]] = quad
  const x = c - e,
    y = d - f,
    r = g - e,
    s = h - f,
    A = a - c + e - g,
    B = b - d + f - h
  const m = (A * s - B * r) / (x * s - y * r),
    n = (x * B - y * A) / (x * s - y * r)
  return (u, v) => {
    const w = 1 + m * u + n * v
    const px = (a + ((1 + m) * c - a) * u + ((1 + n) * g - a) * v) / w
    const py = (b + ((1 + m) * d - b) * u + ((1 + n) * h - b) * v) / w
    return [px / width, 1 - py / height]
  }
}
// House 26 shares a boundary, not the bank's facade plane in the photographs.
// Solve the front afresh between the two cornices. The two measured spans have
// different camera scales. Values below are in the actual cropped WebPs.
function whiteHouse(S) {
  const plaster = 0xc3beba,
    bright = 0xd7d3ce,
    slate = 0x78818b,
    base = 0x683e38
  const x0 = -45.03,
    x1 = -0.05
  S.volume(x0, x1, -15.41, 0, -1.7, 12.25, [null, null, plaster, plaster], tin)
  S.volume(x0, x1, -15.41, 0, -1.7, 0.64, [base, base, null, null], base)
  const right = fit(
    [
      [182, 657],
      [563, 654],
      [570, 326],
      [183, 335],
    ],
    1030,
    1040,
  )
  const uv = (x, y) => right((x + 13.3) / 13.25, (y - 3.54) / 8.71)
  // Only the face gets image coordinates. The returns and depth are inferred.
  const panel = (x, X, y, Y, z, a = x, b = X, shade = 1) => {
    S.grid(
      'bc19',
      Math.max(3, Math.ceil(X - x)),
      Math.max(2, Math.ceil((Y - y) / 2)),
      (u, v) => [linear(x, X, u), linear(y, Y, v), z],
      shade,
      (u, v) => uv(linear(a, b, u), linear(y, Y, v)),
    )
  }
  S.front(0xb55245, x0, x1, 0.64, 3.54, 0)
  S.side(0x935045, x1, 0.64, 3.54, -15.41, 0)
  S.side(0xb9b0a7, x1, 3.54, 8.48, -15.41, 0)
  for (const y of [4.57, 8.32]) S.volume(x1 - 0.02, x1 + 0.07, -15.41, 0.03, y, y + 0.11, 0xa69e95, plaster)
  S.grid(
    'bc19',
    12,
    4,
    (u, v) => [x1, linear(8.48, 12.25, v), linear(0, -15.41, u)],
    1,
    fit(
      [
        [575, 465],
        [879, 481],
        [881, 355],
        [577, 333],
      ],
      1030,
      1040,
    ),
  )
  // The winter check confirms the 3/1/6/1/3 axes. The left bays and plinth
  // reuse clear windows of the same type; they are not independent captures.
  panel(x0, -36.79, 3.54, 12.25, 0, -7.47, -0.08, 1.04)
  // Six bays between the two porticoes. The first lower arch in rr-look
  // is screened by a tree: use the one adjacent to it, not the branches.
  const middle = (a, b, y, Y, quad) =>
    S.grid(
      'rr-look',
      16,
      5,
      (u, v) => [linear(a, b, u), linear(y, Y, v), 0],
      0.95,
      fit(quad, 3020, 1580),
      [1.05, 0.98, 0.83],
    )
  middle(-30.04, -13.3, 8.05, 12.25, [
    [1296, 458],
    [1541, 439],
    [1542, 307],
    [1298, 330],
  ])
  middle(-30.04, -27.25, 3.54, 8.05, [
    [1332, 624],
    [1367, 624],
    [1371, 454],
    [1336, 456],
  ])
  middle(-27.25, -13.3, 3.54, 8.05, [
    [1332, 624],
    [1541, 621],
    [1544, 439],
    [1336, 456],
  ])
  panel(-7.64, x1, 3.54, 12.25, 0, -7.64, x1, 1.04)
  for (const [a, b] of [
    [x0, -36.79],
    [-30.04, -21.67],
    [-21.67, -13.3],
    [-7.64, x1],
  ])
    panel(a, b, 0.65, 3.54, 0.013, -7.53, -0.11, 0.98)
  for (const [a, b] of [
    [-36.79, -30.04],
    [-13.3, -7.64],
  ]) {
    const c = (a + b) / 2
    S.volume(a, b, -0.05, 0.26, 0.61, 12.43, [null, plaster, plaster, plaster], tin)
    S.front(0xb55245, a, b, 0.61, 3.54, 0.26)
    panel(a, b, 8.06, 12.25, 0.26, -13.1, -7.85, 1.05)
    // An unoccluded light of the same pair supplies the missing left pane.
    for (const [x, X] of [
      [a, c],
      [c, b],
    ])
      S.grid(
        'bc19',
        4,
        4,
        (u, v) => [linear(x, X, u), linear(3.54, 8.06, v), 0.26],
        1.05,
        (u, v) => [linear(268, 334, u) / 1030, 1 - linear(635, 500, v) / 1040],
      )
    S.volume(a - 0.08, b + 0.08, 0.22, 0.85, 3.45, 3.63, plaster, bright)
    // Door under a rounded head. Do not copy the near tree trunk or cars.
    S.front(0x462e2b, c - 1.11, c + 1.11, 0.015, 2.24, 0.274)
    for (const sign of [-1, 1]) {
      const x = c + sign * 1.22
      S.volume(x - 0.1, x + 0.1, 0.24, 0.31, 0.52, 2.25, 0xd1beb1, plaster)
    }
    for (const y of [1.45, 2.05, 2.65]) {
      S.volume(a, c - 1.32, 0.259, 0.283, y, y + 0.038, 0xd2a093, plaster)
      S.volume(c + 1.32, b, 0.259, 0.283, y, y + 0.038, 0xd2a093, plaster)
    }
    const head = (t) => [c - 1.11 * Math.cos(Math.PI * t), 2.24 + 0.78 * Math.sin(Math.PI * t)]
    S.grid(0x392824, 16, 1, (u, v) => {
      const [x, y] = head(u)
      return [x, linear(2.18, y, v), 0.275]
    })
    S.grid(0xd2c3ad, 16, 1, (u, v) => {
      const [x, y] = head(u)
      return [c + (x - c) * (1 + v * 0.19), y + 0.21 * v * Math.sin(Math.PI * u), 0.29]
    })
    for (const sign of [-1, 1]) {
      const x = c + sign * 2.08
      S.rod(x, 0.56, 3.59, 4.35, 0.17, plaster, 0.15)
      for (const y of [3.61, 7.85]) S.volume(x - 0.25, x + 0.25, 0.22, 0.85, y, y + 0.16, bright, plaster)
    }
    S.volume(a - 0.08, b + 0.08, 0.23, 0.89, 7.91, 8.065, plaster, bright)
    S.profile(
      'bc19',
      [
        [a, 8.07],
        [c, 8.77],
        [b, 8.07],
      ],
      (x, y) => [x, y, 0.87],
      1,
      (x, y) => uv(linear(-12.98, -8.04, (x - a) / (b - a)), y),
    )
    for (const sign of [-1, 1]) {
      const X = c + sign * (b - a) * 0.5
      S.quad(slate, [X, 8.06, 0.9], [c, 8.78, 0.9], [c, 8.78, 0.23], [X, 8.06, 0.23])
    }
    S.volume(a - 0.14, b + 0.14, 0.01, 0.58, 12.02, 12.34, plaster, bright)
    // The pair of gables and their round vents stand *in front* of the roof.
    // These are two transverse ridges, not a crop of the sky on a flat slope.
    const half = 1.5
    const cap = [
      [-half, 12.32],
      [-half, 12.95],
      [-1.16, 12.97],
      [0, 14.48],
      [1.16, 12.97],
      [half, 12.95],
      [half, 12.32],
    ]
    S.profile(
      'bc19',
      cap,
      (x, y) => [c + x, y, 0.41],
      1.07,
      (x, y) => [(271 + 31 * x) / 1030, 1 - (323 - (y - 12.32) * 34) / 1040],
    )
    for (let i = 1; i < cap.length; i++) {
      const front = ([x, y], z) => [c + x, y, z]
      const k = i === 3 || i === 4 ? slate : plaster
      S.quad(k, front(cap[i - 1], 0.41), front(cap[i], 0.41), front(cap[i], -7.4), front(cap[i - 1], -7.4))
    }
    for (const x of [a, b]) S.rod(x, 0.33, 0.32, 11.86, 0.058, 0xb7afac)
  }
  for (const [y, h] of [
    [3.46, 0.13],
    [3.75, 0.07],
    [11.96, 0.14],
    [12.18, 0.1],
  ]) {
    S.volume(x0 - 0.08, x1 + 0.11, -0.08, 0.14, y, y + h, plaster, bright)
    S.volume(x1 - 0.07, x1 + 0.1, -15.42, 0.09, y, y + h, plaster, bright)
    for (const [a, b] of [
      [-36.79, -30.04],
      [-13.3, -7.64],
    ])
      S.volume(a - 0.06, b + 0.06, 0.125, 0.43, y, y + h, plaster, bright)
  }
  S.volume(x0 - 0.1, 0.1, -15.55, 0.14, 12.25, 14.61, [null, slate, tin, tin], slate, [-40, -4.7, -8.4, -7.3])
  // A thin eave guard and capped roof vents.
  for (let i = 0; i < 5; i++) {
    const along = (f, t) =>
      blend(
        blend([x0 - 0.1, 12.25, 0.14], [0.1, 12.25, 0.14], f),
        blend([-40, 14.61, -7.3], [-4.7, 14.61, -7.3], f),
        t,
      )
    S.grid(
      'rr-look',
      3,
      2,
      (u, v) => along((u + i) / 5, v),
      0.82,
      (u, v) => [linear(1650, 1710, u) / 3020, 1 - linear(206, 184, v) / 1580],
    )
  }
  for (const v of [0.18, 0.52]) {
    S.volume(x0, x1, -0.11, -0.07, 12.25 + v, 12.288 + v, 0x53565a, tin)
    S.volume(-0.16, -0.12, -15.4, 0, 12.25 + v, 12.29 + v, 0x53565a, tin)
  }
  for (let i = 0; i < 32; i++) S.rod(linear(x0, x1, i / 31), -0.09, 12.25, 0.55, 0.019, 0x4c5052)
  for (let i = 1; i <= 11; i++) S.rod(-0.14, (-15.4 * i) / 11, 12.25, 0.55, 0.019, 0x4c5052)
  for (const x of [-21.2, -5.7]) {
    S.rod(x, -7.5, 14.47, 0.73, 0.23, tin)
    S.rod(x, -7.5, 15.08, 0.85, 0.53, slate)
    S.volume(x - 0.5, x + 0.5, -7.99, -7.01, 15.88, 15.94, tin, slate)
  }
}
function neighbours(S) {
  whiteHouse(S)
  // Gagárina 2: the blue works fence is not part of the building; crop
  // at the exposed heads of the arches. The plinth remains explicitly inferred.
  const butter = 0xd4b689,
    earth = 0x8a5444
  S.volume(-67.2, -45.05, -15.08, 0, -1.81, 14.74, [null, butter, butter, null], tin)
  S.volume(-67.26, -51.51, -36.64, -15.02, -1.81, 14.74, [null, butter, butter, null], tin)
  S.volume(-67.26, -45.05, -15.09, 0.03, -1.86, 3.14, earth, earth)
  S.volume(-67.3, -51.57, -36.63, -15.05, -1.86, 3.14, earth, earth)
  S.grid(
    'guest',
    25,
    20,
    (u, v) => [linear(-67.2, -45.05, u), linear(3.12, 14.74, v), 0],
    0.92,
    fit([
      [445, 307],
      [664, 324],
      [659, 168],
      [445, 11],
    ]),
  )
  S.grid(
    'guest',
    38,
    20,
    (u, v) => [-67.28, linear(3.12, 14.74, v), linear(-36.64, 0.01, u)],
    1.06,
    fit([
      [8, 332],
      [445, 305],
      [445, 10],
      [9, 220],
    ]),
  )
  for (const z of [-35.8, -28.87, -27.1, -25.03, -22.92, -20.71, -18.61, -3.63, -0.43]) {
    S.rod(-67.67, z, 4.8, 9.25, 0.39, 0xb8ab94)
    for (const y of [4.77, 13.83]) S.rod(-67.67, z, y, 0.29, 0.55, 0xad997e)
  }
  for (const [z, Z] of [
    [-36.66, -34.93],
    [-29.87, -17.77],
    [-4.8, 0.05],
  ])
    S.volume(-68.47, -67.25, z, Z, 14.1, 14.8, 0xc4b194, tin)
  S.profile(
    butter,
    [
      [-29.87, 14.7],
      [-24.03, 16.45],
      [-17.77, 14.7],
    ],
    (z, y) => [-68.46, y, z],
  )
  S.volume(-67.2, -45.05, -15.08, 0, 14.71, 16.65, tin, tin, [-62.42, -49.78, -8.32, -7.99])
  S.volume(-67.26, -51.51, -36.6, -15.08, 14.72, 16.61, tin, tin, [-59.71, -58.56, -32, -18.83])
}

export async function build({ baseURL = './bank-capture/', land, map } = {}) {
  const b = new Survey()
  building(b)
  wings(b)
  neighbours(b)
  const barriers = land && map ? buildEmbankment(b, map, land, project, rig.cameras) : []
  const group = await b.meshes(baseURL)
  for (const [x, X] of [
    [-0.04, 3.45],
    [6.67, 39.43],
    [42.61, 55.49],
  ])
    barriers.push([toRiver(x, 1.65), toRiver(X, 1.65), toRiver(X, 1.94), toRiver(x, 1.94)])
  group.userData.barriers = barriers
  group.name = 'Съёмка · речные корпуса и два соседа'
  group.position.set(anchor[0], -4.1, anchor[1])
  group.rotation.y = -Math.atan2(si, co)
  group.userData.update = ({ x, z }, quality, moving, dusk) => {
    const far = Math.hypot(x - anchor[0], z - anchor[1]) > (quality === 'low' ? 310 : 460)
    group.visible = !far
    if (!far)
      for (const m of group.children)
        if (m.isMesh) {
          const g = m.geometry
          if (g.userData.low) g.setIndex(moving && quality === 'low' ? g.userData.low : g.userData.high)
          m.material.color.setScalar(dusk ? 0.23 : 1)
        }
  }
  return { group, coverage, replaces: ids }
}
