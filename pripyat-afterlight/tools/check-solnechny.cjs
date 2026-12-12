/* node tools/check-solnechny.cjs. Run with the map, the real two terrain modes
   and the walking controller. No browser, renderer or network required. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
globalThis.window=globalThis;
for(const name of ['vendor/three.min.js','pripyat-map.js','elevation-grid.js','terrain.js','geometry.js','walk.js','solnechny.js']){
 vm.runInThisContext(fs.readFileSync(path.join(root,name),'utf8'),{filename:name});
}
const itinerary=[[1075,-127],[1075,-155],[1075,-150],[1081,-143],[1096,-132],[1131,-132],
 [1131,-208],[1027,-208],[1027,-127],[1075,-127],[1027,-127],[1011,-157],
 [988,-157],[988,-168],[988,-157],[1011,-157],[1011,-200],[975.3,-200],[975.3,-168],[973,-168],[973,-157],[988,-157]];
const cameras=[[1075,-127,1069,6.42,-159],[1075,-146,1080,3.54,-158],[1074,-154,1062,3.7,-159],
               [988,-154,988,4.17,-175],[1003,-158,996,4.34,-177]];
const ids=['w508438413','w776574365'];
function run(survey){
 const materials={};
 for(const name of ['wood','concrete','metal','glass','vitre','stone','tile','dark','contact','rust','exposed','road','schoolPanel']){
   materials[name]=new THREE.MeshStandardMaterial();
 }
 const w=new Zone.World(new THREE.Scene(),materials),field=w.field,metrics={};
 if(survey)field.elevation=cityElevation;
 const count=()=>Array.from(w.groups.values()).reduce((n,g)=>n+g.colors.length/3,0);
 let footprint=0;
 for(const a of PRIPYAT_MAP.buildings){
   const old=count(),handled=buildSolnechny(w,a);
   assert.equal(handled,ids.includes(a.id));
   if(!handled){
     if(a.points.some(([x,z])=>x>910&&x<1199&&z>-270&&z<-65))field.register(a.points,'wall',a.holes);
     continue;
   }
   metrics[a.id]=count()-old;
   const o=Zone.bounds(a.points);
   assert.equal(field.free(o.x,o.z),false);
   assert.equal(field.shapes.filter(p=>p.points===a.points).length,1);
   const p=a.points;
   footprint+=Math.abs(p.reduce((s,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return s+x*v-z*u},0))/2;
 }
 assert.equal(w.sanatoriumBounds.length,2);
 assert(metrics[ids[0]]>3100&&metrics[ids[1]]>550);
 for(const p of [[1071.93,-138.56],[1065.22,-135.97],[1080.85,-152.42],[988.1,-172.46],[989.72,-162.68]]){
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
 assert(panes>570);
 const roofLevels=new Set();let cover=0;
 for(const g of w.tri.values())for(let j=0;j<g.vertices.length;j+=9){
  const [x,y,z,u,s,v,a,h,b]=g.vertices.slice(j,j+9);
  if(y<4)continue; // exclude the ground-level paving
  assert(y===s&&y===h,'tilted roof');
  roofLevels.add(y.toFixed(5));
  cover+=Math.abs((u-x)*(b-z)-(a-x)*(v-z))/2;
 }
 assert.equal(roofLevels.size,3,'main block, lower wing, and separate hotel');
 assert(Math.abs(footprint-cover)<1e-5,'two roof rings must partition the outline exactly');
 w.flush();
 const walker=new Zone.Walker(field,field);
 for(const view of cameras){
  assert(walker.go({view}));
  assert(walker.x===view[0]&&walker.z===view[1],'displaced camera at '+view);
 }
 assert(walker.go({view:[...itinerary[0],1075,2,-150]}));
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
 console.log(survey?'survey':'flat',metrics,{panes,trees:w.trees.length,roofLevels:[...roofLevels],roofArea:cover,metres:Math.round(distance)});
 return {panes,trees:w.trees.length,counts:[...w.nodes].filter(n=>!/concrete|stone|road/.test(n.node.name)).map(n=>n.node.count)};
}
assert.deepEqual(run(false),run(true));

