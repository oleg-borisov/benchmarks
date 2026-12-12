import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import * as T from 'three'
import { diabaseCourses } from '../src/diabase.js'
import { settField, settTemplate } from '../src/setts.js'
import { carriagewayY, curbs, edgeBlock } from '../src/curbs.js'
import { treeNursery } from '../src/trees.js'
import { makeVisibility } from '../src/performance.js'
import { random } from '../src/geography.js'

const square=JSON.parse(gunzipSync(readFileSync(new URL('../public/data/square-paving.bin',import.meta.url))))
const close=(a,b)=>assert.ok(Math.abs(a-b)<.00001,`${a} vs ${b}`)

test('The chisel table matches the offline bake; the template fits a 16-bit index',()=>{
  const courses=diabaseCourses()
  assert.equal(createHash('sha256').update(JSON.stringify(courses)).digest('hex'),
    '2695f1023cac377683d47d88a48e0acda71e12103cd84a5210e408bfaff4788b')
  const {g,stones}=settTemplate(square.metres)
  assert.equal(stones.length,3379)
  assert.ok(g.index.array instanceof Uint16Array)
  const {position,normal,uv}=g.attributes
  assert.ok(position.count<65536)
  assert.ok(g.index.array.every(i=>i<position.count))
  assert.ok(normal.array.every(Number.isFinite))
  g.computeBoundingBox()
  assert.ok(g.boundingBox.min.y<0&&g.boundingBox.max.y>.006&&g.boundingBox.max.y<.008)
  for(let i=0;i<position.count;i+=113){
    close(uv.getX(i),.5+position.getX(i)/square.metres)
    close(uv.getY(i),.5-position.getZ(i)/square.metres)
  }
})

test('The two border holes stay open; bays are pooled and range limited',()=>{
  const group=new T.Group(),field=settField(group,new T.MeshStandardMaterial(),square.metres)
  const vary=random(8791)
  for(const rings of square.diabase){
    field.add(rings,-square.azimuth*Math.PI/180+Math.floor(vary()*4)*Math.PI/2)
    vary()
  }
  const visible=()=>group.children.filter(m=>m.visible)
  field.update({x:0,z:0},'ultra')
  assert.equal(visible().length,0,'no ghost stones under the column')
  field.update({x:57,z:48},'balanced')
  const count=visible().reduce((n,m)=>n+m.geometry.drawRange.count/3,0)
  assert.ok(count>20000&&count<36000)
  assert.ok(visible().length<=7)
  const first=visible()[0].geometry.attributes.position
  for(const m of visible())assert.equal(m.geometry.attributes.position,first)
  field.update({x:57,z:48},'low')
  assert.ok(visible().reduce((n,m)=>n+m.geometry.drawRange.count/3,0)<count)
  field.update({x:-790,z:212},'balanced')
  assert.equal(visible().length,0)
})

test('Kerbs have real front and end faces, and cut across, not along, mapped paths',()=>{
  const g=edgeBlock(false)
  g.computeBoundingBox()
  close(g.boundingBox.max.z-g.boundingBox.min.z,.15)
  assert.ok(g.boundingBox.min.y<carriagewayY&&g.boundingBox.max.y>0)
  assert.equal(g.index.count/3,20)
  const group=new T.Group()
  const update=curbs(group,[[[[10,20],[23,20],[23,24],[10,24]]]],[
    {type:'footway',width:2.1,path:[[16.5,17],[16.5,27]]},
    {type:'footway',width:2.1,path:[[12,20],[20,20]]},
  ],new T.MeshStandardMaterial())
  update({x:13,z:19},'balanced')
  const [,units,ramps]=group.children
  assert.ok(units.count>15)
  assert.equal(ramps.count,4)
  assert.equal(group.children.length,3)
  update({x:400,z:0},'balanced')
  assert.equal(units.visible,false);assert.equal(ramps.visible,false)
})

test('Tree crowns are closed volumes at both LODs, with separate physical near leaves',()=>{
  const group=new T.Group(),trees=treeNursery(null)
  trees.add(0,0,11.2,7.9,0,1,random(1))
  const detail=trees.finish(group)
  const crown=group.children.find(m=>m.name.includes('крона'))
  const tips=group.children.find(m=>m.name.includes('листья'))
  for(const geometry of [crown.geometry,crown.userData.lod.far]){
    const p=geometry.attributes.position
    const key=i=>p.getX(i)+','+p.getY(i)+','+p.getZ(i)
    const edges=new Map()
    for(let i=0;i<p.count;i+=3)for(let k=0;k<3;k++){
      const e=[key(i+k),key(i+(k+1)%3)].sort().join(';')
      edges.set(e,(edges.get(e)??0)+1)
    }
    assert.ok([...edges.values()].every(count=>count===2))
    assert.ok(geometry.attributes.normal.array.every(Number.isFinite))
  }
  assert.ok(!tips.material.map&&tips.geometry.index.count>3000)
  const visibility=makeVisibility(group)
  detail({x:1,z:1},'balanced')
  visibility(new T.Vector3(1,1.7,1),'balanced');assert.ok(tips.visible)
  detail({x:101,z:1},'balanced')
  visibility(new T.Vector3(101,1.7,1),'balanced');assert.ok(!tips.visible)
  assert.equal(crown.geometry,crown.userData.lod.far)
})

test('All fitted granite units have nondegenerate outward chamfers and fit a single draw',async()=>{
  const {readSlabs,slabField}=await import('../src/slabs.js')
  const data=gunzipSync(readFileSync(new URL('../public/data/granite-joints.bin',import.meta.url)))
  const words=new Int16Array(data.buffer,data.byteOffset,data.length/2)
  const {step,rows,shapes}=readSlabs(words)
  close(step,square.metres/10)
  assert.equal(words[3],9222)
  // 1.06-m light bands in a single course. No more 22-cm-wide strips
  // on either side of a 610-mm central square.
  for(const [row,placements] of rows)for(const at of placements){
    if(words[at+2]===0)assert.equal((row|words[at])&1,0)
  }
  const span=rows.get(-54).filter(at=>Math.abs(words[at])<3)
  assert.equal(span.length,1)
  const start=shapes[words[span[0]+3]]
  const points=Array.from({length:words[start]},(_,i)=>words[start+i*2+1]>>1)
  assert.ok(Math.max(...points)-Math.min(...points)>1040)
  assert.throws(()=>readSlabs(words.subarray(0,-1)),/Truncated/)
  let triangles=0
  for(const start of shapes){
    for(let i=start+1;i<start+1+words[start]*2;i+=6){
      const x=words[i]>>1,z=words[i+1]
      const cross=((words[i+2]>>1)-x)*(words[i+5]-z)-((words[i+4]>>1)-x)*(words[i+3]-z)
      assert.ok(cross<0)
      triangles++
    }
  }
  assert.equal(triangles,65781)
  // Worst possible radius on any grid point in the square, not a few shots.
  const grid=Array.from({length:360},()=>new Int32Array(360))
  for(const [row,placements] of rows)for(const at of placements){
    grid[row+180][words[at]+180]+=words[shapes[words[at+3]]]
  }
  for(const row of grid)for(let i=1;i<row.length;i++)row[i]+=row[i-1]
  let peak=0
  for(let i=16;i<344;i++)for(let j=16;j<344;j++){
    let count=0
    for(let y=-15;y<=15;y++){
      const radius=Math.floor(Math.sqrt(225-y*y))
      count+=grid[j+y][i+radius]-grid[j+y][i-radius-1]
    }
    peak=Math.max(peak,count)
  }
  const group=new T.Group()
  const update=slabField(group,words,-square.azimuth*Math.PI/180,new T.MeshStandardMaterial(),
    Array(3).fill(new T.Color(0xffffff)))
  update({x:57,z:48},'balanced')
  assert.equal(group.children.length,1)
  const mesh=group.children[0]
  assert.ok(mesh.visible&&mesh.geometry.drawRange.count>0)
  assert.ok(peak<mesh.geometry.attributes.position.count)
  update({x:700,z:0},'ultra')
  assert.equal(mesh.visible,false)
})
