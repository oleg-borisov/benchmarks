/* node tools/municipal_test.js — registration, geometry and material sampling. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),ctx={window:{},atob};
for(const file of ['pripyat-map.js','objects/communications-medallion.js','municipal.js']){
  vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),ctx);
}
const api=ctx.window;
assert(!api.buildMunicipal({}, {id:'w84141486'}));
assert(!api.nearMunicipalGlass(288,-205));
const calibration=atob(api.COMMUNICATIONS_RGB);
assert.equal(calibration.length,80*96*3);
let tesserae=0;
for(let i=0;i<calibration.length;i+=3)if(calibration.charCodeAt(i))tesserae++;
assert.equal(tesserae,5114);

for(const [id,tag] of [['w84141252','cityHall'],['w84141435','post']]){
  const a=api.PRIPYAT_MAP.buildings.find(o=>o.id===id);
  assert.equal(a.landmark,tag);
  const hits=[],triangles=[],surfaces={};
  const b={};
  for(const [kind,count] of Object.entries({rod:7,box:6,plane:5,block:4})){
    b[kind]=(...v)=>{
      assert(v.slice(0,count).every(Number.isFinite));
      if(kind==='box'||kind==='plane')assert(v.slice(3,count).every(x=>x>0));
      if(kind==='block')assert(v[2]>0&&v[3]>0);
      if(kind==='rod')assert(v[6]>0);
      hits.push({kind,v});
      if(kind!=='block')surfaces[v[count+1]]=(surfaces[v[count+1]]||0)+1;
    };
  }
  let shell=0;
  const w={
    field:{register(points,kind){
      assert.equal(points,a.points);
      assert.equal(kind,'wall');
      shell++;
    }},
    builder(x,z,yaw){assert([x,z,yaw].every(Number.isFinite));return b},
    triangle(material,A,B,C,U,V,W,color){
      assert.equal(material,'terrazzo');
      assert([A,B,C,U,V,W].flat().every(Number.isFinite));
      assert(Number.isInteger(color)&&color>=0&&color<=0xffffff);
      triangles.push([A,B,C]);
    }
  };
  assert(api.buildMunicipal(w,a));
  assert.equal(shell,1);
  assert(!surfaces.glass);
  assert(surfaces.vitre>25);
  const count=kind=>hits.filter(q=>q.kind===kind).length;
  assert(count('block')>=3);
  assert(triangles.length>=(tag==='post'?tesserae*2:144));
  assert(api.nearMunicipalGlass(...a.points[2]));
  if(tag==='cityHall'){
    assert.equal(hits.filter(q=>q.kind==='box'&&q.v[4]===11.553).length,14);
  }
  console.log(id,tag,{boxes:count('box'),rods:count('rod'),glass:surfaces.vitre,
    triangles:triangles.length,extraColliders:count('block')});
}
