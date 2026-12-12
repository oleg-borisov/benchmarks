'use strict';
// Run with node tools/check-terminal.cjs. No GPU or downloaded photos needed.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
globalThis.window=globalThis;
for(const name of ['vendor/three.min.js','pripyat-map.js','geometry.js','river-terminal.js']){
 vm.runInThisContext(fs.readFileSync(path.join(root,name),'utf8'),{filename:name});
}
const site=PRIPYAT_MAP.buildings.find(o=>o.id==='w531017927');
assert(site,'missing terminal footprint');
const colors=['aggregate','civicGrime','contact','metal','paving','plain','rose','rust',
 'shopSoffit','stone','tallgrass','terrazzo','vitre','wood','concrete'];
const materials=Object.fromEntries(colors.map(k=>[k,new THREE.MeshBasicMaterial()]));
materials.concrete.normalMap=null;
const scene=new THREE.Scene(),w=new Zone.World(scene,materials);
w.field.stepAt=()=>.019;
const oldStep=w.field.stepAt;
buildRiverTerminal(w,site);
assert.equal(oldStep,w.field.stepAt);
const A=-.3175311701536387,C=Math.cos(A),S=Math.sin(A);
const at=(x,z)=>[532.585+C*x+S*z,-214.555-S*x+C*z];
const inv=([x,z])=>[(x-532.585)*C-(z+214.555)*S,(x-532.585)*S+(z+214.555)*C];
const near=(x,z,r=.36)=>w.field.free(...at(x,z),r);
const expected=[[-54.59,-12.09],[-56.79,-12.09],[-56.8,-8.89],[-64.39,-8.9],
 [-64.4,2.92],[-42.56,2.92],[-42.56,-2.93],[-48.55,-2.93],[-54.6,-8.89]];
assert.equal(site.points.length,expected.length);
const errors=site.points.map(inv).map(([x,z])=>Math.min(...expected.map(([a,b])=>Math.hypot(x-a,z-b))));
const planDeviation=Math.max(...errors);
assert(planDeviation<.024,'check map datum, orientation or building outline');
const totals={meshBatches:0,triangles:0,instances:0,plantLocations:w.trees.length,
 colliders:w.field.shapes.filter(o=>o.kind==='wall').length};
const boxLocations=[];
for(const {node:m} of w.nodes){
 assert(m.geometry.attributes.position.array.every(Number.isFinite));
 if(m.isInstancedMesh){
  assert(m.instanceMatrix.array.every(Number.isFinite));
  assert(m.instanceColor.array.every(Number.isFinite));totals.instances+=m.count;
  if(m.geometry.type==='BoxGeometry'){
   const t=new THREE.Matrix4();
   for(let j=0;j<m.count;j++){
    m.getMatrixAt(j,t);
    boxLocations.push([t.elements[12],t.elements[13],t.elements[14]]);
   }
  }
 }
 totals.meshBatches++;totals.triangles+=(m.isInstancedMesh?m.count:1)*(m.geometry.index?.count||m.geometry.attributes.position.count)/3;
}
for(const [x,y,z] of [[-52.5,2.2625,1.662],[-51.15,2.2625,1.662],[-45.75,2.2625,1.662],
 [-55.69,6.454,-8.973],[-54.806,11.332,-10.446],[-56.574,11.332,-10.446]]){
 const [a,b]=at(x,z);
 assert(boxLocations.some(([u,v,k])=>Math.hypot(u-a,v-y,k-b)<.002),'missing structural element at '+[x,y,z]);
}
const routes={};
function route(name,...points){
 let n=0;
 for(let i=1;i<points.length;i++){
  const [x0,z0]=points[i-1],[x1,z1]=points[i],N=1+Math.ceil(Math.hypot(x1-x0,z1-z0)/.055);
  for(let j=0;j<=N;j++){
   const x=x0+(x1-x0)*j/N,z=z0+(z1-z0)*j/N;
   assert(near(x,z),'Blocked '+name+' at '+[x,z]);n++;
  }
 }
 routes[name]=n;
}
for(const [x,z] of [[-51.2,.73],[-59.101,.34],[-55.49,-11.33],[-44.78,-.245],[-58.401,6.117]]){
 assert(!near(x,z),'Missing obstruction '+[x,z]);
}
assert(near(-38.939,16.388,.52));assert(near(-42.11,12.88,.52));
route('gallery',[-39.4,0],[-43.51,0],[-43.51,2.99],[-46.02,2.991],[-50.16,2.991]);
route('west',[-41.15,8.02],[-67.17,8.02],[-68.2,2.984],[-68.2,-4],[-66.21,-9.57],[-65.03,-14.5]);
route('river',[-65.03,-14.5],[-49.21,-14.51],[-49.193,-7.21],[-46.3,-4.24],[-41.21,-4.24]);
route('east',[-42.04,-4.24],[-42.04,3.98],[-41.05,7.98]);
// Fit and check use the same picture. This is a reprojection residual for
// hand-selected landmarks, NOT an independent accuracy or depth estimate.
// Reference: Yuri Mikhed, 2008-08-zone-pripyat/IMG_6641.jpg (800 × 533).
const points=[
 [-53.07,.795,1.69,177,432],[-45.75,.795,1.69,485,445],[-53.07,3.73,1.69,178,297],[-45.75,3.73,1.69,482,283],
 [-52.50,.795,1.69,197,433],[-51.15,.795,1.69,246,435],[-49.80,.795,1.69,303,438],[-48.45,.795,1.69,356,440],
 [-47.10,.795,1.69,420,444],[-51.15,2.52,1.69,246,349],[-49.80,2.24,1.69,303,364],[-48.45,2.52,1.69,356,349],
 [-47.10,2.52,1.69,419,347],[-56.79,11.52,-9.60,340,119],[-54.59,11.52,-9.60,393,112],
 [-54.59,11.52,-11.292,412,127],[-54.59,10.23,-9.60,390,149],[-53.29,4.52,3.012,133,252],
 [-45.75,.05,1.69,486,491],[-45.75,.795,.76,507,444],[-44.78,3.75,1.64,526,281],[-44.78,.82,1.64,536,445]
];
const [x,z]=at(-38.939,16.388),fov=33.137834,y=1.622624;
const [yaw,pitch,roll]=[30.273309,8.290749,.922876].map(n=>n*Math.PI/180);
const camera=new THREE.PerspectiveCamera(fov,800/533,.082,2300);
camera.position.set(x,y,z);camera.rotation.set(pitch,A+yaw,roll,'YXZ');camera.updateMatrixWorld();
const residuals=points.map(([u,h,v,px,py])=>{
 const [xx,zz]=at(u,v);
 const p=new THREE.Vector3(xx,h,zz).project(camera);
 return Math.hypot((p.x+1)*400-px,(1-p.y)*266.5-py);
});
const rms=Math.sqrt(residuals.reduce((sum,n)=>sum+n*n,0)/residuals.length);
assert(rms<4,'unexpected projection drift '+rms);
console.log(JSON.stringify({totals,routes,mapRoundingMetres:planDeviation,
 pinhole:{size:[800,533],fov,position:[x,y,z],yaw:A+yaw,pitch,roll,points:points.length,rmsPixels:rms,maxPixels:Math.max(...residuals)}},null,2));
