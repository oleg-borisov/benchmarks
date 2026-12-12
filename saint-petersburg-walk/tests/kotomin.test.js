import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { Walkable } from '../src/geography.js'
import { addFrontages } from '../src/frontages.js'
import { addBlocks } from '../src/facades.js'
import { kotominId, kotominPlan, mainAxes, porticoes } from '../src/kotomin-plan.js'

const data=JSON.parse(readFileSync(new URL('../data/buildings.json',import.meta.url)))
const building=data.find(b=>b.id===kotominId)
const {west,east,westYard,eastYard,nevsky}=kotominPlan(building)
const scene=new T.Scene(),collider=new Walkable()
addFrontages(T,scene,null,[building])
addBlocks(scene,[building],new Set(),collider)
const point=([x,z],h)=>new T.Vector3(x,h,z)
function cast(frame,s,h) {
  const pos=point(frame.p(s,4),h),dir=point(frame.p(s),h).sub(pos).normalize()
  const hit=new T.Raycaster(pos,dir,0,9).intersectObjects(scene.children)[0]
  assert.ok(hit)
  return [hit.object.name,4-hit.distance]
}
function glass(frame,s,h,depth) {
  const [name,d]=cast(frame,s,h)
  assert.ok(name.endsWith('стекло'),name)
  assert.ok(Math.abs(d-depth)<.002,String(d))
}

test('Kotomin: glazing recessed behind both colonnades, solid shafts and permeable gaps',()=>{
  const {elevations,columns,arches}=scene.userData.frontageStats
  assert.deepEqual([elevations,columns,arches],[6,8,2])
  assert.equal(scene.userData.cityStats.specialEdges,23)
  for(const m of scene.children)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
  for(const {a,b,centres} of porticoes(nevsky.L)){
    const gap=(a+b)/2
    glass(nevsky,gap+.18,5.1,-2.693)
    assert.equal(collider.clear(...nevsky.p(gap,-.45)),true)
    assert.equal(collider.clear(...nevsky.p(gap,-1.45)),false)
    for(const s of centres){
      assert.ok(cast(nevsky,s,2.14)[1]>.19)
      assert.equal(collider.clear(...nevsky.p(s,-.233)),false)
    }
  }
  for(const s of mainAxes(nevsky.L))glass(nevsky,s+.19,10.12,-.304)
})

test('Kotomin: two straight drives are open at eye height up to the court; arches are glazed above',()=>{
  for(const [street,yard] of [[west,westYard],[east,eastYard]]){
    const from=point(street.p(street.s,1),1.6),to=point(yard.p(yard.s,1),1.6)
    const dir=to.clone().sub(from)
    const ray=new T.Raycaster(from,dir.clone().normalize(),0,dir.length())
    assert.equal(ray.intersectObjects(scene.children).length,0)
    const player={x:from.x,z:from.z}
    collider.move(player,dir.x,dir.z)
    assert.ok(Math.hypot(player.x-to.x,player.z-to.z)<.001)
    glass(street,street.s+.28,5.537,-.48)
  }
})
