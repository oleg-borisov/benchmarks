import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { castGeometry, mountCast } from '../src/cast-relief.js'
import { castProfiles } from '../src/cast-profiles.js'
import { makeVisibility } from '../src/performance.js'

// Weld the shading splits geometrically. Every directed edge, including the
// trimmed-out portions around the Admiralty wings, must have exactly one twin.
function verifyManifold(g, label) {
  const { position:p, normal, uv } = g.attributes
  assert.ok(p.count === normal.count && p.count === uv.count, label)
  assert.ok(p.array.every(Number.isFinite) && normal.array.every(Number.isFinite), label)
  assert.ok(uv.array.every(v => v>=0 && v<=1), label)
  const ids = [], locations = new Map(), pending = new Map(), seen = new Set()
  for(let i=0;i<p.count;i++) {
    const key=[p.getX(i),p.getY(i),p.getZ(i)].join(',')
    if (!locations.has(key)) locations.set(key,locations.size)
    ids.push(locations.get(key))
  }
  const stride=locations.size
  const indices=g.index.array
  for(let i=0;i<indices.length;i+=3) for(let j=0;j<3;j++) {
    const a=ids[indices[i+j]], b=ids[indices[i+(j+1)%3]]
    assert.ok(a!==b && a>=0 && b>=0, label)
    const key=a*stride+b
    assert.ok(!seen.has(key),label)
    seen.add(key)
    if(!pending.delete(b*stride+a)) pending.set(key,true)
  }
  assert.equal(pending.size,0,label)
}

test('All ten casts have finite, closed, nonplanar shells at both LODs',()=>{
  let near=0, far=0
  assert.equal(Object.keys(castProfiles).length,10)
  for(const [name,profile] of Object.entries(castProfiles)) {
    const triangle=profile.uv.length===3
    const points=[[0,0,0],[12,0,0],[triangle?6:0,4,0]]
    for(const step of [1,name==='isaac-doors'?3:4]) {
      const g=castGeometry(T,name,points,step)
      verifyManifold(g,name+' step '+step)
      g.computeBoundingBox()
      assert.ok(g.boundingBox.min.z<-.08 && g.boundingBox.max.z>.1,name)
      const pos=g.attributes.position
      const heights=new Set()
      for(let i=0;i<pos.count;i++) {
        const d=pos.getZ(i)
        if (d>=0) heights.add(d)
        if(triangle) assert.ok(Math.abs(pos.getX(i)-6)<=6*(1-pos.getY(i)/4)+1e-5)
      }
      assert.ok(heights.size>=16,name)
      if(step===1) near+=g.index.count/3
      else far+=g.index.count/3
    }
  }
  assert.ok(near>90000 && near<130000 && far<11500,near+' / '+far)
})

test('Relief exists before any texture loads, projects toward -Z, and changes LOD by distance',()=>{
  const three={...T,TextureLoader:class { load() {} }}
  const scene=new T.Scene()
  const gate=mountCast(three,scene,'gate',[[2,0,0],[-2,0,0],[2,12,0]],'unused',1)
  const detail=gate.geometry
  const update=makeVisibility(scene)
  update(new T.Vector3(0,2,-150),'balanced')
  assert.equal(gate.geometry,gate.userData.lod.far)
  update(new T.Vector3(0,2,-1),'balanced')
  assert.equal(gate.geometry,detail)
  assert.ok(gate.castShadow && gate.receiveShadow)
  const ray=new T.Raycaster(new T.Vector3(0,2,-2),new T.Vector3(0,0,1))
  assert.ok(ray.intersectObject(gate)[0].point.z < -.02)
  // An oblique ray must hit a raised return, not pass through a facing quad.
  const side=new T.Raycaster(new T.Vector3(3,3,-.03),new T.Vector3(-1,0,0))
  assert.ok(side.intersectObject(gate).length)
})

test('The Florentine bronze doors use the credited full-resolution source crop',()=>{
  const asset=name=>readFileSync(new URL('../public/kazan/'+name,import.meta.url))
  const texture=asset('florentine.webp')
  assert.ok(texture.length<900000)
  assert.equal(createHash('sha256').update(texture).digest('hex'),
    '777badba02a77a5d06ef1b92de567d59fb8bd188317646e3bf5d3451b27793e8')
  assert.match(asset('credits.html').toString(),/florentine\.webp/)
})

test('Approaching one Admiralty bay never activates the returns on all four wings',async()=>{
  const { addAdmiralty }=await import('../src/admiralty.js')
  const { project }=await import('../src/geography.js')
  const scene=new T.Scene()
  addAdmiralty(T,scene,project)
  const update=makeVisibility(scene)
  const building=scene.getObjectByName('Главное Адмиралтейство')
  const cells=building.children.filter(mesh => mesh.name.includes('откосы'))
  const active=()=>cells.filter(mesh=>mesh.visible)
  update(new T.Vector3(-350,1.69,243),'balanced')
  assert.equal(active().length,0)
  update(building.localToWorld(new T.Vector3(50,1.69,10)),'balanced')
  assert.ok(active().length>0 && active().length<cells.length/3)
  for(const mesh of active()) {
    const {boundingBox,attributes,index}=mesh.geometry
    const point=new T.Vector3()
    for(const i of index.array) assert.ok(boundingBox.containsPoint(point.fromBufferAttribute(attributes.position,i)))
  }
})
