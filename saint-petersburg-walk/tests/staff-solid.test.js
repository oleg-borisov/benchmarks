import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { addPalaceSquare } from '../src/landmarks.js'
import { project, Walkable } from '../src/geography.js'
import { makeVisibility } from '../src/performance.js'

const data=name=>readFileSync(new URL('../'+name,import.meta.url))
const buildings=JSON.parse(data('data/buildings.json')).filter(b=>['r1453436','r1453435','w309796655'].includes(b.id))
const scene=new T.Scene(), requested=[]
const three={...T,TextureLoader:class {load(path){requested.push(path);return new T.Texture()}}}
const {obstacles}=addPalaceSquare(three,scene,project,buildings)
const objects=[]
scene.traverse(o=>{
  if(o.isMesh&&/штаб|Восточное крыло/.test(o.name))objects.push(o)
})
const named=part=>objects.filter(o=>o.name.includes(part))
const angle=36.04*Math.PI/180
const world=(x,z)=>[x*Math.cos(angle)+z*Math.sin(angle),z*Math.cos(angle)-x*Math.sin(angle)]

// Check first-surface intersections rather than the presence of decorative
// meshes: an intact wall under a window would still contain the right objects.
const depth=(meshes,x,y)=>{
  const ray=new T.Raycaster(new T.Vector3(x,y,2),new T.Vector3(0,0,-1))
  const hit=ray.intersectObjects(meshes,false)[0]
  assert.ok(hit,'Missing surface at '+[x,y])
  return hit.point.z
}

test('Both levels of detail leave the recess open to the glass',()=>{
  assert.equal(requested.some(s=>s.endsWith('/staff.webp')),false)
  for(const style of ['arched','passage','door','street','court']){
    const parts=named('Окна '+style+' /')
    assert.ok(parts.length>0)
    if(style==='passage'||style==='door')assert.equal(parts[0].count,style==='passage'?8:2)
    for(const far of [false,true]){
      const bay=parts.map(p=>new T.Mesh((far&&p.userData.lod?.far)||p.geometry,p.material))
      const face=depth(bay,1.54,5.63)
      assert.ok(Math.abs(face)<.04)
      for(const y of [5.63,12.85,18.16]){
        const glass=depth(bay,.32,y)
        assert.ok(face-glass>.26,style+' glass lost its reveal')
        assert.ok(depth(bay,0,y)-glass>.045,style+' missing raised mullion')
      }
      if(style==='arched')assert.ok(depth(bay,.22,15.281)<-.20,'fanlight filled over')
    }
  }
})

test('Paired castings have a side silhouette and exchange solid LODs without decals',()=>{
  const casts=named('Бронза портала'), niches=named('Бронза ниши')
  assert.equal(casts.length,2)
  assert.equal(niches.length,4)
  assert.equal(casts[0].geometry,casts[1].geometry)
  const near=casts[0].geometry
  const visibility=makeVisibility(scene)
  for(const m of [...casts,...niches]){
    assert.equal(m.material.map,null)
    for(const g of [m.geometry,m.userData.lod.far]){
      g.computeBoundingBox()
      const size=g.boundingBox.getSize(new T.Vector3()).multiply(m.scale)
      assert.ok(size.x>1.55&&size.z>.45&&size.y>3.44)
      assert.ok(!g.getAttribute('uv'))
    }
    assert.ok(m.userData.lod.far.index.count<m.geometry.index.count*.33)
  }
  visibility(new T.Vector3(0,1.69,0),'balanced')
  assert.equal(casts[0].geometry,casts[0].userData.lod.far)
  visibility(casts[0].getWorldPosition(new T.Vector3()),'balanced')
  assert.equal(casts[0].geometry,near)
})

test('Library relief contains indexed stereo geometry and colours, not a textured rectangle',async()=>{
  const bytes=data('public/assets/arch/inner-relief.glb')
  assert.ok(bytes.length<2*1024*1024)
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  const m=scene.getObjectByProperty('isMesh',true)
  const g=m.geometry
  assert.ok(g.index.count>60000&&g.index.count<=300000)
  assert.equal(m.material.map,null)
  assert.equal(g.attributes.uv,undefined)
  assert.equal(g.attributes.color.count,g.attributes.position.count)
  g.computeBoundingBox()
  const size=g.boundingBox.getSize(new T.Vector3())
  assert.ok(size.x>.55&&size.x<.66&&Math.abs(size.y-1)<.01&&size.z>.17)
  const z=[.12,.25,.43,.58,.67,.77,.89].map(y=>depth([m],.021,y))
  assert.ok(Math.max(...z)-Math.min(...z)>.035)
})

test('The occupied pedestal footprint excludes the player, not the reference viewpoints',()=>{
  const collision=new Walkable()
  for(const ring of obstacles)collision.obstacle([ring])
  for(const side of [-1,1])assert.equal(collision.clear(...world(1.09+side*10.85,129.54)),false)
  for(const [x,z] of [[-9.78,122.91],[-6.64,126.1],[-13.2,125.45],[1.17,96.92],[1.9,153],[-2.5,135.16]])
    assert.ok(collision.clear(...world(x,z)),'Blocked camera at '+[x,z])
})
