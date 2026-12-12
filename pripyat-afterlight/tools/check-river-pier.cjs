'use strict';
// WebGL-free integration test: the city terrain and its real water parcel,
// cafe, river terminal, independent landing and Walker in both height modes.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
globalThis.window=globalThis;
globalThis.document={createElement:()=>({getContext:()=>({translate(){},scale(){},fillText(){},measureText:()=>({width:121})})})};
for(const name of ['vendor/three.min.js','pripyat-map.js','geometry.js','elevation-grid.js',
 'terrain.js','walk.js','city.js','river-cafe.js','river-terminal.js','river-pier.js'])
 vm.runInThisContext(fs.readFileSync(path.join(root,name),'utf8'),{filename:name});
const A=-.3175311701536387,C=Math.cos(A),S=Math.sin(A);
const at=(x,z)=>[532.585+C*x+S*z,-214.555-S*x+C*z];
const inv=([x,z])=>[(x-532.585)*C-(z+214.555)*S,(x-532.585)*S+(z+214.555)*C];
const river=PRIPYAT_MAP.areas.find(o=>o.id==='r3490431');
const site=PRIPYAT_MAP.buildings.find(o=>o.landmark==='cafe');
const port=PRIPYAT_MAP.buildings.find(o=>o.id==='w531017927');
const refOutline=[[521.74,-243.77],[525.12,-254.01],[492.50,-264.72],[494.30,-270.17],
                   [554.70,-250.33],[549.53,-234.65]];
const view=[521.66219,-257.32337,506.46279,1.42,-265.1397];
const mat=Object.fromEntries(['civicGrime','rust','metal','civicMasonry','aggregate','wood',
 'shopSoffit','shopBrick','plain','terrazzo','concrete','paving','stone','vitre',
 'contact','rose','tallgrass','earth','trail','road','water'].map(k=>[k,new THREE.MeshBasicMaterial()]));
mat.concrete.normalMap=null;
const check=survey=>{
 globalThis.location={search:survey?'?terrain=survey':''};
 const scene=new THREE.Scene(),w=new Zone.World(scene,mat),ground=w.field;
 const source=JSON.stringify(river.points);
 const submap={...PRIPYAT_MAP,areas:PRIPYAT_MAP.areas.filter(q=>q.id==='r3490431'||
  q.points.some(([x,z])=>x>460&&x<561&&z>-275&&z<-200)),
  roads:PRIPYAT_MAP.roads.filter(q=>q.points.some(([x,z])=>x>460&&x<561&&z>-275&&z<-200))};
 Zone.cityGround(w,submap);
 const waterNode=w.nodes.filter(o=>o.node.name==='terrain:water').map(o=>o.node);
 assert(waterNode.length);
 const mesh=()=>waterNode.map(node=>Buffer.from(node.geometry.attributes.position.array.buffer).toString('base64'));
 const oldWater=mesh();
 ground.stepAt=(x,z)=>Math.abs(x)<.1&&Math.abs(z)<.1?.137:0;
 buildRiverTerminal(w,port);
 const start=w.nodes.length;
 buildRiverCafe(w,site);
 assert(w.riverPier,'No match between mapped bank and deck');
 const {deck,apron,level}=w.riverPier;
 const water=ground.shapes.find(o=>o.kind==='water'&&o.points.length===river.points.length+6);
 assert(water);
 assert.equal(JSON.stringify(river.points),source,'map geometry was modified');
 assert.deepEqual(oldWater,mesh(),'visible water moved');
 assert.equal(ground.stepAt(0,0),.137,'another location lost its floor');
 const planDeviation=Math.max(...deck.map(([x,z],i)=>Math.hypot(x-refOutline[i][0],z-refOutline[i][1])));
 assert(planDeviation<.019);
 const actor=new Zone.Walker(ground,null);
 const near=(x,z,r=.36)=>actor.free(...at(x,z),r);
 const y=(x,z)=>actor.floor(...at(x,z));
 const totals={triangles:0,instances:0,batches:0};
 for(const {node:m} of w.nodes.slice(start)){
  if(m.parent===w.nodes.at(-1).node.parent)continue; // cafe, counted separately
  for(const key of ['position','normal','uv'])assert(m.geometry.attributes[key].array.every(Number.isFinite));
  if(m.isInstancedMesh){
   assert(m.instanceMatrix.array.every(Number.isFinite));assert(m.instanceColor.array.every(Number.isFinite));
   totals.instances+=m.count;
   if(m.name==='detail:pierEnamel')totals.tubularSections=m.count;
  }
  totals.batches++;totals.triangles+=(m.isInstancedMesh?m.count:1)*(m.geometry.index?.count||m.geometry.attributes.position.count)/3;
 }
 assert.equal(totals.tubularSections,83);
 assert(totals.triangles<140000);
 assert(near(-31.799,-35.9025,.51));assert(actor.go({view}));
 assert(Math.hypot(actor.x-view[0],actor.z-view[1])<.001);
 const routes={};
 function route(name,...points){
  let n=0,maxChange=0,prior;
  for(let i=1;i<points.length;i++){
   const [x0,z0]=points[i-1],[x1,z1]=points[i],N=1+Math.ceil(Math.hypot(x1-x0,z1-z0)/.048);
   for(let j=0;j<=N;j++){
    const x=x0+(x1-x0)*j/N,z=z0+(z1-z0)*j/N;
    assert(near(x,z),'Blocked '+name+' at '+[x,z]);
    const v=y(x,z);
    if(prior!=null)maxChange=Math.max(maxChange,Math.abs(v-prior));
    if(z<=-28.2)assert(Math.abs(v-level)<.001,'deck not level at '+[x,z]);
    prior=v;n++;
   }
  }
  assert(maxChange<.215,name+' abrupt level change '+maxChange);
  routes[name]={n,maxChange};
 }
 route('galleryToPier',[-11.14,0],[-14.41,0],[-14.41,-18],[-14.36,-22.95],[-14.35,-24.375],[-14.35,-31.6],[-14.35,-38.7]);
 route('westArm',[-14.35,-38.7],[-23.73,-37.22],[-52.99,-37.22],[-52.99,-39.62],[-46,-39.62],[-31.799,-35.9025]);
 route('eastGate',[-14.35,-38.7],[-14.35,-39.9],[8.95,-39.90],[8.95,-25.13],[-14.35,-25.13]);
 route('notch',[-14.35,-25.13],[-18.72,-25.13],[-18.72,-36.11],[-52.96,-36.11]);
 let grid=0,wetOutside=0,freedInside=0,railSamples=0;
 // Test both sides of the actual waterline and all the way around the
 // submerged notch. Nothing outside the platform may acquire walkable water.
 for(let i=0;i<384;i++)for(let j=0;j<105;j++){
  const p=at(-56.731+.18*i,-43.127+.19*j);
  const old=Zone.pointIn(...p,river.points),on=Zone.pointIn(...p,deck),wet=Zone.pointIn(...p,water.points);
  assert.equal(wet,old&&!on,'bad water mask at '+p);
  if(old&&!on){
   assert(!actor.free(...p,.32),'can walk on open water '+p);
   wetOutside++;
  }
  if(old&&on&&actor.free(...p,.36)){
   assert.equal(ground.ground(...p),'paving');freedInside++;
  }
  grid++;
 }
 assert(freedInside>10600&&wetOutside>10000);
 function rail(x,z,u,v,count,outer=false){
  for(let i=0;i<count;i++){
   const t=(i+.5)/count,a=x+(u-x)*t,b=z+(v-z)*t;
   // At the openings the 1 cm probe can approach the slab edge. The
   // player's full radius must still stay safely over the deck.
   const gap=outer&&[6,7,33].includes(i);
   assert.equal(near(a,b,.01),gap,'rail barrier drift '+[a,b,i]);
   assert(!near(a,b,.32),'gate opens onto the river '+[a,b]);
   railSamples++;
  }
 }
 rail(-53.62,-40.763,9.72,-40.763,43,true);
 rail(9.72,-40.763,9.72,-24.505,11);
 rail(-53.62,-35.264,-19.299,-35.264,23);
 rail(-19.299,-35.264,-19.299,-24.504,7);
 // Actual walking integration at maximum speed, including the open gate.
 for(const x of [-43.25,-4.27,1.346]){
  const [a,b]=at(x,-39.06);
  actor.x=a;actor.z=b;actor.yaw=A;actor.held.clear();actor.held.add('KeyW');actor.held.add('ShiftLeft');
  actor.walk(.36);
  const [u,v]=inv([actor.x,actor.z]);
  assert(v>-40.58&&v<-39.69&&near(u,v,.319),'walker crossed an open edge');
 }
 return {level,totals,planDeviation,routes,water:{grid,wetOutside,freedInside,railSamples,
  oldVertices:river.points.length,collisionVertices:water.points.length,identicalWaterMesh:true}};
};
const flat=check(false),survey=check(true);
assert.deepEqual(flat.water,survey.water);
assert.deepEqual(flat.totals,survey.totals);
// A. Gavrilenko 2019-05-19, 16:09:35. Posts, panel edges and paving;
// same landmarks used for fitting, not an independent accuracy measure.
const marks=[],dz=-40.763,pitchM=63.34/43;
for(const [i,u,v] of [[0,424,603],[1,474,606],[2,525,610],[3,578,619],[4,650,624],[5,736,632],[6,826,645],[8,1116,690],[9,1317,724],[10,1542,745]])
 marks.push([-53.62+i*pitchM,1.012,dz,u,v]);
for(const [i,u,v] of [[0,424,754],[6,826,864],[8,1116,957],[9,1317,1027]])
 marks.push([-53.62+i*pitchM,0,dz,u,v]);
for(const [i,u,v] of [[0,458,634],[3,623,669],[4,702,683],[5,788,698],[8,1244,779],[9,1435,817]])
 marks.push([-53.62+(i+.5)*pitchM,.85,dz,u,v]);
const [X,Z]=at(-31.7990283,-35.9024913),fov=20.2919509;
const [yaw,pitch,roll]=[70.2409562,-.39566682,-.0523065759].map(n=>n*Math.PI/180);
const camera=new THREE.PerspectiveCamera(fov,1600/1062,.082,2300);
camera.position.set(X,1.69103617,Z);camera.rotation.set(pitch,A+yaw,roll,'YXZ');camera.updateMatrixWorld();
const residuals=marks.map(([u,h,v,px,py])=>{
 const [x,z]=at(u,v);
 const p=new THREE.Vector3(x,h,z).project(camera);
 return Math.hypot((p.x+1)*800-px,(1-p.y)*531-py);
});
const rms=Math.sqrt(residuals.reduce((sum,n)=>sum+n*n,0)/residuals.length);
assert(rms<19,'unexpected projection drift '+rms);
console.log(JSON.stringify({flat,survey,pinhole:{size:[1200,797],fov,
 position:[X,1.69103617+flat.level,Z],yaw:A+yaw,pitch,roll,
 sourceSize:[1600,1062],points:marks.length,rmsSourcePixels:rms,maxSourcePixels:Math.max(...residuals)}},null,2));
