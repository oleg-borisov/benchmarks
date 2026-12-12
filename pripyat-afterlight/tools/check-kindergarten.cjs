'use strict';
// node tools/check-kindergarten.cjs. No dependencies outside this repository.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
global.window=global;
const root=path.resolve(__dirname,'..');
for(const n of ['vendor/three.min','geometry','pripyat-map','elevation-grid','terrain','walk','kindergarten'])
 vm.runInThisContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),{filename:n+'.js'});
const data=PRIPYAT_MAP;
const school=data.buildings.find(o=>o.id==='w84141654'),yard=data.areas.find(o=>o.id==='w775421317');
assert.equal(school.type,'kindergarten');assert.equal(school.points.length,20);
assert.equal(yard.type,'playground');assert.equal(yard.points.length,4);
const {sin,cos,hypot,atan2,abs}=Math;
const projection=(a,b,u0=a)=>{
 const [x,z]=u0,r=atan2(a[1]-b[1],b[0]-a[0]);
 return (u,v)=>[x+u*cos(r)+v*sin(r),z-u*sin(r)+v*cos(r)];
};
const facade=projection(school.points[0],school.points[1]);
const [a,b]=school.points.slice(2,4),gate=projection(a,b),ux=hypot(a[0]-b[0],a[1]-b[1])*2.5/7;
const p0=yard.points;
const play=projection(p0[3],p0[0],p0[3].map((x,i)=>(x+p0[1][i])/2));
const rows=[];
for(const relief of [false,true]){
 const m={},scene=new THREE.Scene(),f=new Zone.Field(),w=new Zone.World(scene,m,f);
 if(relief)f.elevation=cityElevation;
 f.stepAt=(x,z)=>x>999?.384:0;
 for(const k of ['concrete','exposed','wood','metal','stone','rust','plain','dark','paint','glass','plaster','contact','road'])
   m[k]=new THREE.MeshStandardMaterial();
 const other=data.buildings.find(o=>o.type==='kindergarten'&&o.id!==school.id);
 assert(!buildKindergartenFour(w,other));assert.equal(w.nodes.length,0);
 assert(buildKindergartenFour(w,school));
 assert.equal(w.kindergartenAudit.openings,179);
 assert.equal(w.kindergartenAudit.tesserae,5250);
 assert.equal(w.kindergartenAudit.playground,yard.id);
 assert.equal(f.stepAt(1010,350),.384);
 assert(!f.free(...facade(7,-2)),'solid mural wall');
 assert(!f.free(...play(-3.412,-2.716)),'slide');
 assert(!f.free(...play(3.794,5.118)),'second slide');
 assert(!f.free(...play(-4.392,5.029)),'low climbing arch');
 for(const [x,z] of [[15.129,526.31],[20,513.315],[12.083,545.479],[15.8,550.707]])assert(f.free(x,z,.5),'view obstructed');
 const step=(p,q,frames)=>{
  const t=new Zone.Walker(f,new Zone.Field());
  assert(t.go({view:[p[0],p[1],q[0],1.77,q[1]]}));
  assert(hypot(t.x-p[0],t.z-p[1])<.001);
  t.motion=0;t.held.add('KeyW');
  for(let i=0;i<frames;i++){
   const y=t.y;
   t.walk(1/60);
   assert(t.free(t.x,t.z),'penetration');assert(abs(y-t.y)<.064,'abrupt step');
  }
  return {d:hypot(t.x-p[0],t.z-p[1]),rise:t.y-1.77-f.groundY(t.x,t.z)};
 };
 const through=step(facade(9.12,8.46),facade(9.12,-2),192);
 assert(through.d>7.72&&through.d<8.31,'gate');
 const stairs=step(gate(ux,5.51),gate(ux,-1),173);
 assert(stairs.d>4.93&&stairs.d<5.35,'stair approach');
 assert(abs(stairs.rise-.594)<.006,'reach porch');
 const shelter=step(play(1.113,-3.39),play(1.113,-8.6),76);
 assert(shelter.d>3.1&&abs(shelter.rise-.128)<.012,'enter shelter');
 let tris=0;
 for(const {node:n} of w.nodes){
  const g=n.geometry;
  tris+=(g.index?.count||g.attributes.position.count)/3*(n.isInstancedMesh?n.count:1);
  assert(g.attributes.position.array.every(Number.isFinite));
  if(n.isInstancedMesh)assert(n.instanceMatrix.array.every(Number.isFinite));
 }
 assert(tris<220000);assert(w.nodes.length<45);
 rows.push({relief,through,stairs,shelter,tris,batches:w.nodes.length});
}
console.log(rows);
