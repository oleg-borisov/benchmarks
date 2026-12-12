import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import * as T from 'three'
import { buildInventory, serialize } from '../tools/building_inventory.mjs'
import { addPalaceSquare } from '../src/landmarks.js'
import { addAdmiralty } from '../src/admiralty.js'
import { addKazan } from '../src/kazan.js'
import { project, inside } from '../src/geography.js'

const url = path => new URL('../' + path, import.meta.url)
const read = path => readFileSync(url(path), 'utf8')
const buildings = JSON.parse(read('data/buildings.json'))
const saved = read('data/building-inventory.json')
const { contours, summary, components } = JSON.parse(saved)
const { objects } = JSON.parse(read('data/building-sources.json'))

test('Inventory: deterministic snapshot of real frontage registrations and each polygon, including multipart OSM IDs', () => {
  assert.ok(serialize(buildInventory()) === saved, 'Review coverage and run node tools/building_inventory.mjs')
  assert.equal(contours.length, buildings.length)
  assert.equal(new Set(contours.map(c => c.id + ':' + c.part)).size, buildings.length)
  assert.equal(new Set(buildings.map(b => b.id)).size, summary.distinctOsmIds)
  const ranks = []
  for (const [i, row] of contours.entries()) {
    const b = buildings[i]
    assert.equal(b.id, row.id)
    assert.equal(row.fileCandidates, objects[b.id]?.files?.length || 0)
    assert.ok(Number.isInteger(row.distanceM) && row.distanceM >= 0)
    if (row.model === 'footprint') {
      ranks.push(row.researchRank)
      assert.equal(row.outerEdges, undefined)
    } else {
      assert.equal(row.researchRank, undefined)
      assert.ok(existsSync(url(row.study)), row.study)
      if (row.model === 'individual-frontage') {
        assert.ok(row.outerEdges.length > 0)
        assert.ok(row.outerEdges.every(e => Number.isInteger(e) && e >= 0 && e < b.rings[0].length))
      }
    }
  }
  assert.deepEqual(ranks.sort((a, b) => a - b), Array.from({ length: summary.footprint }, (_, i) => i + 1))
})

test('Inventory: dedicated footprint set matches the renderer; partial meshes never imply a complete scan', () => {
  const three = { ...T, TextureLoader: class { load() { return new T.Texture() } } }
  const ids = new Set([addPalaceSquare, addAdmiralty, addKazan]
    .flatMap(create => create(three, new T.Scene(), project, buildings).exclude))
  assert.deepEqual(contours.filter(c => c.model === 'landmark').map(c => c.id),
    buildings.filter(b => ids.has(b.id)).map(b => b.id))
  for (const part of components) {
    assert.ok(ids.has(part.host))
    assert.ok(existsSync(url(part.study)), part.study)
    assert.match(part.sha256, /^[a-f0-9]{64}$/)
  }
  assert.deepEqual(components.find(c => c.host === 'r2000648').scope.toSorted(),
    ['east', 'north', 'south', 'west'])
  assert.equal(objects.w100016301.files.filter(f => f.scope === 'relief').length, 3)
})

test('Inventory: checked Commons file metadata is distinct from geographic matches and model status', () => {
  const seen = new Set()
  for (const [id, record] of Object.entries(objects)) {
    const b = buildings.find(b => b.id === id)
    assert.ok(b, id)
    if (record.osmQid) assert.match(record.osmQid, /^Q\d+$/)
    if (record.candidateQid) {
      assert.match(record.candidateQid, /^Q\d+$/)
      assert.ok(inside(...project(...record.point), b.rings[0]), id)
    }
    const files = record.files || []
    assert.equal(new Set(files.map(f => f.sha1)).size, files.length)
    for (const f of files) {
      assert.match(f.page, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
      assert.match(f.sha1, /^[a-f0-9]{40}$/)
      assert.ok(f.pixels.length === 2 && f.pixels.every(x => Number.isInteger(x) && x > 0))
      assert.match(f.license, /^(CC BY(-SA)? [1-4]\.0|Public domain|FAL|CC0)$/)
      if (f.license !== 'Public domain') {
        assert.match(f.terms, /^https:\/\/(creativecommons\.org|artlibre\.org)\//)
      }
      if (f.via.startsWith('osm:P')) assert.ok(record.osmQid && !record.withheld)
      if (f.via === 'candidate:P18') assert.ok(record.candidateQid)
      seen.add(f.sha1)
    }
  }
  assert.equal(seen.size, summary.uniqueFiles)
  assert.equal(objects.w497324213.withheld, 'coordinate-mismatch')
  assert.equal(objects.w497324213.files, undefined)
  assert.notEqual(objects.r3084697.candidateQid, objects.r19710429.candidateQid)
})
