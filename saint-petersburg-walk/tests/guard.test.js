import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { addFrontages } from '../src/frontages.js'
import { addBlocks } from '../src/facades.js'
import { Walkable } from '../src/geography.js'
import { makeVisibility } from '../src/performance.js'
import { renderFinish } from '../src/citySurface.js'

const data=JSON.parse(readFileSync(new URL('../data/buildings.json',import.meta.url)))
const original=data.find(b=>b.id==='w41289421')
const b=structuredClone(original),scene=new T.Scene()
addFrontages(T,scene,null,[b])
const ring=b.rings[0],[x,z]=ring[12],[u,v]=ring[11],L=Math.hypot(u-x,v-z)
const dx=(u-x)/L,dz=(v-z)/L
const place=(s,h,d=2)=>new T.Vector3(x+dx*s-dz*d,h,z+dz*s+dx*d)
function ray(s,h){
  return new T.Raycaster(place(s,h),new T.Vector3(dz,0,-dx)).intersectObjects(scene.children)
}
const depth=(s,h)=>2-ray(s,h)[0].distance
const close=(s,h,d,eps=.003)=>assert.ok(Math.abs(depth(s,h)-d)<eps,
  'station '+s+', height '+h+': got '+depth(s,h)+', wanted '+d)

test('Guards: six connected sections preserve the eight assigned edges and all three walk-up doors',()=>{
  const stats=scene.userData.frontageStats
  assert.deepEqual([stats.buildings,stats.elevations,stats.doors,stats.columns],[1,6,3,12])
  assert.deepEqual(Array.from(b.cityFacadeEdges),[11,13,9,10,12,6,7,8])
  assert.deepEqual(b.rings,original.rings)
  const collider=new Walkable()
  assert.equal(addBlocks(new T.Scene(),[b],new Set(),collider).specialEdges,8)
  for(const s of [5.761,7.919,58.44]){
    const a=place(s,0,.837),w=place(s,0,-.139)
    assert.ok(collider.clear(a.x,a.z))
    assert.ok(!collider.clear(w.x,w.z))
  }
})

test('Untextured ray sections: double vs single entry, side glass, wall light and the two window planes',()=>{
  close(5.73,2.2,-.737)
  close(7.95,2.2,-.737)
  close(6.862,2.2,-.632)
  close(58.41,1.9,-1.034)
  close(58.41,3.8,-1.083)
  close(60,2.42,-1.12)
  close(54.695,4.52,.41)
  close(58.41,10.48,.764)
  close(32.903,3.044,-.355)
  close(32.87,14.01,-1.623)
  for(const [s,h] of [[32.903,3.044],[32.87,14.01],[60,2.42]])
    assert.match(ray(s,h)[0].object.name,/стекло$/)
})

test('Ionic shafts and eight modelled reliefs retain their depth without a printed image',()=>{
  for(let i=0;i<12;i++){
    const c=L/2+(i-5.5)*5.14
    const hits=ray(c,16)
    assert.match(hits[0].object.name,/Ионический ордер$/)
    assert.ok(hits[1].distance>hits[0].distance+1.15)
    assert.ok(hits.at(-1).distance>3.299)
    close(c+.524,21.154,.166,.007)
    assert.ok(depth(c+.761,21.154)>0)
  }
  for(let i=0;i<8;i++){
    const c=L/2+(i-3.5)*5.145
    assert.match(ray(c+.018,7.438)[0].object.name,/Венки и маски$/)
    assert.ok(depth(c+.018,7.438)>.298)
    close(c,8.48,0) // air inside the ring; this ray reaches the plaster
    assert.ok(depth(c+.294,8.48)>.05)
  }
})

test('Repeated casts occupy two draws and adapt at distance, with no dangling or non-finite geometry',()=>{
  const casts=scene.children.filter(m=>m.isInstancedMesh)
  assert.deepEqual(casts.map(m=>m.count),[12,8])
  assert.ok(scene.children.length<=26)
  const visibleTris=()=>scene.children.reduce((sum,m)=>sum+(m.visible?m.count*m.geometry.index.count/3:0),0)
  const update=makeVisibility(scene)
  update(place(32,1,16),'balanced')
  const near=visibleTris()
  assert.ok(near<=81000)
  assert.equal(near,scene.userData.frontageStats.triangles)
  update(place(32,1,242),'balanced')
  assert.ok(visibleTris()<near*.5)
  for(const m of scene.children){
    assert.equal(m.material.map,null)
    for(const g of new Set([m.geometry,m.userData.lod?.far].filter(Boolean))){
      assert.ok(g.attributes.position.array.every(Number.isFinite))
      assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
    }
  }
})

test('Guards: raised address survives without a decal; profiles reuse plain plaster at both distances',()=>{
  close(L-.981-.179,2.736,.063) // blue enamel
  close(L-.981+.0142,2.771,.07) // raised stem of 4
  const copy=new T.Scene(),wall=renderFinish(copy)
  wall.map=new T.Texture()
  wall.normalMap=new T.Texture()
  addFrontages(T,copy,null,[structuredClone(original)])
  const profiles=copy.children.filter(m=>m.isInstancedMesh||m.name.endsWith(' / профиль'))
  assert.ok(profiles.length>2)
  for(const m of profiles){
    assert.equal(m.material.map,wall.map)
    assert.equal(m.material.normalMap,wall.normalMap)
    for(const g of [m.geometry,m.userData.lod?.far].filter(Boolean)){
      const arr=g.attributes.uv.array
      assert.ok(arr.every(Number.isFinite))
      assert.ok(arr.some(v=>Math.abs(v)>4))
    }
  }
})

test('Guards July 2026: eleven cut parapet slots, distinct skyline and a plain wall at the former tablet',()=>{
  close(53.38,2.52,.003)
  for(let i=0;i<11;i++)close(L/2+(i-5)*5.145,24.616,-.39)
  for(const [s,d,h] of [[9.58,8.03,29.24],[13.36,.36,26.88],[15.33,9.32,29.35],
    [23.53,9.54,29.26],[26.26,7.62,29.46],[31.46,7.86,29.42],[35.31,8.1,29.23],
    [38.99,8.17,29.45],[42.48,8.08,29.39],[46.24,8.1,29.54],[54.41,8.23,29.69]]){
    const hits=new T.Raycaster(place(s,35,-d),new T.Vector3(0,-1,0)).intersectObjects(scene.children)
    assert.ok(Math.abs(hits[0].point.y-h)<.004)
  }
})
