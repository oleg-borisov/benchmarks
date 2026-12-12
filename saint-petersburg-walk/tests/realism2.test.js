import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { addPalaceSquare } from '../src/landmarks.js'
import { project, Walkable } from '../src/geography.js'
import { entrancePlates } from '../src/realism2.js'

const text = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('Winter Palace photo relief keeps geometry, UV and approach budgets', () => {
  const scene = new T.Scene()
  const three = { ...T, TextureLoader: class { load() { return new T.Texture() } } }
  const { obstacles } = addPalaceSquare(three, scene, project, JSON.parse(text('data/buildings.json')))
  const pending = new Set(Object.keys(entrancePlates))
  let tris = 0, batches = 0
  scene.traverse(m => {
    if (!m.isMesh || !m.name.startsWith('Зимний дворец / ')) return
    const { attributes, index } = m.geometry
    tris += index.count / 3; batches++
    for (const attr of Object.values(attributes)) {
      assert.equal(attr.count, attributes.position.count)
      assert.ok(attr.array.every(Number.isFinite))
    }
    const plate = m.name.split(' / ')[1]
    if (pending.delete(plate)) {
      assert.ok(attributes.uv.array.every(v => v >= 0 && v <= 1))
      assert.ok(index.count > 0)
    }
  })
  assert.equal(pending.size, 0)
  // Previous simplified gates and flat windows: 135,313 triangles, four
  // batches. New relief must fit below this triangle count and two more draws.
  assert.ok(tris > 0 && tris <= 135313, String(tris))
  assert.ok(batches <= 6, String(batches))
  const collider = new Walkable()
  for (const ring of obstacles) collider.obstacle([ring])
  for (const [x, z] of [[-55.90, -74.96], [-62.38, -73.33], [-57.80, -77.91]]) {
    assert.ok(collider.clear(x, z))
  }
})

test('Gate textures have visible credits and a sub-500 kB payload', () => {
  const manifest = JSON.parse(text('materials-manifest.json'))
  const credits = text('public/credits.html')
  let bytes = 0
  for (const [key, name] of [['winter-gate', 'Richard Mortel'], ['winter-iron', 'Sylvain Kalache']]) {
    const file = key + '.webp', info = manifest[file]
    assert.equal(info.license, 'CC-BY-2.0')
    assert.match(info.sourceSha256, /^[0-9a-f]{64}$/)
    assert.ok(credits.includes(file) && credits.includes(name))
    bytes += info.bytes
  }
  assert.ok(bytes < 500000)
})
