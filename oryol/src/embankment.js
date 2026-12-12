import patches from './capture/turf.json' with { type: 'json' }
import { bankEdge, roadEdge, parkWalk, parkCrest, toRiver, fromRiver } from './riverFrame.js'
// Mapped flights lead to two different levels on opposing banks.
// Positions are the measured map centrelines, not inferred from the picture.
export function flights(map, land) {
  return ['w640329173', 'w640329162'].map((id) => {
    const [a, b] = map.ways.find((o) => o.id === id).p
    const start = land.ground(...a),
      end = land.ground(...b)
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]),
      dx = (b[0] - a[0]) / d,
      dz = (b[1] - a[1]) / d
    const steps = Math.max(2, Math.round(Math.abs(end - start) / 0.162)),
      half = id === 'w640329173' ? 1.09 : 1.26
    const at = (u, v) => [a[0] + u * dx - v * dz, a[1] + u * dz + v * dx]
    const local = (x, z) => [(x - a[0]) * dx + (z - a[1]) * dz, (z - a[1]) * dx - (x - a[0]) * dz]
    const height = (i) => start + ((end - start) * i) / steps
    return { id, d, start, end, steps, half, at, local, height }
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
          z = roadEdge(x) + 1.37 + (bankEdge(x) - roadEdge(x) - 1.77) * v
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
  bind(-62, 61.76)
  bind(64.42, 72)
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
    for (const d of [-1.52, 1.52])
      S.grid(stone, 188, 1, (u, v) => {
        const x = -63 + 119 * u,
          z = parkWalk(x) + d + v * 0.13
        return [x, y(x, z) + 0.065, z]
      })
  }
  for (const { steps, d, at, height, half, start, end } of flights(map, land)) {
    const pos = (u, v, h) => {
      const [x, z] = fromRiver(...at(u, v))
      return [x, h + 4.1, z]
    }
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * d,
        b = ((i + 1) / steps) * d
      const h = height(start > end ? i : i + 1) + 0.052
      const x = start > end ? b : a
      S.quad(0x9b9b93, pos(a, -half, h), pos(a, half, h), pos(b, half, h), pos(b, -half, h))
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
      barriers.push([at(0, p), at(0, q), at(d, q), at(d, p)])
    }
  }
  return barriers
}
