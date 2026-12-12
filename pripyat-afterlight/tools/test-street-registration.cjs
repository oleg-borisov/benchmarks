/*
 * Offline cross-check of the addresses in RESIDENTIAL-STREETS.md.
 * Way positions © OpenStreetMap contributors (ODbL).
 * DomoPhoto: building/<id>/ point labels converted to the local metric grid.
 * Not geodetic coordinates or a claim that the imagery is orthorectified.
 */
'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../pripyat-map.js');
require('../project-matches.js');
require('../survey-homes.js');
const homes=PRIPYAT_MAP.buildings.filter(b=>['apartments','dormitory','residential'].includes(b.type));
const byId=Object.fromEntries(homes.map(x=>[x.id,x]));
const checks=[
  // way id, address card, local X east, local Z south
  [84141205,298502,168.97,17.93],
  [84141223,298489,563.88,198.94],
  [84141229,298495,338.48,-115.41],
  [84141257,454665,-159.23,482.76],
  [84141266,298669,-240.48,323.71],
  [84141281,298498,287.44,-8.14],
  [84141290,334937,683.47,365.80],
  [84141372,298040,-104.30,484.43],
  [84141388,315602,135.06,305.46],
  [84141394,298484,569.47,319.62],
  [84141480,335218,-365.65,-617.43],
  [84141524,335219,-323.93,-782.02],
  [84141544,335345,-166.34,-815.91],
  [84141556,298487,616.41,290.94],
  [84141598,315601,225.60,434.71],
  [84141625,335341,-165.59,-892.25],
  [84141646,334936,189.09,111.41],
  [84141708,298493,454.35,-100.14],
  [84141760,335216,-423.40,-722.07],
  [84141888,335220,-288.54,-658.02],
  [84141939,298494,408.52,-125.09],
  [84141956,298668,-154.79,264.49],
  [173565364,335340,-268.04,-831.92],
  [279284201,298671,-324.67,392.99],
  [296803008,298501,232.30,-27.51]
];
function distance(x,z,points){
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
const matches=checks.map(([way,card,x,z])=>{
  const [a,b]=homes.map(h=>({id:h.id,d:distance(x,z,h.points)})).sort((u,v)=>u.d-v.d);
  assert.equal(a.id,'w'+way,'Unexpected way for '+card);
  assert(a.d<0 || (card===335340 && a.d<.7 && b.d>68),'Card outside outline: '+card);
  assert(b.d>8,'Ambiguous address: '+card);
  if(RESIDENTIAL_MATCHES[a.id])assert.equal(RESIDENTIAL_MATCHES[a.id].ref,card);
  const {family,evidence}=residentialProfile(byId[a.id]);
  return {id:a.id,card,offsetM:+a.d.toFixed(2),nextM:+b.d.toFixed(2),family,evidence};
});
assert.equal(matches.filter(o=>o.offsetM<=0).length,24);
// v9 addresses the previously series-only w84141480 using the named
// comparison in RESIDENTIAL-DISTRICT-FIVE.md. RESIDENTIAL-LENINA.md
// verifies both offset wings of w84141598 independently in v11.
assert.deepEqual(matches.filter(o=>o.evidence==='photo').map(o=>o.id).sort(),[
  'w84141257','w84141266','w84141372','w84141388','w84141480','w84141598','w84141646','w84141888','w84141956'
]);
// Projection of the roof corners on a 960x640 reference, estimated using
// ONLY the two foreground roofs, not the three background roofs.
// Dana Sacchetti / IAEA 02710148, see RESIDENTIAL-STREETS.md for details.
function project([x,z]){
  const X=x+185.80219089,Y=15.16-49.65024903,Z=z-180.41956582;
  const yaw=-.173689836, pitch=-.261262834, roll=-.019392284, focal=1177.569714;
  const {cos,sin}=Math;
  const u=-cos(yaw)*X+sin(yaw)*Z,forward=sin(yaw)*X+cos(yaw)*Z;
  const v=-cos(pitch)*Y+sin(pitch)*forward,d=sin(pitch)*Y+cos(pitch)*forward;
  return [480+focal*(u*cos(roll)-v*sin(roll))/d,320+focal*(v*cos(roll)+u*sin(roll))/d];
}
const fit=[
  [84141956,2,429,374],[84141956,3,361,353],
  [84141266,0,407,338],[84141266,1,475,359],[84141266,2,935,219],[84141266,3,869,214]
];
const independent=[
  [84141257,0,133,182],[84141257,1,185,180],[84141257,2,204,130],[84141257,3,167,133],
  [84141668,0,369,193],[84141668,1,432,189],[84141668,2,382,133],[84141668,3,344,133],
  [84141578,0,684,213],[84141578,1,747,207],[84141578,2,597,140],[84141578,3,554,143]
];
function residual(points){
  const r=points.map(([way,index,x,y])=>{
    const [u,v]=project(byId['w'+way].points[index]);
    return Math.hypot(u-x,v-y);
  });
  return {count:r.length,meanPx:+(r.reduce((s,n)=>s+n,0)/r.length).toFixed(2),maxPx:+Math.max(...r).toFixed(2)};
}
const foreground=residual(fit),background=residual(independent);
assert(foreground.maxPx<5 && background.maxPx<21);
if(process.argv.includes('--json'))console.log(JSON.stringify({matches,foreground,background}));
else console.log('Checked 25 address cards; 24 inside + 1 within 0.7m.',{foreground,background});
