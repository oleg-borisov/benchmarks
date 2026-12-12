import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import * as T from 'three'
import { places } from '../src/places.js'
import { places as archivalPlaces } from '../tools/inventory_stops.mjs'
import { project, Walkable, extent } from '../src/geography.js'
import { addPalaceSquare } from '../src/landmarks.js'
import { addAdmiralty } from '../src/admiralty.js'

const url = name => new URL('../' + name, import.meta.url)
const read = name => readFileSync(url(name))
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const buildings = JSON.parse(read('data/buildings.json'))

test('Every local material has a matching source, license and SHA-256', () => {
  const sources = {
    ...JSON.parse(read('materials-manifest.json')),
    ...JSON.parse(read('frontages-manifest.json')),
  }
  const path = 'public/assets/materials/'
  assert.deepEqual(readdirSync(url(path)).sort(), Object.keys(sources).sort())
  for (const [file, info] of Object.entries(sources)) {
    const bytes = read(path + file)
    assert.equal(bytes.length, info.bytes, file)
    assert.equal(sha(bytes), info.sha256, file)
    assert.match(info.source, /^https:\/\//)
    assert.ok(info.license, file)
  }
  const credits = read('public/credits.html').toString()
  assert.match(credits, /opendatacommons.org/)
  assert.match(credits, /commons.wikimedia.org/)
  assert.match(credits, /polyhaven.com/)
  assert.match(credits, /\.\/kazan\/credits.html/)
})

test('All published starts are distinct, inside the city, and have a unique WebP still', () => {
  assert.equal(readdirSync(url('public/gallery/')).filter(name => /^\d+\.webp$/.test(name)).length, places.length)
  assert.equal(new Set(places.map(p => p.name)).size, places.length)
  const hashes = new Set()
  const [x0, z0, x1, z1] = extent
  for (const [i, { x, z, yaw, pitch }] of places.entries()) {
    assert.ok(x > x0 && x < x1 && z > z0 && z < z1)
    assert.ok(Number.isFinite(yaw) && Number.isFinite(pitch))
    const bytes = read('public/gallery/' + i + '.webp')
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
    assert.equal(bytes.readUInt32LE(4) + 8, bytes.length)
    hashes.add(sha(bytes))
  }
  assert.equal(hashes.size, places.length)
})

test('The General Staff arch admits a continuous walk but the column is solid', () => {
  // Avoid a DOM dependency for CPU geometry. Supply inert textures only;
  // the real image bytes are checked separately, above.
  const scene = new T.Scene()
  const three = { ...T, TextureLoader: class { load() { return new T.Texture() } } }
  const { obstacles } = addPalaceSquare(three, scene, project, buildings)
  const collision = new Walkable()
  for (const ring of obstacles) collision.obstacle([ring])
  assert.equal(collision.clear(0, 0), false)
  const p = { x: 78.43, z: 104.06 }
  for (const [x, z] of [[84.52,112.1],[90.85,120.55],[97.3,129.16],
    [102.77,137.33],[104.63,141.59],[105.1,146.74]]) {
    collision.move(p, x-p.x, z-p.z)
    assert.ok(Math.hypot(p.x-x, p.z-z) < .001, 'Unexpected collision near ' + [x,z])
  }
})

test('Admiralty and St Isaac have finite geometry and leave their viewpoints open', () => {
  const scene = new T.Scene()
  const collision = new Walkable()
  const { obstacles } = addAdmiralty(T, scene, project, buildings)
  for (const ring of obstacles) collision.obstacle([ring])
  for (const i of [4,5]) assert.ok(collision.clear(places[i].x, places[i].z))
  assert.ok(Math.abs(new T.Box3().setFromObject(scene).max.y-101.5) < .05)
  scene.traverse(m => {
    if (!m.isMesh) return
    for (const attr of Object.values(m.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite))
  })
})

test('Walking substeps cannot skip walls or water; bridges allow a crossing', () => {
  const rectangle = (x0, z0, x1, z1) => [[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]]
  const collision = new Walkable()
  collision.river(rectangle(-20,0,20,10))
  collision.bridge(rectangle(-2,-1,2,11))
  collision.obstacle(rectangle(-20,12,20,12.1))
  const onBridge = { x: 0, z: -5 }, inRiver = { x: 5, z: -5 }
  for (const p of [onBridge, inRiver]) collision.move(p, 0, 25)
  assert.ok(onBridge.z > 11 && onBridge.z < 12)
  assert.ok(inRiver.z < 0 && inRiver.z > -1)
})
