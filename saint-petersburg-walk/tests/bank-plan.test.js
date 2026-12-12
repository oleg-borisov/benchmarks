import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bankId, bankPlan, bankHeights, centre, length } from '../src/bank-plan.js'
import { elevation } from '../src/cityMasonry.js'
import { contains } from '../src/geography.js'

const b=JSON.parse(readFileSync(new URL('../data/buildings.json',import.meta.url))).find(b=>b.id===bankId)
const close=(a,v,eps=.001)=>assert.ok(Math.abs(a-v)<eps,a+' vs '+v)

test('Nevsky 1: the fitted gradual turn closes both party walls without shortening the station chain',()=>{
  const raw=structuredClone(b.rings[0]),{plan,ring,theta}=bankPlan(raw)
  assert.deepEqual(raw,b.rings[0])
  assert.deepEqual(plan(0),raw[1]);assert.deepEqual(plan(length),raw[11])
  close(length,65.02)
  assert.ok(theta>.80&&theta<.86)
  let d=0
  for(let i=1;i<=2000;i++){
    const [x,z]=plan(length*(i-1)/2000),[u,v]=plan(length*i/2000)
    d+=Math.hypot(x-u,z-v)
    const [a,c]=plan(length*i/2000,.63)
    close(Math.hypot(a-u,c-v),.63)
  }
  close(d,length)
  assert.ok(contains(...plan(centre,-.31),[ring]))
  assert.ok(!contains(...plan(centre,.31),[ring]))
  assert.ok(contains(...plan(centre,.31),b.rings),'the original polygon blocked the new corner approach')
  assert.throws(()=>bankPlan([[0,0],[0,0],...raw.slice(2)]),/party-wall/)
})

test('Station profiles must be set before batch construction; obstacles follow the same frame',()=>{
  const source={...b,cityFacadeEdges:new Set(),cityFacadeObstacles:[],height:bankHeights.eaves,color:'#aaa'}
  const {map,plan}=bankPlan(source.rings[0]),f=elevation(null,source,1,11)
  assert.throws(()=>f.followProfile(0,map),/Invalid/)
  f.followProfile(length,map)
  f.post(centre,.42,.16)
  assert.deepEqual(source.cityFacadeObstacles,[[...plan(centre,.42),.16]])
  f.panel(f.body,centre,centre+1,1,2,.42,f.wall)
  const [x,z]=plan(centre,.42)
  close(f.body.xyz[0],x);close(f.body.xyz[2],z)
  assert.throws(()=>f.followProfile(length,map),/before drawing/)
  assert.deepEqual([...source.cityFacadeEdges],[11,0])
})
