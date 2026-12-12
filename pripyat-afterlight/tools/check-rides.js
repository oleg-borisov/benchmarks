'use strict';
// Offline deterministic CPU geometry / collision checks. No browser or npm dependency.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
global.window=global;
const root=path.resolve(__dirname,'..');
for(const n of ['vendor/three.min','geometry','park','park-rides','park-boats','walk'])
  vm.runInThisContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),{filename:n+'.js'});
const scene=new THREE.Scene(),m={},f=new Zone.Field(),w=new Zone.World(scene,m,f);
for(const key of ['boatYellow','fairEnamel','fairTread','fairDeck','rust','plain','metal','paint','dark','wood','concrete','paving','contact'])
  m[key]=new THREE.MeshBasicMaterial();
const c=[-133.2,-224.5,0],d=[-156.5,-170.8,-1.0604];
f.stepAt=(x,z)=>x>0?.157:0;
window.buildCarousel(w.builder(...c),w,...c);
window.buildDodgems(w.builder(...d),w,...d);
const boats=[-138.5,-201.8,.634];
window.buildSwing(w.builder(...boats),w,...boats);
w.flush();
assert(f.free(-126.871,-204.976,.5),'viewpoint outside swing');
assert(!f.free(boats[0],boats[1]),'wreck solid');
function walk(x,z,tx,tz,steps){
  const p=new Zone.Walker(f,new Zone.Field());
  assert(p.go({view:[x,z,tx,1.77,tz]}));
  assert(Math.hypot(p.x-x,p.z-z)<.001,'route start obstructed');
  p.held.add('KeyW');p.motion=0;
  let previous=p.y;
  for(let i=0;i<steps;i++){
    p.walk(1/60);
    assert(p.free(p.x,p.z),'walk through wall');
    assert(Math.abs(previous-p.y)<.055,'vertical jump');
    previous=p.y;
  }
  return {x:p.x,z:p.z,y:p.y,distance:Math.hypot(p.x-x,p.z-z)};
}
const ramp=walk(-133.2,-214.79,-133.2,-224.5,168);
assert(Math.abs(ramp.y-2.94)<.01,'board via stairs');
assert(ramp.z<-220.6&&ramp.z>-221,'stop at the inner rail');
const C=Math.cos(d[2]),S=Math.sin(d[2]);
const point=(x,z)=>[d[0]+C*x+S*z,d[1]-S*x+C*z];
const gate=walk(...point(-6.36,6.42),...point(-6.36,0),145);
assert(gate.distance>6.48,'enter through an opening');
const lane=walk(...point(8.7,-.7),...point(-6,0),260);
assert(lane.distance>12.5,'walk between the rows');
assert(!f.free(...point(1.71,2.015)),'solid car');
assert(!f.free(...point(0,4.29)),'solid intact railing');
assert.equal(f.stepAt(4,4),.157,'preserve shop elevation hook');
let triangles=0;
for(const {node:n} of w.nodes){
  const g=n.geometry;
  triangles+=(g.index?.count||g.attributes.position.count)/3*(n.isInstancedMesh?n.count:1);
  for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite));
  if(n.isInstancedMesh)assert(n.instanceMatrix.array.every(Number.isFinite));
}
console.log({triangles,meshes:w.nodes.length,stairsEye:ramp.y,entered:gate.distance,aisle:lane.distance});
