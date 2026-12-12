import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { readFileSync } from 'node:fs'
import { porticoFrame,portico,atlantes } from '../src/atlantesPlan.js'
import { addAtlantes } from '../src/atlantes.js'
import { makeVisibility } from '../src/performance.js'

const data=JSON.parse(readFileSync(new URL('../data/buildings.json',import.meta.url)))
const frame=porticoFrame(data.find(b=>b.id==='r1202918').rings[0])

test('The portico uses ten solid figures in one draw with facing pairs and a separate distant mesh',()=>{
  const scene=new T.Scene(),m=addAtlantes(scene,frame),mat=new T.Matrix4()
  const full=m.geometry,far=m.userData.lod.far
  assert.equal(m.count,10)
  assert.equal(m.material.map,null)
  assert.ok(full.index.count/3>=13000&&full.index.count/3<17000)
  assert.ok(far.index.count/3<1250)
  for(const g of [full,far]){
    const p=g.attributes.position
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),edges=new Map()
    let volume=0
    for(let i=0;i<g.index.count;i+=3){
      const ids=g.index.array.subarray(i,i+3)
      a.fromBufferAttribute(p,ids[0]);b.fromBufferAttribute(p,ids[1]);c.fromBufferAttribute(p,ids[2])
      volume+=a.dot(b.cross(c))/6
      for(let j=0;j<3;j++){
        const s=ids[j],t=ids[(j+1)%3]
        const key=Math.min(s,t)*65536+Math.max(s,t)
        edges.set(key,(edges.get(key)??0)+(s<t?1:-1))
      }
    }
    assert.ok(volume>1.8&&volume<2.35)
    assert.ok([...edges.values()].every(v=>v===0),'all oriented edges close')
    g.computeBoundingBox()
    assert.equal(g.boundingBox.min.y,0)
    assert.ok(g.boundingBox.max.y>4.99&&g.boundingBox.max.y<5.21)
  }
  for(const [i,[s,d,u,v]] of atlantes.entries()){
    m.getMatrixAt(i,mat)
    const [x,z]=frame.world(s+u,d+v)
    const at=new T.Vector3(0,0,1).applyMatrix4(mat)
    assert.ok(at.distanceTo(new T.Vector3(x,portico.rise+portico.pedestal,z))<.001)
  }
  const update=makeVisibility(scene),[x,z]=frame.world(0,7)
  update(new T.Vector3(x,2,z),'balanced')
  assert.equal(m.geometry,full)
  update(new T.Vector3(x,2,z+73),'balanced')
  assert.equal(m.geometry,far)
  update(new T.Vector3(x,2,z+300),'balanced')
  assert.equal(m.visible,false)
})
