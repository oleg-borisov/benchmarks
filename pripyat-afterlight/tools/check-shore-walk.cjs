'use strict';
// No WebGL. Use the scripts in their actual page order, the whole city,
// every mapped collision registered by its builders, both terrain modes
// and actual Walker input. Only canvases, textures and shaders are dummies.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
if(!process.argv.includes('--one')){
 const run=mode=>JSON.parse(require('node:child_process').execFileSync(process.execPath,[__filename,'--one',mode],{encoding:'utf8'}));
 const flat=run('flat'),survey=run('survey');
 assert.deepEqual(flat.model,survey.model);
 assert.deepEqual(flat.routes.map(r=>r.frames),survey.routes.map(r=>r.frames));
 console.log(JSON.stringify({flat,survey},null,2));
 return;
}
const abs=Math.abs;
const survey=process.argv.includes('survey');
globalThis.window=globalThis;
globalThis.location={search:survey?'?terrain=survey':''};
const ctx=new Proxy({measureText:()=>({width:121}),getImageData:()=>({data:new Uint8Array(256*256*4).fill(127)})},
 {get:(t,k)=>t[k]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const scripts=[...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
assert(scripts.includes('walk.js')&&scripts.includes('shore-walk.js'));
for(const name of scripts.slice(0,scripts.indexOf('walk.js')+1))
 vm.runInThisContext(read(name),{filename:name});
THREE.TextureLoader.prototype.load=()=>new THREE.Texture();
const mat=new Proxy({}, {get(t,k){
 if(k in t)return t[k];
 const m=new THREE.MeshStandardMaterial({map:new THREE.Texture(),normalMap:new THREE.Texture()});
 if(k==='chips')m.userData.heights=new Uint8Array(256*256*4).fill(127);
 return t[k]=m;
}});
const w=new Zone.World(new THREE.Scene(),mat),f=w.field;
Zone.cityGround(w,PRIPYAT_MAP);
Zone.town(w,PRIPYAT_MAP);
Zone.furniture(w,PRIPYAT_MAP);
Zone.vegetation(w,PRIPYAT_MAP);
assert.equal(!!f.elevation,survey);
const start=w.nodes.length,last=f.shapes.length,step=f.stepAt,trees=w.trees.length;
const river=()=>JSON.stringify([w.riverPier,f.shapes.filter(o=>o.kind==='water')]);
const water=river();
buildShoreWalk(w,PRIPYAT_MAP);
buildShoreWalk(w,PRIPYAT_MAP); // idempotent
const added=f.shapes.slice(last),nodes=w.nodes.slice(start);
assert.equal(added.length,4);assert(added.every(o=>o.kind==='wall'));
assert.equal(water,river());assert.equal(step,f.stepAt);assert.equal(trees,w.trees.length);
const {wall,raw,chain,stones,slabs,clumps}=w.shoreWalk;
const length=p=>p.slice(1).reduce((s,a,i)=>s+Zone.dist(...a,...p[i]),0);
assert.deepEqual(raw,[[521.64,-229.14],[495.15,-237.84],[491.30,-244.66],[470.17,-251.33],[468.20,-245.32]]);
assert.deepEqual(raw.slice(1),wall.slice(1));
assert(abs(chain-62.298)<.002&&abs(length(raw)-64.20)<.03);
assert.equal(stones,522);assert.equal(slabs,476);
const actor=new Zone.Walker(f,null);actor.motion=0;

let barrierChecks=0,triangles=0;
for(let i=1;i<wall.length;i++){
 const a=wall[i-1],b=wall[i],n=Math.ceil(Zone.dist(...a,...b)/.047);
 for(let j=0;j<=n;j++){
  const p=a.map((v,k)=>v+(b[k]-v)*j/n);
  assert(!actor.free(...p,.025),'unblocked wall seam at '+p);
  barrierChecks++;
 }
}
for(const {node:m} of nodes){
 const g=m.geometry;
 for(const key of ['position','normal','uv','color'])assert(g.attributes[key].array.every(Number.isFinite));
 triangles+=g.attributes.position.count/3;
}
assert(triangles>=50000&&triangles<80000);
const A=-.3175311701536387,C=Math.cos(A),S=Math.sin(A);
const at=(x,z)=>[532.585+C*x+S*z,-214.555-S*x+C*z];
const project=points=>points.map(p=>at(...p));
const street=PRIPYAT_MAP.roads.find(o=>o.id==='w906157765');
const trail=PRIPYAT_MAP.roads.find(o=>o.id==='w279475358');
assert.deepEqual(street.points.at(-1),trail.points.at(-1));
// Walk just east of the bench at [518,-198] within the 1.55 m trace.
const paths={
 streetToPier:[...street.points.slice(-4),trail.points[2],[520.64,-196.57],[518.42,-200.31],trail.points[1],trail.points[0],
  ...project([[-20.71,6.14],[-22.23,4.35],[-22.23,.04],[-14.39,.04],[-14.39,-18.54],[-14.39,-37.72]])],
 westLoop:project([[-20.71,6.14],[-22.23,4.35],[-22.23,.04],[-22.23,-4.24],[-20.14,-8.89],[-40.88,-8.89],[-44.21,-9.41],
  [-49.32,-14.53],[-65.03,-14.5],[-67.87,-13.93],[-67.58,-8.34],[-67.63,-3.76],[-68.2,2.984],[-67.17,8.02],[-41.15,8.02],[-22.23,6.49],[-20.71,6.14]]),
 gallery:project([[-22.23,.04],[-39.4,0],[-43.51,0],[-43.51,2.99],[-46.02,2.991],[-50.16,2.991]])
};
const views={wall:[515.02083,-229.71688,490.05768,1.52,-235.6895],
 apron:[511.521,-212.27781,494.4432,1.05,-223.09041],trail:[522.59,-192.77,511.7,1.09,-211.74]};
for(const view of Object.values(views)){
 assert(actor.go({view}));
 assert(Zone.dist(actor.x,actor.z,view[0],view[1])<.001,'camera relocated');
}
const routes=[];
for(const [name,path] of Object.entries(paths)){
 const first=path[0];
 actor.clear();[actor.x,actor.z]=first;
 actor.y=1.77+actor.floor(...first);actor.held.add('KeyW');
 let frames=0,steps=0,maxFloor=0,maxEye=0,probes=0,maxError=0;
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],L=Zone.dist(x,z,u,v);
  const framesAt60=Math.ceil(L*60/2.9),N=Math.ceil(L/.045);
  actor.yaw=Math.atan2(x-u,z-v);
  for(let j=0;j<=N;j++){
   const a=x+(u-x)*j/N,b=z+(v-z)*j/N;probes++;
   assert(actor.free(a,b,.49),name+' narrow clearance at '+[a,b]);
  }
  for(let j=0;j<framesAt60;j++){
   const y=actor.floor(actor.x,actor.z),eye=actor.y;
   actor.walk((L/2.9)/framesAt60);
   const rise=abs(actor.floor(actor.x,actor.z)-y);
   if(rise>.10)steps++;
   maxFloor=Math.max(maxFloor,rise);maxEye=Math.max(maxEye,abs(actor.y-eye));
   const err=Zone.dist(actor.x,actor.z,x+(u-x)*(j+1)/framesAt60,z+(v-z)*(j+1)/framesAt60);
   maxError=Math.max(maxError,err);frames++;
   assert(err<.00001,name+' blocked at '+[actor.x,actor.z]);
  }
 }
 assert(maxFloor<.215&&maxEye<.052,name+' abrupt floor or eye change');
 if(name==='streetToPier'){
  assert(steps>=15);assert(abs(actor.floor(actor.x,actor.z)-w.riverPier.level)<.001);
 }
 routes.push({name,metres:length(path),frames,probes,steps,maxFloor,maxEye,maxError});
}
// A running person cannot tunnel through the 80 cm wall; both edges
// of the original compressed stair flight still stop the Walker.
for(const [u,v] of [[-25,-8.93],[-38,-8.93],[-50,-14.12],[-59,-14.08]]){
 actor.clear();[actor.x,actor.z]=at(u,v);
 assert(actor.free(actor.x,actor.z));
 actor.held.add('KeyW');actor.held.add('ShiftLeft');actor.yaw=A;
 actor.walk(.36);
 const localZ=(actor.x-532.585)*S+(actor.z+214.555)*C;
 assert(localZ>(u>-44?-10.31:-15.45),'clipped across stone wall');
}
for(const z of [-17,-14,-11])for(const x of [-16.79,-11.99])assert(!actor.free(...at(x,z),.12));
// Check the actual triangle heights as well as actor.floor. Sampling the
// DEM alone misses coarse underlay triangles that can hide part of a path.
function surfaces(source,select){
 const all=[];
 for(const {node:m} of source){
  if(m.isInstancedMesh||!select(m))continue;
  const p=m.geometry.attributes.position.array;
  for(let i=0;i<p.length;i+=9){
   const x=p[i],z=p[i+2],u=p[i+3],v=p[i+5],a=p[i+6],b=p[i+8];
   const x1=Math.min(x,u,a),x2=Math.max(x,u,a),z1=Math.min(z,v,b),z2=Math.max(z,v,b);
   if(x1>537||x2<509||z1> -154||z2< -213)continue;
   const D=(v-b)*(x-a)+(a-u)*(z-b);
   if(abs(D)<1e-8)continue;
   all.push((X,Z)=>{
    if(X<x1||X>x2||Z<z1||Z>z2)return -Infinity;
    const k=((v-b)*(X-a)+(a-u)*(Z-b))/D,l=((b-z)*(X-a)+(x-a)*(Z-b))/D;
    if(k<0||l<0||k+l>1)return -Infinity;
    return k*p[i+1]+l*p[i+4]+(1-k-l)*p[i+7];
   });
  }
 }
 return (x,z)=>{let y=-Infinity;for(const evalY of all)y=Math.max(y,evalY(x,z));return y};
}
const oldWorld=new Zone.World(new THREE.Scene(),mat);
const gradeRule=window.cityGradeDetail;
window.cityGradeDetail=undefined;
Zone.cityGround(oldWorld,PRIPYAT_MAP);
window.cityGradeDetail=gradeRule;
const terra=m=>m.name.startsWith('terrain:');
const prior=surfaces(oldWorld.nodes,terra),now=surfaces(w.nodes,terra);
const ribbon=surfaces(nodes,m=>m.name==='detail:trail'||m.name==='detail:earth');
const count=world=>world.nodes.reduce((sum,{node:m})=>
 sum+(terra(m)&&!m.isInstancedMesh?m.geometry.attributes.position.count/3:0),0);
const grade={samples:0,underOld:0,underNow:0,minOld:Infinity,minNow:Infinity,
 trianglesAdded:count(w)-count(oldWorld)};
let distance=0;
for(let i=1;i<trail.points.length;i++){
 const [a,b]=trail.points[i-1],[u,v]=trail.points[i],L=Zone.dist(a,b,u,v);
 for(let d=0;d<L;d+=.11){
  if(distance+d<.46||distance+d>47.9)continue;
  for(const s of [-.18,0,.18]){
   const x=a+(u-a)*d/L-(v-b)*s/L,z=b+(v-b)*d/L+(u-a)*s/L;
   const y=ribbon(x,z),g=now(x,z),h=prior(x,z);
   assert([y,g,h].every(Number.isFinite));
   grade.samples++;grade.underOld+=+(y<h);grade.underNow+=+(y<g);
   grade.minOld=Math.min(grade.minOld,y-h);grade.minNow=Math.min(grade.minNow,y-g);
  }
 }
 distance+=L;
}
assert(grade.minNow>.01&&grade.underNow===0,'terrain covers the path');
assert(grade.trianglesAdded<=2000);
if(!survey)assert.equal(grade.trianglesAdded,0);
console.log(JSON.stringify({model:{stones,slabs,clumps,triangles,batches:nodes.length,chain,barrierChecks},
 city:{trees,shapesBefore:last,mapLength:length(raw),pierLevel:w.riverPier.level,waterAndPierUnchanged:true},routes,views,grade}));
