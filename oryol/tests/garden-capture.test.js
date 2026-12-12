import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { Vector3, Raycaster } from 'three'
import { createLand } from '../src/land.js'
import { build } from '../src/capture/garden.js'
const json = (file) => JSON.parse(readFileSync(new URL('../data/' + file + '.json', import.meta.url)))
const map = json('map')
const land = createLand(map, json('dem'), true)
const ids = ['w1133013132', 'w1133013133', 'w115951053']

test('Городской парк и Тургенева: только два проверенных локальных фотоматериала, без вымышленного автодрома', async () => {
  const files = [
    ['rotunda-2016.jpg', 'a3a0f38ed0727e2e8f090f60789746ecd01f5f1e1ebeff1ca9e12a0bc5252aab'],
    ['turgeneva-2023.jpg', 'd76760f3d9de5f59da3d7a6880df1db5ddf5125b22c0375f09ecf3f3f7ea12b4'],
  ]
  for (const [name, sha] of files) {
    const b = readFileSync(new URL('../public/garden-capture/' + name, import.meta.url))
    assert.equal(createHash('sha256').update(b).digest('hex'), sha)
  }
  const { group, replaces, coverage } = await build({ map, land })
  assert.deepEqual(
    group.children.map((m) => m.name),
    ids,
  )
  assert.deepEqual(replaces, ids)
  assert.deepEqual(
    coverage.map((r) => r.id),
    ids,
  )
  for (const [i, r] of coverage.entries()) {
    assert.ok(r.observed.length && r.inferred.length && r.missing.length)
    const photo = r.sources.find((s) => s.role === 'texture')
    assert.equal(photo.author, i < 2 ? 'NatalieLezhe' : 'Sviraman')
    assert.equal(photo.license, 'CC BY-SA 4.0')
    assert.ok(r.sources.some((s) => s.url.endsWith('/way/' + r.id.slice(1))))
  }
})

test('У каждой ротонды шесть материальных колонн в координатах коллизий и свободный центральный просвет', async () => {
  const { group } = await build({ map, land })
  group.updateMatrixWorld(true)
  assert.equal(group.userData.circles.length, 12)
  for (let i = 0; i < 2; i++) {
    const shell = group.children[i],
      origin = shell.position.clone()
    origin.y += 1.67
    assert.equal(map.buildings.find((b) => b.id === shell.name).t.building, 'roof')
    for (const [x, z, r] of group.userData.circles.slice(6 * i, 6 * i + 6)) {
      const ray = new Vector3(x - origin.x, 0, z - origin.z)
      const d = ray.length()
      assert.ok(d > 2.8 && d < 2.9)
      const hits = new Raycaster(origin, ray.normalize(), 0, d + 0.1).intersectObject(shell)
      assert.ok(hits.length)
      assert.ok(Math.abs(d - hits[0].distance - r) < 0.1)
    }
    const exit = new Vector3(0, 0, 1).applyQuaternion(shell.quaternion)
    assert.equal(new Raycaster(origin, exit, 0, 4).intersectObject(shell).length, 0)
  }
})

test('Тургенева: координаты края OSM, точка уличного проёма и глубина откоса', async () => {
  const { group } = await build({ map, land })
  group.updateMatrixWorld(true)
  const home = group.children[2],
    p = map.buildings.find((b) => b.id === home.name).p
  const e = home.localToWorld(new Vector3(43.469, 0, 0))
  assert.ok(Math.hypot(e.x - p[2][0], e.z - p[2][1]) < 0.001)
  const dir = new Vector3(0, 0, -1).applyQuaternion(home.quaternion)
  function hit(x) {
    const from = home.localToWorld(new Vector3(x, 5.01, 2))
    const row = new Raycaster(from, dir).intersectObject(home)[0]
    assert.ok(row)
    return row
  }
  const window = hit(4.76),
    wall = hit(5.8)
  assert.ok(Math.abs(window.distance - wall.distance - 0.125) < 0.001)
  assert.ok(Math.abs(window.uv.x * 960 - 344) < 3)
  assert.ok(Math.abs((1 - window.uv.y) * 504 - 230) < 5)
})

test('Профили в двух уровнях детализации: корректные треугольники и UV, максимум три вызова отрисовки', async () => {
  for (const quality of ['low', 'high']) {
    const { group } = await build({ map, land, quality })
    assert.equal(group.children.length, 3)
    let n = 0
    for (const { geometry: g } of group.children) {
      const { position, uv } = g.attributes
      assert.ok(uv.array.every((v) => Number.isFinite(v) && v >= 0 && v <= 1))
      const point = (i) => new Vector3().fromBufferAttribute(position, g.index.getX(i))
      n += g.index.count / 3
      for (let i = 0; i < g.index.count; i += 3) {
        const a = point(i),
          b = point(i + 1),
          c = point(i + 2)
        assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-14)
      }
    }
    assert.ok(n < 11000)
  }
})
