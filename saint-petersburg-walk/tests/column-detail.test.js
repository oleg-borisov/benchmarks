import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { railings, standards } from '../src/column-enclosure.js'
import { alexanderColumn } from '../src/alexander-column.js'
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

function monument(){
  const origin=new T.Group(), panels=[]
  const frame=()=>({box(){},columnRelief(side){panels.push(side)},child:frame})
  alexanderColumn({origin,frame,flush(){}})
  origin.updateMatrixWorld(true)
  return {origin,panels,find:label=>origin.getObjectByName(name(label))}
}

test('Palace Square: monolith, four stereo panels and the top of the cross use the same metre scale',()=>{
  const {panels,find}=monument()
  assert.deepEqual(panels,['south','west','north','east'])
  const shaft=find('монолит'), angel=find('ангел с крестом')
  const {height,radiusBottom,radiusTop}=shaft.geometry.parameters
  assert.deepEqual([height,2*radiusBottom,2*radiusTop],[25.5,3.66,3.19])
  assert.equal(shaft.position.y-height/2,10)
  assert.ok(Math.abs(new T.Box3().setFromObject(angel).max.y-47.5)<.00001)
  assert.ok(shaft.material.map.isDataTexture)
  assert.equal(find('гранит постамента').material,shaft.material)
  assert.equal(angel.material.map,null)
  assert.equal(find('угловые орлы').count,4)
  assert.equal(find('гирлянды').count,4)
})

test('Untextured angel at both distances has free space, depth and a serpent winding in front of the cross',()=>{
  const {origin,find}=monument()
  const angel=find('ангел с крестом'), full=angel.geometry
  const update=makeVisibility(origin)
  for(const z of [14,150]){
    update(new T.Vector3(0,1.69,z),'balanced')
    const geometry=angel.geometry
    assert.equal(geometry,z===14?full:angel.userData.lod.far)
    assert.ok(geometry.index.count/3<(z===14?12500:3000))
    assert.ok(geometry.attributes.normal.array.every(Number.isFinite))
    const m=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide}))
    const ray=(x,y)=>new T.Raycaster(new T.Vector3(x,y,6),new T.Vector3(0,0,-1))
      .intersectObject(m).map(hit=>hit.point.z)
    assert.equal(ray(.8,5.438).length,2) // crossbar
    assert.equal(ray(.8,4.55).length,0) // air under it
    assert.equal(ray(-.75,5.265).length,0) // hand does not join the bar
    assert.ok(ray(-1.02,4.25)[0]>.8) // raised arm
    assert.ok(ray(.8,2.1)[0]<-.5) // feathers behind the body
    const robe=ray(-.408,1.8)
    assert.ok(robe[0]-robe.at(-1)>.72)
    const loop=ray(0,.35)
    assert.ok(loop.length>=4 && loop[0]>1.2 && loop[1]-loop[2]>.42)
  }
})
