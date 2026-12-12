'use strict';
/* Avtostantsiya Pripyat, 2 Entuziastiv St. Original exterior mesh.
 * Mapped footprint w84141949 and open canopy w291267894,
 * © OpenStreetMap contributors (ODbL). See tools/BUS-STATION.md for
 * photographs, camera checks and the limitations of this interpretation. */
(()=>{
 const T=THREE,PI=Math.PI;
 const A=-.9864864151732025,C=Math.cos(A),S=Math.sin(A);
 const at=(x,z)=>[603.23+C*x+S*z,540.25-S*x+C*z];
 const world=(x,y,z)=>{const [u,v]=at(x,z);return [u,y,v]};
 const outline=p=>p.map(q=>at(...q));
 const chalk=0xd4cfc0,zinc=0xb3b4af,oxide=0x744a35,steel=0x535348;
 // The colour is in local space, with the same physical-sized stain crossing
 // the faces of the frames. Do not anchor the wear to absolute terrain y.
 function material(m,datum){
  const paint=new T.MeshStandardMaterial({roughness:.72,normalMap:m.concrete.normalMap,
   normalScale:new T.Vector2(.29,.29)});
  paint.onBeforeCompile=shader=>{
   shader.uniforms.stationGround={value:datum};
   shader.uniforms.stationFlake={value:m.civicGrime.map};
   shader.uniforms.stationFilm={value:m.concrete.map};
   shader.vertexShader='varying vec3 joint;uniform float stationGround;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    joint=(instanceMatrix*vec4(position,1.)).xyz;
    joint.y-=stationGround;
    vNormalMapUv=vec2(dot(joint.xz,vec2(.21,1.)),joint.y)*1.12;
   `);
   shader.fragmentShader='varying vec3 joint;uniform sampler2D stationFilm,stationFlake;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 grid=vec2(dot(joint.xz,vec2(.21,1.)),joint.y);
    float drip=texture2D(stationFilm,grid*vec2(4.6,.24)).g;
    float chip=texture2D(stationFlake,grid*vec2(1.7,1.1)).r;
    float fleck=texture2D(stationFilm,grid*vec2(.62,.44)).r;
    float coarse=texture2D(stationFlake,grid*vec2(.41,.19)).g;
    float lichen=texture2D(stationFilm,grid*vec2(7.7,9.24)).b;
    float field=.26*drip+.28*chip+.41*fleck+.32*coarse+.092*lichen;
    float lim=.134+.044*(1.-smoothstep(.0,1.32,joint.y+chip));
    float soften=.002+min(.014,.63*fwidth(field));
    float oxide=1.-smoothstep(lim-soften,lim+soften,field);
    float edge=1.-smoothstep(.0,.012,abs(field-lim));
    vec3 primer=vec3(.143,.064,.033)*(.53+chip*1.73+drip*1.2);
    diffuseColor.rgb*=clamp(.24+1.23*fleck+1.63*drip+.61*chip+.42*lichen,.19,1.17);
    diffuseColor.rgb=mix(diffuseColor.rgb,primer,oxide)*(1.-.33*edge);
   `);
  };
  m.stationEnamel=paint;
  m.stationFold=new T.MeshStandardMaterial({roughness:.73,vertexColors:true,
   map:m.civicGrime.map,normalMap:m.concrete.normalMap,normalScale:new T.Vector2(.15,.16),side:T.DoubleSide});
  m.stationFold.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     vec3 sheet=texture2D(map,vMapUv).rgb;
     vec3 narrow=texture2D(map,vMapUv*vec2(4.7,.54)).rgb;
     float patina=dot(narrow+sheet*1.7,vec3(.21,.57,.22));
     diffuseColor.rgb*=mix(vec3(.4,.25,.16),vec3(1.),smoothstep(.16,.28,patina));
     diffuseColor.rgb*=clamp(.38+patina,.3,1.25);`);
  };
  m.stationLeaf=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 }
 window.buildBusStation=function(host,site){
  const w=new Zone.World(host.root,host.materials,host.field);
  w.layer='detail';w.cell=1e5;host.busStationBounds=Zone.bounds(site.points);
  material(w.materials,w.field.groundY(...at(19.2,-5.25)));
  const local=(x=0,z=0,a=0)=>w.builder(...at(x,z),A+a),b=local();
  let seed=84141949;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const shade=(hex,k=.75+r()*.4)=>new T.Color(hex).multiplyScalar(k);
  const face=(material,a,c,d,color)=>{
   const uv=([x,y,z])=>[(x-.851*z)*.613,y*.83+z*.37];
   w.triangle(material,world(...a),world(...c),world(...d),uv(a),uv(c),uv(d),color);
  };
  function quad(mat,p,q,s,t,hex){face(mat,p,q,t,hex);face(mat,t,q,s,hex)}
  // X: along the front from the open NW canopy. Z: out onto the square.
  // Twenty glazed bays between the two end walls. The wall is set IN from
  // the roof outline. Its top edge projects 74.5 cm beyond the sill.
  const L=7.95,R=38.33,M=(L+R)/2,W=R-L,pitch=W/20;
  const low=.795,high=4.66,Z=-1.95,F=1.79,H=5.86,B=-9.915,end=-17.13;
  const incline=.745/(high-low),angle=Math.atan(incline),stretch=Math.hypot(1,incline);
  const front=y=>Z+incline*(y-low);
  const rake=(high-3.71)/(front(high)-B),roof=z=>3.71+rake*(z-B);
  const body=[[L,end],[R,end],[R,Z],[L,Z]];
  w.field.register(outline(body),'wall');
  // No collision on the roof-only part in OSM; supports are registered below.
  const paved=[[L,-8.13],[-.83,-8.13],[-.83,1.36],[40.96,1.36],[40.96,-7.2],[R,-7.2],[R,Z],[L,Z]];
  const connector=[[1.704,1.36],[1.534,3.38],[3.29,3.38],[3.212,1.36]];
  const approach=[[-3.28,3.38],[-3.28,7.37],[41.77,7.37],[41.77,3.38]];
  for(const contour of [paved,connector,approach]){
   w.field.register(outline(contour),'paving');
   w.parcel(outline(contour),.043,'paving',0xf3eeea,3.54);
  }
  // Transverse floor with real side walls. The back service rooms are closed;
  // their unphotographed rear elevations remain deliberately simple.
  b.box(M,.079,(Z+end)/2,W,.32,Z-end,0x776a57,'stone');
  w.parcel(outline([[L,Z],[R,Z],[R,B],[L,B]]),.245,'terrazzo',0x969187,1.5);
  const rear=(end+B)/2,dep=B-end;
  b.box(M,2.025,end+.146,W,3.83,.292,0xbfb8ab,'civicGrime');
  b.box(M,.368,end-.018,W,.591,.05,0x6e625d,'stone');
  b.box(M,3.977,rear,W+.031,.205,dep,0xb9b2a6,'shopSoffit');
  b.box(M,4.099,rear,W+.102,.054,dep+.083,0x716359,'rust');
  for(const z of [end+.052,B-.056]){
   b.box(M,4.182,z,W,.193,.112,0xa7a592,'aggregate');
   b.box(M,4.281,z,W+.023,.035,.16,steel,'metal');
  }
  for(const x of [L+.16,R-.16]){
   b.box(x,4.147,rear,.319,.228,dep,0xc0bdae,'civicGrime');
   b.box(x,4.277,rear,.39,.042,dep+.082,0x938776,'rust');
  }
  b.box(R-.149,2.036,rear,.298,3.837,dep,0xb4aea6,'aggregate');
  b.box(R+.013,.374,rear,.049,.62,dep,0x776d67,'stone');
  // Narrow windows on the return behind the low canopy: they are visible at
  // the left of the early oblique photograph. Depth, losses and subdivision
  // are estimated. Glass is behind the reveals, not stuck to a solid wall.
  const west=local(L,end,-PI/2);
  const westBlock=(l,r,bottom,top)=>west.box((l+r)/2,(bottom+top)/2,-.146,r-l,top-bottom,.292,shade(0xd0c8b9),'civicGrime');
  westBlock(0,dep,.187,1.083);westBlock(0,dep,2.59,3.95);
  west.box(dep/2,.346,.016,dep,.53,.038,0x9a8f7e,'stone');
  westBlock(0,.72,1.083,2.59);
  for(let i=0;i<5;i++){
   const u=.72+i*1.254;
   westBlock(u+.618,i===4?dep:u+1.254,1.083,2.59);
   west.box(u+.309,1.086,-.035,.662,.042,.338,shade(zinc),'metal');
   for(const dx of [.023,.595])west.box(u+dx,1.83,-.146,.047,1.5,.087,shade(0x928576),'wood');
   west.box(u+.31,2.172,-.142,.594,.042,.099,steel,'metal');
   if(i!==3)west.plane(u+.309,1.633,-.184,.57,1.048,0xffffff,'vitre');
   west.plane(u+.309,2.387,-.184,.57,.38,0xffffff,'vitre');
  }
  // Public-facing partition seen through the tilted glass. The two locker
  // door recesses, counter, coloured skirting, route-board shape and red
  // header are scenery for the view in; there is no invented indoor route.
  const divider=(x1,x2,lo,hi)=>b.box((x1+x2)/2,(lo+hi)/2,B-.118,x2-x1,hi-lo,.237,0xbdb6a4,'civicGrime');
  divider(L,L+6.03,.185,3.878);divider(L+6.03,L+8.84,2.327,3.878);
  divider(L+7.186,L+7.685,.189,2.327);divider(L+8.84,L+18.11,.189,3.878);
  divider(L+18.11,L+25,.189,1.232);divider(L+18.11,L+25,2.447,3.878);
  divider(L+25,R,.189,3.878);
  b.box(M,3.716,B+.058,W,.441,.19,0x8c3628,'stationEnamel');
  b.box(M,1.48,B-1.36,W,2.85,.13,0x4c6767,'civicGrime');
  for(let i=0;i<116;i++){
   const x=L+(i+.5)*(W/116);
   if(x>L+6&&x<L+8.86)continue;
   b.box(x,.381,B+.024,.251,.254,.029,shade([0xbeb9b0,0x9f5442,0x465b56,0x54817b,0x2d3f43][i%5]),'metal');
  }
  for(let i=0;i<=6;i++){
   const x=L+18.16+i*1.131;
   b.box(x,1.841,B-.044,.09,1.308,.155,shade(0x73523c),'wood');
   if(i<6)b.plane(x+.568,1.922,B-.062,1.038,1,0xffffff,'vitre');
  }
  b.box(L+21.55,1.226,B+.077,7.047,.082,.56,0x836044,'wood');
  b.box(L+21.55,2.428,B+.053,7.027,.287,.144,0xa76635,'stationEnamel');
  const board=[[0,.46],[.395,1.73],[1.08,1.86],[1.53,2.13],[2.67,2.13],
    [2.67,1.34],[3.32,1.15],[3.31,.57],[2.968,.435],[2.611,.435],[2.32,0],[1.31,0],[.94,.353],[.32,.34]];
  const pt=([x,y])=>[L+.89+x*1.26,.79+y*1.03,B+.093];
  for(const [a,c,d] of T.ShapeUtils.triangulateShape(board.map(p=>new T.Vector2(...p)),[]))
    face('stationFold',pt(board[a]),pt(board[c]),pt(board[d]),0xdedbc8);
  for(let i=0;i<board.length;i++)
    b.rod(...pt(board[i]),...pt(board[(i+1)%board.length]),.022,0x274564,'metal',5);
  // Four rows of individual dark ceramic squares, with a damp backing,
  // calcified grout, a raised sill and a few missing or pulled-away plates.
  b.box(M,.44,Z-.226,W,.705,.492,0xa2978b,'aggregate');
  const columns=192;
  for(let i=0;i<columns;i++){
   const x=L+(i+.5)*W/columns;
   for(let j=0;j<4;j++){
    const q=r();
    if(q<.016)continue;
    const c=j===0?0x403b37:[0x514b49,0x5c554e,0x534c49,0x675a51][Math.floor(r()*4)];
    b.box(x,.21+j*.153,Z+.036+r()*.007,W/columns-.007,.146,.039,
     shade(c,q<.045?1.9:.91+.3*r()),'metal',0,q<.035?.158:0);
   }
   if(i%5===0)b.box(x+W/(columns*.5),.767,Z-.116,Math.min(5,columns-i)*W/columns-.009,.055,.407,
        shade(0xbfb6a6),'aggregate');
  }
  // Aluminium H sections with separate outside lip, web, pressure strips,
  // fasteners and dark gasket. All parts use one slope, including glass.
  function strip(x,y0,y1,offset,width,depth,hex,mat){
   const y=(y0+y1)/2;
   b.box(x,y,front(y)+offset,width,(y1-y0)*stretch,depth,hex,mat,0,angle);
  }
  for(let j=0;j<=20;j++){
   const x=L+j*pitch;
   strip(x,low,high+.075,-.014,.098,.175,shade(0x574939),'rust');
   strip(x,low,high+.007,.006,.173,.038,0x493f3b,'metal');
   strip(x,low,high+.025,.092,.146,.047,shade(0xcac8c0),'stationEnamel');
   for(const side of [-1,1])strip(x+side*.062,low,high,.12,.012,.014,shade(zinc),'metal');
   for(const y of [.883,1.97,2.824,3.766,4.525])
    b.rod(x,y,front(y)+.108,x,y,front(y)+.127,.009,steel,'rust',5);
   if(j===20)break;
   const mid=j%4===0||j%4===3?2.846:2.556;
   const cx=x+pitch/2;
   for(const y of [low,mid,high]){
    const h=y===mid?.047:.079;
    strip(cx,y-h*.5,y+h*.5,-.029,pitch-.069,.151,shade(steel),'rust');
    strip(cx,y-h*.43,y+h*.43,.05,pitch-.127,.027,shade(0xcac6b7),'stationEnamel');
   }
   for(const [bottom,top] of [[low+.037,mid-.023],[mid+.023,high-.037]]){
    const y=(top+bottom)/2;
    b.plane(cx,y,front(y)-.012,pitch-.129,(top-bottom)*stretch,0xffffff,'vitre',0,angle);
   }
   // The blue radiators below the window are visible in both interior photos.
   b.box(cx,.514,Z-.328,pitch-.27,.385,.134,shade(0x437771),'stationEnamel');
   for(let k=0;k<11;k++)b.box(cx+(k-5)*.11,.519,Z-.41,.061,.419,.068,shade(0x578281),'metal');
  }
  // End walls have a sloping head, a truly triangular corner behind the
  // tilted last post and a pair of swing doors under a low canopy.
  for(const sign of [-1,1]){
   const x=sign<0?L:R,g=local(x,0,sign*PI/2);
   const coords=[B,-8.32,-6.79,-5.27,-4.508,-3.546,-2.584,Z];
   const place=(z,y)=>[x,y,z];
   for(let j=1;j<coords.length;j++){
    const left=coords[j-1],right=coords[j],z=(left+right)*.5;
    const door=left>=-4.509&&right<=-2.58,head=2.471;
    const width=right-left;
    b.box(x,head,z,.137,.073,width,shade(0xbcb8af),'stationEnamel');
    quad('vitre',place(left,head),place(right,head),place(right,roof(right)),place(left,roof(left)),0xffffff);
    if(door){
     g.box(-sign*z,.442,0,width-.025,.46,.075,shade(0x9d8e6e),'stationEnamel');
     g.box(-sign*z,2.411,.012,width,.06,.111,shade(oxide),'rust');
     g.plane(-sign*z,1.535,-.018,width-.073,1.761,0xffffff,'vitre');
     for(const a of [-1,1]){
      g.box(-sign*z+width*.454*a,1.313,.005,.043,2.141,.089,shade(0xb19c79),'stationEnamel');
      g.rod(-sign*z+width*.365*a,1.107,.099,-sign*z+width*.365*a,1.506,.099,.014,steel,'metal',7);
      for(const h of [1.117,1.494])
       g.rod(-sign*z+width*.365*a,h,.028,-sign*z+width*.365*a,h,.111,.013,steel,'metal',7);
     }
    }else{
     b.box(x,.409,z,.177,.405,width,shade(0x8e876f),'stone');
     g.plane(-sign*z,1.546,-.018,width-.053,1.878,0xffffff,'vitre');
    }
    const col=roof(left);
    b.box(x,(col+.198)/2,left,.148,col-.175,.119,shade(chalk),'stationEnamel');
   }
   face('vitre',place(Z,low),place(Z,roof(Z)),place(front(high),high),0xffffff);
   b.box(x,2.517,Z,.118,4.608,.115,shade(chalk),'stationEnamel');
   b.box(x,.156,-3.546,.956,.184,2.423,shade(0xbdb6a4),'stone');
  }
  // The text on the side glass is present in two independent photos. These
  // small weathered stencil strokes are geometry, not an archive-image decal.
  const glyph={
   'А':'0620,2046,1333','В':'0006,0030,3041,4142,4233,3303,3344,4445,4536,3606',
   'Т':'0040,2026','О':'1001,0105,0516,1636,3645,4541,4130,3010',
   'Б':'4000,0006,0636,3645,4544,4433,3303','У':'0023,4023,2316,1606',
   'С':'4130,3010,1001,0105,0516,1636,3645','Н':'0006,4046,0343',
   'Я':'4046,4010,1001,0102,0213,1343,2306',
   'Ц':'0006,0646,4640,4647','И':'0006,0640,4046','П':'0600,0040,4046',
   'Р':'0600,0030,3041,4142,4233,3303','Ь':'0006,0636,3645,4544,4433,3303',
   '«':'2002,0224,4022,2244','»':'0022,2204,2042,4224'
  };
  const sign=local(L-.049,-5.981,-PI/2);
  function stencil(word,y,wid,ht){
   const unit=wid/(word.length*6);
   for(let ix=0;ix<word.length;ix++){
    const u=(ix*6+1)*unit-wid/2;
    for(const seg of glyph[word[ix]].split(',')){
     const [a,c,d,e]=[...seg].map(Number);
     const dx=(d-a)*unit,dy=(c-e)*ht/6;
     sign.box(u+unit*(a+d)*.5,y+ht*(.5-(c+e)/12),.006,
      Math.min(unit,ht*.186)*1.12,Math.hypot(dx,dy)+.005,.002,shade(0xe4c177,.63+r()*.61),
      'stationEnamel',0,0,-Math.atan2(dx,dy));
    }
   }
  }
  stencil('АВТОБУСНАЯ',1.882,1.22,.136);
  stencil('СТАНЦИЯ',1.702,1.053,.14);
  stencil('«ПРИПЯТЬ»',1.521,1.099,.14);
  for(const s of [-1,1])for(let i=0;i<3;i++){
   const dx=.074-i*.018;
   sign.box(s*(.055+i*.037),2.146+i*.02,.008,.013,dx,.004,0xc3ac6f,'metal',0,0,-s*(.22+i*.484));
  }
  sign.box(0,2.157,.006,.014,.078,.003,0xe8c479,'metal');
  // Rising shed roof: visible trusses and deep console. A real folded edge
  // with four flat faces per wavelength, including ledges and return faces.
  function sheet(a,c,d,h,n,depth=0.034){
   const [x0,y0,z0]=a,[x1,y1,z1]=c,dx=x1-x0,dz=z1-z0;
   const length=Math.hypot(dx,dz),nx=-dz/length,nz=dx/length;
   const p=(j,o,drop)=>[x0+dx*j+nx*o,y0+(y1-y0)*j-drop,z0+dz*j+nz*o];
   const pattern=[0,.18,.51,.7,1],offsets=[0,depth,depth,0,0];
   for(let j=0;j<n;j++){
    const tone=shade(h,j%23===1?.648:.83+r()*.29);
    for(let i=0;i<4;i++){
     const a0=(j+pattern[i])/n,a1=(j+pattern[i+1])/n,o0=offsets[i],o1=offsets[i+1];
     quad('stationFold',p(a0,o0,0),p(a1,o1,0),p(a1,o1,d),p(a0,o0,d),tone);
    }
   }
  }
  const pitchRoof=Math.atan(rake),span=(F-B)*Math.hypot(1,rake);
  const hip=z=>H+(z-F)*rake;
  const zRoof=(F+B)/2,metalGrey=0x9c9b95;
  b.box(M,hip(zRoof)-.184,zRoof,W+.237,.269,span,0x979085,'shopSoffit',0,-pitchRoof);
  b.box(M,hip(zRoof)-.052,zRoof,W+.26,.068,span+.11,0x726958,'metal',0,-pitchRoof);
  sheet([L-.12,H,F],[R+.12,H,F],.62,zinc,241);
  sheet([L-.12,hip(B),B],[L-.12,H,F],.623,metalGrey,92);
  sheet([R+.12,H,F],[R+.12,hip(B),B],.623,zinc,92);
  b.box(M,H-.602,F-.027,W+.3,.033,.145,0x645341,'rust');
  b.box(M,H-.006,F-.037,W+.287,.037,.122,0xb6b8b2,'metal');
  for(const x of [L-.077,R+.077])b.box(x,hip(zRoof)-.621,zRoof,.19,.04,span,0x514b44,'rust',0,-pitchRoof);
  for(let i=0;i<11;i++){
   const x=L+2*i*pitch;
   b.box(x,roof(zRoof)+.071,zRoof,.166,.201,span,shade(0xb4a58c),'wood',0,-pitchRoof);
   b.box(x,roof(zRoof)+.184,zRoof,.195,.034,span,shade(0x4c3b2b),'rust',0,-pitchRoof);
   b.box(x,roof(zRoof)+.445,zRoof,.106,.045,span,shade(steel),'rust',0,-pitchRoof);
   for(let j=0;j<35;j++){
    const z0=B+j*(F-B)/35,z1=B+(j+1)*(F-B)/35;
    b.rod(x,roof(z0)+(j%2?.436:.191),z0,x,roof(z1)+(j%2?.191:.436),z1,.018,shade(oxide),'rust',5);
   }
   for(const z of [front(high),B+.11]){
    b.box(x,roof(z),z,.186,.244,.268,shade(0x7d7159),'stationEnamel');
   }
  }
  for(const z of [B,-8.109,-6.299,-4.49,-2.684,front(high),.5,1.705]){
   b.box(M,roof(z)+.503,z,W,.084,.093,shade(0x765540),'rust');
  }
  b.box(M,high+.169,front(high),W,.371,.126,shade(0x9e9f96),'stationEnamel');
  // Bare fittings instead of the intact 1986 roof sign. No reliable reading
  // of individual surviving letters in the later views.
  for(const [x0,span,height] of [[L+6.53,7.88,.54],[L+16.07,7.112,.747]]){
   for(const y of [.087,height*.65])b.box(x0+span/2,H+y,F-.159,span,.025,.026,oxide,'rust');
   for(let j=0;j<11;j++){
    const x=x0+j*span/10,y=height*(.73+r()*.27);
    b.rod(x,H-.06,F-.159,x,H+y,F-.159,.018,shade(0x705745),'rust',5);
    if(j%2===0)b.rod(x,H+y*.78,F-.159,x,H-.079,F-.668,.015,oxide,'rust',5);
    if(j%3!==0)b.box(x+.055,H+y*.65,F-.117,.103,.119+r()*.359,.024,shade(0xb6ac98),'stationEnamel',0,r()*.12,r()*.32);
   }
  }
  // NW / SE flat canopies. Their slender webs, open soffit, partial fluting
  // and freestanding square columns are independent of the high roof.
  function canopy(x0,x1,z0,z1,posts,damage){
   const y=3.075,dx=x1-x0,dz=z1-z0,xm=(x0+x1)/2,zm=(z0+z1)/2;
   b.box(xm,y-.063,zm,dx,.121,dz,0x938676,'shopSoffit');
   b.box(xm,y-.014,zm,dx+.034,.042,dz+.036,0x6a5241,'rust');
   for(const z of [z0,z1]){
    b.box(xm,y-.054,z,dx+.028,.056,.054,shade(zinc),'stationEnamel');
    b.box(xm,y-.29,z,dx+.029,.076,.066,shade(steel),'rust');
    if(damage&&z===z1)sheet([x1-dx*.29,y,z],[x1,y,z],.361,zinc,18);
    else sheet([x0,y,z],[x1,y,z],.36,zinc,Math.round(dx/.131));
   }
   sheet([x0,y,z0],[x0,y,z1],.36,metalGrey,Math.round(dz/.131));
   sheet([x1,y,z1],[x1,y,z0],.36,metalGrey,Math.round(dz/.131));
   for(const z of [z0+.928,z1-1.42]){
    b.box(xm,y-.178,z,dx,.161,.064,shade(oxide),'rust');
    b.box(xm,y-.271,z,dx,.034,.149,shade(steel),'metal');
   }
   const n=Math.ceil(dx/.688);
   for(let i=0;i<n;i++){
    const x=x0+(i+.5)*dx/n;
    b.box(x,y-.162,zm,.065,.097,dz,shade(oxide),'rust');
    b.box(x,y-.207,zm,.118,.023,dz,shade(0x7b6242),'rust');
    for(let j=0;j<6;j++){
     const u=z0+(j+.144)*dz/6;
     b.rod(x,y-.205,u,x,y-.119,u+.387,.011,shade(0x775548),'rust',4);
    }
   }
   for(const [x,z] of posts){
    b.block(x,z,.217,.217);
    b.box(x,1.409,z,.207,2.829,.207,shade(chalk),'stationEnamel');
    b.box(x,.171,z,.247,.25,.246,0x81796a,'aggregate');
    b.box(x,2.761,z,.26,.081,.307,0x574639,'rust');
    for(const side of [-1,1])b.box(x+side*.094,1.394,z+.104,.013,2.682,.013,shade(zinc),'metal');
   }
  }
  canopy(0,7.95,-6.46,0,[[.93,-1.42],[6.45,-1.42],[.93,-5.532],[6.45,-5.532]],true);
  canopy(R,40.31,-6.02,-1.205,[[39.91,-2.625],[39.91,-5.092]],false);
  // Under the photograph's overgrown trees the raised walk is interrupted
  // by a strip of soil. The curb lines turn back towards the open entrance.

  for(const z of [1.32,3.38,7.372]){
   let x=-2.75;
   for(let j=0;j<39;j++){
    const u=x+.46,l=.927+r()*.48;
    if((u>6.05||u<1.17||z>5)&&r()>.126){
     b.box(x+l*.5,.047,z+(r()-.5)*.11,l-.026,.144,.159,shade(0xbfb5a2),'civicGrime',
        (r()-.5)*.046,(r()-.5)*.08,(r()-.5)*.031);
    }
    x+=l;
   }
  }
  for(const z of [3.495,5.422,7.262]){
   b.plane(18,.048,z,44.38,.349,0x645f52,'contact',0,-PI*.5);
  }
  for(let i=0;i<28;i++){
   const x=-2.91+1.611*i;
   b.plane(x,.049,5.37,.158,3.93,0x847465,'contact',0,-PI*.5);
   if(i%3===0)b.box(x,.042,5.348,.016,.017,3.967,0x53463c,'stone',.001);
  }
  // Individually tapered branches and sparse late-autumn leaves. The main
  // fork and the saplings sit left of the first window in the 2005 view.
  function limb(a,c,r0,r1,color,n=5){
   const axis=new T.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]).normalize();
   const U=new T.Vector3(-axis.y,axis.x,0).normalize(),V=axis.clone().cross(U);
   const p=(base,r,j)=>base.map((value,i)=>value+r*(Math.cos(j*2*PI/n)*U.getComponent(i)+Math.sin(j*2*PI/n)*V.getComponent(i)));
   for(let j=0;j<n;j++){
    const q=shade(color,.74+r()*.37);
    quad('stationLeaf',p(a,r0,j),p(a,r0,j+1),p(c,r1,j+1),p(c,r1,j),q);
   }
  }
  const between=(a,b,t)=>a.map((u,j)=>u+(b[j]-u)*t);
  const leaf=(p,size,a,dy,color)=>{
   const c=Math.cos(a),s=Math.sin(a);
   const q=(x,y,z)=>[p[0]+size*(x*c-z*s),p[1]+size*(dy*x+y),p[2]+size*(x*s+z*c)];
   const mid=q(.45,.13,0),tip=q(1,.03,0);
   for(const side of [-1,1]){
    const edge=q(.49,0,side*(.21+r()*.13));
    face('stationLeaf',p,mid,edge,color);face('stationLeaf',edge,mid,tip,color);
   }
  };
  function volunteer(x,z,h,s){
   const bark=0x5b5144;
   if(s>.051)b.block(x,z,2*s,2*s);
   b.plane(x,.061,z,s*11,s*8,0x28251b,'contact',0,-PI*.5);
   const base=[x,.006,z],knee=[x+s*1.54,h*.18,z-.06],elbow=[x+s*2.15,h*.55,z+.018*h],tip=[x-s*.51,h,z+.074*h];
   limb(base,knee,s*1.12,s*.92,bark,10);limb(knee,elbow,s*.92,s*.54,bark,8);limb(elbow,tip,s*.54,.008,bark,6);
   for(let k=0;k<8;k++){
    const q=k*PI/4,px=x+Math.sin(q)*s*2.76,pz=z+Math.cos(q)*s*2.73;
    limb([x,.124,z],[px,.031,pz],s*.63,s*.171,bark);
   }
   for(let j=0;j<13;j++){
    const mid=j<6?between(knee,elbow,(j+.16)/6):between(elbow,tip,(j-6)/7);
    const a=2.38*j+x,dx=Math.sin(a)*h*.185,dz=Math.cos(a)*h*.134;
    const A=[mid[0]+dx*.641,mid[1]+h*(.079+r()*.12),mid[2]+dz*.476];
    const B=[mid[0]+dx*1.21,mid[1]+h*(.19+r()*.18),mid[2]+dz];
    const rad=s*(.39-.012*j);
    limb(mid,A,rad,rad*.48,bark);limb(A,B,rad*.48,.0045,bark);
    for(let i=0;i<7;i++){
     const a0=i<3?between(mid,A,.24+i*.23):between(A,B,.19*(i-2));
     const v=a+.824+i*1.842;
     const far=[a0[0]+Math.cos(v)*h*.099,a0[1]+h*(.025+r()*.097),a0[2]+Math.sin(v)*h*.061];
     limb(a0,far,.008,.0029,0x534638,3);
     const leaves=j<5?2:6;
     for(let l=0;l<leaves;l++){
      const m=between(a0,far,.2+.8*r()),ang=v+l*2.37,scale=.043+r()*.071;
      if(r()<.71)leaf(m,scale,ang,r()-.819,shade(r()<.79?0x9f7539:0xb39d46));
     }
    }
   }
  }
  volunteer(5.48,1.92,7.12,.126);
  volunteer(5.404,1.957,5.02,.054);
  volunteer(3.622,1.823,4.23,.052);
  volunteer(3.779,1.726,2.722,.031);
  volunteer(1.09,2.65,5.302,.074);
  volunteer(21.118,2.21,3.79,.042);
  volunteer(32.475,2.46,7.09,.088);
  volunteer(7.245,8.059,8.144,.122);
  volunteer(8.457,7.751,5.113,.069);
  volunteer(9.706,8.313,2.822,.039);
  // A layered woodline behind the side wings, not across the approach.
  for(const [u,v,h,type] of [
   [-4,-2.978,12.304,0],[-4.307,-1.993,7.124,1],[-3.362,-6.842,8.037,0],[-5.137,-10.04,13.87,2],
   [1.983,-13.93,13.84,2],[4.19,-17.309,9.264,1],[.761,-15.86,9.306,0],
   [18.76,-19.09,14.202,1],[21.21,-19.33,9.627,2],[31.81,-18.68,13.451,0],
   [37.6,-22,14.731,0],[39.504,-17.99,13.219,2],[40.158,-16.73,15.038,1],
   [42.31,-12.289,16.498,2],[47.183,-13.6,13.039,1],[46.92,-10.155,12.842,0],
   [44.372,-8.501,11.603,0],[44.735,-5.27,8.684,1],[45.316,-6.48,14.59,2],
   [47.875,-2.341,13.831,0],[49.277,-1.037,11.764,2],[48.17,3.733,7.213,1],
   [41.667,1.102,8.72,1],[42.168,2.071,9.301,2],[38.44,2.526,6.108,1],
   [31.243,2.407,4.782,1],[35.771,2.071,2.93,0],[22.666,2.521,2.304,1],
   [12.452,8.705,12.75,1],[14.12,8.453,10.869,2],[15.48,8.06,5.124,1],
   [18.449,9.324,9.17,1],[21.54,8.331,4.27,0],[24.002,9.021,12.54,2],[29.24,8.136,15.07,0],
   [-2.939,1.766,7.092,1],[-2.202,2.201,3.611,0],[-1.458,2.239,2.136,1]
  ]){
   const [x,z]=at(u,v);
   if(!w.field.free(x,z,.308))continue;
   host.trees.push({x,z,h,type,yaw:r()*PI*2,shade:.71+r()*.24,variant:Math.floor(r()*3)});
   if(h>4)b.block(u,v,.16,.16);
  }
  for(const [x,z,l,n] of [[4.4,1.61,12,395],[19.1,1.519,12.8,201],[31.4,1.505,14.3,338],
    [6.8,3.44,17.4,294],[6.816,7.419,16.6,239],[19.8,3.446,13.7,199],
    [.635,-1.527,2.453,134],[6.81,-1.436,2.139,139],[4.461,-5.62,8.541,152],[14.563,-1.57,13.434,163]]){
   for(let i=0;i<n;i++){
    const u=x+(r()-.5)*l,v=z+(r()-.5)*(r()>.27?.771:1.524);
    const y=v>1.396&&v<3.36?.028:.081;
    leaf([u,y,v],.056+r()*.117,r()*PI*2,r()*.28,
       shade([0x976441,0x745637,0x7d653e,0x685435,0x876f45,0xa4703e][Math.floor(r()*6)]));
    if(i%7===0)b.box(u,y-.016,v,.04+r()*.147,.021+r()*.026,.04+r()*.118,shade(0x958975),'stone',r()*PI,r()*.18,r()*.18);
   }
  }

  w.flush();host.nodes.push(...w.nodes);
 };
})();
