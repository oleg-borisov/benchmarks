import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { addFrontages } from '../src/frontages.js'
import { addBlocks } from '../src/facades.js'
import { Walkable } from '../src/geography.js'
import { elevation } from '../src/cityMasonry.js'
import { chicherinLevels } from '../src/chicherin.js'

const data=JSON.parse(readFileSync(new URL('../data/buildings.json',import.meta.url)))
const source=data.find(b=>b.id==='r7087428')
const approx=(val,want,eps=.001)=>assert.ok(Math.abs(val-want)<eps,val+' vs '+want)

test('Curved corner is opt-in. The default transform stays on its chord and a section cannot bend after drawing',()=>{
  const shell=()=>({rings:[[[4,0],[2,1],[0,0]]],cityFacadeEdges:new Set(),
    cityFacadeObstacles:[],height:7,color:'#fff'})
  const a=shell(),b=shell()
  const flat=elevation(null,a,2,0),round=elevation(null,b,2,0)
  flat.post(flat.L/2,.7,.21)
  assert.deepEqual(a.cityFacadeObstacles,[[2,.7,.21]])
  round.followContour()
  assert.ok(round.L>flat.L+.46)
  round.post(round.L/2,.7,.21)
  approx(b.cityFacadeObstacles[0][0],2,.01)
  approx(b.cityFacadeObstacles[0][1],1.7,.01)
  round.panel(round.body,0,round.L,0,1,0,round.wall)
  approx(round.body.xyz[0],0);approx(round.body.xyz[3],4)
  flat.band(1,.2,.3)
  assert.throws(()=>flat.followContour(),/before drawing/)
})

test('Chicherin block takes three frontages, retaining the party wall, courtyard and ordered supports',()=>{
  const b=structuredClone(source),scene=new T.Scene(),collider=new Walkable()
  addFrontages(T,scene,null,[b])
  const s=scene.userData.frontageStats
  assert.deepEqual([s.buildings,s.elevations,s.columns,s.arches],[1,6,42,27])
  assert.deepEqual([s.windows,s.doors],[254,24])
  assert.ok(s.triangles<120000)
  approx(b.height,18.25)
  approx(chicherinLevels.balcony,7.51)
  approx(chicherinLevels.attic,20.09)
  assert.equal(b.cityFacadeEdges.size,30)
  assert.equal(b.cityFacadeEdges.has(0),false)
  assert.equal(b.cityFacadeObstacles.length,22)
  for(const mesh of scene.children){
    assert.equal(mesh.material.map,null)
    for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
  }
  assert.equal(addBlocks(scene,[b],new Set(),collider).specialEdges,30)
  for(const [x,z] of b.cityFacadeObstacles)assert.equal(collider.clear(x,z),false)
  for(const [x,z] of [[99,291],[190,302],[152,291],[69,334],[198,355],[115,303]])
    assert.ok(collider.clear(x,z))
})

test('Untextured Bolshaya Morskaya: deep glazing behind the plaster, Ionic shaft in front',()=>{
  const b=structuredClone(source),scene=new T.Scene()
  addFrontages(T,scene,null,[b])
  const [x,z]=b.rings[0][4],[u,v]=b.rings[0][1]
  const len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len
  const depth=(s,y)=>{
    const origin=new T.Vector3(x+dx*s-dz*5,y,z+dz*s+dx*5)
    const hit=new T.Raycaster(origin,new T.Vector3(dz,0,-dx)).intersectObjects(scene.children)[0]
    return 5-hit.distance
  }
  approx(depth(2.34,10.96),-.32)
  approx(depth(.89,10.91),0)
  approx(depth(30.85,10),.79,.02)
})
