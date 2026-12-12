// CPU-only bridge regressions. Use the actual terrain and navigation; no renderer,
// browser or artificial river-height function. Unrelated scene props are omitted.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ALEX, createLand } from '../src/land.js'
import { nav, Solids } from '../src/walk.js'
import { buildBridge } from '../src/bridge.js'
import map from '../data/map.json' with { type: 'json' }
import dem from '../data/dem.json' with { type: 'json' }

const land = createLand(map, dem)
const ground = (u, v) => land.ground(...ALEX.from(u, v))
const bridge = buildBridge(ALEX.length, ALEX.width, {}, ground)
const route = nav(land, new Solids(), bridge, { userData: { solids: [] } })
const deck = { area: 'deck', y: 0.004 }
const below = { area: 'land', y: -5.3 }

function follow(path, start) {
  let prev = start
  const areas = []
  for (let i = 1; i < path.length; ++i) {
    const [x0, z0] = path[i - 1],
      [x1, z1] = path[i]
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.05)
    for (let j = 0; j <= n; ++j) {
      const x = x0 + ((x1 - x0) * j) / n,
        z = z0 + ((z1 - z0) * j) / n
      const next = route.locate(...ALEX.from(x, z), prev)
      assert.ok(next, 'Blocked at local ' + x.toFixed(2) + ', ' + z.toFixed(2))
      assert.ok(Math.abs(next.y - prev.y) < 0.41, 'Discontinuity in ' + next.area)
      if (next.area !== areas.at(-1)) areas.push(next.area)
      prev = next
    }
  }
  return areas
}

test('Александровский: finite indexed geometry, valid transforms, separate walkable surface', () => {
  let meshes = 0
  bridge.traverse((m) => {
    if (!m.isMesh) return
    meshes++
    const { index, attributes } = m.geometry
    const size = attributes.position.count
    assert.ok(size > 0 && index.count % 3 === 0 && index.array.every((k) => k < size), m.name)
    for (const a of Object.values(attributes)) {
      assert.equal(a.count, size, m.name)
      assert.ok(a.array.every(Number.isFinite), m.name)
    }
    if (m.isInstancedMesh) {
      assert.ok(m.instanceMatrix.array.every(Number.isFinite), m.name)
      assert.ok(m.count > 0, m.name)
    }
  })
  assert.ok(meshes > 0 && meshes <= 60)
  assert.equal(bridge.userData.stairs.length, 2)
  assert.equal(bridge.userData.obstacles.filter((o) => o.r > 1).length, 20)
  assert.ok(bridge.userData.abutments.length)
})

for (const x of [-3.6, 4.2, 6.6]) {
  test('Ленина → южный съезд: x = ' + x, () => {
    const areas = follow(
      [
        [x, -90.5],
        [x, 142.4],
      ],
      { area: 'street', y: 0.105 },
    )
    assert.ok(areas.includes('deck'))
    assert.equal(areas.at(-1), 'land')
    assert.ok(!areas.includes('stairs'))
  })
}

for (const f of bridge.userData.stairs) {
  const name = f.x < 0 ? 'Западная лестница' : 'Восточная лестница'
  const base = [f.x, f.z - f.run - 0.6]
  const points = [[Math.sign(f.x) * 6.7, f.z], [f.x, f.z], base]
  test(name + ': спуск', () => {
    assert.ok(Math.abs(f.drop + ground(f.x, f.z - f.run)) < 1e-5)
    assert.deepEqual(follow(points, deck), ['deck', 'stairs', 'land'])
  })
  test(name + ': подъём', () => {
    assert.deepEqual(follow(points.slice().reverse(), { area: 'land', y: ground(...base) }), [
      'land',
      'stairs',
      'deck',
    ])
  })
}

for (const [label, z, skew] of [
  ['7 Ноября', -15.8, 0],
  ['Левый Берег', 24.3, -0.55],
  ['нижняя дорожка', 65.8, -0.52],
  ['верхняя дорожка', 73, -0.56],
  ['Гагарина', 81.86, -0.63],
]) {
  test('Под мостом: ' + label, () => {
    const line = [-10.5, 10.5].map((x) => [x, z + x * skew])
    assert.deepEqual(follow(line, { area: 'land', y: ground(...line[0]) }), ['land'])
  })
}

test('No walking through planters, lamp posts, parapets or piers; no blocked deck above piers', () => {
  for (const o of bridge.userData.obstacles) assert.equal(route.locate(...ALEX.from(o.x, o.z), deck), null)
  assert.equal(route.locate(...ALEX.from(8.06, 39), deck), null)
  for (const f of bridge.userData.stairs) {
    const edge = f.x + Math.sign(f.x) * (f.width / 2 - 0.05)
    assert.equal(route.locate(...ALEX.from(edge, f.z), deck), null)
  }
  const pier = ALEX.from(3, -11.8)
  assert.equal(route.locate(...pier, below), null)
  assert.equal(route.locate(...pier, deck)?.area, 'deck')
})

test('Switching dusk leaves geometry and navigation untouched', () => {
  const original = JSON.stringify(bridge.userData)
  const opal = bridge.children.find((o) => o.material.name.includes('opal glass'))
  const intensity = opal.material.emissiveIntensity
  bridge.userData.setDusk(true)
  assert.ok(opal.material.emissiveIntensity > intensity)
  bridge.userData.setDusk(false)
  assert.equal(opal.material.emissiveIntensity, intensity)
  assert.equal(JSON.stringify(bridge.userData), original)
})
