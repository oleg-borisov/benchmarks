const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
globalThis.window=globalThis;
globalThis.document={createElement:()=>({getContext:()=>({translate(){},scale(){},fillText(){},measureText:()=>({width:121})})})};
for(const name of ['vendor/three.min.js','pripyat-map.js','geometry.js','river-cafe.js'])vm.runInThisContext(fs.readFileSync(path.join(root,name),'utf8'),{filename:name});
const mat=Object.fromEntries(['civicGrime','rust','metal','civicMasonry','aggregate','wood','shopSoffit','shopBrick','plain','terrazzo','concrete','paving','stone','vitre'].map(name=>[name,new THREE.MeshBasicMaterial()]));
mat.concrete.normalMap=null;const scene=new THREE.Scene(),w=new Zone.World(scene,mat),site=PRIPYAT_MAP.buildings.find(o=>o.landmark==='cafe');
w.field.stepAt=(x,z)=>Math.abs(x)<.1&&Math.abs(z)<.1?.137:0;
buildRiverCafe(w,site);
const C=Math.cos(-.3175311701536387),S=Math.sin(-.3175311701536387),xz=(u,v)=>[532.585+u*C+v*S,-214.555-u*S+v*C];
const totals={meshBatches:0,triangles:0,instances:0,labels:w.labels.length,trees:w.trees.length,colliders:w.field.shapes.filter(o=>o.kind==='wall').length};
for(const {node:m} of w.nodes){
 assert(m.geometry.attributes.position.array.every(Number.isFinite));
 if(m.isInstancedMesh){assert(m.instanceMatrix.array.every(Number.isFinite));totals.instances+=m.count;}
 totals.meshBatches++;totals.triangles+=(m.isInstancedMesh?m.count:1)*(m.geometry.index?.count||m.geometry.attributes.position.count)/3;
}
assert.equal(w.field.stepAt(0,0),.137,'existing ground handler lost');
const spot=(u,v)=>w.field.stepAt(...xz(u,v));
const walk=(u,v)=>w.field.free(...xz(u,v),.32);
const checkPath=path=>{
 let steps=0,maxDelta=0,n=0,prev;
 for(let i=1;i<path.length;i++){
  const [x0,z0]=path[i-1],[x1,z1]=path[i],N=1+Math.ceil(Math.hypot(x1-x0,z1-z0)/.055);
  for(let j=0;j<=N;j++){
   const x=x0+(x1-x0)*j/N,z=z0+(z1-z0)*j/N;assert(walk(x,z),'Blocked at '+x+', '+z);
   const y=spot(x,z);if(prev!=null&&prev!==y){steps++;maxDelta=Math.max(maxDelta,Math.abs(prev-y));}
   prev=y;n++;
  }
 }
 assert(maxDelta<=.214,'ground mismatch '+maxDelta);
 return {n,steps,maxDelta};
};
for(const [x,z] of [[0,0],[4,7],[-17.54,4.114],[-8,-17.8],[13.86,-10.65]])assert(!walk(x,z),'missed obstruction '+x+', '+z);
const routes={
 west:checkPath([[-40.1,0],[-11.36,0]]),
 river:checkPath([[-14.39,-25.1],[-14.39,-6.25],[-9,-7.12],[-8.75,-14.85],[-3.4,-15.41],[4.51,-14.39]]),
 galleryToPier:checkPath([[-11.14,0],[-14.41,0],[-14.41,-24.76]]),
 east:checkPath([[18.15,.42],[9.78,.42]])
};
assert(spot(-14.39,-2)>1.08);assert(spot(-3.4,-15.41)>1.08);
console.log(JSON.stringify({totals,routes},null,2));
