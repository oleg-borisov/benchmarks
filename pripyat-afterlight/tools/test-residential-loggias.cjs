/* Offline integration: four extra OSM polygons depict projections on the
 * apartment façades, not four freestanding generic buildings. See
 * RESIDENTIAL-LOGGIAS.md. © OpenStreetMap contributors (ODbL).
 */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f+'.js'),'utf8');
global.window=global;
for(const f of ['vendor/three.min','pripyat-map','project-matches','survey-homes','residences'])vm.runInThisContext(read(f));
const owners={w84141513:'w777278479',w84141532:'w777278480',w84141546:'w777278482',w84141483:'w777278483'};
const full=PRIPYAT_MAP.buildings,homes=full.filter(b=>['residential','dormitory','apartments'].includes(b.type));
const byId=Object.fromEntries(full.map(b=>[b.id,b])),parts=Object.values(owners);
const unrelated=full.find(b=>b.type==='yes' && !b.landmark && !parts.includes(b.id) && b.levels===2);
const cohort=[...homes,...parts.map(id=>byId[id]),unrelated];
const profile=residentialProfile;
assert.equal(homes.length,152);
assert.deepEqual(homes.filter(b=>profile(b)?.mapped).map(b=>b.id).sort(),Object.keys(owners).sort());
const cut="  w.flush();w.layer='detail';w.cell=170;";
const town=read('city');assert(town.includes(cut));
const digest=w=>{
  const hash=crypto.createHash('sha256');
  for(const {node} of w.nodes){
    for(const att of [node.geometry.attributes.position,node.geometry.attributes.color,node.geometry.attributes.uv,node.instanceMatrix,node.instanceColor]){
      if(!att)continue;assert(att.array.every(Number.isFinite));
      hash.update(Buffer.from(att.array.buffer));
    }
  }
  return hash.digest('hex');
};
function build(install,buildings=cohort){
  vm.runInThisContext(read('geometry'));
  vm.runInThisContext(town.replace(cut,'  w.flush();return;'));
  const w=new Zone.World(new THREE.Group(),new Proxy({},{get:()=>new THREE.MeshBasicMaterial()}));
  const parcels=[],baseParcel=w.parcel;
  w.parcel=function(p,...args){parcels.push(p);return baseParcel.call(w,p,...args);};
  window.residentialProfile=b=>{
    const p=profile(b);
    return install||!p?.mapped?p:{...p,mapped:undefined};
  };
  Zone.town(w,{buildings});window.residentialProfile=profile;
  const hashes=Object.fromEntries([...w.publicSites,...w.apartments].map(t=>[t.a.id,digest(t.low)]));
  return {w,parcels,hashes,seed:Zone.rand()};
}
const prev=build(false),next=build(true);
assert.equal(prev.seed,next.seed);
assert.equal(prev.w.apartments.length,next.w.apartments.length);
assert.equal(prev.w.publicSites.length-next.w.publicSites.length,4);
for(const [id,d] of Object.entries(prev.hashes)){
  if(parts.includes(id))assert.equal(next.hashes[id],undefined);
  else if(owners[id])assert.notEqual(next.hashes[id],d);
  else assert.equal(next.hashes[id],d,'unexpected change to '+id);
}
// No eager deletion when a fragment of the map lacks the host house.
const isolated=build(true,parts.map(id=>byId[id]));
assert.equal(isolated.w.publicSites.length,4);
const field=new Zone.Field();
for(const a of full)field.register(a.points,'wall',a.holes);
for(const a of PRIPYAT_MAP.areas)if(a.type==='water')field.register(a.points,'water',a.holes);
const out=[];
for(const [id,partID] of Object.entries(owners)){
  const a=byId[id],piece=byId[partID],p=profile(a),{lo,hi,d0,d1}=p.mapped;
  assert.equal(piece.type,'yes');assert.equal(piece.levels,4);
  assert.equal(p.mapped.id,partID);
  assert.equal(prev.parcels.filter(t=>t===piece.points).length,1);
  assert.equal(next.parcels.filter(t=>t===piece.points).length,0);
  assert.equal(next.w.field.shapes.filter(t=>t.points===piece.points).length,1);
  assert.equal(next.w.field.shapes.filter(t=>t.points===a.points).length,1);
  const i=p.balcony,[x,z]=a.points[i],[u,v]=a.points[(i+1)%a.points.length];
  const D=Math.hypot(u-x,v-z),C=(u-x)/D,S=(z-v)/D;
  const local=(X,Z)=>[(X-x)*C-(Z-z)*S,(X-x)*S+(Z-z)*C];
  const world=(t,d)=>[x+t*C+d*S,z-t*S+d*C];
  const outline=piece.points.map(q=>local(...q));
  for(const corner of [[lo,0],[hi,0],[lo,d0],[hi,d1]]){
    const err=Math.min(...outline.map(([t,d])=>Math.hypot(t-corner[0],d-corner[1])));
    assert(err<.13,id+' mismatched projection corner '+err);
  }
  // Inspect the actual distant instanced buffers, not just the axes.
  const entries=next.w.apartments.find(t=>t.a.id===id).low.nodes;
  const distant=[];
  for(const {node} of entries){
    if(!node.isInstancedMesh)continue;
    for(let k=0;k<node.count;k++){
      const m=new THREE.Matrix4();node.getMatrixAt(k,m);
      const e=m.elements,width=Math.hypot(e[0],e[1],e[2]),depth=Math.hypot(e[8],e[9],e[10]);
      if(Math.abs(width-(hi-lo))>.002||Math.abs(depth-(d0+d1)/2)>.002)continue;
      const [t,d]=local(e[12],e[14]);
      assert(Math.abs(t-(lo+hi)/2)<.002 && Math.abs(2*d-depth)<.002);
      distant.push(e[13]);
    }
  }
  assert.equal(distant.length,5);
  const walls=[];
  buildResidence({builder(){
    const boxes=[];walls.push(boxes);return {box:(...args)=>boxes.push(args),rod(){},plane(){}};
  }},a);
  const guards=walls[i].filter(t=>t[4]===.795&&t[5]===.112);
  const feet=walls[i].filter(t=>t[5]===.247&&t[7]==='aggregate');
  assert.equal(guards.length,70);assert.equal(feet.length,14);
  for(const [t,,d,w,,depth] of feet){
    const edge=d0+(d1-d0)*(t-lo)/(hi-lo);
    assert(Math.abs(d+depth*.5-edge)<.06);
    // Retain a wall where the rendered skirt is, not a second invisible
    // wall in the approach. Check against every mapped wall and water.
    assert(!field.free(...world(t,edge-.09),.1));
    for(let m=.65;m<=6;m+=.25)assert(field.free(...world(t,edge+m),.48));
    assert(w>2.8);
  }
  out.push({id,partID,width:+(hi-lo).toFixed(2),far:distant.length,near:guards.length,skirt:feet.length});
}
console.log(JSON.stringify({duplicateBlocks:[4,0],unchangedOtherHomes:homes.length-out.length,records:out},null,2));
