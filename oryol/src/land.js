import { refine, localHeight, surveyY } from './riverFrame.js'
// Plan coordinates are metres east/south. The visual elevation datum is
// the Alexandrovsky deck (~158 m); the DSM is a surface, not bare ground.
export const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}
export function bounds(p) {
  let x0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    z1 = -Infinity
  for (const [x, z] of p) {
    x0 = Math.min(x, x0)
    z0 = Math.min(z, z0)
    x1 = Math.max(x, x1)
    z1 = Math.max(z, z1)
  }
  return [x0, z0, x1, z1]
}
export function inside(x, z, p) {
  let yes = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i],
      b = p[j]
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) yes = !yes
  }
  return yes
}
export function distance2(x, z, a, b) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1]
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))
  const ox = x - a[0] - t * dx,
    oz = z - a[1] - t * dz
  return ox * ox + oz * oz
}
export function nearEdge(x, z, p, d, closed = true) {
  for (let i = closed ? 0 : 1; i < p.length; i++)
    if (distance2(x, z, p[i === 0 ? p.length - 1 : i - 1], p[i]) < d * d) return true
  return false
}
export function rectangle(x0, z0, x1, z1) {
  return [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ]
}
export class Index {
  constructor(size = 22) {
    this.size = size
    this.table = new Map()
  }
  add(item, [x0, z0, x1, z1], pad = 1) {
    const n = this.size
    for (let i = Math.floor((x0 - pad) / n); i <= Math.floor((x1 + pad) / n); i++)
      for (let j = Math.floor((z0 - pad) / n); j <= Math.floor((z1 + pad) / n); j++) {
        const key = i + 10000 * j
        let bucket = this.table.get(key)
        if (!bucket) this.table.set(key, (bucket = []))
        bucket.push(item)
      }
  }
  get(x, z) {
    return this.table.get(Math.floor(x / this.size) + 10000 * Math.floor(z / this.size)) || []
  }
}

export function frame(x, z, angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return {
    x,
    z,
    angle,
    c,
    s,
    from: (u, v) => [x + c * u + s * v, z - s * u + c * v],
    to: (px, pz) => [(px - x) * c - (pz - z) * s, (px - x) * s + (pz - z) * c],
  }
}
export function span(a, b) {
  const out = frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1]))
  return { ...out, length: Math.hypot(b[0] - a[0], b[1] - a[1]) }
}
export const ALEX = {
  ...frame(-0.005693975 * 67046.79333654, 0.00189095 * 111320, (8.92 * Math.PI) / 180),
  length: 176.63,
  width: 16.4,
  y: 0,
}
export const JUBILEE = { ...span([-192.55, 29.78], [-142.42, 52.91]), width: 4.4, y: -2.45 }
export const CATHEDRAL = [-87.4763, 4.21555]
export const CORE = [-653, -711, 46, 405]
export const SKIP = new Set(['w102397038', 'w181023081', 'w1125479120', 'w1446219034'])
export const RIVER_TOP = -6.4,
  RIVER_LOW = -7.65
export const waterAt = (x, z) => (z > 31.8 + 0.475 * (x + 177.29) && x < -125 ? RIVER_TOP : RIVER_LOW)

function interp(nodes, z) {
  for (let i = 1; i < nodes.length; i++) {
    const [az, ax] = nodes[i - 1],
      [bz, bx] = nodes[i]
    if (z <= bz) return mix(ax, bx, clamp((z - az) / (bz - az)))
  }
  return nodes[nodes.length - 1][1]
}
const profile = [
  [-640, 19.5],
  [-434, 19.5],
  [-340, 19.1],
  [-265, 18.55],
  [-200, 17.8],
  [-147, 16.9],
  [-90, 15.4],
  [-55, 13.4],
  [-35, 11.9],
  [0, 9.3],
  [28, 6.65],
  [54, 4.42],
  [78, 2.52],
  [110, 0.35],
  [123, 0],
  [149, -2.8],
  [180, -5.22],
]
export const streetY = (z) => interp(profile, z)
export function makeCenterline(map) {
  const nodes = map.ways
    .find((o) => o.id === 'w33918328')
    .p.map(([x, z]) => [z, x])
    .reverse()
  return (z) => interp(nodes, z)
}
function demSampler(d) {
  // A low-pass surface removes most isolated roofs from the DSM.
  const at = (i, j) => d.h[clamp(i, 0, d.nx - 1) + d.nx * clamp(j, 0, d.nz - 1)]
  const h = d.h.map((value, i) => {
    const x = i % d.nx,
      z = Math.floor(i / d.nx)
    let sum = 0,
      lo = Infinity
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const v = at(x + a, z + b)
        sum += v
        lo = Math.min(lo, v)
      }
    return clamp(value * 0.23 + (sum / 9) * 0.45 + lo * 0.32 - 159, -6, 39)
  })
  return (x, z) => {
    const u = clamp((x - d.x0) / d.dx, 0, d.nx - 1.01),
      v = clamp((z - d.z0) / d.dz, 0, d.nz - 1.01)
    const i = Math.floor(u),
      j = Math.floor(v),
      t = u - i,
      q = v - j,
      k = i + j * d.nx
    return mix(mix(h[k], h[k + 1], t), mix(h[k + d.nx], h[k + d.nx + 1], t), q)
  }
}

export function createLand(map, dem, captured = false) {
  const center = makeCenterline(map),
    dsm = demSampler(dem)
  const rivers = map.areas.filter((o) => o.t.water === 'river')
  const banks = new Index(32),
    allEdges = new Map()
  for (const { p } of rivers)
    for (let i = 0; i < p.length; i++) {
      const a = p[i],
        b = p[(i + 1) % p.length],
        key = [a.join(','), b.join(',')].sort().join(';')
      if (allEdges.has(key)) allEdges.delete(key)
      else allEdges.set(key, [a, b])
    }
  for (const ab of allEdges.values()) banks.add(ab, bounds(ab), 47)
  function shore(x, z) {
    let v = 50 * 50
    for (const [a, b] of banks.get(x, z)) v = Math.min(distance2(x, z, a, b), v)
    return Math.sqrt(v)
  }
  function wet(x, z) {
    return rivers.some((o) => inside(x, z, o.p) && !o.holes?.some((r) => inside(x, z, r)))
  }
  const buildingIndex = new Index()
  for (const o of map.buildings) {
    if (o.t.building === 'roof' || SKIP.has(o.id) || (captured && o.id === 'w1133013144')) continue
    buildingIndex.add(o, bounds(o.p), 4)
  }
  // 24/26: use the surveyed OSM segment, not a cut through the whole
  // block. Only the reconstructed building has a three-dimensional opening.
  const passage = captured && map.ways.find((way) => way.id === 'w1137582693')?.p
  function inHouse(x, z, r = 0.25) {
    return buildingIndex.get(x, z).some(
      (o) =>
        (inside(x, z, o.p) || nearEdge(x, z, o.p, r)) &&
        // Почтовый переулок is a through-passage in the trading rows,
        // not an opening into the neighbouring premises.
        !(
          captured &&
          o.id === 'w181023085' &&
          Math.abs(-0.709 * (x + 61.69) + 0.706 * (z - 98.01)) < 1.65 - r
        ) &&
        !(
          passage &&
          o.id === 'w115951072' &&
          r < 1.5 &&
          distance2(x, z, passage[0], passage[1]) < (1.5 - r) ** 2
        ) &&
        !o.holes?.some((ring) => inside(x, z, ring) && !nearEdge(x, z, ring, r)),
    )
  }
  function raw(x, z) {
    let y = dsm(x, z)
    const bank = shore(x, z),
      dx = Math.abs(x - center(z))
    y = mix(y, waterAt(x, z) + 0.82, 1 - smooth(5, 38, bank))
    // The survey deck is a separate layer. Keep the lanes below traversable.
    const [u, v] = ALEX.to(x, z)
    if (Math.abs(u) < 83 && v > -103 && v < 162) {
      const by = interp(
        [
          [-104, 0.56],
          [-89, 0],
          [-76, -0.55],
          [-57, -3.18],
          [-40, -4.68],
          [-17, -5.3],
          [0, -5.4],
          [68, -5.6],
          [89, -5.1],
          [107, -3.75],
          [129, -0.42],
          [137, 0],
          [165, 1.1],
        ],
        v + clamp(0.45 * u, -14, 14) * smooth(0, 40, v),
      )
      y = mix(y, by, 1 - smooth(14, 79, Math.abs(u)))
    }
    // Street and square use smoothed longitudinal control points on the DSM.
    if (z < 139 && z > -590)
      y = mix(y, streetY(z), (1 - smooth(20, 88, dx)) * smooth(-590, -440, z) * (1 - smooth(121, 139, z)))
    y = mix(y, 19.5, 1 - smooth(99, 159, Math.max(Math.abs(x + 467), Math.abs(z + 532))))
    y = mix(y, 19.5, 1 - smooth(58, 91, Math.hypot(x + 570, z + 438)))
    y = mix(y, 19.5, 1 - smooth(48, 85, Math.hypot(x + 418, z + 414)))
    y = mix(y, -4.9, 1 - smooth(10, 22, Math.hypot(x + 171.5, z + 344.6)))
    y = mix(y, -1.25, 1 - smooth(6, 16, Math.hypot(x + 261.74, z + 83.12)))
    // Flat churchyard and entrances; descend to the dam on either side.
    const site = Math.max(Math.abs(x + 86) - 46, Math.abs(z + 4) - 64)
    y = mix(y, 0, 1 - smooth(0, 29, site))
    const [ju, jv] = JUBILEE.to(x, z)
    if (Math.abs(ju) < 22)
      y = mix(
        y,
        JUBILEE.y,
        (1 - smooth(4, 22, Math.abs(ju))) * (1 - smooth(2, 17, Math.abs(jv) - JUBILEE.length / 2)),
      )
    if (bank < 6) y = mix(waterAt(x, z) + 0.62, y, smooth(0.5, 6, bank))
    if (captured) {
      y = mix(y, 8.22, 1 - smooth(5, 9.5, Math.hypot(x - 49.61, z + 881.82)))
      y = mix(y, 9.05, 1 - smooth(5, 9.5, Math.hypot(x - 9.76, z + 842.57)))
    }
    return captured ? surveyY(x, z, y) : y
  }
  // Sample once. Walking and terrain tessellation share exactly the same diagonal.
  const step = 4,
    ox = -1112,
    oz = -1092,
    nx = 437,
    nz = 510
  const grid = new Float32Array(nx * nz)
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) grid[i + j * nx] = raw(ox + step * i, oz + step * j)
  const inset = captured ? refine({ nx, nz, ox, oz, grid, raw }) : null
  function ground(x, z) {
    const u = clamp((x - ox) / step, 0, nx - 1.001),
      v = clamp((z - oz) / step, 0, nz - 1.001)
    const i = Math.floor(u),
      j = Math.floor(v),
      k = i + j * nx,
      a = u - i,
      b = v - j
    const detail = inset?.get(k)
    if (detail) return localHeight(detail, a, b)
    const l = grid[k],
      r = grid[k + 1],
      d = grid[k + nx],
      s = grid[k + nx + 1]
    return a + b <= 1 ? l + (r - l) * a + (d - l) * b : s + (r - s) * (1 - b) + (d - s) * (1 - a)
  }
  return {
    center,
    captured,
    inset,
    ground,
    raw,
    shore,
    wet,
    inHouse,
    rivers,
    edges: [...allEdges.values()],
    grid,
    step,
    ox,
    oz,
    nx,
    nz,
  }
}
