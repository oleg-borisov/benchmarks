import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { Matrix3, Vector3 } from 'three'
import { build, project, stereo } from '../src/capture/bank.js'
import rig from '../src/capture/bank-rig.json' with { type: 'json' }
import checks from '../data/bank-check.json' with { type: 'json' }
import source from '../src/capture/bank-sources.json' with { type: 'json' }
import sparse from '../public/bank-capture/sparse.json' with { type: 'json' }
import map from '../data/map.json' with { type: 'json' }
import dem from '../data/dem.json' with { type: 'json' }
import { createLand } from '../src/land.js'

const data = (name) => readFileSync(new URL('../public/bank-capture/' + name, import.meta.url))
const land = createLand(map, dem, true)
const { group, coverage, replaces } = await build({ map, land })

test('Bank: 11 registered views; sparse tracks and calibrated three-dimensional parallax', () => {
  assert.equal(Object.keys(rig.cameras).length, 11)
  for (const [key, c] of Object.entries(rig.cameras)) {
    assert.ok(Math.abs(new Matrix3().set(...c.R).determinant() - 1) < 1e-6, key)
    assert.ok(source[key].role !== 'validation')
    if (!c.crop) continue
    for (const point of [
      [23, 6, 0],
      [32, 14, 0],
      [40, 12, -33],
    ]) {
      const xy = project(key, point)
      assert.ok(xy.every(Number.isFinite))
    }
  }
  assert.equal(sparse.length, 1104)
  assert.equal(
    sparse.reduce((s, p) => s + p[6], 0),
    3017,
  )
  assert.equal(sparse.filter((p) => p[6] >= 3).length, 456)
  const { bc14: c } = rig.cameras
  const uv = project('bc14', [0, 0, 0])
  assert.ok(Math.abs(uv[0] * c.size[0] - 34) < 0.01)
  assert.ok(Math.abs((1 - uv[1]) * c.size[1] - 555) < 0.01)
  const eye = new Vector3(...c.t),
    p = new Vector3(23, 5, 0)
  const q = p.clone().sub(eye).multiplyScalar(1.34).add(eye)
  assert.ok(Math.abs(project('bc14', p.toArray())[0] - project('bc14', q.toArray())[0]) < 1e-9)
  assert.ok(Math.abs(project('bc21', p.toArray())[0] - project('bc21', q.toArray())[0]) > 0.01)
})
test('Bank: stereo inliers do not spread onto unsupported surfaces or exceed relief envelope', () => {
  for (const [id, d] of Object.entries(stereo)) {
    const vals = new Int8Array(Buffer.from(rig.depth[id].displacement, 'base64'))
    assert.equal(vals.length, d.cols * d.rows)
    assert.ok(d.valid > 0 && d.valid < d.samples && d.active < vals.length)
    assert.ok(vals.every((v) => Math.abs(v) <= 126))
    assert.ok(vals.some((v) => v > 4) && vals.some((v) => v < -4))
    for (let i = 0; i < vals.length; i++)
      if (i < d.cols || i >= vals.length - d.cols || i % d.cols === 0 || i % d.cols === d.cols - 1)
        assert.equal(vals[i], 0)
  }
  assert.deepEqual(
    Object.values(stereo).map((d) => d.valid),
    [23275, 10531, 858],
  )
})
test('Bank: four withheld images are excluded from rig and mesh materials; retain large mismatches', () => {
  assert.equal(Object.keys(checks).length, 4)
  let total = 0,
    good = 0
  for (const [id, c] of Object.entries(checks)) {
    assert.equal(source[id].role, 'validation')
    assert.equal(rig.cameras[id], undefined)
    assert.ok(!group.children.some((m) => m.userData.survey === id))
    assert.equal(c.errors.length, c.check)
    total += c.check
    good += c.errors.filter((x) => x < 6).length
  }
  assert.equal(total, 131)
  assert.equal(good, 98)
  assert.ok(checks.bc31.errors.some((x) => x > 400))
  assert.equal(createHash('sha256').update(data('check-reference.jpg')).digest('hex'), source.bc31.sha256)
})
test('Bank: index-safe relief LOD preserves the near shell, map claims and photographic provenance', () => {
  assert.ok(replaces.every((id) => map.buildings.some((o) => o.id === id)))
  for (const id of replaces) assert.ok(coverage.find((r) => r.id === id).missing.length)
  for (const m of group.children) {
    const key = m.userData.survey
    if (key === 'inferred') continue
    assert.equal(source[key].role, 'texture')
    assert.match(source[key].sha256, /^[a-f0-9]{64}$/)
    assert.ok(source[key].license && source[key].link && source[key].author)
    assert.equal(
      data(key + '.webp')
        .subarray(8, 12)
        .toString(),
      'WEBP',
    )
  }
  function inspect(moving) {
    group.userData.update({ x: -367, z: 218 }, 'low', moving, false)
    let n = 0
    for (const m of group.children) {
      const {
        index,
        attributes: { position: p, uv },
      } = m.geometry
      n += index.count / 3
      assert.ok(uv.array.every((v) => v >= 0 && v <= 1) && p.array.every(Number.isFinite))
      assert.ok(index.array.every((i) => i < p.count))
      const a = new Vector3(),
        b = new Vector3(),
        c = new Vector3()
      for (let i = 0; i < index.count; i += 3) {
        a.fromBufferAttribute(p, index.getX(i))
        b.fromBufferAttribute(p, index.getX(i + 1))
        c.fromBufferAttribute(p, index.getX(i + 2))
        assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-16, m.name + ' ' + i)
      }
    }
    return n
  }
  const full = inspect(false),
    low = inspect(true)
  assert.ok(low < full * 0.55, low + ' / ' + full)
  assert.equal(inspect(false), full)
})
