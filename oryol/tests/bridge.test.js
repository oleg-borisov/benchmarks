// CPU-only bridge regressions. Use the actual terrain and navigation; no renderer,
// browser or artificial river-height function. Unrelated scene props are omitted.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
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

function view(u, v, quality, moving) {
  bridge.userData.update([u, v], quality, moving)
  const meshes = new Map()
  let triangles = 0
  bridge.traverseVisible((m) => {
    if (!m.isMesh) return
    const count = m.isInstancedMesh ? m.count : 1
    assert.ok(count > 0, m.name)
    triangles += (m.geometry.index.count / 3) * count
    meshes.set(m.name.replace('Orlik · ', ''), m)
  })
  return { meshes, triangles }
}

// Compare whole transforms, not just totals: a duplicate can mask a missing vat.
function transforms({ meshes }, ...names) {
  const values = []
  for (const name of names) {
    const mesh = meshes.get(name)
    if (!mesh) continue
    for (let i = 0; i < mesh.count; i++) {
      values.push(mesh.instanceMatrix.array.subarray(i * 16, (i + 1) * 16).join(','))
    }
  }
  return values.sort()
}

test('LOD movement budgets include every instance and leave the pierced railing in view', () => {
  const overview = view(3.9, -8, 'ultra', false)
  assert.ok(overview.triangles >= 345000)
  for (const moving of [true, false]) {
    for (const u of [-12, -6.4, 0, 3.9, 7.3, 10.1]) {
      for (let v = -94; v <= 144; v += 2) {
        const low = view(u, v, 'low', moving)
        assert.ok(low.triangles <= (moving ? 25000 : 55000), String(low.triangles))
        assert.ok(low.meshes.has('openwork') && low.meshes.has('travel string'))
        assert.ok(low.meshes.has('travel petals') && low.meshes.has('travel seats form'))
        if (moving) assert.ok(low.meshes.size <= 22)
        const balanced = view(u, v, 'balanced', moving)
        assert.ok(balanced.triangles <= 90000, String(balanced.triangles))
        assert.ok(balanced.meshes.size <= 40)
      }
    }
  }
  assert.equal(view(3.9, -8, 'native', true).triangles, overview.triangles)
})

test('All seats, lamps and posts retain their transforms and collisions through LOD changes', () => {
  const original = JSON.stringify(bridge.userData)
  const markers = [
    ['seats speckle', 'travel seats form', 20],
    ['lantern metal', 'travel lamps form', 18],
    ['corona pale', 'travel tall form', 4],
    ['baluster metal', 'travel posts form', 236],
  ]
  const full = view(0, 0, 'ultra', false)
  const expected = markers.map(([detail]) => transforms(full, detail))
  for (const pose of [
    [-6.6, -53, 'low', true],
    [0, 11, 'low', false],
    [3.9, -8, 'balanced', true],
    [7.6, 57, 'balanced', false],
    [350, 240, 'balanced', false],
    [350, 240, 'native', true],
    [0, 0, 'ultra', false],
  ]) {
    const current = view(...pose)
    for (const [i, [detail, proxy, count]] of markers.entries()) {
      assert.equal(expected[i].length, count)
      assert.deepEqual(transforms(current, detail, proxy), expected[i])
    }
    assert.deepEqual(
      transforms(current, 'seats speckle'),
      transforms(current, 'petunias-0 blooms', 'petunias-1 blooms'),
    )
    assert.equal(JSON.stringify(bridge.userData), original)
    for (const o of bridge.userData.obstacles) assert.equal(route.locate(...ALEX.from(o.x, o.z), deck), null)
  }
})

test('Hysteresis avoids thrashing at the detailed seat boundary; still frames require no upload', () => {
  const active = (u) => {
    const { meshes } = view(u, 11, 'balanced', false)
    const m = meshes.get('seats speckle')
    if (!m) return false
    for (let i = 0; i < m.count; i++) if (m.instanceMatrix.array[i * 16 + 14] === 11) return true
    return false
  }
  assert.ok(active(1.5))
  assert.ok(active(14))
  assert.ok(!active(16))
  assert.ok(!active(14))
  assert.ok(active(12))
  const versions = () => bridge.children.map((m) => m.instanceMatrix?.version)
  const before = versions()
  active(12.05)
  active(12)
  assert.deepEqual(versions(), before)
  view(0, 0, 'ultra', false)
})

test('Dusk travels across detail levels and keeps low movement under 25k triangles', () => {
  const low = view(0, 0, 'low', true)
  const dim = low.meshes.get('travel lamps lamp').material.color.r
  try {
    bridge.userData.setDusk(true)
    const night = view(0, 0, 'low', true)
    assert.ok(night.meshes.get('travel lamps lamp').material.color.r > dim)
    assert.ok(night.meshes.has('lamplight') && night.triangles <= 25000)
    const full = view(0, 0, 'native', false)
    assert.ok(full.meshes.get('corona opal').material.emissiveIntensity > 1)
    assert.ok(full.meshes.has('lamplight') && !full.meshes.has('travel string'))
  } finally {
    bridge.userData.setDusk(false)
    view(0, 0, 'ultra', false)
  }
})

test('Only low movement substitutes the asphalt; normal and roughness maps survive stopping', () => {
  const maps = { road: new Texture(), roadNormal: new Texture(), roadRough: new Texture() }
  const span = buildBridge(ALEX.length, ALEX.width, maps, ground)
  const deck = span.children.find((mesh) => mesh.name === 'Orlik · asphalt')
  const original = deck.material
  const road = (quality, moving) => {
    span.userData.update([3.9, -8], quality, moving)
    return deck.material
  }
  const quick = road('low', true)
  assert.ok(quick.isMeshLambertMaterial)
  assert.equal(quick.map, maps.road)
  assert.equal(quick.normalMap, null)
  const preview = { fragmentShader: '#include <map_fragment>' }
  quick.onBeforeCompile(preview)
  assert.equal(preview.fragmentShader.match(/texture2D\(/g)?.length, 1)
  for (const [quality, moving] of [
    ['low', false],
    ['balanced', true],
    ['balanced', false],
    ['native', true],
    ['ultra', false],
  ]) {
    assert.equal(road(quality, moving), original)
    assert.equal(original.map, maps.road)
    assert.equal(original.normalMap, maps.roadNormal)
    assert.equal(original.roughnessMap, maps.roadRough)
    assert.equal(road('low', true), quick)
  }
})
