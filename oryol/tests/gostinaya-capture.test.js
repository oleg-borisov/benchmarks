import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Raycaster, Vector3, SRGBColorSpace } from 'three'
import { createLand, frame } from '../src/land.js'
import { build, ids } from '../src/capture/gostinaya.js'
import map from '../data/map.json' with { type: 'json' }
import dem from '../data/dem.json' with { type: 'json' }

const land = createLand(map, dem, true)
const { group, coverage, replaces } = await build({ map, land })
const read = (file) => readFileSync(new URL('../public/gostinaya-capture/' + file, import.meta.url))
const atlas = JSON.parse(read('sources.json'))
const axes = frame(-185.14, 195.51, Math.atan2(195.51 - 92.33, 185.14 - 79.1))
group.updateMatrixWorld(true)
test('Гостиная: четыре контура, один только по плану, адресные источники и не пересекающиеся UV', () => {
  assert.deepEqual(replaces, ids)
  assert.equal(coverage.length, 4)
  assert.deepEqual(
    coverage.filter((o) => o.status === 'footprint').map((o) => o.id),
    ['w181023084'],
  )
  for (const obj of coverage) {
    assert.ok(obj.observed.length && obj.missing.length && obj.inferred.length)
    assert.ok(obj.sources.some((s) => s.url.endsWith('/' + obj.id.slice(1))))
  }
  const tiles = Object.values(atlas.crops)
  const used = new Set()
  const raw = read('atlas.webp')
  assert.equal(raw.toString('ascii', 8, 12), 'WEBP')
  assert.equal(raw.readUInt16LE(26) & 16383, 1024)
  assert.equal(raw.readUInt16LE(28) & 16383, 1024)
  for (const [
    idx,
    {
      source,
      rect: [x, y, w, h],
      pixels,
    },
  ] of tiles.entries()) {
    const src = atlas.sources[source]
    used.add(source)
    assert.equal(src.role, 'texture')
    assert.match(src.url, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
    assert.match(src.license, /^CC BY(-SA)? [34]\.0$/)
    assert.match(src.sha256, /^[a-f0-9]{64}$/)
    assert.equal(pixels.length, 8)
    assert.ok(x >= 8 && y >= 8 && x + w <= 1016 && y + h <= 1016)
    for (const {
      rect: [a, b, c, d],
    } of tiles.slice(idx + 1))
      assert.ok(x + w + 16 <= a || a + c + 16 <= x || y + h + 16 <= b || b + d + 16 <= y)
  }
  assert.equal(used.size, 7)
  assert.ok(Object.values(atlas.sources).some((s) => s.role === 'validation' && !used.has(s)))
})
test('Гостиная: детальная обратная сторона и объём при обходе, три пакета геометрии', () => {
  assert.equal(group.children.length, 3)
  let tris = 0
  for (const mesh of group.children) {
    const g = mesh.geometry
    tris += g.index.count / 3
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
    if (mesh.material.isMeshBasicMaterial) {
      assert.equal(mesh.material.map.colorSpace, SRGBColorSpace)
      assert.equal(mesh.material.toneMapped, false)
      assert.ok(g.attributes.uv.array.every((v) => v > 0 && v < 1))
    }
  }
  assert.ok(tris > 20000 && tris < 120000)
  for (const [u, v, du, dv] of [
    [22, 30, 0, -1],
    [94, -10, 0, 1],
    [-12, 8, 1, 0],
    [180, 26, 0, -1],
    [170, -15, 0, 1],
    [212, 10, -1, 0],
  ]) {
    const [x, z] = axes.from(u, v),
      [x1, z1] = axes.from(u + du, v + dv)
    const height = u > 200 ? 2 : 7
    const hit = new Raycaster(
      new Vector3(x, height, z),
      new Vector3(x1 - x, 0, z1 - z).normalize(),
      0,
      25,
    ).intersectObject(group)
    assert.ok(hit.length > 0, 'Missing wall at ' + [u, v])
  }
})
test('Почтовый переулок: непрерывный проход с обеих сторон в реальном land, с физическим сводом сверху и простенками сбоку', () => {
  const path = map.buildings.find((o) => o.id === 'w181023085').p
  const [x0, z0] = path[5],
    [x1, z1] = path[1]
  const axis = new Vector3(x1 - x0, 0, z1 - z0).normalize()
  for (let i = -5; i <= 45; i++) {
    const x = x0 + ((x1 - x0) * i) / 40,
      z = z0 + ((z1 - z0) * i) / 40
    for (const offset of [-1.12, 0, 1.12]) {
      const xx = x + axis.z * offset,
        zz = z - axis.x * offset
      assert.equal(land.inHouse(xx, zz, 0.29), false)
      if (i === -5 || i === 45) {
        const from = new Vector3(xx, land.ground(xx, zz) + 1.65, zz)
        const ray = new Raycaster(from, axis.clone().multiplyScalar(i < 0 ? 1 : -1), 0, 20.23)
        assert.equal(ray.intersectObject(group).length, 0)
      }
    }
    if (i > 2 && i < 38) {
      assert.equal(land.inHouse(x + axis.z * 2.7, z - axis.x * 2.7, 0.25), true)
      const overhead = new Raycaster(new Vector3(x, land.ground(x, z) + 1.65, z), new Vector3(0, 1, 0), 0, 8)
      assert.ok(overhead.intersectObject(group).length > 0)
      for (const s of [-1, 1]) {
        const side = new Raycaster(overhead.ray.origin, new Vector3(axis.z * s, 0, -axis.x * s), 0, 3.8)
        assert.ok(side.intersectObject(group).length > 0)
      }
    }
  }
})
