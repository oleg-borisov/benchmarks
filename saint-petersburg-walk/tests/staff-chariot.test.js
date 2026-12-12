import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { addPalaceSquare } from '../src/landmarks.js'
import { project } from '../src/geography.js'
import { makeVisibility } from '../src/performance.js'
import { skyVisibility } from '../src/staff-skylight.js'

const data=readFileSync(new URL('../data/buildings.json',import.meta.url))
const buildings=JSON.parse(data).filter(b=>['r1453436','r1453435','w309796655'].includes(b.id))
const scene=new T.Scene()
const three={...T,TextureLoader:class {load(){return new T.Texture()}}}
addPalaceSquare(three,scene,project,buildings)
const chariot=scene.getObjectByName('Главный штаб / Колесница Славы')
const depth=(mesh,x,y)=>{
  const ray=new T.Raycaster(new T.Vector3(x,y,2),new T.Vector3(0,0,-1))
  return ray.intersectObject(mesh,false)[0]?.point.z
}

// Sweeps are closed indexed solids. Even a one-vertex offset on the first
// ring would leave a hole (for instance, counting a cap centre as a rim).
function solid(g){
  assert.equal(g.attributes.uv,undefined)
  const n=g.attributes.position.count
  assert.ok(g.attributes.position.array.every(Number.isFinite))
  assert.ok(g.attributes.normal.array.every(Number.isFinite))
  const edges=new Map()
  const idx=g.index.array
  for(let i=0;i<idx.length;i+=3)for(let j=0;j<3;j++){
    const a=idx[i+j], b=idx[i+(j+1)%3]
    assert.ok(a<n&&a!==b)
    const key=Math.min(a,b)*n+Math.max(a,b)
    edges.set(key,(edges.get(key)??0)+(a>b?1:-1))
  }
  for(const net of edges.values())assert.equal(net,0)
}

test('Palace side: six distinct horses in front of an independent chariot, open ring above Victory',()=>{
  assert.equal(chariot.material.map,null)
  for(const g of [chariot.geometry,chariot.userData.lod.far]){
    solid(g)
    g.computeBoundingBox()
    const size=g.boundingBox.getSize(new T.Vector3())
    assert.ok(size.x>15.5&&size.x<16.2&&size.y>9.2&&size.y<10.2&&size.z>7.7)
    const mesh=new T.Mesh(g,chariot.material)
    for(const x of [-5.01,-3.07,-1.46,1.65,3.09,5.05])assert.ok(depth(mesh,x,3.77)>-1.6)
    for(const x of [-4.02,-2.36,2.38,4.14])assert.equal(depth(mesh,x,3.77),undefined)
    assert.ok(depth(mesh,0,4.44)<-3.98)
    assert.ok(depth(mesh,.007,7.53)<-4.4)
    assert.equal(depth(mesh,.94,8.15),undefined)
    assert.ok(depth(mesh,.842,8.15)>-4.34)
  }
})

test('Street-level and distant views exchange one indexed draw, with no texture substitute',()=>{
  const full=chariot.geometry,far=chariot.userData.lod.far
  assert.ok(full.index.count/3<65000&&far.index.count/3<11000)
  const visibility=makeVisibility(scene)
  visibility(new T.Vector3(16.178,1.69,20.382),'balanced')
  assert.equal(chariot.geometry,full)
  visibility(new T.Vector3(-120,1.69,-160),'balanced')
  assert.equal(chariot.geometry,far)
  visibility(new T.Vector3(16.178,1.69,20.382),'balanced')
  assert.equal(chariot.geometry,full)
})

test('Attic: eleven garlands leave open reveals to the back wall between twelve bindings',()=>{
  const frieze=scene.getObjectByName('Главный штаб / Фриз аттика')
  assert.equal(frieze.material.map,null)
  assert.ok(frieze.geometry.index.count/3<24000&&frieze.userData.lod.far.index.count/3<5000)
  for(const g of [frieze.geometry,frieze.userData.lod.far]){
    solid(g)
    const mesh=new T.Mesh(g,frieze.material)
    for(let i=0;i<12;i++){
      assert.ok(depth(mesh,(i-5.5)*1.565,.548)>.068,'Missing binding')
      if(i===11)continue
      const x=(i-5)*1.565
      assert.ok(depth(mesh,x,.139)>.12,'Missing garland')
      assert.equal(depth(mesh,x,.543),undefined,'Gap between helmet and drapery is filled')
      assert.ok(depth(mesh,x,.715)>.083,'Missing helmet')
    }
    assert.equal(depth(mesh,6*1.565,.139),undefined)
  }
  scene.updateMatrixWorld(true)
  const ray=new T.Raycaster(frieze.localToWorld(new T.Vector3(0,.543,2)),
    new T.Vector3(0,0,-1).transformDirection(frieze.matrixWorld),0,3)
  const gap=ray.intersectObject(scene,true)[0]
  assert.ok(gap&&gap.distance>2.145&&gap.distance<2.17,'Wall has not been recessed')
})

test('Baked skylight matches every vertex of both LOD pairs',()=>{
  const frieze=scene.getObjectByName('Главный штаб / Фриз аттика')
  const geometry=[chariot,frieze].flatMap(mesh=>[mesh.geometry,mesh.userData.lod.far])
  assert.equal(geometry.length,skyVisibility.length)
  for(const [i,g] of geometry.entries()){
    const data=Buffer.from(skyVisibility[i],'base64')
    assert.equal(data.length,g.attributes.position.count,'Run node tools/staff_brass_ao.mjs')
    assert.ok(data.some(v=>v>242)&&data.some(v=>v<51))
    assert.ok(g.attributes.color.array.every(c=>Number.isFinite(c)&&c>=0))
  }
})
