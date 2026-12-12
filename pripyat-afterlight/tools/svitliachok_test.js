/* node tools/svitliachok_test.js — no mock movement or collision. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
globalThis.window=globalThis;
for(const name of ['vendor/three.min.js','pripyat-map.js','geometry.js','walk.js','svitliachok.js'])
  vm.runInThisContext(fs.readFileSync(path.join(root,name),'utf8'),{filename:name});
const names=['civicMasonry','civicGrime','contact','metal','plain','rust','shopSoffit',
  'terrazzo','vitre','road','paving'];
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
const ids=['w279247051','w279247074','w84141191','w84141392','w84141747','w84141949'];
const [store,...others]=ids.map(id=>PRIPYAT_MAP.buildings.find(o=>o.id===id));
for(const a of others)assert(!buildSvitliachok(w,a),a.id+' must remain independent');
assert.equal(store.points.length,4);assert.equal(store.levels,1);
assert(buildSvitliachok(w,store));
assert.equal(w.field.shapes.filter(o=>o.kind==='wall').length,1);
assert.equal(w.field.shapes[0].points,store.points);
assert.equal(w.field.shapes[0].kind,'wall');
assert.equal(parcels.length,3);
assert.equal(parcels[2][2],'paving');
assert.equal(parcels[2][0],w.svitliachokApron.points);
assert.equal(w.svitliachokApron.kind,'soil');
for(const [points,,,,,holes] of parcels.slice(0,2)){
  assert.equal(points,store.points);assert.equal(holes,store.holes);
}

assert(!nearSvitliachokGlass(0,0));
assert(!w.field.free(607.34,465.7));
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
  const pos=(u,y,v)=>[x+dx*u-dz*v,y,z+dz*u+dx*v];
  return {L,pos,ray:(u,h,d)=>hit(pos(u,h,1),[dz,0,-dx],1+d)};
}
const [front,east,back,west]=[0,1,2,3].map(i=>sample(store,i));
function photograph(f,n){
  const pitch=f.L/n;
  for(let i=0;i<n;i++){
    const u=pitch*(i+.5),entrance=f===west&&i===5;
    assert(f.ray(u,2.486,.231),'upper transom missing');
    assert(f.ray(u,3.456,.393),'head missing');
    assert(f.ray(i*pitch+.016,.921,.25),'mullion missing');
    if(f===front&&i>=6){
      assert(f.ray(u+.155,1.14,.136),'missing solid panel');
      assert(!f.ray(u+.148,2.802,.214),'no clerestory');
    }else if(entrance){
      assert(!f.ray(u+.016,1.373,.223),'vestibule is not recessed');
      assert(f.ray(u+.016,1.373,.51),'meeting stile missing');
      assert(!f.ray(u+.32,1.378,.652),'door opening was filled');
      assert(f.ray(u+.236,.226,.572),'kick plate missing');
    }else{
      assert(!f.ray(u+.264,1.215,.76),'solid shop front');
      assert(!f.ray(u+.264,2.177,.194),'screen on top of frames');
      const span=pitch-(f===west?.227:.149),mid=u+span*.248;
      assert(!f.ray(mid,2.128,.391),'closed lozenge centre');
      assert(f.ray(mid+.124,2.128,.421),'geometric openwork missing');
    }
  }
  assert(f.ray(f.L-.016,1.124,.252),'last mullion missing');
}
photograph(front,12);photograph(west,11);
for(const [f,x,pitch,y] of [[front,1.818,1.168,4.165],[west,west.L*.499-4*1.197,1.197,4.71]]){
  for(let k=0;k<9;k++){
    assert(f.ray(x+pitch*k,y,.47),'missing individual letter panel');
    if(k<8)assert(!f.ray(x+pitch*(k+.5),y,.362),'solid bar between letters');
  }
}
assert(east.ray(east.L*.063,1.248,.064));
assert(!east.ray(east.L*.187,1.248,.03));
assert(east.ray(east.L*.187,1.248,.316));
assert(east.ray(east.L*.412,1.248,.064));
for(let u=0;u<=back.L;u+=2.34)assert(back.ray(u+.102,1.244,.092));
assert(hit([607.34,5,465.7],[0,-1,0],1.385));
assert(!hit([607.34,5,465.7],[0,-1,0],1.195));
for(const mesh of meshes)assert(new THREE.Box3().setFromObject(mesh).max.y<5.157);

// Mapped walls for the next-door market, canteen, hostel and bus station.
// Traverse the two open frontages and cross the gap north of the store.
for(const a of others)w.field.register(a.points,'wall',a.holes);
const player=new Zone.Walker(w.field,w.field);
const route=[[-22.7,51.32],[-4.8,2.1],[-1.4,1.3],[20.54,1.3],
  [-1.4,1.3],[-1.4,-19.02],[16.4,-19.02],[-1.4,-19.02],[-1.4,-8.512]];
let length=0;
function move(x,z){
  const d=Math.hypot(x-player.x,z-player.z),n=Math.ceil(d*60/2.9);
  player.yaw=Math.atan2(player.x-x,player.z-z);
  player.held.add('KeyW');
  for(let k=0;k<n;k++){
    player.walk(d/(2.9*n));
    assert(player.free(player.x,player.z));
    assert(Math.abs(player.y-1.77)<.001);poses++;
  }
  player.held.clear();length+=d;
  assert(Math.hypot(x-player.x,z-player.z)<.002,'route interrupted');
}
let [sx,,sz]=front.pos(route[0][0],0,route[0][1]);
assert(player.go({view:[sx,sz,607.34,2,465.7]}));
assert(Math.hypot(sx-player.x,sz-player.z)<.003,'start was repositioned');
player.motion=0;
for(const [u,v] of route.slice(1)){
  const [x,,z]=front.pos(u,0,v);
  move(x,z);
}
const [tx,,tz]=west.pos(west.L/2,0,3.94);
move(tx,tz);
const [dx,,dz]=west.pos(west.L/2,0,0);
player.yaw=Math.atan2(tx-dx,tz-dz);
for(const key of ['KeyW','KeyS']){
  player.held.add(key);
  for(let t=0;t<109;t++){
    player.walk(1/60);
    assert(player.free(player.x,player.z));poses++;
  }
  player.held.clear();
  const r=Math.hypot(player.x-dx,player.z-dz);
  if(key==='KeyW')assert(r>.312&&r<.397,'door stop missed');
  else assert(r>4);
}
assert(nearSvitliachokGlass(tx,tz));
assert(w.field.contains(w.svitliachokApron,tx,tz));
console.log({instances,triangles,probes,poses,route:Number(length.toFixed(2)),
  threshold:[dx,0,dz].map(n=>Number(n.toFixed(3)))});
