/* Run from any directory with Node.js. No network or third-party modules.
 * Coordinates: map © OpenStreetMap contributors (ODbL); address pins DomoPhoto.
 * See RESIDENTIAL-ENVELOPES.md for links, interpretations and limitations. */
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
global.window=global;
require('../pripyat-map.js');
require('../project-matches.js');
require('../survey-homes.js');
const {otherStudyMatches}=JSON.parse(fs.readFileSync(path.join(__dirname,'..','civic-evidence.json')));
const homes=PRIPYAT_MAP.buildings.filter(b=>['apartments','residential','dormitory'].includes(b.type));
const byId=Object.fromEntries(homes.map(x=>[x.id,x]));
const assignments=[
  // way id, original edge count, storeys, evidence, EMRAS index or 0,
  // list of [DomoPhoto card, local X east, local Z south].
  [84141237,4,5,"photo",61,[[303029,298.99,43.25]]],
  [84141265,37,9,"series",189,[[307232,-812.35,-461.39],[335213,-873.83,-405.53]]],
  [84141294,8,5,"study",20,[[335026,938.67,68.58]]],
  [84141302,4,5,"outline",0,[[454660,-41.9,593.76],[454659,-42.27,593.76]]],
  [84141330,8,9,"series",0,[[298087,-13.59,-649.45]]],
  [84141352,12,9,"outline",0,[]],
  [84141370,16,5,"series",0,[[335205,-869.73,-621.15]]],
  [84141398,54,9,"photo",0,[]],
  [84141407,18,9,"photo",0,[[298411,-354.11,-518.37]]],
  [84141453,32,9,"photo",202,[[298080,-556.41,-312.79],[298081,-590.68,-337.37]]],
  [84141469,13,9,"series",0,[[298662,-338.83,264.49]]],
  [84141474,20,9,"series",0,[[256986,5.79,656.34],[256987,35.59,635.85]]],
  [84141487,16,5,"photo",210,[]],
  [84141522,4,5,"series",0,[[298664,-400.3,328.93]]],
  [84141554,16,5,"photo",205,[]],
  [84141561,20,9,"outline",0,[[298462,-738.21,-687.06]]],
  [84141591,4,5,"outline",0,[[298666,-48.98,192.23]]],
  [84141623,12,9,"outline",0,[[298464,-806.76,-735.1]]],
  [84141629,12,9,"series",0,[[298407,-458.05,-393.23]]],
  [84141632,12,9,"series",0,[[334896,-518.03,-236.82]]],
  [84141647,18,9,"outline",0,[[298463,-835.08,-683.34]]],
  [84141669,4,5,"series",0,[[335206,-884.26,-528.79]]],
  [84141677,14,9,"series",190,[[307272,-725.92,-509.43]]],
  [84141713,31,9,"series",0,[[106761,23.92,-492.95]]],
  [84141825,36,9,"series",0,[[298084,-558.27,236.93]]],
  [84141853,8,9,"series",186,[[335163,-1107.05,-161.59]]],
  [84141858,4,5,"study",21,[[334939,776.98,222.03]]],
  [84141865,12,9,"series",0,[[298657,-582.11,-543.0]]],
  [84141873,8,5,"outline",0,[]],
  [84141878,4,5,"outline",0,[[298997,248.69,502.5]]],
  [84141887,4,16,"series",191,[[235665,-658.86,-544.81]]],
  [84141894,10,9,"photo",0,[[298410,-399.93,-461.39]]],
  [84141915,8,9,"photo",193,[]],
  [84141940,8,9,"series",0,[[335174,-1076.87,-203.3]]],
  [245757484,16,9,"photo",194,[]],
  [529047134,4,5,"photo",0,[[298658,-267.31,274.19]]]
];
function signedDistance(x,z,points){
  let inside=false,best=Infinity;
  for(let i=0;i<points.length;i++){
    const [x0,z0]=points[i], [x1,z1]=points[(i+1)%points.length];
    const u=x1-x0,v=z1-z0;
    if((z0>z)!==(z1>z) && x<x0+u*(z-z0)/v)inside=!inside;
    const t=Math.max(0,Math.min(1,((x-x0)*u+(z-z0)*v)/(u*u+v*v||1)));
    best=Math.min(best,Math.hypot(x-x0-u*t,z-z0-v*t));
  }
  return inside?-best:best;
}
function orientedBox(edges){
  const spans=edges.map(([x,z],i)=>{
    const [u,v]=edges[(i+1)%edges.length],d=Math.hypot(u-x,v-z);
    const c=(u-x)/d,s=(v-z)/d;
    const span=a=>Math.max(...a)-Math.min(...a);
    return [span(edges.map(([x,z])=>x*c+z*s)),span(edges.map(([x,z])=>z*c-x*s))].sort((a,b)=>b-a);
  });
  return spans.sort(([a,b],[c,d])=>a*b-c*d)[0].map(x=>+x.toFixed(1));
}
const cards=new Set();
const rows=assignments.map(([key,count,levels,evidence,study,pins])=>{
  const id='w'+key,b=byId[id],p=residentialProfile(b);
  assert.equal(p.evidence,evidence,id);
  assert.equal(b.points.length,count,id);
  assert.equal(b.levels,levels,id);
  if(study){
    const map=RESIDENTIAL_MATCHES[id]?.iaea||otherStudyMatches[id];
    assert.equal(map.number,study,id);
    assert.equal(map.levels,levels,id);
  }
  if(evidence==='study'||evidence==='outline')assert(p.analog,id+': unlabelled proxy');
  if(evidence==='study')assert(study>0,id+': missing district map');
  if(evidence==='series'||evidence==='photo')assert(pins.length || (evidence==='photo' && p.archive?.length && p.seen?.length),id+': missing address or camera match');
  assert.deepEqual(p.refs||[],pins.map(v=>v[0]),id);
  for(const [card,x,z] of pins){
    assert(!cards.has(card),card+' duplicated');cards.add(card);
    const hits=homes.filter(other=>signedDistance(x,z,other.points)<0);
    assert.deepEqual(hits.map(b=>b.id),[id],card+' is outside or ambiguous');
  }
  if(p.runs){
    const axes=Object.values(p.runs).join('');
    assert(/[SL]/.test(axes),id+': no stairs');
    for(const [side,schema] of Object.entries(p.runs)){
      const i=+side;
      assert(i>=0 && i<count,id+': missing wall '+side);
      const [x,z]=b.points[i],[u,v]=b.points[(i+1)%count];
      assert(/^[WwSLsGgR_]+$/.test(schema),id+': unknown axis');
      const width=Math.hypot(u-x,v-z)/schema.length;
      assert(width>1.5 && width<6.35,id+' side '+side+' width '+width);
    }
  }
  return {id,evidence,study,family:p.family,box:orientedBox(b.points),refs:p.refs||[]};
});
assert.equal(rows.length,36);
assert.equal(homes.length,152);
assert.deepEqual(homes.filter(b=>!residentialProfile(b)).map(b=>b.id),['w84141610']);
// Approximate horizontal registration of Atomic Neighbor, 960px-wide copy.
// The camera position comes from the source image's geotag. Only the ends
// of #3 (image x=71 and 541) were used to fit effective focal length / yaw.
function imageX(way,index){
  const [x,z]=byId['w'+way].points[index];
  const dx=x+608.31255,dz=z+596.67930;
  const c=Math.cos(1.15936815726),s=Math.sin(1.15936815726);
  return 480+1483.3786396*(s*dz-c*dx)/(s*dx+c*dz);
}
const other=[[0,590],[2,623],[4,698],[6,774],[7,876]];
const residuals=other.map(([i,u])=>Math.abs(imageX(84141894,i)-u));
const alignment={meanPx:+(residuals.reduce((a,b)=>a+b)/other.length).toFixed(2),maxPx:+Math.max(...residuals).toFixed(2)};
assert(alignment.maxPx<20);
if(process.argv.includes('--json'))console.log(JSON.stringify({cards:cards.size,rows,alignment}));
else console.log('Checked',rows.length,'exteriors,',cards.size,'pins,',rows.filter(r=>r.study).length,'district markers.',alignment);
