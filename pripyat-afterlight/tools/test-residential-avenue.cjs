/* Offline: match mapped roof silhouettes to photographic groups, then test
 * individual physical parts and the approaches to the modeled entrances.
 * See RESIDENTIAL-AVENUE.md. Map © OpenStreetMap contributors (ODbL).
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
  M115:{width:1000,height:563,pose:[-49.78864,472.825868,-70.771106,746.47163,0.61370439,-0.834703925,0.001583442],
    fit:[[84141610,367,444,455,539],
         [84141646,317,410,427,424],
         [84141814,449,314,469,424],
         [84141388,563,262,599,281],
         [84141598,551,139,583,159],
         [84141609,598,328,623,433]],
    // Visible side(s) by way. A null means roof only and cannot verify an elevation.
    face:[1,1,5,null],
    check:[[84141591,650,500,814,515],
         [84141302,866,167,926,174],
         [84141873,751,123,808,132],
         [84141878,575,91,591,151]]},
  M202:{width:695,height:696,pose:[-69.933893,208.217977,870.853656,1129.40201,3.10752848,-0.352299128,-0.00018712],
    fit:[[84141372,185,424,262,455],
         [84141287,291,403,361,436],
         [84141324,69,557,283,628],
         [84141729,307,486,472,588],
         [84141257,30,409,119,550],
         [84141618,479,329,540,435],
         [84141316,379,424,499,469],
         [84141609,484,257,622,308],
         [84141610,523,195,607,222],
         [84141513,517,301,600,329],
         [84141532,584,329,673,359]],
    // Visible side(s) by way. A null means roof only and cannot verify an elevation.
    face:[3,3],
    check:[[84141591,277,244,418,282],
         [84141302,328,601,492,685]]},
  M211:{width:640,height:480,pose:[333.918213,141.053905,842.671728,730.878158,-2.35290655,-0.297601969,0.015256913],
    fit:[[84141372,244,161,274,169],
         [84141287,294,168,323,179],
         [84141324,143,171,168,216],
         [84141729,229,191,276,226],
         [84141474,125,235,208,253],
         [209650388,94,340,165,369],
         [84141818,118,279,153,345],
         [84141363,112,415,287,457],
         [84141838,329,347,530,457],
         [84141862,384,236,507,282]],
    // Visible side(s) by way. A null means roof only and cannot verify an elevation.
    face:[1,3],
    check:[[84141873,251,264,359,279],
         [84141302,138,219,225,230]]},
  M212:{width:960,height:540,pose:[225.306196,112.187129,808.403046,540.804832,3.07193021,-0.448789207,0.001009999],
    fit:[[84141500,588,195,646,212],
         [84141598,426,138,461,149],
         [84141388,327,107,353,117],
         [84141838,339,265,399,430],
         [84141830,432,215,534,252],
         [84141613,605,252,878,364],
         [84141862,190,181,266,244],
         [84141344,798,184,860,202],
         [84141833,853,155,898,168]],
    // Visible side(s) by way. A null means roof only and cannot verify an elevation.
    face:[1,2],
    check:[[84141873,8,250,154,294],
         [84141878,452,177,550,218]]},
  M210:{width:640,height:480,pose:[619.754129,139.258321,492.958747,727.629533,-1.36007412,-0.312146218,0.038017222],
    fit:[[84141500,278,250,336,264],
         [84141598,545,223,620,245],
         [84141838,140,201,294,216],
         [84141830,306,227,360,262],
         [84141613,31,266,259,297],
         [209650388,141,148,177,158],
         [84141474,281,135,316,145],
         [84141818,186,154,270,169],
         [84141344,225,365,312,406],
         [84141483,470,215,538,251]],
    // Visible side(s) by way. A null means roof only and cannot verify an elevation.
    face:[0],
    check:[[84141878,359,249,535,277]]},
  M205:{width:1060,height:644,pose:[691.522641,195.486357,1324.52922,1041.82818,-2.71507513,-0.186430851,-0.00902038],
    fit:[[84141500,476,326,500,334],
         [84141598,458,296,489,303],
         [84141388,440,275,471,280],
         [84141755,230,407,350,415],
         [84141562,348,385,508,397],
         [209650387,208,382,240,390],
         [209650388,167,348,195,356],
         [84141818,140,342,172,361],
         [84141830,382,340,455,349],
         [84141613,455,350,492,389],
         [84141771,659,347,695,354],
         [84141344,612,333,649,343],
         [84141833,711,327,744,335]],
    // Visible side(s) by way. A null means roof only and cannot verify an elevation.
    face:[3],
    check:[[84141878,451,316,474,341]]}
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
const alignment={},checked=new Set(),associations=[];
for (const [id,shot] of Object.entries(shots)){
  const roofs=homes.map(b=>[b.id,roof(shot,b)]).filter(r=>r[1]);
  const fit=stats(shot.fit.map(([way,...seen])=>centerError(roof(shot,byID[way]),seen)));
  const errors=shot.check.map(([way,...seen],index)=>{
    assert(!shot.fit.some(row=>row[0]===way));
    const order=roofs.map(([k,a])=>[k,centerError(a,seen)]).sort((a,b)=>a[1]-b[1]);
    assert.equal(order[0][0],'w'+way,id+' closest roof: '+JSON.stringify(order.slice(0,2)));
    const side=shot.face[index], building=byID[way],profile=residentialProfile(building);
    assert(profile?.avenue && profile.archive.includes(id),way+' '+id);
    if(side!=null){
      const [x,z]=building.points[side],[u,v]=building.points[(side+1)%building.points.length];
      const [cx,,cz]=shot.pose;
      assert((cx-x)*(z-v)+(cz-z)*(u-x)>0,way+' back-facing in '+id);
      assert(profile.seen.includes(side));
    }
    associations.push([id,way,side]);checked.add(way);
    return order[0][1];
  });
  const control=stats(errors);
  assert(control.max<13 && fit.max<11,id+' '+JSON.stringify({fit,control}));
  alignment[id]={fit,control};
}
const field=new Zone.Field();
for(const a of map.buildings)field.register(a.points,'wall',a.holes);
for(const a of map.areas)if(a.type==='water')field.register(a.points,'water',a.holes);
let approaches=0;
const records=[];
for(const a of homes){
  const p=residentialProfile(a);
  if(!p?.avenue)continue;
  const id=+a.id.slice(1);
  assert.equal(p.evidence,'photo');assert(!p.analog);assert(checked.has(id));
  assert.equal(a.levels,5);
  const links=associations.filter(v=>v[1]===id);
  assert.deepEqual(links.map(v=>v[0]).sort(),p.archive.slice().sort());
  assert.deepEqual(Array.from(new Set(links.map(v=>v[2]).filter(v=>v!=null))).sort(),p.seen.slice().sort());
  const walls=[];
  buildResidence({builder(x,z){
    assert.deepEqual([x,z],a.points[walls.length]);
    const boxes=[];walls.push(boxes);
    return {box:(...b)=>boxes.push(b),rod(){},plane(){}};
  }},a);
  assert.equal(walls.length,a.points.length);
  assert(walls.every(b=>b.length>12));
  const porch=p.runs[p.porch],front=p.runs[p.balcony],landing=walls[p.porch],ribbon=walls[p.balcony];
  const long=id===84141591||id===84141878,steps=long?8:4;
  assert.equal(!!p.partial,id===84141878);
  const galleries=[...front.matchAll(/[Gg]+/g)].map(t=>t[0].length);
  assert.deepEqual(galleries,long?[5,12,5]:[14]);
  assert.equal((porch.match(/R/g)||[]).length,long?6:2);
  assert.equal(landing.filter(b=>b[4]===.216 && b[5]===.063).length,steps);
  assert.equal(landing.filter(b=>b[4]===.027 && b[5]===.275).length,11*steps);
  assert.equal(ribbon.filter(b=>b[4]===.553 && b[5]===.793).length,2*(steps-1));
  const guards=ribbon.filter(b=>b[4]===.795 && b[5]===.112);
  assert.equal(guards.length,5*galleries.reduce((a,b)=>a+b));
  assert(guards.every(b=>b[2]===(id===84141873?.078:.885)),id+' duplicated projection');
  const [x,z]=a.points[p.porch],[u,v]=a.points[(p.porch+1)%a.points.length];
  const length=Math.hypot(u-x,v-z);
  const entries=[...porch.matchAll(/S/g)];assert.equal(entries.length,steps);
  for(const match of entries){
    const t=(match.index+.5)/porch.length,X=x+(u-x)*t,Z=z+(v-z)*t;
    // Clearance in the mapped wall/water collision field; not a playthrough.
    for(let d=2;d<=10;d+=.25)assert(field.free(X+(z-v)*d/length,Z+(u-x)*d/length,.48),a.id+' approach '+match.index);
    approaches++;
  }
  records.push([id,p.avenue,steps]);
}
assert.equal(approaches,24);assert.equal(records.length,4);assert.equal(checked.size,4);
assert.equal(associations.length,12);
console.log(JSON.stringify({alignment,approaches,records},null,2));

