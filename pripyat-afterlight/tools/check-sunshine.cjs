'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
global.window=global;
const root=path.resolve(__dirname,'..');
for(const n of ['vendor/three.min','geometry','pripyat-map','elevation-grid','terrain','walk',
                 'nursery-form','wing-section','golden-key','ivushka-yard','ivushka','raduga',
                 'sunshine-room','sunshine-yard','sunshine'])
 vm.runInThisContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),{filename:n+'.js'});
const data=PRIPYAT_MAP;
const a=data.buildings.find(o=>o.id==='w84141641'),s=NurseryWings.sides(a.points);
const {abs,hypot}=Math;
const F=s[0],N=s[14],E=s[19],P=s[2];
const views=[[...F.p(-9.174,14.319),...F.vertex(10.982,3.54,0)],
  [...F.p(19.193,12.112),...F.vertex(11.504,2.573,2.213)],
  [...F.p(5.117,.713),...F.vertex(5.183,1.301,-.712)],
  [...N.p(4.527,11.021),...N.vertex(7.851,3.161,0)],
  [...P.p(1.151,3.359),...P.vertex(7.721,3.731,1.459)],
  [...E.p(15.986,6.374),...E.vertex(16.776,5.786,.02)]].map(g=>g.map(x=>+x.toFixed(3)));
const results=[];
for(const relief of [false,true]){
 const m={},scene=new THREE.Scene(),f=new Zone.Field(),w=new Zone.World(scene,m,f);
 if(relief)f.elevation=cityElevation;
 for(const k of ['stone','plaster','wood','rust','metal','concrete','dark','road','vitre','brick','tile','plain',
   'civicGrime','shopBrick','shopSoffit','cladding','terrazzo','chips','paint','glass','panel','shopGlass',
   'civicMasonry','shopFloor','exposed','contact'])
  m[k]=new THREE.MeshStandardMaterial();
 for(const b of data.buildings.filter(b=>b.type==='kindergarten'&&b.id!==a.id))
   assert.equal(buildSunshine(w,b),false,'No other preschool replaced');
 assert.equal(w.nodes.length,0);assert(buildSunshine(w,a));
 const stats=w.sunshineAudit;
 let tris=0,batches=w.nodes.length;
 for(const {node:n} of w.nodes){
   const g=n.geometry;
   tris+=(g.index?.count||g.attributes.position.count)/3*(n.isInstancedMesh?n.count:1);
   assert(g.attributes.position.array.every(Number.isFinite));
   if(n.isInstancedMesh)assert(n.instanceMatrix.array.every(Number.isFinite));
 }
 w.root.updateMatrixWorld(true);
 const t=new Zone.Walker(f,new Zone.Field());
 t.motion=0;
 function ray([x,z,u,y,v]){
   const eye=t.floor(x,z)+1.77,origin=new THREE.Vector3(x,eye,z);
   const direction=new THREE.Vector3(u,y+f.groundY(u,v),v).sub(origin).normalize();
   return new THREE.Raycaster(origin,direction).intersectObjects(w.root.children,false)[0];
 }
 const hits=views.map(v=>ray(v)).map(r=>[r?.object?.name,r?.distance]);
 const Y=NurseryForm.frame(...stats.yard.shed);
 const [x,z]=Y.p(1.039,1.031);
 const up=new THREE.Raycaster(new THREE.Vector3(x,t.floor(x,z)+1.77,z),new THREE.Vector3(0,1,0)).intersectObjects(w.root.children,false)[0];
 assert.equal(stats.runs,40);assert.equal(stats.bays,162);assert.equal(stats.exits,8);
 assert.equal(stats.steps,86);assert(stats.chips>235&&stats.inlays>300&&stats.bricks>510);
 assert.equal(stats.yard.panels,40);assert.equal(stats.yard.loops,172);
 assert.equal(stats.piano.white,9);assert.equal(stats.piano.black,5);
 assert.equal(hits[0][0],'detail:wingSlip');
 assert.equal(hits[2][0],'detail:wood');
 assert(hits[2][1]>1.44&&hits[2][1]<1.542,'the centre ray reaches the keyboard behind the lost pane');
 assert.equal(hits[4][0],'detail:rust');
 assert.equal(up.object.name,'detail:metal');assert(up.distance>.68&&up.distance<.79);
 assert(tris<96200&&batches<27);
 const campus=[[289.389,177.554],[325.03,177.843],[402.253,125.931],[341.716,39.029],[292.785,72.038]];
 for(const p of a.points)assert(Zone.pointIn(...p,campus),'OSM campus mismatch');
 for(const q of s){
   const u=q.length*.5;
   assert(Zone.pointIn(...q.p(u,-.32),a.points),'outward winding');
   assert(!f.free(...q.p(u,-.32),.041),'continuous wall collision');
   assert(abs(f.groundY(...q.p(u,0))-f.groundY(F.x,F.z))<1e-6);
 }
 assert(f.free(...stats.yard.gate,1.598),'open gate');
 for(const i of [1.052,8.527,15.224,23.741,55.792,87.165])
   assert(!f.free(...F.p(i,9.394+i*.00531),.101),'solid fence at '+i);
 assert(!f.free(stats.yard.slide[0],stats.yard.slide[1],.031),'slide is solid');
 assert(!f.free(...N.p(8.603,8.205),.06),'broken limb is solid');
 // Earlier and later objects share the same field on the actual map.
 for(const b of data.buildings){
   if(b===a||b.landmark==='rainbow')continue;
   if(!buildIvushka(w,b))f.register(b.points,'wall',b.holes);
 }
 m.chips.userData.heights=new Uint8Array(256*256*4).fill(127);
 const builder=w.builder.bind(w);
 w.builder=(...args)=>({...builder(...args),label(){}});
 buildRaduga(w,data.buildings.find(b=>b.landmark==='rainbow'),4.5);
 for(const view of views){
   assert(t.go({view}));
   assert(hypot(t.x-view[0],t.z-view[1])<.001,'camera relocated');
 }
 function begin(a,b){
   assert(t.go({view:[a[0],a[1],b[0],1.77,b[1]]}));
   assert(hypot(t.x-a[0],t.z-a[1])<.001,'bad start '+a);
   t.held.add('KeyW');
 }
 function walkTo(b,overshoot=0){
   const a=[t.x,t.z],L=Zone.dist(...a,...b);
   t.yaw=Math.atan2(t.x-b[0],t.z-b[1]);
   let max=0;
   for(let left=L+overshoot;left>1e-8;left-=2.9/60){
     const y=t.y;
     t.walk(Math.min(1/60,left/2.9));
     assert(t.free(t.x,t.z));max=Math.max(max,abs(t.y-y));
   }
   const error=Zone.dist(t.x,t.z,...b);
   return {d:Zone.dist(t.x,t.z,...a),at:[t.x,t.z],error,max,h:t.floor(t.x,t.z)-f.groundY(t.x,t.z)};
 }
 function walk(a,b){begin(a,b);return walkTo(b)}
 const street=[[479.427,269.075],[493.296,256.886],[403.494,128.614],[343.12,168.79],
   stats.yard.gate,F.p(19.272,.865),F.p(6.822,.921),F.p(5.117,.713)];
 begin(street[0],street[1]);let length=0;
 for(const pt of street.slice(1)){
   const r=walkTo(pt);
   assert(r.error<.001,'interrupted walk');
   length+=r.d;
 }
 const stairs=[
   walk(P.p(.981,.791),P.p(8.305,.791)),
   walk(s[6].p(16.014,.791),s[6].p(8.604,.791)),
   walk(N.p(7.701,.798),N.p(1.171,.798)),
   walk(N.p(7.701,.798),N.p(14.217,.798))
 ];
 const shelter=walk(Y.p(4.292,.135),Y.p(-4.242,.135));
 const court=walk(N.p(2.073,12.589),N.p(2.073,2.389));
 const front=walk(F.p(19.24,12.035),F.p(19.24,-7.821));
 const along=walk([186.5,272.81],[298.74,198.39]);
 assert(length>272.94&&length<272.945);
 for(const r of stairs)assert(r.error<.001&&abs(r.h-3.796)<.001&&r.max<.059);
 assert(shelter.d>7.44&&shelter.d<7.64&&abs(shelter.h-.099)<1e-6,'stop at the real rear wall of the shelter');
 assert(court.error<.001&&front.error<.001&&along.error<.001);
 const wall=walk(F.p(5.117,1.684),F.p(5.117,-2.619));
 assert(wall.d>1.316&&wall.d<1.375,'window is not an indoor route');
 const fence=walk(F.p(35.344,12.172),F.p(35.344,7.011));
 assert(fence.d>2.16&&fence.d<2.343,'the fence stops the walker');
 results.push({relief,length,tris,batches,stairs:stairs.map(o=>o.h),shelter:shelter.d,wall:wall.d,
   fenceStop:fence.d,keyboard:hits[2][1]});
}
console.log(JSON.stringify(results));
