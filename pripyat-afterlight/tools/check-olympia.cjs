'use strict';
// Node-only structural/survey/route/photo-projection regression. All distances in metres.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
globalThis.window=globalThis;
for(const name of ['vendor/three.min.js','pripyat-map.js','geometry.js','elevation-grid.js',
                    'terrain.js','walk.js','olympia.js'])
 vm.runInThisContext(fs.readFileSync(path.join(root,name),'utf8'),{filename:name});
const site=PRIPYAT_MAP.buildings.find(o=>o.id==='w84141584');
assert(site,'missing Olympia footprint');
const colors=['civicMasonry','plaster','plain','aggregate','civicGrime','contact','metal','paving','rust','shopSoffit',
 'stone','terrazzo','vitre','wood','concrete','road','earth','trail','water'];
const materials=Object.fromEntries(colors.map(k=>[k,new THREE.MeshBasicMaterial()]));
materials.concrete.normalMap=null;
const A=.6621448092701101,C=Math.cos(A),S=Math.sin(A);
const at=(x,z)=>[-180.5+C*x+S*z,-293.97-S*x+C*z];
const inv=([x,z])=>[(x+180.5)*C-(z+293.97)*S,(x+180.5)*S+(z+293.97)*C];
const expected=[[6,-21.54],[6,-26.55],[30.47,-26.55],[30.47,-19.39],[46.81,-19.39],[46.81,.74],
 [29.88,.74],[29.88,-5.31],[15.12,-5.31],[15.12,0],[0,0],[0,-21.54]];
assert.equal(site.points.length,expected.length);
const errors=site.points.map(inv).map(([x,z])=>Math.min(...expected.map(([a,b])=>Math.hypot(x-a,z-b))));
const planDeviation=Math.max(...errors);
assert(planDeviation<.062,'check map datum, orientation or building outline');
function check(survey){
 const w=new Zone.World(new THREE.Scene(),materials);
 if(survey)w.field.elevation=cityElevation;
 const datum=w.field.groundY(...at(23.4,-13));
 w.field.stepAt=()=>.019;
 const oldStep=w.field.stepAt;
 buildOlympia(w,site);
 assert.equal(oldStep(0,0),w.field.stepAt(0,0));
 const actor=new Zone.Walker(w.field,null);
 const near=(x,z,r=.36)=>actor.free(...at(x,z),r);
 const totals={meshBatches:0,triangles:0,instances:0,plantLocations:w.trees.length,
  colliders:w.field.shapes.filter(o=>o.kind==='wall').length};
 const boxes=[];
 for(const {node:m} of w.nodes){
  for(const key of ['position','normal','uv'])
   assert(m.geometry.attributes[key].array.every(Number.isFinite));
  if(m.isInstancedMesh){
   assert(m.instanceMatrix.array.every(Number.isFinite));
   assert(m.instanceColor.array.every(Number.isFinite));totals.instances+=m.count;
   if(m.geometry.type==='BoxGeometry'){
    const t=new THREE.Matrix4();
    for(let j=0;j<m.count;j++){
     m.getMatrixAt(j,t);
     boxes.push([t.elements[12],t.elements[13]-datum,t.elements[14]]);
    }
   }
  }
  totals.meshBatches++;totals.triangles+=(m.isInstancedMesh?m.count:1)*(m.geometry.index?.count||m.geometry.attributes.position.count)/3;
 }
 assert(totals.triangles<120000,'check local rendering budget');
 for(const [x,y,z] of [[11.96,1.924,-26.25],[24.14,1.924,-26.25],[30.32,1.924,-26.25],
   [31.109,1.413,-23.588],[31.109,1.413,-21.534],[40.91,1.439,3.11],
   ...[0,1,2].map(i=>[.736+1.094*i,4.084,-21.644])]){
  const [a,b]=at(x,z);
  assert(boxes.some(([u,v,k])=>Math.hypot(u-a,v-y,k-b)<.002),'missing structural element at '+[x,y,z]);
 }
 for(const [x,z] of [[6.2,-25.5],[1,-10],[2,-22],[23,-19],[30.31,-26.23],[31.25,-21.55],
   [34,-18],[44,-14],[40.91,3.11],[47.33,-6],[49,-17]])assert(!near(x,z),'Blocked area accessible '+[x,z]);
 assert(Math.abs(actor.floor(...at(20,-22))-datum-.313)<1e-4);
 assert(Math.abs(actor.floor(...at(32.16,-22.56))-datum-.162)<1e-4);
 assert(Math.abs(actor.floor(...at(38,-22.56))-datum-.019)<1e-4);
 const routes={};
 function route(name,...points){
  let n=0;
  for(let i=1;i<points.length;i++){
   const [x0,z0]=points[i-1],[x1,z1]=points[i],N=1+Math.ceil(Math.hypot(x1-x0,z1-z0)/.055);
   for(let j=0;j<=N;j++){
    const x=x0+(x1-x0)*j/N,z=z0+(z1-z0)*j/N;
    assert(near(x,z),'Blocked '+name+' at '+[x,z]);
    if(name==='arcade')assert(Math.abs(w.field.groundY(...at(x,z))-datum)<.02,'tilted forecourt '+name);
    n++;
   }
  }
  routes[name]=n;
 }
 route('northApproach',[2.07,-35.13],[8.69,-28.19],[8.69,-26.63]);
 route('arcade',[8.69,-26.63],[8.69,-22.561],[30.47,-22.561],[32.31,-22.561],[37.33,-22.561]);
 route('entrance',[37.33,-22.561],[37.33,-24.29],[31.81,-24.29],[31.81,-27.1],[31.12,-27.1]);
 route('canopy',[37.99,2.01],[45.18,2.01],[45.18,4.02]);
 route('westEnd',[2.07,-35.13],[3.64,-36.47],[4.47,-26.26],[4.47,-22.69]);
 assert(near(3.6406,-36.4666,.51));assert(near(2.07,-35.13,.51));
 const heights=site.points.map(([x,z])=>w.field.groundY(x,z));
 assert(Math.max(...heights)-Math.min(...heights)<.02,'site not level');
 let maxGrade=0;
 for(let z=-70;z<33;z+=.5)for(let x=-30;x<80;x+=.5){
  const h=(u,v)=>w.field.groundY(...at(u,v));
  maxGrade=Math.max(maxGrade,Math.hypot(h(x+.5,z)-h(x,z),h(x,z+.5)-h(x,z))*2);
 }
 if(survey){
  assert(Math.abs(datum-1.41)<.02);
  assert(maxGrade<.085,'sharp grade at transition');
  assert(Math.abs(cityElevation(-115,-215)-.33304)<.002);
 }
 return {totals,routes,datum,maxGrade};
}
// Correspondences used in fitting maxxp78's 1152x768 photo marked 2013.
// RMS measures consistency with the image, NOT independent 3D accuracy.
const points=[];
for(const [i,l,r,u,v,b] of [[0,497,585,161,155,237],[1,392,476,166,163,245],
 [2,293,374,179,174,255],[3,201,274,188,183,262],[4,111,184,199,192,267]]){
 const x=6.011+1.22*i;
 points.push([x,4.968,-26.593,r,v],[x+.986,4.968,-26.593,l,u],[x,4.06,-26.593,r,b]);
}
points.push([6,4.06,-26.55,585,237],[6,3.655,-26.55,585,276],
 [6.54,3.655,-26.55,533,278],[6.54,.61,-26.55,533,566],[6,.16,-26.55,585,611],
 [6,3.53,-21.54,656,337],[0,3.53,-21.54,1086,323],[0,.31,-21.54,1085,543],
 [.98,2.59,-21.54,1014,393],[3.93,2.59,-21.54,808,397]);
for(const [i,l,r,top,bot] of [[0,992,1060,256,309],[1,913,978,260,314],[2,837,900,265,319],
 [3,761,821,269,323],[4,687,747,273,327]]){
 const x=.2905+1.094*i;
 points.push([x,4.494,-21.601,r,top],[x+.891,4.494,-21.601,l,top+3],[x,3.674,-21.601,r,bot]);
}
const [x,z]=at(3.64062347,-36.4666292),fov=43.1018369,y=1.75569144;
const [yaw,pitch,roll]=[194.105877,4.20239415,-.843132912].map(n=>n*Math.PI/180);
const camera=new THREE.PerspectiveCamera(fov,3/2,.082,2300);
camera.position.set(x,y,z);camera.rotation.set(pitch,A+yaw,roll,'YXZ');camera.updateMatrixWorld();
const residuals=points.map(([u,h,v,px,py])=>{
 const [xx,zz]=at(u,v);
 const p=new THREE.Vector3(xx,h,zz).project(camera);
 return Math.hypot((p.x+1)*576-px,(1-p.y)*384-py);
});
const rms=Math.sqrt(residuals.reduce((sum,n)=>sum+n*n,0)/residuals.length);
assert(rms<5.0,'unexpected projection drift '+rms);
const flat=check(false),survey=check(true);
// World.parcel adaptively bisects long paving edges over the terrain grid.
assert.deepEqual(flat.routes,survey.routes);
assert.equal(flat.totals.instances,survey.totals.instances);
assert.equal(flat.totals.colliders,survey.totals.colliders);
assert(survey.totals.triangles-flat.totals.triangles<=12,'paving refinement');
console.log(JSON.stringify({flat,survey,mapRoundingMetres:planDeviation,
 pinhole:{size:[1152,768],fov,position:[x,y,z],yaw:A+yaw,pitch,roll,
  sourceSize:[1152,768],points:points.length,rmsSourcePixels:rms,maxSourcePixels:Math.max(...residuals)}},null,2));
