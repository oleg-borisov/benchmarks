/* node tools/check-hospital-east.cjs. Uses the actual geometry, walker, DSM
   and city file. No network, mocked elevations, or WebGL context required. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
globalThis.window=globalThis;
for(const name of ['vendor/three.min.js','pripyat-map.js','elevation-grid.js','terrain.js','geometry.js','walk.js','hospital-east.js']){
 vm.runInThisContext(fs.readFileSync(path.join(root,name),'utf8'),{filename:name});
}
const itinerary=[[681,-29],[681,-60],[796,-60],[796,-29],[681,-29],[681,-102],[642,-102],[642,-29],[681,-29]];
const ids=['w84141285','w84141660'];
function run(survey){
 const materials={};
 for(const name of ['wood','concrete','metal','glass','vitre','stone','tile','dark','contact','rust','exposed','road','schoolPanel']){
   materials[name]=new THREE.MeshStandardMaterial();
 }
 const w=new Zone.World(new THREE.Scene(),materials),field=w.field,metrics={};
 if(survey)field.elevation=cityElevation;
 const count=()=>Array.from(w.groups.values()).reduce((n,g)=>n+g.colors.length/3,0);
 for(const a of PRIPYAT_MAP.buildings){
   const old=count(),handled=buildHospitalEast(w,a);
   assert.equal(handled,ids.includes(a.id));
   if(!handled){
     if(a.points.some(([x,z])=>x>580&&x<850&&z>-150&&z<100))field.register(a.points,'wall',a.holes);
     continue;
   }
   metrics[a.id]=count()-old;
   const o=Zone.bounds(a.points);
   assert.equal(field.free(o.x,o.z),false);
   assert.equal(field.shapes.filter(p=>p.points===a.points).length,1);
 }
 assert.equal(w.hospitalEastBounds.length,2);
 assert(metrics[ids[0]]>2400&&metrics[ids[1]]>1000);
 // Tests should detect incorrectly aligned or floating porch collisions.
 for(const p of [[764.7,-51.2],[718.6,-49.2],[706.4,-47.6],[669.0,-71],[669,-94]]){
   assert(!field.free(...p,.19),'unprotected structure at '+p);
 }
 let panes=0;
 for(const g of w.groups.values()){
  assert(g.matrices.every(Number.isFinite));
  assert.equal(g.matrices.length*3,g.colors.length*16);
  if(g.material==='vitre')panes+=g.colors.length/3;
  for(let i=0;i<g.matrices.length;i+=16){
    for(let k=0;k<3;k++){
      const n=i+k*4,m=g.matrices;
      assert(Math.hypot(m[n],m[n+1],m[n+2])>.002);
    }
  }
 }
 assert(panes>510);
 const roofLevels=new Set();
 for(const g of w.tri.values())for(let j=1;j<g.vertices.length;j+=3)roofLevels.add(g.vertices[j].toFixed(5));
 assert.equal(roofLevels.size,2,'one level roof per building');
 w.flush();
 const walker=new Zone.Walker(field,field);
 assert(walker.go({view:[...itinerary[0],681,2,-40]}));
 walker.motion=0;walker.held.add('KeyW');
 let distance=0;
 for(const [x,z] of itinerary.slice(1)){
   const dx=x-walker.x,dz=z-walker.z,len=Math.hypot(dx,dz),steps=Math.ceil(len/.1);
   walker.yaw=Math.atan2(-dx,-dz);
   for(let i=0;i<steps;i++){
     walker.walk(len/steps/2.9);
     assert(walker.free(walker.x,walker.z)&&Number.isFinite(walker.y));
   }
   assert(Math.hypot(walker.x-x,walker.z-z)<.001,'walk blocked: '+[x,z,walker.x,walker.z]);
   distance+=len;
 }
 console.log(survey?'survey':'flat',metrics,{panes,trees:w.trees.length,roofLevels:[...roofLevels],metres:Math.round(distance)});
 // Only the ground-to-slab risers may change with terrain.
 return {panes,trees:w.trees.length,counts:[...w.nodes].filter(n=>!/concrete|stone/.test(n.node.name)).map(n=>n.node.count)};
}
assert.deepEqual(run(false),run(true));
