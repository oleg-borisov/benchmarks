import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { railings, standards } from '../src/column-enclosure.js'
import { makeVisibility } from '../src/performance.js'

const name = label => 'Александровская колонна / ' + label
function garden() {
  const centre = new T.Group(), frame = () => ({ box() {} })
  railings(centre, frame)
  standards(centre, frame)
  return centre
}

test('Palace Square: five lanterns on each of four standards and two independent fences', () => {
  const centre = garden()
  const lookup = label => centre.getObjectByName(name(label))
  assert.equal(lookup('фонари').count,20)
  assert.equal(lookup('торшеры').count,4)
  assert.equal(lookup('стойки ворот').count,12)
  assert.equal(lookup('орлы ворот').count,12)
  assert.equal(lookup('внешние секции').count,40)
  const position=(mesh,i)=>{
    const mat=new T.Matrix4()
    mesh.getMatrixAt(i,mat)
    return new T.Vector3().setFromMatrixPosition(mat)
  }
  for(let i=0;i<4;i++){
    const pole=position(lookup('торшеры'),i)
    for(let j=0;j<5;j++){
      const delta=position(lookup('фонари'),5*i+j).sub(pole)
      assert.ok(Math.abs(Math.hypot(delta.x,delta.z)-(j?1.09:0))<.001)
      assert.ok(j?delta.y<5:delta.y>5.8)
    }
  }
  for (const [label,r] of [['стойки ворот',9.18],['внешние секции',12.12]]) {
    const mesh=lookup(label)
    for(let i=0;i<mesh.count;i++){
      const p=position(mesh,i)
      assert.ok(Math.abs(Math.max(Math.abs(p.x),Math.abs(p.z))-r)<.04)
    }
  }
})

test('Untextured ornaments have depth, use instancing and simplify for the distant square', () => {
  const centre=garden()
  const update=makeVisibility(centre)
  const total=()=>centre.children.reduce((sum,m)=>sum+(m.visible?m.count*m.geometry.index.count/3:0),0)
  update(new T.Vector3(0,1.69,13),'balanced')
  const near=total()
  assert.ok(near>70000 && near<155000)
  for(const m of centre.children){
    assert.ok(m.isInstancedMesh)
    assert.ok(!m.material.map)
    for (const g of [m.geometry,m.userData.lod?.far].filter(Boolean)){
      g.computeBoundingBox()
      const box=g.boundingBox.getSize(new T.Vector3())
      assert.ok(Math.min(...box.toArray())>.011,m.name)
      assert.ok(g.attributes.normal.array.every(Number.isFinite))
      assert.ok(g.index.array.every(v=>v<g.attributes.position.count))
    }
  }
  update(new T.Vector3(0,1.69,83),'balanced')
  assert.ok(total()<25000)
  update(new T.Vector3(0,1.69,400),'ultra')
  assert.equal(total(),0)
})
