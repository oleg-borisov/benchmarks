import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import * as T from 'three'
import { addKazan } from '../src/kazan.js'
import { Walkable, project, contains } from '../src/geography.js'

const asset = path => readFileSync(new URL('../' + path, import.meta.url))
const buildings = JSON.parse(asset('data/buildings.json'))
const footprint = buildings.find(b => b.id === 'r11763697')
const scene = new T.Scene()
const { exclude, obstacles } = addKazan(T, scene, project, buildings)
const collider = new Walkable()
for (const ring of obstacles) collider.obstacle([ring])
scene.updateMatrixWorld(true)

// Fixed world-space anchors, independent of the model's procedural construction.
// Each open point is paired with an adjacent structural point that must be solid.
const anchors = [
  ['west arch',      [458.86092, 460.14579], [456.22391, 468.83444]],
  ['east arch',      [557.90002, 490.20416], [555.26302, 498.89281]],
  ['west aisle',     [467.09373, 491.12476], [468.55674, 490.34040]],
  ['east aisle',     [533.83775, 511.38157], [533.05748, 509.91638]],
  ['north portico',  [500.56529, 500.92514], [502.71490, 501.57755]],
  ['bronze doors',   [497.90215, 509.69991], [497.32131, 511.61371]],
]

test('Kazan: original OSM polygon is not used as a single solid wall', () => {
  assert.ok(footprint)
  assert.ok(exclude.includes(footprint.id))
  for (const [label, open, solid] of anchors) {
    assert.ok(contains(...open, footprint.rings), label + ': opening must be inside the mapped envelope')
    assert.equal(collider.clear(...open), true, label + ': false wall in opening')
    assert.equal(collider.clear(...solid), false, label + ': missing solid obstacle')
  }
})

test('Kazan: both archways, both curved galleries and the entrance are walkable end-to-end', () => {
  // 581 samples: 2 × (100 arch + 100 gallery + 40 column centres), 100 approach, 1 nave.
  // Local plan coordinates are metres from the drum, not image pixels or lon/lat.
  const a = Math.atan(.3035), c = Math.cos(a), s = Math.sin(a)
  const point = (u, v) => [489.48 + u*c - v*s, 537.45 + u*s + v*c]
  let samples = 0
  function check([x, z], expected) {
    assert.equal(collider.clear(x, z, .34), expected, 'Unexpected clearance at ' + [x, z].join(', '))
    samples++
  }
  function traverse(path) {
    const p = { x: path[0][0], z: path[0][1] }
    for (const [x, z] of path) {
      check([x, z], true)
      collider.move(p, x - p.x, z - p.z)
      assert.ok(Math.hypot(p.x - x, p.z - z) < .001, 'Unexpected collision near ' + [x, z].join(', '))
    }
  }
  const route = f => Array.from({length: 100}, (_, i) => f(i))
  for (const side of [-1, 1]) {
    traverse(route(i => point(side * (40 + .21*i), -65.08)))
    const arc = (r, angle) => point(side*r*Math.sin(angle), -72.8 + r*Math.cos(angle))
    traverse(route(i => arc(49.39, .377 + .00733*i)))
    for (let k = 0; k < 10; k++) {
      for (const r of [44.4, 47.73, 51.06, 54.39]) check(arc(r, .344 + .088*k), false)
    }
  }
  traverse(route(i => point(0, -70 + .4*i)))
  check(point(0, 0), false)
  assert.equal(samples, 581)
})

test('Kazan: geographic alignment, height, geometry and rendering budget', () => {
  const box = new T.Box3().setFromObject(scene)
  assert.ok(Math.abs(box.max.y - 71.6) < .01)
  assert.ok(contains(489.48, 537.45, footprint.rings))
  let count = 0, triangles = 0, instanced = 0
  scene.traverse(m => {
    if (!m.isMesh) return
    const g = m.geometry
    assert.ok(m.receiveShadow && m.castShadow)
    for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite))
    count++
    if (m.isInstancedMesh) instanced += m.count
    triangles += (g.index?.count ?? g.attributes.position.count)/3 * (m.count ?? 1)
  })
  // Node does not request the optional browser-only relief planes.
  assert.equal(instanced, 128)
  assert.ok(count <= 8 && triangles < 110000, 'Unexpected mesh count or tessellation')
})

test('Kazan: locally shipped image bytes correspond to the credited Commons versions', () => {
  const credits = asset('public/kazan/credits.html').toString('utf8')
  assert.match(credits, /creativecommons\.org\/licenses\/by-sa\/4\.0/)
  for (const [name, hash] of Object.entries({
    gate: '1531559cf49a452dfd2e780fcac00879d7b9c40e265543b72830e1cba902c8c1',
    left: '6a9c9815a8f7cc60216a08686047b0ae7fe9ce5bf78370a8334d666356be5508',
    right: '5b7599e3f9f34deae60cf6c1cca2c483a5c4b92f2ec45001f1bdf7b43678221b',
  })) {
    assert.ok(credits.includes(name + '.jpg'))
    assert.equal(createHash('sha256').update(asset('public/kazan/' + name + '.jpg')).digest('hex'), hash)
  }
})
