// Orthographic detail patches on measured architectural frames, not a panorama.
// Input references, licensed files, validation and omissions: docs/cathedral-capture.md.
import * as T from 'three'
import { buildCathedral, CATHEDRAL_ORIGIN } from '../cathedral.js'

export const ids = ['w102397038', 'w181023081', 'w1125479120', 'w1446219034']
const [cx, cz] = CATHEDRAL_ORIGIN
const { cos, sin, abs, hypot, PI, atan2, sqrt, min, max } = Math
const TAU = 2 * PI
const clip = (t) => min(max(t, 0), 1)
const mix = (a, b, t) => a + (b - a) * t

function frame(x, z, angle) {
  const c = cos(angle),
    s = sin(angle)
  const point = (u, y, v) => [x + u * c + v * s, y, z + v * c - u * s]
  point.to = (a, y, b) => [(a - x) * c - (b - z) * s, y, (a - x) * s + (b - z) * c]
  return point
}
const nave = frame(0, 0, 0.367877)
const gate = frame(-91.82 - cx, 48.07 - cz, atan2(48.07 - 12.51, -54.8 + 91.82))
const well = frame(-114.01 - cx, 35.86 - cz, 0.367877)
const chapel = frame(-121.92 - cx, 49.36 - cz, (7 * PI) / 8)
const shop = frame(-124.189 - cx, -1.624 - cz, 0.1058)

function evidence(meta) {
  const photo = (...numbers) =>
    numbers.map((n) => {
      const { url, author, license, role } = meta.sources[n]
      return { url, author, license, role }
    })
  const check = {
    url: 'https://commons.wikimedia.org/wiki/File:Epiphany_Cathedral_(even_without_Ivan_the_Terrible)_(29711780983).jpg',
    author: 'Victor from Shchelkovo, Russia',
    license: 'CC BY-SA 2.0',
    role: 'validation',
  }
  const osm = (id) => ({
    url: 'https://www.openstreetmap.org/way/' + id.slice(1),
    author: '© OpenStreetMap contributors',
    license: 'ODbL 1.0',
    role: 'geometry',
  })
  const item = (id, name, sources, observed, inferred, missing) => ({
    id,
    name,
    sources: [osm(id), ...sources],
    observed,
    inferred,
    missing,
  })
  return [
    item(
      ids[0],
      'Богоявленский собор · Орёл',
      [...photo(82, 83, 84, 85, 89, 98), check],
      [
        'Четыре фасада с частичным фотопокрытием',
        'Архитектурные оси, ярусы звонницы, главы, южный портик, западный вход',
        'Рельефы, решётки, фальцы и фрагменты кровли',
      ],
      [
        'Глубина резьбы, раскладка скрытых участков, закрытые деревьями окна',
        'Изгибы кровли и размеры деталей по снимкам',
      ],
      ['Интерьер, обмеры на месте, сплошное покрытие кровли и стен фотографиями'],
    ),
    item(
      ids[1],
      'Часовня Всех Святых',
      photo(101, 97),
      ['Форма часовни, карниз и бордовая кровля со стороны площади'],
      ['Тыл, размеры граней и профили'],
      ['Интерьер и оригиналы росписей'],
    ),
    item(
      ids[2],
      'Сень над источником',
      photo(80, 97),
      ['Восьмигранная сень и металлические арки'],
      ['Размеры и современная окраска опор'],
      ['Сплошная съёмка с внутренней стороны'],
    ),
    item(
      ids[3],
      'Соборная лавка',
      photo(82, 83),
      ['Два смежных фасада и настил кровли'],
      ['Окна, вывеска и противоположные стороны'],
      ['Фронтальный снимок со двора'],
    ),
    item(
      'w181023086',
      'Ограда и входные ворота',
      photo(76, 97),
      ['Три открытых пролёта, криволинейный карниз, навершие'],
      ['Габариты пилонов и створок, шаг ограды'],
      ['Роспись киота, тыльная часть пилонов'],
    ),
  ]
}

async function assets(base) {
  async function get(name) {
    const res = await fetch(base + name)
    if (!res.ok) throw new Error('Собор: ' + name + ' HTTP ' + res.status)
    return name.endsWith('.json') ? res.json() : res.arrayBuffer()
  }
  return Promise.all([
    get('control.json'),
    get('sky.bin'),
    get('relief.bin'),
    new T.TextureLoader().loadAsync(base + 'material.webp'),
  ])
}

// One byte of visibility per source vertex. Validate each draw batch against
// the offline bake before changing any index buffers or appending new objects.
function applySky(group, bin) {
  const dv = new DataView(bin)
  if (dv.getUint32(0) !== 0x4f52414f || dv.getUint32(4, true) !== group.children.length)
    throw Error('Cathedral bake version')
  let pos = 8
  for (const mesh of group.children) {
    const attr = mesh.geometry.attributes.color
    const n = dv.getUint32(pos, true)
    pos += 4
    if (n !== attr.count) throw Error('Rebake cathedral visibility: ' + mesh.name)
    const v = new Uint8Array(bin, pos, n)
    for (let i = 0; i < n; i++) {
      const m = 0.45 + 0.55 * sqrt(v[i] / 255)
      for (let j = 0; j < 3; j++) attr.array[i * 3 + j] *= m
    }
    pos += n
  }
  if (pos !== bin.byteLength) throw Error('Unexpected cathedral bake size')
}

function tiles(meta, raw) {
  let offset = 0
  const map = {}
  for (const key of Object.keys(meta.tiles).sort()) {
    const {
      at: [x, y],
      extent: [w, h],
      grid,
    } = meta.tiles[key]
    const uv = (a, b) => [
      (x + 0.5 + clip(a) * (w - 1)) / meta.width,
      1 - (y + 0.5 + clip(b) * (h - 1)) / meta.height,
    ]
    if (grid) {
      const [nu, nv] = grid,
        n = (nu + 1) * (nv + 1)
      const d = new Uint8Array(raw, offset, n)
      offset += n
      uv.depth = (i, j) => d[i + j * (nu + 1)] / 255
      uv.grid = grid
    }
    map[key] = uv
  }
  if (offset !== raw.byteLength) throw Error('Rebuild cathedral relief maps')
  return map
}

// Vertices are fixed in the site frame, even when the viewer walks behind
// them. Adjacent sampled cells share vertices; material batches share a draw.
function batch(name) {
  const p = [],
    uv = [],
    rgb = [],
    idx = []
  function vertex(point, tex, shade) {
    const n = p.length / 3
    p.push(...point)
    uv.push(...tex)
    if (typeof shade === 'number') rgb.push(shade, shade, shade)
    else rgb.push(...shade)
    return n
  }
  function grid(n, m, fn) {
    const k = p.length / 3
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const [a, b = [0, 0], c = 1] = fn(i / n, j / m, i, j)
        vertex(a, b, c)
        if (i && j) {
          const d = k + j * (n + 1) + i
          idx.push(d - n - 2, d - n - 1, d, d - n - 2, d, d - 1)
        }
      }
  }
  function quad(a, b, c, d, shade) {
    const k = p.length / 3
    for (const v of [a, b, c, d]) vertex(v, [0, 0], shade)
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  function finish(material) {
    const geo = new T.BufferGeometry()
    geo.setIndex(idx)
    for (const [key, arr, n] of [
      ['position', p, 3],
      ['uv', uv, 2],
      ['color', rgb, 3],
    ])
      geo.setAttribute(key, new T.Float32BufferAttribute(arr, n))
    geo.computeVertexNormals()
    const result = new T.Mesh(geo, material)
    result.name = name
    result.castShadow = true
    result.receiveShadow = true
    return result
  }
  return {
    grid,
    quad,
    finish,
    face(v, t, c) {
      for (let i = 0; i < 3; i++) idx.push(vertex(v[i], t[i], c))
    },
  }
}

// Reuse the actual diamond mesh, including each ridge. Use a different
// source for each visible sector, avoiding the sky along the silhouettes.
// Shortest angular distance is evaluated once per *face*, not per frame.
const bulbs = [
  [
    -12.222,
    0,
    40.349,
    3.78,
    [
      [0.13, 'southSpire'],
      [1.23, 'eastSpire'],
      [-2.35, 'northSpire'],
    ],
  ],
  [
    8.409,
    0,
    31.202,
    4.412,
    [
      [0.13, 'southMain'],
      [1.23, 'eastMain'],
      [-2.4, 'northMain'],
    ],
  ],
  [
    16.775,
    9.1,
    14.381,
    3.127,
    [
      [0.03, 'southAisle'],
      [1.23, 'eastAisleS'],
    ],
  ],
  [
    16.775,
    -9.1,
    14.381,
    3.127,
    [
      [1.31, 'eastAisleN'],
      [-2.3, 'northAisle'],
    ],
  ],
]
const chapelGold = [[0, 0, 8.108, 1.59, [[0.17, 'chapelGold']]]]
function gild(out, uv, world, local, profiles) {
  const [x, y, z] = local[0]
  for (const [a, b, h, r, cameras] of profiles) {
    if (y < h - 0.002 || y > h + r + 0.002 || hypot(x - a, z - b) > 1.47) continue
    if (local.some((v) => v[1] < h - 0.003 || v[1] > h + r + 0.003)) continue
    let best = 1.145,
      facing,
      key
    const theta = atan2(
      local[0][0] + local[1][0] + local[2][0] - 3 * a,
      local[0][2] + local[1][2] + local[2][2] - 3 * b,
    )
    for (const [angle, id] of cameras) {
      const d = abs(atan2(sin(theta - angle), cos(theta - angle)))
      if (d < best) {
        key = id
        best = d
        facing = angle
      }
    }
    if (!key) return false
    const needle = key.endsWith('Spire')
    const t = local.map(([u, e, v]) => {
      const s = clip((e - h) / r),
        row = 0.93 - (key === 'northAisle' ? 0.74 : 0.855) * s
      const center =
        key === 'southAisle'
          ? 0.51 - 0.065 * s
          : key === 'southMain'
            ? 0.51 - 0.055 * s
            : key === 'eastMain'
              ? 0.495 - 0.035 * s
              : key === 'eastSpire'
                ? 0.475 - 0.04 * s
                : 0.5
      const half = needle
        ? [0.28, 0.39, 0.39, 0.31, 0.247, 0.19, 0.136, 0.096, 0.06, 0.034, 0.02]
        : [0.28, 0.37, 0.391, 0.38, 0.31, 0.217, 0.132, 0.075, 0.043, 0.027, 0.014]
      const k = min(9, Math.floor(s * 10)),
        radius = mix(half[k], half[k + 1], s * 10 - k)
      return uv[key](center + radius * sin(atan2(u - a, v - b) - facing), row)
    })
    out.face(world, t, 1 - 0.28 * best ** 2)
    return true
  }
  return false
}

function removeFaces(mesh, to, remove) {
  const geo = mesh.geometry,
    p = geo.attributes.position.array
  const ii = geo.index.array,
    retained = []
  // Only process vertices referenced by the index. In the gilded walking
  // mesh some triangles have already moved to the projected material.
  const local = new Array(p.length / 3)
  const points = new Array(p.length / 3)
  for (const j of ii) {
    if (local[j]) continue
    const i = 3 * j
    points[j] = [p[i], p[i + 1], p[i + 2]]
    local[j] = to(p[i], p[i + 1], p[i + 2])
  }
  for (let j = 0; j < ii.length; j += 3) {
    const a = ii[j],
      b = ii[j + 1],
      c = ii[j + 2]
    if (!remove([local[a], local[b], local[c]], [points[a], points[b], points[c]])) retained.push(a, b, c)
  }
  if (retained.length !== ii.length) geo.setIndex(retained)
}
function registrations(group, uv, photo, mid) {
  for (const [i, out] of [
    [3, photo],
    [8, photo],
    [30, mid],
  ]) {
    removeFaces(group.children[i], nave.to, (local, pts) => {
      if (i !== 8 && gild(out, uv, pts, local, bulbs)) return true
      if (i !== 3 && local[0][1] > 8 && local[0][1] < 9.8)
        return gild(
          out,
          uv,
          pts,
          pts.map((p) => chapel.to(...p)),
          chapelGold,
        )
      return false
    })
  }
  // The untextured v2 approximations would protrude through the new reliefs.
  // Leave their supporting outer walls, mouldings, sill and cornice intact.
  removeFaces(group.children[0], nave.to, (tri) => {
    const [u, y, v] = tri[0]
    if (v > 12.8 && v < 13.36 && y > 4.78 && y < 6.95 && u > 3.7 && u < 13.1) {
      return tri.every(
        ([u, y, v]) =>
          v > 12.81 &&
          v < 13.36 &&
          y > 4.77 &&
          y < 6.97 &&
          [5.017, 8.424, 11.831].some((x) => abs(u - x) < 1.17),
      )
    }
    if (v > 14.83 && y > 8.7 && y < 10.3)
      return tri.every(([u, y, v]) => abs(u - 8.424) < 1.37 && v > 14.8 && y > 8.69 && y < 10.38)
    return (
      u > 20.3 && y < 5.4 && tri.every(([u, y, v]) => u > 20.3 && abs(v - 9.1) < 0.84 && y > 1.14 && y < 5.4)
    )
  })
  for (const i of [21, 23, 28, 30]) {
    removeFaces(group.children[i], gate.to, (tri) =>
      tri.every(([x, y, z]) => abs(x) < 4.414 && abs(z) < 0.685),
    )
  }
}

function ornaments(out, t, walking = false) {
  const { grid } = out
  const carving = (name, fn, gain = 1, fade = 0) => {
    const uv = t[name]
    const [columns, rows] = uv.grid
    const px = walking ? Math.ceil(columns / 4) : columns,
      py = walking ? Math.ceil(rows / 4) : rows
    grid(px, py, (a, b) => {
      const depth = uv.depth(Math.round(a * columns), Math.round(b * rows)),
        edge = min(1, min(a, b, 1 - a, 1 - b) * 10)
      return [fn(a, b, depth), uv(a, b), gain * (1 - fade * (1 - edge)) * (0.965 + 0.08 * depth)]
    })
  }
  for (const [k, key] of [
    [-1, 'stationW'],
    [0, 'stationC'],
    [1, 'stationE'],
  ]) {
    carving(
      key,
      (a, b, d) => nave(8.424 + k * 3.407 + (a - 0.5) * 2.035, 6.753 - 1.414 * b, 12.892 + 0.081 * d),
      0.493,
      0.19,
    )
  }
  carving(
    'ornament',
    (a, b, d) => nave(8.424 + (a - 0.5) * 1.66, 10.278 - b * 1.617, 14.866 + d * 0.121),
    0.748,
    0.22,
  )
  // As curved as the apse. These two pairs of outlines are not flat cutouts:
  // the head is round, the lower panels follow the masonry cylinder.
  function arch(a, b, ratio) {
    const head = ratio * (1 - sqrt(max(0, 1 - (a * 2 - 1) ** 2)))
    return mix(head, 1, b)
  }
  carving(
    'saints',
    (a, b, d) => {
      const v = arch(a, b, 0.183),
        x = (a - 0.5) * 1.41
      return nave(
        16.775 + sqrt(3.707 ** 2 - x * x) + (walking ? 0.193 : 0.037) + 0.077 * d,
        5.235 - 3.917 * v,
        9.1 - x,
      )
    },
    0.806,
    0.08,
  )
  carving(
    'cross',
    (a, b, d) => {
      const angle = 0.795 + (a - 0.5) * 0.242
      return nave(
        16.775 + sin(angle) * (3.76 + 0.04 * d),
        6.334 - b * 0.713,
        9.1 + cos(angle) * (3.76 + 0.04 * d),
      )
    },
    0.695,
    0.17,
  )
  function pane(key, x, y, w, h, depth = 0.104) {
    grid(2, 2, (a, b) => [
      nave(-23.8 - depth - 0.011 * sin(a * PI) * sin(b * PI), y + h * (1 - b), x + (a - 0.5) * w),
      t[key](a, b),
      1.08,
    ])
  }
  for (const [x, side] of [
    [-3.716, 'N'],
    [0, 'C'],
    [3.716, 'S'],
  ]) {
    if (x) pane('low' + side, x, 1.213, 1.57, 2.025)
    pane('up' + side, x, 5.067, 1.172, 1.344)
  }
  pane('pedimentCross', 0, 8.543, 0.496, 0.811)
  grid(walking ? 9 : 18, walking ? 3 : 6, (a, b) => {
    const q = arch(a, b, 0.84)
    return [nave(-23.911, 3.955 - q * 1.212, (a - 0.5) * 2), t.vault(a, q), 1.07]
  })
  // The scalloped arch of the silver door has two independent leaves.
  for (let i = 0; i < 2; i++) {
    grid(5, 3, (a, b) => [
      nave(8.424 + (i + a - 1) * 0.947, 4.078 - 1.352 * b, 13.087 + 0.021 * sin(PI * a)),
      t.doorHead((a + i) / 2, b),
      0.74,
    ])
  }
  // North/south columns use distinct capitals and curved, tapered shafts.
  for (const k of [-1, 1])
    for (const j of [-3, -1, 1, 3]) {
      const x = (k === 1 ? 8.424 : 7.177) + (j * ((k === 1 ? 6.082 : 5.923) - 0.956)) / 3
      for (const capital of [false, true]) {
        const tex = capital ? (k === 1 ? t.acanthus : t.northCapital) : t.shaft
        grid(walking ? 6 : 14, walking ? 1 : 3, (a, b) => {
          const angle = (a - 0.5) * 2.4,
            r = capital ? 0.694 - 0.151 * b : 0.48 + 0.056 * b
          return [
            nave(
              x + r * sin(angle),
              capital ? 7.279 - 0.363 * b : 6.706 - 5.64 * b,
              k * (13.983 + r * cos(angle)),
            ),
            tex(a, capital ? b : 0.08 + b * 0.82),
            ((k > 0 ? 0.91 : 0.665) - 0.19 * abs(2 * a - 1)) * (1 - 0.2 * b),
          ]
        })
      }
    }
  // Registration on the drum. Do not duplicate the blind window on the glazed faces.
  for (const [k, key] of [
    [2, 'eastBlind'],
    [5, 'naveWindow'],
  ]) {
    const angle = (k * PI) / 4,
      c = cos(angle),
      s = sin(angle)
    grid(walking ? 6 : 12, walking ? 2 : 5, (a, b) => {
      const x = 1.29 * (a - 0.5),
        q = arch(a, b, 0.162)
      return [nave(8.409 + 4.715 * s + x * c, 17.146 - 4.056 * q, 4.715 * c - x * s), t[key](a, q)]
    })
  }
  for (let i = 0; i < 3; i++)
    grid(5, 1, (a, b) => [
      nave(8.424 + ((a + i) / 3 - 0.5) * 11.77, 8.427 - 0.249 * b, 15.102),
      t.dentils(a, b),
      0.74,
    ])
  // Work a shaded band around the Cast-iron grilles. Their wrought fronts
  // have projected shadows in the source; only expose the actual opening.
  for (let i = 0; i < 3; i++) {
    const u = -6.285 + 3.446 * i
    grid(3, 3, (a, b) => [
      nave(u + (a - 0.5) * 1.455, 4.841 - 1.115 * b, 12.949),
      t.sunSash(a, b),
      0.732 + i * 0.067,
    ])
  }
  grid(10, 4, (a, b) => [
    nave(7.177 + (a - 0.5) * 1.592, 9.688 - 0.751 * b, -14.858 - 0.1 * sin(PI * a) * sin(PI * b)),
    t.northCornice(a, b),
    0.62,
  ])
}

// Real curved zinc/metal profiles. The sheet metal texture is a *sample*
// reused over the other courses, not an assertion that every seam was seen.
function skins(out, t) {
  const { grid } = out
  function roof(frame, x, z, profile, steps, panels, tex, start = 0, count = panels) {
    const y0 = profile[0][0],
      y1 = profile.at(-1)[0]
    for (let i = 0; i < count; i++) {
      grid(steps / panels, profile.length - 1, (a, b, _, j) => {
        const angle = ((a + i + start) * TAU) / panels - PI / steps
        const [h, r] = profile[j],
          rr = r + 0.012
        const light = 0.67 + 0.19 * cos(angle - 0.45) + 0.06 * sin(5 * angle)
        return [
          frame(x + sin(angle) * rr, h + 0.009, z + cos(angle) * rr),
          tex(0.065 + a * 0.87, 0.93 - ((h - y0) / (y1 - y0)) * 0.84),
          light,
        ]
      })
    }
  }
  roof(
    chapel,
    0,
    0,
    [
      [4.963, 2.1],
      [5.131, 2.052],
      [5.423, 1.939],
      [5.756, 1.743],
      [6.033, 1.511],
      [6.255, 1.203],
      [6.448, 0.792],
      [6.495, 0.49],
    ],
    32,
    8,
    t.chapelRoof,
  )
  roof(
    well,
    0,
    0,
    [
      [4.216, 2.271],
      [4.319, 2.261],
      [4.682, 1.969],
      [4.98, 1.648],
      [5.222, 1.19],
      [5.357, 0.638],
    ],
    36,
    9,
    t.wellRoof,
  )
  roof(
    nave,
    16.775,
    9.1,
    [
      [8.54, 4.201],
      [8.661, 3.88],
      [8.974, 3.536],
      [9.637, 3.235],
      [10.136, 2.892],
      [10.474, 2.472],
      [10.749, 1.91],
      [10.923, 1.067],
    ],
    32,
    8,
    t.rust,
    0,
    1,
  )
  for (let i = 0; i < 8; i++) {
    const angle = (i * PI) / 4,
      c = cos(angle),
      s = sin(angle)
    grid(6, 1, (a, b) => [
      chapel(2.123 * s + (a - 0.5) * 1.712 * c, 4.58 - 0.22 * b, 2.123 * c - (a - 0.5) * 1.712 * s),
      t.chapelFrieze(a, b),
      0.94 + 0.28 * cos(angle + 2.3),
    ])
    grid(3, 1, (a, b) => [
      well(2.558 * s + (a - 0.5) * 2.11 * c, 3.266 - 0.073 * b, 2.558 * c - (a - 0.5) * 2.11 * s),
      t.slats(a, b),
      0.75,
    ])
  }
  for (const side of [-1, 1]) {
    grid(12, 5, (a, b) => [
      shop(side * b * 3.4, 4.942 - 1.947 * b, 6.83 * (a - 0.5)),
      t.shopRoof(a, b),
      side === -1 ? 1.18 : 0.81,
    ])
  }
  for (let i = 0; i < 8; i++) {
    grid(3, 2, (a, b) => [
      shop(-3.221 - 0.011 * sin(a * PI), 2.784 - b * 2.39, (i + a) * 0.794 - 3.176),
      t.northClapboard(0.18 + a * 0.74, b),
      0.73,
    ])
  }
}

function archway(out, photo, uv) {
  const stone = [0.77, 0.739, 0.665],
    bright = [0.94, 0.917, 0.867],
    shade = [0.52, 0.519, 0.502],
    zinc = [0.154, 0.159, 0.162]
  const gold = [0.97, 0.56, 0.093],
    brown = [0.105, 0.075, 0.039],
    iron = [0.033, 0.036, 0.034]
  const { quad, grid } = out
  function box(f, x, y, z, w, h, d, rgb) {
    const l = x - w / 2,
      r = x + w / 2,
      t = y + h,
      a = z + d / 2,
      b = z - d / 2
    const front = [f(l, y, a), f(r, y, a), f(r, t, a), f(l, t, a)]
    const back = [f(l, y, b), f(r, y, b), f(r, t, b), f(l, t, b)]
    quad(...front, rgb)
    quad(...back.slice().reverse(), rgb)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      quad(front[i], back[i], back[j], front[j], rgb)
    }
  }
  // Ring extrusion following a sampled section. Close the soffit, both
  // moulded elevations and the flashing, including the returns at the ends.
  for (const centre of [-3.395, 0, 3.395]) {
    const big = centre === 0,
      r = big ? 2.104 : 0.637,
      p = big ? 0.526 : 0.346,
      half = big ? 0.302 : 0.185
    const spring = big ? 2.844 : 2.081,
      rise = big ? 1.326 : 0.666,
      n = big ? 34 : 18
    for (const dir of [-1, 1]) {
      const x = centre + dir * (r + 0.5 * p)
      box(gate, x, -0.54, 0, p, spring + 0.543, 2 * half, stone)
      for (const [a, w, h] of [
        [0.038, 0.106, 0.134],
        [0.172, 0.081, 0.082],
        [spring - 0.215, 0.072, 0.155],
        [spring - 0.061, 0.145, 0.081],
      ]) {
        box(gate, x, a, 0, p + w, h, 2 * half + w, bright)
      }
      for (const k of [-1, 1]) {
        box(gate, x, 0.315, k * (half + 0.024), p * 0.84, spring - 0.598, 0.052, bright)
        for (const y of [0.42, spring - 0.455])
          box(gate, x, y, k * (half + 0.06), p * 0.54, 0.044, 0.026, stone)
      }
      for (const y of [0.44, spring - 0.264]) box(gate, x - dir * p * 0.494, y, 0, 0.065, 0.113, 0.242, iron)
    }
    // Connect the haunches to the piers on both sides. The keystone is
    // above the soffit, not a cut-out silhouette floating in the entrance.
    if (big)
      for (const side of [-1, 1]) {
        box(gate, side * 2.365, 2.823, 0, 0.53, 0.648, 0.599, stone)
        box(gate, side * 2.365, 3.257, 0, 0.552, 0.158, 0.674, bright)
        box(gate, side * 2.365, 3.429, 0, 0.561, 0.083, 0.714, shade)
        box(gate, side * 2.715, 2.11, 0, 0.208, 0.747, 0.353, stone)
      }
    const inner = (a) => [centre + r * sin(a), spring + rise * cos(a)]
    const outer = (a) => [
      centre + (r + p) * sin(a),
      big ? 3.496 + 1.236 * (0.5 + 0.5 * cos(PI * sin(a))) : 2.11 + 0.977 * cos(a),
    ]
    // [interpolation across section, height offset, outwards depth, material]
    const profile = [
      [0, 0, -half, shade],
      [0, 0, half, stone],
      [0.115, 0, half, bright],
      [0.115, 0, half + 0.033, bright],
      [0.216, 0, half + 0.033, shade],
      [0.216, 0, half, stone],
      [0.7, 0, half, bright],
      [0.7, 0, half + 0.043, bright],
      [0.818, 0, half + 0.043, shade],
      [0.818, 0, half + 0.074, stone],
      [1, 0, half + 0.074, zinc],
      [1, 0, half + 0.107, zinc],
      [1, 0.046, half + 0.107, zinc],
      [1, 0.046, -half - 0.107, zinc],
      [1, 0, -half - 0.107, zinc],
      [1, 0, -half - 0.048, bright],
      [0.7, 0, -half - 0.048, stone],
      [0.7, 0, -half, stone],
    ]
    function surface(f, [q, dy, v]) {
      const a = PI * (f - 0.5),
        [x, y] = inner(a),
        [u, h] = outer(a)
      return gate(mix(x, u, q), mix(y, h, q) + dy, v)
    }
    for (let i = 0; i < profile.length; i++) {
      const lo = profile[i],
        hi = profile[(i + 1) % profile.length]
      grid(n, 1, (a, b) => [surface(a, b ? hi : lo), undefined, lo[3]])
      if (i === 5)
        photo.grid(n, 1, (a, b) => [
          surface(a, [b ? 0.693 : 0.221, 0, half + 0.006]),
          uv.gateMoulding(a, 1 - b),
          1.08 - 0.32 * abs(a * 2 - 1),
        ])
    }
    for (const f of [0, 1]) {
      for (let i = 1; i < profile.length - 1; i++) {
        const a = surface(f, profile[i]),
          b = surface(f, profile[i + 1]),
          c = surface(f, profile[0])
        // Fan caps on the curved flashing.
        out.face(
          [c, a, b],
          [
            [0, 0],
            [0, 0],
            [0, 0],
          ],
          stone,
        )
      }
    }
  }
  // Separate dimensional frame on the front and back; no replica of the modern icon.
  for (const k of [-1, 1]) {
    box(gate, 0, 4.177, k * 0.377, 0.469, 0.604, 0.14, bright)
    box(gate, 0, 4.221, k * 0.452, 0.332, 0.485, 0.023, shade)
    box(gate, 0, 4.25, k * 0.469, 0.254, 0.412, 0.019, brown)
    box(gate, 0, 4.27, k * 0.486, 0.237, 0.373, 0.016, [0.37, 0.387, 0.398])
    box(gate, 0, 4.311, k * 0.5, 0.17, 0.302, 0.015, [0.257, 0.283, 0.297])
    box(gate, 0, 4.753, k * 0.386, 0.563, 0.071, 0.203, zinc)
  }
  const cap = [
    [4.748, 0.187],
    [4.845, 0.194],
    [4.953, 0.263],
    [5.049, 0.276],
    [5.16, 0.228],
    [5.247, 0.142],
    [5.334, 0.076],
    [5.445, 0.029],
  ]
  photo.grid(26, cap.length - 1, (a, b, i, j) => {
    const [y, r] = cap[j]
    return [
      gate(sin(a * TAU) * r, y, cos(a * TAU) * r),
      uv.gateGold(0.505 + (0.39 * sin(a * TAU) * r) / 0.276, 0.95 - 0.9 * b),
      [1.16, 0.908, 0.678],
    ]
  })
  box(gate, 0, 5.4, 0, 0.039, 0.693, 0.039, gold)
  box(gate, 0, 5.844, 0, 0.419, 0.038, 0.038, gold)
  box(gate, 0, 5.999, 0, 0.215, 0.025, 0.025, gold)
  // Photo 76: the short lower footrest rises to the right as seen
  // from outside the enclosure. Extrude it so the reverse view flips.
  const foot = (x, y, z) => gate(x * cos(0.47) - y * sin(0.47), 5.611 + x * sin(0.47) + y * cos(0.47), z)
  box(foot, 0, -0.017, 0, 0.199, 0.034, 0.032, gold)
  const west = (x, y, z) => nave(-23.8 - z, y, x)
  // Thin projecting frames and sill shadows, independent of the relief
  // mesh. Plates are kept close to the back wall between the columns.
  for (const x of [5.017, 8.424, 11.831]) {
    for (const dir of [-1, 1]) box(nave, x + dir * 1.056, 5.298, 12.908, 0.085, 1.495, 0.129, stone)
    box(nave, x, 5.267, 12.892, 2.204, 0.074, 0.134, shade)
    box(nave, x, 6.753, 12.898, 2.206, 0.104, 0.143, bright)
    box(nave, x, 6.847, 12.928, 2.323, 0.052, 0.171, stone)
    for (const y of [5.31, 6.783]) box(nave, x, y, 12.966, 2.18, 0.027, 0.028, bright)
  }
  for (const dir of [-1, 1]) {
    box(nave, 8.424 + 1.018 * dir, 2.693, 13.101, 0.043, 1.423, 0.051, shade)
  }
  box(nave, 8.424, 2.672, 13.1, 2.001, 0.041, 0.045, shade)
  for (const x of [-0.958, 0, 0.958]) {
    box(nave, 8.424 + x, 0.481, 13.119, 0.038, 2.214, 0.036, [0.312, 0.336, 0.32])
  }
  for (const sign of [-1, 1]) {
    for (const y of [0.54, 2.648])
      box(nave, 8.424 + sign * 0.473, y, 13.118, 0.944, 0.029, 0.035, [0.283, 0.304, 0.312])
  }
  // Bracket and small lantern immediately above the west door.
  box(west, 0, 4.82, 0.238, 0.042, 0.044, 0.434, iron)
  box(west, 0, 4.57, 0.428, 0.035, 0.267, 0.034, iron)
  box(west, 0, 4.317, 0.426, 0.157, 0.246, 0.157, brown)
  box(west, 0, 4.532, 0.427, 0.212, 0.049, 0.213, iron)
  box(west, 0, 4.296, 0.427, 0.193, 0.034, 0.193, iron)
}

// Mix the hand-finished historic plaster at three scales. Fine colour
// variation is registered in the source wall UVs, not in screen coordinates.
// Fold, rather than repeat, the crops to avoid a visible cut at the edges.
function plaster(material, atlas, uv) {
  const legacy = material.onBeforeCompile
  const transform = (name) => new T.Vector4(...uv[name](0.06, 0.07), ...uv[name](0.94, 0.93))
  material.onBeforeCompile = (shader, renderer) => {
    legacy.call(material, shader, renderer)
    shader.uniforms.courtAtlas = { value: atlas }
    shader.uniforms.courtBase = { value: transform('plinth') }
    shader.uniforms.courtLight = { value: transform('wash') }
    shader.uniforms.courtShade = { value: transform('shadedWash') }
    shader.fragmentShader =
      `
      uniform sampler2D courtAtlas;
      uniform vec4 courtBase,courtLight,courtShade;
      vec3 courtSample(vec2 coord,vec4 rangeUV){
        vec2 st=abs(fract(coord*.5)*2.-1.);
        return texture2D(courtAtlas,mix(rangeUV.xy,rangeUV.zw,st)).rgb;
      }
    ` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec3 closeWall=courtSample(vMapUv*vec2(1.65,2.15),courtBase);
      vec3 coat=courtSample(vMapUv*vec2(.73,1.6)+.19,courtLight);
      vec3 age=courtSample(vMapUv*vec2(2.78,1.4)+.43,courtShade);
      vec3 surfaceValue=mix(coat/vec3(.877,.87,.866),age/vec3(.389,.365,.327),.33);
      float lowWall=1.-smoothstep(.5,4.,vLime.y);
      surfaceValue=mix(surfaceValue,closeWall/vec3(.697,.625,.589),.22+.43*lowWall);
      diffuseColor.rgb*=clamp(surfaceValue,vec3(.735),vec3(1.086));
    `,
      )
  }
}

// The optional loader accepts real baked buffers for the offline traversal
// tests. No canvas is required there, only a stand-in for the WebGL texture.
export async function build({
  land,
  baseURL = './cathedral-capture/',
  quality = 'balanced',
  textures = {},
  load = assets,
}) {
  const [meta, sky, height, image] = await load(baseURL)
  const group = buildCathedral(textures, land.ground)
  group.position.set(cx, 0.02, cz)
  group.name = 'Богоявленская площадь · объёмная фотопривязка'
  applySky(group, sky)
  const uv = tiles(meta, height)
  plaster(group.children[0].material, image, uv)
  const detailed = batch('Собор · фотопроекция по архитектурным деталям')
  const middle = batch('Собор · проекция глав в движении')
  const structure = batch('Ворота · сквозные своды и карнизы')
  const common = batch('Ворота · криволинейная фотопривязка')
  registrations(group, uv, detailed, middle)
  ornaments(detailed, uv)
  ornaments(middle, uv, true)
  skins(detailed, uv)
  archway(structure, common, uv)
  image.colorSpace = T.SRGBColorSpace
  image.anisotropy = 8
  const material = new T.MeshBasicMaterial({
    map: image,
    vertexColors: true,
    side: T.DoubleSide,
    toneMapped: false,
  })
  const stone = new T.MeshStandardMaterial({ roughness: 0.8, vertexColors: true, side: T.DoubleSide })
  const near = detailed.finish(material),
    medium = middle.finish(material)
  const gateStone = structure.finish(stone),
    gatePhoto = common.finish(material)
  group.add(near, medium, gateStone, gatePhoto)
  const update = group.userData.update
  group.userData.update = (xz, q = quality, moving = false, dusk = false) => {
    update(xz, q, moving, dusk)
    near.visible = group.children[0].visible
    medium.visible = group.children[28].visible
    gateStone.visible = gatePhoto.visible = near.visible || medium.visible
    const intensity = dusk ? 0.395 : 1
    if (material.color.r !== intensity) material.color.setScalar(intensity)
  }
  group.userData.update([0, 0])
  return { group, coverage: evidence(meta), replaces: [...ids] }
}
