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
