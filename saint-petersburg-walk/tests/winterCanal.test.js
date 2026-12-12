import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { Walkable } from '../src/geography.js'
import { addWinterCanal } from '../src/winterCanal.js'

const data=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const buildings=data('buildings'),areas=data('areas'),roads=data('roads')
const scene=new T.Scene()
const {exclude,obstacles}=addWinterCanal(T,scene,null,buildings)
const p=(s,d,y)=>new T.Vector3(85.32-.80086844*s-.59884032*d,y,-387.99+.59884032*s-.80086844*d)
const cast=(x,d,y,dir,far=60)=>new T.Raycaster(p(x,d,y),dir,0,far).intersectObjects(scene.children)[0]
const inwards=new T.Vector3(.59884032,0,.80086844).normalize()
const upwards=new T.Vector3(0,1,0)

test('Winter Canal: the three clear openings and the curved vault survive removing every texture',()=>{
  assert.deepEqual(exclude,[])
  assert.equal(scene.userData.winterCanal.windows,12)
  assert.ok(scene.children.length<=4)
  assert.ok(scene.userData.winterCanal.triangles<14500)
  for(const mesh of scene.children){
    assert.equal(mesh.material.map,null)
    for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
  }
  for(const x of [2.72,10.815,21.2]){
    assert.equal(cast(x,4,1.7,inwards),undefined)
    assert.equal(cast(x,-15,1.7,inwards.clone().negate()),undefined)
  }
  for(const x of [.7,4.14,18.48,24.32])assert.ok(cast(x,4,1.7,inwards))
  for(const d of [-.2,-4,-9,-11.32]){
    const crown=cast(10.815,d,0,upwards).point.y
    assert.ok(Math.abs(crown-(d===-11.32?5.794:5.87))<.01)
    assert.ok(cast(6,d,0,upwards).point.y<crown-1)
    assert.ok(Math.abs(cast(21.2,d,1,upwards).point.y-4.86)<.01)
    assert.ok(Math.abs(cast(2.72,d,1,upwards).point.y-3.48)<.01)
  }
})

test('Winter Canal: glass sits behind the wall, guard and mullion',()=>{
  const front=x=>cast(x,3,10.07,inwards)
  const pane=front(10.965),wall=front(12.74),post=front(10.815+.785/3)
  assert.ok(pane.object.name.endsWith('стекло'))
  assert.ok(Math.abs(pane.distance-wall.distance-.34)<.005)
  assert.ok(pane.distance-post.distance>.07)
  assert.ok(cast(10.925,3,9.44,inwards).distance<wall.distance-.15)
})

test('Winter Canal: do not seal either embankment, obstruct the bridge or open a walk across water',()=>{
  const collision=new Walkable()
  for(const b of buildings.filter(b=>['r1084724','r270634','r1202918'].includes(b.id)))collision.obstacle(b.rings)
  for(const id of ['r2599821','r3289867'])collision.river(areas.find(a=>a.id===id).rings)
  collision.bridge(areas.find(b=>b.id==='r3289868').rings)
  for(const obstacle of obstacles)collision.obstacle([obstacle])
  for(const id of ['w100909944','w100909942','w548349399','w237296240','w237296241']){
    const {path}=roads.find(a=>a.id===id)
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i]
      for(let k=0;k<=60;k++)assert.ok(collision.clear(x+(u-x)*k/60,z+(v-z)*k/60),id+' @ '+k)
    }
  }
  for(const x of [4.1,10.8,18.3]){
    const a=p(x,-4,0)
    assert.equal(collision.clear(a.x,a.z),false)
  }
})
