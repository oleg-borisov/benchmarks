/* node tools/market_test.js. Uses the actual Three.js geometry and collision grid. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
globalThis.window=globalThis;
for(const name of ['vendor/three.min.js','pripyat-map.js','geometry.js','market.js']){
  vm.runInThisContext(fs.readFileSync(path.join(root,name),'utf8'),{filename:name});
}
const a=PRIPYAT_MAP.buildings.find(o=>o.id==='r4122139');
assert(a.landmark==='market' && a.points.length===20 && a.holes.length===1 && a.holes[0].length===4);
const names=['civicMasonry','civicGrime','contact','metal','plain','rust','shopSoffit',
  'terrazzo','vitre','wood','dark','tile','road','chips'];
const mats=Object.fromEntries(names.map(k=>[k,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})]));
// Only the sampled heights and the actual typography rasterizer use a canvas.
// Supply synthetic constant heights; text is validated before rasterization.
mats.chips.userData.heights=new Uint8Array(256*256*4).fill(127);
const w=new Zone.World(new THREE.Scene(),mats),old=w.builder.bind(w);
const labels=[],parcels=[],record=w.parcel.bind(w);
w.parcel=(...args)=>{parcels.push(args);return record(...args)};
w.builder=(...args)=>{
  const b=old(...args);
  b.label=(text,...v)=>{assert(v.slice(0,5).every(Number.isFinite));labels.push(text)};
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
assert(!buildMarket(w,{id:'w84141435'}));
assert(buildMarket(w,a));
w.flush();
assert.equal(w.field.shapes[0].points,a.points);
assert.equal(w.field.shapes[0].holes,a.holes);
assert.equal(parcels.length,5);
for(const [points,,,,,holes] of parcels.slice(0,3)){
  assert.equal(points,a.points); assert.equal(holes,a.holes);
}
assert(labels.length===8 && labels.includes('ЖИВОТНЫЕ') && labels.includes('СЫРЫ'));
const c=Math.cos(.59695),s=Math.sin(.59695);
const at=(x,z)=>[-96.795+c*x+s*z,51.7445-s*x+c*z];
const free=(x,z)=>w.field.free(...at(x,z));
assert(free(-8,-5),'courtyard was filled');
assert(!free(0,26),'main hall is not walkable');
assert(!free(20,-26),'restaurant is not walkable');
assert(nearMarketGlass(...at(15,23)));assert(!nearMarketGlass(...at(27,-20)));
const meshes=w.nodes.map(o=>o.node);
let instances=0,triangles=0,probes=0;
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
function shoot(origin,d,range){
  return new THREE.Raycaster(new THREE.Vector3(...origin),new THREE.Vector3(...d),0,range)
     .intersectObjects(meshes,false);
}
const [cx,cz]=at(-8,-5);
assert(!shoot([cx,17,cz],[0,-1,0],17).length,'roof crosses the inner void');
// Shoot through the real second-storey openings and through their adjacent
// opaque jambs. No dark or glazed rectangular surrogate can pass this test.
function checkFace(i,pattern,start=0,pad=0){
  const [x,z]=a.points[i],[x1,z1]=a.points[i+1];
  const length=Math.hypot(x1-x,z1-z),dx=(x1-x)/length,dz=(z1-z)/length;
  const pitch=(length-pad-start)/pattern.length;
  const ray=u=>shoot([x+dx*u-dz,6.553,z+dz*u+dx],[dz,0,-dx],1.734).length;
  for(let j=0;j<pattern.length;j++){
    assert.equal(!ray(start+pitch*(j+.5)),pattern[j]==='1','opening: '+i+':'+j);
    assert(ray(start+pitch*j+.154),'pier: '+i+':'+j);
    probes+=2;
  }
}
checkFace(4,'11110110111');
checkFace(7,'1111111111');
checkFace(11,'1111',0,5.374);
checkFace(12,'1111',2.621,2.362);
checkFace(13,'11111111',.84,.789);
const route=[[15,39],[15,-8.32],[18.5,-11.2],[31.27,-11.2],[31.27,-40.61]];
let samples=0;
for(let i=1;i<route.length;i++){
  const [x,z]=route[i-1],[u,v]=route[i],n=Math.ceil(Math.hypot(u-x,v-z)/.08);
  for(let k=0;k<=n;k++){
    const t=k/n;
    assert(free(x+(u-x)*t,z+(v-z)*t),'obstructed square approach at '+i+':'+k);samples++;
  }
}
console.log({osm:a.id,instances,triangles,labels:labels.length,roofs:parcels.length-2,
  openingAndPierRays:probes,routeSamples:samples,trees:w.trees.length});
