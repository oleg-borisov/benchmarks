'use strict';
// node tools/check-goldfish.cjs. No GPU, network or browser required.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
global.window=global;
const root=path.resolve(__dirname,'..');
for(const n of ['vendor/three.min','geometry','pripyat-map','elevation-grid','terrain','walk','nursery-form','goldfish','city'])
 vm.runInThisContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),{filename:n+'.js'});
const data=PRIPYAT_MAP;
const info=JSON.parse(fs.readFileSync(path.join(__dirname,'WEST-EXTENSION.json'),'utf8'));
const get=(type,id)=>{
 const hits=data[type].filter(b=>b.id===id);
 assert.equal(hits.length,1,id+' missing or duplicated');return hits[0];
};
const a=get('buildings','w84141722'),campus=get('areas','w448514557'),s=NurseryForm.survey(a);
const approach=get('roads','w781380676'),track=get('roads','w278114805'),avenue=get('roads','w1226206105');
const box=Zone.cityArea(data);
const {abs,hypot,atan2}=Math;
assert.deepEqual(a,info.buildings[0]);assert.deepEqual(campus,info.areas[0]);
assert.deepEqual(track,info.roads[0]);assert.deepEqual(approach.points,info.connection.points);
assert.equal(approach.points.length,2);
assert(data.walkAreas.some(q=>q.every((v,i)=>v===info.walkArea[i])));
assert(!box.contains(-1405,-334)&&!box.contains(-1260,-212));
assert(box.contains(-1200,-262.49)&&box.contains(-1338,-327.97));
for(const [x,z]of a.points)assert(Zone.pointIn(x,z,campus.points)&&box.contains(x,z));
const start=approach.points[1],joint=approach.points[0];
const index=track.points.findIndex(([x,z])=>x===joint[0]&&z===joint[1]);
assert(index>=0);
const route=[start,...track.points.slice(index)];
const end=route.at(-1),dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
const length=route.slice(1).reduce((sum,p,j)=>sum+dist(p,route[j]),0);
assert(abs(length-240.30)<.04);
const views=[[-1174.04,-253.66,-1212.76,1.77,-266.83],[-1323.654,-356.227,-1317.885,1.61,-351.076],
  [-1320.346,-351.811,-1318.936,.499,-350.871]];
const results=[];
for(const relief of [false,true]){
 global.location={search:relief?'?terrain=survey':''};
 const m={},scene=new THREE.Scene(),f=new Zone.Field(),w=new Zone.World(scene,m,f);
 f.stepAt=(x,z)=>x>99?.21:0;
 for(const k of ['stone','plaster','wood','rust','metal','concrete','dark','road','vitre','trail','earth','paving','grass'])
   m[k]=new THREE.MeshStandardMaterial({side:THREE.DoubleSide});
 assert(!goldfishTrails(w,avenue));
 // Use the real road/terrain implementation, including its legacy join to
 // Builders Avenue; other map portions are unnecessary for this local test.
 Zone.cityGround(w,{extent:data.extent,walkAreas:data.walkAreas,areas:[campus],roads:[avenue,approach,track]});
 assert.equal(!!f.elevation,relief);assert(['road','trail'].includes(f.ground(...start)));
 const n0=w.nodes.length;
 for(const b of data.buildings.filter(b=>b.type==='kindergarten'&&b.id!==a.id))
   assert.equal(buildGoldfish(w,b),false,'Wrong preschool replaced');
 assert.equal(w.nodes.length,n0);assert(buildGoldfish(w,a));
 const stats=w.goldfishAudit;
 assert.equal(stats.bays,183);assert.equal(stats.exits,2);assert.equal(stats.edges,28);
 for(const side of s.sides){
   const u=side.length*.5;
   assert(!f.free(...side.p(u,-.28),.12));assert(Zone.pointIn(...side.p(u,-.28),a.points));
   assert(abs(f.groundY(...side.p(u,0))-f.groundY(s.local.x,s.local.z))<1e-6);
 }
 assert.equal(f.stepAt(210,14),.21);assert(!f.free(...stats.toy));
 const t=new Zone.Walker(f,new Zone.Field());
 t.motion=0;
 for(const view of views){
   assert(t.go({view}));assert(dist([t.x,t.z],view)<.001,'camera relocated');
 }
 assert(t.go({view:views[0]}));t.held.add('KeyW');
 let walked=0,crossed=null,largest=0;
 const move=([x,z])=>{
   const player=()=>[t.x,t.z];
   let frames=0;
   while(dist(player(),[x,z])>.031){
     const p=player(),y=t.y;
     t.yaw=atan2(t.x-x,t.z-z);t.walk(1/60);
     const d=dist(p,player());
     assert(d>.046&&d<.049,'movement stopped at '+player());
     assert(t.free(t.x,t.z));assert(f.ground(t.x,t.z)==='trail'||dist(player(),end)<.032,'track gap at '+player());
     largest=Math.max(largest,abs(t.y-y));
     if(p[0]>-1200&&t.x<=-1200)crossed=p[1]+(t.z-p[1])*(-1200-p[0])/(t.x-p[0]);
     walked+=d;assert(++frames<2000,'bad turn at '+player());
   }
 };
 for(const point of route.slice(1))move(point);
 assert(abs(walked-length)<.17);assert(abs(crossed+262.49)<.013);
 assert(dist([t.x,t.z],end)<.033);assert(largest<.025);
 const deck=NurseryForm.frame(...stats.frame);
 function advance(p,q,frames){
   assert(t.go({view:[p[0],p[1],q[0],1.77,q[1]]}));
   assert(dist([t.x,t.z],p)<.001,'approach relocated');
   t.held.add('KeyW');
   for(let j=0;j<frames;j++){
    const y=t.y;
    t.walk(1/60);assert(t.free(t.x,t.z));assert(abs(t.y-y)<.061);
   }
   return {d:dist([t.x,t.z],p),rise:t.y-1.77-f.groundY(t.x,t.z)};
 }
 const inside=advance(deck.p(5.526,6.51),deck.p(5.526,.25),105);
 assert(inside.d>5.04&&abs(inside.rise-.192)<.004,'covered deck');
 const stairs=advance(s.sides[3].p(7.216,3.722),s.sides[3].p(7.216,-.4),106);
 assert(stairs.d>3.32&&stairs.d<3.51&&abs(stairs.rise-.378)<.004,'door threshold');
 w.root.updateMatrixWorld(true);
 let tris=0;
 for(const {node:n} of w.nodes.slice(n0)){
   const g=n.geometry;
   tris+=(g.index?.count||g.attributes.position.count)/3*(n.isInstancedMesh?n.count:1);
   assert(g.attributes.position.array.every(Number.isFinite));
   if(n.isInstancedMesh)assert(n.instanceMatrix.array.every(Number.isFinite));
 }
 assert(tris<80000);assert(w.nodes.length-n0<30);
 const close=views.slice(1).map(([x,z,u,y,v])=>{
   const eye=t.floor(x,z)+1.77,origin=new THREE.Vector3(x,eye,z);
   const direction=new THREE.Vector3(u,y+f.groundY(u,v),v).sub(origin).normalize();
   const rays=new THREE.Raycaster(origin,direction).intersectObjects(w.nodes.slice(n0).map(e=>e.node),false);
   return [rays[0].object.name,+rays[0].distance.toFixed(3)];
 });
 assert.equal(close[0][0],'detail:nurseryLeaf');
 assert.equal(close[1][0],'detail:metal');
 const verts=w.nodes.slice(0,n0).filter(o=>['terrain:trail','terrain:earth'].includes(o.node.name)).map(o=>o.node);
 const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0),0,3);
 let rutChecks=0,gaps=0;
 for(let j=1;j<route.length;j++){
   const p=route[j-1],q=route[j],L=dist(p,q),dx=(q[0]-p[0])/L,dz=(q[1]-p[1])/L;
   for(let u=1.5;u<L-1.3;u+=.93)for(const k of [-.774,.774]){
     const x=p[0]+u*dx+k*dz,z=p[1]+u*dz-k*dx;
     assert(t.free(x,z,.35));ray.ray.origin.set(x,f.groundY(x,z)+1,z);
     if(ray.intersectObjects(verts,false)[0]?.object.name!=='terrain:trail')gaps++;
     rutChecks++;
   }
 }
 assert.equal(gaps,0);
 results.push({relief,length,walked,crossed,largest,inside,stairs,close,tris,batches:w.nodes.length-n0,rutChecks});
}
console.log(JSON.stringify(results,null,2));
