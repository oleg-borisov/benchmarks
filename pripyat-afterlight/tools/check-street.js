'use strict';
// Run "node tools/check-street.js". Regenerate the data table only with --write.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
global.window=global;
const root=path.resolve(__dirname,'..');
for(const n of ['vendor/three.min','geometry','pripyat-map','walk','city','street-forms'])
 vm.runInThisContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),{filename:n+'.js'});
const data=PRIPYAT_MAP,types=mappedStreetLights(data);
const csv=['index,x_east_m,z_south_m,nearest_way,model,arms,model_evidence,archive_chapter,individual_identity_confirmed',
 ...types.map((p,i)=>[i,p.x,p.z,p.rid,p.kind,p.kind==='open-cage'?0:p.pair?2:1,p.evidence,p.source,'no'].join(','))].join('\n')+'\n';
const file=path.join(__dirname,'street-lamps.csv');
if(process.argv.includes('--write'))fs.writeFileSync(file,csv);
else assert.equal(fs.readFileSync(file,'utf8'),csv,'light source register is out of sync');
assert.equal(types.length,54);
assert.deepEqual(types.map(({x,z})=>[x,z]),data.lamps);
assert.deepEqual(types.map(p=>p.kind).slice(0,2),['ORZ-7-1','ORZ-7-1']);
assert.equal(types[25].kind,'SKZPR-500');
assert.equal(types.filter(p=>p.evidence==='city-analogue').length,49);
const results=[];
for(const relief of [false,true]){
 const m={},scene=new THREE.Scene(),f=new Zone.Field(),w=new Zone.World(scene,m,f);
 if(relief)f.elevation=(x,z)=>.4*Math.sin(x*.027)*Math.cos(.016*z);
 for(const key of ['concrete','tile','stone','paint','dark','plain','wood','earth','metal','rust','paving','contact'])
  m[key]=new THREE.MeshStandardMaterial();
 for(const a of data.buildings)f.register(a.points,'wall',a.holes);
 for(const a of data.areas)if(a.type==='water')f.register(a.points,'water',a.holes);
 buildSquareFurniture(w,data);
 let calls=0,seed=211;
 const rng=()=>{calls++;seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 buildStreetLighting(w,data,rng,Zone.streetWidth);w.flush();
 assert.equal(calls,334,'preserve downstream random stream');
 const {lamps,estimated}=w.streetLightAudit;
 assert.equal(lamps.filter(p=>p.built).length,54);
 for(const {x,z} of lamps)assert(!f.free(x,z,.1),'walk-through pole');
 for(const k of ['fountainSouth','fountainNorth']){
  const {x,z}=data.landmarks[k];assert(!f.free(x,z),'walk-through basin');
 }
 assert(!f.free(-46.55,-16.9),'walk-through planting bed');
 for(const [x,z] of [[-22,-19],[-39.24,-16.84],[71.32,37.4],[-247.71,-672.4],[66.21,75.38]])
  assert(f.free(x,z,.43),'view obstructed '+x+' '+z);
 const p=new Zone.Walker(f,new Zone.Field());
 function move(x,z,u,v,count){
  assert(p.go({view:[x,z,u,1.77,v]}));assert(hypot(p.x-x,p.z-z)<.001,'start obstructed');
  p.held.add('KeyW');p.motion=0;
  for(let i=0;i<count;i++){
   p.walk(1/60);
   assert(p.free(p.x,p.z),'collision penetration');
  }
  return hypot(x-p.x,z-p.z);
 }
 function hypot(...a){return Math.hypot(...a)}
 // Walk the full length of the edge seating, then approach it perpendicularly.
 const {x:X,z:Z}=data.landmarks.fountainSouth,{x:A,z:B}=data.landmarks.fountainNorth;
 const c=(A-X)/hypot(A-X,Z-B),s=(Z-B)/hypot(A-X,Z-B);
 const at=(u,v)=>[(X+A)*.5+c*u+s*v,(Z+B)*.5-s*u+c*v];
 assert(move(...at(5.5,2.7),...at(-6,2.7),215)>8,'path along seating blocked');
 const approach=move(...at(0,5),...at(0,-1),140);
 assert(approach>2.7&&approach<3.36,'bench edge does not stop walk '+approach);
 let tris=0;
 for(const {node:n} of w.nodes){
  const g=n.geometry;
  tris+=(g.index?.count||g.attributes.position.count)/3*(n.isInstancedMesh?n.count:1);
  assert(g.attributes.position.array.every(Number.isFinite));
  if(n.isInstancedMesh)assert(n.instanceMatrix.array.every(Number.isFinite));
 }
 assert(tris<200000,'street model budget exceeded');
 results.push({relief,mapped:54,estimated,candidates:calls,triangles:tris,batches:w.nodes.length,benchApproach:approach});
}
console.log(results);
