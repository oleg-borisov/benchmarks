/* Offline: match mapped roof silhouettes to photographic groups, then test
 * individual physical parts and the approaches to the modeled entrances.
 * See RESIDENTIAL-DISTRICT-FIVE.md. Map © OpenStreetMap contributors (ODbL).
 */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
global.window=global;
for (const name of ['vendor/three.min','geometry','pripyat-map','project-matches','survey-homes','residences']){
  vm.runInThisContext(fs.readFileSync(path.resolve(__dirname,'..',name+'.js'),'utf8'));
}
const map=PRIPYAT_MAP,homes=map.buildings.filter(b=>['residential','dormitory','apartments'].includes(b.type));
const byID=Object.fromEntries(homes.map(b=>[b.id.slice(1),b]));

// [way, left, top, right, bottom] are manual readings of a roof outline, not
// the full building. Each camera was fitted only to the 'fit' buildings.
// 'check' outlines were withheld. No EXIF or measured heights are asserted.
const shots={
  M512:{width:1080,height:720,pose:[-1314.65289623,517.79275489,-1892.75322031,2687.22305912,0.49525336,-0.25949972,0.0043181],
    fit:[[84141890,508,473,546,500],
         [84141887,634,474,686,501],
         [84141727,337,522,476,534],
         [84141852,270,521,294,538],
         [84141677,717,510,847,523],
         [84141407,155,426,326,437],
         [84141430,310,484,339,511],
         [84141370,904,602,978,668],
         [84141915,724,475,803,486],
         [84141480,154,468,177,489]],
    check:[[84141561,649,594,705,639],
           [84141647,789,636,889,649],
           [84141623,711,658,805,669]]},
  M516:{width:1100,height:619,pose:[-61.703486,158.62470198,-218.65790681,924.34679868,-2.41129259,-0.33541557,-0.00140313],
    fit:[[84141890,309,146,351,165],
         [84141887,200,148,250,165],
         [84141852,520,184,539,200],
         [84141850,209,221,283,242],
         [84141407,414,272,624,292],
         [84141894,292,275,408,302],
         [84141760,541,189,771,207],
         [84141430,459,198,485,219],
         [84141480,608,225,632,245]],
    check:[[84141647,241,135,301,143],
           [84141623,304,132,355,140],
           [84141727,375,183,490,193],
           [84141677,61,174,183,187]]},
  M518:{width:820,height:461,pose:[-674.18509496,207.30709058,-366.83204104,615.50460919,2.19463137,-0.57073817,-0.00467319],
    fit:[[84141890,5,296,124,325],
         [84141727,78,215,164,304],
         [84141852,144,184,199,199],
         [84141407,492,137,531,218],
         [84141894,519,214,613,258],
         [84141763,546,289,599,354]],
    check:[[84141865,139,356,256,387],
           [84141850,254,345,448,376],
           [84141629,600,339,718,365],
           [84141430,224,205,311,224],
           [84141480,326,138,398,150]]},
  M520:{width:1024,height:682,pose:[-95.91827466,520.90117282,7.61891008,987.91036388,-2.56653399,-0.66962874,-0.0040259],
    fit:[[84141890,394,206,415,230],
         [84141887,310,209,332,231],
         [84141727,437,230,521,241],
         [84141852,549,221,566,245],
         [84141677,197,234,281,246],
         [84141883,286,250,305,283],
         [84141865,379,257,400,283],
         [84141850,375,285,396,339],
         [84141760,572,221,727,255]],
    check:[[84141561,351,150,369,178],
           [84141647,271,144,321,151],
           [84141623,318,134,363,141]]}
};
function roof({width,height,pose:[X,Y,Z,f,yaw,pitch,roll]},building){
  const c=Math.cos,s=Math.sin,xs=[],ys=[];
  const dy=building.levels*2.92+.58-Y;
  for(const [x,z] of building.points) {
    const dx=x-X,dz=z-Z,forward=s(yaw)*dx+c(yaw)*dz;
    const u=-c(yaw)*dx+s(yaw)*dz,v=-c(pitch)*dy+s(pitch)*forward;
    const d=s(pitch)*dy+c(pitch)*forward;
    if(d<=0)return null;
    xs.push(width/2+f*(u*c(roll)-v*s(roll))/d);
    ys.push(height/2+f*(v*c(roll)+u*s(roll))/d);
  }
  return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
}
function centerError(a,b){
  return Math.hypot(a[0]+a[2]-b[0]-b[2],a[1]+a[3]-b[1]-b[3])*.5;
}
function stats(values){
  return {count:values.length,mean:+(values.reduce((a,b)=>a+b)/values.length).toFixed(2),max:+Math.max(...values).toFixed(2)};
}
const alignment={},checked=new Set();
for (const [id,shot] of Object.entries(shots)){
  const roofs=homes.map(b=>[b.id,roof(shot,b)]).filter(r=>r[1]);
  const fit=stats(shot.fit.map(([way,...seen])=>centerError(roof(shot,byID[way]),seen)));
  const errors=shot.check.map(([way,...seen])=>{
    assert(!shot.fit.some(row=>row[0]===way));
    const order=roofs.map(([k,a])=>[k,centerError(a,seen)]).sort((a,b)=>a[1]-b[1]);
    assert.equal(order[0][0],'w'+way,id+' closest roof: '+JSON.stringify(order.slice(0,2)));
    checked.add(way);
    return order[0][1];
  });
  const control=stats(errors);
  assert(control.max<20 && fit.max<16,id+' '+JSON.stringify({fit,control}));
  alignment[id]={fit,control};
}
const field=new Zone.Field();
for(const a of map.buildings)field.register(a.points,'wall',a.holes);
for(const a of map.areas)if(a.type==='water')field.register(a.points,'water',a.holes);
let approaches=0;
const records=[];
for (const a of homes) {
  const p=residentialProfile(a);
  if(!p?.fifth)continue;
  const id=+a.id.slice(1);
  assert.equal(p.evidence,'photo');assert(!p.analog);assert(checked.has(id));
  assert(p.archive.some(n=>shots[n]?.check.some(m=>m[0]===id)));
  assert.equal(a.levels,9);
  const walls=[];
  buildResidence({builder(x,z){
    assert.deepEqual([x,z],a.points[walls.length]);
    const boxes=[];walls.push(boxes);
    return {box:(...b)=>boxes.push(b),rod(){},plane(){}};
  }},a);
  assert.equal(walls.length,a.points.length);
  for(const i of p.seen)assert(walls[i]?.length);
  let entries=0;
  for(const [k,schema] of Object.entries(p.runs)){
    const i=+k,[x,z]=a.points[i],[u,v]=a.points[(i+1)%a.points.length];
    const length=Math.hypot(u-x,v-z),step=length/schema.length;
    assert(step>1.5 && step<6.35 && /^[WwSLsGgR_]+$/.test(schema));
    for (const match of schema.matchAll(/S/g)){
      const t=(match.index+.5)/schema.length,X=x+(u-x)*t,Z=z+(v-z)*t;
      // Straight perpendicular path, static mapped obstacles only.
      for(let d=2;d<=10;d+=.25)assert(field.free(X+(z-v)*d/length,Z+(u-x)*d/length,.48),a.id+' approach '+i);
      assert(walls[i].some(b=>b[3]===.208 && b[5]===1.515));
      entries++;approaches++;
    }
  }
  assert(entries>=2 && entries<=3);
  const boxes=walls.flat();
  // Sloped iron rails, pale shields and single/double landing profiles must
  // be geometry, not an evidence flag attached to the previous model.
  const creases=boxes.filter(b=>b[4]===.051 && b[5]===.098 && Math.abs(b[8])>.05);
  const guards=boxes.filter(b=>b[4]===1.109 && b[5]===.108);
  if(p.fifth==='pleat'){
    assert.equal(creases.length,72);
    assert(creases.some(b=>b[8]<0) && creases.some(b=>b[8]>0));
  }else assert.equal(creases.length,0);
  assert.equal(guards.length,p.fifth==='shield'?45:0);
  if(id===84141480 || id===84141430){
    const face=id===84141480?6:0;
    assert.equal(p.runs[face],'WwwwwGggGwwwwW');
    assert.equal(walls[face].filter(b=>b[4]===.051 && b[5]===.098).length,36);
  }
  records.push([id,p.fifth,entries]);
}
assert.equal(approaches,24);assert.equal(records.length,10);assert.equal(checked.size,10);
console.log(JSON.stringify({alignment,approaches,records},null,2));

