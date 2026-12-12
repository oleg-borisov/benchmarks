'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
global.window=global;
const root=path.resolve(__dirname,'..');
for(const n of ['vendor/three.min','geometry','pripyat-map','elevation-grid','terrain','walk','nursery-form','wing-section','golden-key'])
 vm.runInThisContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),{filename:n+'.js'});
const data=PRIPYAT_MAP;
const a=data.buildings.find(o=>o.id==='w209561884'),s=NurseryWings.sides(a.points);
const {abs,hypot}=Math;
const F=s[37],C=s[35],L=NurseryForm.frame(-285,188,s[24].angle);
const views=[[...F.p(7.347,23.809),...F.vertex(15.07,3.456,0)],
  [...C.p(3.945,1.178),...C.vertex(3.35,1.325,-1.515)],
  [...s[38].p(5,5),...s[38].vertex(6.43,1.51,-.171)]].map(g=>g.map(x=>+x.toFixed(3)));
const results=[];
for(const relief of [false,true]){
 const m={},scene=new THREE.Scene(),f=new Zone.Field(),w=new Zone.World(scene,m,f);
 if(relief)f.elevation=cityElevation;
 for(const k of ['stone','plaster','wood','rust','metal','concrete','dark','road','vitre','brick'])
  m[k]=new THREE.MeshStandardMaterial();
 for(const b of data.buildings.filter(b=>b.type==='kindergarten'&&b.id!==a.id))
   assert.equal(buildGoldenKey(w,b),false,'No other preschool replaced');
 assert.equal(w.nodes.length,0);assert(buildGoldenKey(w,a));
 const stats=w.goldenKeyAudit;
 assert.equal(stats.bays,211);assert.equal(stats.exits,5);assert.equal(stats.cribs,5);
 assert.equal(stats.edges,51);assert.equal(stats.runs,106);
 assert.equal(stats.terrace.bays,8);assert.equal(stats.terrace.width,22.708);
 assert.equal(stats.open,47);assert.equal(stats.panes,468);
 for(const q of s){
   const u=q.length*.5;
   assert(!f.free(...q.p(u,-.327),.12),'solid envelope');
   assert(Zone.pointIn(...q.p(u,-.32),a.points),'outward winding');
   assert(abs(f.groundY(...q.p(u,0))-f.groundY(L.x,L.z))<1e-6);
 }
 assert(!f.free(...F.p(15.021,1.121),.01),'front of steel frame');
 assert(f.free(...F.p(14.21,.517),.11),'empty between supports, not an extra wall');
 const t=new Zone.Walker(f,new Zone.Field());
 t.motion=0;
 for(const view of views){
   assert(t.go({view}));assert(hypot(t.x-view[0],t.z-view[1])<.001);
 }
 function walk(a,b,frames){
   assert(t.go({view:[a[0],a[1],b[0],1.77,b[1]]}));
   assert(hypot(t.x-a[0],t.z-a[1])<.001);
   t.held.add('KeyW');
   for(let j=0;j<frames;j++){
    const y=t.y;
    t.walk(1/60);
    assert(t.free(t.x,t.z));assert(abs(t.y-y)<.059);
   }
   return {d:hypot(t.x-a[0],t.z-a[1]),end:[t.x,t.z],h:t.floor(t.x,t.z)-f.groundY(t.x,t.z)};
 }
 w.root.updateMatrixWorld(true);
 function ray([x,z,u,y,v]){
   const eye=t.floor(x,z)+1.77,origin=new THREE.Vector3(x,eye,z);
   const direction=new THREE.Vector3(u,y+f.groundY(u,v),v).sub(origin).normalize();
   return new THREE.Raycaster(origin,direction).intersectObjects(w.root.children,false)[0];
 }
 const main=walk(F.p(15.106,24.3),F.p(15.106,0),525);
 const stairs=walk(s[38].p(6.43,4.8),s[38].p(6.43,-1),112);
 const court=walk(L.p(.1,50),L.p(.1,-2),1025);
 let tris=0;
 for(const {node:n} of w.nodes){
   const g=n.geometry;
   tris+=(g.index?.count||g.attributes.position.count)/3*(n.isInstancedMesh?n.count:1);
   assert(g.attributes.position.array.every(Number.isFinite));
   if(n.isInstancedMesh)assert(n.instanceMatrix.array.every(Number.isFinite));
 }
 assert(main.d>22.75&&main.d<22.92,'approach the facade, stop at actual horizontal frame');
 assert(stairs.d>4.42&&stairs.d<4.53&&abs(stairs.h-.41)<.001,'reach upper step');
 assert(court.d>49.43,'enter the long central court from the south');
 assert(tris<75000&&w.nodes.length<24);
 const hits=views.map(v=>ray(v)).map(r=>[r.object.name,r.distance]);
 assert.equal(hits[0][0],'detail:wingSlip');
 assert.equal(hits[1][0],'detail:rust');
 assert(hits[1][1]>2.65&&hits[1][1]<2.91,'look through to a cot, not stuck in a wall plane');
 assert.equal(hits[2][0],'detail:dark');
 results.push({relief,front:main.d,steps:stairs.h,court:court.d,cot:hits[1][1],tris,batches:w.nodes.length});
}
console.log(JSON.stringify(results));
