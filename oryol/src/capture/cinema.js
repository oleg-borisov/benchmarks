import * as THREE from 'three'

// The geometry is registered on OSM way 115951078; local X runs left-to-right
// between survey marks 0 and 2, D points out of the colonnade, Y is vertical.
export function cinemaCoverage(id, sources) {
  return {
    id,
    name: 'Ленина, 22 · «Победа», 2020–2021',
    sources: [
      ...sources,
      {
        url: 'https://rutube.ru/video/9a22a196eedccce2321f6a1ca941aae6/',
        author: 'Дмитрий из Орла',
        license: 'Визуальная сверка фрагмента 2021, без копирования кадров',
        role: 'validation',
      },
      {
        url: 'https://www.youtube.com/watch?v=WlE1cQ28_mo&t=410s',
        author: 'Коротков',
        license: 'Только визуальная сверка 06:50–09:00; без копирования кадров',
        role: 'validation',
      },
      {
        url: 'https://prishvinka.ru/glavn/door/calend2017/11/06_Pobeda_kino.htm',
        author: 'Библиотека им. М. М. Пришвина',
        license: 'Визуальная проверка букв, без воспроизведения фотографии',
        role: 'validation',
      },
      {
        url: 'https://dzen.ru/video/watch/63919edf7feb1039f033722d',
        author: 'Дзен',
        license: 'Сверка торца по миниатюре, без воспроизведения',
        role: 'validation',
      },
      {
        url: 'https://ok.ru/video/2224931998313',
        author: 'Дмитрий из Орла',
        license: 'Эркер на кадрах 6 апреля 2021 года; без копирования',
        role: 'validation',
      },
      {
        url: 'https://www.youtube.com/watch?v=79CRk9myNPI&t=28s',
        author: 'Видео на YouTube',
        license: 'Силуэт со стороны склона 24 декабря 2021 года; без копирования',
        role: 'validation',
      },
      {
        url: 'https://vk.com/video358243720_456240520',
        author: 'Видеозапись VK',
        license: 'Сверка торца по миниатюре, без воспроизведения',
        role: 'validation',
      },
    ],
    observed: [
      '«Победа»: два крыла портика, колонны, арка с кессонами, веерное окно, двери, лестница и объёмная надпись',
      'Доремонтная розово-белая окраска и расположение афишных щитов по виду 2021 года',
      'Входы, карниз и справа за углом дверь, два окна, три верхних продуха и водосток по боковым видам',
      'Четыре окна и пять вертикалей гранёного эркера; три малых окна слева и два справа в виде от склона',
    ],
    inferred: [
      'Вынос колонн, размеры профилей, свода и ступеней; симметрия отдельных скрытых осей, профиль крайних пилястр и перепад земли у эркера',
      'Уклон кровли и нейтральное замыкание корпуса по плану OSM; микрофактуры штукатурки и стекла с фотографии 2008 года, не сплошная проекция',
    ],
    missing: [
      'Точные обмеры, интерьер, скрытые части боковых и дворовых стен, содержимое афиш, состояние после ремонта',
    ],
  }
}

// Tight source rectangles (22.webp, 1800×1350, loyna, CC BY-SA 3.0).
// Only these pieces of the 2008 material can reach the renderer. The camera
// no longer projects the facade, people or overhanging trees on any surface.
export const swatches = {
  plaster: [380, 616, 421, 653],
  shaft: [705, 818, 736, 1084],
  glass: [1034, 779, 1055, 798],
  dark: [1002, 986, 1032, 1063],
}

const ivory = 0xfff9ef,
  rose = 0xd78880,
  coral = 0xbe726c,
  stone = 0x78675d,
  metal = 0xa59486
export function buildCinema({ group, p, elevation, map, finishes = {} }) {
  const [x0, z0] = p[0],
    w = Math.hypot(p[2][0] - x0, p[2][1] - z0)
  const dx = (p[2][0] - x0) / w,
    dz = (p[2][1] - z0) / w,
    c = w * 0.5,
    spring = 8.62,
    radius = 3.48,
    lip = 1.48,
    back = -1.92
  // The observed top-of-capital to column-pitch ratio is about 1.54.
  // Apply this correction above the stone landing only. Scale the radial
  // axes with it so the barrel and fanlight remain circular, not elliptical.
  const scale = 0.81
  const l = c - radius * scale,
    r = c + radius * scale,
    floor = 1.22,
    eaves = 8.79,
    peak = 14.83
  const pos = [],
    uv = [],
    survey = [],
    colors = [],
    index = [],
    smooth = [],
    finish = []
  const paint = new THREE.Color()
  // Winding matters even on DoubleSide: the directional shadow normal
  // offset must push a receiver away from the caster, not into the wall.
  function face(vertices, tint, clip, flip = false) {
    const n = pos.length / 3
    paint.setHex(tint)
    // Retain metric mortar scale on transverse faces, soffits and the
    // curved portico. UVs of the source crops are a separate channel.
    const [a, b, v] = vertices,
      aX = b[0] - a[0],
      aY = b[1] - a[1],
      aD = b[2] - a[2]
    const bX = v[0] - a[0],
      bY = v[1] - a[1],
      bD = v[2] - a[2]
    const nX = Math.abs(aY * bD - aD * bY),
      nY = Math.abs(aD * bX - aX * bD),
      nD = Math.abs(aX * bY - aY * bX)
    const plaster =
      clip === swatches.plaster ||
      clip === swatches.shaft ||
      tint === ivory ||
      tint === rose ||
      tint === coral
    const side = nX > nD && nX > nY,
      horizontal = nY > nX && nY > nD
    for (const [i, [x, y, d]] of vertices.entries()) {
      pos.push(
        x0 + dx * x - dz * d,
        elevation + (y > floor ? floor + (y - floor) * scale : y),
        z0 + dz * x + dx * d,
      )
      const u = clip ? clip[i === 1 || i === 2 ? 2 : 0] / 1800 : -1
      const v = clip ? 1 - clip[i < 2 ? 3 : 1] / 1350 : -1
      uv.push(u, v)
      survey.push(u, v, 1)
      finish.push((side ? d : x) * 0.373, (horizontal ? d : y) * 0.373, plaster ? 1 : 0)
      colors.push(paint.r, paint.g, paint.b)
      if (i >= 2) {
        if (flip) index.push(n, n + i, n + i - 1)
        else index.push(n, n + i - 1, n + i)
      }
    }
  }
  const flat = (a, b, y, z, d, tint, clip) =>
    face(
      [
        [a, y, d],
        [b, y, d],
        [b, z, d],
        [a, z, d],
      ],
      tint,
      clip,
    )
  function box(a, b, y, z, d, f, tint, clip) {
    flat(a, b, y, z, f, tint, clip)
    flat(b, a, y, z, d, tint)
    for (const x of [a, b])
      face(
        [
          [x, y, d],
          [x, y, f],
          [x, z, f],
          [x, z, d],
        ],
        tint,
        null,
        x === b,
      )
    for (const h of [y, z])
      face(
        [
          [a, h, d],
          [b, h, d],
          [b, h, f],
          [a, h, f],
        ],
        tint,
        null,
        h === z,
      )
  }
  function strip(x, y, X, Y, t, d, f, tint) {
    const h = Math.hypot(X - x, Y - y),
      u = ((t * (y - Y)) / h) * 0.5,
      v = ((t * (X - x)) / h) * 0.5
    const q = [
      [x - u, y - v],
      [X - u, Y - v],
      [X + u, Y + v],
      [x + u, y + v],
    ]
    face(
      q.map((a) => [...a, f]),
      tint,
    )
    for (let i = 0; i < 4; i++) {
      const a = q[i],
        b = q[(i + 1) % 4]
      face(
        [
          [...a, d],
          [...b, d],
          [...b, f],
          [...a, f],
        ],
        tint,
      )
    }
  }
  // Surveyed right-hand return. Only the first three bays have
  // photographic support. Their continuation into the courtyard is plain.
  function south() {
    const a = back - 10.95
    const panel = (start, end, y, z, x, t, clip) =>
      face(
        [
          [x, y, start],
          [x, y, end],
          [x, z, end],
          [x, z, start],
        ],
        t,
        clip,
        true,
      )
    const course = (d, f, y, z, t) => panel(d, f, y, z, w, t, t === rose ? swatches.plaster : null)
    // The side opening is lower than the raised colonnade. Do not extend
    // the 1.22 m podium through it. The threshold is estimated from the
    // visible base course and local terrain, not a measured step count.
    course(a, back, -6, -0.02, 0x92847d)
    course(a, back, -0.02, 0.13, 0xab9d96)
    course(a, back, 4.82, 6.11, rose)
    course(a, back, 6.86, 8.35, rose)
    course(a, back, 8.35, eaves, ivory)
    const stations = [back - 2.12, back - 5.5, back - 8.91]
    let u = back
    for (const [i, d] of stations.entries()) {
      const start = d - 0.74,
        stop = d + 0.74,
        base = i ? 1.86 : 0.13
      course(stop, u, 0.13, 4.82, rose)
      course(stop, u, 6.11, 6.86, rose)
      u = start
      if (i) course(start, stop, 0.13, base, rose)
      else {
        for (let j = 0; j < 3; j++)
          box(
            w - 0.04,
            w + 0.77 - j * 0.246,
            -1.7 - j * 0.01,
            0.123 - j * 0.169,
            start - 0.169 + 0.028 * j,
            stop + 0.169 - 0.028 * j,
            0xb6aaa0,
          )
      }
      course(start, stop, 4.22, 4.82, rose)
      for (const edge of [start, stop]) {
        box(w - 0.19, w + 0.127, base, 4.25, edge - 0.09, edge + 0.09, ivory)
        box(w - 0.17, w + 0.046, 6.11, 6.86, edge - 0.032, edge + 0.032, 0xd4cabe)
      }
      panel(start, stop, 6.11, 6.86, w - 0.136, 0x697772)
      panel(start, stop, base, 4.22, w - 0.15, 0x6a6b69, i ? swatches.glass : null)
      for (const h of [6.11, 6.86])
        box(w - 0.16, w + 0.072, h - 0.045, h + 0.045, start - 0.045, stop + 0.045, 0xdad1c0)
      for (const h of [base, 4.22])
        box(w - 0.18, w + 0.125, h - 0.086, h + 0.086, start - 0.1, stop + 0.1, ivory)
      box(w - 0.154, w - 0.078, base, 4.22, d - 0.037, d + 0.037, i ? ivory : 0x626664)
      box(w - 0.146, w - 0.072, 3.8, 3.868, start, stop, ivory)
      for (let k = 0; k < 12; k++) {
        const point = (j, x) => [
          x,
          4.22 + 0.572 * Math.sin((j * Math.PI) / 12),
          d + 0.811 * Math.cos((j * Math.PI) / 12),
        ]
        face([[w + 0.11, 4.22, d], point(k, w + 0.11), point(k + 1, w + 0.11)], ivory)
        face([point(k, w), point(k + 1, w), point(k + 1, w + 0.11), point(k, w + 0.11)], ivory)
      }
    }
    for (const [y, z] of [
      [0.13, 4.82],
      [6.11, 6.86],
    ])
      course(a, u, y, z, rose)
    for (let i = 0; i < 9; i++) {
      const d = back - (i + 0.55) * 1.21
      box(w - 0.032, w + 0.12, 7.67, 8.24, d - 0.166, d + 0.166, ivory)
    }
    for (const h of [7.6, 8.05, 8.36, 8.53]) box(w - 0.03, w + 0.21, h, h + 0.093, a, back, ivory)
    for (let i = 0; i < 10; i++) {
      const pipe = (j, y, f) => [
        w + f + 0.075 * Math.cos((j * Math.PI) / 5),
        y,
        back - 0.593 + 0.075 * Math.sin((j * Math.PI) / 5),
      ]
      for (const [[a, u], [b, v]] of [
        [
          [0.037, 0.294],
          [0.467, 0.14],
        ],
        [
          [0.467, 0.14],
          [7.81, 0.14],
        ],
        [
          [7.81, 0.14],
          [8.49, 0.352],
        ],
        [
          [8.49, 0.352],
          [8.87, 0.352],
        ],
      ]) {
        face([pipe(i, a, u), pipe(i + 1, a, u), pipe(i + 1, b, v), pipe(i, b, v)], 0xe5ddd4)
      }
    }
    return a
  }
  const southLimit = south()
  // The return follows every surveyed bend of the rear, not a second
  // rectangle or a re-use of the front. The axial bays of the rear are
  // supported by a different camera, looking uphill in April 2021.
  const ring = [
    [0, back],
    [w, back],
    ...p.slice(3).map(([x, z]) => [(x - x0) * dx + (z - z0) * dz, (z - z0) * dx - (x - x0) * dz]),
  ]

  // Unroll each rear edge in its own local frame. p5→p9 has four
  // windowed faces; p3→p4 and p10→p11 are the flat shoulders.
  function rear(i) {
    const [x, z] = ring[i],
      [X, Z] = ring[i + 1],
      len = Math.hypot(X - x, Z - z)
    const left = i === 2,
      right = i === 9,
      wide = i >= 4 && i < 8
    const pt = (s, y, d = 0) => [
      x + ((X - x) * s - (Z - z) * d) / len,
      y,
      z + ((Z - z) * s + (X - x) * d) / len,
    ]
    const panel = (a, b, u, v, tint, d = 0, tex) =>
      face([pt(a, u, d), pt(b, u, d), pt(b, v, d), pt(a, v, d)], tint, tex)
    const jamb = (a, b, y, z, d, tint) => {
      panel(a, b, y, z, tint, d)
      for (const s of [a, b]) face([pt(s, y, -0.149), pt(s, z, -0.149), pt(s, z, d), pt(s, y, d)], tint)
      for (const h of [y, z]) face([pt(a, h, -0.149), pt(b, h, -0.149), pt(b, h, d), pt(a, h, d)], tint)
    }
    const wall = (a, b, y, z) => panel(a, b, y, z, 0xc9797b, 0, swatches.plaster)
    panel(0, len, -6, -2.14, 0x92877e)
    panel(0, len, -2.14, -1.88, 0xbdafa1)
    const axes = left ? [0.158, 0.487, 0.81] : right ? [0.246, 0.58] : wide ? [0.5] : []
    let prev = 0
    for (const at of axes) {
      const u = len * at,
        t = wide ? 0.982 : 0.626,
        a = u - t,
        b = u + t,
        lo = wide ? -0.453 : -0.48,
        hi = wide ? 3.77 : 2.08
      wall(prev, a, -1.88, 7.88)
      wall(a, b, -1.88, lo)
      wall(a, b, hi, 7.88)
      panel(a, b, lo, hi, 0xacc4d7, -0.137, swatches.glass)
      const trim = wide ? 0.073 : 0.123
      for (const edge of [a, b]) jamb(edge - trim, edge + trim, lo, hi, 0.117, ivory)
      jamb(a - 0.125, b + 0.125, lo - 0.121, lo + 0.053, 0.177, ivory)
      jamb(a - 0.111, b + 0.111, hi - 0.048, hi + 0.09, 0.109, ivory)
      for (const q of wide ? [-0.343, 0.343] : [0])
        jamb(u + q - 0.043, u + q + 0.043, lo, hi, -0.051, 0xdedbcf)
      panel(a, b, hi - 0.58, hi - 0.514, 0xe2dbd2, -0.038)
      if (!wide) {
        const point = (k, d) =>
          pt(u + 0.742 * Math.cos((k * Math.PI) / 10), hi + 0.558 * Math.sin((k * Math.PI) / 10), d)
        for (let j = 0; j < 10; j++) {
          face([pt(u, hi, 0.103), point(j, 0.103), point(j + 1, 0.103)], ivory)
          face([point(j, 0), point(j + 1, 0), point(j + 1, 0.103), point(j, 0.103)], ivory)
        }
        jamb(u - 0.415, u + 0.415, 5.75, 6.51, 0.063, 0xd8c6b7)
        panel(u - 0.344, u + 0.344, 5.831, 6.437, 0x645d59, 0.074)
      }
      prev = b
    }
    wall(prev, len, -1.88, 7.88)
    panel(0, len, 7.88, 8.48, 0xb76060)
    panel(0, len, 8.48, eaves, ivory)
    jamb(0, len, 7.79, 7.918, 0.128, ivory)
    jamb(0, len, 8.425, 8.564, 0.229, ivory)
    const count = Math.max(2, Math.round(len / 1.1))
    for (let j = 0; j < count; j++) {
      const t = ((j + 0.5) * len) / count
      jamb(t - 0.142, t + 0.142, 7.82, 8.39, 0.167, ivory)
    }
    if (i >= 4 && i <= 8) {
      // End-on views cannot distinguish a full shaft from a pilaster at
      // both ends. Use a shallow engaged profile there, not a second row.
      const tip = i === 4 || i === 8
      for (let k = 0; k < 12; k++) {
        const point = (j, y, f) =>
          pt(Math.sin((j * Math.PI) / 6) * f, y, 0.072 + Math.cos((j * Math.PI) / 6) * f * (tip ? 0.62 : 1))
        for (const [[a, u], [b, v]] of [
          [
            [-2.15, 0.482],
            [-1.83, 0.482],
          ],
          [
            [-1.83, 0.426],
            [7.38, 0.362],
          ],
          [
            [7.38, 0.362],
            [7.51, 0.491],
          ],
          [
            [7.51, 0.491],
            [7.87, 0.491],
          ],
        ])
          face([point(k, a, u), point(k + 1, a, u), point(k + 1, b, v), point(k, b, v)], ivory)
      }
    }
  }
  for (let i = 1; i < ring.length; i++) {
    if (i >= 2 && i <= 9) {
      rear(i)
      continue
    }
    const [a, d] = i === 1 ? [w, southLimit] : ring[i],
      [b, f] = ring[(i + 1) % ring.length]
    const y1 = i === 1 ? 0.13 : -2.14,
      y2 = i === 1 ? -2.14 : 1.02
    face(
      [
        [a, -6, d],
        [b, -6, f],
        [b, y2, f],
        [a, y1, d],
      ],
      0x92847d,
    )
    face(
      [
        [a, y1, d],
        [b, y2, f],
        [b, 8.48, f],
        [a, 8.48, d],
      ],
      0xc9797b,
      swatches.plaster,
    )
    face(
      [
        [a, 8.48, d],
        [b, 8.48, f],
        [b, eaves, f],
        [a, eaves, d],
      ],
      ivory,
    )
  }
  const end = Math.max(ring[2][1], ring.at(-1)[1]) + 0.05
  for (const tri of THREE.ShapeUtils.triangulateShape(
    ring.map((q) => new THREE.Vector2(...q)),
    [],
  ))
    face(
      tri.map((i) => [ring[i][0], eaves, ring[i][1]]),
      0x897e76,
    )
  const roof = (x) => peak - (Math.abs(x - c) * (peak - eaves)) / c
  face(
    [
      [0, eaves, end],
      [w, eaves, end],
      [c, peak, end],
    ],
    0xc58378,
  )
  for (const x of [0, w]) {
    face(
      [
        [x, eaves, lip],
        [x, eaves, end],
        [c, peak, end],
        [c, peak, lip],
      ],
      0x675f5a,
      null,
      x === 0,
    )

    const near = x === 0 ? l : r
    face(
      [
        [x, eaves, lip],
        [near, eaves, lip],
        [near, roof(near), lip],
      ],
      rose,
      swatches.plaster,
      x === w,
    )
    strip(x, eaves, c, peak, 0.39, lip - 0.05, lip + 0.28, ivory)
    strip(x, eaves + 0.2, c, peak + 0.2, 0.075, lip - 0.06, lip + 0.34, 0x806660)
    strip(x, eaves - 0.27, c, peak - 0.27, 0.083, lip - 0.06, lip + 0.14, ivory)
  }
  // Two architraves, with a second return beside the entrance.
  for (const [a, b] of [
    [0, l],
    [r, w],
  ]) {
    flat(a, b, floor, 7.1, back, coral, swatches.plaster)
    box(a, b, 7.04, eaves, back + 0.002, lip - 0.01, rose, swatches.plaster)
    for (const [y, h, d] of [
      [7.04, 0.1, 0.07],
      [7.6, 0.085, 0.057],
      [8.05, 0.072, 0.097],
      [8.36, 0.16, 0.17],
      [8.52, 0.11, 0.25],
      [8.64, 0.084, 0.33],
    ]) {
      box(a - 0.03, b + 0.03, y, y + h, lip - 0.04, lip + d, ivory)
    }
    for (let n = 0; n < 11; n++) {
      const x = a + ((b - a) * (n + 0.5)) / 11
      box(x - 0.17, x + 0.17, 7.67, 8.24, lip - 0.02, lip + 0.113, ivory)
    }
    // The roof-line folds forward over the innermost bay. Carry
    // the frieze round *both* outer returns instead of ending in midair.
    const inside = a === 0 ? b : a,
      outside = a === 0 ? a : b
    const stop = inside + (a === 0 ? -4.21 : 4.21)
    const [A, B] = [inside, stop].sort((a, b) => a - b)
    box(A, B, 8.73, 9.21, lip - 0.19, lip + 0.248, rose)
    for (const [h, t, d] of [
      [9.02, 0.12, 0.324],
      [9.15, 0.095, 0.447],
      [9.226, 0.052, 0.5],
    ])
      box(A - 0.079, B + 0.079, h, h + t, lip - 0.16, lip + d, ivory)
    const dir = a === 0 ? -1 : 1
    for (const [h, t, d] of [
      [7.04, 0.1, 0.07],
      [7.6, 0.085, 0.057],
      [8.05, 0.072, 0.097],
      [8.36, 0.16, 0.17],
      [8.52, 0.11, 0.25],
      [8.64, 0.084, 0.33],
    ]) {
      const edge = outside + dir * d
      box(Math.min(outside, edge), Math.max(outside, edge), h, h + t, back + 0.003, lip - 0.05, ivory)
    }
    for (const u of [-1.47, -0.26, 0.953])
      box(outside - 0.118, outside + 0.118, 7.67, 8.24, u - 0.161, u + 0.161, ivory)
    const pier = a === 0 ? b : a
    box(pier - 0.098, pier + 0.098, floor, spring, back, lip - 0.39, coral)
  }
  // Each of the two arcades has four bays. The right end is partly
  // occluded in 2008; the 2021 view checks the spacing independently.
  const profile = [
    [1.35, 0.567],
    [1.44, 0.567],
    [1.49, 0.505],
    [1.56, 0.529],
    [1.61, 0.495],
    [6.62, 0.445],
    [6.69, 0.501],
    [6.75, 0.477],
    [6.85, 0.562],
    [6.96, 0.572],
  ]
  for (const side of [-1, 1]) {
    const axis = (x) => c + side * (c - x)
    for (let j = 0; j < 6; j++) {
      const x = axis(0.65 + (j % 5) * 3.083),
        d = j === 5 ? -1.488 : 0.954
      box(x - 0.625, x + 0.625, floor, 1.359, d - 0.625, d + 0.625, 0xb7a392)
      box(x - 0.627, x + 0.627, 6.95, 7.073, d - 0.627, d + 0.627, ivory)
      for (let i = 0; i < 16; i++) {
        const pt = (n, [h, rad]) => [
          x + rad * Math.sin((n * Math.PI) / 8),
          h,
          d + rad * Math.cos((n * Math.PI) / 8),
        ]
        for (let k = 1; k < profile.length; k++) {
          const a = profile[k - 1],
            b = profile[k]
          if (k === 5) smooth.push([pos.length / 3, i])
          face([pt(i, a), pt(i + 1, a), pt(i + 1, b), pt(i, b)], ivory, k === 5 ? swatches.shaft : null)
        }
      }
    }
    const bin = axis(13.69)
    box(bin - 0.209, bin + 0.209, floor, floor + 0.71, 1.277, 1.72, 0x515451)
    box(bin - 0.215, bin + 0.215, floor + 0.712, floor + 0.795, 1.257, 1.75, 0x333735)
    for (const u of [8.14, 11.21]) {
      const x = axis(u)
      box(x - 0.86, x + 0.86, 2.12, 4.52, back, back + 0.152, 0x68544d)
      flat(x - 0.79, x + 0.79, 2.2, 4.44, back + 0.158, 0xe9e6e3)
      for (const z of [2.12, 4.49])
        box(x - 0.87, x + 0.87, z, z + 0.034, back + 0.141, back + 0.227, 0xac9787)
      for (const a of [-0.85, 0.85])
        box(x + a - 0.019, x + a + 0.019, 2.14, 4.49, back + 0.14, back + 0.216, 0xa99f8d)
    }
  }
  // The two wings stop at a true barrel vault; the fanlight sits at its
  // back. The open lower edge of the vault never gets a flat overlay.
  const arch = (a, t, d) => [c + scale * t * Math.cos(a), spring + t * Math.sin(a), d]
  const count = 32
  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI) / count,
      b = ((i + 1) * Math.PI) / count
    const A = arch(a, radius, lip),
      B = arch(b, radius, lip)
    const high = (x) => [x, roof(x), lip]
    face([A, high(A[0]), high(B[0]), B], rose, swatches.plaster)
    face([A, B, arch(b, radius, back), arch(a, radius, back)], 0xe4c6b8)
    face([[c, spring, back], arch(a, radius, back), arch(b, radius, back)], 0xa5bcce, swatches.glass)
    for (const [t, h, d, f, tint] of [
      [radius, 0.29, lip, lip + 0.18, ivory],
      [radius + 0.33, 0.075, lip, lip + 0.125, ivory],
      [radius + 0.456, 0.066, lip, lip + 0.117, ivory],
      [radius - 0.54, 0.08, back, back + 0.06, ivory],
      [1.63, 0.085, back, back + 0.06, ivory],
      [0.59, 0.07, back, back + 0.06, ivory],
    ]) {
      face([arch(a, t, f), arch(a, t + h, f), arch(b, t + h, f), arch(b, t, f)], tint)
      for (const u of [t, t + h]) face([arch(a, u, d), arch(a, u, f), arch(b, u, f), arch(b, u, d)], tint)
    }
    if (i % 4 === 0) {
      const [x, y] = arch(a, radius, back)
      strip(c, spring, x, y, 0.069, back, back + 0.079, ivory)
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.17) * Math.PI) / 12,
      b = ((i + 0.83) * Math.PI) / 12
    for (const z of [-1.57, -0.15]) {
      const arc = (t, d, r = radius - 0.055) => arch(t, r, d)
      face([arc(a, z), arc(b, z), arc(b, z + 1.01), arc(a, z + 1.01)], 0xbda091)
      const at = (d, k) => arc(d, k, radius - 0.107)
      for (const q of [a, b]) face([arc(q, z), at(q, z), at(q, z + 1.01), arc(q, z + 1.01)], 0xf3ddcb)
      for (const k of [z, z + 1.01]) face([arc(a, k), arc(b, k), at(b, k), at(a, k)], 0xf3ddcb)
      for (const q of [a, b])
        face([at(q - 0.015, z), at(q + 0.015, z), at(q + 0.015, z + 1.01), at(q - 0.015, z + 1.01)], 0xe6d4bb)
      for (const k of [z, z + 1.01])
        face([at(a, k - 0.044), at(b, k - 0.044), at(b, k + 0.044), at(a, k + 0.044)], 0xe6d4bb)
    }
  }
  // Three glazed sections above a deep double-leaf portal, with two
  // narrow side lights. No movie graphics or old shop signs are re-used.
  flat(l, r, floor, spring, back - 0.045, 0xefe3d5)
  for (let i = -1; i <= 1; i++) {
    const x = c + i * 2.08 * scale
    flat(x - scale, x + scale, 5.87, spring, back, 0xb8ced8, swatches.glass)
    for (const u of [-1, -0.33, 0.33, 1])
      box(x + u * scale - 0.026, x + u * scale + 0.026, 5.83, spring, back + 0.003, back + 0.077, ivory)
  }
  for (const y of [5.82, 6.45, 7.22, 7.95, spring])
    box(l + 0.26, r - 0.26, y - 0.04, y + 0.04, back + 0.002, back + 0.087, ivory)
  for (const [y, d] of [
    [5.09, 0.12],
    [5.22, 0.19],
    [5.34, 0.27],
    [5.53, 0.125],
  ])
    box(l, r, y, y + 0.116, back - 0.065, back + d, ivory)
  for (let j = 0; j < 25; j++) {
    const a = l + 0.12 + ((r - l - 0.24) * j) / 24
    box(a - 0.045, a + 0.045, 4.935, 5.104, back + 0.023, back + 0.121, ivory)
  }
  for (const side of [-1, 1]) {
    const x = c + side * 2.56 * scale
    box(x - 0.58, x + 0.58, floor, 4.94, back - 0.064, back + 0.09, ivory)
    flat(x - 0.45, x + 0.45, floor + 0.21, 4.75, back + 0.096, 0xdedbc8, swatches.dark)
    box(x - 0.515, x + 0.515, 2.67, 2.736, back + 0.095, back + 0.14, ivory)
    const u = c + side * 0.65
    box(u - 0.65, u + 0.65, floor, 4.88, back - 0.063, back + 0.117, ivory)
    flat(u - 0.565, u + 0.565, 2.026, 4.017, back + 0.129, 0xffffff, swatches.dark)
    flat(u - 0.565, u + 0.565, 4.138, 4.761, back + 0.127, 0xffffff, swatches.dark)
    box(c + side * 0.143 - 0.031, c + side * 0.143 + 0.031, 2.2, 2.81, back + 0.136, back + 0.24, metal)
  }
  // The mapped flight continues outside the porch. See cinema-court.js.
  box(0, w, -5, floor, back - 0.15, 2.34, stone)
  const title = 'ПОБЕДА'
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (0.765 - i * 0.106)
    castLetter(
      face,
      title[i],
      c + 4.7 * scale * Math.cos(a),
      spring + 4.7 * Math.sin(a),
      a - Math.PI / 2,
      0.987,
      lip,
    )
  }
  for (let i = 0; i < 4; i++) castLetter(face, 'КИНО'[i], c - 8.02 + i * 1.012, 10.32, 0, 0.884, lip)
  for (let i = 0; i < 5; i++) castLetter(face, 'ТЕАТР'[i], c + 4.14 + i * 1.047, 10.32, 0, 0.884, lip)
  const geometry = new THREE.BufferGeometry()
  for (const [name, data, size] of [
    ['position', pos, 3],
    ['color', colors, 3],
    ['survey', survey, 3],
    ['uv', uv, 2],
    ['finish', finish, 3],
  ])
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(data, size))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  for (const [k, i] of smooth) {
    for (const [j, n] of [i, i + 1, i + 1, i].entries()) {
      const s = Math.sin((n * Math.PI) / 8),
        t = Math.cos((n * Math.PI) / 8)
      geometry.attributes.normal.setXYZ(k + j, dx * s - dz * t, 0.0098, dz * s + dx * t)
    }
  }
  // Shared CC0 fine plaster maps add no download. The small fallback
  // (e.g. geometry tests without a scene) still uses the calibrated chips.
  const detail = !!(finishes.wall && finishes.wallNormal)
  const reflectSky = !!(finishes.daySky && finishes.sky)
  const reflection = { value: finishes.daySky }
  if (reflectSky)
    group.userData.setDusk = (dusk) => {
      reflection.value = dusk ? finishes.sky : finishes.daySky
    }
  const material = new THREE.MeshLambertMaterial({
    map,
    side: THREE.DoubleSide,
    toneMapped: false,
    vertexColors: true,
    normalMap: detail ? finishes.wallNormal : null,
    normalScale: new THREE.Vector2(0.57, 0.57),
  })
  material.customProgramCacheKey = () => 'Pobeda-v2-' + Number(detail) + Number(reflectSky)
  material.onBeforeCompile = (shader) => {
    if (reflectSky) {
      shader.uniforms.glazingDome = reflection
      shader.fragmentShader = '#define GLAZING_DOME\nuniform sampler2D glazingDome;\n' + shader.fragmentShader
    }
    if (detail) {
      shader.uniforms.lime = { value: finishes.wall }
      shader.vertexShader =
        'attribute vec3 finish; varying vec3 vFinish;\n' +
        shader.vertexShader.replace(
          '#include <uv_vertex>',
          '#include <uv_vertex>\n vFinish=finish; vNormalMapUv=finish.xy;',
        )
      shader.fragmentShader = 'uniform sampler2D lime; varying vec3 vFinish;\n' + shader.fragmentShader
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        'if(vFinish.z>.5){\n#include <normal_fragment_maps>\n}',
      )
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
    #ifdef USE_NORMALMAP
    if(vFinish.z>.5) {
     vec3 limeAlbedo=texture2D(lime,vFinish.xy).rgb*vec3(1.91,2.14,2.55);
     diffuseColor.rgb*=clamp(mix(vec3(1.),limeAlbedo,1.42),.59,1.30);
    }
    #endif
    if(vMapUv.x>0.0){
      vec2 texels = vMapUv*vec2(textureSize(map,0));
      float m = clamp(log2(max(length(dFdx(texels)),length(dFdy(texels)))),0.,1.0);
      vec3 sampleRGB = textureLod(map,vMapUv,m).rgb;
      if(vMapUv.x > 0.53){
       float edge = 1.0-abs(dot(normalize(vViewPosition),normalize(vNormal)));
       vec3 sky=vec3(.18,.26,.34)*pow(edge,3.);
       #ifdef GLAZING_DOME
         // Same orientation as the scene sky. Blend the upper view,
         // not an unrelated street photo, into the glass at grazing angles.
         vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normalize(vNormal)),viewMatrix);
         float azimuth=atan(ray.z,ray.x)-atan(124.,-68.);
         float elevation=asin(clamp(ray.y,0.,1.));
         vec2 st=vec2(.598+azimuth/6.2831853,.5+elevation/3.1415926);
         vec3 hazy=textureLod(glazingDome,st,1.3).rgb;
         sky+=hazy*mix(.08,.72,smoothstep(-.02,.37,ray.y));
       #endif
       sampleRGB=vMapUv.y>.36 ? sampleRGB*2.7+sky : sampleRGB+vec3(.015,.020,.023)+sky;
      }
      diffuseColor.rgb *= sampleRGB;
    }
   `,
    )
  }
  const mesh = new THREE.Mesh(geometry, material)
  mesh.name = 'Кинотеатр «Победа» · портик и корпус'
  mesh.castShadow = mesh.receiveShadow = true
  group.add(mesh)
}
// Outlines from the project's original cast-letter model in heritage.js.
// The two extra glyphs complete the ТЕАТР inscription on the right wing.
const foundry = {
  Т: [
    [
      0, 7.15, 0, 10, 10, 10, 10, 7.15, 8.4, 7.15, 8.4, 8.41, 6.06, 8.41, 6.06, 1.1, 7.08, 1.1, 7.08, 0, 2.92,
      0, 2.92, 1.1, 3.94, 1.1, 3.94, 8.41, 1.6, 8.41, 1.6, 7.15,
    ],
  ],
  Р: [
    [
      0, 0, 4.16, 0, 4.16, 1.12, 3, 1.12, 3, 4.04, 8, 4.04, 10, 5.86, 10, 8.16, 8, 10, 0, 10, 0, 8.9, 1, 8.9,
      1, 1.12, 0, 1.12,
    ],
    [3, 5.55, 3, 8.49, 7, 8.49, 7.7, 7.8, 7.7, 6.24, 7, 5.55],
  ],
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
function castLetter(face, letter, x, y, angle, height, lip) {
  const parts = foundry[letter].map((path) => {
    const ring = []
    for (let i = 0; i < path.length; i += 2) ring.push(new THREE.Vector2(path[i] - 5, path[i + 1] - 5))
    return ring
  })
  const place = (p, z) => {
    const u = p.x * 0.084 * 0.81 * height,
      v = p.y * 0.1 * height
    return [
      x + u * Math.cos(angle) - 0.81 * v * Math.sin(angle),
      y + (u / 0.81) * Math.sin(angle) + v * Math.cos(angle),
      z,
    ]
  }
  const pts = parts.flat()
  for (const tri of THREE.ShapeUtils.triangulateShape(parts[0], parts.slice(1)))
    face(
      tri.map((i) => place(pts[i], lip + 0.232)),
      ivory,
    )
  for (const ring of parts)
    ring.forEach((v, i) => {
      const b = ring[(i + 1) % ring.length]
      face([place(v, lip), place(b, lip), place(b, lip + 0.232), place(v, lip + 0.232)], 0x896555)
    })
}
