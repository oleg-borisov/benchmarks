/* node tools/measure-hospital-east.cjs
   Approximate exterior roofline resection for the maternity block. This
   recalculates facade stations from the two manual image measurements. The
   cameras are fitted hypotheses, not GPS, survey data or EXIF intrinsics.
   Original image attribution, assumptions and limitations in HOSPITAL-EAST.md. */
'use strict';
const assert=require('node:assert/strict');
const shots=[
 {plate:10,pose:[-30.1435903,-36.7375189,63.2067243,.5156126,.7057204,-.0067194,1929.755925],
  small:[[1442,887],[1492,878],[1518,899]],
  double:[[1261,724],[1304,690],[1353,748],[1293,772]],
  large:[[841,307],[891,283],[992,344],[893,391]]},
 {plate:11,pose:[-37.6115403,-17.0004307,60.5224795,.2241544,.7117054,-.0078857,1802.196768],
  double:[[1241,652],[1298,644],[1323,714],[1262,722]],
  large:[[1049,233],[1143,220],[1163,298],[1077,304]]}
];
// Coordinates: origin at the north-west footprint corner, +x along the
// north wall eastwards, +y towards the south, +z above ground. Pixels in
// 2560 x 1440 images (origin top-left). Yaw, down-tilt and roll in radians.
function ground([x,y,z,phi,theta,roll,f],[px,py],h){
 const c=Math.cos(phi),s=Math.sin(phi),a=Math.cos(theta),b=Math.sin(theta);
 const r=Math.cos(roll),v=Math.sin(roll),u=(px-1280)/f,w=(py-720)/f;
 const right=r*u+v*w,down=r*w-v*u;
 const t=(z-h)/(a*down+b);
 return [x+t*(-s*right-c*b*down+c*a),y+t*(c*right-s*b*down+s*a)];
}
for(const shot of shots){
 for(const [name,station] of Object.entries({small:16.4,double:28.7,large:74.8})){
  if(!shot[name])continue;
  const pts=shot[name].map(p=>ground(shot.pose,p,4.35));
  const stats=i=>[Math.min(...pts.map(v=>v[i])),Math.max(...pts.map(v=>v[i]))];
  const [a,b]=stats(0);
  assert(station>a&&station<b);
  const fmt=p=>p.map(x=>+x.toFixed(1));
  console.log(shot.plate,name,{along:fmt([a,b]),depthAxis:fmt(stats(1)),modelCentre:station});
 }
}
