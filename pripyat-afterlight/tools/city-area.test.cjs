'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const ctx=vm.createContext({});ctx.window=ctx;
for(const name of ['vendor/three.min.js','geometry.js','walk.js']){
 vm.runInContext(fs.readFileSync(path.resolve(__dirname,'..',name),'utf8'),ctx);
}
const {cityArea,Field,Walker}=ctx.Zone;
const base=cityArea({extent:1200});
assert.ok(base.contains(-1198,-1198)&&!base.contains(-1199,0)&&!base.contains(-1200,0)&&!base.contains(1199,0));
assert.equal(base.segments.length,4);
const west={extent:1200,walkAreas:[[-1450,-480,-1200,-130]]};
ctx.PRIPYAT_MAP=west;
const area=cityArea();
assert.ok(area.contains(-1200,-330)&&area.contains(-1334,-341));
assert.ok(!area.contains(-1334,-650)&&!area.contains(-1450,-330)&&!area.contains(-1200,-130));
assert.equal(area.minX,-1450);assert.equal(area.maxX,1200);
assert.ok(!area.segments.some(([p,q])=>p[0]===-1200&&q[0]===-1200&&p[1]<=-330&&q[1]>=-330));
const f=new Field(),w=new Walker(f,new Field());
assert.ok(w.go({view:[-1189,-330,-1220,1.77,-330]}));
w.held.add('KeyW');for(let i=0;i<200;i++)w.walk(.09);
assert.ok(w.x<-1235,'Physical walk crosses old map seam');
assert.ok(!w.free(-1350,0),'No access outside the added district strip');
assert.throws(()=>cityArea({extent:1200,walkAreas:[[-1230,-300,-1600,-40]]}),/Invalid/);
console.log('PASS: unchanged central bounds, continuous west seam, nearest limit and no uncharted bypass');
