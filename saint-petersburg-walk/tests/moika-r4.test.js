import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { Walkable } from '../src/geography.js'
import { addFrontages } from '../src/frontages.js'
import { addBlocks } from '../src/facades.js'

const ids=['w100550185','w100613291','w100613660','w100616697']
const data=JSON.parse(readFileSync(new URL('../data/buildings.json',import.meta.url)))
const buildings=ids.map(id=>data.find(b=>b.id===id))
const scene=new T.Scene(),collider=new Walkable()
addFrontages(T,scene,null,buildings)
addBlocks(scene,buildings,new Set(),collider)

function ray(id,left,right,t,y){
  const ring=buildings[id].rings[0]
  const [x,z]=ring[left],[u,v]=ring[right]
  const L=Math.hypot(u-x,v-z),dx=(u-x)/L,dz=(v-z)/L
  // Miss the sash by 19 cm. A texture on an opaque wall cannot pass this.
  const p=new T.Vector3(x+(u-x)*t+.19*dx-4*dz,y,z+(v-z)*t+.19*dz+4*dx)
  const hit=new T.Raycaster(p,new T.Vector3(dz,0,-dx),0,8).intersectObjects(scene.children)[0]
  assert.ok(hit)
  return [hit.object.name,4-hit.distance]
}

test('Moika: street chain uses the same endpoints as the adjoining buildings',()=>{
  const ends=[[2,0],[4,0],[3,0],[49,48]]
  for(let i=1;i<buildings.length;i++)
    assert.deepEqual(buildings[i-1].rings[0][ends[i-1][1]],buildings[i].rings[0][ends[i][0]])
  assert.equal(scene.userData.frontageStats.buildings,4)
  assert.equal(scene.userData.frontageStats.elevations,12)
  assert.equal(scene.userData.cityStats.specialEdges,30)
  assert.equal(buildings[3].cityRoofColor,'#934438')
  for(const m of scene.children)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
})

test('Moika: recessed glazing, projecting centre, three-sided oriel, and high attic have physical depth',()=>{
  for(const [id,left,right,t,y,depth] of [[0,2,0,.063,5.86,-.32],[1,4,0,.552,13.3,.004],
    [2,3,0,.151,8.4,1.079],[3,49,48,.459,7.28,-.414]]){
    const [label,d]=ray(id,left,right,t,y)
    assert.ok(label.endsWith('стекло'))
    assert.ok(Math.abs(d-depth)<.002)
  }
  assert.ok(ray(0,2,0,.547,14.4)[0].endsWith('профиль'))
})

test('Capella: side screens and gate piers stop the player; the middle leads to the concert hall',()=>{
  for(const z of [-111,-107,-101,-97])assert.equal(collider.clear(227.6,z),false)
  const p={x:222,z:-104}
  collider.move(p,52,0)
  assert.ok(Math.abs(p.x-274)<.01)
  collider.move(p,10,0)
  assert.ok(p.x>276&&p.x<277)
  const [name,depth]=ray(3,30,28,.5,7.52)
  assert.ok(name.endsWith('стекло'))
  assert.ok(Math.abs(depth+.457)<.002)
  // The actual hall rises behind its entrance, above the wings.
  const [upper,recess]=ray(3,35,23,3.75/7,18.47)
  assert.ok(upper.endsWith('стекло'))
  assert.ok(recess<-.3)
})
