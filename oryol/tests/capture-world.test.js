import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3, Texture, PerspectiveCamera } from 'three'
import { readFileSync } from 'node:fs'
import { ALEX, JUBILEE, createLand } from '../src/land.js'
import {
  registration,
  fromRiver,
  toRiver,
  bankEdge,
  roadEdge,
  parkEdge,
  parkWalk,
  parkCrest,
} from '../src/riverFrame.js'
import { flights } from '../src/embankment.js'
import { buildBridge } from '../src/bridge.js'
import { assemble } from '../src/capture/index.js'
import { cinemaCourt } from '../src/capture/cinema-court.js'
import { buildLife } from '../src/life.js'
import { buildPlaces } from '../src/places.js'
import { traffic } from '../src/traffic.js'
import { nav, Solids, stoops, stops, itinerary } from '../src/walk.js'
import map from '../data/map.json' with { type: 'json' }
import dem from '../data/dem.json' with { type: 'json' }
const land = createLand(map, dem, true),
  scene = new Group(),
  solids = new Solids()
const read = (file) => readFileSync(new URL('../public/cathedral-capture/' + file, import.meta.url))
const load = async () => [
  JSON.parse(read('control.json')),
  Uint8Array.from(read('sky.bin')).buffer,
  Uint8Array.from(read('relief.bin')).buffer,
  new Texture(),
]
const survey = await assemble(scene, { map, land, quality: 'low', textures: {}, load }, true)
const bridge = buildBridge(ALEX.length, ALEX.width, {}, (u, v) => land.ground(...ALEX.from(u, v)), true)
for (const [x, z, r] of buildPlaces(map, land.ground).userData.obstacles) solids.circle(x, z, r)
buildLife(null, map, land, solids, {})
traffic(null, land, solids)
stoops(map, solids, true)
for (const p of survey.packs.bank.userData.barriers) solids.poly(p)
for (const pack of Object.values(survey.packs))
  for (const [x, z, r] of pack.userData.circles || []) solids.circle(x, z, r)
if (survey.replaced.has('r1454632')) solids.circle(-232.64, 319.14, 9.85)
const route = nav(land, solids, bridge, survey.packs.cathedral, [], map)
test('Every real capture pack contributes geometry and explicit surface evidence', () => {
  assert.ok(
    ['bank', 'rail', 'cathedral', 'lenina', 'square', 'yubileyny', 'gostinaya', 'garden', 'quarter'].every(
      (slug) => survey.packs[slug],
    ),
  )
  const r = survey.records
  assert.ok(r.length >= 37)
  assert.equal(new Set(r.map((i) => i.id)).size, r.length)
  for (const x of r) {
    assert.ok(
      x.observed.length &&
        x.sources.length &&
        (x.inferred.length || x.status === 'removed') &&
        x.missing.length,
      x.id,
    )
    for (const s of x.sources)
      assert.ok(
        s.url?.startsWith('https://') && s.license && s.author && s.role,
        x.id + ' ' + JSON.stringify(s),
      )
  }
  for (const id of survey.replaced)
    assert.ok(
      r.some((i) => i.id === id),
      id,
    )
  assert.equal(bridge.userData.obstacles.length, 22)
  assert.ok(survey.packs.cathedral.userData.solids.length > 400)
  for (const stop of stops) {
    const player = route.start(stop)
    for (const q of ['low', 'balanced', 'native', 'ultra'])
      survey.update(new Vector3(player.x, player.y + 1.66, player.z), q, q === 'low', q === 'native')
  }
})
for (const reverse of [0, 1])
  test('Real scene: physical 1.13 km walk ' + (reverse ? 'uphill' : 'downhill'), () => {
    let trail = itinerary(map, land)
    if (reverse) trail = trail.reverse()
    const p = route.start({ id: 'itinerary', at: trail[0], aim: trail[1], tilt: 0 }),
      areas = new Set()
    let walked = 0
    for (const [x, z] of trail.slice(1)) {
      walked += route.move(p, x - p.x, z - p.z)
      areas.add(p.area)
      assert.ok(Math.hypot(p.x - x, p.z - z) < 0.001, 'Blocked at ' + [x, z] + ' from ' + [p.x, p.z])
    }
    for (const surface of ['street', 'stairs', 'deck', 'land', 'jubilee'])
      assert.ok(areas.has(surface), surface)
    assert.ok(walked > 1125 && walked < 1130)
  })
test('Approach, walk laterally and advance to the near rail; do not walk through it', () => {
  let p = route.start({ id: 'bank', at: ALEX.from(4.23, -4), aim: [-309, 251.2], tilt: -0.035 })
  assert.ok(route.move(p, ALEX.s * 8, ALEX.c * 8) > 7.99)
  assert.ok(route.move(p, ALEX.c * 2.7, -ALEX.s * 2.7) > 2.69)
  assert.ok(p.y > 0.1 && p.area === 'deck')
  route.move(p, ALEX.c * 7, -ALEX.s * 7)
  assert.ok(ALEX.to(p.x, p.z)[0] < 7.8)
  assert.equal(route.locate(...JUBILEE.from(2, 0)), null)
})
test('A measured cross-section is not a height survey; steps meet real walkable terrain', () => {
  assert.ok(Math.abs(registration.surveyLength - 97.164) < 0.001)
  assert.ok(Math.abs(registration.osmLength - 97.718) < 0.001)
  assert.ok(registration.endpointResidual < 0.28)
  for (const x of [-14, 3, 22, 39, 58]) {
    const y = (z) => land.ground(...toRiver(x, z))
    const wet = (z) => land.wet(...toRiver(x, z))
    const right = bankEdge(x),
      left = parkEdge(x),
      upper = roadEdge(x)
    assert.ok(right - upper > 9.2 && right - upper < 10.6)
    assert.ok(y(upper) > y(right) + 1.3)
    assert.ok(y(parkCrest(x)) > y(parkWalk(x)) + 0.85)
    assert.ok(wet(right + 0.1) && wet(left - 0.1) && !wet(right - 0.1) && !wet(left + 0.1))
    assert.ok(!route.locate(...toRiver(x, right + 0.1)))
    assert.ok(fromRiver(...toRiver(x, left)).every((q, i) => Math.abs(q - [x, left][i]) < 1e-5))
  }
  for (const s of flights(map, land)) {
    assert.ok(s.steps >= 6 && Math.abs(s.height(s.steps) - s.end) < 1e-7, s.id)
    const p = route.start({ id: s.id, at: s.at(0, 0), aim: s.at(s.d, 0), tilt: 0 })
    let prev = p.y
    for (let i = 1; i <= 128; i++) {
      const [x, z] = s.at((i * s.d) / 128, 0)
      route.move(p, x - p.x, z - p.z)
      assert.ok(Math.hypot(x - p.x, z - p.z) < 0.02, s.id + ' blocked at ' + [x, z])
      assert.ok(Math.abs(p.y - prev) < 0.23, s.id)
      prev = p.y
    }
  }
})
test('Metre inset vertices are the same vertices as physics on both banks', () => {
  const { inset, ground, ox, oz, nx } = land
  assert.ok(inset.size > 500)
  for (const [k, h] of inset) {
    const x = ox + (k % nx) * 4,
      z = oz + Math.floor(k / nx) * 4
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++) assert.ok(Math.abs(ground(x + i, z + j) - h[i + 5 * j]) < 0.000003)
  }
})
test('The trading rows tunnel remains open in the full city, not just in the isolated model', () => {
  const path = [
    [-75.03, 84.6],
    [-59.85, 99.86],
  ]
  for (const reverse of [false, true]) {
    const [start, end] = reverse ? [...path].reverse() : path
    const player = route.start({ id: 'pochtovy', at: start, aim: end, tilt: 0 })
    for (let i = 1; i <= 468; i++) {
      const x = start[0] + ((end[0] - start[0]) * i) / 468,
        z = start[1] + ((end[1] - start[1]) * i) / 468
      route.move(player, x - player.x, z - player.z)
      assert.ok(Math.hypot(player.x - x, player.z - z) < 0.001, 'Blocked at ' + [x, z])
    }
  }
})
test('Demolished courtyard home 30A is not frontage 30; no ghost wall', () => {
  const lot = map.buildings.find((o) => o.id === 'w1133013144').p
  const c = lot.reduce(([u, v], [x, z]) => [u + x / lot.length, v + z / lot.length], [0, 0])
  assert.equal(survey.records.find((x) => x.id === 'w1133013144').status, 'removed')
  assert.ok(survey.records.some((x) => x.id === 'w115951086' && x.status !== 'removed'))
  assert.equal(land.inHouse(...c), false)
  assert.ok(createLand(map, dem, false).inHouse(...c))
})
test('Culling bridge posts behind a moving low-grade camera is fully reversible', () => {
  const cam = new PerspectiveCamera(66, 16 / 9, 0.065, 485),
    p = route.start({ id: 'bank', at: ALEX.from(5.43, -4.76), aim: [-317.65, 265.96], tilt: -0.078 })
  cam.position.set(p.x, p.y + 1.66, p.z)
  cam.rotation.set(p.pitch, p.yaw, 0, 'YXZ')
  cam.updateMatrixWorld()
  function measure(moving) {
    survey.update(cam.position, 'low', moving, false, cam)
    let instances = 0
    survey.packs.rail.traverse((m) => {
      if (m.isInstancedMesh) instances += m.count
    })
    return instances
  }
  const full = measure(false),
    moving = measure(true)
  assert.ok(moving > 0 && moving < full)
  assert.equal(measure(false), full)
})

test('Победа: actual footways, seven steps, cross-terrace returns and wall barriers', () => {
  const court = cinemaCourt(map, land),
    mid = (court.left + court.right) / 2
  const stops = [
    [mid, 19.5],
    [mid, 2.73],
    [mid, 19.5],
    [mid, 5.3],
    [-2.65, 5.3],
    [2 * mid + 2.65, 5.3],
    [mid, 5.3],
  ]
  const p = route.start({ id: 'площадка', at: court.at(...stops[0]), aim: court.at(...stops[1]), tilt: 0 })
  for (const step of stops.slice(1)) {
    const [x, z] = court.at(...step)
    route.move(p, x - p.x, z - p.z)
    assert.ok(
      Math.hypot(p.x - x, p.z - z) < 0.001,
      'Blocked at ' + court.local(p.x, p.z) + ' heading to ' + step,
    )
  }
  for (const u of [3, 2 * mid - 3]) assert.equal(route.locate(...court.at(u, 9)), null)
  assert.equal(route.locate(...court.at(mid, 1.2)), null)
})

test('Ленина 24/26: follow the actual tunnel centreline into the yard and back, not through the walls', () => {
  const way = map.ways.find((o) => o.id === 'w1137582693')
  assert.equal(way.t.tunnel, 'building_passage')
  const [[x, z], [X, Z]] = way.p
  const d = Math.hypot(X - x, Z - z),
    dx = (X - x) / d,
    dz = (Z - z) / d
  const at = (u, v = 0) => [x + u * dx - v * dz, z + u * dz + v * dx]
  const classic = createLand(map, dem, false)
  assert.ok(d > 14.79 && d < 14.8)
  for (const forward of [true, false]) {
    const a = forward ? -1 : d + 1,
      b = forward ? d + 1 : -1
    const player = route.start({ id: way.id, at: at(a), aim: at(b), tilt: 0 })
    for (let i = 1; i <= 350; ++i) {
      const [x, z] = at(a + ((b - a) * i) / 350)
      route.move(player, x - player.x, z - player.z)
      assert.ok(Math.hypot(player.x - x, player.z - z) < 0.001, 'Passage blocked at ' + [x, z])
    }
  }
  for (let u = 0.5; u < d - 0.5; u += 0.2) {
    assert.ok(classic.inHouse(...at(u)))
    assert.ok(land.inHouse(...at(u), 1.51))
    for (const side of [-1, 1]) {
      assert.ok(route.locate(...at(u, 1.19 * side)))
      assert.equal(route.locate(...at(u, 1.32 * side)), null)
    }
  }
})

test('Орлик: mapped handrail, clear treads, toe path and the actual pavement height', () => {
  const f = flights(map, land)
  const byBank = f.find((s) => s.id === 'w640329173'),
    byPark = f.find((s) => s.id === 'w640329162')
  assert.equal(byBank.half, 1.5)
  assert.equal(byBank.handrail, false)
  assert.equal(byPark.steps, 10)
  assert.ok(byPark.asphalt && byPark.handrail)
  for (const s of f) {
    for (let i = 0; i < 1000; i++)
      for (const j of [-0.97, -0.8, 0, 0.8, 0.97]) {
        const [x, z] = s.at((s.d * i) / 1000, s.half * j)
        const tread = s.height(Math.floor((s.steps * i) / 1000)) + 0.052
        assert.ok(land.ground(x, z) < tread - 0.018, 'Tread occluded at ' + [x, z])
      }
  }
  for (const sign of [-1, 1])
    for (const v of [-10.4, 14.4, 39.4, 69.4]) {
      const p = route.locate(...ALEX.from(sign * 6.67, v))
      assert.ok(p && Math.abs(p.y - 0.132) < 0.0001)
    }
})

test('Raised beds leave a through lane, cross-street and approach to the rebuilt cinema', () => {
  for (let z = -414; z < -118; z += 0.4) {
    for (const d of [-3.8, 0, 3.8])
      assert.equal(route.locate(land.center(z) + d, z)?.area, 'street', 'Through lane blocked at ' + [d, z])
  }
  for (const [z, d] of [
    [-408, 5.27],
    [-207.9, 5.27],
    [-143.7, -5.27],
  ])
    assert.equal(route.locate(land.center(z) + d, z), null)
  for (const z of [-201, -116.6, -149])
    for (let d = -3.9; d < 6.4; d += 0.1)
      assert.ok(route.locate(land.center(z) + d, z), 'Crossing blocked at ' + [d, z])
  assert.equal(route.locate(land.center(-56), -56)?.area, 'grass')
})
