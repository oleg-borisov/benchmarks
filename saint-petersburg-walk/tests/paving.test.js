import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { Batch } from '../src/geometry.js'
import { contains } from '../src/geography.js'

const read = file => readFileSync(new URL('../public/'+file, import.meta.url))
const layer = name => JSON.parse(gunzipSync(read('data/'+name+'.bin')))
const paving = layer('square-paving')
const keys = ['asphalt', 'gray', 'rose', 'diabase', 'base']

test('Stone and asphalt meet at shared edges and cover the original square once', () => {
  const edges = new Map()
  // Reverse each edge of the original footprint. All interior seams and
  // the complete exterior must cancel, including the old OSM tile cuts.
  function edge(a, b) {
    const forward = a+'→'+b, reverse = b+'→'+a
    if (!edges.delete(reverse)) {
      assert(!edges.has(forward), 'Overlapping boundary: '+forward)
      edges.set(forward, true)
    }
  }
  for (const poly of layer('square')) {
    for (const ring of poly) ring.forEach((p,i) => edge(ring[(i+1)%ring.length], p))
  }
  const mesh = new Batch()
  for (const key of keys) {
    for (const poly of paving[key]) {
      for (const ring of poly) ring.forEach((p,i) => edge(p, ring[(i+1)%ring.length]))
      mesh.floor(poly, 0, { r:1, g:1, b:1 }, paving.metres)
    }
  }
  assert.equal(edges.size, 0)
  assert(mesh.indices.length/3 < 5000, 'Avoid meshing individual setts')
  assert(mesh.uv.every(Number.isFinite))
  const { indices, xyz } = mesh
  let area = 0
  for (let i=0; i<indices.length; i+=3) {
    const a=indices[i]*3, b=indices[i+1]*3, c=indices[i+2]*3
    area += Math.abs((xyz[b]-xyz[a])*(xyz[c+2]-xyz[a+2])-(xyz[b+2]-xyz[a+2])*(xyz[c]-xyz[a]))/2
  }
  const original = layer('square').flat().reduce((sum,ring) =>
    sum + ring.reduce((a,[x,z],i) => {
      const [u,v] = ring[(i+1)%ring.length]
      return a + (x*v-z*u)/2
    },0),0)
  assert(Math.abs(original-area)<.001, 'Triangulation must preserve coverage')
})

test('The column base, alternating inlays, dark bays and asphalt are individually located', () => {
  const a = paving.azimuth*Math.PI/180
  function at(u,v) {
    const x = u*Math.cos(a)+v*Math.sin(a), z = v*Math.cos(a)-u*Math.sin(a)
    return keys.filter(key => paving[key].some(rings => contains(x,z,rings)))
  }
  const s = paving.metres
  assert.deepEqual(at(0,0), ['base'])
  assert.deepEqual(at(4*s,0), ['gray'])
  assert.deepEqual(at(5*s,.5*s), ['rose'])
  assert.deepEqual(at(5.5*s,.5*s), ['diabase'])
  assert.deepEqual(at(6*s,.5*s), ['gray'])
  assert.deepEqual(at(0,-70), ['asphalt'])
  assert.deepEqual(at(0,105), ['asphalt'])
})

test('Baked albedo and tangent-space normals match the reviewed local pair', () => {
  for (const [file, hash] of [
    ['diabase.webp','807bb91a12083db638a653fab203ffaee767e96d26af71b67ef831318bfab609'],
    ['diabase-normal.webp','33caa008c9a491b2d329a571b7bf98f9b276129b60b0365b775a458cbf08c8f1'],
  ]) {
    const bytes=read('assets/paving/'+file)
    assert.equal(createHash('sha256').update(bytes).digest('hex'),hash)
    assert.equal(bytes.toString('ascii',8,12),'WEBP')
  }
})
