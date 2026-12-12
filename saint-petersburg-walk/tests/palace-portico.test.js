import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { addPalaceSquare } from '../src/landmarks.js'
import { project,Walkable } from '../src/geography.js'

const buildings=JSON.parse(readFileSync(new URL('../data/buildings.json',import.meta.url)))
const scene=new T.Scene()
const {obstacles}=addPalaceSquare({...T,TextureLoader:class { load(){return new T.Texture()} }},scene,project,buildings)
const square=scene.getObjectByName('Дворцовая площадь / Palace Square')
const palace=square.children.filter(m=>m.name.startsWith('Зимний дворец'))
scene.updateMatrixWorld(true)
const hit=(x,y,z,dx,dy,dz)=>{
  const origin=square.localToWorld(new T.Vector3(x,y,z))
  const direction=new T.Vector3(dx,dy,dz).transformDirection(square.matrixWorld)
  return new T.Raycaster(origin,direction).intersectObjects(palace,false)[0]
}
const entries=[[-71.85,-98.1],[70.07,-99.25]]

test('At both porticoes the side arches clear the landing, a groin vault rises above it and there is no stack of rooms',()=>{
  for(const [x,z] of entries){
    const across=hit(x-4.1,2.4,z-3.1,1,0,0)
    assert.ok(!across||across.distance>8.1)
    const door=hit(x+.49,2.7,z+1,0,0,-1)
    assert.match(door.object.name,/Крыльцо/)
    assert.ok(door.distance>7&&door.distance<8)
    const upper=hit(x+.49,12,z+1,0,0,-1)
    assert.ok(upper.distance>6.8,'no false second-storey facade above the balcony')
    const centre=hit(x,2,z-3.25,0,1,0),haunch=hit(x+1.6,2,z-1.6,0,1,0)
    assert.ok(centre.distance>5.3&&centre.distance<5.55)
    assert.ok(haunch.distance<centre.distance-.29)
    assert.ok(hit(x,1.8,z-3,0,-1,0).distance<.55)
    assert.ok(hit(x,1.8,z+1,0,-1,0)===undefined)
  }
})

test('Paired access ramps descend sideways and remain physical obstacles',()=>{
  const colliders=new Walkable()
  for(const ring of obstacles)colliders.obstacle([ring])
  const clear=(x,z)=>{
    const p=square.localToWorld(new T.Vector3(x,0,z))
    return colliders.clear(p.x,p.z)
  }
  for(const [x,z] of entries)for(const s of [-1,1]){
    const height=offset=>2.4-hit(x+s*offset,2.4,z-3,0,-1,0).distance
    assert.ok(height(5)>height(10)+.6)
    assert.ok(!clear(x+s*6,z-3))
    assert.ok(clear(x+s*6,z+1))
  }
})

test('No sampled panorama or photographed ornament reaches the southern elevation, including through the distance transition',()=>{
  let found=0
  for(const m of palace){
    if(!m.name.includes(' / winter'))continue
    const {position,uv}=m.geometry.attributes
    for(let i=0;i<position.count;i++){
      if(position.getZ(i)<=-116.2)continue
      // Only a tiny patina sample on an iron stile is allowed. No wall,
      // glass, arch, capital, crest or clock geometry uses a photograph.
      assert.ok(m.name.endsWith(' / winter-iron'),m.name)
      const u=uv.getX(i)*960,v=(1-uv.getY(i))*1438
      assert.ok(u>664&&u<667&&v>1130&&v<1134)
      found++
    }
  }
  assert.equal(found,24)
})

test('At the edge of the square and on both tangents all glass stays recessed behind solid mouldings',async()=>{
  const {makeVisibility}=await import('../src/performance.js')
  const visit=makeVisibility(scene)
  const south=palace.filter(m=>m.name.includes('Площадь ')||m.name.includes('Крыльцо '))
  const panes=south.filter(m=>m.name.endsWith('/ glass'))
  assert.equal(panes.length,3)
  for(const [u,v] of [[-110,-108],[110,-108],[0,132],[132,74],[-160,60],[0,-84]]){
    visit(square.localToWorld(new T.Vector3(u,1.67,v)),'balanced')
    assert.ok(south.every(m=>m.visible),'missing mouldings at '+u+','+v)
    for(const m of south.filter(m=>m.userData.lod)){
      const g=m.geometry
      g.computeBoundingBox()
      assert.ok(g.boundingBox.min.z<-.2&&g.boundingBox.max.z>.22)
      assert.ok(g.index.count>180)
      assert.ok(g.attributes.normal.array.every(Number.isFinite))
    }
  }
  visit(square.localToWorld(new T.Vector3(0,1.67,-130)),'balanced')
  assert.ok(south.every(m=>!m.visible))
})

test('The clock carries two separate reclining silhouettes and a ribbed crown with a raised cross',()=>{
  for(const s of [-1,1]){
    const bust=hit(-1.1+s*3.93,26.42,-89,0,0,-1)
    assert.match(bust.object.name,/masonry$/)
    assert.ok(bust.distance>10&&bust.distance<12.5)
    const gap=hit(-1.1+s*2.39,26.9,-89,0,0,-1)
    assert.ok(!gap||gap.distance>14)
  }
  const crown=hit(-1.08,28.112,-89,0,0,-1)
  const cross=hit(-1.08,29.24,-89,0,0,-1)
  assert.match(crown.object.name,/metal$/)
  assert.ok(cross.distance-crown.distance>.7)
})
