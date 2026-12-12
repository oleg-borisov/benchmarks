import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { bankId, bankPlan, bankHeights, centre, length } from '../src/bank-plan.js'
import { addFrontages } from '../src/frontages.js'
import { addBlocks } from '../src/facades.js'
import { Walkable } from '../src/geography.js'

const data=JSON.parse(readFileSync(new URL('../data/buildings.json',import.meta.url)))
const source=data.find(b=>b.id===bankId)
const {map,plan}=bankPlan(source.rings[0])
const b=structuredClone(source),scene=new T.Scene()
addFrontages(T,scene,null,[b])
const rays=(s,y)=>{
  const a=new T.Vector3(...map([s,y,4])),b=new T.Vector3(...map([s,y,0]))
  return new T.Raycaster(a,b.sub(a).normalize()).intersectObjects(scene.children)
}
const depth=(s,y)=>4-rays(s,y)[0].distance
const close=(a,v,eps=.003)=>assert.ok(Math.abs(a-v)<eps,a+' vs '+v)

test('The bank replaces only two street edges and leaves the original land parcel unchanged',()=>{
  const stats=scene.userData.frontageStats
  assert.deepEqual([stats.buildings,stats.elevations,stats.arches,stats.columns],[1,1,9,8])
  assert.deepEqual([stats.windows,stats.doors],[76,2])
  assert.ok(stats.triangles<50000)
  assert.deepEqual([...b.cityFacadeEdges],[11,0])
  assert.deepEqual(source.rings,b.rings)
  assert.equal(scene.children.length,6)
  for(const mesh of scene.children){
    assert.equal(mesh.material.map,null)
    for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
  }
})

test('Bare 3D surfaces: recessed transparent storefront, shade, rear wall, vaults, shafts, curved slab and attic',()=>{
  const layers=rays(20.56,2.38)
  assert.equal(layers[0].object.material.transparent,true)
  close(4-layers[0].distance,-.421)
  assert.ok(layers.some(hit=>hit.distance>5.26&&hit.distance<5.5))
  assert.ok(layers.some(hit=>hit.distance>6.70))
  close(depth(centre+.19,15.284),-.33,.02)
  close(depth(centre+1.43,18.837),.56,.02)
  close(depth(centre,13.8),1.537,.02)
  close(depth(centre,23.294),.183,.02)
  assert.ok(depth(63.2,1.61)<-1)
})

test('Roof and pedestrian boundary use the same bend: the old sharp corner is walkable',()=>{
  const copy=structuredClone(b),city=new T.Scene(),collider=new Walkable()
  assert.equal(addBlocks(city,[copy],new Set(),collider).specialEdges,2)
  for(let i=1;i<200;i++){
    const s=i*length/200
    assert.ok(!collider.clear(...plan(s,-.25)))
    assert.ok(collider.clear(...plan(s,.65)))
  }
  assert.ok(collider.clear(-226.53,199.07))
  assert.ok(collider.clear(...source.rings[0][0]))
  for(const d of [-.54,.54]){
    const [x,z]=plan(centre,d)
    const hits=new T.Raycaster(new T.Vector3(x,42,z),new T.Vector3(0,-1,0)).intersectObjects(city.children)
    if(d>0)assert.equal(hits.length,0)
    else assert.ok(hits[0].point.y>=bankHeights.eaves-.001)
  }
})
