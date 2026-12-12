'use strict';
// Static checks of the added stand and its relationship to the existing water.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
globalThis.window=globalThis;
globalThis.document={createElement:()=>({getContext:()=>({translate(){},scale(){},fillText(){},measureText:()=>({width:121})})})};
for(const name of ['vendor/three.min.js','pripyat-map.js','geometry.js','elevation-grid.js',
 'terrain.js','city.js','river-cafe.js','river-terminal.js','river-pier.js','riverbank.js'])
 vm.runInThisContext(fs.readFileSync(path.join(root,name),'utf8'),{filename:name});
const mat=Object.fromEntries(['civicGrime','rust','metal','civicMasonry','aggregate','wood',
 'shopSoffit','shopBrick','plain','terrazzo','concrete','paving','stone','vitre',
 'contact','rose','tallgrass','earth','trail','road','water'].map(k=>[k,new THREE.MeshBasicMaterial()]));
mat.concrete.normalMap=null;
function run(survey){
 globalThis.location={search:survey?'?terrain=survey':''};
 const w=new Zone.World(new THREE.Scene(),mat);
 Zone.cityGround(w,PRIPYAT_MAP);
 buildRiverTerminal(w,PRIPYAT_MAP.buildings.find(o=>o.id==='w531017927'));
 buildRiverCafe(w,PRIPYAT_MAP.buildings.find(o=>o.landmark==='cafe'));
 assert(w.riverPier);
 const water=w.nodes.filter(o=>o.node.name==='terrain:water').map(o=>o.node);
 const snapshot=()=>{
  const sum=crypto.createHash('sha256');
  sum.update(JSON.stringify([PRIPYAT_MAP,w.field.shapes,w.riverPier,w.trees]));
  for(const {node:m} of w.nodes){
   for(const a of [m.geometry.attributes.position,m.instanceMatrix,m.instanceColor])if(a)sum.update(a.array);
  }
  return sum.digest('hex');
 };
 const old=snapshot(),atlas=new THREE.Texture(),update=makeRiverbank(w,atlas);
 const group=w.root.getObjectByName('riverbank');
 assert(group&&!group.visible);
 update(0,0);assert(!group.visible&&!group.children.length);
 update(534.089,-256.155);assert(group.visible&&group.children.length===4);
 w.root.updateMatrixWorld(true);
 const ray=new THREE.Raycaster(),p=new THREE.Vector3(),down=new THREE.Vector3(0,-1,0);
 const m=new THREE.Matrix4(),counts={};
 let minDist=Infinity,minVertexDist=Infinity,triangles=0,maxError=0;
 const view=new THREE.PerspectiveCamera(56,1176/781,.082,2300);
 view.position.set(534.0886563,w.riverPier.level+1.77,-256.1551529);
 view.rotation.set(-.012344975,-1.561557464,0,'YXZ');view.updateMatrixWorld(true);
 const vertex=new THREE.Vector3(),extent=new THREE.Box2();
 for(const mesh of group.children){
  counts[mesh.name]=mesh.count;assert(mesh.count>12);
  assert(!mesh.castShadow&&mesh.isInstancedMesh&&mesh.material.map===atlas);
  assert(mesh.instanceMatrix.array.every(Number.isFinite));
  assert(mesh.instanceColor.array.every(Number.isFinite));
  triangles+=mesh.geometry.index.count*mesh.count/3;
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,m);const {x,y,z}=p.setFromMatrixPosition(m);
   minDist=Math.min(minDist,Math.hypot(x-524,z+251));
   const pos=mesh.geometry.attributes.position;
   for(let j=0;j<pos.count;j++){
    vertex.fromBufferAttribute(pos,j).applyMatrix4(m);
    minVertexDist=Math.min(minVertexDist,Math.hypot(vertex.x-524,vertex.z+251));
    vertex.project(view);
    if(Math.max(Math.abs(vertex.z),Math.abs(vertex.y),Math.abs(vertex.x))<1)
     extent.expandByPoint(new THREE.Vector2((1+vertex.x)*588,(1-vertex.y)*390.5));
   }
   if(mesh.name==='riverbank:reed'){
    assert.equal(w.field.ground(x,z),'water');
    ray.set(p.set(x,16,z),down);
    const hit=ray.intersectObjects(water,false)[0];assert(hit,'Reeds beyond actual water mesh');
    maxError=Math.max(maxError,Math.abs(y-hit.point.y));
   }else{
    assert.equal(w.field.ground(x,z),'soil');
    assert(Math.abs(y+.08-w.field.groundY(x,z))<.001);
   }
  }
 }
 assert(maxError<.001&&minDist>90&&minVertexDist>80&&triangles<210000);
 assert(!extent.isEmpty()&&extent.max.y<781*.58&&extent.min.y>781*.18);
 update(524,-251);assert.equal(group.children.length,4);
 update(706,-366);assert(!group.visible);
 assert.equal(snapshot(),old,'Map, mesh, obstacles, floor or tree records changed');
 return {survey,counts,minDist,minVertexDist,projectedVerticesBeforeOcclusion:extent,triangles,maxError,unchangedCityHash:old};
}
const flat=run(false),survey=run(true);assert.deepEqual(flat.counts,survey.counts);
console.log(JSON.stringify({flat,survey},null,2));
