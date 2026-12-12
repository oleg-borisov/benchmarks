/* node tools/check-childrens-clinic.cjs. No GPU or network required.
   The distances to photo controls are in-sample, NOT survey precision. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
globalThis.window=globalThis;
for(const name of ['vendor/three.min.js','pripyat-map.js','elevation-grid.js','terrain.js','geometry.js','walk.js','childrens-clinic.js']){
 vm.runInThisContext(fs.readFileSync(path.join(root,name),'utf8'),{filename:name});
}
const a=PRIPYAT_MAP.buildings.find(o=>o.id==='w84141463');
const P=a.points;
assert.equal(P.length,12);
const L=Math.hypot(P[7][0]-P[6][0],P[7][1]-P[6][1]);
const c=(P[7][0]-P[6][0])/L,s=(P[7][1]-P[6][1])/L;
const uv=([x,z])=>[(x-P[6][0])*c+(z-P[6][1])*s,(z-P[6][1])*c-(x-P[6][0])*s];
const xz=(u,v)=>[P[6][0]+u*c-v*s,P[6][1]+u*s+v*c];
// centre, pose = [u,v,height,yaw,pitch,roll,focal-px], control rows =
// [ring-index, observed-x, observed-y, scale-px, elevation]. Smaller scales
// give more weight. Only the roof controls enter the reported RMS.
const data=
{
  v8:{"centre":[500,375],"pose":[62.624367632,-40.561096659,43.071052083,2.62020274,0.674354636,0.029572679,590.719802674],"points":[[6,477,159,3,17.36],[7,178,324,2,17.36],[8,370,408,2,17.36],[9,565,235,2,17.36],[10,749,290,2,17.36],[11,802,169,3,17.36],[4,675,139,3,17.36],[5,604,195,5,17.36],[10,703,425,5,0.0],[7,226,488,12,0.0],[8,380,554,11,0.0]]},
  v1:{"centre":[512,340],"pose":[67.856596984,-34.432977612,54.169672653,3.196990245,0.577145383,-0.066242687,501.375805203],"points":[[6,259,318,3,17.36],[7,79,598,2,17.36],[8,323,568,2,17.36],[9,371,354,2,17.36],[10,507,345,2,17.36],[11,482,248,3,17.36],[4,391,254,3,17.36],[5,376,311,5,17.36],[10,510,440,4,0.0]]},
  m22:{"centre":[540,413],"pose":[60.294909529,171.01297131,40.903794365,-1.812954264,0.131102085,0.029171077,2527.901197018],"points":[[6,297,403,3,17.36],[7,885,440,3,17.36],[8,918,409,3,17.36],[4,90,359,3,17.36],[10,580,358,5,17.36],[6,297,639,8,0.0],[7,878,678,5,0.0],[8,905,632,8,0.0]]}
};

function calibrations(){
 const error={};
 for(const [name,{centre,pose,points}] of Object.entries(data)){
   const [u,v,h,pitchX,pitchY,roll,F]=pose;
   const C=Math.cos(pitchX),S=Math.sin(pitchX),A=Math.cos(pitchY),B=Math.sin(pitchY);
   const R=Math.cos(roll),V=Math.sin(roll);
   function project(x,y,z){
     const x0=x-u,y0=y-v,z0=z-h;
     const r=-S*x0+C*y0,d=-C*B*x0-S*B*y0-A*z0;
     const q=F/(C*A*x0+S*A*y0-B*z0);
     return [centre[0]+q*(R*r-V*d),centre[1]+q*(V*r+R*d)];
   }
   let total=0,n=0;
   for(const [j,px,py,scale,height] of points){
     const [x,y]=project(...uv(P[j]),height);
     assert(Math.hypot(x-px,y-py)<6*scale,'invalid fit '+name+' #'+j);
     if(!height)continue;
     n++;total+=(x-px)**2+(y-py)**2;
   }
   error[name]=Math.sqrt(total/n);
   assert(Math.abs(error[name]-({v8:5.9926,v1:5.1660,m22:3.1466})[name])<.001);
   if(name==='m22'){
     const observed=[[318,466],[366,469],[398,470],[447,472],[478,473],[525,477],[557,479],[606,484],[641,484],[692,489],[728,492],[776,496],[813,496],[863,503]];
     const model=[1.69,5.32,7.72,11.37,13.65,17.1,19.43,22.96,25.46,29.09,31.62,34.98,37.53,40.98];
     for(const [i,t] of model.entries()){
       const [x,y]=project(t,0,.969+3*3.302+1.191+1.68/2);
       assert(Math.hypot(x-observed[i][0],y-observed[i][1])<3.36,'top floor station '+i);
     }
   }
 }
 console.log('Fitted roof residuals (px):',error);
}
calibrations();
const route=[[25,12],[33,12],[33,8],[33,12],[53,12],[53,-10],[48.5,-10],[53,-10],
 [53,-34],[21,-34],[18.5,-34],[18.5,-21],[24,-21],[24,-43],[-45,-43],
 [-45,14],[-12,14],[-12,-7],[-12,-14],[-18,-14],[-18,-7],[-12,-7],[-12,14],[25,14],[25,12]];
const views=[[25,24,24,6.88,0],[35.2,12.2,34.41,3.546,2],[22.7,8.36,17.4,4.412,0],
 [51,-11,42.4,3.52,-10.51],[21,-34,12,4.265,-28],[-10,-8,-16,3.765,-17]];
function run(survey){
 const materials={};
 for(const name of ['wood','concrete','metal','glass','vitre','stone','tile','dark','contact','rust','exposed','road','schoolPanel']){
   materials[name]=new THREE.MeshStandardMaterial();
 }
 const w=new Zone.World(new THREE.Scene(),materials),field=w.field;
 if(survey)field.elevation=cityElevation;
 for(const p of PRIPYAT_MAP.areas)if(p.type==='pedestrian')field.register(p.points,'paving',p.holes);
 for(const b of PRIPYAT_MAP.buildings){
   const handled=buildChildrensClinic(w,b);
   assert.equal(handled,b.id===a.id);
   if(!handled&&b.points.some(([x,z])=>x>-485&&x<-213&&z>-39&&z<189))field.register(b.points,'wall',b.holes);
 }
 assert.deepEqual(w.childrensClinicBounds,Zone.bounds(P));
 assert.equal(field.shapes.filter(p=>p.points===P).length,1);
 for(const [u,v] of [[-32,-5],[22,-7],[-12,-24],[33,4],[42.96,-10],[41.18,5.5]]){
   assert(!field.free(...xz(u,v),.19),'unprotected structure at '+[u,v]);
 }
 let panes=0,instances=0;
 for(const g of w.groups.values()){
  assert(g.matrices.every(Number.isFinite));
  assert.equal(g.matrices.length*3,g.colors.length*16);
  instances+=g.colors.length/3;
  if(g.material==='vitre')panes+=g.colors.length/3;
  for(let i=0;i<g.matrices.length;i+=16){
    for(let k=0;k<3;k++){
      const n=i+k*4,m=g.matrices;
      assert(Math.hypot(m[n],m[n+1],m[n+2])>.002);
    }
  }
 }
 assert(panes>240&&instances>3700);
 const roofLevels=new Set();let cover=0,leaves=0;
 for(const g of w.tri.values()){
   assert(g.vertices.every(Number.isFinite)&&g.colors.every(Number.isFinite));
   if(g.material==='clinicVine')leaves+=g.vertices.length/18;
   if(g.material!=='road')continue;
   for(let j=0;j<g.vertices.length;j+=9){
    const [x,y,z,u,s,v,a,h,b]=g.vertices.slice(j,j+9);
    if(y-field.groundY(x,z)<4)continue; // exclude the ground-level paving
    assert(y===s&&y===h,'tilted roof');
    roofLevels.add(y.toFixed(5));
    cover+=Math.abs((u-x)*(b-z)-(a-x)*(v-z))/2;
   }
 }
 const footprint=Math.abs(P.reduce((n,[x,z],i)=>{const [u,v]=P[(i+1)%P.length];return n+x*v-z*u},0))/2;
 assert(Math.abs(footprint-1811.32905)<1e-4);
 assert.equal(roofLevels.size,2,'high block and low annex');
 assert(Math.abs(footprint-cover)<1e-5,'two roofs must partition original outline');
 assert(leaves>2400);
 w.flush();
 const walker=new Zone.Walker(field,field);
 for(const [u,v,tx,y,tz] of views){
   const [x,z]=xz(u,v),[X,Z]=xz(tx,tz);
   assert(walker.go({view:[x,z,X,y,Z]}));
   assert(walker.x===x&&walker.z===z,'displaced camera at '+[u,v]);
 }
 assert(walker.go({view:[...xz(...route[0]),-316,2,-33]}));
 walker.motion=0;walker.held.add('KeyW');
 let distance=0;
 for(const [u,v] of route.slice(1)){
   const [x,z]=xz(u,v);
   const dx=x-walker.x,dz=z-walker.z,len=Math.hypot(dx,dz),steps=Math.ceil(len/.1);
   walker.yaw=Math.atan2(-dx,-dz);
   for(let i=0;i<steps;i++){
     walker.walk(len/steps/2.9);
     assert(walker.free(walker.x,walker.z)&&Number.isFinite(walker.y));
   }
   assert(Math.hypot(walker.x-x,walker.z-z)<.001,'walk blocked: '+[u,v,'at',...uv([walker.x,walker.z])]);
   distance+=len;
 }
 console.log(survey?'survey':'flat',{instances,panes,leaves,trees:w.trees.length,roofLevels:[...roofLevels],roofArea:cover,metres:Math.round(distance)});
 return {panes,leaves,trees:w.trees.length};
}
assert.deepEqual(run(false),run(true));

