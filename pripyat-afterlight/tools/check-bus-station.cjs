'use strict';
// Node-only structural/survey/route/photo-projection regression. All distances in metres.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
globalThis.window=globalThis;
for(const name of ['vendor/three.min.js','pripyat-map.js','geometry.js','elevation-grid.js',
                    'terrain.js','walk.js','bus-station.js'])
 vm.runInThisContext(fs.readFileSync(path.join(root,name),'utf8'),{filename:name});
const site=PRIPYAT_MAP.buildings.find(o=>o.id==='w84141949');
assert(site,'missing bus station footprint');
const colors=['aggregate','civicGrime','contact','metal','paving','rust','shopSoffit',
 'stone','terrazzo','vitre','wood','concrete','road','earth','trail','water'];
const materials=Object.fromEntries(colors.map(k=>[k,new THREE.MeshBasicMaterial()]));
materials.concrete.normalMap=null;
const A=-.9864864151732025,C=Math.cos(A),S=Math.sin(A);
const at=(x,z)=>[603.23+C*x+S*z,540.25-S*x+C*z];
const inv=([x,z])=>[(x-603.23)*C-(z-540.25)*S,(x-603.23)*S+(z-540.25)*C];
const expected=[[38.33,-17.13],[7.95,-17.13],[7.95,-6.46],[0,-6.46],[0,0],[38.33,0]];
assert.equal(site.points.length,expected.length);
const errors=site.points.map(inv).map(([x,z])=>Math.min(...expected.map(([a,b])=>Math.hypot(x-a,z-b))));
const planDeviation=Math.max(...errors);
assert(planDeviation<.028,'check map datum, orientation or building outline');
const play=PRIPYAT_MAP.areas.find(o=>o.id==='w279280539');
assert(play&&play.type==='playground');
const tour=[[-2.87,9.42],[-2.87,5.61],[2.415,5.61],[2.415,.136],[3.681,0],[3.681,-3.546],[6.975,-3.546]];
function check(survey){
 const w=new Zone.World(new THREE.Scene(),materials);
 if(survey)w.field.elevation=cityElevation;
 const datum=w.field.groundY(...at(19.2,-5.25));
 w.field.stepAt=()=>.019;
 const oldStep=w.field.stepAt;
 buildBusStation(w,site);
 assert.equal(oldStep,w.field.stepAt);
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
 const bay=(i)=>[7.95+i*1.519,(.795+4.66+.025)/2,-1.95+(.745/3.865)*(3.865+.025)/2+.092];
 for(const [x,y,z] of [[.93,1.409,-1.42],[6.45,1.409,-5.532],[39.91,1.409,-5.092],
       [23.14,5.258,1.763],...Array.from({length:21},(_,i)=>bay(i))]){
  const [a,b]=at(x,z);
  assert(boxes.some(([u,v,k])=>Math.hypot(u-a,v-y,k-b)<.002),'missing structural element at '+[x,y,z]);
 }
 for(const [x,z] of [[.93,-1.42],[6.45,-5.532],[39.91,-2.625],[8.95,-3.546],[31,-5],[36,-11],[13.2,-1.995]])
  assert(!near(x,z),'Missing obstruction '+[x,z]);
 const routes={};
 function route(name,...points){
  let n=0;
  for(let i=1;i<points.length;i++){
   const [x0,z0]=points[i-1],[x1,z1]=points[i],N=1+Math.ceil(Math.hypot(x1-x0,z1-z0)/.055);
   for(let j=0;j<=N;j++){
    const x=x0+(x1-x0)*j/N,z=z0+(z1-z0)*j/N;
    assert(near(x,z),'Blocked '+name+' at '+[x,z]);
    assert(Math.abs(w.field.groundY(...at(x,z))-datum)<.02,'tilted forecourt '+name);
    n++;
   }
  }
  routes[name]=n;
 }
 route('linkToDoor',...tour);
 route('lettering',[6.975,-3.546],[7.12,-4.768],[7.12,-5.98],[6.92,-6.536]);
 route('northwestCanopy',[3.681,0],[3.681,-7.12],[2.782,-7.12],[-.384,-7.12],[-.384,0],[3.681,0]);
 route('southwestApron',[3.681,0],[7.474,-.368],[38.963,-.408],[39.12,-4.188]);
 assert(near(-1.12074336,9.34747031,.51));assert(near(-2.87,9.42,.51));
 const heights=site.points.map(([x,z])=>w.field.groundY(x,z));
 assert(Math.max(...heights)-Math.min(...heights)<.02,'site not level');
 let maxGrade=0;
 for(let z=9;z<80;z+=.5){
  const h=t=>w.field.groundY(...at(15,t));
  maxGrade=Math.max(maxGrade,Math.abs(h(z+.5)-h(z))*2);
 }
 if(survey){
  assert(Math.abs(datum-4.2)<.04);
  assert(cityElevation(...at(15,80))<datum-1.6,'pad extended into distance');
  assert(maxGrade<.085,'sharp grade at transition');
 }
 return {totals,routes,datum,maxGrade};
}
// Hand-matched 500x375 image: Lanz77, WMID1768067972288. These anchors
// constrained the fit; the residual is NOT an independent accuracy measure.
const points=[
 [7.83,5.86,1.79,227,23],[7.83,5.24,1.79,227,46],
 [7.95,3.075,0,185,134],[7.95,2.715,0,185,146],
 [7.95,.128,-1.89,149,232],[38.33,.128,-1.89,423,207]
];
for(const [i,u,v] of [[3,233,208],[4,258,206],[5,277,204],[6,294,204],[7,310,203],[8,324,202],
 [9,338,201],[10,350,201],[11,361,200],[13,380,199],[14,388,198],[16,405,197],[18,417,197]])
 points.push([7.95+i*1.519,.795,-1.95,u,v]);
for(const [i,u,v] of [[3,254,96],[4,273,102],[5,293,108],[6,311,111],[7,326,116],[8,340,121],[9,351,124]])
 points.push([7.95+i*1.519,4.995,-1.205,u,v]);
const [x,z]=at(-1.12074336,9.34747031),fov=45.2409438,y=1.66334909;
const [yaw,pitch,roll]=[-52.4395172,-.41991208,.71413537].map(n=>n*Math.PI/180);
const camera=new THREE.PerspectiveCamera(fov,4/3,.082,2300);
camera.position.set(x,y,z);camera.rotation.set(pitch,A+yaw,roll,'YXZ');camera.updateMatrixWorld();
const residuals=points.map(([u,h,v,px,py])=>{
 const [xx,zz]=at(u,v);
 const p=new THREE.Vector3(xx,h,zz).project(camera);
 return Math.hypot((p.x+1)*250-px,(1-p.y)*187.5-py);
});
const rms=Math.sqrt(residuals.reduce((sum,n)=>sum+n*n,0)/residuals.length);
assert(rms<3.0,'unexpected projection drift '+rms);
const flat=check(false),survey=check(true);
// World.parcel adaptively bisects long paving edges over the terrain grid.
assert.deepEqual(flat.routes,survey.routes);
assert.equal(flat.totals.instances,survey.totals.instances);
assert.equal(flat.totals.colliders,survey.totals.colliders);
assert(survey.totals.triangles-flat.totals.triangles===8,'paving refinement');
console.log(JSON.stringify({flat,survey,mapRoundingMetres:planDeviation,
 pinhole:{size:[1000,750],fov,position:[x,y,z],yaw:A+yaw,pitch,roll,
  sourceSize:[500,375],points:points.length,rmsSourcePixels:rms,maxSourcePixels:Math.max(...residuals)}},null,2));
