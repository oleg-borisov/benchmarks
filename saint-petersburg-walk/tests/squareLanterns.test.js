import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { makeVisibility } from '../src/performance.js'
import { monumentLighting } from '../src/illumination.js'
import { addSquareLanterns, plazaPosts, squareLamp } from '../src/squareLanterns.js'

test('three rows of surveyed plaza lanterns keep their map positions and colliders',()=>{
  const props=new Map(JSON.parse(readFileSync(new URL('../data/props.json',import.meta.url))).map(p=>[p.id,p]))
  assert.equal(new Set(plazaPosts.map(p=>p.id)).size,21)
  const scene=new T.Scene(),obstacles=[]
  addSquareLanterns(scene,obstacles)
  assert.equal(obstacles.length,21)
  for(const [i,{x,z,id}] of plazaPosts.entries()){
    const source=props.get(id)
    assert.equal(source.type,'street_lamp')
    assert.deepEqual([x,z],[source.x,source.z])
    assert.ok(obstacles[i].every(([a,b])=>Math.abs(Math.hypot(a-x,b-z)-.38)<.001))
  }
  assert.equal(scene.children.length,10)
  assert.ok(scene.children.every(m=>m.isInstancedMesh&&!m.material.map))
  const mesh=scene.children[0],near=mesh.geometry,update=makeVisibility(scene)
  update(new T.Vector3(0,1.69,0),'balanced')
  assert.equal(mesh.geometry,mesh.userData.lod.far)
  update(new T.Vector3(plazaPosts[0].x,1.69,plazaPosts[0].z),'balanced')
  assert.equal(mesh.geometry,near)
  const light=monumentLighting(scene)
  light(0)
  assert.equal(scene.children[1].material.emissiveIntensity,7.7)
  light(1)
  assert.equal(scene.children[1].material.emissiveIntensity,.2)
})

test('both levels have one high central globe, two hanging bowls, and a flared base',()=>{
  for(const detailed of [true,false]){
    const {metal,glass}=squareLamp(detailed)
    const ray=new T.Raycaster(),material=new T.MeshBasicMaterial({side:T.DoubleSide})
    function hit(geo,x,y){
      ray.set(new T.Vector3(x,y,1),new T.Vector3(0,0,-1))
      return ray.intersectObject(new T.Mesh(geo,material))[0]?.point.z
    }
    assert.ok(hit(metal,0,.06)>.33)
    assert.ok(hit(metal,0,6)<.08)
    assert.ok(hit(glass,0,9.98)>.19)
    for(const s of [-1,1]){
      assert.ok(hit(glass,s*.92,8.82)>.18)
      assert.equal(hit(glass,s*.92,9.98),undefined)
      assert.equal(hit(glass,0,8.82),undefined)
    }
    assert.ok((glass.index.count+metal.index.count)/3<(detailed?7500:700))
  }
})
