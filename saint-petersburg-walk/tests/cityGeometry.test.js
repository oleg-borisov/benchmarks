import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { Batch } from '../src/geometry.js'
import { Walkable } from '../src/geography.js'
import { addBlocks, roofForm } from '../src/facades.js'
import { addFrontages } from '../src/frontages.js'
import { bayGeometry } from '../src/cityBays.js'

const data=JSON.parse(readFileSync(new URL('../data/buildings.json',import.meta.url)))
const {summary,contours}=JSON.parse(readFileSync(new URL('../data/building-inventory.json',import.meta.url)))
const evidenceEdges=contours.reduce((n,row)=>n+(row.outerEdges?.length||0),0)
const dry=new T.MeshBasicMaterial({side:T.DoubleSide})

test('Untextured bay: the reveal is open and glazing, sash, wall and drip edge occupy different depths',()=>{
  const {plaster,joinery}=bayGeometry(false,true)
  const stone=[plaster,joinery].map(g=>new T.Mesh(g,dry))
  const cast=(x,y)=>new T.Raycaster(new T.Vector3(x,y,-1),new T.Vector3(0,0,1))
    .intersectObjects(stone)[0]?.point.z
  assert.equal(cast(.111,.52),undefined,'no opaque wall through pane')
  assert.ok(Math.abs(cast(0,.52)+.063)<.0001)
  assert.ok(Math.abs(cast(.367,.52)+.143)<.0001)
  assert.ok(Math.abs(cast(.112,.19)+.212)<.0001)
  assert.ok(joinery.index.count>bayGeometry(false,false).joinery.index.count)
})

test('Mapped courtyards remain open through the pitched roof, including oblique corners',()=>{
  const rings=[[[0,0],[22,0],[20,19],[0,20]],[[8,7],[8,12],[13,12],[13,7]]]
  const batch=new Batch(),scene=new T.Scene()
  roofForm(batch,rings,13,new T.Color(0xffffff),2.4,'mansard')
  const roof=batch.mesh(scene,dry)
  const down=(x,z)=>new T.Raycaster(new T.Vector3(x,25,z),new T.Vector3(0,-1,0))
    .intersectObject(roof)[0]?.point.y
  assert.equal(down(10,9),undefined)
  assert.equal(down(25,4),undefined)
  assert.ok(down(4,8)>13&&down(4,8)<=15.401)
})

test('Individually sourced studies replace their mapped spans, with shop glazing in front of actual display rooms',()=>{
  const scene=new T.Scene(),buildings=structuredClone(data)
  addFrontages(T,scene,null,buildings)
  const stats=scene.userData.frontageStats
  assert.equal(stats.buildings,summary.individualFrontage)
  assert.equal(stats.elevations,summary.individualSpans)
  assert.ok(stats.columns>=60)
  assert.ok(stats.arches>=193)
  assert.ok(stats.triangles>200000)
  const total=buildings.reduce((n,b)=>n+(b.cityFacadeEdges?.size||0),0)
  assert.equal(total,evidenceEdges)
  for(const m of scene.children){
    assert.equal(m.material.map,null)
    for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
  }
  const b=buildings.find(b=>b.id==='r1268114')
  assert.deepEqual([...b.cityFacadeEdges],[1,2,3])
  const [x,z]=b.rings[0][4],[u,v]=b.rings[0][1]
  const len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len
  const p=new T.Vector3((x+u)/2+.36*dx-2*dz,2,(z+v)/2+.36*dz+2*dx)
  const hits=new T.Raycaster(p,new T.Vector3(dz,0,-dx)).intersectObjects(scene.children)
  assert.ok(hits[0].object.name.startsWith('Витрины'))
  assert.ok(hits[0].object.material.transparent)
  assert.ok(hits.some(hit=>hit.distance>hits[0].distance+2))
  const collision=new Walkable()
  addBlocks(scene,[b],new Set(),collision)
  assert.equal(b.cityFacadeObstacles.length,4)
  const [px,pz]=b.cityFacadeObstacles[0]
  assert.equal(collision.clear(px,pz),false)
})

test('Every eligible block is indexed; a crossing, a reserved volume and a distant teleport stay independent',()=>{
  const scene=new T.Scene(),collision=new Walkable(),buildings=structuredClone(data)
  addFrontages(T,scene,null,buildings)
  const excluded=new Set([buildings.find(b=>!b.cityFacadeEdges).id])
  const stats=addBlocks(scene,buildings,excluded,collision)
  assert.equal(stats.blocks,data.length-1)
  assert.equal(stats.pitched+stats.flat,stats.blocks)
  assert.equal(stats.specialEdges,evidenceEdges)
  assert.ok(stats.windows>220000&&stats.doors>7000)
  const update=scene.userData.cityDetail
  update({x:304,z:321},'balanced')
  const count=()=>scene.children.filter(m=>m.visible&&m.name==='Кварталы / простенки')
    .reduce((n,m)=>n+m.count,0)
  assert.ok(stats.near>0&&stats.mid>0)
  assert.equal(count(),stats.near+stats.mid)
  const balanced=count()
  update({x:304,z:321},'ultra')
  assert.ok(count()>balanced)
  update({x:3800,z:3800},'balanced')
  assert.equal(count(),0)
  update({x:304,z:321},'balanced')
  assert.equal(count(),balanced)
  const active=scene.children.filter(m=>m.visible&&m.name==='Кварталы / наличники')
  assert.ok(active.length<=6)
  assert.ok(active.every(m=>m.count<=m.instanceMatrix.count&&m.instanceMatrix.array.every(Number.isFinite)))
})


test('The Dutch church keeps the Nevsky starting point open and models a dome above the portico',()=>{
  const scene=new T.Scene(),collision=new Walkable()
  const b=structuredClone(data.find(b=>b.id==='w73269646'))
  addFrontages(T,scene,null,[b])
  addBlocks(scene,[b],new Set(),collision)
  assert.ok(collision.clear(304,321))
  assert.equal(b.cityFacadeObstacles.length,4)
  for(const [x,z] of b.cityFacadeObstacles)assert.equal(collision.clear(x,z),false)
  const roof=new T.Raycaster(new T.Vector3(296.14,40,299.85),new T.Vector3(0,-1,0))
    .intersectObjects(scene.children)[0]
  assert.ok(roof.point.y>b.height+5)
})
