import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Matrix4, Raycaster, Triangle, Vector3} from 'three'
import {build} from '../src/capture/square.js'
import {createLand} from '../src/land.js'

const read=file=>readFileSync(new URL('../'+file,import.meta.url))
const map=JSON.parse(read('data/map.json'))
const dem=JSON.parse(read('data/dem.json'))
const land=createLand(map,dem)
const pack=await build({map,land,quality:'native'})
pack.group.updateMatrixWorld()
const model=id=>pack.group.children.find(o=>o.userData.osm===id)
const controls=JSON.parse(read('public/square-capture/control.json'))

test('Площадь: 5 объёмов, OSM, зарегистрированные снимки и отдельные контрольные ракурсы',()=>{
  assert.equal(pack.group.children.length,5)
  assert.deepEqual(pack.replaces,pack.coverage.map(x=>x.id))
  assert.equal(new Set(pack.replaces).size,5)
  const credits=read('public/square-capture/CREDITS.txt').toString()
  assert.ok(credits.includes("https://commons.wikimedia.org/?curid=137918378"))
  const photos=new Set(),extra=new Set()
  for(const record of pack.coverage) {
    assert.ok(record.observed.length&&record.inferred.length&&record.missing.length)
    const [osm,...sources]=record.sources
    assert.ok(osm.url.endsWith('/'+record.id.slice(1))&&osm.license==='ODbL 1.0')
    for(const src of sources) {
      assert.ok(src.author&&src.url.startsWith('https://commons.wikimedia.org/wiki/File:'))
      assert.ok(credits.includes(src.url)&&credits.includes(src.author)&&credits.includes(src.license))
      if(src.role==='texture')photos.add(src.url)
      if(src.role==='validation')extra.add(src.url)
    }
  }
  assert.equal(photos.size,20)
  assert.equal(extra.size,8)
  for(const url of extra)assert.ok(!photos.has(url))
  let bytes=0
  for(const [name,[width,height,tiles]] of Object.entries(controls.atlas)) {
    const data=read('public/square-capture/'+name+'.webp')
    bytes+=data.length
    assert.equal(data.toString('ascii',8,12),'WEBP')
    assert.equal(data.toString('ascii',12,16),'VP8 ')
    assert.equal(data.readUInt16LE(26)&16383,width)
    assert.equal(data.readUInt16LE(28)&16383,height)
    for(const [id,x,y,w,h,...corners] of Object.values(tiles)) {
      assert.ok(x>=6&&y>=6&&x+w+6<=width&&y+h+6<=height)
      const photo=controls.record[id]
      assert.match(photo.sha256,/^[a-f0-9]{64}$/)
      const scale=corners[8]||1
      for(let k=0;k<8;k++)assert.ok(corners[k]>=0&&corners[k]*scale<=photo.size[k%2]+1)
    }
  }
  assert.ok(bytes<2700000)
})

test('Буферы площади: конечные данные, корректные UV, невырожденные треугольники и бюджет',async()=>{
  const counts=[]
  for(const quality of ['low','native']) {
    const {group}=quality==='native'?pack:await build({map,land,quality})
    let triangles=0
    for(const mesh of group.children) {
      assert.ok(mesh.isMesh&&mesh.material.isMeshBasicMaterial&&!mesh.material.toneMapped)
      const site=map.buildings.find(o=>o.id===mesh.userData.osm)
      const geometry=mesh.geometry,P=geometry.attributes.position,I=geometry.index.array
      geometry.computeBoundingBox()
      const high=geometry.boundingBox.max.y
      assert.ok(high>17&&high<40)
      assert.ok(geometry.boundingBox.min.y+mesh.position.y<Math.min(...site.p.map(p=>land.ground(...p))))
      for(const value of geometry.attributes.uv.array)assert.ok(value>=0&&value<=1)
      for(const value of P.array)assert.ok(Number.isFinite(value))
      assert.ok(P.count<65536)
      const t=new Triangle()
      for(let i=0;i<I.length;i+=3) {
        t.a.fromBufferAttribute(P,I[i])
        t.b.fromBufferAttribute(P,I[i+1])
        t.c.fromBufferAttribute(P,I[i+2])
        assert.ok(t.getArea()>1e-8,mesh.name+' #'+i/3)
      }
      triangles+=I.length/3
    }
    counts.push(triangles)
  }
  assert.ok(counts[0]<counts[1]&&counts[1]<41000,counts.join(','))
})

function edge(id,i) {
  const mesh=model(id)
  const p=map.buildings.find(o=>o.id===id).p
  const a=p[i],b=p[(i+p.length-1)%p.length]
  const origin=new Vector3(a[0],mesh.position.y,a[1])
  const w=Math.hypot(b[0]-a[0],b[1]-a[1])
  const across=new Vector3(b[0]-a[0],0,b[1]-a[1]).normalize()
  const out=new Vector3(-across.z,0,across.x)
  const point=(x,y,d)=>origin.clone().addScaledVector(across,x).addScaledVector(out,d).add(new Vector3(0,y,0))
  const hit=(x,y)=>{
    const ray=new Raycaster(point(x,y,10),out.clone().negate(),0,25)
    const h=ray.intersectObject(mesh,false)[0]
    assert.ok(h,id+' '+i+' '+x+','+y+' no surface')
    return h
  }
  return {point,w,hit,depth:(x,y)=>10-hit(x,y).distance,origin,across,out}
}

test('Вид сбоку: лучи проходят между колоннами, до стекла, под балконами и в открытый двор',()=>{
  const portico=edge('w115951041',12)
  const start=portico.w-20.56
  const column=start+20.56*102/412+.93
  assert.ok(portico.depth(column,9)>portico.depth(column+1.35,9)+2)
  const t=edge('w96769886',1)
  assert.ok(t.depth(15,9)<-5.7)
  assert.ok(t.depth(8.35,9)>-1.05)
  assert.ok(t.depth(21,3)<-2.25)
  const hotel=edge('w115951110',3)
  assert.ok(hotel.depth(7.46,10.6)<-.95)
  assert.ok(hotel.depth(7.46,9.55)>-.03)
  const admin=model('r1393157')
  const court=map.buildings.find(o=>o.id==='r1393157').holes[0]
  const [x,z]=[0,1].map(k=>court.reduce((sum,p)=>sum+p[k],0)/court.length)
  const ray=new Raycaster(new Vector3(x,80,z),new Vector3(0,-1,0))
  assert.equal(ray.intersectObject(admin,false).length,0)
})

// Withheld photograph: Sviraman, Commons, 12 July 2023, sov-11.
// Calibrated ONLY to six roof/ground corners in a 960 × 486 working copy.
// Window centres below are independent picks and not the calibration set.
test('Дом Советов: косая проекция на фото sov-11, 25 окон фасада и 9 бокового крыла',t=>{
  const front=edge('r1393157',15),side=edge('r1393157',16)
  const [x,y,z,yaw,pitch,roll,f]=[-38.562287,1.435723,118.652050,-.56188583,.10958458,.01183477,1070.303828]
  const M=new Matrix4().makeRotationZ(roll).multiply(new Matrix4().makeRotationX(-pitch)).multiply(new Matrix4().makeRotationY(-yaw))
  function error(hit,u,v) {
    const d=hit.point.clone().sub(front.origin)
    const r=new Vector3(d.dot(front.across)-x,d.y-y,d.dot(front.out)-z).applyMatrix4(M)
    return Math.hypot(480-f*r.x/r.z-u,243+f*r.y/r.z-v)
  }
  const axes=[26,56.5,86,135.5,169.5,204.5,239,273,307.5,342.5,377,412.5,448,482.5,518,553,588.5,623.5,658.5,693.5,728,763,810.5,841.5,873]
  const observed=[[234,210],[261,212],[287,214],[337,215],[365,216],[393,217],[418,219],[444,221],[468,223],[492,224],[516,225],[539,227],[562,228],[583,230],[605,231],[627,233],[647,234],[667,235],[686,237],[706,238],[724,239],[742,241],[762,248],[778,249],[794,250]]
  const errors=axes.map((a,i)=>{
    const height=.12+(274-(i<3||i>21?97.5:94.5))*(24.71-.12)/230
    return error(front.hit(front.w*a/900,height),...observed[i])
  })
  const west=[[119,244],[127,241],[136,239],[144,236],[153,231],[162,229],[172,225],[183,220],[193,216]]
  const lateral=west.map(([u,v],i)=>error(side.hit(side.w*(72+(i+.5)*541/9)/668,9.31+(111-38)/110*(24.71-9.31)),u,v))
  const rms=arr=>Math.sqrt(arr.reduce((s,n)=>s+n*n,0)/arr.length)
  t.diagnostic('960 × 486, RMS px: front '+rms(errors).toFixed(2)+', side '+rms(lateral).toFixed(2)+', total '+rms(errors.concat(lateral)).toFixed(2))
  assert.ok(rms(errors)<6)
  assert.ok(rms(lateral)<7)
})

test('«Салют»: на протяжённом фасаде к театру не глухая стена, а окна, галерея и семь коротких проёмов',()=>{
  const wing=edge('w115951110',4)
  const d=(x,y)=>wing.depth(x*wing.w/78,y)
  for(const x of [2.83,8.69,13.74,19.79,25.34,31.43,37.57]) {
    assert.ok(Math.abs(d(x,8.23)+.25)<.01)
    assert.ok(Math.abs(d(x,7.8))<.01)
  }
  assert.ok(Math.abs(d(5,8.23))<.01)
  assert.ok(d(10,4.87)>.87)
  for(const y of [16.3,13.6,10.66,7.8,4.81]) {
    assert.ok(d(60.2,y)<-.06)
    assert.ok(d(75.2,y)<-.22)
  }
  assert.ok(d(10,1.74)<-.4)
})

// This frontal shot is a modelling reference, not a held-out benchmark.
// The corner fit is separate from the observed silhouettes at the steps.
test('Театр: проекция опор на theatre-9 и положение надписи относительно тамбура',t=>{
  const front=edge('w96769886',1)
  const [x,y,z,yaw,pitch,roll,f]=[14.683018,.402981,100.833772,-.065143,.093927,-.001468,1461.4766]
  const M=new Matrix4().makeRotationZ(roll).multiply(new Matrix4().makeRotationX(-pitch)).multiply(new Matrix4().makeRotationY(-yaw))
  const observed=[218,322,660,776]
  const projected=[]
  for(const right of [false,true]) {
    const u=[]
    for(let i=0;i<85;i++) {
      const q=1.5+i*.125
      const a=right?front.w-q:q
      const depth=front.depth(a,1.71)
      if(depth< -5.6)continue
      const r=new Vector3(a-x,1.71-y,depth-z).applyMatrix4(M)
      u.push(481.985874-f*r.x/r.z)
    }
    projected.push(Math.min(...u),Math.max(...u))
  }
  t.diagnostic('960 × 594, границы рельефов по X: '+projected.map(d=>d.toFixed(1)).join(', '))
  projected.forEach((v,i)=>assert.ok(Math.abs(v-observed[i])<12))
  for(const a of [14.55,front.w-14.55]) assert.ok(front.depth(a,6.25)>-.25)
  for(const a of [16.8,front.w-16.8]) assert.ok(front.depth(a,3.2)>-2.55)
})

// Oblique roof silhouette, theatre-7. The image is a modelling source;
// sample the three visible roof corners in the mesh, not control.json UVs.
test('Театр: положение сценической коробки по трём углам кровли на theatre-7',t=>{
  const front=edge('w96769886',1)
  const mesh=model('w96769886')
  const pos=mesh.geometry.attributes.position
  const M=new Matrix4().makeRotationZ(.001).multiply(new Matrix4().makeRotationX(-.026)).multiply(new Matrix4().makeRotationY(-.864))
  const projected=[]
  for(let i=0;i<pos.count;i++) {
    if(pos.getY(i)<26 || pos.getY(i)>28)continue
    const d=new Vector3().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).sub(front.origin)
    const r=new Vector3(d.dot(front.across)-135.637,d.y-.008,d.dot(front.out)-74.345).applyMatrix4(M)
    projected.push([432.824-1365.857*r.x/r.z,294.531+1365.857*r.y/r.z])
  }
  const errors=[[504,121],[636,99],[744,118]].map(([u,v])=>
    Math.min(...projected.map(([a,b])=>Math.hypot(a-u,b-v))))
  t.diagnostic('960 × 443, ближайшие вершины карниза, пикс.: '+errors.map(d=>d.toFixed(1)).join(', '))
  assert.ok(errors.every(d=>d<10))
})
