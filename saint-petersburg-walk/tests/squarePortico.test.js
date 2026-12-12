import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { addAdmiralty } from '../src/admiralty.js'
import { contains, project, Walkable } from '../src/geography.js'
import { makeVisibility } from '../src/performance.js'
import { corner } from '../src/squarePortico.js'

const data=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const scene=new T.Scene(),collider=new Walkable()
const {obstacles}=addAdmiralty(T,scene,project)
for(const polygon of obstacles)collider.obstacle([polygon])
const g=scene.getObjectByName('Главное Адмиралтейство')
const visibility=makeVisibility(scene)
const world=(x,y,z)=>g.localToWorld(new T.Vector3(x,y,z))
const {x,z,width,depth,inset}=corner
const local=(east,u,y,d)=>east?world(x+d,y,z-u):world(x-u,y,z+d)
const cast=(east,u,h)=>{
  const p=local(east,u,h,3),v=local(east,u,h,-1).sub(p).normalize()
  return new T.Raycaster(p,v,0,16).intersectObjects(g.children.filter(m=>m.visible))[0]
}
const close=(actual,expected,tol=.03)=>assert.ok(Math.abs(actual-expected)<tol,actual+' vs '+expected)

test('Palace Square: the return fits the surveyed arrises; viewpoints are inside the actual square',()=>{
  const plan=data('buildings').find(b=>b.id==='r2612859').rings[0]
  for(const [i,p] of [[6,world(x,0,z)],[7,world(x-width,0,z)]]){
    assert.ok(Math.hypot(plan[i][0]-p.x,plan[i][1]-p.z)<.06)
  }
  const sq=data('areas').find(a=>a.id==='r1947508')
  for(const [a,b] of [[-141.87,17.66],[-176.96,49.38],[-189.19,54.64],[-150,93.72],
    [-22,14],[-158,60],[86,-51],[8,-27]]){
    assert.ok(contains(a,b,sq.rings))
    assert.ok(collider.clear(a,b))
  }
  const p=world(x-.2,0,z-2.9)
  assert.ok(!collider.clear(p.x,p.z))
})

test('Six columns per elevation share only the corner; between them is real recess depth',()=>{
  visibility(new T.Vector3(-189.19,1.69,54.64),'balanced')
  const columns=[]
  for(const east of [false,true]){
    const len=east?depth:width,step=(len-2*inset)/5
    for(let i=0;i<6;i++){
      const u=inset+i*step
      const axis=local(east,u,8,-inset)
      if(!columns.some(p=>p.distanceTo(axis)<.02))columns.push(axis)
      const shaft=cast(east,u,8)
      close(shaft.distance,3+inset-.56,.05)
      assert.ok(cast(east,u,12.8).distance>shaft.distance)
    }
    const opening=cast(east,len*.5+.28,7.19)
    assert.ok(opening.distance>5.6)
    assert.match(opening.object.name,/металл и стекло/)
    const apron=cast(east,len*.5+2.21,2.2)
    close(apron.distance,3)
    const cap=cast(east,len*.5,15.83)
    assert.ok(cap.distance<2.6)
  }
  assert.equal(columns.length,11)
})

test('Visible corner: no extra opaque batches at square-wide distances',()=>{
  visibility(new T.Vector3(-22,1.69,14),'balanced')
  const solids=g.children.filter(m=>m.isMesh&&m.visible&&!m.userData.lod)
  assert.equal(solids.length,3)
  const triangles=solids.reduce((sum,m)=>sum+m.geometry.index.count/3,0)
  assert.ok(triangles<122000,String(triangles))
})
