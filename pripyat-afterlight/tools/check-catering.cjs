/* node tools/check-catering.cjs. Uses the actual city paths and the two
   height modes. No network, screenshots or WebGL context required. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
globalThis.window=globalThis;
for(const name of ['vendor/three.min.js','pripyat-map.js','elevation-grid.js','terrain.js','geometry.js','city.js','walk.js','hospital.js','hospital-east.js','neurology.js','catering.js']){
 vm.runInThisContext(fs.readFileSync(path.join(root,name),'utf8'),{filename:name});
}
const a=PRIPYAT_MAP.buildings.find(o=>o.id==='w209878492'),P=a.points;
const road=id=>PRIPYAT_MAP.roads.find(o=>o.id==='w'+id).points;
const main=road(845502991),connector=road(845502994),side=road(845502993);
const door=[703.49,-97.887];
const route=[main.at(-1),[703.501,-94.401],door,[703.501,-94.401],side[0],connector[1],
 [728.33,-115.25],connector[1],[713.351,-110.019],connector[1],side[1],side[2],
 [692.43,-127.88],[692.43,-94.31],main.at(-1)];
const views=[[701.34,-90.629,703.421,2.38,-98.7],[704.31,-95.01,704.617,2,-98.74],
 [715.617,-103.354,710.817,1.788,-110.33],[716,-118.4,710.79,1.833,-114.28],
 [712.29,-124.341,707.88,2.343,-120.351],[693.98,-99.69,697.91,2.016,-102.1]];

// Oblique 11: fitted common view of the three footprints. The residuals
// below describe the calibration only and are not an independent survey.
function alignment(){
 const ring=id=>PRIPYAT_MAP.buildings.find(o=>o.id===id).points;
 const points=[["w84141285",2,16.78,748,451],["w84141285",3,16.78,927,418],["w84141285",2,0,729,598],["w84141285",3,0,886,551],["w84141285",1,0,542,119],["w209878492",0,5.522,86,612],["w209878492",1,5.522,109,490],["w209878492",0,0,112,649],["w209878492",1,0,131,529],["w777285926",1,4.2,81,368],["w777285926",2,4.2,133,244],["w777285926",1,0,109,413],["w777285926",2,0,159,272]];
 const [X,Z]=ring('w84141285')[2];
 const [u,v,h,yaw,pitch,roll,F]=[-47.5692658143,-18.0914193477,70.037103748,0.1894586589,0.7088000237,-0.0598520167,998.0999821664];
 const S=Math.sin(yaw),C=Math.cos(yaw),B=Math.sin(pitch),A=Math.cos(pitch);
 const R=Math.cos(roll),V=Math.sin(roll);
 let total=0,local=0;
 for(const [id,index,y,px,py] of points){
   const [x,z]=ring(id)[index];
   const dx=x-X-u,dz=z-Z-v,dy=y-h;
   const right=-S*dx+C*dz,down=-C*B*dx-S*B*dz-A*dy;
   const scale=F/(C*A*dx+S*A*dz-B*dy);
   const d2=(626+scale*(R*right-V*down)-px)**2+(353+scale*(V*right+R*down)-py)**2;
   total+=d2;
   if(id===a.id)local+=d2;
 }
 const site=Math.sqrt(total/points.length),front=Math.sqrt(local/4);
 assert(Math.abs(site-10.9461)<.001&&Math.abs(front-4.0678)<.001);
 // Perspective division using estimated image heights at the two ends of
 // a straight wall. Source frames, crops and limits are in CATERING.md.
 function stations(i,left,right,hl,hr,pixels,expected,tol){
   const [x,z]=P[i],[b,d]=P[i+1],L=Math.hypot(x-b,z-d);
   return pixels.map((p,j)=>{
     const t=(p-left)/(right-left),x=L*t/(hl/hr*(1-t)+t);
     assert(Math.abs(x-expected[j])<tol);
     return +x.toFixed(2);
   });
 }
 const frontEdges=[3.83,7.242,4.995,6.077,7.248,8.967,9.93,11.533];
 const checks=[
   stations(0,34,840,389,311,[315,536,390,459,531,630,683,772],frontEdges,.12),
   stations(0,33,280,113,89,[121,184,144,164,188,216,233,257],frontEdges,.16),
   stations(1,166,1050,202,155,[390,538,667,791,904],[4.518,7.782,10.94,14.116,17.274],.14)
 ];
 console.log('Fitted oblique residuals (px):',+site.toFixed(2),+front.toFixed(2),'wall stations (m):',checks);
}
alignment();
function run(survey){
 global.location={search:survey?'?terrain=survey':''};
 const m={};
 for(const n of ['wood','concrete','metal','glass','vitre','stone','tile','dark','contact','rust','exposed','road','schoolPanel','brick','paving','trail','earth','water'])m[n]=new THREE.MeshStandardMaterial();
 const w=new Zone.World(new THREE.Scene(),m),f=w.field;
 Zone.cityGround(w,{areas:[],roads:PRIPYAT_MAP.roads.filter(r=>r.id.startsWith('w84550299'))});
 assert.equal(!!f.elevation,survey);
 assert.equal(f.ground(...connector[1]),'trail');
 assert.equal(f.ground(...side[1]),'trail');
 w.layer='houses';w.cell=210;
 const datum=(f.groundY(...P[0])+f.groundY(...P[1]))*.5-(survey?.082:0);
 f.stepAt=(x,z)=>x<2?.37:0;
 assert(buildCatering(w,a));
 assert.deepEqual(w.cateringBounds,Zone.bounds(P));
 assert.equal(f.shapes.filter(o=>o.points===P).length,1);
 assert.equal(f.stepAt(-.5,0),.37);
 assert(Math.abs(f.groundY(...door)+f.stepAt(...door)-datum-.436)<1e-6);
 for(const p of [[704,-109],[703.49,-98.83],[699.36,-98.33],[711.67,-108.931],[712.23,-115.99]]){
   assert(!f.free(...p,.19),'unprotected '+p);
 }
 for(const p of [[703.49,-96.89],[703.49,-96.03],[713.351,-110.019],[713.883,-117.88],[717.91,-116.124]]){
   assert(f.free(...p,.33),'blocked '+p);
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
 assert(tally.vitre>24&&tally.kitchenGlaze>3600&&tally.kitchenBrick>500);
 for(const g of w.tri.values())for(let j=1;j<g.vertices.length;j+=3){
   assert(Math.abs(g.vertices[j]-datum-4.052)<1e-6,'roof warped');
 }
 // Probe both halves of all twelve openings and the entrance so a solid
 // backing strip cannot cover a sash while its glass still counts as a mesh.
 w.flush();w.root.updateMatrixWorld(true);
 const boxes=w.nodes.map(o=>o.node).filter(n=>n.name.startsWith('houses:'));
 const stations=[[5.536,8.107,10.731],[4.518,7.782,10.94,14.116,17.274],[2.41,5.04,7.736],[17.009,19.673]];
 for(const [i,group] of stations.entries()){
   const [x,z]=P[i],[b,d]=P[(i+1)%4],L=Math.hypot(b-x,d-z);
   const C=(b-x)/L,S=(d-z)/L;
   for(const [j,pos] of group.entries())for(const sign of [-1,1]){
     const entry=i===0&&j===0;
     const u=pos+sign*(entry?.272:.489);
     const origin=new THREE.Vector3(x+C*u-S*.5,datum+2.041,z+S*u+C*.5);
     const ray=new THREE.Raycaster(origin,new THREE.Vector3(S,0,-C),0,1.58);
     const hits=ray.intersectObjects(boxes,false);
     const material=entry||i===1&&j===2&&sign<0?'dark':'vitre';
     assert.equal(hits[0]?.object.name,'houses:'+material,'blocked opening '+[i,j,sign]);
   }
 }
 for(const b of PRIPYAT_MAP.buildings){
   if(b===a)continue;
   assert(!buildCatering(w,b));
   if(buildHospital126(w,b)||buildHospitalEast(w,b)||buildNeurology(w,b))continue;
   if(b.points.some(([x,z])=>x>580&&x<800&&z>-152&&z<-21))f.register(b.points,'wall',b.holes);
 }
 w.flush();
 const walker=new Zone.Walker(f,f);
 for(const view of views){
   assert(walker.go({view}));
   assert(Math.hypot(view[0]-walker.x,view[1]-walker.z)<.001,'camera relocated '+view);
 }
 assert(walker.go({view:[...route[0],703,2,-94.44]}));
 walker.motion=0;walker.held.add('KeyW');
 let distance=0,jump=0;
 for(const [x,z] of route.slice(1)){
   const dx=x-walker.x,dz=z-walker.z,len=Math.hypot(dx,dz),steps=Math.ceil(len/.078);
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
 assert(jump<.19,'discontinuity '+jump);
 const count=Object.values(tally).reduce((a,b)=>a+b,0);
 console.log(survey?'survey':'flat',{count,trees,panes:tally.vitre,glaze:tally.kitchenGlaze,bricks:tally.kitchenBrick,metres:+distance.toFixed(2),jump:+jump.toFixed(3)});
 return [tally.vitre,tally.kitchenGlaze,tally.kitchenBrick,trees];
}
assert.deepEqual(run(false),run(true));
