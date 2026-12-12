/* node tools/check-neurology.cjs — actual three.js geometry, both height
   modes and a continuous walk up one side of the open porch and down the other. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
globalThis.window=globalThis;
for(const name of ['vendor/three.min.js','pripyat-map.js','elevation-grid.js','terrain.js','geometry.js','walk.js','hospital.js','hospital-east.js','neurology.js']){
 vm.runInThisContext(fs.readFileSync(path.join(root,name),'utf8'),{filename:name});
}
const a=PRIPYAT_MAP.buildings.find(o=>o.id==='w84141269'),P=a.points;
const depth=Math.hypot(P[3][0]-P[2][0],P[3][1]-P[2][1]);
const c=(P[3][0]-P[2][0])/depth,s=(P[3][1]-P[2][1])/depth;
const xz=(northToSouth,east)=>[P[2][0]+c*northToSouth+s*east,P[2][1]+s*northToSouth-c*east];

// Empirical fit, not a measured survey. Local [east,south,elevation] from
// ring point 2 in metres. Controls: [east,south,elevation,pixelX,pixelY].
// Pose: [east,south,elevation,yaw,downward pitch,roll,focal length in px].
const controls={
  31:{"centre":[512,282.5],"pose":[-52.491856902,70.019642813,4.179704633,-0.732340724,0.009009536,0.006938649,1283.475399549],"controls":[[0,0,10.48,262,175],[0,0,6.831,258,229],[0,0,4.213,257,269],[0,0,3.463,257,281],[0,0,0.765,258,322],[0,0,0,257,332],[0,14.74016578,10.48,413,164],[0,14.74016578,6.831,411,227],[0,14.74016578,4.213,410,268],[0,14.74016578,3.463,410,282],[0,14.74016578,0.765,409,327],[0,14.74016578,0,409,339],[48.82049569596774,14.74016578,10.48,817,201],[48.82049569596774,14.74016578,6.831,817,242]],"vents":[[449,196],[511,201],[568,206],[621,209],[669,214],[714,216]]},
  16:{"centre":[500,349.5],"pose":[-14.90455868,50.052966664,22.223303366,-0.730194528,0.280606752,-0.029672559,751.433526444],"controls":[[0,0,10.48,53,345],[0,0,6.831,64,405],[0,0,0,84,493],[0,14.74016578,10.48,165,393],[0,14.74016578,6.831,177,464],[0,14.74016578,4.213,183,512],[0,14.74016578,3.463,186,524],[0,14.74016578,0,194,578],[3.22,14.74016578,8.5795,228,409],[32.58,14.74016578,8.5795,566,308]],"vents":[[228,409],[327,380],[405,356],[468,337],[520,322],[566,308]]},
  15:{"centre":[512,359],"pose":[-18.037127184,-19.007962597,2.371540173,0.712039271,-0.106846159,-0.003486706,1271.656241438],"controls":[[0,0,10.48,633,106],[0,0,6.831,635,279],[0,0,4.213,638,406],[0,0,3.463,641,442],[0,0,0.765,645,572],[0,0,0,646,607],[0,14.74016578,10.48,996,209],[0,14.74016578,6.831,999,333],[0,14.74016578,4.213,1001,428],[0,14.74016578,3.463,1003,454],[0,14.74016578,0.765,1003,559],[0,14.74016578,0,1004,582],[5.862,0,3.463,466,453],[0,4.28,3.463,772,448],[0,10.46016578,3.463,920,452]],"vents":[]}
};

for(const [key,{centre,pose,controls:rows,vents}] of Object.entries(controls)){
 const [u,v,h,yaw,pitch,roll,F]=pose;
 const C=Math.cos(yaw),S=Math.sin(yaw),A=Math.cos(pitch),B=Math.sin(pitch);
 const R=Math.cos(roll),V=Math.sin(roll);
 let sum=0;
 for(const [x,z,y,px,py] of rows){
   const dx=x-u,dz=z-v,dy=y-h;
   const right=-S*dx+C*dz,down=-C*B*dx-S*B*dz-A*dy;
   const scale=F/(C*A*dx+S*A*dz-B*dy);
   sum+=(centre[0]+scale*(R*right-V*down)-px)**2;
   sum+=(centre[1]+scale*(V*right+R*down)-py)**2;
 }
 const fit=Math.sqrt(sum/rows.length);
 assert(Math.abs(fit-({15:4.1819,16:3.3641,31:1.6119})[key])<.001);
 const stations=vents.map(([x,y],j)=>{
   const dx=(x-centre[0])/F,dy=(y-centre[1])/F;
   const right=R*dx+V*dy,down=R*dy-V*dx;
   const vx=-S*right+C*(A-B*down),vz=C*right+S*(A-B*down);
   const t=u+(depth-v)*vx/vz;
   assert(Math.abs(t-[3.22,8.9,14.68,20.61,26.51,32.58][j])<.76);
   return +t.toFixed(2);
 });
 console.log('image '+key,{fitPx:+fit.toFixed(2),stations});
}
const lo=(.375+4.28)*.5,hi=depth-lo;
const itinerary=[
 [613,-130],[613,-120.6],xz(lo,-3),xz(lo,3.54),xz(hi,3.54),xz(hi,-3),
 [613,-110.6],[613,-102],[642,-102],[681,-102],[681,-130],[613,-130]
];
const views=[[612,-133.5,623.92,4.528,-120.97],[613.24,-116.44,620.9,3.88,-115.3],
 [616.5,-120.84,620.9,1.976,-118.16],[623.9,-119.911,623.43,1.834,-111.5],
 [614,-100,627.9,3.813,-109.4],[637.1,-130,634.97,5.67,-124.47]];
function run(survey){
 const materials={};
 for(const name of ['wood','paving','brick','concrete','metal','glass','vitre','stone','tile','dark','contact','rust','exposed','road','schoolPanel']){
   materials[name]=new THREE.MeshStandardMaterial();
 }
 const w=new Zone.World(new THREE.Scene(),materials),field=w.field;
 if(survey)field.elevation=cityElevation;
 field.stepAt=(x,z)=>x<-.001&&z<-200?.42:0;
 const datum=P.reduce((sum,p)=>sum+field.groundY(...p),0)*.25;
 assert(buildNeurology(w,a));
 assert.deepEqual(w.neurologyBounds,Zone.bounds(P));
 assert.equal(field.stepAt(-12,-201),.42);
 for(const p of [[0,0],[4.28,.222],[depth-4.28,.23],[depth-.4,.2],[depth*.5,.221],
   [lo,6.11],[depth*.5,9.3],[depth*.5,47.3],[-.976,14.4],[depth+1,41.25]]){
   assert(!field.free(...xz(...p),.17),'unprotected structure at '+p);
 }
 for(const p of [[lo,2.875],[hi,3.75],[depth/2,1.367],[depth/2,5.27]]){
   const q=xz(...p);
   assert(field.free(...q,.33),'blocked porch at '+p);
   assert.equal(field.ground(...q),'paving');
   assert(Math.abs(field.groundY(...q)+field.stepAt(...q)-datum-.765)<1e-8);
 }
 const tally={},trees=w.trees.length;
 for(const g of w.groups.values()){
  assert(g.matrices.every(Number.isFinite));
  assert.equal(g.matrices.length*3,g.colors.length*16);
  tally[g.material]=(tally[g.material]||0)+g.colors.length/3;
  for(let i=0;i<g.matrices.length;i+=16){
    for(let k=0;k<3;k++){
      const n=i+k*4,m=g.matrices;
      assert(Math.hypot(m[n],m[n+1],m[n+2])>.002);
    }
  }
 }
 assert(tally.vitre>100&&tally.glass>850&&tally.neuroShards>20);
 for(const g of w.tri.values())for(let j=1;j<g.vertices.length;j+=3){
   assert(Math.abs(g.vertices[j]-datum-10.336)<1e-6,'roof warped');
 }
 for(const b of PRIPYAT_MAP.buildings){
   if(b===a)continue;
   assert(!buildNeurology(w,b));
   if(buildHospital126(w,b)||buildHospitalEast(w,b))continue;
   if(b.points.some(([x,z])=>x>580&&x<800&&z>-152&&z<-21))field.register(b.points,'wall',b.holes);
 }
 w.flush();
 const walker=new Zone.Walker(field,field);
 for(const view of views){
   assert(walker.go({view}));
   assert(Math.hypot(view[0]-walker.x,view[1]-walker.z)<.001,'camera relocated: '+view);
 }
 assert(walker.go({view:[...itinerary[0],616,2,-122]}));
 walker.motion=0;walker.held.add('KeyW');
 let distance=0,jump=0;
 for(const [x,z] of itinerary.slice(1)){
   const dx=x-walker.x,dz=z-walker.z,len=Math.hypot(dx,dz),steps=Math.ceil(len/.08);
   walker.yaw=Math.atan2(-dx,-dz);
   for(let i=0;i<steps;i++){
     const y=walker.floor(walker.x,walker.z);
     walker.walk(len/steps/2.9);
     jump=Math.max(jump,Math.abs(walker.floor(walker.x,walker.z)-y));
     assert(walker.free(walker.x,walker.z)&&Number.isFinite(walker.y));
   }
   assert(Math.hypot(walker.x-x,walker.z-z)<.001,'walk blocked: '+[x,z,walker.x,walker.z]);
   distance+=len;
 }
 assert(jump<.199,'discontinuity '+jump);
 const count=Object.values(tally).reduce((a,b)=>a+b,0);
 console.log(survey?'survey':'flat',{count,trees,panes:tally.vitre,blocks:tally.glass,metres:+distance.toFixed(2),jump:+jump.toFixed(3)});
 return [tally.vitre,tally.glass,tally.neuroShards,trees];
}
assert.deepEqual(run(false),run(true));
