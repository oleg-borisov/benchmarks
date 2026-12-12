'use strict';
// node tools/check-yablonka.cjs. Run with flat and optional survey terrain.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
global.window=global;
const root=path.resolve(__dirname,'..');
for(const n of ['vendor/three.min','geometry','pripyat-map','elevation-grid','terrain','walk','nursery-form','yablonka'])
 vm.runInThisContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),{filename:n+'.js'});
const data=PRIPYAT_MAP;
const a=data.buildings.find(o=>o.id==='w443438072'),s=NurseryForm.survey(a);
assert(s);assert.equal(s.id,a.id);assert.equal(s.sides.length,28);
const {abs,hypot}=Math;
const views=[[-115.201,-850.125,-96.651,3.311,-845.02],[-81.207,-850.1,-87.873,1.92,-850.631]];
const results=[];
for(const relief of [false,true]){
 const m={},scene=new THREE.Scene(),f=new Zone.Field(),w=new Zone.World(scene,m,f);
 if(relief)f.elevation=cityElevation;
 for(const k of ['stone','plaster','wood','rust','metal','concrete','dark','road','vitre'])
  m[k]=new THREE.MeshStandardMaterial();
 for(const b of data.buildings.filter(b=>b.type==='kindergarten'&&b.id!==a.id))
   assert.equal(buildYablonka(w,b),false,'No other preschool replaced');
 assert.equal(w.nodes.length,0);assert(buildYablonka(w,a));
 const stats=w.yablonkaAudit;
 assert.equal(stats.bays,175);assert.equal(stats.exits,3);assert.equal(stats.cots,4);
 assert.equal(stats.sheetFaces,3872);assert.equal(stats.edges,s.sides.length);
 for(const side of s.sides){
   const u=side.length*.5;
   assert(!f.free(...side.p(u,-.327),.12),'wall free on inside');
   assert(Zone.pointIn(...side.p(u,-.32),a.points),'wrong winding');
   assert(abs(f.groundY(...side.p(u,0))-f.groundY(s.local.x,s.local.z))<1e-6);
 }
 assert(!f.free(...stats.canopy,.1));
 assert(!f.free(...s.sides[19].p(.218,1.042),.1));
 assert(!f.free(...s.sides[5].p(4.01,.71),.1));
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
    assert(t.free(t.x,t.z));assert(abs(t.y-y)<.018);
   }
   return {d:hypot(t.x-a[0],t.z-a[1]),end:[t.x,t.z]};
 }
 const {p}=s.local,bal=s.sides[19].p,roof=s.sides[17].p;
 const court=walk(p(1.055,-31.12),p(1.055,-3.11),396);
 assert(court.d>19.11,'can cross courtyard');
 const under=walk(bal(.903,4.7),bal(.903,-1),116);
 assert(under.d>4.28&&under.d<4.59,'pass under platform, stop at wall');
 const toCover=walk(roof(12.58,5.917),roof(12.58,-1),107);
 assert(toCover.d>3.255&&toCover.d<3.51,'blocked at failed roof, not inside');
 w.root.updateMatrixWorld(true);
 const [x,z,u,y,v]=views[1],eye=t.floor(x,z)+1.77,origin=new THREE.Vector3(x,eye,z);
 const direction=new THREE.Vector3(u,y+f.groundY(u,v),v).sub(origin).normalize();
 const rays=new THREE.Raycaster(origin,direction).intersectObjects(w.root.children,false);
 assert.equal(rays[0].object.name,'detail:nurserySheet','close view sees actual metal, not facade');
 assert(rays[0].distance<7.6&&rays[0].distance>6.8);
 let tris=0;
 for(const {node:n} of w.nodes){
   const g=n.geometry;
   tris+=(g.index?.count||g.attributes.position.count)/3*(n.isInstancedMesh?n.count:1);
   assert(g.attributes.position.array.every(Number.isFinite));
   if(n.isInstancedMesh)assert(n.instanceMatrix.array.every(Number.isFinite));
 }
 assert(tris<90000);assert(w.nodes.length<25);
 results.push({relief,court:court.d,under:under.d,stop:toCover.d,hit:rays[0].distance,tris,batches:w.nodes.length});
}
console.log(results);
