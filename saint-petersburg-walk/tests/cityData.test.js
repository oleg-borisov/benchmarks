import test from 'node:test'
import assert from 'node:assert/strict'
import { cityDataLoader } from '../src/cityData.js'

test('Geodata loads on demand, in parallel, and subsequent requests share it', async () => {
  const started = [], release = []
  const load = cityDataLoader(url => {
    started.push(url)
    return new Promise(resolve => release.push(() => resolve({
      ok: true, json: async () => [url],
    })))
  })
  assert.equal(started.length, 0)
  const pending = load()
  assert.equal(pending, load())
  assert.deepEqual(started, ['buildings', 'areas', 'props', 'roads'].map(key => './data/' + key + '.json'))
  for (const resolve of release) resolve()
  assert.deepEqual((await pending).roads, ['./data/roads.json'])
  assert.equal(pending, load())
})

test('Geodata has an actionable failure and can retry instead of caching an error', async () => {
  let fail = true
  const load = cityDataLoader(async url => ({
    ok: !fail || !url.endsWith('props.json'), json: async () => [],
  }))
  await assert.rejects(load(), /Missing map layer: props/)
  fail = false
  assert.deepEqual(await load(), { buildings: [], areas: [], props: [], roads: [] })
})
