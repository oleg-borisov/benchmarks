import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {Vector3,Raycaster,SRGBColorSpace,Triangle} from 'three'
import {createLand} from '../src/land.js'
import {build} from '../src/capture/quarter.js'

const read=file=>readFileSync(new URL('../'+file,import.meta.url))
const map=JSON.parse(read('data/map.json'))
const land=createLand(map,JSON.parse(read('data/dem.json')),true)
const pack=await build({map,land,quality:'low'})
const lot=id=>map.buildings.find(o=>o.id===id)
const A='w115951084',B='w115951072',D='w1133013144'
pack.group.updateMatrixWorld(true)

test('Двор №28: адреса, примыкание без двойной замены №24/26 и демонтаж только №30А',async()=>{
  assert.equal(lot(D).t['addr:housenumber'],'30А')
  assert.equal(lot(A).t['addr:housenumber'],'28')
  assert.deepEqual(pack.replaces,[A,D])
  assert.deepEqual(pack.group.children.map(o=>o.userData.osm),[A,B])
  assert.deepEqual(pack.coverage.map(o=>o.id),[A,B+':north',D])
  assert.equal(pack.coverage.at(-1).status,'removed')
  assert.equal(pack.coverage.at(-1).sources.filter(x=>x.role==='validation').length,2)
  const empty=await build({map:{buildings:[lot('w115951086'),lot('w168543008')]},land})
  assert.deepEqual(empty.replaces,[])
  assert.equal(empty.group.children.length,0)
})

test('Участок Ленина, 28: полигональные участки, целые UV, хеши и лицензии фотометрии',()=>{
  const hashes={
    annex:'300381d14d5f4b1d7f6d27ff429e7038780701e6991ce7461afab72075c9e0dd',
    attic:'86b335712cf667426bbd0cd9554189d4db7b91e9dc5b76acc4d90131d5fea75f',
    court:'c5f6e970c2198f53faf1ebc6caa66b26fabf11d2c8a3ba7475aa93e038a4d818',
    street:'536fe03ac2e721b75ad87fa948d5a3f7b3c516b4585f192c1ca3770fb7fbabf6',
    stair:'0e404f691735ebcd713a90ffca873cc5866d20c0378cfa795c0aacd3455c3204'
  }
  const sources=pack.coverage.flatMap(x=>x.sources).filter(x=>x.role==='texture')
  const seen=new Set()
  let triangles=0,bytes=0,draws=0
  pack.group.traverse(obj=>{
    if(!obj.geometry)return
    draws++
    const {index,attributes:{position:p,uv}}=obj.geometry
    assert.ok(p.array.every(Number.isFinite))
    assert.ok(uv.array.every(v=>Number.isFinite(v)&&v>=0&&v<=1),obj.name)
    const tri=new Triangle()
    for(let i=0;i<index.count;i+=3){
      tri.setFromAttributeAndIndices(p,index.getX(i),index.getX(i+1),index.getX(i+2))
      assert.ok(tri.getArea()>1e-8,obj.name+' '+i)
    }
    triangles+=index.count/3
    if(!obj.material.map)return
    const asset=obj.material.map.name
    assert.equal(obj.material.map.colorSpace,SRGBColorSpace)
    assert.equal(obj.material.toneMapped,false)
    const source=sources.find(s=>s.assets?.includes(asset))
    assert.equal(source.author,'Sviraman')
    assert.equal(source.license,'CC BY-SA 4.0')
    const data=read('public/quarter-capture/'+asset)
    assert.equal(data.toString('ascii',8,12),'WEBP')
    assert.equal(createHash('sha256').update(data).digest('hex'),hashes[asset.split('.')[0]])
    seen.add(asset);bytes+=data.length
  })
  assert.equal(seen.size,5)
  assert.ok(bytes<1500000&&draws<=8&&triangles>2000&&triangles<3000)
})

test('Параллакс: от стены до стекла, лестничного окна, входа и ската выступа',()=>{
  const [b,a]=lot(A).p
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)
  const normal=new Vector3(-dz/length,0,dx/length)
  function depth(x,y){
    const t=x/900*28.5/length
    const pos=new Vector3(a[0]+t*dx,land.ground(...a)+(1-y/391)*10.4,a[1]+t*dz)
    const ray=new Raycaster(pos.addScaledVector(normal,5),normal.clone().negate())
    const hit=ray.intersectObject(pack.group.children[0],true)[0]
    assert.ok(hit)
    return 5-hit.distance
  }
  for(const [x,y,d] of [[406,86,0],[259,60,-.16],[474,210,-.19],[475,348,-.29],[287,349,1.67]]){
    assert.ok(Math.abs(depth(x,y)-d)<.002,'depth at '+x+','+y)
  }
})

test('Двор: второй снимок, угловая проверка по четырём окнам противоположной стены',()=>{
  // Camera estimated only from the courtyard wing. Check the cross-wing
  // on the same flat datum used to estimate pose; no claim of surveyed DSM.
  const [b,a]=lot(A).p
  const p=lot(B).p
  const axis=(a,b)=>new Vector3(b[0]-a[0],0,b[1]-a[1]).normalize()
  const u=axis(a,b),v=new Vector3(-u.z,0,u.x),s=axis(p[4],p[5])
  const camera=[[.76998175,.02491088,.63757945,-7.29040301],[-.09144848,.99323006,.07163253,-1.56712341],[-.63147864,-.11346141,.76704708,42.9872799]]
  const windows=[[210,94,97,249],[375,94,143,263],[375,229,141,319],[375,383,137,383]]
  for(const [x,y,px,py] of windows){
    const r=new Vector3(p[4][0]-a[0],0,p[4][1]-a[1]).addScaledVector(s,27.9-11.46*x/544)
    r.addScaledVector(new Vector3(s.z,0,-s.x),.31)
    const [X,Y,Z]=camera.map(([i,j,k,w])=>i*r.dot(u)+j*(10.4-13*(1-y/500))-k*r.dot(v)+w)
    assert.ok(Z>0&&Math.hypot(400+624*X/Z-px,300+624*Y/Z-py)<13)
  }
})
