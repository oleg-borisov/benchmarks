import test from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { addSquareOutlets, pairedOutlet } from '../src/squareDrainage.js'
import { contains } from '../src/geography.js'

test('all observed twin inserts stay wholly within the outer diabase strip',()=>{
  const sq=JSON.parse(gunzipSync(readFileSync(new URL('../public/data/square-paving.bin',import.meta.url))))
  const group=new T.Group(),cut=addSquareOutlets(group,sq.azimuth)
  let count=0
  for(const rings of sq.diabase){
    const clipped=cut(rings)
    for(const mask of clipped.slice(rings.length)){
      count++
      assert.ok(mask.every(([x,z])=>contains(x,z,rings)))
      assert.equal(rings.length,2)
      assert.ok(rings[0].length>40,'do not put grilles around the column')
    }
  }
  assert.equal(count,11)
  assert.ok(group.children.every(m=>m.isInstancedMesh&&m.count===11&&!m.material.map))
})

test('plate apertures remain actual holes without a color map',()=>{
  const plate=new T.Mesh(pairedOutlet(),new T.MeshBasicMaterial({side:T.DoubleSide}))
  const ray=new T.Raycaster()
  function top(x,z){
    ray.set(new T.Vector3(x,1,z),new T.Vector3(0,-1,0))
    return ray.intersectObject(plate)[0]?.point.y
  }
  for(const s of [-1,1]){
    assert.equal(top(.13*s,0),undefined)
    assert.equal(top(.13*s,.17),undefined)
    assert.ok(top(.13*s,.25)>.011)
    assert.ok(top(.22*s,.1)>.011)
  }
  assert.ok(top(0,0)>.011)
})
