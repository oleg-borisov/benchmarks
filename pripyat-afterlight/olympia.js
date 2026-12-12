'use strict';
// Olimpiia, Naberezhna 6, Pripyat. Original site-specific exterior model.
// Footprint w84141584, entrance n7254079949 © OpenStreetMap contributors.
// Evidence, uncertain parts and matched view: tools/OLYMPIA.md.
(()=>{
 const T=THREE,P=Math.PI,A=.6621448092701101,C=Math.cos(A),S=Math.sin(A);
 const at=(x,z)=>[-180.5+C*x+S*z,-293.97-S*x+C*z];
 const world=(x,y,z)=>{const [u,v]=at(x,z);return [u,y,v]};
 const tint=0xd7c8a9,dark=0x454239,chalk=0xddd9c9,oxide=0x834f35,oil=0x3b342a;
 // Pale sand-lime masonry. Physical course size survives wall subdivisions,
 // window reveals and changes in the terrain datum. The strongly eroded
 // foreground sill has actual separate bricks on top of recessed mortar.
 function masonry(m,height){
  const mat=new T.MeshStandardMaterial({roughness:.93,normalMap:m.concrete.normalMap,
   normalScale:new T.Vector2(.31,.33)});
  mat.customProgramCacheKey=()=> 'olympia-coursing-v1';
  mat.onBeforeCompile=g=>{
   g.uniforms.olyGrit={value:m.concrete.map};g.uniforms.olyCrust={value:m.civicGrime.map};
   g.uniforms.olyBase={value:height};
   g.vertexShader='varying vec2 courseXY; uniform float olyBase;\n'+g.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    vec3 oq=(instanceMatrix*vec4(position,1.)).xyz;
    vec3 onorm=normalize(mat3(instanceMatrix)*normal);
    vec2 ux=vec2(${C},-${S}),uz=vec2(${S},${C});
    vec2 diff=oq.xz+vec2(180.5,293.97);
    courseXY=vec2(dot(diff,abs(dot(onorm.xz,ux))>.65?uz:ux),oq.y-olyBase);
    if(abs(onorm.y)>.65)courseXY.y=dot(diff,uz);
    #ifdef USE_NORMALMAP
     vNormalMapUv=courseXY*vec2(1.13,1.53);
    #endif
   `);
   g.fragmentShader='varying vec2 courseXY; uniform sampler2D olyGrit,olyCrust;\n'+g.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 q=courseXY;
    float grit=texture2D(olyGrit,q*vec2(2.23,2.77)).r;
    float flake=texture2D(olyCrust,q*vec2(.91,.70)).g;
    float damp=texture2D(olyGrit,q*vec2(.37,.45)).b;
    float runoff=texture2D(olyCrust,q*vec2(1.37,.19)).r;
    vec2 moduleSize=vec2(.260,.096);
    vec2 ogrid=(q+.005*(grit-.2))/moduleSize;
    ogrid.x+=.5*mod(floor(ogrid.y),2.);
    vec2 centre=fract(ogrid)-.5;
    float sampleID=fract(52.982*.97*fract(dot(floor(ogrid),vec2(.06711056,.00583715))));
    vec2 seam=(.5-abs(centre))*moduleSize;
    float joint=min(seam.x,seam.y)+.018*(flake-.12)-.0035*sampleID;
    float aa=clamp(.65*length(fwidth(q)),.0008,.042);
    float face=smoothstep(.004-aa,.004+aa,joint);
    float edge=1.-smoothstep(.004,.012+aa,joint);
    float moss=(1.-smoothstep(.08,.98,q.y+.7*grit))*clamp(1.07-1.6*runoff,.33,.92);
    vec3 lime=mix(vec3(.79,.70,.58),vec3(1.02,1.03,1.06),sampleID);
    lime*=mix(.48,1.,face)*(1.+.18*edge*sign(centre.y));
    lime*=clamp(.48+.69*grit+.78*damp+.74*flake+.57*runoff,.38,1.25);
    diffuseColor.rgb*=lime*mix(vec3(1.),vec3(.44,.49,.33),moss);
   `);
  };
  m.olympiaLime=mat;
 }
 window.buildOlympia=function(host,site){
  const w=new Zone.World(host.root,host.materials,host.field);
  w.layer='detail';w.cell=1e5;host.olympiaBounds=Zone.bounds(site.points);
  masonry(w.materials,w.field.groundY(...at(23.4,-13)));
  const make=(x=0,z=0,a=0)=>w.builder(...at(x,z),A+a),b=make();
  let seed=84141584;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const shade=(col,p=.67,d=.40)=>new T.Color(col).multiplyScalar(p+r()*d);
  const H=4.06,L=3.53,F=.313,W='olympiaLime';
  // In each face basis, along the wall is +u and outside is +v.
  function face(x,z,a){
   const f=make(x,z,a),c=Math.cos(a),s=Math.sin(a);
   f.pt=(u,y,v)=>world(x+c*u+s*v,y,z-s*u+c*v);
   f.chip=(q1,q2,q3,mat='vitre',color=0xffffff)=>{
    const uv=q=>[q[0],q[1]];
    w.triangle(mat,f.pt(...q1),f.pt(...q2),f.pt(...q3),uv(q1),uv(q2),uv(q3),color);
   };
   return f;
  }
  function box(f,l,r,y1,y2,front,depth,col=tint,mat=W){
   if(r>l&&y2>y1)f.box((l+r)/2,(y1+y2)/2,front-depth/2,r-l,y2-y1,depth,col,mat);
  }
  function slab(x1,x2,z1,z2,y1,y2,col,mat){
   b.box((x1+x2)/2,(y1+y2)/2,(z1+z2)/2,x2-x1,y2-y1,z2-z1,col,mat);
  }
  function close(x1,x2,z1,z2){
   b.block((x1+x2)/2,(z1+z2)/2,x2-x1,z2-z1);
  }
  // The documented, stripped glazed frontage is open; service and kitchen
  // volumes and the lower western bay are NOT assumed traversable.
  close(0,6.03,-21.54,0);close(6,15.12,-19.49,0);
  close(15.12,29.88,-19.49,-5.31);close(29.88,46.81,-19.39,.74);
  close(29.88,30.47,-19.49,-19.39);
  close(6,6.54,-26.55,-19.4);
  const floorOutline=[[6,-26.54],[30.5,-26.54],[30.5,-24],[32.01,-24],[32.01,-21.12],
   [30.5,-21.12],[30.5,-19.43],[6,-19.43]].map(q=>at(...q));
  w.field.register(floorOutline,'paving');
  slab(6,30.5,-26.54,-19.44,-.13,F-.009,0x92867a,'civicGrime');
  slab(30.5,32.01,-24,-21.12,-.1,F-.009,0x81786c,'civicGrime');
  w.parcel(floorOutline,F,'terrazzo',0x998e7c,3.8);
  const stairs=[[30.5,32.33,-24.06,-21.06],[7.95,9.74,-26.9,-26.54]];
  for(const [x1,x2,z1,z2] of stairs)slab(x1,x2,z1,z2,-.08,.162,0xa69b85,'civicGrime');
  const prior=w.field.stepAt;
  w.field.stepAt=function(x,z){
   const dx=x+180.5,dz=z+293.97;
   if(Math.abs(dx)<43&&Math.abs(dz)<47){
    const u=C*dx-S*dz,v=S*dx+C*dz;
    if(Zone.pointIn(x,z,floorOutline))return F;
    for(const [x1,x2,z1,z2] of stairs)if(u>=x1&&u<=x2&&v>=z1&&v<=z2)return .162;
   }
   return prior?.call(this,x,z)||0;
  };
  // An opaque inner reveal behind each service opening gives real parallax,
  // not a painted window. No inference of a floor plan behind it.
  function opening(f,u,wid,sill,head,door=false,missing=false){
   const l=u-wid/2,h=u+wid/2;
   box(f,l-.26,h+.26,head,head+.149,.026,.356,0xaea798,'civicMasonry');
   box(f,l-.038,h+.038,sill-.067,sill,.077,.467,0x8e8879,'civicGrime');
   box(f,l-.04,h+.04,sill-.06,head+.07,-.98,.11,0x332f2c,'plain');
   for(const v of [l,h])box(f,v-.048,v+.048,sill,head,-.312,.70,0x77705e,'plaster');
   for(const y of [sill,head])box(f,l,h,y-.031,y+.031,-.23,.802,0x65594b,'civicGrime');
   for(const v of [l+.041,h-.041])box(f,v-.043,v+.043,sill,head,-.083,.116,shade(chalk),'wood');
   if(door){
    const turn=r()*.29+.43,half=(wid-.15)/2;
    f.box(l+.075+half*Math.cos(turn),(sill+head)/2,-.181-half*Math.sin(turn),2*half,head-sill-.073,.058,0x7d7770,'wood',turn);
    for(const dy of [.23,.89,1.64])f.box(l+.079,sill+dy,-.124,.038,.12,.028,oxide,'rust');
   }else{
    box(f,u-.033,u+.033,sill,head,-.11,.087,shade(chalk),'wood');
    for(const y of [sill+.032,head-.034])box(f,l,h,y-.035,y+.035,-.106,.102,shade(chalk),'wood');
    if(!missing)f.plane((l+u)/2,(head+sill)/2,-.143,wid*.5-.076,head-sill-.098,0xffffff,'vitre');
    const y=head-.045;
    f.chip([u+.025,y,-.141],[h-.045,y,-.141],[h-.045,y-.25-r()*.76,-.141]);
    f.chip([u+.039,sill+.041,-.141],[u+.039,sill+.146+r()*.29,-.141],[h-.06,sill+.041,-.141]);
   }
  }
  function wall(f,len,height,cuts=[],color=tint){
   let last=0;
   for(const [u,wid=1.44,sill=1.19,head=2.69,isDoor=false,broken=true] of cuts){
    const l=u-wid/2,h=u+wid/2;
    box(f,last,l,.214,height,0,.319,color);
    box(f,l,h,.214,sill,0,.319,color);box(f,l,h,head,height,0,.319,color);
    opening(f,u,wid,sill,head,isDoor,broken);last=h;
   }
   box(f,last,len,.214,height,0,.319,color);
   box(f,0,len,-.17,.214,.012,.34,0x777266,'civicGrime');
   box(f,-.03,len+.03,height-.048,height+.033,.053,.426,0x736d5b,'metal');
   box(f,0,len,height-.092,height-.052,.009,.167,oil,'civicGrime');
  }
  // Rear service door, deeply set wing, staff windows and eastern delivery
  // wing. The open-faced recess in the low end has a separate weather lip.
  wall(face(0,-21.54,-P/2),21.54,L,[[13.75,.97,.241,2.48,true]]);
  wall(face(0,0,0),15.12,H,[[10.74,1.06,.269,2.4,true],[13.31,1.42]]);
  wall(face(15.12,0,P/2),5.31,H);
  wall(face(15.12,-5.31,0),14.76,H,[[2.41],[5.16],[10.49]]);
  wall(face(29.88,-5.31,-P/2),6.05,L);
  wall(face(29.88,.74,0),16.93,L,[[1.65],[4.49],[7.33],[10.17],[12.68,1.04,.264,2.42,true]]);
  wall(face(46.81,.74,P/2),20.13,L,[[10.36,1.04,.246,2.39,true],[13.02,.27,.25,.6]]);
  const side=face(46.81,-19.39,P);
  wall(side,16.34,L,[[1.57],[4.23],[6.89],[9.55,1.44,1.19,2.69,false,false],[12.21],[14.87]]);
  // The offset rear cut and three heights of roofing are visible from the wheel.
  slab(0,6,-21.54,0,L-.27,L-.011,0x514f47,'civicGrime');
  slab(6,15.12,-19.49,0,H-.23,H+.445,0x665f55,'civicGrime');
  slab(15.12,30.47,-19.49,-5.31,H-.32,H+.445,0x635e51,'civicGrime');
  slab(29.88,46.81,-19.39,.74,L-.22,L-.02,0x6a6964,'civicGrime');
  // East elevation: red brick outshot with two broken rows of vents, lintel
  // and a short corrugated cap. The outline is a recess, not a second venue.
  for(let j=0;j<20;j++){
   const off=j%2?.13:0;
   for(let i=0;i<17;i++){
    const z=-8.94+off+i*.26;
    if(j===13&&i%3===1||j===16&&i%4===2)continue;
    b.box(47.592,.29+j*.096,z,.234,.089,.252,shade(0xaf6e4a),W);
   }
  }
  slab(46.81,47.51,-9.075,-4.503,.136,2.23,0x542e21,'civicGrime');
  for(const z of [-9.02,-4.55])b.box(47.21,1.22,z,.83,2.02,.15,0xa96b4a,W);
  for(let j=0;j<30;j++)b.box(47.31,2.312,-9.154+j*.166,1.369,.054,.181,
   shade(0x9a9585),'metal',0,j%2?.185:-.185,-.11);
  close(46.78,47.72,-9.08,-4.46);
  const service=make(46.81,-9.62,P/2);
  service.box(0,2.46,.394,2.19,.084,1.18,0xa39b88,'civicGrime');
  service.rod(0,2.787,-.05,0,2.787,.096,.124,oxide,'rust',12);
  service.box(0,.134,.31,1.65,.245,.74,0x9e9684,'civicGrime');service.block(0,.31,1.65,.74);
  slab(46.81,51.21,-19.28,-14.28,-.056,.43,0x9d9585,'civicGrime');close(46.81,51.21,-19.28,-14.28);
  // Slim-post loading canopy at the park end.
  slab(40.44,46.94,.72,3.45,2.804,2.986,0x918c7e,'shopSoffit');
  for(const x of [40.91,46.41]){
   b.box(x,1.439,3.11,.156,2.964,.162,shade(chalk),'metal');b.block(x,3.11,.16,.17);
   b.box(x,.159,3.11,.278,.389,.286,0x877b69,'civicGrime');
  }
  b.box(43.69,2.782,3.12,6.46,.123,.119,0x686050,'metal');
  for(const [x,z,height,rad] of [[9,-16.4,4.52,.149],[14.3,-7.3,4.52,.139],[35,-8.2,3.53,.172],[38.3,-9.6,3.53,.115],[44,-11.2,3.53,.165]]){
   b.rod(x,height-.08,z,x,height+.43,z,rad,oil,'metal',12);
   b.rod(x,height+.37,z,x,height+.44,z,rad*1.76,0x736e64,'metal',12);
  }
  // Lower north-west end, doorway with displaced panel, recessed open bay
  // and low surviving concrete planter. maxxp78 / samnamos, marked 2013.
  const west=face(6,-21.54,P);
  for(const [l,h] of [[0,.22],[1.767,2.07],[5.02,6.02]])box(west,l,h,.066,L,.002,.384);
  box(west,0,5.02,2.59,L,0,.395);
  box(west,0,5.02,2.58,2.669,.056,.493,0x797265,'metal');
  box(west,0,6.02,L-.06,L+.037,.078,.405,0x777063,'metal');
  box(west,0,5.02,F,2.68,-2.337,.18,0x37362e,'plaster');
  for(const x of [0,2.028,5.05])box(west,x-.065,x+.065,.177,2.62,-.365,2.04,0x5e5243,'plaster');
  box(west,.002,5.02,.047,.269,.006,2.481,0x877b64,'civicGrime');
  for(const x of [2.171,4.974])west.box(x,1.45,-.08,.078,2.284,.092,0xa9aba0,'metal');
  west.box(1.136,1.166,.149,.841,1.973,.063,0xb7b9ac,'wood',.247,.167,-.134);
  west.box(.83,2.647,.261,2.137,.104,1.106,0x928f86,'civicGrime',0,.078);
  west.box(2.347,.385,.157,4.516,.586,.444,0x827a6b,'stone');
  slab(.164,3.654,-24.49,-21.636,.03,.572,0x69634d,'stone');
  slab(.287,3.532,-24.39,-21.752,.51,.611,0x4a4031,'civicGrime');close(.164,3.654,-24.49,-21.54);
  close(3.654,6,-21.99,-21.54);
  // High public frontage. Empty openings rather than a black or reflective
  // rectangle. Only a narrow strip in full view through the absent glass is
  // accessible. The service wall closes off the unverified interior.
  wall(face(6,-26.55,-P/2),5.01,H);
  slab(6.008,6.54,-26.55,-19.42,.054,3.98,tint,W);
  slab(6.54,30.47,-26.55,-26.185,3.655,H,tint,W);
  slab(6.53,30.49,-26.569,-26.129,3.621,3.665,dark,'metal');
  slab(6.55,30.47,-26.17,-19.447,3.851,H+.426,0x535149,'civicGrime');
  slab(6,30.47,-26.202,-25.99,4.14,H+.466,0x57534a,'metal');
  slab(6.54,30.474,-19.79,-19.445,.164,H+.03,0x8e8477,'plaster');
  for(let i=0;i<16;i++){
   const x=6.548+(i+.5)*1.495;
   b.box(x,3.759,-22.844,1.479,.204,6.728,shade(0xc5c0ae,.72,.24),'civicMasonry');
   b.box(x-.729,3.655,-22.843,.045,.038,6.71,0x696052,'civicGrime');
   b.box(x,1.921,-19.821,1.478,3.437,.067,shade(0x837562,.54,.24),'civicMasonry');
   b.box(x,.65,-19.868,1.467,.668,.044,shade(0x65594d,.49,.24),'civicMasonry');
   if(i%2!==0)continue;
   const z=i%4?-23.389:-21.34;
   for(const d of [-1,1]){
    b.box(x+.253*d,3.623,z,.022,.038,.497,oxide,'rust');
    b.box(x,3.624,z+d*.242,.528,.038,.024,dark,'metal');
   }
   if(i%6===0){
    b.rod(x,3.622,z,x+.017,3.382,z+.057,.006,oil,'metal');
    b.rod(x+.017,3.382,z+.057,x+.021,3.238,z+.011,.006,oil,'metal');
   }
  }
  for(const x of [11.96,18.05,24.14,30.32]){
   for(const z of [-26.25,-19.97]){
    const inner=z>-21;
    b.box(x,1.924,z,.27,3.529,.317,inner?0x797267:0xc9d2c8,'civicGrime');
    b.block(x,z,.27,.317);
    b.box(x,.496,z,.294,.363,.331,shade(0x8d8a76),'civicGrime');
    for(let i=0;i<12;i++){
     b.box(x+(r()-.5)*.216,.6+r()*2.962,z-.161,.01+r()*.041,.025+r()*.112,.009,
      shade(i%3?0x685748:0xab987b),'plaster',0,0,(r()-.5)*.525);
    }
   }
   b.box(x,3.526,-22.939,.316,.25,6.661,0x8c8678,'civicGrime');
  }
  // Individually rough upper courses at the remaining low front wall.
  const fronts=[[6.54,7.95,.524],[9.74,11.83,.491],[12.10,17.92,.449],
   [18.18,24.01,.429],[24.275,30.17,.449]];
  for(const [x1,x2,y] of fronts){
   slab(x1,x2,-26.536,-26.146,F-.05,y,0x7d705c,'civicGrime');
   close(x1,x2,-26.536,-26.146);
   for(let j=0;j<3;j++){
    for(let x=x1;x<x2-.055;){
     const n=Math.min(x2-x,x===x1&&j%2?.13:.26);
     const amount=Math.cos((x-9)*1.817)>.23||Math.sin(x*1.14)>.7?1:0;
     if(!j||amount&&r()>.09||r()>.91&&j===1){
      b.box(x+n/2,y+.044+j*.096,-26.342+(r()-.5)*.028,n-.009,.09,.389,
       shade(0xbdac87,.58,.52),'civicMasonry',.041*(r()-.5),0,.017*(r()-.5));
     }else if(j===1&&r()>.87){
      b.box(x+n/2,y+.126,-26.298,.131,.083,.281,0x9a8b6a,'civicGrime',.27);
     }
     x+=n;
    }
   }
  }
  // Exterior of main vestibule. Its centre sits on the mapped entrance
  // axis. The side walls, swinging leaf skeletons and tiled soffit are solid.
  const door=face(30.47,-22.561,P/2);
  box(door,-3.11,4.001,3.617,H,.005,.35);
  box(door,-3.11,4.013,3.573,3.625,.063,.416,dark,'metal');
  box(door,-3.09,4.022,4.067,4.47,-.23,.264,0x615748,'civicGrime');
  for(const sign of [-1,1]){
   const u=sign*1.027;
   door.box(u,1.413,.639,.376,2.24,1.717,shade(tint),W);
   door.block(u,.639,.376,1.717);
   for(let i=0;i<8;i++)door.box(u,.455+.277*i,-.229,.351,.269,.027,
    shade(0xb9a687,.54,.42),'civicMasonry');
   door.box(.838*sign,1.367,.637,.048,2.078,1.709,0x897a63,'wood');
   const pivot=1.332;
   const turn=sign*1.39,off=.364*sign;
   const leaf=(x,y,wid,h,col)=>{
    const dx=x*Math.cos(turn);
    door.box(.787*sign-dx,y,pivot-x*Math.sin(turn),wid,h,.065,col,'wood',-turn);
   };
   for(const x of [0,2*off])leaf(x,1.368,.062,2.033,0x8c7c64);
   leaf(off,2.362,.766,.081,0x816e56);leaf(off,.469,.766,.314,0x776b56);
   door.block(.787*sign-off*Math.cos(turn),pivot-off*Math.sin(turn),.791,.077,-turn);
   door.rod(sign*.777,1.267,.922,sign*.669,1.267,.928,.019,oxide,'rust');
   door.box(sign*1.12,2.67,1.3,.063,.216,.072,0x524839,'metal');
  }
  box(door,-1.216,1.216,2.44,2.788,1.47,1.752,0xaba18e,'civicMasonry');
  box(door,-1.31,1.31,2.785,2.862,1.537,1.904,0x6e665b,'metal');
  box(door,-1.25,1.25,2.661,2.784,1.471,.102,0x867560,'civicGrime');
  for(let i=0;i<7;i++)door.box(-1.029+i*.343,2.603,-.301,.334,.298,.045,
   shade(0xbbab8b),'civicMasonry');
  door.rod(0,2.62,-.279,0,2.62,-.432,.139,0x64645b,'metal',16);
  door.rod(0,2.62,-.435,0,2.62,-.459,.094,0xb6af94,'civicGrime',16);
  for(const [u,v] of [[-2.423,2.2],[1.532,1.2],[3.131,2.55]]){
   door.box(u,.442,-.087,v*.32,.24,.315,0x898273,'civicGrime');
   door.block(u,-.087,v*.32,.315);
  }
  // Exposed steel sign cages and folded channel letters, not billboard text.
  // Empty slots are intentional. The tilted centre character survives at
  // the lower end; only the round 'а' is attested on the main entrance.
  function frame(f,u,y,v,wid,ht,backed,letter=0,tilt=0){
   const col=shade(0xb29b7a,.57,.45),depth=.049;
   for(const side of [-1,1]){
    f.box(u+side*(wid-.028)/2,y,v,.034,ht,depth,col,'rust');
    f.box(u,y+side*(ht-.027)/2,v,wid,.033,depth,col,'metal');
   }
   f.box(u,y,v-.017,.022,ht,.031,shade(oxide),'rust');
   f.box(u,y,v-.014,wid,.025,.022,dark,'metal');
   if(!backed)return;
   f.box(u,y,v+.043,wid+.005,ht+.006,.032,shade(0xbfb8a6,.56,.47),'civicGrime');
   for(const sx of [-1,1])for(const sy of [-1,1]){
    const xx=u+sx*(wid*.5-.043),yy=y+sy*(ht*.5-.045);
    f.rod(xx,yy,v+.048,xx,yy,v+.071,.012,oxide,'rust',5);
   }
   if(!letter)return;
   const sx=wid*.62,sy=ht*.633,ct=Math.cos(tilt),st=Math.sin(tilt);
   function stroke(x1,y1,x2,y2){
    const ang=Math.atan2((y2-y1)*sy,(x2-x1)*sx)+tilt;
    const dx=((x1+x2)*.5-.5)*sx,dy=((y1+y2)*.5-.5)*sy;
    const x=u+ct*dx-st*dy,y0=y+ct*dy+st*dx-(tilt?.078:0);
    const len=Math.hypot((x2-x1)*sx,(y2-y1)*sy)+.029;
    f.box(x,y0,v+.112,len,.077,.102,0x605141,'rust',0,0,ang);
    for(const d of [-.035,.035])f.box(x-Math.sin(ang)*d,y0+Math.cos(ang)*d,
      v+.172,len,.014,.025,0xb6a485,'metal',0,0,ang);
   }
   const path=ps=>ps.slice(1).forEach(([x,y],i)=>stroke(...ps[i],x,y));
   if(letter===1)path([[.04,.89],[.17,1],[.86,1],[1,.86],[1,.13],[.86,0],[.13,0],[0,.12],[0,.388],[.141,.51],[1,.51]]);
   if(letter===2){
    path([[.12,1],[.88,1],[1,.87],[1,.13],[.88,0],[.12,0],[0,.13],[0,.87],[.12,1]]);
    stroke(.5,.99,.5,0);
   }
   if(letter===3)path([[.913,.118],[.792,0],[.118,0],[0,.118],[0,.878],[.118,1],[.874,1],[1,.875],[1,.501],[0,.501]]);
  }
  const front=face(30.47,-26.55,P),turn=face(6,-26.55,-P/2);
  for(const y of [4.118,4.392,4.734]){
   front.box(12.23,y,-.089,24.547,.05,.077,shade(0x786952),'rust');
   turn.box(2.459,y,-.079,4.934,.05,.067,shade(0x88775e),'metal');
   door.box(.445,y,-.096,7.112,.055,.073,shade(oxide),'rust');
  }
  for(let i=0;i<20;i++)frame(front,23.966-i*1.22,4.514,.043,.986,.908,[2,3,4,9,10,14,18,19].includes(i));
  for(let i=0;i<4;i++)frame(turn,.528+i*1.219,4.514,.04,.987,.908,i===0);
  for(let i=0;i<5;i++){
   const u=5.264-i*1.094;
   frame(west,u,4.084,.061,.891,.82,i<3,[3,2,1][i],i===1?.59:0);
   west.box(u,3.639,.006,.029,.272,.052,oxide,'rust');
   frame(door,.21+(i-2)*1.275,4.514,.053,1.057,.908,i===2,i===2?1:0);
  }
  for(const y of [3.777,4.192])west.box(3.075,y,-.049,5.631,.044,.038,oxide,'rust');
  // Corroded rectangular remnants beside the missing panes, visible through
  // the openings in "При5 олимпия вход 03"; keep a clear path behind them.
  for(const [x,z,len,dep] of [[11.01,-25.34,.86,.54],[18.61,-25.21,1.08,.563],[25.86,-24.978,1.34,.66],[27.73,-25.149,.834,.53]]){
   b.box(x,.409,z,len,.176,dep,0x584336,'metal');
   for(const s of [-1,1]){
    b.box(x,.693,z+s*dep*.5,len,.645,.029,shade(0x916a4b),'rust');
    b.box(x+s*len*.5,.694,z,.034,.649,dep,shade(0x826b50),'rust');
    b.box(x,1.023,z+s*dep*.5,len+.023,.031,.053,0x73684f,'metal');
   }
   b.block(x,z,len+.036,dep+.025);
  }
  for(let i=0;i<228;i++){
   const x=6.79+r()*23.16,z=i%3?-25.882+r()*1.421:-20.11-r()*.878;
   const h=.006+r()*.053;
   b.box(x,F+h/2,z,.071+r()*.181,h,.051+r()*.221,
    shade([0x846e49,0x4e3e28,0xb6ab8e,0x6a6251][i%4]),i%6?'civicGrime':'wood',r()*P,.054,r()*.12);
  }
  // Fragmentary slab path seen in the older east photographs and on the
  // nearer corner approach. The positions of plants are illustrative.
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){
   if(i>2&&r()<.23)continue;
   const x=32.78+.878*i,z=-21.747-j*.819;
   b.box(x,.011,z,.839,.091,.795,shade(0x9a8f79,.63,.36),'stone',.026*r(),r()*.02,r()*.028);
  }
  // Regular pale wall panels, missing lower patches and the two loose cable
  // runs seen in A. Urbański's view. Kept only on the visible service return.
  for(let i=0;i<36;i++)for(let j=0;j<6;j++){
   if((i===4||i===13)&&j===3||j===0&&i%7===1)continue;
   const shade=new T.Color(0xb9a894).multiplyScalar(.50+.103*Math.sin(i*17+j*4.29));
   b.box(16.677+i*.379,.609+j*.544,-19.924,.372,.537,.064,shade,'civicMasonry');
  }
  for(const h of [2.223,2.26]){
   b.rod(25.102,h,-19.982,29.784,h+.038,-19.982,.007,dark,'metal');
   b.rod(25.102,h,-19.982,24.831,h-.127,-19.982,.007,dark,'metal');
   b.rod(24.831,h-.127,-19.982,24.776,h-.661,-19.982,.007,dark,'metal');
  }
  for(const [u,v,h,type] of [[.33,-25.71,1.72,1],[1.24,-22.47,2.77,0],
   [-1.46,-23.14,3.54,0],[.75,-19.94,3.8,1],[5.01,-28.11,1.17,1],
   [10.872,-28.584,6.91,0],[10.62,-29.47,1.92,1],[12.72,-30.33,2.61,1],
   [19.42,-27.972,9.134,1],[23.782,-29.39,7.69,0],[25.05,-28.219,2.36,0],
   [29.422,-30.34,8.727,1],[33.83,-26.06,5.696,1],[34.3,-25.34,1.921,1],
   [36.364,-20.347,3.771,1],[41.749,-23.51,7.724,0],[44.29,-26.282,9.747,2],
   [48.923,-11.835,6.553,2],[49.773,-12.53,4.728,0],[52.306,-13.21,7.182,1],
   [50.414,-1.224,10.329,2],[43.328,7.24,5.591,0],[28.495,1.165,6.323,0],
   [19.246,-1.419,7.531,1],[13.415,3.976,3.505,1],[3.432,2.187,8.915,1],
   [-3.772,-5.47,11.331,2],[-2.29,-14.761,5.771,1],[-1.972,-15.494,2.625,0]]){
   const [x,z]=at(u,v);
   if(w.field.ground(x,z)!=='soil'||!w.field.free(x,z,.389))continue;
   host.trees.push({x,z,h,type,yaw:r()*P*2,shade:.635+r()*.31,variant:Math.floor(r()*3)});
   if(h>4)b.block(u,v,.142,.142);
  }
  w.flush();host.nodes.push(...w.nodes);host.labels.push(...w.labels);
 };
})();
