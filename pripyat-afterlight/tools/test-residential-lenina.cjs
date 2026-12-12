/* Offline: match mapped roof silhouettes to photographic groups, then test
 * individual physical parts and the approaches to the modeled entrances.
 * See RESIDENTIAL-LENINA.md. Map © OpenStreetMap contributors (ODbL).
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
  M115:{width:1000,height:563,pose:[-48.463699,473.167607,-65.1681425,743.663357,0.618046001,-0.844653395,-0.00898994033],
    fit:[[84141610,367,444,455,539],
         [84141646,317,410,427,424],
         [84141814,449,314,469,424],
         [84141388,563,262,599,281],
         [84141188,244,305,350,398],
         [84141869,459,183,473,264],
         [84141251,348,248,440,260],
         [84141559,362,288,458,300],
         [84141591,650,500,814,515],
         [84141302,866,167,926,174],
         [84141873,751,123,808,132],
         [84141500,559,55,576,65],
         [84141862,686,124,743,184],
         [84141618,719,239,780,316]],
    // Visible edges by way. An empty array indicates roof only.
    face:[[0],[1],[1],[],[2],[3],[1,2],[1]],
    check:[[84141609,598,320,624,433],
         [84141513,624,314,692,326],
         [84141532,617,271,683,281],
         [84141527,584,183,604,262],
         [84141546,605,182,664,191],
         [84141598,553,139,584,158],
         [84141483,600,151,658,159],
         [84141830,593,86,644,95]]},
  M108:{width:1000,height:625,pose:[332.242218,116.707775,90.4814592,680.233277,-0.946450004,-0.440805597,0.0110699311],
    fit:[[84141388,338,201,402,224],
         [84141390,797,107,882,123],
         [84141814,422,336,755,363],
         [84141646,728,388,891,606],
         [84141559,253,349,368,530],
         [84141474,147,105,207,118],
         [84141862,125,149,209,181],
         [84141591,723,174,802,231],
         [84141956,674,126,739,172],
         [84141287,396,113,421,120],
         [84141372,420,104,443,112]],
    // Visible edges by way. An empty array indicates roof only.
    face:[[3],[0]],
    check:[[84141609,465,225,691,240],
         [84141527,119,220,338,234]]},
  M202:{width:695,height:696,pose:[-68.306141,205.049482,867.40933,1119.14084,3.11123205,-0.34798625,-0.00482372],
    fit:[[84141372,185,424,262,455],
         [84141287,291,403,361,436],
         [84141324,69,557,283,628],
         [84141729,307,486,472,588],
         [84141257,30,409,119,550],
         [84141618,479,329,540,435],
         [84141316,379,424,499,469],
         [84141610,523,195,607,222],
         [84141591,277,244,418,282],
         [84141390,103,206,162,226],
         [84141302,328,601,492,685]],
    // Visible edges by way. An empty array indicates roof only.
    face:[[1,2],[3],[3]],
    check:[[84141609,484,257,622,308],
         [84141513,517,301,600,329],
         [84141532,584,329,673,359]]},
  M205:{width:1060,height:644,pose:[685.597356,195.338029,1316.01282,1027.99225,-2.71743609,-0.188883306,-0.00792952301],
    fit:[[84141500,476,326,500,334],
         [84141388,440,275,471,280],
         [84141755,230,407,350,415],
         [84141562,348,385,508,397],
         [209650387,208,382,240,390],
         [209650388,167,348,195,356],
         [84141818,140,342,172,361],
         [84141613,455,350,492,389],
         [84141771,659,347,695,354],
         [84141344,612,333,649,343],
         [84141833,711,327,744,335],
         [84141878,451,316,474,341]],
    // Visible edges by way. An empty array indicates roof only.
    face:[[3],[7]],
    check:[[84141830,383,340,454,348],
         [84141598,458,296,489,303]]},
  M210:{width:640,height:480,pose:[619.848176,137.962401,490.947859,739.741992,-1.35293602,-0.310694426,0.0242445578],
    fit:[[84141500,278,250,336,264],
         [84141838,140,201,294,216],
         [84141613,31,266,259,297],
         [209650388,141,148,177,158],
         [84141474,281,135,316,145],
         [84141818,186,154,270,169],
         [84141344,225,365,312,406],
         [84141878,359,249,535,277]],
    // Visible edges by way. An empty array indicates roof only.
    face:[[0,1,2,7],[4],[]],
    check:[[84141598,545,223,620,245],
         [84141483,470,215,538,251],
         [84141830,306,227,360,262]]},
  M212:{width:960,height:540,pose:[226.06805,112.211578,808.482687,540.087517,3.07525259,-0.447928764,-0.000388046],
    fit:[[84141500,588,195,646,212],
         [84141388,327,107,353,117],
         [84141838,339,265,399,430],
         [84141613,605,252,878,364],
         [84141862,190,181,266,244],
         [84141344,798,184,860,202],
         [84141833,853,155,898,168],
         [84141873,8,250,154,294],
         [84141878,452,177,550,218]],
    // Visible edges by way. An empty array indicates roof only.
    face:[[6,7],[2],[]],
    check:[[84141598,426,138,461,149],
         [84141527,329,134,392,159],
         [84141830,432,215,534,252]]},
  M215:{width:1024,height:768,pose:[547.497207,193.860325,717.006987,1634.46256,-2.0862228,-0.276607098,-0.04458512],
    fit:[[84141372,211,326,282,341],
         [84141287,289,340,355,356],
         [84141316,308,391,447,408],
         [84141862,228,480,551,569],
         [84141390,672,183,728,196],
         [84141591,749,276,943,296],
         [84141956,517,266,695,281],
         [84141266,336,254,507,270],
         [529047134,445,238,625,252],
         [84141388,891,358,981,384],
         [84141729,91,386,232,452],
         [84141873,15,534,189,562],
         [84141580,785,127,829,144]],
    // Visible edges by way. An empty array indicates roof only.
    face:[[3],[3],[4,0],[4],[7,1]],
    check:[[84141513,749,359,881,378],
         [84141532,718,388,859,411],
         [84141546,608,486,778,508],
         [84141483,548,533,727,555],
         [84141598,777,491,891,528]]}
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
    const sides=shot.face[index], building=byID[way],profile=residentialProfile(building);
    assert(profile?.lane && profile.archive.includes(id),way+' '+id);
    for(const side of sides){
      const [x,z]=building.points[side],[u,v]=building.points[(side+1)%building.points.length];
      const [cx,,cz]=shot.pose;
      assert((cx-x)*(z-v)+(cz-z)*(u-x)>0,way+' back-facing in '+id);
      assert(profile.seen.includes(side));
    }
    associations.push([id,way,sides]);checked.add(way);
    return order[0][1];
  });
  const control=stats(errors);
  assert(control.max<(id==='M215'?22:15) && fit.max<14,id+' '+JSON.stringify({fit,control}));
  alignment[id]={fit,control};
}
const field=new Zone.Field();
for(const a of map.buildings)field.register(a.points,'wall',a.holes);
for(const a of map.areas)if(a.type==='water')field.register(a.points,'water',a.holes);
let approaches=0;
for(const shot of Object.values(shots))for(const [id] of shot.fit)assert(!checked.has(id),'control reused in fit: '+id);
const records=[],porches=new Map(),preserved=[];
for(const a of homes){
  const p=residentialProfile(a);
  if(!p?.lane)continue;
  const id=+a.id.slice(1);
  assert.equal(p.evidence,'photo');assert(!p.analog);assert(checked.has(id));
  const links=associations.filter(v=>v[1]===id);
  assert.deepEqual(links.map(v=>v[0]).sort(),p.archive.slice().sort());
  assert.deepEqual(Array.from(new Set(links.flatMap(v=>v[2]))).sort(),p.seen.slice().sort());
  const walls=[];
  buildResidence({builder(x,z){
    assert.deepEqual([x,z],a.points[walls.length]);
    const boxes=[];walls.push(boxes);
    return {box:(...b)=>boxes.push(b),rod(){},plane(){}};
  }},a);
  assert.equal(walls.length,a.points.length);
  assert(walls.every(b=>b.length>12));
  if(p.keepNodes)preserved.push(id);
  const porch=p.runs[p.porch],landing=walls[p.porch];
  const [x,z]=a.points[p.porch],[u,v]=a.points[(p.porch+1)%a.points.length];
  const length=Math.hypot(u-x,v-z);
  const entries=[...porch.matchAll(/S/g)];assert.equal(entries.length,p.sections);
  assert.equal(landing.filter(b=>b[4]===.04 && b[5]===1.53).length,p.sections);
  for(const [k,match] of entries.entries()){
    const t=(match.index+.5)/porch.length,X=x+(u-x)*t,Z=z+(v-z)*t;
    const at=d=>[X+(z-v)*d/length,Z+(u-x)*d/length];
    for(let d=2;d<=10;d+=.25)assert(field.free(...at(d),.48),a.id+' approach '+match.index+' d='+d);
    if(k===0)porches.set(p.lane,at(5).map(Math.round));
    approaches++;
  }
  if(p.lane==='9'){
    assert.equal(a.levels,10);assert.equal(p.floors,9);
    for(const k of [3,7])assert.equal(walls[k].filter(b=>b[4]===.792 && b[5]===.084).length,16);
    assert.equal(landing.filter(b=>b[3]===3.985 && b[5]===3.749).length,1);
  }else{
    const series=RESIDENTIAL_MATCHES[a.id];
    assert.equal(series.ref,p.refs[0]);assert.equal(series.sections,p.sections);
    const front=p.runs[p.balcony],ribbon=walls[p.balcony];
    const galleries=[...front.matchAll(/[Gg]+/g)].map(t=>t[0].length);
    assert.deepEqual(galleries,p.sections===8?[5,12,5]:[14]);
    assert.equal((porch.match(/R/g)||[]).length,p.sections===8?6:2);
    const guards=ribbon.filter(b=>b[4]===.795 && b[5]===.112);
    assert.equal(guards.length,5*galleries.reduce((a,b)=>a+b));
    if(p.mapped){
      const {lo,hi,d0,d1}=p.mapped;
      const left=Math.min(...guards.map(b=>b[0]-b[3]/2)),right=Math.max(...guards.map(b=>b[0]+b[3]/2));
      assert(Math.abs(left-lo)<.02 && Math.abs(right-hi)<.02);
      assert(guards.every(b=>Math.abs(b[2]+.086-(d0+(d1-d0)*(b[0]-lo)/(hi-lo)))<.001));
    }
  }
  records.push([id,p.lane,p.sections]);
}
assert.deepEqual(preserved.sort(),[84141483,84141546]);
assert.equal(approaches,37);assert.equal(records.length,8);assert.equal(checked.size,8);
assert.equal(associations.length,26);
assert.equal(associations.filter(q=>q[2].length>0).length,23);

// A continuous walk linking porches. Use a one-metre grid and sample every
// 25 cm against the mapped walls/water only. Not a browser playthrough.
const order=['23','21','15A','15','13','9','7A','5'];
function walk(start,end){
  const key=([x,z])=>x+1000*z;
  const q=[start.concat(0)],seen=new Set([key(start)]),goal=key(end);
  for(let i=0;i<q.length;i++){
    const [x,z,d]=q[i];if(key(q[i])===goal)return d;
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const a=x+u,b=z+v,k=a+b*1000;
      if(a<0||b<150||a>310||b>650||seen.has(k))continue;
      if(![.25,.5,.75,1].every(t=>field.free(x+u*t,z+v*t,.48)))continue;
      seen.add(k);q.push([a,b,d+1]);
    }
  }
  assert.fail('No mapped path '+start+' to '+end);
}
const paths=order.slice(1).map((tag,i)=>walk(porches.get(order[i]),porches.get(tag)));
console.log(JSON.stringify({alignment,approaches,records,order,paths},null,2));
