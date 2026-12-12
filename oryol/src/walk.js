import { cinemaCourt } from './capture/cinema-court.js'
import { flights, stepLevel } from './embankment.js'
import {
  ALEX,
  JUBILEE,
  CORE,
  CATHEDRAL,
  Index,
  bounds,
  inside,
  nearEdge,
  clamp,
  smooth,
  rectangle,
} from './land.js'
import { medians, hasLawn } from './surface.js'

export const stops = [
  { id: 'lenina', title: 'Улица Ленина', at: [-420.55, -72], aim: [-430.5, -125], tilt: 0.094 },
  { id: 'square', title: 'Площадь Ленина', at: [-465.4, -485.8], aim: [-508.4, -442.6], tilt: 0.079 },
  {
    id: 'cinema',
    title: 'Кинотеатр «Победа» · 2020–2021',
    at: [-428.3, -149],
    aim: [-407.4, -152.8],
    tilt: 0.237,
  },
  {
    id: 'alexander',
    title: 'Александровский мост',
    at: ALEX.from(4.2, -8),
    aim: ALEX.from(4.2, 53),
    tilt: 0.04,
  },
  { id: 'river', title: 'Берег Орлика', at: [-333, 182], aim: [-370.5, 243.12], tilt: 0.083 },
  {
    id: 'jubilee',
    title: 'Юбилейный мост',
    at: JUBILEE.from(-0.45, -24),
    aim: JUBILEE.from(0.2, -17.3),
    tilt: 0.166,
  },
  { id: 'cathedral', title: 'Богоявленский собор', at: [-93.68, 68.79], aim: [-87.5, 4.2], tilt: 0.28 },
  { id: 'park', title: 'Детский парк', at: [-258.3, -70.3], aim: [-261.74, -83.12], tilt: 0.015 },
]
export class Solids {
  index = new Index(9)
  circle(x, z, r) {
    this.index.add({ x, z, r }, [x - r, z - r, x + r, z + r])
  }
  poly(p) {
    this.index.add({ p }, bounds(p))
  }
  blocked(x, z, r) {
    return this.index
      .get(x, z)
      .some((o) =>
        o.p ? inside(x, z, o.p) || nearEdge(x, z, o.p, r) : (x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + r) ** 2,
      )
  }
}
// Fixed frontages project beyond their source footprints. Their stoops and
// parapets are not public passages and must not be possible to walk through.
export function stoops(map, solids, captured = false) {
  function face(id, i, j, depth, margin = 0, fromRight = Infinity) {
    const p = map.buildings.find((o) => o.id === id).p,
      [x, z] = p[i],
      [u, v] = p[j]
    const len = Math.hypot(u - x, v - z),
      vx = (u - x) / len,
      vz = (v - z) / len
    const pt = (s, d) => [x + vx * s - vz * d, z + vz * s + vx * d]
    const left = Math.max(margin, len - fromRight),
      right = len - margin
    solids.poly([pt(left, 0), pt(right, 0), pt(right, depth), pt(left, depth)])
  }
  face('w115951078', 0, 2, captured ? 2.28 : 4.36)
  face('w1137582717', 5, 4, 1.695)
  face('w1137582717', 5, 4, 3.165, 1.65, 3.52)
  face('r1393157', 15, 14, 0.62)
  if (captured) {
    face('w1137582717', 3, 2, 1.3, 0.28, 6.42)
    face('w116713958', 1, 0, 0.81)
    const p = map.buildings.find((o) => o.id === 'w116713958').p
    const [x, z] = p[0],
      dx = p[5][0] - x,
      dz = p[5][1] - z,
      len = Math.hypot(dx, dz)
    const end = Math.min(34, len)
    solids.poly(
      [
        [0, 0],
        [end, 0],
        [end, 1.28],
        [0, 1.28],
      ].map(([a, b]) => [x + (a * dx - b * dz) / len, z + (a * dz + b * dx) / len]),
    )
  }
}

export function nav(land, solids, bridge, cathedral, otherSpans = [], map = null) {
  const stairProfiles = map && land.captured ? flights(map, land) : []
  const cinema = map && land.captured ? cinemaCourt(map, land) : null
  const theatre = map && land.captured ? map.buildings.find((o) => o.id === 'w96769886')?.p : null
  const forecourt = (x, z) => {
    if (!theatre) return null
    const [[X, Z], [a, b]] = theatre,
      dx = X - a,
      dz = Z - b,
      len = Math.hypot(dx, dz)
    const t = ((x - a) * dx + (z - b) * dz) / len,
      y = (-(x - a) * dz + (z - b) * dx) / len
    if (t < 0.12 || t > len - 0.12 || y < 0 || y > 4.78) return null
    return land.ground(a, b) + 1.684 - 0.168 * Math.max(0, Math.ceil((y - 0.55) / 0.47))
  }
  const { stairs, footprint, obstacles, sidewalkY, sidewalkWidth } = bridge.userData
  const [cx, cz] = CATHEDRAL
  for (const [x0, z0, x1, z1] of cathedral.userData.solids)
    solids.poly(rectangle(cx + x0, cz + z0, cx + x1, cz + z1))
  const blocked = (x, z, r) => land.inHouse(x, z, r) || solids.blocked(x, z, r)
  const [x0, z0, x1, z1] = CORE
  function locate(x, z, previous) {
    if (x < x0 || x > x1 || z < z0 || z > z1) return null
    const radius = 0.244
    const [u, v] = ALEX.to(x, z)
    const deck = inside(u, v, footprint)
    const onBridge = previous?.area === 'deck' || previous?.area === 'stairs'
    const y0 = previous?.y ?? Infinity
    if (Math.abs(u) < 20 && v > -90 && v < 142) {
      for (const s of stairs) {
        const dz = s.z - v,
          dx = Math.abs(u - s.x)
        if (dx > s.width / 2 + 0.24 || dz < -s.landing || dz > s.run) continue
        const progress = clamp((dz - s.landing) / (s.run - s.landing))
        const y = sidewalkY * (1 - progress) - s.drop * progress
        if (onBridge || Math.abs(y - y0) < 0.31) {
          if (dz > s.landing - 0.03 && Math.abs(u) < 8.2) continue
          if (
            (dx > s.width / 2 - radius && dz > s.landing - 0.03) ||
            Math.abs(u) > Math.abs(s.x) + s.width / 2 - radius
          )
            return null
          return { y, area: 'stairs' }
        }
      }
      if (
        !onBridge &&
        y0 < -2 &&
        bridge.userData.abutments?.some((p) => inside(u, v, p) || nearEdge(u, v, p, radius))
      )
        return null
      if (deck && (onBridge || y0 > -0.47)) {
        if (obstacles.some((o) => (o.x - u) ** 2 + (o.z - v) ** 2 < (o.r + radius) ** 2)) return null
        const right = 8.2 + (Math.max(0, v - 81) * 10.1) / 56.7
        const left = -8.2 + (Math.max(0, v - 95.6) * 2.2) / 45.4
        const clearance = Math.min(right - u, u - left)
        if (clearance < 0.43 && !stairs.some((s) => s.x * u > 0 && Math.abs(v - s.z) < s.landing - 0.13))
          return null
        return { area: 'deck', y: clearance < sidewalkWidth ? (land.captured ? 0.132 : sidewalkY) : 0.004 }
      }
    }
    if (onBridge && previous.area === 'deck' && v > -88.3 && v < 137) return null
    const [a, b] = JUBILEE.to(x, z)
    if (Math.abs(b) < JUBILEE.length / 2 + 0.27 && Math.abs(a) < 2.57) {
      if (Math.abs(a) > 1.34) return null
      return { y: JUBILEE.y + 0.043, area: 'jubilee' }
    }
    for (const f of otherSpans) {
      const [u, v] = f.to(x, z)
      if (Math.abs(u) < f.width / 2 && Math.abs(v) < f.length / 2) {
        if (Math.abs(u) > f.width / 2 - 0.37) return null
        return { area: 'crossing', y: f.level(v) }
      }
    }
    if (land.wet(x, z) || land.shore(x, z) < 0.46 || blocked(x, z, radius)) return null
    const insideCourt = cinema?.height(x, z)
    if (insideCourt != null) {
      if (previous && Math.abs(y0 - insideCourt) > 0.4) return null
      return { y: insideCourt, area: 'land' }
    }
    const y = forecourt(x, z) ?? stepLevel(stairProfiles, x, z) ?? land.ground(x, z)
    if (previous && Math.abs(y0 - y) > 0.4) return null
    if (z < 123 && z > -434) {
      const offset = Math.abs(x - land.center(z))
      if (offset < 13.5) {
        const grass = hasLawn(land, z) && offset < 2.08 && medians.some(([l, r]) => z >= l && z <= r)
        return { area: grass ? 'grass' : 'street', y: y + (grass ? 0.183 : offset > 6.9 ? 0.128 : 0.049) }
      }
    }
    return { y, area: 'land' }
  }

  function start(stop) {
    const [x, z] = stop.at,
      [tx, tz] = stop.aim,
      position = locate(x, z)
    if (!position) throw new Error('Недоступная точка: ' + stop.id)
    return { x, z, ...position, yaw: Math.atan2(x - tx, z - tz), pitch: stop.tilt }
  }
  // Sweep in sub-steps smaller than the character radius. Slide on a wall
  // instead of tunnelling through it when a browser frame takes unusually long.
  function move(player, dx, dz) {
    const length = Math.hypot(dx, dz),
      steps = Math.ceil(length / 0.1)
    if (!steps) return false
    const step = (x, z) => {
      const next = locate(x, z, player)
      if (!next) return false
      Object.assign(player, { x, z, ...next })
      return true
    }
    let walked = 0
    for (let i = 0; i < steps; i++) {
      const x = player.x,
        z = player.z
      if (!step(x + dx / steps, z + dz / steps)) {
        if (dx) step(x + dx / steps, z)
        if (dz) step(player.x, player.z + dz / steps)
      }
      walked += Math.hypot(player.x - x, player.z - z)
    }
    return walked
  }
  return { locate, start, move }
}

// A suggested continuous walk, not a camera rail. Both directions use the same
// terrain, two bridge levels, furniture and collision constraints as free mode.
export function itinerary(map, land) {
  const highStreet = Array.from({ length: 567 }, (_, i) => [land.center(-443 + i) + 3.8, -443 + i])
  const yard = map.ways.find((o) => o.id === 'w1133013122').p
  return [
    stops[1].at,
    ...highStreet,
    ALEX.from(4.2, -86),
    ALEX.from(3.8, -21),
    ALEX.from(9.45, -21),
    ALEX.from(9.45, -30),
    stops[4].at,
    [-278, 137],
    [-241, 84],
    [-208, 50],
    [-197, 36],
    JUBILEE.from(0, -30),
    JUBILEE.from(0, 0),
    JUBILEE.from(0, 30),
    stops[6].at,
    ...yard,
  ]
}
