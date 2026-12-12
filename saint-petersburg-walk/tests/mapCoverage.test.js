import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readCoverage } from '../src/mapCoverage.js'

const data = file => JSON.parse(readFileSync(new URL('../data/' + file + '.json', import.meta.url)))

test('The coverage map classifies the exact scene contours, not file candidates', () => {
  const inventory = data('building-inventory'), buildings = data('buildings')
  const { models, counts } = readCoverage(inventory, buildings)
  const { footprint, individualFrontage, landmark } = inventory.summary
  assert.deepEqual(counts, { footprint, 'individual-frontage': individualFrontage, landmark })
  const poly = inventory.contours.findIndex(row => row.model === 'footprint' && row.fileCandidates > 1)
  assert.ok(poly >= 0)
  assert.equal(models[poly], 'footprint')
})

test('The coverage map rejects shuffled rows and stale multipart or unknown statuses', () => {
  const inventory = data('building-inventory'), buildings = data('buildings')
  const altered = structuredClone(inventory)
  const [first, second] = altered.contours
  altered.contours[0] = second
  altered.contours[1] = first
  assert.throws(() => readCoverage(altered, buildings), /not from this map/)
  altered.contours[0] = first
  altered.contours[1] = second
  const part = altered.contours.find(row => row.part > 1)
  part.part = 1
  assert.throws(() => readCoverage(altered, buildings), /not from this map/)
  part.part = 2
  first.model = 'constructor'
  assert.throws(() => readCoverage(altered, buildings), /not from this map/)
})
