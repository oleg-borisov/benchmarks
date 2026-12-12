import test from 'node:test'
import assert from 'node:assert/strict'
import { createLand, ALEX, JUBILEE, CORE, CATHEDRAL } from '../src/land.js'
import { buildBridge } from '../src/bridge.js'
import { buildCathedral, buildSkyline } from '../src/cathedral.js'
import { traffic } from '../src/traffic.js'
import { manor, manorIds } from '../src/manor.js'
import { Group } from 'three'
import { buildLife } from '../src/life.js'
import { buildPlaces } from '../src/places.js'
import { buildHeritage, heritagePalette, heritageWays, heritageEdges } from '../src/heritage.js'
import { nav, Solids, stoops, stops, itinerary } from '../src/walk.js'
import map from '../data/map.json' with { type: 'json' }
import dem from '../data/dem.json' with { type: 'json' }

const land = createLand(map, dem),
  solids = new Solids()
const bridge = buildBridge(ALEX.length, ALEX.width, {}, (u, v) => land.ground(...ALEX.from(u, v)))
const cathedral = buildCathedral({}, land.ground)
const places = buildPlaces(map, land.ground)
for (const [x, z, r] of places.userData.obstacles) solids.circle(x, z, r)
const { treeCount } = buildLife(null, map, land, solids, {})
traffic(null, land, solids)
stoops(map, solids)
const route = nav(land, solids, bridge, cathedral)
const trail = itinerary(map, land)

test('Eight public starts are valid, distinct, with vegetation and monuments enabled', () => {
  assert.equal(stops.length, 8)
  assert.equal(new Set(stops.map((s) => s.id)).size, 8)
  assert.ok(treeCount > 1800)
  for (const stop of stops) {
    const p = route.start(stop)
    for (const key of ['x', 'y', 'z', 'yaw', 'pitch']) assert.ok(Number.isFinite(p[key]), stop.id)
    assert.equal(route.locate(p.x, p.z, p)?.area, p.area)
  }
})
for (const reverse of [false, true])
  test('1.13 km on foot, ' + (reverse ? 'cathedral → square' : 'square → cathedral'), () => {
    const path = reverse ? trail.slice().reverse() : trail
    const p = route.start({ id: 'itinerary', at: path[0], aim: path[1], tilt: 0 })
    const transitions = new Set([p.area])
    let travelled = 0
    for (const [x, z] of path.slice(1)) {
      travelled += route.move(p, x - p.x, z - p.z)
      assert.ok(Math.hypot(p.x - x, p.z - z) < 0.001, 'Blocked at ' + [x, z])
      transitions.add(p.area)
    }
    for (const surface of ['street', 'deck', 'stairs', 'land', 'jubilee']) assert.ok(transitions.has(surface))
    assert.ok(travelled > 1125 && travelled < 1130)
  })
test('Straight from the initial camera, pass planters and step off the far end of the bridge', () => {
  const p = route.start(stops[3])
  assert.equal(p.area, 'deck')
  const s = route.move(p, -Math.sin(p.yaw) * 149, -Math.cos(p.yaw) * 149)
  assert.ok(Math.abs(s - 149) < 0.001)
  assert.equal(p.area, 'land')
})
test('Borders, open water, churchyard, cinema steps and bridge rails constrain movement', () => {
  const [x0, z0, x1, z1] = CORE
  for (const [x, z] of [
    [x0 - 0.01, z0],
    [x1 + 0.01, z1],
    [...CATHEDRAL],
    [-409, -151],
    [-420, 49],
    JUBILEE.from(1.7, 0),
    ALEX.from(7.99, 13),
  ])
    assert.equal(route.locate(x, z), null, [x, z].join())
  const open = JUBILEE.from(7, 0)
  assert.ok(land.wet(...open))
  assert.equal(route.locate(...open), null)
  const p = route.start(stops[5])
  route.move(p, Math.cos(JUBILEE.angle) * 10, -Math.sin(JUBILEE.angle) * 10)
  assert.ok(Math.abs(JUBILEE.to(p.x, p.z)[0]) <= 1.35)
})
test('No tunnelling through the cinema, including during a slow frame', () => {
  const p = route.start(stops[2])
  route.move(p, 91, 0)
  assert.ok(p.x < -408)
  assert.ok(!land.inHouse(p.x, p.z))
})
function geometry(group) {
  let triangles = 0
  group.traverse((o) => {
    if (!o.isMesh) return
    const g = o.geometry,
      { position } = g.attributes
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
    if (g.index) assert.ok(g.index.array.every((i) => i < position.count))
    triangles += ((g.index?.count || position.count) / 3) * (o.isInstancedMesh ? o.count : 1)
  })
  return triangles
}
test('Every measured frontage still attaches to the intended source ring', () => {
  let n = 0,
    triangles = 0
  for (const [way, edges] of Object.entries(heritageEdges)) {
    const { p } = map.buildings.find((o) => o.id === way)
    const [, h] = heritagePalette[heritageWays[way]]
    const alt = p.map((x) => land.ground(...x))
    const y = (alt[edges[0][1]] + alt[edges[0][2]]) / 2
    for (const [id, a, b] of edges) {
      const width = Math.hypot(p[a][0] - p[b][0], p[a][1] - p[b][1])
      assert.ok(width > 4 && width < 111, id)
      const g = buildHeritage(id, width, h, {}, [alt[a] - y, alt[b] - y])
      const count = geometry(g)
      assert.ok(count > 0, id)
      triangles += count
      n++
    }
  }
  assert.equal(n, 27)
  assert.ok(triangles > 240000)
})
test('Cathedral, distant dome and monuments contain valid indexed geometry', () => {
  assert.ok(geometry(cathedral) > 140000)
  assert.ok(geometry(buildSkyline(land)) > 100)
  assert.ok(geometry(places) > 90000)
})
test('The two riverside contours replaced by the bank still have walk collisions', () => {
  const group = manor(new Group(), map, land, {})
  assert.equal(group.children.length, 2)
  assert.ok(geometry(group) > 2000)
  assert.equal(manorIds.size, 2)
  for (const id of manorIds) {
    const { p } = map.buildings.find((o) => o.id === id)
    assert.ok(
      p.some(([x, z]) => !route.locate(x, z)),
      id,
    )
  }
})
test('Twelve parked cars and two light poles occupy the same space with or without graphics', () => {
  const models = [],
    points = []
  for (const scene of [null, new Group()]) {
    const cars = [],
      poles = []
    const obj = traffic(scene, land, { poly: (p) => cars.push(p), circle: (...p) => poles.push(p) })
    models.push(cars)
    points.push(poles)
    if (scene) {
      const count = geometry(obj)
      assert.ok(count > 55000 && count < 62000)
    }
  }
  assert.equal(models[0].length, 12)
  assert.equal(points[0].length, 2)
  assert.deepEqual(models[0], models[1])
  assert.deepEqual(points[0], points[1])
  const previous = new Solids()
  for (const ring of models[0]) {
    const sum = ring.reduce(([a, b], [x, z]) => [a + x, b + z], [0, 0])
    assert.equal(route.locate(sum[0] / ring.length, sum[1] / ring.length), null)
    for (const [x, z] of ring) {
      assert.equal(previous.blocked(x, z, 0.13), false)
      assert.equal(land.wet(x, z), false)
      assert.ok(!land.inHouse(x, z))
    }
    previous.poly(ring)
  }
  for (const [x, z, r] of points[0]) {
    assert.equal(previous.blocked(x, z, r), false)
    assert.equal(route.locate(x, z), null)
  }
  assert.ok(route.locate(-54.047, 55.674))
})
