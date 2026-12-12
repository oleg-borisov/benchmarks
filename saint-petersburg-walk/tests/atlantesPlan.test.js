import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Walkable } from '../src/geography.js'
import { porticoFrame,portico,atlantes } from '../src/atlantesPlan.js'

const data=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const building=data('buildings').find(b=>b.id==='r1202918')
const roads=data('roads'),frame=porticoFrame(building.rings[0])
const {world,height}=frame
const collider=new Walkable()
collider.obstacle(building.rings)
for(const wall of frame.walls)collider.obstacle([wall])

test('The portico covers the mapped crossing and leads from both lateral stairways to the entrance',()=>{
  const way=id=>roads.find(r=>r.id==='w'+id).path
  const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<tol,[a,b])
  for(const [side,id] of [[-1,579071835],[1,579071829]]){
    const [foot,top]=way(id)
    close(height(...foot),0,.018)
    close(height(...top),portico.rise-portico.street,.035)
    assert.ok(collider.clear(...foot)&&collider.clear(...top))
    for(let i=0;i<80;i++){
      const s=side*(7-i*.08),point=world(s,7.06)
      assert.ok(collider.clear(...point))
      assert.ok(Math.abs(height(...point)-height(...world(s+.08,7.06)))<.04)
    }
  }
  for(const id of [579071817,579071826,579071836,579071837])
    for(const point of way(id)){
      assert.ok(collider.clear(...point),id+' crosses a pedestal')
      close(height(...point),portico.rise-portico.street,.04)
    }
  assert.equal(height(0,0),0)
})
test('Approach by both ramps is continuous; pedestrian cannot clip through the ten pedestals or front parapet',()=>{
  for(const sign of [-1,1]){
    let previous=0
    for(let i=0;i<=300;i++){
      const point=world(sign*(30-i*.1),2.6),level=height(...point)
      assert.ok(collider.clear(...point))
      assert.ok(level>=previous&&level-previous<.06)
      previous=level
    }
    assert.equal(previous,portico.rise-portico.street)
  }
  for(const [s,d] of atlantes)assert.equal(collider.clear(...world(s,d)),false)
  for(const d of [5.24,8.84])assert.equal(collider.clear(...world(4,d)),false)
  for(let i=0;i<=70;i++)assert.ok(collider.clear(...world(0,.5+i*.1)))
})
