/* node tools/prometey_test.js: walkable map registration, geometry and sign. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const ctx={window:{},THREE:{}};
for(const name of ['pripyat-map.js','prometey.js'])vm.runInNewContext(fs.readFileSync(path.join(root,name),'utf8'),ctx);
const a=ctx.window.PRIPYAT_MAP.buildings.find(o=>o.id==='w84141486');
assert.equal(a.landmark,'cinema');
const count={},materials={},relief=[];
const b={};
for(const [kind,n] of Object.entries({box:6,plane:5,block:4,rod:7})) {
  count[kind]=0;
  b[kind]=(...v)=>{
    assert(v.slice(0,n).every(Number.isFinite));
    if(kind==='box'||kind==='plane')assert(v.slice(3,n).every(x=>x>0));
    if(kind==='rod')assert(v[6]>0);
    if(kind!=='block')materials[v[n+1]]=(materials[v[n+1]]||0)+1;
    count[kind]++;
  };
}
const w={materials:{cinemaCeramic:{}},builder(x,z,yaw){
  assert(Math.abs(x-305.69)<.10&&Math.abs(z+198.06)<.10);
  assert(Math.abs(yaw-2.17)<.005);
  return b;
},field:{register(p,kind){assert.equal(p,a.points);assert.equal(kind,'wall');count.shell=1}},
  parcel(p){assert.equal(p,a.points)},
  triangle(material,A,B,C,U,V,W){
    assert.equal(material,'cinemaCeramic');
    assert([A,B,C,U,V,W].flat().every(Number.isFinite));
    const dx=A[0]-a.points[1][0],dz=A[2]-a.points[1][1];
    relief.push(dx*Math.cos(2.1701471)-dz*Math.sin(2.1701471));
  }};
ctx.window.buildPrometey(w,a);
assert.equal(count.shell,1);
assert(count.block===2 && count.box>1000);
assert(materials.vitre>=8 && materials.glass===undefined);
assert(relief.length>2000 && Math.max(...relief)-Math.min(...relief)>.25);
console.log({...count,reliefTriangles:relief.length,glassPlanes:materials.vitre});
