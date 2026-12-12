import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { Scene, Vector3, Raycaster } from 'three'
import { ALEX } from '../src/land.js'
import { addRail, ironProjection } from '../src/capture/rail.js'

const world = (u, y, v) => {
  const [x, z] = ALEX.from(u, v)
  return new Vector3(x, y, z)
}

test('Александровский: исходные фото локальны и сохранены без перепаковки', async () => {
  const files = [
    ['iron-2012.jpg', 'c26ba1289137ebb2097448c772cc6c8588e0f29a815b3897accb8b122ea70582'],
    ['lanterns-2008.jpg', '0d43acf4f7a47d5a03d5f96c972ab54ac416dcfa2e684a71217b2d0fd12e88d2'],
    ['deck-2008.jpg', '42ab8545b62dee7b855225866842f4e236d0bac0206c14b57499935636d275b1'],
    ['deck-2012-wide.jpg', '28dc41ceaec02e4d922d79afa0eb26b5b754390b1dec67c646752439224c9539'],
    ['deck-2012-tele.jpg', '701bab0dd96c2b8b76538c0ea0462c6374a51c3cea178f9b6647e691239b9fa4'],
    ['approach-2011.jpg', 'ff73a2d7ebdd1f39ea9f7da24339db00f8bfdbede30bd29b5e399423ceae03d0'],
    ['casting-ortho.png', null],
  ]
  for (const [file, hash] of files) {
    const data = readFileSync(new URL('../public/rail-capture/' + file, import.meta.url))
    if (hash) assert.equal(createHash('sha256').update(data).digest('hex'), hash)
    else {
      assert.equal(data.readUInt32BE(16), 896)
      assert.equal(data.readUInt32BE(20), 448)
      assert.equal(data[25], 6, 'RGBA required to see through the ornaments')
    }
  }
  const group = await addRail()
  const coverage = group.userData.coverage[0]
  assert.equal(coverage.id, 'w33918329')
  assert.deepEqual(
    coverage.sources.filter((x) => x.role === 'texture').map((x) => [x.author, x.license]),
    [
      ['Vadim Zhivotovsky', 'CC BY 3.0'],
      ['loyna', 'CC BY-SA 3.0'],
    ],
  )
  assert.ok(coverage.observed.length && coverage.inferred.length && coverage.missing.length)
})

test('Ограда: верх и основание девяти стоек остаются на фото 960 × 640', () => {
  const lower = [
    [764, 421],
    [545, 359],
    [427, 330],
    [355, 312],
    [306, 298],
    [271, 289],
    [242, 281],
    [222, 276],
    [205, 271],
  ]
  const upper = [
    [769, 236],
    [547, 233],
    [427, 231],
    [355, 230],
    [306, 230],
    [271, 229],
    [242, 228.5],
    [222, 228],
    [205, 227.5],
  ]
  let square = 0
  for (const [h, points] of [
    [0, lower],
    [1.1, upper],
  ]) {
    points.forEach(([u, v], i) => {
      const [x, y] = ironProjection((1 - i) * 2.24025, h)
      square += (x - u) ** 2 + (y - v) ** 2
    })
  }
  assert.ok(Math.sqrt(square / 36) < 1.12)
})

test('Ограда: треугольники невырождены, UV не выходят за снимки', async () => {
  const scene = new Scene()
  const group = await addRail(scene)
  assert.equal(group.parent, scene)
  for (const obj of group.children) {
    const {
      index,
      attributes: { position, uv, color },
    } = obj.geometry
    assert.ok(position.array.every(Number.isFinite) && color.array.every(Number.isFinite), obj.name)
    assert.ok(
      uv.array.every((v) => v >= 0 && v <= 1),
      obj.name,
    )
    assert.equal(position.count, uv.count)
    assert.equal(position.count, color.count)
    if (obj.isInstancedMesh) assert.ok(obj.instanceMatrix.array.every(Number.isFinite))
    const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()]
    for (let i = 0; i < index.count; i += 3) {
      a.fromBufferAttribute(position, index.getX(i))
      b.fromBufferAttribute(position, index.getX(i + 1))
      c.fromBufferAttribute(position, index.getX(i + 2))
      assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-18, obj.name + ' / ' + i)
    }
  }
})

test('Ограда: реальные просветы, открытые лестницы и непрерывные тротуары', async () => {
  const group = await addRail()
  group.updateMatrixWorld()
  const cast = (u, y, v, dir) => {
    const start = world(u, y, v)
    const end = world(u + dir[0], y + dir[1], v)
    const ray = new Raycaster(start, end.sub(start).normalize(), 0, 3.8)
    return ray.intersectObjects(group.children, false)
  }
  for (const [side, gate] of [
    [-1, -28.5],
    [1, -21],
  ]) {
    group.userData.update(world(side * 6.8, 1.65, gate), 'high')
    for (const delta of [-0.9, 0, 0.9]) {
      assert.equal(cast(side * 6.8, 1.125, gate + delta, [side, 0]).length, 0)
    }
    for (const delta of [-3, 3]) {
      assert.ok(cast(side * 6.8, 1.125, gate + delta, [side, 0]).length > 0)
    }
    for (const v of [-82, -40, -27, 0, 45, 68, 77]) {
      const hits = cast(side * 6.8, 1.65, v, [0, -1])
      assert.ok(hits.some((hit) => Math.abs(hit.point.y - 0.129) < 1e-4))
      assert.ok(Math.abs(hits[0].point.y - 0.132) < 1e-4)
    }
  }
  group.userData.update(world(6.7, 1.65, -4), 'high')
  let openings = 0,
    metal = 0
  for (let i = 0; i < 20; i++) {
    const hits = cast(6.7, 0.7, -5 + 0.1 * i, [1, 0])
    if (hits.length) metal++
    else openings++
  }
  assert.ok(openings > 3 && metal > 2)
})

test('Детализация в пути меняет нагрузку, а не число секций, опор и колонн', async () => {
  const group = await addRail()
  const count = (label) =>
    [' relief', ' outline'].reduce((sum, kind) => sum + group.getObjectByName(label + kind).count, 0)
  const totals = []
  for (const [tier, moving] of [
    ['low', true],
    ['balanced', false],
    ['high', false],
  ]) {
    group.userData.update(world(4.23, 1.65, -4), tier, moving)
    assert.equal(count('iron'), 196)
    assert.equal(count('lamps'), 18)
    assert.equal(count('columns'), 4)
    totals.push(group.children.reduce((sum, o) => sum + (o.geometry.index.count * o.count) / 3, 0))
  }
  assert.ok(totals[0] < totals[1] && totals[1] < totals[2] && totals[1] < 85000, totals.join(', '))
})

test('Настил: проекции ограничены видимыми участками и не повторены на весь мост', async () => {
  const group = await addRail()
  const coverage = group.userData.coverage.find((x) => x.id === 'w1132715237')
  assert.equal(coverage.sources.filter((x) => x.role === 'texture').length, 6)
  const surface = group.getObjectByName('Участки покрытия · фотопроекция')
  const { color, position } = surface.geometry.attributes
  assert.ok(surface.material.transparent && !surface.material.depthWrite)
  const observed = new Set()
  for (let i = 0; i < position.count; i++) {
    const [u, v] = ALEX.to(position.getX(i), position.getZ(i))
    const y = position.getY(i)
    assert.ok(color.getW(i) >= 0 && color.getW(i) <= 1)
    if (y > 0.1) continue
    assert.ok(Math.abs(y - 0.008) < 1e-5)
    assert.ok(Math.abs(u) < 5.85)
    if (v < -20 && v > -57) observed.add('north')
    else if (v < -63 && v > -78 && u > 1.8) observed.add('drain')
    else if (v > 45 && v < 53 && u < -4) observed.add('west')
    else assert.fail('projection outside the surveyed patches: ' + [u, v])
  }
  assert.equal(observed.size, 3)
  const wire = group.getObjectByName('festoon')
  assert.equal(wire.geometry.attributes.cable.count, wire.geometry.attributes.position.count)
  assert.ok(wire.geometry.attributes.cable.array.every(Number.isFinite))
  assert.ok(!wire.material.depthWrite && wire.material.transparent)
})

test('Александровский: a separate narrow curb course on both sides, without video textures', async () => {
  const group = await addRail()
  const coverage = group.userData.coverage.find((x) => x.id === 'w1132715237')
  assert.equal(
    coverage.sources.filter((s) => s.url.includes('youtube.com') && s.role === 'validation').length,
    2,
  )
  const surface = group.getObjectByName('Участки покрытия · фотопроекция')
  const { color, position } = surface.geometry.attributes
  for (const side of [-1, 1]) {
    let min = Infinity,
      max = -Infinity
    for (let i = 0; i < position.count; i++) {
      const [u, v] = ALEX.to(position.getX(i), position.getZ(i))
      if (
        v < -70 ||
        v > 70 ||
        Math.sign(u) !== side ||
        position.getY(i) < 0.1 ||
        color.getX(i) < 3 * color.getY(i)
      )
        continue
      min = Math.min(min, Math.abs(u))
      max = Math.max(max, Math.abs(u))
    }
    assert.ok(Math.abs(min - 5.995) < 0.001 && Math.abs(max - min - 0.26) < 0.002)
  }
})
