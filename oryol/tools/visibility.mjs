// Planimetric candidate visibility, not photographic evidence. A narrow
// passage between footprints may still be hidden by a tree, vehicle or slope.
import { bounds, distance2 } from '../src/land.js'
import { itinerary } from '../src/walk.js'

export function sightLines(map, land) {
  const path = itinerary(map, land)
  const stations = []
  let length = 0,
    next = 0
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [u, v] = path[i],
      l = Math.hypot(u - x, v - z)
    if (!l) continue
    for (; next < length + l; next += 2.5)
      stations.push([x + ((u - x) * (next - length)) / l, z + ((v - z) * (next - length)) / l, next])
    length += l
  }
  stations.push([...path.at(-1), length])
  const edge = (a, b) => ({ x: a[0], z: a[1], u: b[0] - a[0], v: b[1] - a[1] })
  const ring = (p) => p.map((a, i) => edge(a, p[(i + 1) % p.length]))
  const walls = map.buildings
    .filter((b) => b.t.building !== 'roof' && b.id !== 'w1133013144')
    .map((b) => ({ id: b.id, r: ring(b.p), bb: bounds(b.p) }))
  const cross = (a, b, x, z) => a * z - b * x
  function clear(x, z, dx, dz, bx, bz) {
    const x0 = Math.min(x, bx),
      x1 = Math.max(x, bx),
      z0 = Math.min(z, bz),
      z1 = Math.max(z, bz)
    for (const { bb, r } of walls) {
      if (x1 < bb[0] || x0 > bb[2] || z1 < bb[1] || z0 > bb[3]) continue
      for (const e of r) {
        const den = cross(dx, dz, e.u, e.v)
        if (Math.abs(den) < 1e-8) continue
        const px = e.x - x,
          pz = e.z - z
        const t = cross(px, pz, e.u, e.v) / den
        if (t <= 1e-6 || t >= 0.999995) continue
        const s = cross(px, pz, dx, dz) / den
        if (s > -0.000001 && s < 1.000001) return false
      }
    }
    return true
  }
  const rounded = (x) => Math.round(x * 10) / 10
  return function visibility({ p }) {
    const edges = ring(p)
    const sorted = stations
      .map(([x, z, d]) => {
        let min = Infinity
        for (let i = 0; i < p.length; i++) min = Math.min(min, distance2(x, z, p[i], p[(i + 1) % p.length]))
        return { x, z, d, r: Math.sqrt(min) }
      })
      .sort((a, b) => a.r - b.r)
    let r = Infinity,
      from = null,
      face = null
    for (const s of sorted) {
      if (s.r >= r) break
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i],
          w = Math.hypot(e.u, e.v)
        if (w < 0.6) continue
        const f = ((s.x - e.x) * e.u + (s.z - e.z) * e.v) / (w * w)
        for (const t of [Math.min(0.94, Math.max(0.06, f)), 0.25, 0.5, 0.75]) {
          const x = e.x + e.u * t,
            z = e.z + e.v * t,
            dx = x - s.x,
            dz = z - s.z
          const l = Math.hypot(dx, dz)
          if (l >= r || Math.abs(cross(dx, dz, e.u, e.v)) < 0.17 * l * w) continue
          if (!clear(s.x, s.z, dx, dz, x, z)) continue
          r = l
          from = [rounded(s.x), rounded(s.z), rounded(s.d)]
          face = i
        }
      }
    }
    return {
      distance: rounded(sorted[0].r),
      direct: Number.isFinite(r) ? rounded(r) : null,
      priority: r <= 60 ? 'P1' : r <= 140 ? 'P2' : r < Infinity ? 'P3' : 'P4',
      from,
      face,
    }
  }
}
