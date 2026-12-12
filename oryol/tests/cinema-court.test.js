import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3, Raycaster } from 'three'
import { createLand } from '../src/land.js'
import { Solids } from '../src/walk.js'
import { cinemaCourt } from '../src/capture/cinema-court.js'
import map from '../data/map.json' with { type: 'json' }
import dem from '../data/dem.json' with { type: 'json' }

const land = createLand(map, dem, true),
  court = cinemaCourt(map, land),
  mid = (court.left + court.right) / 2
const stones = new Solids(),
  trees = [],
  group = court.construct(new Group(), stones, trees, {}, null)
test('Ленина, 22: entrance and landing actually follow the three mapped path axes', () => {
  const way = (id) => map.ways.find((o) => o.id === id).p.map((v) => court.local(...v))
  const stairs = way('w1133013135'),
    axis = way('w1133013136'),
    terrace = way('w1133013137')
  assert.ok(Math.abs(court.toe - 9.8) < 0.1 && Math.abs(court.end - 18.9) < 0.1)
  // The mapped pedestrian axis is eccentric by 1.20–1.22 m, not
  // an outline. It must remain on the full flight, even off centre.
  assert.ok(stairs.every(([u]) => u - mid > 1.18 && u - mid < 1.24 && u > court.left && u < court.right))
  assert.ok(axis.some(([u, d]) => Math.abs(d - court.toe) < 0.05))
  assert.ok(terrace.some(([u, d]) => d > 4.5 && d < 6.57))
  assert.ok(trees.length === 4 && trees.every(([x, y, z]) => stones.blocked(x, z, 0.24)))
  assert.equal(group.children.length, 3)
})
test('Ленина, 22: passable surface agrees with the rendered central flight and both lateral returns', (t) => {
  const down = new Vector3(0, -1, 0),
    ray = new Raycaster(new Vector3(), down)
  let count = 0,
    max = 0
  function check(u, d) {
    const [x, z] = court.at(u, d),
      y = court.height(x, z)
    assert.ok(Number.isFinite(y))
    ray.ray.origin.set(x, 30, z)
    const hit = ray.intersectObject(group)[0]
    assert.ok(hit, 'uncovered walk at ' + [u, d])
    const loss = Math.abs(hit.point.y - y)
    assert.ok(loss < 0.032, 'gap: ' + [u, d, hit.point.y, y, loss])
    max = Math.max(max, loss)
    count++
  }
  for (const u of [9.47, mid, 22.764]) {
    for (let d = 2.651; d < court.end - 0.01; d += 0.0571) {
      const edge = (d - court.toe) / 0.334
      if (edge >= 0 && edge <= 7.04 && Math.abs(edge - Math.round(edge)) < 0.035) continue
      check(u, d)
    }
  }
  for (const d of [3.06, 5.3, 6.12]) {
    for (let i = 0; i < 8; i++) for (const u of [-1, 1]) check(mid + u * (mid + ((i + 0.5) * 2.22) / 8), d)
  }
  t.diagnostic(count + ' downward rays; max gap ' + max.toFixed(3) + ' m')
  assert.ok(count > 800)
})
test('Ленина, 22: all four walls of both beds, all risers and platforms are finite and nondegenerate', (t) => {
  const p = new Vector3(),
    q = new Vector3(),
    r = new Vector3()
  let total = 0
  for (const { geometry } of group.children) {
    const xyz = geometry.getAttribute('position'),
      index = geometry.index.array
    for (let i = 0; i < index.length; i += 3) {
      p.fromBufferAttribute(xyz, index[i])
      q.fromBufferAttribute(xyz, index[i + 1]).sub(p)
      r.fromBufferAttribute(xyz, index[i + 2]).sub(p)
      const area = q.cross(r).length()
      assert.ok(Number.isFinite(area) && area > 1e-8)
      total++
    }
  }
  t.diagnostic('forecourt triangles ' + total)
  assert.ok(total < 25000)
})

test('Ленина, 22: both stair toes meet the terrain; the side threshold leaves the path clear', () => {
  for (const sign of [-1, 1]) {
    const d = 4.125,
      y = court.height(...court.at(mid + sign * (mid + 2.21), d))
    const [x, z] = court.at(mid + sign * (mid + 2.8), d),
      [u, v] = court.at(mid + sign * (mid + 2), d)
    const ray = new Raycaster(new Vector3(x, y - 0.07, z), new Vector3(u - x, 0, v - z).normalize(), 0, 0.72)
    const first = ray.intersectObject(group)[0]
    assert.ok(first && Math.abs(first.distance - 0.58) < 0.002)
  }
  assert.ok(stones.blocked(...court.at(2 * mid + 0.6, -4.04), 0.24))
  assert.ok(!stones.blocked(...court.at(2 * mid + 2.1, -4.04), 0.24))
})
