import patches from './capture/turf.json' with { type: 'json' }
import {
  bankEdge,
  bankWalk,
  roadEdge,
  parkEdge,
  parkWalk,
  parkCrest,
  toRiver,
  fromRiver,
} from './riverFrame.js'
// Mapped flights lead to two different levels on opposing banks.
// Positions are the measured map centrelines, not inferred from the picture.
export function flights(map, land) {
  return ['w640329173', 'w640329162'].map((id) => {
    const {
      p: [a, b],
      t,
    } = map.ways.find((o) => o.id === id)
    const start = land.ground(...a),
      end = land.ground(...b)
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]),
      dx = (b[0] - a[0]) / d,
      dz = (b[1] - a[1]) / d
    const steps = Number(t.step_count) || Math.max(2, Math.round(Math.abs(end - start) / 0.162)),
      half = Number(t.width) / 2 || 1.26
    const handrail = t.handrail === 'yes',
      asphalt = t.surface === 'asphalt'
    const at = (u, v) => [a[0] + u * dx - v * dz, a[1] + u * dz + v * dx]
    const local = (x, z) => [(x - a[0]) * dx + (z - a[1]) * dz, (z - a[1]) * dx - (x - a[0]) * dz]
    const height = (i) => start + ((end - start) * i) / steps
    return { id, d, start, end, steps, half, at, local, height, handrail, asphalt }
  })
}
export function stepLevel(items, x, z) {
  for (const { local, d, steps, height, half, start, end } of items) {
    const [u, v] = local(x, z)
    if (Math.abs(v) > half || u < 0 || u > d) continue
    const n = (u / d) * steps
    return height(start > end ? Math.floor(n) : Math.ceil(n)) + 0.052
  }
  return null
}
// Photo-supported strips on actual terrain triangles and on the vertical
// retaining face. Only transform the UV set; geometry always stays in metres.
// The photographs observe one continuous reach, not every river in the city.
export function buildEmbankment(S, map, land, project, cameras) {
  const y = (x, z) => land.ground(...toRiver(x, z)) + 4.1
  const iron = 0x343936,
    stone = 0x8e8b81
  const barriers = []
  for (const [a, b, key] of [
    [-42, 31, 'rr-look'],
    [31, 60.87, 'bc21'],
  ]) {
    const [x0, y0, w, h] = cameras[key].crop
    const source = (u, v, wall) => {
      const x = a + (b - a) * u
      const z = wall ? bankEdge(x) : roadEdge(x) + 1.4 + (bankEdge(x) - roadEdge(x) - 2.13) * v
      const X = x0 + w * project(key, [x, wall ? -1.65 : -1.43 * v, z])[0]
      const q = key === 'rr-look' ? (X - 1700) * 0.42 : (X - 310) * 0.66
      const Y =
        key === 'rr-look'
          ? 1170 + (wall ? 30 + 0.302 * q + (0.028 * q + 4) * v : 4 + 0.18 * q + (14 + 0.117 * q) * v) / 0.42
          : 830 + (wall ? 104 + 0.027 * q + 8 * v : 32 + 0.021 * q + (63 + 0.008 * q) * v) / 0.66
      return [(X - x0) / w, 1 - (Y - y0) / h]
    }
    const columns = Math.ceil((b - a) * 3.05)
    const {
      bounds: [ax, ay, aw, ah],
      grid: [nx, ny],
      values,
    } = patches[key]
    const field = new Int8Array(Uint8Array.from(atob(values), (s) => s.charCodeAt(0)).buffer)
    function proxy(u, v) {
      const [a, b] = source(u, v, false)
      const x = Math.floor(((a * w - ax) / aw) * nx),
        y = Math.floor((((1 - b) * h - ay) / ah) * ny)
      if (x < 0 || x >= nx || y < 0 || y >= ny) return 0
      return field[y * nx + x] * Math.min(1, u * 19, (1 - u) * 19, v * 8, (1 - v) * 8)
    }
    S.grid(
      key,
      columns,
      30,
      (u, v) => {
        const x = a + (b - a) * u,
          z = roadEdge(x) + 1.37 + (bankWalk(x) - roadEdge(x) - 2.92) * v
        return [x, y(x, z) + 0.075 + 0.00115 * proxy(u, v), z]
      },
      (u, v) => (key === 'rr-look' ? 0.98 : 1.12) * (1 + 0.003 * (proxy(u, v) - proxy(u - 0.005, v))),
      (u, v) => source(u, v, false),
    )
    S.grid(
      key,
      Math.ceil(columns / 2),
      2,
      (u, v) => {
        const x = a + (b - a) * u,
          z = bankEdge(x) + 0.401
        return [x, y(x, bankEdge(x)) + 0.115 - 0.94 * v, z]
      },
      key === 'rr-look' ? 0.96 : 1.32,
      (u, v) => source(u, v, true),
    )
  }
  // A low wrought-iron guard and broad kerb bound the upper walk; there
  // is no corresponding continuous railing on the opposite low promenade.
  function bind(a, b) {
    const count = Math.ceil((b - a) / 2.31)
    const vertex = (x, off = 0, h = 0) => [x, y(x, roadEdge(x) + 1.33 + off) + h, roadEdge(x) + 1.33 + off]
    for (let i = 0; i < count; i++) {
      const x = a + ((b - a) * i) / count,
        X = a + ((b - a) * (i + 1)) / count
      if (!i) S.rod(x, roadEdge(x) + 1.33, vertex(x)[1] - 0.06, 0.72, 0.041, iron)
      S.rod(X, roadEdge(X) + 1.33, vertex(X)[1] - 0.06, 0.72, 0.041, iron)
      for (const h of [0.11, 0.43, 0.58]) {
        const t = h === 0.58 ? 0.046 : 0.029
        S.quad(iron, vertex(x, 0, h), vertex(X, 0, h), vertex(X, 0, h + t), vertex(x, 0, h + t))
        S.quad(
          iron,
          vertex(x, -0.034, h + t),
          vertex(X, -0.034, h + t),
          vertex(X, 0.034, h + t),
          vertex(x, 0.034, h + t),
        )
      }
      for (const k of [0.25, 0.5, 0.75]) {
        const mid = x + k * (X - x)
        S.quad(
          iron,
          vertex(mid - 0.014, 0, 0.1),
          vertex(mid + 0.014, 0, 0.1),
          vertex(mid + 0.014, 0, 0.58),
          vertex(mid - 0.014, 0, 0.58),
        )
        S.grid(iron, 10, 1, (u, v) =>
          vertex(
            mid + (0.184 + 0.027 * v) * Math.cos(6.2831853 * u),
            0.005,
            0.27 + (0.13 + 0.028 * v) * Math.sin(6.2831853 * u),
          ),
        )
      }
    }
    barriers.push(
      [
        [a, -0.06],
        [b, -0.06],
        [b, 0.06],
        [a, 0.06],
      ].map(([x, t]) => toRiver(x, roadEdge(x) + 1.33 + t)),
    )
  }
  bind(-62, 61.19)
  bind(64.86, 72)
  for (const [left, right] of [[-63, 70]]) {
    for (const [offset, height, color] of [
      [-0.43, 0.088, stone],
      [-0.26, 0.056, 0xb9b4a3],
      [1.23, 0.085, stone],
    ]) {
      S.grid(color, 204, 1, (u, v) => {
        const x = left + (right - left) * u,
          z = roadEdge(x) + offset + v * 0.154
        return [x, y(x, z) + height, z]
      })
    }
  }
  // 2018 and 2022 side views: a narrow pale coping in front of both
  // promenades. Do not copy the guard from the upper bank to the water.
  const ledge = (lo, hi, centre, span, top, depth, colour, inset = 0) => {
    const n = Math.ceil((hi - lo) / 1.6)
    function at(u, v, h = 0) {
      const x = lo + (hi - lo) * u
      const z = centre(x) + (v - 0.5) * span
      // Let each short strip return into the pavement at the ends instead
      // of cutting off the raised cap across an otherwise continuous bank.
      const taper = Math.max(0, 1 - Math.min(x - lo, hi - x) / 5.5)
      return [x, y(x, centre(x)) + top - h - (top + 0.02) * taper, z - inset * taper]
    }
    S.grid(
      colour,
      n,
      1,
      (u, v) => at(u, v),
      (_u, v) => 0.9 + v * 0.1,
    )
    for (const side of [0, 1])
      S.grid(
        colour,
        n,
        1,
        (u, v) => at(u, side, v * depth),
        (_u, v) => 0.78 - v * 0.28,
      )
  }
  for (const [a, b] of [
    [-60, 61.1],
    [65, 70],
  ])
    ledge(a, b, (x) => bankWalk(x) - 1.51, 0.18, 0.15, 0.23, 0xcbc8bc)
  for (const [a, b] of [
    [-63, 39.14],
    [43.24, 64.12],
  ]) {
    ledge(a, b, (x) => parkWalk(x) + 1.55, 0.18, 0.104, 0.17, 0xcac8bd)
    if (a < 0) ledge(a, b, (x) => parkCrest(x) - 1.08, 0.17, 0.1, 0.17, 0xd4d0c0)
  }
  ledge(-63, 64.12, (x) => parkWalk(x) - 1.52, 0.16, 0.081, 0.115, 0xb7b5af)
  ledge(-61, 70, (x) => bankEdge(x) + 0.18, 0.49, 0.143, 0.134, 0xd4d1c5, 0.09)
  ledge(-64, 64.12, (x) => parkEdge(x) - 0.13, 0.64, 0.165, 0.91, 0xd9d8cd)
  for (const { steps, d, at, height, half, start, end, handrail, asphalt } of flights(map, land)) {
    const pos = (u, v, h) => {
      const [x, z] = fromRiver(...at(u, v))
      return [x, h + 4.1, z]
    }
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * d,
        b = ((i + 1) / steps) * d
      const h = height(start > end ? i : i + 1) + 0.052
      const x = start > end ? b : a
      S.quad(
        asphalt ? 0x777672 : 0xb7b4ad,
        pos(a, -half, h),
        pos(a, half, h),
        pos(b, half, h),
        pos(b, -half, h),
      )
      S.quad(0x6d6c68, pos(x, -half, h - 0.32), pos(x, half, h - 0.32), pos(x, half, h), pos(x, -half, h))
    }
    for (const side of [-1, 1]) {
      const p = side * half,
        q = side * (half + 0.18),
        h = start + 0.27,
        H = end + 0.27
      S.quad(0xc3bfb7, pos(0, p, h), pos(0, q, h), pos(d, q, H), pos(d, p, H))
      for (const v of [p, q])
        S.quad(stone, pos(0, v, h - 0.58), pos(0, v, h), pos(d, v, H), pos(d, v, H - 0.58))
      if (handrail) {
        const mid = (p + q) / 2
        const rise = (u) => start + (end - start) * u
        for (let i = 0; i <= 5; i++) {
          const u = 0.026 + (0.948 * i) / 5
          const [x, y, z] = pos(d * u, mid, rise(u) + 0.256)
          S.rod(x, z, y, 0.706, 0.023, iron)
        }
        for (const [h, r] of [
          [0.953, 0.035],
          [0.61, 0.018],
        ]) {
          S.grid(
            iron,
            7,
            1,
            (a, u) =>
              pos(d * u, mid + Math.cos(a * Math.PI * 2) * r, rise(u) + h + Math.sin(a * Math.PI * 2) * r),
            (a) => 0.88 + 0.24 * Math.sin(a * Math.PI * 2),
          )
        }
      }
      barriers.push([at(0, p), at(0, q), at(d, q), at(d, p)])
    }
  }
  return barriers
}
