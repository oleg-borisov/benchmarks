import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { courseWidth, edgedBay, settEdges } from '../src/settEdges.js'
import { inside } from '../src/geography.js'

const square=JSON.parse(gunzipSync(readFileSync(new URL('../public/data/square-paving.bin',import.meta.url))))
test('real rectangular bays keep one straight sett course inside the inlay',()=>{
  let cells=0,stones=0
  for(const rings of square.diabase){
    const bay=edgedBay(rings)
    if(!bay)continue
    cells++
    assert.ok(rings.length===1&&rings[0].length===4)
    for(const [x,z] of bay.inset)assert.ok(inside(x,z,rings[0]))
    for(const {x,z,dx,dz,count,pitch} of bay.runs){
      assert.ok(Math.abs(pitch-.106)<.01)
      stones+=count
      for(let i=0;i<count;i++){
        const d=(i+.5)*pitch
        assert.ok(inside(x+d*dx,z+d*dz,rings[0]))
        assert.ok(!inside(x+d*dx,z+d*dz,bay.inset))
      }
    }
  }
  assert.equal(cells,388)
  assert.equal(stones,74832)
  assert.equal(courseWidth,.104)
})
test('one dynamic batch of chamfered stones, no distant geometry or ghost rows under the column',()=>{
  const group=new T.Group(),edges=settEdges(group,new T.MeshStandardMaterial())
  for(const rings of square.diabase)edges.add(rings)
  const update=edges.finish(),mesh=group.children[1]
  assert.equal(group.children.length,2)
  assert.ok(mesh.isInstancedMesh)
  mesh.geometry.computeBoundingBox()
  assert.ok(mesh.geometry.boundingBox.min.y<0&&mesh.geometry.boundingBox.max.y>.006)
  update({x:33,z:40},'balanced')
  const near=mesh.count
  assert.ok(near>120&&near<550)
  update({x:33,z:40},'low')
  assert.ok(mesh.count<near)
  update({x:0,z:0},'ultra')
  assert.equal(mesh.count,0)
  for(let x=-100;x<=100;x+=4)for(let z=-100;z<=100;z+=4){
    update({x,z},'ultra')
    assert.ok(mesh.count<mesh.instanceMatrix.count)
  }
})
