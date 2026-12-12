/* node tools/kulttovary_test.js — no mock movement or collision. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
globalThis.window=globalThis;
for(const name of ['vendor/three.min.js','pripyat-map.js','geometry.js','walk.js','neighborhood-shops.js','kulttovary.js'])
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
const ids=['w84141649','w245757483','w279251230','w84141909'];
const [store,...others]=ids.map(id=>PRIPYAT_MAP.buildings.find(o=>o.id===id));
for(const a of others)assert(!buildKulttovary(w,a),a.id+' must remain independent');
assert.equal(store.points.length,6);
assert.equal(store.levels,2);
assert(buildKulttovary(w,store));
assert.equal(w.field.shapes[0].points,store.points);
assert.equal(w.field.shapes[0].kind,'wall');
assert.equal(w.field.shapes.filter(o=>o.points===store.points).length,1);
for(const [points,,,,,holes] of parcels){
  assert.equal(points,store.points);assert.equal(holes,store.holes);
}
assert.equal(parcels.length,3);
w.field.stepAt=(x,z)=>x===0&&z===1?.371:0;
installNeighborhoodShopSteps(w);
assert.equal(w.field.stepAt(0,1),.371);
assert.equal(w.shopApproaches.length,1);
assert(!nearKulttovaryGlass(0,0));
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
const [main,turn,short,north]=[0,1,2,3].map(i=>sample(store,i));
const pitch=north.L/6,first=pitch*.494;
for(const h of [2.431,6.422]){
  for(let i=0;i<3;i++){
    const u=first+pitch*i;
    assert(north.ray(u+.091,h,.501),'missing window reveal');
    for(let k=0;k<4;k++){
      const left=u+.218+k*(pitch-.435)/4;
      assert(!north.ray(left+.87,h,.625),'solid store window');
      assert(north.ray(left+.406,h,.372),'sash missing');
      assert(north.ray(left+.88,h-1.024,.391),'missing concrete panel');
    }
  }
}
for(const [f,n] of [[main,16],[turn,4]]){
  for(let i=0;i<n;i++){
    const u=f.L*i/n;
    assert(f.ray(u,7.193,.438),'missing upper gallery mullion');
    assert(!f.ray(u+f.L/n*.52,7.193,.378),'false upper gallery');
  }
}
assert(north.ray(north.L*.766+1.045,1.614,1.219),'recessed service door');
assert(!north.ray(north.L*.766+1.045,1.614,.273),'service door is not recessed');
assert(short.ray(4,4,.34),'solid corner wall is missing');
const [x0,z0]=store.points[1],[x1,z1]=store.points[2],[x2,z2]=store.points[3];
const x=x0+(x2-x1)/2+(x1-x0)/2,z=z0+(z2-z1)/2+(z1-z0)/2;
assert(w.field.free(x,z,.41)&&nearKulttovaryGlass(x,z));
assert(!hit([x,20,z],[0,-1,0],21),'inset was filled with roof or floor');
const a=w.shopApproaches[0],highest=a.point(18,19,-31.6);
assert(hit(highest,[0,-1,0],6.1),'upper volume is misplaced');
assert(!hit(a.point(8,19,-12),[0,-1,0],6.1),'misplaced third storey');
for(const mesh of meshes){
  const bb=new THREE.Box3().setFromObject(mesh);
  assert(bb.max.y<14.32);
}
for(const a of w.shopApproaches){
  const [x,,z]=a.point(a.x,0,a.end+1.23),[u,,v]=a.point(a.x,0,0);
  assert(nearKulttovaryGlass(x,z));
  const player=new Zone.Walker(w.field,w.field);
  assert(player.go({view:[x,z,u,1.77,v]}));
  player.motion=0;
  let previous=0;
  const levels=new Set([0]);
  for(const key of ['KeyW','KeyS']){
    player.held.add(key);
    for(let i=0;i<114;i++){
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
