import test from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { contains } from '../src/geography.js'
import { addPlazaApron, paradeLines, apronRuns } from '../src/plazaApron.js'
import { plazaPosts } from '../src/squareLanterns.js'
import { Batch } from '../src/geometry.js'

const square=JSON.parse(gunzipSync(readFileSync(new URL('../public/data/square-paving.bin',import.meta.url))))
const az=square.azimuth*Math.PI/180
function world(u,v){
  return [u*Math.cos(az)+v*Math.sin(az),v*Math.cos(az)-u*Math.sin(az)]
}

test('photographed ten rows of paint, of which four broken, stay on the apron asphalt',()=>{
  const strips=new Batch(),lines=new Map()
  paradeLines(strips)
  for(let i=0;i<strips.xyz.length;i+=12){
    const row=(strips.xyz[i+2]+strips.xyz[i+8])/2
    lines.set(row,strips.xyz[i+3]-strips.xyz[i])
    for(let j=i;j<i+12;j+=3){
      const [x,z]=world(strips.xyz[j],strips.xyz[j+2])
      assert.ok(square.asphalt.some(r=>contains(x,z,r)))
    }
  }
  assert.equal(lines.size,10)
  assert.equal([...lines.values()].filter(len=>len<2.8).length,4)
})

test('cross-pattern pavement meets all 21 post bases and leaves the arch flush',()=>{
  const group=new T.Group(),material=new T.MeshStandardMaterial()
  addPlazaApron(group,square,material,material)
  group.updateMatrixWorld(true)
  assert.equal(group.children.length,2)
  const [stone,paint]=group.children
  assert.ok(stone.geometry.index.count/3<12000)
  assert.ok(paint.geometry.index.count/3<2300)
  assert.equal(apronRuns.reduce((sum,[a,b,n])=>sum+n,0),26)
  const ray=new T.Raycaster()
  function top(x,z){
    ray.set(new T.Vector3(x,1,z),new T.Vector3(0,-1,0))
    return ray.intersectObject(stone)[0]?.point.y
  }
  for(const {id,x,z} of plazaPosts){
    const h=top(x,z)
    assert.ok(h>.035&&h<.085,id+' at '+h)
  }
  for(let u=-8;u<8;u+=2)for(let v=117;v<132;v+=1.5)assert.equal(top(...world(u,v)),undefined)
  for(const g of group.children)for(const attr of Object.values(g.geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
})
