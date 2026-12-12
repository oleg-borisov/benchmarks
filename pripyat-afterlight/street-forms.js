/* Prypiat, local lighting and square. Original meshes based on visual references only.
 * See tools/STREET-FORMS.md and tools/street-lamps.csv. X east, -Z north, metres.
 * A surveyed point is NOT a verified make, year or orientation of a luminaire.
 */
(()=>{
 'use strict';
 const {sin,cos,hypot,atan2,PI,min,max,abs}=Math,TAU=2*PI;
 const signs=[-1,1],oxide=0x87523b,oldSteel=0x68675f,iron=0x46342d;
 function surfaces(w){
  if(w.materials.postStone)return;
  for(const [name,base] of [['postStone','concrete'],['postSheet','metal'],['postRust','rust']]){
   const src=w.materials[base],m=src.clone();
   // Retain the same photographic maps and the existing colour correction, but
   // use the UVs and vertex colours of each individual casting or reflector.
   m.onBeforeCompile=src.onBeforeCompile;m.customProgramCacheKey=src.customProgramCacheKey;
   m.vertexColors=true;m.side=THREE.DoubleSide;
   if(base==='metal'){m.roughness=.69;m.metalness=.13}
   w.materials[name]=m;
  }
 }
 function frame(w,x,z,yaw){
  const c=cos(yaw),s=sin(yaw),b=w.builder(x,z,yaw);
  const local=(u,y,v)=>[x+u*c+v*s,y,z-u*s+v*c];
  function quad(mat,a,h,k,l,tint,us=0,vs=0,du=1,dv=1){
   const A=[us,vs],B=[us+du,vs],C=[us+du,vs+dv],D=[us,vs+dv];
   w.triangle(mat,a,h,k,A,B,C,tint);w.triangle(mat,a,k,l,A,C,D,tint);
  }
  // Loft between unequal, optionally off-axis elliptical rings. The inward
  // return of the section is modelled too: a view up into the bowl isn't a disk.
  function loft(y0,z0,profile,n,mat,tint,dir=1,tilt=0){
   const sample=([y,rx,rz=rx,off=0],i)=>{
    const a=TAU*(i+.5)/n,u=cos(a)*rx,v=sin(a)*rz+off;
    return local(u,y0+y+tilt*v,z0+dir*v);
   };
   for(let j=1;j<profile.length;j++){
    const a=profile[j-1],h=profile[j],col=h[4]??tint;
    const circumference=TAU*max(a[1],h[1],a[2]||0,h[2]||0);
    for(let i=0;i<n;i++){
     quad(mat,sample(a,i),sample(a,i+1),sample(h,i+1),sample(h,i),col,
      x*.141+i*circumference/n,z*.29+a[0]/2,circumference/n,(h[0]-a[0])*.48||.02);
    }
   }
  }
  return {b,local,loft,quad};
 }
 function tube(b,u,y,h,r,col,mat='rust',sides=8,z=0){
  b.rod(u,y,z,u,h,z,r,col,mat,sides);
 }
 function service(b,open){
  // Dark inset, folded metal surround and either an intact cover or an empty
  // socket, as in the close-up in the lighting archive. Entirely unpowered.
  b.box(0,.37,-.189,.156,.52,.064,0x211c19,'dark');
  for(const s of signs){
   b.box(.078*s,.37,-.223,.022,.54,.10,iron,'rust');
   b.box(0,.37+s*.26,-.223,.15,.02,.10,oxide,'rust');
   b.box(.078*s,.52,-.274,.013,.022,.012,oldSteel,'metal');
  }
  if(open){
   b.rod(-.037,.14,-.232,.008,.38,-.238,.012,0x857867,'metal');
   b.rod(.008,.38,-.238,-.016,.53,-.23,.009,iron,'metal');
   b.box(-.023,.35,-.227,.056,.12,.038,0xa7a291,'paint');
  }else{
   b.box(0,.37,-.277,.174,.548,.02,0x6e5442,'rust');
   b.box(-.039,.435,-.289,.046,.026,.008,0xb9a68a,'metal');
  }
 }
 function head(f,y,z,dir,series,detail){
  const {b,loft}=f,n=detail?16:8,orz=series==='ORZ-7-1',cobra=series==='SKZPR-500';
  const w=cobra?.174:orz?.178:.205,L=orz?.407:cobra?.354:.424;
  // A shallow cast shoe, tapered Polish shell or the deep rounded RKU housing.
  const h=orz?.145:cobra?.118:.195,shift=orz?.061:cobra?0:.036;
  const body=[
   [h,.001,.001,shift*.5],
   [h*.78,w*.73,L*.70,shift*.48],
   [.051,w*.987,L*.987],
   [.002,w,L,0,0x908779],
   [-.013,w*.91,L*.92,0,0x51453c],
   [.01,w*.87,L*.865,shift,0x494237],
   [.074,.001,.001,shift,0x9d9787]];
  loft(y,z,body,n,'postSheet',cobra?0x8c8981:0xb1afa4,dir,.095);
  if(!detail)return;
  const opening=cobra?.95:.82;
  loft(y,z,[[.012,w*1.03,L*1.01],[-.008,w*1.01,L],[-.013,w*.96,L*.96]],
    n,'postRust',0x594a40,dir,.095);
  b.rod(0,y+.016,z-.218*dir,0,y+.008,z-.076*dir,.043,0x625c4e,'metal',8);
  b.ball(0,y+.006,z+.024*dir,.053,.051,.14*opening,0xbcb8a6,'plain');
  if(!cobra)b.box(0,y-.025,z-.243*dir,.212,.031,.236,0x88877b,'metal',0,-.093*dir);
  for(const side of signs)b.box(side*w*.92,y+.013,z-.076*dir,.024,.047,.052,0x554d42,'rust');
 }
 function consoleArm(f,top,dir,series,detail){
  const {b,local,quad}=f;
  const reach=series==='ORZ-7-1'?1.56:2.08,rise=series==='ORZ-7-1'?.68:1.55;
  const z=dir*reach,y=top+rise;
  // Rusting triangular section of a folded steel arm, narrow at the tip.
  for(const s of signs){
   const wall=s*.055,end=s*.032;
   quad('postRust',local(wall,top-.126,0),local(wall,top+.131,0),
    local(end,y+.037,z),local(end,y-.04,z),s===1?0x897969:0x786357,.2,.2,.26,2.1);
  }
  for(const s of signs){
   quad('postRust',local(-.055,top+.13*s,0),local(.055,top+.13*s,0),
    local(.032,y+.038*s,z),local(-.032,y+.038*s,z),s>0?0x8f8577:0x543a2d,.31,.51,.12,2.4);
  }
  b.rod(0,y,z,0,y+.117,z+.68*dir,.037,0x787263,'metal',6);
  if(detail){
   for(const t of [.18,.87])b.rod(-.068,top+rise*t,z*t,.068,top+rise*t,z*t,.024,iron,'rust',6);
   b.rod(0,y+.035,z+.27*dir,0,y+.061,z+.412*dir,.053,0x9a9287,'metal',8);
  }
  head(f,y+.092,z+.76*dir,dir,series,detail);
 }
 function highway(w,x,z,yaw,series,pair,detail,variant){
  const f=frame(w,x,z,yaw),{b,loft}=f;
  const top=series==='ORZ-7-1'?7.26:pair?8.23:7.89;
  const pole=detail?[[0,.206],[.11,.2,.2,0,0x716e5f],[.86,.191],[top-.14,.107]]:[[0,.201],[top-.14,.107]];
  loft(0,0,pole,8,'postStone',variant%3?0xaca99a:0x99978c);
  if(detail){
   service(b,variant%4===1);
   for(const y of [2.83,3.29,top-1.08])tube(b,0,y,y+.031,.203-y*.011,0x5d4a3e);
   // A slack loop under the head bracket. No implied span between unmapped poles.
   const ps=[[.06,top-.25,0],[.19,top-.54,.03],[.217,top-.68,.067],[.168,top-.75,.093],[.097,top-.61,.11]];
   for(let i=1;i<ps.length;i++)b.rod(...ps[i-1],...ps[i],.009,0x3d352c,'plain',5);
   b.plane(0,.079,0,1.08,1.08,0x453924,'contact',0,-PI/2);
  }
  tube(b,0,top-.27,top+.155,.149,variant%3?0x7d5d49:0x9b8270,'rust',8);
  if(pair)consoleArm(f,top,-1,series,detail);
  else if(series!=='ORZ-7-1')b.box(0,top-.09,-.46,.136,.128,.86,0x6d5140,'rust');
  consoleArm(f,top,1,series,detail);
  b.block(0,0,.37,.38);
 }
 function parkLight(w,x,z,yaw,variant){
  // The glass panes are gone, exposing the tapered stiles and the inner socket.
  const {b,loft}=frame(w,x,z,yaw),top=3.12+(variant%3)*.035;
  tube(b,0,.006,.42,.094,iron);
  tube(b,0,.31,top,.048,0x775142);
  loft(top,0,[[0,.043],[.066,.118],[.086,.12],[.095,.071],[.104,.001]],12,'postRust',0x453731);
  tube(b,0,top+.08,top+.186,.032,0x615048);
  for(let i=0;i<4;i++){
   const a=TAU*(i+.5)/4,dx=sin(a),dz=cos(a);
   b.rod(dx*.104,top+.078,dz*.104,dx*.237,top+.622,dz*.237,.012,0x392e2a,'rust',5);
  }
  loft(top,0,[[.59,.002],[.59,.27],[.616,.272],[.687,.046],[.688,.001]],16,'postRust',0x4c3b32);
  tube(b,0,top+.684,top+.719,.014,oldSteel);
  b.block(0,0,.19,.19);
 }
 function mayak(w,x,z,paint,state){
  const {b,loft}=frame(w,x,z,0),top=2.86;
  tube(b,0,.012,.85,.063,paint,'metal');
  tube(b,0,.85,top,.032,paint,'metal');
  tube(b,0,.814,.85,.07,0x59483c);
  tube(b,0,top-.058,top+.035,.051,iron);
  b.box(0,.076,0,.229,.074,.229,0x8d8677,'stone');
  for(const s of signs)for(const r of signs)tube(b,s*.078,.111,.137,.011,oxide,'rust',6,r*.078);
  if(!state)return;
  loft(top,0,[[0,.038],[.068,.063],[.098,.097],[.125,.094],[.129,.003]],16,'postSheet',0x827969);
  if(state===1)return;
  // Characteristic three-part Mayak: opal shoulder, weather cap and top finial.
  loft(top,0,[[.119,.09],[.236,.171],[.251,.171],[.345,.106],[.349,.001]],16,'postSheet',0xdfdcca);
  loft(top,0,[[.345,.112],[.358,.116],[.379,.032],[.381,.001]],16,'postSheet',0x8d8676);
  tube(b,0,top+.375,top+.409,.016,iron);
 }
 function nearest(x,z,roads){
  let d=Infinity,yaw=0,rid='';
  for(const r of roads){
   if(['footway','path','pedestrian','steps'].includes(r.type))continue;
   for(let i=1;i<r.points.length;i++){
    const [u,v]=r.points[i-1],[a,b]=r.points[i],dx=a-u,dz=b-v;
    const t=max(0,min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));
    const p=u+dx*t-x,q=v+dz*t-z,e=hypot(p,q);
    if(e<d){d=e;yaw=atan2(p,q);rid=r.id}
   }
  }
  return {d,yaw,rid};
 }
 const near=(x,z,a,b)=>hypot(x-a,z-b)<.08;
 function specification(map,x,z){
  let {d,yaw,rid}=nearest(x,z,map.roads);
  let kind=d>14?'open-cage':'RKU01',pair=false,source='3-2',evidence='city-analogue';
  if(near(x,z,-264.81,-670.72)||near(x,z,-252.38,-652.97)){
   kind='ORZ-7-1';source='4-1';evidence='school-forecourt';
   // Project away from the open forecourt instead of auto-aiming at the road.
   yaw=atan2(12.43,17.75)+(x<-260?PI:0);
  }else if(near(x,z,75.45,45.94)){
   kind='SKZPR-500';source='3-2';evidence='corner-vicinity';
  }else if(near(x,z,-741.61,-571.67)||near(x,z,-1020.39,-376.46)){
   kind=x<-800?'ORZ-7-1':'RKU01';source='1-3';evidence='avenue-series';pair=true;
  }
  return {x,z,yaw,kind,pair,evidence,source,rid};
 }
 window.mappedStreetLights=map=>(map.lamps||[]).map(([x,z])=>specification(map,x,z));
 window.buildStreetLighting=function(w,map,R,streetWidth){
  surfaces(w);
  const lamps=window.mappedStreetLights(map),occupied=[],stats=w.streetLightAudit={lamps,candidates:0,estimated:0};
  for(const [i,p] of lamps.entries()){
   const {x,z,yaw,kind,pair}=p;
   p.built=w.field.free(x,z,.2);
   if(!p.built)continue;
   occupied.push([x,z]);
   if(kind==='open-cage')parkLight(w,x,z,yaw,i);
   else highway(w,x,z,yaw,kind,pair,true,i);
  }
  // Inferred street rhythm, not additional surveyed points. Keep the existing
  // random stream aligned for all following layers, even at rejected placements.
  for(const r of map.roads)if(r.type==='tertiary'||r.type==='residential')for(let i=1;i<r.points.length;i++){
   const [x,z]=r.points[i-1],[a,b]=r.points[i],d=hypot(x-a,z-b),dx=(a-x)/d,dz=(b-z)/d;
   const offset=streetWidth[r.type]*.58+.76;
   for(let j=8;j<d-2;j+=32){
    const side=R()>.5?1:-1,u=x+dx*j+side*dz*offset,v=z+dz*j-side*dx*offset;
    stats.candidates++;
    if(occupied.some(([p,q])=>hypot(u-p,v-q)<14)||!w.field.free(u,v,.24))continue;
    const pair=r.type==='tertiary',id=stats.candidates;
    const kind=pair?id%2?'RKU01':'ORZ-7-1':id%4?'RKU01':'SKZPR-500';
    highway(w,u,v,atan2(-side*dz,side*dx),kind,pair,false,id);
    occupied.push([u,v]);stats.estimated++;
   }
  }
 };
 function sapling(w,local,u,v,h,type,variant){
  // Localised volunteers seen beside the sheets in 2018. Never delete or
  // move a surveyed tree. This record sits inside an already solid footprint.
  const [x,,z]=local(u,0,v);
  w.trees.push({x,z,h,type,variant,shade:.79+variant*.065,yaw:x*7.67+z});
 }
 function wildBed(w,f,x,y,z,width,depth,seed){
  const {b,local,quad}=f;
  let state=seed;
  const r=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
  // Windrows of irregular arched blades and narrow woody shoots, anchored in
  // the soil. No billboard geometry, and no global random calls.
  for(let i=0;i<Math.floor(width*depth*5);i++){
   const u=x+(r()-.5)*width,v=z+(r()-.5)*depth;
   const h=.085+.33*r()**2;
   for(let j=0;j<8;j++){
    const a=TAU*r(),dx=sin(a),dz=cos(a),l=h*(.37+r());
    const colour=[0x998253,0x92834f,0x6a643a,0x716134,0x82744d][(r()*5)|0];
    const x0=u+dx*.044,z0=v+dz*.044,m=.013*r()+.004;
    const g=(v,k,t)=>local(x0+dx*v*l+dz*m*k,y+t*l,z0+dz*v*l-dx*m*k);
    quad('postSheet',g(0,-1,0),g(0,1,0),g(.194,.62,.65),g(.194,-.62,.65),colour,0,0,.03,.13);
    quad('postSheet',g(.194,-.62,.65),g(.194,.62,.65),g(.561,.03,.87),g(.561,-.03,.87),colour,0,.13,.03,.08);
   }
   if(i%4===0)b.plane(u,y+.009,v,.61,.53,0x493721,'contact',0,-PI/2);
  }
 }
 function brush(b,x,y,z,n,seed){
  // Sparse woody volunteers. Thorny stems in the empty basin interrupt the rim.
  for(let i=0;i<n;i++){
   const a=2.4*i+seed,t=.084+(.041*i)% .2,dx=sin(a)*t,dz=cos(a)*t;
   const h=.14+.31*abs(sin(i*3.47+seed));
   b.rod(x,y,z,x+dx,y+h,z+dz,.0068,0x765034,'rust',5);
   b.rod(x+dx*.53,y+h*.53,z+dz*.53,x+dx*.5+dz*.72,y+h*.88,z+dz*.45-dx*.56,.0048,0x675039,'wood',4);
  }
 }
 function basin(w,area,flip){
  // Fit the two independently surveyed four-corner outlines, rather than
  // cloning a single 8.7 x 7.1 box. Keep collision on the original polygons.
  const p=area.points,[a,h,k]=p,mid=Zone.bounds(p);
  const a0=flip?0:1,a1=(a0+1)%4;
  const yaw=atan2(p[a0][1]-p[a1][1],p[a1][0]-p[a0][0]);
  const F=frame(w,mid.x,mid.z,yaw),{b,local,quad}=F;
  const W=hypot(p[a1][0]-p[a0][0],p[a1][1]-p[a0][1]),
   D=flip?hypot(h[0]-k[0],h[1]-k[1]):hypot(h[0]-a[0],h[1]-a[1]);
  w.field.register(p,'wall');
  // No hole is cut through the continuous paving terrain. The residual depth
  // is deliberately small; the chipped coping and dry floor sit above grade.
  w.parcel(p,.079,'paving',0x77705e,2.77);
  for(let i=0;i<4;i++){
   const [x,z]=p[i],[u,v]=p[(i+1)%4],len=hypot(x-u,z-v),angle=atan2(z-v,u-x);
   const edge=w.builder((x+u)/2,(z+v)/2,angle);
   edge.box(0,.121,0,len,.18,.172,0xa69e8e,'tile');
   const count=Math.ceil(len/.86);
   for(let j=0;j<count;j++){
    const t=(j+.5)/count-.5;
    edge.box(len*t,.218+sin(j*3.5+i)*.008,0,len/count-.013,.054,.235,
     j%3?0x9a9687:0x898778,'stone',0,0,.009*sin(j*2.7));
   }
  }
  // Cantilevered concrete sheet on the outer half. In the 2018 oblique
  // views the underside stays open. Edges rise away from a shallow trough.
  const sign=flip?-1:1,span=W*.465;
  const sheet=(i,j,dy=0)=>local(i*span,.476+abs(i)*.312+(.5-j)*.032+dy,sign*D*(.032+j*.469));
  const thickness=-.115;
  for(let i=-1;i<=1;i++)if(i!==0){
   const f0=sheet(0,0),f1=sheet(i,0),f2=sheet(i,1),f3=sheet(0,1);
   const g0=sheet(0,0,thickness),g1=sheet(i,0,thickness),g2=sheet(i,1,thickness),g3=sheet(0,1,thickness);
   quad('postStone',f0,f1,f2,f3,0xa09d91,i*.32,0,W*.2,D*.18);
   quad('postStone',g0,g1,g2,g3,0x625e51,.7,.14,W*.2,D*.18);
   for(const [u,v,q,r] of [[f0,f1,g1,g0],[f1,f2,g2,g1],[f2,f3,g3,g2]])
    quad('postStone',u,v,q,r,0x80776a,.1,.7,1.67,.054);
   const angle=i*atan2(.312,span);
   for(let j=1;j<=6;j++){
    const s=j/7;
    b.box(i*span*s,.48+s*.312,sign*D*.266,.011,.011,D*.468,0x504d43,'plain',0,.032/(D*.469)*sign,angle);
   }
  }
  b.box(0,.238,sign*D*.324,W*.204,.397,D*.258,0x655f54,'stone');
  b.plane(0,.083,sign*D*.25,W*1.3,D*.788,0x2a2119,'contact',0,-PI/2);
  wildBed(w,F,0,.086,-sign*D*.238,W*.91,D*.396,flip?31:65);
  sapling(w,local,-W*.302,-sign*D*.163,flip?4.7:5.7,3,flip?0:1);
  sapling(w,local,W*.422,-sign*D*.411,flip?13.5:9.1,2,flip?1:2);
  for(let i=0;i<25;i++){
   const x=sin(i*13.97)*W*.44,z=sign*(-.25+.185*cos(i*16.69))*D;
   b.box(x,.082+.011*(i%3),z,.103+(i*.197% .14),.034,.137,0x726953,'stone',i*.43,.04,.12);
   if(i%4===0)brush(b,x,.079,z,5,i*.871);
  }
 }
 function bench(b,x,z,variant){
  // Broad grain rails on separated precast feet, open below. Some enamel
  // survives on the sides; the high, exposed top edges have worn to timber.
  const enamel=[0x724735,0x4c5856,0x63705a][variant];
  for(const s of signs){
   const u=x+s*1.05;
   b.box(u,.077,z,.25,.102,.492,0x777169,'stone');
   b.box(u,.23,z,.178,.29,.357,0xb5b0a5,'concrete');
   b.box(u,.36,z,.237,.071,.506,0x574639,'rust');
   for(const r of signs)b.box(u,.357,z+r*.187,.244,.092,.032,0x473d35,'metal');
  }
  for(let i=-1;i<=1;i++){
   if(variant===0&&i===1){
    b.box(x-.729,.431,z+.154,1.263,.084,.144,0x867159,'wood',.009,0,-.024);
    continue;
   }
   const v=z+i*.154;
   b.box(x,.435,v,2.738,.094,.145,enamel,'wood',0,0,.002*(variant-1));
   b.box(x,.485,v,2.704,.012,.135,i%2?0x97856b:0x796c59,'wood');
   for(const s of signs)tube(b,x+1.05*s,.491,.496,.014,iron,'rust',6,v);
  }
  b.plane(x,.06,z,3.54,.99,0x33281c,'contact',0,-PI/2);
  b.block(x,z,2.733,.47);
 }
 window.buildSquareFurniture=function(w,map){
  surfaces(w);
  const outline=key=>map.areas.find(a=>a.landmark===key);
  const south=outline('fountainSouth'),north=outline('fountainNorth');
  if(!south||!north)return;
  basin(w,south,false);basin(w,north,true);
  const p=Zone.bounds(south.points),q=Zone.bounds(north.points);
  const x=(p.x+q.x)/2,z=(p.z+q.z)/2,yaw=atan2(p.z-q.z,q.x-p.x);
  const F=frame(w,x,z,yaw),{b,local}=F;
  // The grouping and its axis are constrained by the archive. Number, colour
  // loss and exact locations inside the strip are estimates, not OSM nodes.
  b.box(0,.08,-.32,9.21,.146,2.74,0x594a35,'stone');
  for(const s of signs){
   b.box(4.567*s,.141,-.32,.127,.237,2.87,0x958f79,'stone');
   b.box(0,.141,-.32+1.35*s,9.011,.237,.125,0x948f82,'concrete');
  }
  b.block(0,-.32,9.21,2.79);
  const surface=[[-4.5,-1.59],[4.5,-1.59],[4.5,.95],[-4.5,.95]].map(([u,v])=>{
   const [a,,c]=local(u,0,v);return [a,c];
  });
  w.parcel(surface,.17,'earth',0x9d987e,3.8);
  wildBed(w,F,0,.182,-.32,8.94,2.51,179);
  sapling(w,local,-2.61,.12,18.3,2,1);
  sapling(w,local,-2.17,-.37,11.6,2,0);
  sapling(w,local,.16,-.44,6.12,3,0);
  sapling(w,local,3.46,-.22,8.8,2,2);
  for(let i=0;i<3;i++)bench(b,2.825*(i-1),1.297,i);
  for(const [u,v,tone,state] of [[-4.18,-1.23,0x526265,0],[-1.4,-1.23,0x904635,1],[1.41,-1.23,0x435a68,0],[4.18,-1.23,0xb4a877,2]]){
   const [a,,c]=local(u,0,v);mayak(w,a,c,tone,state);
  }
  for(let i=0;i<27;i++){
   const u=4.2*cos(i*1.47+.5),v=-.3+sin(i*4.44)*1.03;
   brush(b,u,.17,v,6,i*1.213);
   b.box(u,.156,v,.24,.046,.16,0x60533e,'stone',i*.43,.15,.13);
  }
 };
})();
