import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { addFrontages } from '../src/frontages.js'
import { addBlocks } from '../src/facades.js'
import { Walkable } from '../src/geography.js'

const data=JSON.parse(readFileSync(new URL('../data/buildings.json',import.meta.url)))
const palace=id=>structuredClone(data.find(b=>b.id===id))

// Shoot along the local inward normal. A texture projected onto an unbroken
// outer wall would yield zero relief everywhere, and cannot pass this test.
function section(scene,b,l,r) {
  const [x,z]=b.rings[0][l],[a,c]=b.rings[0][r]
  const L=Math.hypot(a-x,c-z),dx=(a-x)/L,dz=(c-z)/L
  const point=(s,y,d)=>new T.Vector3(x+dx*s-dz*d,y,z+dz*s+dx*d)
  const ray=(s,y)=>{
    const hit=new T.Raycaster(point(s,y,5),new T.Vector3(dz,0,-dx),0,8)
      .intersectObjects(scene.children)[0]
    assert.ok(hit,'Missing surface at '+[l,r,s,y])
    return {depth:5-hit.distance,object:hit.object}
  }
  return {ray,point,L}
}

test('Marble Palace: the eight elevations meet on all 12 perimeter edges; recesses and clock have physical depth',()=>{
  const b=palace('r969622'),scene=new T.Scene()
  addFrontages(T,scene,null,[b])
  const stats=scene.userData.frontageStats
  assert.equal(stats.elevations,8)
  assert.equal(stats.windows,259)
  assert.equal(stats.doors,2)
  assert.deepEqual([...b.cityFacadeEdges].sort((a,b)=>a-b),b.rings[0].map((_,i)=>i))
  assert.equal(b.rings.length,4,'the three interior courts were not filled')
  const {L,ray}=section(scene,b,9,7)
  const door=ray(L*.5+.29,2.025),glass=ray(L*.183+.25,2.21)
  assert.ok(door.depth<-.54)
  assert.match(glass.object.name,/стекло/)
  assert.ok(glass.depth<-.34)
  assert.ok(ray(L*(.327+.5)*.5,10.48).depth>.6,'projecting column')
  assert.ok(ray(L*.5+.568,25.104).depth>.31,'dial')
  assert.ok(new T.Box3().setFromObject(scene).max.y>28)
  const south=section(scene,b,1,0)
  assert.ok(south.ray(south.L*(608-20)/1192,6.608).depth>1.17,'overhanging balcony slab')
  for(const geometry of scene.children.map(m=>m.geometry))
    for(const a of Object.values(geometry.attributes))assert.ok(a.array.every(Number.isFinite))
})

test('Novo-Mikhailovsky: 23 straight-on axes with a crest replacing one light; the porch admits a pedestrian between its four supports',()=>{
  const b=palace('r17343294'),scene=new T.Scene(),collider=new Walkable()
  addFrontages(T,scene,null,[b])
  assert.deepEqual([...b.cityFacadeEdges],[15,16])
  assert.equal(scene.userData.frontageStats.windows,67)
  assert.equal(scene.userData.frontageStats.doors,1)
  const {L,ray,point}=section(scene,b,17,15)
  const x=L*(407-35)/724
  assert.ok(ray(x+.314,1.496).depth<-.46,'recessed door')
  assert.ok(ray(x,17.177).depth>.21,'carved shield')
  assert.match(ray(L*(478-35)/724+.281,16.338).object.name,/стекло/)
  const up=new T.Raycaster(point(x+.24,1.63,2.69),new T.Vector3(0,1,0),0,6)
    .intersectObjects(scene.children)[0]
  assert.ok(up&&up.point.y>5.43&&up.point.y<6.56,'folded metal porch roof')
  addBlocks(scene,[b],new Set(),collider)
  assert.equal(b.cityFacadeObstacles.length,4)
  for(const [a,c] of b.cityFacadeObstacles)assert.equal(collider.clear(a,c),false)
  for(let i=1;i<=16;i++){
    const p=point(x,0,i*.3+.28)
    assert.equal(collider.clear(p.x,p.z),true)
  }
})
