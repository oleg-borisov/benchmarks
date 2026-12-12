import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { addFrontages } from '../src/frontages.js'
import { addBlocks } from '../src/facades.js'
import { Walkable } from '../src/geography.js'
import { makeVisibility } from '../src/performance.js'
import { singerPlan, singerAxes, roundCorner } from '../src/singerPlan.js'

const data=JSON.parse(readFileSync(new URL('../data/buildings.json',import.meta.url)))
const b=data.find(b=>b.id==='w102305449')
const scene=new T.Scene()
addFrontages(T,scene,null,[b])
const ring=b.rings[0]
const near=(x,y,eps=.002)=>assert.ok(Math.abs(x-y)<eps,x+' vs '+y)

test('Singer: five plus eleven street axes, separate curved entrance and two distinct wings',()=>{
  const length=(a,b)=>Math.hypot(ring[a][0]-ring[b][0],ring[a][1]-ring[b][1])
  near(length(15,12),27.521);near(length(8,6),52)
  assert.equal(singerAxes('nevsky',length(15,12)).length,5)
  assert.equal(singerAxes('canal',length(8,6)).length,11)
  const chord=length(12,8),arc=roundCorner(chord)
  near(arc.bend([0,5,0])[0],0);near(arc.bend([arc.length,5,0])[0],chord)
  near(arc.bend([arc.length,5,0])[2],0)
  assert.ok(arc.bend([arc.length/2,5,0])[2]>.6)
  assert.deepEqual([...b.cityFacadeEdges].sort((a,b)=>a-b),[6,7,8,9,10,11,12,13,14])
  const s=scene.userData.frontageStats
  assert.deepEqual([s.buildings,s.elevations,s.arches,s.doors,s.windows],[1,3,30,3,87])
  const collision=new Walkable()
  assert.equal(addBlocks(new T.Scene(),[b],new Set(),collision).specialEdges,9)
  for(const [x,z] of [[594,417],[619,380],[557,421],[575,389],[555,386],[580.5,364],[591,339]])
    assert.ok(collision.clear(x,z))
  assert.equal(collision.clear(560,377),false)
})

test('Untextured Singer: a real display recess, then shelves, a risalit and a separate balcony',()=>{
  const [x,z]=ring[15],[u,v]=ring[12],L=Math.hypot(u-x,v-z),dx=(u-x)/L,dz=(v-z)/L
  const cast=(s,y)=>new T.Raycaster(
    new T.Vector3(x+s*dx-4*dz,y,z+s*dz+4*dx),new T.Vector3(dz,0,-dx)
  ).intersectObjects(scene.children)
  const depth=(s,y)=>4-cast(s,y)[0].distance
  assert.ok(cast(3,2)[0].object.material.transparent)
  near(depth(3,2),-.392)
  assert.ok(cast(3,2).some(hit=>hit.distance>5.42))
  near(depth(5.3,1.835),.041)
  near(depth(3,10),-.384)
  near(depth(13.74,10),.005)
  near(depth(13.74,16.3),1.246)
  const lamp=cast(11.343,4.102)
  assert.ok(lamp[0].object.name.endsWith('бра'))
  assert.ok(lamp[1].distance-lamp[0].distance>.31)
})

test('No architectural photographs: sphere dimensions survive culling while ornament is near-only',()=>{
  const surfaces=scene.children
  assert.ok(surfaces.length<=13)
  assert.ok(scene.userData.frontageStats.triangles<112000)
  for(const m of surfaces){
    assert.equal(m.material.map,null)
    const g=m.geometry
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
  }
  const cover=surfaces.find(m=>m.name.endsWith('витрины и фонарь'))
  const p=cover.geometry.attributes.position, max=singerPlan.globeCentre
  let lo=Infinity,hi=-Infinity
  for(let i=0;i<p.count;i++){
    const y=p.getY(i)
    if(y<max-1.6)continue
    lo=Math.min(lo,y);hi=Math.max(hi,y)
  }
  near(hi-lo,2.8,.019);near((hi+lo)/2,max)
  const visibility=makeVisibility(scene)
  visibility(new T.Vector3(594,1.69,417),'balanced')
  assert.ok(surfaces.every(m=>m.visible))
  visibility(new T.Vector3(56,1.69,1),'balanced')
  assert.ok(cover.visible)
  const far=surfaces.filter(m=>m.visible).reduce((n,m)=>n+m.geometry.index.count/3,0)
  assert.ok(far<38000)
})
