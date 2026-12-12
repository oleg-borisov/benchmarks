'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
global.window=global;
const root=path.resolve(__dirname,'..');
for(const n of ['vendor/three.min','geometry','pripyat-map','elevation-grid','terrain','walk','nursery-form','wing-section','golden-key'])
 vm.runInThisContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),{filename:n+'.js'});
vm.runInThisContext(fs.readFileSync(path.resolve(__dirname,'../ivushka-yard.js'),'utf8'));
vm.runInThisContext(fs.readFileSync(path.resolve(__dirname,'../ivushka.js'),'utf8'));
const data=PRIPYAT_MAP;
const a=data.buildings.find(o=>o.id==='w84141730'),s=NurseryWings.sides(a.points);
const {abs,hypot}=Math;
const F=s[0],N=s[16],R=s[9],L=F,T=s[7];
const Y=NurseryForm.frame(...F.p(38.45,12.81),F.angle+.023);
const views=[[...F.p(75.147,13.114),...F.vertex(62.876,3.411,.075)],
  [...N.p(6.401,4.027),...N.vertex(6.111,2.733,-1.827)],
  [...Y.p(6.018,3.717),...Y.vertex(.533,2.751,1.485)],
  [...R.p(3.21,6.6),...R.vertex(3.075,4.86,.057)],
  [...T.p(1.821,.792),...T.vertex(6.33,2.474,15.137)]].map(g=>g.map(x=>+x.toFixed(3)));
const results=[];
for(const relief of [false,true]){
 const m={},scene=new THREE.Scene(),f=new Zone.Field(),w=new Zone.World(scene,m,f);
 if(relief)f.elevation=cityElevation;
 for(const k of ['stone','plaster','wood','rust','metal','concrete','dark','road','vitre','brick','tile','plain'])
  m[k]=new THREE.MeshStandardMaterial();
 for(const b of data.buildings.filter(b=>b.type==='kindergarten'&&b.id!==a.id))
   assert.equal(buildIvushka(w,b),false,'No other preschool replaced');
 assert.equal(w.nodes.length,0);assert(buildIvushka(w,a));
 const stats=w.ivushkaAudit;
 assert.equal(stats.bays,136);assert.equal(stats.exits,4);assert.equal(stats.stairs,2);
 assert.equal(stats.edges,20);assert.equal(stats.runs,20);
 assert(stats.chips>1500);assert(stats.frieze>900);assert.equal(stats.slabs,3);
 assert.equal(stats.yard.leaves,4320);
 assert(!f.free(...stats.yard.trunk,.11));assert(!f.free(...stats.yard.play,.042));
 for(const q of s){
   const u=q.length*.5;
   assert(Zone.pointIn(...q.p(u,-.32),a.points),'outward winding');
   assert(!f.free(...q.p(u,-.32),.041),'continuous wall collision');
   assert(abs(f.groundY(...q.p(u,0))-f.groundY(F.x,F.z))<1e-6);
 }
 // The actual mapped row is left clear along its full length, not only
 // at its endpoints. This does not claim that every trunk was surveyed.
 const row=data.treeRows.find(r=>r.length===2&&Math.abs(F.uv(...r[0])[0]-9.459)<.025);
 assert(row);
 for(let i=0;i<=100;i++){
   const [x,z]=row[0].map((v,j)=>v+(row[1][j]-v)*i*.01);
   assert(f.free(x,z,1.3),'existing tree row occupied by yard furniture');
 }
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
 const main=walk(F.p(62.125,22),F.p(62.125,-1),483);
 const stairs=walk(T.p(9.658,.809),T.p(-1,.809),173);
 const court=walk(s[3].p(9.345,.799),s[3].p(-1,.799),167);
 const along=walk(Y.p(5,.072),Y.p(-5,.072),196);
 const low=walk(N.p(6.017,6.51),N.p(6.017,-1.15),149);
 const park=walk(Y.p(3.017,4.53),Y.p(3.017,-.12),93);
 const [x,z]=Y.p(1.039,1.031);
 const up=new THREE.Raycaster(new THREE.Vector3(x,f.groundY(x,z)+1.77,z),new THREE.Vector3(0,1,0)).intersectObjects(w.root.children,false)[0];
 assert.equal(up.object.name,'detail:ivushkaSheet');
 assert(up.distance>1&&up.distance<1.17,'real corrugated shade overhead');
 let tris=0;
 for(const {node:n} of w.nodes){
   const g=n.geometry;
   tris+=(g.index?.count||g.attributes.position.count)/3*(n.isInstancedMesh?n.count:1);
   assert(g.attributes.position.array.every(Number.isFinite));
   if(n.isInstancedMesh)assert(n.instanceMatrix.array.every(Number.isFinite));
 }
 assert(main.d>21.59&&main.d<21.66,'approach the main elevation');
 assert(along.d>9.44,'walk the full length under the shade');
 assert(abs(park.h-.084)<.001,'reach the raised concrete floor');
 assert(stairs.d>8.21&&abs(stairs.h-3.796)<.001,'upper landing');
 assert(court.d>8.00&&abs(court.h-3.796)<.001,'second exterior landing');
 assert(low.d>6.12&&low.d<6.26,'rubble does not open an indoor route');
 assert(tris<112000&&w.nodes.length<33);
 const hits=views.map(v=>ray(v)).map(r=>[r?.object?.name,r?.distance]);
 assert.equal(hits[0][0],'detail:ivushkaWall');
 assert.equal(hits[1][0],'detail:stone');
 assert(hits[1][1]>4.88&&hits[1][1]<5.12,'real sloping slab, not a closed facade');
 assert.equal(hits[3][0],'detail:concrete');
 assert(hits[3][1]>7.09&&hits[3][1]<7.37,'mural made of individual pieces');
 results.push({relief,front:main.d,stair:stairs.h,passage:along.d,under:up.distance,
   collapseStop:low.d,brokenSlab:hits[1][1],mural:hits[3][1],tris,batches:w.nodes.length});
}
console.log(JSON.stringify(results));
