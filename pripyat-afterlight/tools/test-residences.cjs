/* Run with Node.js. No network, screenshots or installed modules required. */
'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../pripyat-map.js');
require('../project-matches.js');
require('../survey-homes.js');
require('../residences.js');
const materials=new Set(['metal','dark','glass','vitre','wood','aggregate','rust','stone','concrete','rose','ribs','exposed']);
const coverage={}, rows=[];
function audit(a){
  const found=residentialProfile(a);
  if(!found)return;
  const shape={box:0,rod:0,plane:0}, used=new Set();
  let bottom=Infinity,top=-Infinity;
  function verify(kind,args,at){
    assert(args.slice(0,at).every(Number.isFinite),a.id+': nonnumeric '+JSON.stringify(args));
    assert(materials.has(args[at]),a.id+': missing material '+args[at]);
    assert(args.slice(at+1).every(Number.isFinite),a.id+': invalid angles');
    if(kind==='rod'){
      assert(args[6]>0);
      assert(Math.hypot(args[3]-args[0],args[4]-args[1],args[5]-args[2])>.0001);
    }else{
      assert(args.slice(3,at-1).every(x=>x>0),a.id+': nonpositive dimensions '+JSON.stringify(args));
      bottom=Math.min(bottom,args[1]-args[4]*.5);top=Math.max(top,args[1]+args[4]*.5);
    }
    shape[kind]++;
    used.add(args[at]);
  }
  const walls=[];
  const w={builder(x,z,yaw){
    assert([x,z,yaw].every(Number.isFinite));
    walls.push([x,z,yaw]);
    return {box:(...a)=>verify('box',a,7),plane:(...a)=>verify('plane',a,6),rod:(...a)=>verify('rod',a,8)};
  }};
  buildResidence(w,a);
  assert(walls.length>=4,a.id+': missing gable or front');
  assert(Math.abs(bottom)<.02 && top>a.levels*2.92,a.id+': height range '+bottom+' .. '+top);
  assert(used.has('vitre') && used.has('dark') && used.has('wood'),a.id+': missing sash or backing');
  assert(shape.box>500 && shape.rod>12 && shape.plane>0,a.id+': insufficient geometry');
  const kind=found.evidence+' '+found.family;
  coverage[kind]=(coverage[kind]||0)+1;
  rows.push({id:a.id,evidence:found.evidence,model:found.family,faces:walls.length,...shape,top:Math.round(top*100)/100});
}
for(const a of PRIPYAT_MAP.buildings)audit(a);
assert.equal(residentialProfile({id:'missing'}),null);
assert.equal(residentialProfile({id:'w84141610'}),null); // the separate White House model
assert.equal(residentialProfile({id:'w84141390'}).badge,'union');
assert.equal(residentialProfile({id:'w84141580'}).badge,'republic');
assert.equal(coverage['photo tower'],2);
assert.equal(coverage['diagram brick'],3);
assert.equal(coverage['photo letters'],1);
const totals=rows.reduce((s,r)=>{s[r.evidence]++;return s;},{photo:0,diagram:0,pair:0,series:0,study:0,outline:0});
assert.deepEqual(totals,{photo:30,diagram:3,pair:2,series:100,study:6,outline:10});
assert.equal(rows.length,151);
for(const a of PRIPYAT_MAP.buildings){
  const count={box:0,rod:0};
  buildResidenceSkyline({builder(){return {box:()=>count.box++,rod:()=>count.rod++}}},a,a.levels*2.92+.46);
  const marker=['w84141390','w84141580','w175495067'].includes(a.id);
  assert.equal(count.box>20 && count.rod>12,marker,a.id+': distant marker mismatch');
}
if(process.argv.includes('--json'))console.log(JSON.stringify(rows));
else console.log('Checked',rows.length,'exteriors.',coverage);
