import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Texture, SRGBColorSpace, Raycaster, Vector3 } from 'three'
import { build, ids } from '../src/capture/cathedral.js'
import { createLand, frame, CATHEDRAL, SKIP } from '../src/land.js'
import { nav, Solids } from '../src/walk.js'
import map from '../data/map.json' with { type: 'json' }
import dem from '../data/dem.json' with { type: 'json' }

const read = (file) => readFileSync(new URL('../public/cathedral-capture/' + file, import.meta.url))
const controls = JSON.parse(read('control.json'))
const load = async () => [
  controls,
  Uint8Array.from(read('sky.bin')).buffer,
  Uint8Array.from(read('relief.bin')).buffer,
  new Texture(),
]
const land = createLand(map, dem, true)
const { group, coverage, replaces } = await build({ map, land, load })
const route = nav(land, new Solids(), { userData: { stairs: [], footprint: [], obstacles: [] } }, group)
const altar = frame(...CATHEDRAL, 0.367877)
const gate = frame(-91.82, 48.07, Math.atan2(48.07 - 12.51, -54.8 + 91.82))
group.updateMatrixWorld(true)

test('Богоявленская площадь: согласованные координаты источников, UV и лицензии', () => {
  assert.deepEqual(replaces, [...SKIP])
  assert.deepEqual(ids, replaces)
  assert.equal(coverage.length, 5)
  assert.equal(controls.width, read('material.webp').readUInt16LE(26) & 16383)
  assert.equal(controls.height, read('material.webp').readUInt16LE(28) & 16383)
  const patches = Object.values(controls.tiles)
  const used = new Set()
  assert.ok(patches.length >= 40)
  for (const [i, tile] of patches.entries()) {
    const source = controls.sources[tile.source]
    assert.equal(source.role, 'texture')
    assert.match(source.license, /^CC BY-SA (3|4)\.0$/)
    assert.match(source.sha256, /^[a-f0-9]{64}$/)
    used.add(tile.source)
    for (const [u, v] of tile.corners) assert.ok(u >= 0 && u < source.width && v >= 0 && v < source.height)
    const [x, y] = tile.at,
      [w, h] = tile.extent
    assert.ok(x >= 12 && y >= 12 && x + w <= controls.width - 12 && y + h <= controls.height - 12)
    for (const t of patches.slice(0, i)) {
      const [a, b] = t.at,
        [c, d] = t.extent
      assert.ok(x + w + 24 <= a || y + h + 24 <= b || a + c + 24 <= x || b + d + 24 <= y)
    }
  }
  assert.equal(used.size, 9)
  for (const r of coverage) {
    assert.ok(r.observed.length && r.inferred.length && r.missing.length)
    for (const s of r.sources) assert.ok(s.url.startsWith('https://') && s.license && s.author)
  }
  const sources = coverage.flatMap((o) => o.sources)
  for (const key of used)
    assert.ok(sources.some((s) => s.url === controls.sources[key].url && s.role === 'texture'))
  const check = sources.find((s) => s.role === 'validation')
  assert.ok(check)
  assert.ok(!sources.some((s) => s.role === 'texture' && s.url === check.url))
})

test('Один корпус, дневные фотосектора на разных гранях, три неизменяемых уровня', () => {
  assert.equal(group.userData.solids.length, 462)
  assert.deepEqual(group.position.toArray(), [CATHEDRAL[0], 0.02, CATHEDRAL[1]])
  const geometry = group.children.map((m) => m.geometry)
  const visible = (d, q, moving) => {
    group.userData.update([0, d], q, moving)
    return group.children.filter((m) => m.visible)
  }
  const count = (group) => group.reduce((a, m) => a + m.geometry.index.count / 3, 0)
  const near = visible(8, 'ultra', false)
  const mid = visible(32, 'balanced', true)
  const far = visible(271, 'balanced', false)
  assert.ok(count(near) > 145000 && count(near) < 190000)
  assert.ok(count(mid) > 12000 && count(mid) < 26000)
  assert.ok(count(far) < 6000)
  assert.ok(near.length <= 33 && mid.length <= 12 && far.length <= 6)
  assert.deepEqual(visible(18, 'native', false), near)
  assert.ok(geometry.every((g, i) => group.children[i].geometry === g))
  const projected = near.filter(
    (m) => m.material.map?.colorSpace === SRGBColorSpace && m.material.isMeshBasicMaterial,
  )
  assert.equal(projected.length, 2)
  for (const m of projected) {
    const { position, uv, color } = m.geometry.attributes
    for (const a of [position, uv, color]) assert.ok(a.array.every(Number.isFinite))
    assert.ok(uv.array.every((v) => v >= 0 && v <= 1))
    assert.ok(m.geometry.index.array.every((v) => v < position.count))
    assert.equal(m.material.toneMapped, false)
  }
  const p = projected[0].geometry.attributes.position
  const patches = []
  for (let i = 0; i < p.count; i++) {
    const [u, v] = altar.to(CATHEDRAL[0] + p.getX(i), CATHEDRAL[1] + p.getZ(i))
    const y = p.getY(i)
    if (y >= 31.25 && y <= 35.55 && Math.abs(u - 8.409) < 1.5) patches.push([u - 8.409, v])
  }
  for (const x of [-1, 1]) for (const i of [0, 1]) assert.ok(patches.some((p) => x * p[i] > 1.002))
})

test('Собор: непрерывный обход четырёх фасадов, проходимые своды, физические пилоны', () => {
  function walk(pts) {
    const player = route.start({ id: 'проверка собора', at: pts[0], aim: pts[1], tilt: 0 })
    for (const [x, z] of pts.slice(1)) {
      const d = Math.hypot(x - player.x, z - player.z)
      const n = Math.ceil(d / 0.05)
      const dx = (x - player.x) / n,
        dz = (z - player.z) / n
      for (let i = 0; i < n; i++) assert.ok(route.move(player, dx, dz) > 0.01)
      assert.ok(Math.hypot(x - player.x, z - player.z) < 0.001)
    }
  }
  const loop = [
    [-28, 18],
    [-28, -18],
    [28, -18],
    [28, 18],
    [-28, 18],
  ].map((p) => altar.from(...p))
  walk(loop)
  walk(loop.reverse())
  const arch = group.children.find((m) => m.name.startsWith('Ворота · сквозные'))
  for (const offset of [-3.395, 0, 3.395]) {
    walk([gate.from(offset, 3), gate.from(offset, -3)])
    const [x, z] = gate.from(offset, 0)
    const ray = new Raycaster(new Vector3(x, 1.66, z), new Vector3(0, 1, 0))
    const hit = ray.intersectObject(arch)[0]
    assert.ok(hit)
    assert.ok(Math.abs(hit.point.y - (offset === 0 ? 4.19 : 2.767)) < 0.035)
  }
  for (const offset of [-2.367, 2.367]) assert.equal(route.locate(...gate.from(offset, 0)), null)
})

// Camera calibration uses only belfry and central drum controls (13 points).
// A different photographer and *different* eight landmarks test the result.
// These are image-space residuals. No inference of survey accuracy follows.
test('Вид Victor 2016, 960 × 640: проверочные точки вне калибровки', () => {
  const [x, z, yaw, pitch, f, roll, h] = [
    92.48042253, 76.71652514, 0.911023883, 0.108103752, 1128.667945, -0.002666575, 2.15580254,
  ]
  const { sin, cos } = Math
  function residual([u, v, y, U, V]) {
    const a = (u - x) * cos(yaw) - (v - z) * sin(yaw)
    const b = (u - x) * sin(yaw) + (v - z) * cos(yaw)
    const t = b * sin(pitch) + (y - h) * cos(pitch)
    const d = -b * cos(pitch) + (y - h) * sin(pitch)
    return Math.hypot(
      480 + ((a * cos(roll) - t * sin(roll)) * f) / d - U,
      320 - ((a * sin(roll) + t * cos(roll)) * f) / d - V,
    )
  }
  const refs = [
    [16.775, 9.1, 19.95, 558, 246],
    [16.775, 9.1, 17.51, 558, 274],
    [16.775, 9.1, 14.38, 558, 309],
    [16.775, -9.1, 19.95, 691, 264],
    [16.775, -9.1, 17.51, 691, 286],
    [16.775, -9.1, 14.38, 691, 319],
    [8.424, 14.838, 11.04, 452, 355],
    [23.8, 0, 11.04, 691, 351],
  ]
  const errors = refs.map(residual)
  assert.ok(Math.sqrt(errors.reduce((a, b) => a + b * b, 0) / errors.length) < 5.05)
  assert.ok(Math.max(...errors) < 9.2)
  // Verify corresponding *physical* features have not moved in the mesh.
  const positions = group.children.slice(0, 5).map((m) => m.geometry.attributes.position)
  for (const [i, [u, v, y]] of refs.entries()) {
    const [x, z] = altar.from(u, v)
    let nearest = Infinity
    for (const p of positions)
      for (let k = 0; k < p.count; k++) {
        const dz = p.getZ(k) + CATHEDRAL[1] - z,
          dx = p.getX(k) + CATHEDRAL[0] - x,
          dy = p.getY(k) - y
        if (Math.abs(dy) > 0.149) continue
        nearest = Math.min(nearest, Math.hypot(dx, dz))
      }
    assert.ok(nearest < (i >= 6 ? 0.55 : 0.86), 'absent landmark ' + i + ': ' + nearest)
  }
})

test('Западный вход: нижняя перекладина креста видна с обеих сторон и имеет наклон', () => {
  const arch = group.children.find((m) => m.name.startsWith('Ворота · сквозные'))
  for (const side of [-1, 1]) {
    for (const offset of [-0.07, 0.07]) {
      const [x, z] = gate.from(offset, side)
      const [a, b] = gate.from(offset, 0)
      const y = group.position.y + 5.611
      const ray = new Raycaster(new Vector3(x, y + offset * 0.5, z), new Vector3(a - x, 0, b - z).normalize())
      const hit = ray.intersectObject(arch, false)[0]
      assert.ok(hit && Math.abs(hit.distance - 0.984) < 0.003)
      ray.ray.origin.y = y - offset * 0.5
      assert.equal(ray.intersectObject(arch, false).length, 0)
    }
  }
})
