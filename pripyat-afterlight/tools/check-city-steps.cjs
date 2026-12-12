'use strict';
// A single-object smoke test misses the case where a later building replaces
// another's local ground heights. Use the actual footprints and builders here.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
global.window=global;
const root=path.resolve(__dirname,'..');
for(const n of ['vendor/three.min','geometry','pripyat-map','elevation-grid','terrain','walk',
                 'nursery-form','wing-section','golden-key','ivushka-yard','ivushka','raduga'])
 vm.runInThisContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),{filename:n+'.js'});
const row=PRIPYAT_MAP.buildings.filter(a=>a.id==='w84141730'||a.landmark==='rainbow');
assert.equal(row.length,2);
const school=row.find(a=>a.id==='w84141730'),shop=row.find(a=>a.landmark==='rainbow');
const sides=NurseryWings.sides(school.points),F=sides[0],Y=NurseryForm.frame(...F.p(38.45,12.81),F.angle+.023);
const front=NurseryWings.sides(shop.points)[10],entry=v=>front.p(front.length*.5,v);
const results=[];
for(const relief of [false,true])for(const reverse of [false,true]){
 const m={},scene=new THREE.Scene(),f=new Zone.Field(),w=new Zone.World(scene,m,f);
 if(relief)f.elevation=cityElevation;
 for(const k of ['stone','plaster','wood','rust','metal','concrete','dark','road','vitre','brick','tile','plain','civicGrime','shopBrick','shopSoffit','cladding','terrazzo','chips','paint','glass','panel','shopGlass','civicMasonry','shopFloor','exposed','contact'])
  m[k]=new THREE.MeshStandardMaterial();
 // No browser: stand in for the two canvas operations (rubble map, sign text).
 m.chips.userData.heights=new Uint8Array(256*256*4).fill(127);
 const builder=w.builder.bind(w);
 w.builder=(...args)=>({...builder(...args),label(){}});
 for(const a of reverse?[...row].reverse():row){
    if(a===school)assert(buildIvushka(w,a));
    else buildRaduga(w,a,Math.max(4.5,(a.levels||2)*3.6));
 }
 const t=new Zone.Walker(f,new Zone.Field());
 t.motion=0;
 const up=(x,z)=>t.floor(x,z)-f.groundY(x,z);
 const check=(p,y,why)=>assert(Math.abs(up(...p)-y)<1e-6,
   why+': got '+up(...p)+' m instead of '+y+' m');
 function walk(from,to,frames,y,where){
   assert(t.go({view:[from[0],from[1],to[0],1.77,to[1]]}));
   assert(Math.hypot(t.x-from[0],t.z-from[1])<.001,'start clear');
   t.held.add('KeyW');
   let max=0;
   for(let j=0;j<frames;j++){
    const prev=t.y;
    t.walk(1/60);
    assert(t.free(t.x,t.z));
    max=Math.max(max,Math.abs(t.y-prev));
   }
   assert(max<.06,where+' smooth movement');
   check([t.x,t.z],y,where);
   return +up(t.x,t.z).toFixed(4);
 }
 const stairs=walk(sides[7].p(9.658,.809),sides[7].p(-1,.809),173,3.796,'east landing');
 const court=walk(sides[3].p(9.345,.799),sides[3].p(-1,.799),167,3.796,'west landing');
 const shade=walk(Y.p(3.017,4.53),Y.p(3.017,-.12),93,.084,'shade deck');
 check(entry(2.84),.081,'Raduga first step');
 check(entry(2.46),.157,'Raduga second step');
 const shopInside=walk(entry(4.22),entry(-3),117,.157,'Raduga vestibule');
 check(entry(3.23),0,'street');
 results.push({relief,reverse,stairs,court,shade,shopInside});
}
console.log(JSON.stringify(results));
