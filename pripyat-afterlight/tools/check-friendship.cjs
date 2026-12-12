'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
global.window=global;
const root=path.resolve(__dirname,'..');
for(const n of ['vendor/three.min','geometry','pripyat-map','elevation-grid','terrain','walk','nursery-form','wing-section','golden-key'])
 vm.runInThisContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),{filename:n+'.js'});
vm.runInThisContext(fs.readFileSync(path.resolve(__dirname,'../friendship-yard.js'),'utf8'));
vm.runInThisContext(fs.readFileSync(path.resolve(__dirname,'../friendship.js'),'utf8'));
const data=PRIPYAT_MAP;
const a=data.buildings.find(o=>o.id==='w84141240'),s=NurseryWings.sides(a.points);
const {abs,hypot}=Math;
const F=s[34],C=s[4],L=NurseryForm.frame(265.8,672.2,s[0].angle+Math.PI/2),R=s[5];
const Y=NurseryForm.frame(...L.p(43.55,32.774),L.angle+Math.PI+.562);
const views=[[...F.p(11.98,10.168),...F.vertex(18.07,3.98,0)],
  [...R.p(1.47,2.088),...R.vertex(1.512,1.299,-2.253)],
  [...Y.p(1.144,5.12),...Y.vertex(0,1.311,.41)],
  [...s[12].p(3,10),...s[12].vertex(3.43,3.51,-.171)]].map(g=>g.map(x=>+x.toFixed(3)));
const results=[];
for(const relief of [false,true]){
 const m={},scene=new THREE.Scene(),f=new Zone.Field(),w=new Zone.World(scene,m,f);
 if(relief)f.elevation=cityElevation;
 for(const k of ['stone','plaster','wood','rust','metal','concrete','dark','road','vitre','brick','tile'])
  m[k]=new THREE.MeshStandardMaterial();
 for(const b of data.buildings.filter(b=>b.type==='kindergarten'&&b.id!==a.id))
   assert.equal(buildFriendship(w,b),false,'No other preschool replaced');
 assert.equal(w.nodes.length,0);assert(buildFriendship(w,a));
 const stats=w.friendshipAudit;
 assert.equal(stats.bays,163);assert.equal(stats.exits,9);assert.equal(stats.piers,10);
 assert.equal(stats.edges,50);assert.equal(stats.runs,102);
 assert.equal(stats.yard.portals,3);assert.equal(stats.yard.tread,56);assert(stats.yard.masonry>780);
 assert(stats.bridge.length>32.8&&stats.bridge.length<32.9);
 assert(stats.bridge.width>4.24&&stats.bridge.width<4.32);
 assert(stats.port.radius>.89);
 for(let i=1;i<6;i++)for(const r of [-.212,.212-stats.bridge.width])
   assert(!f.free(...F.p(i*F.length/6,r),.109),'solid gallery pier');
 for(let i=1;i<62;i++)
   assert(f.free(...F.p(i*.521,-2.14),.41),'open beneath the gallery');
 for(let u=1;u<21;u+=.34)
   assert(!f.free(...s[49].p(u,-1.64),.15),'low one-storey link must be solid');
 for(const q of s){
   const u=q.length*.5;
   assert(Zone.pointIn(...q.p(u,-.32),a.points),'outward winding');
   assert(abs(f.groundY(...q.p(u,0))-f.groundY(L.x,L.z))<1e-6);
 }
 assert(!f.free(...Y.p(0,.622),.21),'arch is child height');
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
 const main=walk(F.p(13.71,7),F.p(13.71,-13),408);
 const stairs=walk(s[12].p(9.624,4.8),s[12].p(9.624,-1),112);
 const court=walk(C.p(9.175,3.126),C.p(9.175,-3.18),142);
 const along=walk(F.p(1,-2.12),F.p(30,-2.12),610);
 const low=walk(s[49].p(11.212,6.51),s[49].p(11.212,-1.15),149);
 const park=walk(Y.p(.127,4.817),Y.p(.127,.12),112);

 const [x,z]=F.p(13.71,-2.131);
 const up=new THREE.Raycaster(new THREE.Vector3(x,f.groundY(x,z)+1.77,z),new THREE.Vector3(0,1,0)).intersectObjects(w.root.children,false)[0];
 assert.equal(up.object.name,'detail:concrete');
 assert(up.distance>1.55&&up.distance<1.69,'actual bridge slab overhead');
 let tris=0;
 for(const {node:n} of w.nodes){
   const g=n.geometry;
   tris+=(g.index?.count||g.attributes.position.count)/3*(n.isInstancedMesh?n.count:1);
   assert(g.attributes.position.array.every(Number.isFinite));
   if(n.isInstancedMesh)assert(n.instanceMatrix.array.every(Number.isFinite));
 }
 assert(main.d>19.65,'direct transverse walk beneath the bridge into the court');
 assert(along.d>29.45,'longitudinal walk between the two lines of piers');
 assert(stairs.d>4.42&&stairs.d<4.53&&abs(stairs.h-.41)<.001,'reach upper step');
 assert(court.d>5.56&&court.d<5.72&&abs(court.h-.1285)<.001,'enter the loggia, stop at the doors');
 assert(low.d>6.12&&low.d<6.26,'low link in front stops the walker');
 assert(park.d>3.53&&park.d<3.69,'stop at the child-sized arch');
 assert(tris<108000&&w.nodes.length<26);
 const hits=views.map(v=>ray(v)).map(r=>[r.object.name,r.distance]);
 assert.equal(hits[0][0],'detail:wingSlip');
 assert(hits[1][1]>7.4&&hits[1][1]<8.31,'look through round opening, not hit a mural or a flat pane');
 assert(hits[2][1]>5.81&&hits[2][1]<6.09,'see through pink arch to rear wall');
 results.push({relief,under:main.d,along:along.d,lowStop:low.d,overhead:up.distance,
   entrance:stairs.h,loggia:court.d,porthole:hits[1][1],arch:hits[2][1],tris,batches:w.nodes.length});
}
console.log(JSON.stringify(results));
