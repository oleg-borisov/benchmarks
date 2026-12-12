import * as T from 'three'
const photos = {
  0: {
    url: 'https://commons.wikimedia.org/wiki/File:Орёл,_Гостиная_улица,_2_(1).jpg',
    author: 'AndyVolykhov',
    license: 'CC BY-SA 4.0',
    role: 'texture',
  },
  1: {
    url: 'https://commons.wikimedia.org/wiki/File:Орёл,_Гостиная_улица,_2_(2).jpg',
    author: 'AndyVolykhov',
    license: 'CC BY-SA 4.0',
    role: 'texture',
  },
  2: {
    url: 'https://commons.wikimedia.org/wiki/File:Орёл,_Гостиная,_2_(1).jpg',
    author: 'Sviraman',
    license: 'CC BY-SA 4.0',
    role: 'texture',
  },
  3: {
    url: 'https://commons.wikimedia.org/wiki/File:Орёл,_Гостиная,_2_(2).jpg',
    author: 'Sviraman',
    license: 'CC BY-SA 4.0',
    role: 'texture',
  },
  4: {
    url: 'https://commons.wikimedia.org/wiki/File:Орёл,_Гостиная,_2_(3).jpg',
    author: 'Sviraman',
    license: 'CC BY-SA 4.0',
    role: 'texture',
  },
  5: {
    url: 'https://commons.wikimedia.org/wiki/File:Орёл,_Гостиная,_2_(4).jpg',
    author: 'Sviraman',
    license: 'CC BY-SA 4.0',
    role: 'texture',
  },
  9: {
    url: 'https://commons.wikimedia.org/wiki/File:Орёл,_Торговые_ряды,_Гостиная_улица,_2А.jpg',
    author: 'А.Кудрявцева',
    license: 'CC BY-SA 3.0',
    role: 'geometry',
  },
  11: {
    url: 'https://commons.wikimedia.org/wiki/File:Орловский_краеведческий_музей.jpg',
    author: 'Skklm15',
    license: 'CC BY-SA 4.0',
    role: 'validation',
  },
  12: {
    url: 'https://commons.wikimedia.org/wiki/File:Торговые_ряды_(Гостиный_двор),_16.04.2012_-_panoramio.jpg',
    author: 'Vadim Zhivotovsky',
    license: 'CC BY 3.0',
    role: 'texture',
  },
  13: {
    url: 'https://commons.wikimedia.org/wiki/File:Торговые_ряды_(Гостиный_двор).JPG',
    author: 'А.Кудрявцева',
    license: 'CC BY-SA 3.0',
    role: 'geometry',
  },
  19: {
    url: 'https://commons.wikimedia.org/wiki/File:Торговые_ряды2.jpg',
    author: 'Krasov vadim',
    license: 'CC BY-SA 4.0',
    role: 'validation',
  },
}
const uvRects = {
  marble: [8, 8, 168, 432],
  inner: [192, 8, 180, 432],
  tile: [388, 8, 384, 192],
  vault: [388, 216, 112, 96],
  latch: [516, 216, 100, 182],
  paired: [632, 216, 80, 224],
  blind: [728, 216, 80, 224],
  top0: [824, 8, 64, 100],
  top1: [904, 8, 64, 100],
  top2: [824, 124, 64, 100],
  top3: [904, 124, 64, 100],
  top4: [824, 240, 64, 100],
  top5: [904, 240, 64, 100],
  arc0: [8, 456, 68, 146],
  arc1: [92, 456, 68, 146],
  arc2: [176, 456, 68, 146],
  balcony: [260, 456, 128, 44],
  granite: [404, 456, 96, 78],
  patina: [516, 456, 92, 84],
  shops: [624, 456, 108, 180],
  panel: [748, 456, 84, 136],
  cornice: [8, 659, 368, 44],
  balustrade: [8, 726, 144, 61],
  brick: [168, 726, 68, 124],
  closure: [252, 726, 88, 157],
  ac: [484, 726, 85, 72],
  acside: [585, 726, 36, 72],
  base: [637, 726, 116, 188],
  steps: [769, 726, 133, 44],
  shop2: [918, 726, 78, 144],
  backs: [852, 456, 74, 164],
}
function batch(name) {
  const p = [],
    uv = [],
    rgb = [],
    idx = [],
    shell = []
  let structural = false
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
          if (structural) shell.push(d - n - 2, d - n - 1, d, d - n - 2, d, d - 1)
        }
      }
  }
  function quad(a, b, c, d, shade) {
    const k = p.length / 3
    for (const v of [a, b, c, d]) vertex(v, [0, 0], shade)
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
    if (structural) shell.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  function finish(material) {
    const geo = new T.BufferGeometry()
    geo.setIndex(idx)
    if (shell.length) {
      geo.userData.core = new T.BufferAttribute(new geo.index.array.constructor(shell), 1)
      geo.userData.full = geo.index
    }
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
    structural: (value) => {
      structural = value
    },
    grid,
    quad,
    finish,
    face(v, t, c) {
      for (let i = 0; i < 3; i++) {
        const k = vertex(v[i], t[i], c)
        idx.push(k)
        if (structural) shell.push(k)
      }
    },
  }
}

export const ids = ['w102396957', 'w181023085', 'w102398229', 'w181023084']
const axes = [-185.14, 195.51, Math.atan2(195.51 - 92.33, 185.14 - 79.1)]
const osm = (id) => ({
  url: 'https://www.openstreetmap.org/way/' + id.slice(1),
  author: '© OpenStreetMap contributors',
  license: 'ODbL 1.0',
  role: 'geometry',
})
function survey() {
  const records = [
    [
      'Торговые ряды, Гостиная, 2 · краеведческий музей',
      [0, 1, 2, 3, 4, 5, 11, 12, 13, 19],
      [
        'Открытая уличная галерея с крестовыми сводами и мраморными устоями',
        'Пять арок торца, средний ризалит с высоким арочным порталом, спаренные окна, низкие балюстрады',
        'Обратный фасад с частично заложенными проёмами со стороны площади',
      ],
      [
        'Число пролётов длинного корпуса оценено по шагу соседнего крыла; отметки этажей по перспективе',
        'Раскладка отдельных глухих и открытых арок; повтор фотофрагментов по сходным деталям',
      ],
      ['Обмерный план и чердак', 'Актуальные витрины, проводка, интерьер и скрытые за деревьями проёмы'],
    ],
    [
      'Почтовый переулок · проезд Торговых рядов',
      [5, 9, 13],
      [
        'Привязка оси сквозного прохода по пешеходной линии w1125413370',
        'Пониженная вставка с профилированной аркой и плечами, отступ от фасада',
      ],
      ['Свод между двумя порталами, профиль, высота, форма северного устья'],
      ['Натурная ширина и фактура стен внутри прохода'],
    ],
    [
      'Торговые ряды · короткое крыло, Гостиная, 2 / 2А',
      [9, 13, 0, 1, 3, 5, 12],
      [
        'Шесть уличных арок с парными окнами над ними, наружная колонна и край торца видны на кадре 2009 года',
        'Три этажа, излом у проезда',
      ],
      [
        'Отделка и фотофрагменты взяты с соседнего крыла комплекса; ритм невидимой стороны по симметрии',
        'Положение глухих проёмов',
      ],
      ['Полный тыльный фасад короткого блока, поздние изменения вывесок и кровли'],
    ],
    [
      'Гостиная, 2 · одноэтажное примыкание',
      [],
      ['Контур и один этаж по картографической записи'],
      ['Нейтральное тело: высота и плоское покрытие'],
      ['Адресные фасады со всех сторон, окна, материал и актуальное назначение'],
    ],
  ]
  return records.map(([name, links, observed, inferred, missing], i) => ({
    id: ids[i],
    name,
    sources: [osm(ids[i]), ...(i === 1 ? [osm('w1125413370')] : []), ...links.map((j) => photos[j])],
    observed,
    inferred,
    missing,
    ...(i === 3 ? { status: 'footprint' } : {}),
  }))
}

export async function build({ map, land, baseURL = './gostinaya-capture/', quality = 'native', textures }) {
  const group = new T.Group()
  group.name = 'Гостиная · Торговые ряды и Почтовый переулок'
  const [ox, oz, yaw] = axes,
    ca = Math.cos(yaw),
    sa = Math.sin(yaw)
  group.position.set(ox, 0, oz)
  group.rotation.y = yaw
  const xy = (u, v) => [ox + u * ca + v * sa, oz - u * sa + v * ca]
  const local = ([x, z]) => [(x - ox) * ca - (z - oz) * sa, (x - ox) * sa + (z - oz) * ca]
  const rings = ids.map((id) => map.buildings.find((o) => o.id === id).p.map(local))
  const [long, path, short, shed] = rings
  const stone = batch('Аркады · точёные колонны, глубокие проёмы и своды')
  const skin = batch('Аркады · адресные фотофрагменты')
  const close = batch('Аркады · профили окон и водостоки')
  const rgb = (hex) => new T.Color(hex).toArray()
  const chalk = rgb(0xebe7da),
    light = rgb(0xdcd9cd),
    mint = rgb(0xb7d8c6),
    green = rgb(0x8dbfb1),
    grey = rgb(0x878786),
    roof = rgb(0x646e6a),
    iron = rgb(0x484745),
    soffit = rgb(0x969088),
    shadow = rgb(0x302d28)
  const multiply = (c, s) => c.map((x) => x * s)
  // The surveyed edges are not parallel; keep their surveyed lengths and normals.
  function edge(a, b, y = 0) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      dx = (b[0] - a[0]) / l,
      dz = (b[1] - a[1]) / l
    const f = (x, h, d) => [a[0] + x * dx - d * dz, y + h, a[1] + x * dz + d * dx]
    f.lengthM = l
    f.y = y
    return f
  }
  function block(f, x, y, z, w, h, d, c, out = stone) {
    const x0 = x - w / 2,
      x1 = x + w / 2,
      z0 = z - d / 2,
      z1 = z + d / 2
    const a = f(x0, y, z1),
      b = f(x1, y, z1),
      k = f(x1, y + h, z1),
      l = f(x0, y + h, z1)
    const p = f(x0, y, z0),
      q = f(x1, y, z0),
      r = f(x1, y + h, z0),
      s = f(x0, y + h, z0)
    out.quad(a, b, k, l, c)
    out.quad(q, p, s, r, c)
    out.quad(b, q, r, k, c)
    out.quad(p, a, l, s, c)
    out.quad(l, k, r, s, c)
    out.quad(p, q, b, a, multiply(c, 0.64))
  }
  function texture(id, fn, shade = 1, n = 1, m = 1, clampV = (u, v) => v) {
    const [x, y, w, h] = uvRects[id]
    skin.grid(n, m, (u, v) => [
      fn(u, v),
      [(x + 1 + u * (w - 2)) / 1024, 1 - (y + 1 + (1 - clampV(u, v)) * (h - 2)) / 1024],
      typeof shade === 'function' ? shade(u, v) : shade,
    ])
  }
  function photo(f, id, x, y, d, w, h, shade = 1) {
    texture(id, (u, v) => f(x + (u - 0.5) * w, y + v * h, d), shade)
  }
  function column(f, x, d, r, bottom, top) {
    const profile = [
      [r * 1.16, bottom],
      [r * 1.16, bottom + 0.09],
      [r * 1.04, bottom + 0.16],
      [r, bottom + 0.24],
      [r * 0.89, top - 0.46],
      [r * 0.95, top - 0.41],
      [r * 0.95, top - 0.34],
      [r * 1.12, top - 0.31],
      [r * 1.2, top - 0.16],
      [r * 1.2, top],
    ]
    stone.grid(quality === 'low' ? 8 : 12, profile.length - 1, (u, v, i, j) => {
      const [radius, y] = profile[j],
        ang = (u * 2 - 0.5) * Math.PI
      return [
        f(x + Math.cos(ang) * radius, y, d + Math.sin(ang) * radius),
        [0, 0],
        multiply(chalk, j === 1 || j === 6 ? 0.75 : 1),
      ]
    })
  }
  // Curved intrados, extrados and reveals; no transparent rectangle through the wall.
  function arch(f, x, sy, z, r, rise, band, depth, c, fill = 0, paint = c, n = 10) {
    const arc = (t, rim = 0, d = 0) =>
      f(x - (r + rim) * Math.cos(t * Math.PI), sy + (rise + rim) * Math.sin(t * Math.PI), z + d)
    stone.grid(n, 1, (t, v) => [arc(t, v * band), [0, 0], c])
    stone.grid(n, 1, (t, v) => [arc(t, 0, -v * depth), [0, 0], multiply(c, 0.55)])
    stone.grid(n, 1, (t, v) => [arc(t, band, -v * Math.min(depth, 0.145)), [0, 0], multiply(c, 0.88)])
    if (fill)
      stone.grid(n, 1, (t, v) => {
        const p = arc(t, 0, -0.116)
        if (v) p[1] = f.y + fill
        return [p, [0, 0], paint]
      })
  }
  function archedPane(f, x, y, d, w, h, key) {
    const r = w * 0.5,
      sy = y + h - r
    // Trim the photo at the semicircle; leave mullions and sill in perspective.
    texture(
      key,
      (u, v) => {
        const q = 2 * u - 1,
          H = h - r + r * Math.sqrt(Math.max(0, 1 - q * q))
        return f(x + q * r, y + v * H, d)
      },
      0.89,
      10,
      1,
      (u, v) => (v * (h - r + r * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)))) / h,
    )
    arch(f, x, sy, d + 0.135, r, r, 0.114, 0.135, chalk)
    for (const j of [-1, 1]) block(f, x + j * 0.235 * w, y, d + 0.017, 0.034, h - r, 0.033, light, close)
    block(f, x, y + (h - r) * 0.646, d + 0.017, w, 0.042, 0.032, light, close)
    for (const i of [-1, 1]) block(f, x + i * (r + 0.048), y, d + 0.057, 0.107, h - r + 0.032, 0.125, light)
    block(f, x, y - 0.095, d + 0.064, w + 0.32, 0.1, 0.25, grey)
    block(f, x, sy - 0.06, d + 0.091, w + 0.38, 0.1, 0.18, light, close)
    block(f, x, sy + r + 0.012, d + 0.145, 0.155, 0.19, 0.119, chalk, close)
  }
  function shop(f, x, step, back, i, central, shoulder) {
    const width = step * 0.66,
      r = width / 2
    const spring = central ? 4.25 : 2.88,
      rise = central ? 1.72 : 1.04,
      offset = central || shoulder ? 0.22 : 0
    const plaster = back ? green : mint
    const blanks = [
      true,
      false,
      false,
      true,
      false,
      false,
      false,
      false,
      true,
      false,
      true,
      false,
      true,
      true,
      false,
      false,
      true,
      false,
      false,
      true,
      true,
      false,
      true,
      false,
      false,
      false,
      true,
      false,
      false,
      false,
      false,
    ]
    const filled = shoulder || (back && blanks[i])
    const longRear = back && f.lengthM > 80
    if (filled) {
      block(f, x, -2.519, -0.58 + offset, width + 0.08, 7.049, 1.016, shoulder ? grey : green)
      if (back) {
        block(f, x, -2.41, -0.037, width + 0.03, 3.044, 0.088, grey)
        if (i === 0 && longRear) {
          // Compressor mounted just below the first blocked arcade (AndyVolykhov, 2010).
          block(f, x, 2.284, 0.164, 0.948, 0.735, 0.57, light)
          photo(f, 'ac', x, 2.299, 0.457, 0.934, 0.717)
          for (const j of [-1, 1])
            texture('acside', (u, v) => f(x + j * 0.481, 2.29 + 0.721 * v, -0.095 + u * 0.542), 0.986)
          for (const j of [-1, 1]) block(f, x + j * 0.361, 2.217, 0.156, 0.061, 0.079, 0.614, iron, close)
        } else if (i === 13 || i === 20) photo(f, 'closure', x, -0.411, 0.018, width * 0.824, 3.109, 0.73)
        else if (i === 8 || i === 10)
          for (let k = 0; k < 3; k++)
            photo(f, 'brick', x + ((k - 1) * width) / 3, -0.483, 0.019, width / 3, 3.314, 0.82)
      }
      if (shoulder) {
        photo(f, 'panel', x, 3.05, 0.006 + offset, width * 0.72, 1.017)
        block(f, x, 3.01, 0.058 + offset, width * 0.82, 0.123, 0.23, light)
      }
    } else {
      const dep = back ? 1.64 : 3.34
      const rear = -dep + offset
      // Hollow bay and tiled ambulatory with transverse intersecting vault.
      block(f, x, -2.55, rear - 0.16, step + 0.025, central ? 8.956 : 7.049, 0.32, shadow)
      if (central) {
        // The central arch on the long wing is recessed, but NOT the mapped tunnel.
        block(f, x, 4.34, -0.275, width + 0.027, 1.851, 0.417, shadow)
        for (const j of [-1, 1]) column(f, x + j * (r + 0.166), 0.325, 0.312, 1.156, 8.277)
      }
      if (back) {
        if (i === 1 || i === 6 || i === 17 || i === 27) {
          const w = width * 0.824
          photo(f, 'latch', x, 0.04, rear + 0.036, w, 2.607, 0.64)
          for (let j = -4; j <= 4; j++)
            block(f, x + j * w * 0.111, 0.035, rear + 0.079, 0.041, 2.598, 0.054, iron, close)
          for (let j = 0; j <= 4; j++)
            block(f, x, 0.171 + j * 0.576, rear + 0.09, w, 0.041, 0.067, iron, close)
          for (let j = 0; j < 3; j++) {
            const z = rear + 1.123 - j * 0.352,
              h = -0.42 + 0.175 * j
            block(f, x, h, z, w + 0.217, 0.186, 0.344, grey)
            photo(f, 'steps', x, h, z + 0.181, w + 0.194, 0.177, 0.86)
          }
        } else if (i % 4 === 0) photo(f, 'closure', x, -0.3, rear + 0.037, width * 0.63, 2.976, 0.59)
      } else {
        const widthRatio = [0.674, 0.792, 0.748, 0.815, 0.702][i % 5]
        photo(
          f,
          i % 3 ? 'shop2' : 'shops',
          x,
          -0.037,
          rear + 0.035,
          width * widthRatio,
          3.037,
          0.51 + 0.065 * (i % 4),
        )
      }
      if (!back)
        for (const j of [-1, 1])
          photo(f, 'inner', x + j * width * 0.463, -0.169, rear + 0.029, width * 0.16, 3.105, 0.665)
      if (!back) {
        texture(
          'tile',
          (u, v) => f(x + step * (u - 0.5), 0.075, -dep * v + offset),
          (u, v) => 0.73 - 0.47 * v,
        )
        stone.grid(6, 6, (u, v) => {
          const a = 2 * u - 1,
            b = 2 * v - 1,
            radial = 1 - Math.min(a * a, b * b)
          return [
            f(
              x + step * (u - 0.5),
              spring + rise * Math.sqrt(Math.max(0, radial)),
              offset - 0.45 - (dep - 0.45) * v,
            ),
            [0, 0],
            multiply(soffit, 0.95 - v * 0.38),
          ]
        })
      } else {
        block(f, x, 3.99, -0.92, step, 0.35, 1.7, soffit)
        for (const j of [-1, 1]) block(f, x + j * (r + 0.086), -2, -0.91, 0.176, 4.91, 1.34, green)
      }
    }
    arch(
      f,
      x,
      spring,
      0.139 + offset,
      r,
      rise,
      0.164,
      0.752,
      chalk,
      central ? 8.85 : 4.54,
      back ? green : central ? mint : shoulder ? light : light,
    )
    // Narrow shoulders between the arch curve and the pier.
    for (const s of [-1, 1]) {
      const w = step * 0.5 - r
      block(f, x + s * (r + w * 0.5), -2.693, offset - 0.345, w, spring + 2.693, 0.681, back ? green : light)
      block(
        f,
        x + s * (r + w * 0.5),
        spring,
        offset - 0.352,
        w,
        (central ? 8.85 : 4.54) - spring,
        0.71,
        plaster,
      )
      block(f, x + s * (r + w * 0.5 - 0.087), spring - 0.14, offset - 0.199, w + 0.184, 0.149, 0.915, light)
      if (!back && !filled)
        texture(
          'inner',
          (u, v) => f(x + s * (r - 0.006), -0.27 + v * (spring + 0.075), offset - 0.674 * u),
          0.87,
        )
    }
  }
  function frontage(a, b, y, count, back = false, centralIndex = -99) {
    const f = edge(a, b, y),
      len = f.lengthM,
      section = len / count
    const plaster = back ? green : mint
    if (centralIndex < 0) block(f, len / 2, 4.53, -0.344, len, 8.94, 0.61, plaster)
    else {
      const side = len / 2 - section / 2
      for (const x of [side / 2, len - side / 2]) block(f, x, 4.53, -0.344, side, 8.94, 0.61, plaster)
      block(f, len / 2, 8.33, -0.344, section, 5.14, 0.61, plaster)
    }
    // Front plinth and projecting continuous string courses.
    for (const [h, depth, thickness, color] of [
      [4.472, 0.225, 0.124, light],
      [8.33, 0.16, 0.107, chalk],
      [8.52, 0.194, 0.281, light],
      [8.83, 0.347, 0.184, chalk],
      [9.037, 0.301, 0.109, grey],
      [9.143, 0.424, 0.148, chalk],
      [9.37, 0.136, 0.083, light],
      [12.187, 0.192, 0.096, light],
      [12.284, 0.304, 0.14, chalk],
      [13.413, 0.237, 0.117, roof],
    ]) {
      if (h < 5 && centralIndex >= 0) {
        const side = len / 2 - section / 2
        for (const x of [side / 2, len - side / 2])
          block(f, x, h, depth * 0.22 - 0.058, side, thickness, depth, color)
      } else block(f, len / 2, h, depth * 0.22 - 0.058, len + 0.052, thickness, depth, color)
    }
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * section,
        central = i === centralIndex,
        shoulder = Math.abs(i - centralIndex) === 1
      const variation = (i * 17 + count) % 6
      shop(f, x, section, back, i, central, shoulder)
      if (!central) {
        const n = shoulder ? 1 : 2
        for (let j = 0; j < n; j++) {
          const u = x + (j - (n - 1) * 0.5) * section * 0.363,
            w = section * 0.231
          archedPane(
            f,
            u,
            5.16,
            0.014,
            w,
            2.526,
            back
              ? ['paired', 'blind', 'backs', 'arc2'][(j + i * 3) % 4]
              : ['arc0', 'arc1', 'arc2'][(i * 2 + j) % 3],
          )
          photo(f, back ? 'balustrade' : 'balcony', u, 4.656, 0.038, w + 0.119, 0.379, 0.9)
          if (
            count === 5 &&
            ((i === 1 && j === 1) || i === 3 || (i === 0 && j === 0) || (i === 4 && j === 0))
          )
            block(f, u, 5.155, 0.054, w - 0.021, 2.088, 0.058, light)
          block(f, u, 4.599, 0.081, w + 0.21, 0.068, 0.19, light, close)
        }
      } else {
        block(f, x, 13.43, -0.097, section * 2.85, 0.56, 0.51, light)
        block(f, x, 13.93, -0.023, section * 2.898, 0.108, 0.586, roof)
      }
      for (let j = 0; j < (central ? 3 : shoulder ? 1 : 2); j++) {
        const u = x + (j - (central ? 1 : shoulder ? 0 : 0.5)) * section * (central ? 0.225 : 0.365)
        const w = section * (central ? 0.168 : 0.223)
        if (!(count === 5 && ((i === 1 && j === 0) || (i === 3 && j === 1))))
          photo(f, 'top' + ((variation + j) % 6), u, 9.824, 0.007, w, 1.719, 0.94)
        for (const k of [-1, 1])
          block(f, u + k * (w * 0.5 + 0.042), 9.826, 0.077, 0.085, 1.736, 0.171, light, close)
        block(f, u, 9.746, 0.11, w + 0.23, 0.104, 0.267, chalk)
        block(f, u, 11.548, 0.061, w + 0.135, 0.074, 0.142, light, close)
      }
      photo(f, 'cornice', x, 8.82, 0.262, section, 0.445, 0.936)
    }
    for (let i = 0; i <= count; i++) {
      const x = i * section
      const foot = 1.21,
        d = 0.086
      const v = f(x, 0, 0),
        bottom = Math.min(0.57, land.ground(...xy(v[0], v[2])) - f.y - 0.128)
      block(f, x, -2.749, -0.106, 1.316, foot + 2.749, 0.968, grey)
      photo(
        f,
        back
          ? i % 4
            ? 'base'
            : 'marble'
          : count === 5 || i % 3 === 2
            ? 'marble'
            : i % 3
              ? 'granite'
              : 'patina',
        x,
        bottom,
        0.386,
        1.309,
        foot - bottom,
        back ? 0.78 : 0.93,
      )
      for (const j of [-1, 1])
        texture('marble', (u, v) => f(x + j * 0.663, bottom + (foot - bottom) * v, -0.603 + u * 0.978), 0.79)
      column(f, x, d, 0.454, foot, 8.607)
      block(f, x, 8.54, 0.084, 1.26, 0.244, 0.904, light)
      block(f, x, 8.805, 0.11, 1.348, 0.333, 0.849, chalk)
      block(f, x, 9.107, 0.11, 1.433, 0.09, 0.889, chalk, close)
      block(f, x, 9.23, 0.106, 0.64, 3.028, 0.24, light)
      if (i > 0 && i !== count && i % 3 === 0 && Math.abs(i - centralIndex) > 1) {
        // Rainwater head, downpipe and straps. Counts are approximate.
        close.grid(8, 3, (u, v, k, j) => {
          const a = u * Math.PI * 2
          return [
            f(
              x + 0.696 + 0.075 * Math.cos(a),
              [-0.13, 8.092, 8.59, 13.455][j],
              [0.383, 0.383, 0.634, 0.634][j] + 0.075 * Math.sin(a),
            ),
            [0, 0],
            iron,
          ]
        })
        for (const h of [1.737, 4.596, 8.103]) block(f, x + 0.696, h, 0.383, 0.169, 0.079, 0.166, grey, close)
      }
    }
  }
  function solid(p, base, top, color, topColor) {
    stone.structural(true)
    const center = [
      p.reduce((t, a) => t + a[0], 0) / p.length,
      top,
      p.reduce((t, a) => t + a[1], 0) / p.length,
    ]
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i],
        [u, v] = p[(i + 1) % p.length]
      stone.quad([x, base, z], [u, base, v], [u, top, v], [x, top, z], color)
      stone.face(
        [center, [u, top, v], [x, top, z]],
        [
          [0, 0],
          [0, 0],
          [0, 0],
        ],
        topColor,
      )
    }
    stone.structural(false)
  }
  // Keep the solid core behind the arcades. The long wall is not a camera-facing plane.
  for (const [p, datum, n, sw] of [
    [long, 2.34, 31, true],
    [short, 0.55, 6, false],
  ]) {
    const [a, b, c, d] = sw ? [p[0], p[4], p[2], p[1]] : [p[0], p[5], p[4], p[3]]
    const margin = sw ? 3.62 : 0.34
    solid(
      [
        [d[0] + margin, d[1] + 1.844],
        [c[0] - 0.37, c[1] + 1.839],
        [b[0] - 0.35, b[1] - 3.654],
        [a[0] + margin, a[1] - 3.666],
      ],
      -2.2,
      datum + 13.14,
      soffit,
      roof,
    )
    solid(
      [
        [d[0] + 0.13, d[1] + 0.155],
        [c[0] - 0.167, c[1] + 0.156],
        [b[0] - 0.15, b[1] - 0.168],
        [a[0] + 0.136, a[1] - 0.169],
      ],
      datum + (sw ? 6.194 : 4.486),
      datum + 13.292,
      mint,
      roof,
    )
    frontage(a, b, datum, n, false, sw ? 15 : -99)
    frontage(c, d, datum, n, true)
    if (sw) frontage(d, a, datum, 5)
    // The far end faces the lower annex, not a row of speculative shop fronts.
    for (const [start, end] of sw
      ? [[b, c]]
      : [
          [d, a],
          [b, c],
        ]) {
      const f = edge(start, end, datum)
      const len = f.lengthM
      block(f, len / 2, -2.36, -0.194, len, 15.78, 0.379, mint)
      for (const h of [4.52, 8.64, 9.12, 12.25, 13.41])
        block(f, len / 2, h, 0.023, len, 0.123, 0.244, h > 13 ? roof : light)
    }
  }
  // Actual lower fourth footprint. No guess at a shopfront, use or even date.
  solid(shed, -2.24, 3.85, rgb(0xb1b5b1), roof)
  // Retain the whole gate when switching to the distant moving LOD:
  // a photographic vault cannot hang unsupported between the two wings.
  stone.structural(true)
  // OSM node pairs for the passage are slightly skewed relative to the arcades.
  const f = edge(path[1], path[5], 1),
    depth = f.lengthM
  const r = 2.14,
    h = 3.649,
    top = 9.83
  for (const sign of [-1, 1]) {
    const reach = sign === 1 ? 8.35 : 5.399
    // f's positive depth is towards the long wing.
    block(f, depth / 2, -3, (sign * (r + reach)) / 2, depth, top + 3, reach - r, mint)
    block(f, depth / 2, -3, sign * (r + 0.073), depth, h + 3, 0.15, soffit)
    block(f, depth / 2, top, (sign * (reach + r)) / 2, depth + 0.206, 0.172, reach - r, roof)
  }
  block(f, depth / 2, h + r, 0, depth, top - h - r, 2 * r, mint)
  block(f, depth / 2, top, 0, depth + 0.206, 0.172, 2 * r, roof)
  texture(
    'vault',
    (u, v) => f(depth * u, h + r * Math.sin(v * Math.PI), -r * Math.cos(v * Math.PI)),
    (u) => 0.35 + 0.59 * Math.pow(2 * u - 1, 2),
    8,
    24,
  )
  for (const [from, to, sign] of [
    [path[5], path[1], 1],
    [path[1], path[5], -1],
  ]) {
    // Both portals use opposite normals; ensure x is outward to the street at the south end.
    const face = edge(from, [from[0] + from[1] - to[1], from[1] + to[0] - from[0]], 1)
    arch(face, 0, h, 0.134, r, r, 0.372, 0.16, chalk, top, mint, 24)
    for (const s of [-1, 1]) {
      // Wedge joints, not a row of floating cubes across the opening.
      for (let i = 1; i <= 9; i++) {
        const a = (i / 10) * Math.PI * 0.5 * s
        const at = (rad, off) =>
          face(Math.sin(a) * rad + off * Math.cos(a), h + Math.cos(a) * rad - off * Math.sin(a), 0.145)
        close.quad(at(r, -0.016), at(r, 0.016), at(r + 0.37, 0.016), at(r + 0.37, -0.016), grey)
      }
      block(face, s * (r + 0.171), -2, 0.086, 0.34, h + 2, 0.232, light)
      block(face, s * (r + 0.196), h - 0.207, 0.112, 0.82, 0.203, 0.423, chalk)
      block(face, s * (r + 0.182), -2, 0.121, 0.547, 3.07, 0.356, grey)
    }
    for (const y of [6.9, 9.44]) block(face, -sign * 1.47, y, 0.128, 13.61, 0.177, 0.309, light)
  }
  stone.structural(false)
  const atlas =
    typeof document === 'undefined'
      ? new T.Texture()
      : await new T.TextureLoader().loadAsync(baseURL + 'atlas.webp')
  atlas.colorSpace = T.SRGBColorSpace
  atlas.anisotropy = 4
  const paint = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.833 })
  const stoneMesh = stone.finish(paint),
    closeMesh = close.finish(paint)
  if (textures?.wall) {
    // Tile the project's existing CC0 PBR plaster, colour balanced against the
    // mean albedo. This is supplementary relief, not another address image.
    paint.map = textures.wall
    paint.color.setRGB(1.94, 2.1, 2.57)
    if (textures.wallNormal) {
      paint.normalMap = textures.wallNormal
      paint.normalScale.set(0.29, 0.29)
    }
    for (const node of [stoneMesh, closeMesh]) {
      const { position: p, normal: n, uv: t } = node.geometry.attributes
      for (let i = 0; i < p.count; i++) {
        const a = Math.abs(n.getX(i)),
          b = Math.abs(n.getY(i)),
          c = Math.abs(n.getZ(i))
        t.setXY(
          i,
          (a > c ? p.getZ(i) : p.getX(i)) / 4.44,
          (b > Math.max(a, c) ? p.getZ(i) : p.getY(i)) / 4.44,
        )
      }
    }
  }
  const photoMaterial = new T.MeshBasicMaterial({
    map: atlas,
    vertexColors: true,
    side: T.DoubleSide,
    toneMapped: false,
  })
  group.add(stoneMesh, skin.finish(photoMaterial), closeMesh)
  closeMesh.castShadow = false
  const mid = xy(102, 8)
  group.userData.update = (p, q, moving = false, dusk = false) => {
    photoMaterial.color.setScalar(dusk ? 0.23 : 1)
    const a = p.x ?? p[0],
      b = p.z ?? p[1]
    const distance = Math.hypot(a - mid[0], b - mid[1])
    closeMesh.visible = distance < (q === 'low' ? (moving ? 58 : 112) : 180)
    // The arcades are hidden behind the bank from the bridge. At over
    // 165 metres retain both closed cores, storeys and photographic skin,
    // instead of processing every moulding and each turned column.
    const geom = stoneMesh.geometry
    if (geom.userData.core)
      geom.index = q === 'low' && moving && distance > 165 ? geom.userData.core : geom.userData.full
  }
  const coverage = survey()
  group.userData.coverage = coverage
  return { group, coverage, replaces: [...ids] }
}
