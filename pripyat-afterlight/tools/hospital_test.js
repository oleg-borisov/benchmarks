/* node tools/hospital_test.js: validate exact outline dispatch, facade depth,
 * positive primitives, finite transforms and per-building collision coverage.
 */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const ctx={window:{},Zone:{rect:(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]}};
for(const name of ['pripyat-map.js','hospital.js'])vm.runInNewContext(fs.readFileSync(path.join(root,name),'utf8'),ctx);
const buildings=ctx.window.PRIPYAT_MAP.buildings;
const expected=['w776890387','w783440881','w776620977','w776620976'].sort();
function check(survey){
 let current, totals={},forms=[],walls=[],blocked=0,glass=0,ceramic=0;
 const w={trees:[],materials:{hospitalCeramic:{}},builder(x,z,a){
    assert([x,z,a].every(Number.isFinite));
    const b={};
    for(const [kind,n] of Object.entries({box:6,plane:5,block:4,rod:7})){
     b[kind]=(...v)=>{
       assert(v.slice(0,n).every(Number.isFinite));
       if(kind==='box'||kind==='plane')assert(v.slice(3,n).every(x=>x>0));
       if(kind==='rod')assert(v[6]>0);
       if(kind==='block'){blocked++;return;}
       if(v[n+1]==='contact')assert.equal(kind,'plane');
       if(v[n+1]==='vitre'){glass++;assert(kind==='plane'&&v[2]<0);}
       if(v[n+1]==='hospitalCeramic')ceramic++;
       assert(typeof v[n+1]==='string');
       assert(v.slice(n+2).every(Number.isFinite));
       totals[current]=(totals[current]||0)+1;
     };
    }
    return b;
  },field:{elevation:survey,groundY:(x,z)=>survey?(x+z)/100:0,register(p,kind){
    if(kind==='wall'){assert.equal(p,buildings.find(a=>a.id===current).points);walls.push(current);}
  }},parcel(p,h){assert(p.length>=3&&Number.isFinite(h));}};
 for(const a of buildings){
   current=a.id;
   if(ctx.window.buildHospital126(w,a))forms.push(a.id);
 }
 assert.deepEqual(forms.sort(),expected);assert.deepEqual(walls.sort(),expected);
 assert(totals.w776890387>3000&&totals.w776620977>1300);
 assert(totals.w783440881>120&&totals.w776620976>10);
 assert(glass>850&&ceramic>400&&blocked>=4);
 assert.equal(w.trees.length,21);
 const {x1,x2,z1,z2}=w.hospitalBounds;
 assert.deepEqual([x1,x2,z1,z2],[560.49,607.16,-117.32,31.96]);
 return {totals,glass,ceramic,blocked,trees:w.trees.length};
}
const normal=check(false);assert.deepEqual(check(true),normal);console.log(normal);
