/* node tools/neighborhood_shops_test.js — no mock movement or collision. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
globalThis.window=globalThis;
for(const name of ['vendor/three.min.js','pripyat-map.js','geometry.js','walk.js','neighborhood-shops.js'])
  vm.runInThisContext(fs.readFileSync(path.join(root,name),'utf8'),{filename:name});
const names=['civicMasonry','civicGrime','contact','metal','plain','rust','shopSoffit',
  'terrazzo','vitre','tile','road'];
const mats=Object.fromEntries(names.map(k=>[k,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})]));
const w=new Zone.World(new THREE.Scene(),mats),old=w.builder.bind(w);
const parcels=[],record=w.parcel.bind(w);
w.parcel=(...args)=>{parcels.push(args);return record(...args)};
w.builder=(...args)=>{
  const b=old(...args);
  for(const [name,n] of Object.entries({rod:7,box:6,plane:5,block:4})){
    const method=b[name];
    b[name]=(...v)=>{
      assert(v.slice(0,n).every(Number.isFinite));
      if(name==='box'||name==='plane')assert(v.slice(3,n).every(n=>n>0));
      if(name==='block')assert(v[2]>0&&v[3]>0);
      if(name==='rod')assert(v[6]>0);
      method(...v);
    };
  }
  return b;
};
const [grocery,books]=['w209878494','w84141255'].map(id=>PRIPYAT_MAP.buildings.find(o=>o.id===id));
assert.equal(grocery.points.length,8);assert.equal(books.points.length,6);
assert(!buildNeighborhoodShop(w,{id:'w776558476'}),'adjacent library cannot be replaced');
for(const a of [grocery,books]){
  const i=w.field.shapes.length;
  assert(buildNeighborhoodShop(w,a));
  assert.equal(w.field.shapes[i].points,a.points);
  assert.equal(w.field.shapes[i].kind,'wall');
  for(const [points,,,,,holes] of parcels.slice(-2)){
    assert.equal(points,a.points); assert.equal(holes,a.holes);
  }
  assert(w.field.shapes.filter(o=>o.points===a.points).length===1);
}
assert.equal(books.levels,5,'raw erroneous level tag must remain unchanged');
assert.equal(parcels.length,4);assert(parcels.every(p=>p[1]<6.3));
w.field.stepAt=(x,z)=>x===0&&z===1?.371:0;
installNeighborhoodShopSteps(w);
assert.equal(w.field.stepAt(0,1),.371);
assert.equal(w.shopApproaches.length,2);
assert(!nearNeighborhoodGlass(0,0));
w.flush();
const meshes=w.nodes.map(o=>o.node);
let instances=0,triangles=0,probes=0,poses=0;
for(const mesh of meshes){
  const g=mesh.geometry;
  assert(g.attributes.position.array.every(Number.isFinite));
  if(mesh.isInstancedMesh){
    instances+=mesh.count;
    assert(mesh.instanceMatrix.array.every(Number.isFinite));
    assert(mesh.instanceColor.array.every(Number.isFinite));
  }
  triangles+=(g.index?.count||g.attributes.position.count)/3*(mesh.isInstancedMesh?mesh.count:1);
}
assert(!meshes.some(m=>m.name.endsWith(':glass')));
assert(meshes.some(m=>m.name.endsWith(':vitre')&&m.isInstancedMesh&&m.count>4));
const opaque=meshes.filter(m=>!m.name.endsWith(':vitre')&&!m.name.endsWith(':contact'));
function hit(origin,d,range){
  probes++;
  return new THREE.Raycaster(new THREE.Vector3(...origin),new THREE.Vector3(...d),0,range)
     .intersectObjects(opaque,false).length>0;
}
function sample(a,i){
  const [x,z]=a.points[i],[x1,z1]=a.points[(i+1)%a.points.length];
  const L=Math.hypot(x1-x,z1-z),dx=(x1-x)/L,dz=(z1-z)/L;
  return {L,ray:(u,h,d)=>hit([x+dx*u-dz,h,z+dz*u+dx],[dz,0,-dx],1+d)};
}
const front=sample(grocery,0),pitch=front.L/11;
for(const [f,n] of [[front,11],[sample(grocery,1),4]]){
  for(let i=0;i<n;i++){
    assert(f.ray(i*pitch,2.51,.35),'missing metal mullion');
    assert(!f.ray((i+.34)*pitch,2.62,.49),'false window in grocery store');
    assert(f.ray((i+.56)*pitch,4.413,.31),'missing decorative screen');
    assert(f.ray((i+.69)*pitch,5.67,.35),'missing ventilated fascia');
  }
}
const side=sample(books,5),span=(side.L-6.911)/6;
for(let i=0;i<6;i++){
  const u=6.911+(i+.5)*span;
  assert(side.ray(u+span/2-.247,2.94,.17),'missing projecting bookshop fin');
  assert.equal(side.ray(u+.095,2.69,1.56),i===5,'incorrect side reveal');
}
const main=sample(books,0);
for(const x of [.31,3.631,6.684,9.457])assert(main.ray(x,2.651,.11));
assert(!main.ray(12.374,9.73,3),'old five-storey wall');
assert(!hit([584,9,119],[0,-1,0],9),'roof filled the service recess');
assert(w.field.free(584,119),'service recess blocked');
for(const a of w.shopApproaches){
  const [x,,z]=a.point(a.x,0,a.end+1.23),[u,,v]=a.point(a.x,0,0);
  assert(nearNeighborhoodGlass(x,z));
  const player=new Zone.Walker(w.field,w.field);
  assert(player.go({view:[x,z,u,1.77,v]}));
  player.motion=0;
  let previous=0;
  const levels=new Set([0]);
  for(const key of ['KeyW','KeyS']){
    player.held.add(key);
    for(let i=0;i<156;i++){
      player.walk(1/60);
      const h=player.floor(player.x,player.z);
      assert(Math.abs(previous-h)<.188,'abrupt height change');
      assert(player.free(player.x,player.z));
      levels.add(h);previous=h;poses++;
    }
    player.held.clear();
    const [u,v]=a.inverse(player.x,player.z);
    assert(Math.abs(a.x-u)<.125);
    if(key==='KeyW'){
      assert(v>.311&&v<.399,'threshold not reached or entered unmodelled hall');
      assert(Math.abs(player.y-1.77-a.y)<.003,'incorrect eye height at entrance');
    }else{
      assert(v>a.end&&Math.abs(player.y-1.77)<.015);
    }
  }
  assert.equal(levels.size,a.n+1);
}
console.log({instances,triangles,probes,poses,shopRisers:w.shopApproaches.map(a=>a.n),thresholds:
  w.shopApproaches.map(a=>a.point(a.x,a.y,.39).map(n=>Number(n.toFixed(3))))});
