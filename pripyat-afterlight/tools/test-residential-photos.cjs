/* Cross-check six photo associations against neighbouring mapped buildings.
 * Node.js, offline. See RESIDENTIAL-PHOTOS.md for the source images and limits.
 * Map geometry © OpenStreetMap contributors (ODbL).
 */
'use strict';
const assert=require('node:assert/strict');
global.window=global;
for (const f of ['pripyat-map','project-matches','survey-homes','residences']) require('../'+f+'.js');
const byID=Object.fromEntries(PRIPYAT_MAP.buildings.map(b=>[b.id.slice(1),b]));

// The fixed camera poses below are approximate fits, not EXIF or survey
// records. Manual readings use the whole image scaled to the indicated size.
// Each group is [OSM way, [zero-based roof vertex or -1 for projected
// vertex mean, image u, image v], ...]. A check point was not in the fit.
const shots={
  SS10:{
    size:[1024,576], pose:[-370.0864,164.68412,9.04837,828.81222,-1.56448,-.44195,.00096],
    fit:[[84141398,[52,499,472],[53,528,499],[0,657,440],[1,627,414],[2,661,404],[3,573,343],[4,537,354],[32,390,268],[33,516,358]]],
    check:[[84141702,[-1,382,116]],[84141880,[-1,722,333]]], limits:[13,13]
  },
  BS06:{
    size:[1024,694], pose:[-1332.93075,78.37278,-521.54114,1613.73056,1.05954,-.08834,.00351],
    fit:[[84141580,[4,469,244],[1,421,244]],[84141390,[0,590,238],[2,548,238]],
         [84141554,[1,252,340],[14,444,349]],[84141487,[1,736,351],[14,952,358]]],
    check:[[84141620,[-1,623,328]],[84141453,[-1,97,310]]], limits:[14,8]
  },
  K1601:{
    size:[990,630],pose:[-181.98249,52.29687,151.26589,1197.19376,-.43285,-.31535,-.00455],
    fit:[[529047134,[0,277,560],[1,821,202],[2,759,192],[3,165,511]],[84141266,[0,115,238],[1,166,250],[2,550,140]]],
    check:[[84141956,[2,123,266],[3,78,254]],[9401399,[0,899,102],[3,948,109]]], limits:[25,21]
  },
  K1612:{
    size:[990,660],pose:[-483.193963,77.70037,182.4972,1903.55215,1.435939,-.144742,.0014765],
    fit:[[84141390,[0,355,244],[1,298,236],[2,76,248],[3,133,260]],[84141956,[0,537,366],[1,490,373],[2,919,451],[3,960,444]]],
    // The handheld reverse view has the weakest depth extrapolation. Use
    // this only as corroboration of the balcony groups, not for dimensions.
    check:[[529047134,[0,504,467],[3,544,458]]], limits:[10,45]
  },
  M523:{
    size:[1060,596],pose:[-905.56064,302.84648,-761.03644,584.81191,.83142,-.39969,.00364],
    fit:[[84141727,[13,270,451],[14,378,466],[12,289,447],[15,374,459]],
         [84141890,[1,389,461],[2,411,466],[3,435,430],[0,410,427]],
         [84141887,[1,500,481],[2,523,484],[3,537,443],[0,513,441]]],
    check:[[84141915,[0,611,442],[1,611,452],[6,673,460],[7,673,448]],[245757484,[0,688,450],[3,683,395],[4,667,395]]],
    limits:[10,8]
  },
  M501:{
    size:[1100,687],pose:[-865.50548,465.34150,-1225.36724,886.67292,.58546,-.4042,-.00039],
    fit:[[84141727,[13,571,506],[14,664,506],[12,572,498],[15,661,496]],
         [84141890,[1,688,491],[2,710,491],[3,701,465],[0,683,465]],
         [84141887,[1,774,491],[2,799,492],[3,783,465],[0,763,465]]],
    check:[[84141915,[0,819,461],[1,823,466],[6,870,466],[7,863,460]],[245757484,[0,875,460],[3,839,423],[4,828,423]]],
    limits:[13,15]
  }
};

function project({size:[w,h],pose:[X,Y,Z,f,yaw,pitch,roll]},building){
  const c=Math.cos,s=Math.sin;
  const dy=building.levels*2.92+.58-Y;
  return building.points.map(([x,z])=>{
    const dx=x-X,dz=z-Z,forward=s(yaw)*dx+c(yaw)*dz;
    const u=-c(yaw)*dx+s(yaw)*dz,v=-c(pitch)*dy+s(pitch)*forward;
    const d=s(pitch)*dy+c(pitch)*forward;
    assert(d>0);
    return [w/2+f*(u*c(roll)-v*s(roll))/d,h/2+f*(v*c(roll)+u*s(roll))/d];
  });
}
function residuals(shot,field) {
  const err=shot[field].flatMap(([way,...observed])=>{
    const points=project(shot,byID[way]);
    const center=[0,1].map(k=>points.reduce((s,p)=>s+p[k]/points.length,0));
    return observed.map(([i,u,v])=>{
      const [x,y]=i===-1?center:points[i];
      return Math.hypot(u-x,v-y);
    });
  });
  return {count:err.length,mean:+(err.reduce((a,b)=>a+b)/err.length).toFixed(2),max:+Math.max(...err).toFixed(2)};
}
const alignment={};
for(const [id,shot] of Object.entries(shots)){
  const fit=residuals(shot,'fit'), check=residuals(shot,'check');
  assert(fit.max<shot.limits[0] && check.max<shot.limits[1],JSON.stringify({id,fit,check}));
  alignment[id]={fit,check};
}

// These are not merely catalogue upgrades: test the rebuilt three-dimensional
// features on the correct wall, in addition to the general geometry audit.
function mesh(way) {
  const walls=[];
  const home=byID[way],profile=residentialProfile(home);
  assert.equal(profile.evidence,'photo');assert(!profile.analog);
  assert(profile.archive.some(name=>shots[name] && [...shots[name].fit,...shots[name].check].some(a=>a[0]===way)));
  buildResidence({builder(x,z,rot){
    const ix=walls.length;
    assert.deepEqual(home.points[ix],[x,z]);
    const boxes=[];walls.push(boxes);
    return {box:(...p)=>boxes.push(p),rod(){},plane(){}};
  }},home);
  assert.equal(walls.length,home.points.length);
  for(const ix of profile.seen)assert(walls[ix]?.length);
  return [profile,walls];
}
const [court,ten]=mesh(84141398);
assert(ten[36].some(b=>b[3]===.449 && b[5]===.412)); // detached pier, SS09
assert(ten[27].some(b=>b[3]===2.897 && b[5]===1.517)); // steel awning, SN11
assert(ten[32].filter(b=>b[3]===.033 && b[4]===.582).length>20);
assert.equal(court.runs[38],'WWWW');
for(const id of [84141487,84141554]){
  const [p,walls]=mesh(id);
  const front=[1,3,5,7,9,11,13];
  assert.equal(front.map(i=>p.runs[i]).join(''),'WwSwW'.repeat(6));
  assert.equal(front.flatMap(i=>walls[i]).filter(b=>b[3]===2.268 && b[5]===.347).length,6);
}
const [a,south]=mesh(84141915), [b,west]=mesh(245757484);
assert.equal(a.study,193);assert.equal(b.study,194);
assert.equal(a.runs[0],'GggG');assert.equal(b.runs[15],undefined);
assert.equal(south[0].filter(v=>v[4]===.964).length,36);
assert.equal(west[15].filter(v=>v[4]===.964).length,0);
const [k,eighteen]=mesh(529047134);
assert.equal(k.runs[0].match(/R/g).length,2);
assert.equal(eighteen[0].filter(v=>v[3]===2.316 && v[5]===.839).length,16);
assert.equal(eighteen[3].filter(v=>v[4]===.964).length,20);
assert.equal(eighteen[3].filter(v=>v[4]===.066 && v[6]===0x513f38).length,4);
console.log(JSON.stringify({exteriors:6,alignment},null,2));

