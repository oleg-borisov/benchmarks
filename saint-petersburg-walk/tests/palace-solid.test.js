import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { addPalaceSquare } from '../src/landmarks.js'
import { project } from '../src/geography.js'
import { makeVisibility } from '../src/performance.js'

const buildings=JSON.parse(readFileSync(new URL('../data/buildings.json',import.meta.url)))
const scene=new T.Scene()
const three={...T,TextureLoader:class { load(){return new T.Texture()} }}
addPalaceSquare(three,scene,project,buildings)
const square=scene.getObjectByName('Дворцовая площадь / Palace Square')
const palace=square.children.filter(m=>m.name.startsWith('Зимний дворец'))
scene.updateMatrixWorld(true)
const toWorld=(x,y,z)=>square.localToWorld(new T.Vector3(x,y,z))

// No texture or visibility mask participates in these intersections.
function cast(x,y,z=-99,sign=-1){
  const origin=toWorld(x,y,z)
  const direction=toWorld(x,y,z+sign).sub(origin).normalize()
  return new T.Raycaster(origin,direction).intersectObjects(palace,false)[0]
}

test('All three palace leaves have actual rails, holes through to the courtyard and a reverse face',()=>{
  for(const [x,r] of [[-11.07,2.52],[-1.1,3.71],[8.88,2.52]]) {
    const rail=cast(x,1.654)
    const rear=cast(x,1.654,-104,1)
    assert.match(rail.object.name,/metal$/)
    assert.match(rear.object.name,/metal$/)
    const thickness=5-rail.distance-rear.distance
    assert.ok(thickness>.06&&thickness<.2,String(thickness))
    for(const s of [-1,1]){
      const through=cast(x+s*.28*r,1.654)
      assert.ok(through.distance>100&&through.distance<160,through.object.name)
    }
  }
  assert.match(cast(-1.1+3.71*.5,1.654).object.name,/Ковка/)
  assert.ok(cast(-1.1+3.71*.5,4.137).distance>100)
})

test('Glass is behind the façade and the muntin and projecting jamb are separate solids',()=>{
  // Right of the central entrance, 1099 px on the 1920-wide survey.
  const x=13.43+12.47*(1099/2-525)/53
  const pane=cast(x+.2,2.8), stile=cast(x,2.8), jamb=cast(x+1.07,2.8)
  const wall=cast(x+1.5,2.8)
  assert.match(pane.object.name,/glass$/)
  assert.ok(pane.distance-wall.distance>.28)
  assert.ok(pane.distance-stile.distance>.05)
  assert.ok(wall.distance-jamb.distance>.10)
})

test('Palace sectors share openings, stay within both resident and near budgets, and cull together',()=>{
  const geometry=new Set(palace.map(m=>m.geometry))
  let resident=0
  for(const g of geometry){
    resident+=g.index.count/3
    for(const attr of Object.values(g.attributes)){
      assert.equal(attr.count,g.attributes.position.count)
      assert.ok(attr.array.every(Number.isFinite))
    }
    assert.ok(g.index.array.every(v=>v<g.attributes.position.count))
  }
  assert.ok(resident<=235000, String(resident))
  const bays=palace.filter(m=>m.isInstancedMesh)
  assert.ok(bays.reduce((n,m)=>n+m.count,0)>=250)
  assert.ok(new Set(bays.map(m=>m.geometry)).size<=15)
  const update=makeVisibility(scene)
  for(const [x,z] of [[-1.1,-94.5],[17,-98],[15,-291],[0,-54],[0,290]]){
    update(toWorld(x,1.65,z),'balanced')
    const visible=palace.filter(m=>m.visible)
    const triangles=visible.reduce((n,m)=>n+m.geometry.index.count/3*(m.count??1),0)
    assert.ok(triangles<=310000,String(triangles))
    assert.ok(visible.length<=34,String(visible.length))
    if(z===290)assert.equal(visible.length,6)
    for(const bay of bays){
      const prefix=bay.name.split(' / ')[0]
      const pane=palace.find(m=>m.name===prefix+' / glass')
      assert.equal(pane.visible,bay.visible,prefix)
    }
  }
})
