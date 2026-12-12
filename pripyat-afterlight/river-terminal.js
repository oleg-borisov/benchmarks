'use strict';
/* River terminal, Pripyat. For the evidence and photo-camera calibration
 * see tools/RIVER-TERMINAL.md. Site w531017927 / area w531017917 / upper parts w531017913 & w531017914
 * © OpenStreetMap contributors (ODbL 1.0). No image planes of the building. */
(()=>{
 const T=THREE,PI=Math.PI;
 // The origin is shared with the café. The waiting room and the portico
 // therefore meet at one structural joint even if their loading order differs.
 const A=-.3175311701536387,C=Math.cos(A),S=Math.sin(A);
 const at=(x,z)=>[532.585+C*x+S*z,-214.555-S*x+C*z];
 const world=(x,y,z)=>{const [a,b]=at(x,z);return [a,y,b]};
 const outline=pts=>pts.map(q=>at(...q));
 const rust=0x875841,steel=0x6a654c,cream=0xe6e1d3,chalk=0xd4cbb6,faded=0x99b59e;
 // World-scale peeling: continuous across the joints of the tapering V's and
 // the plates of the booth. No new texture dependency; this is the same CC0
 // concrete and cracked concrete as the rest of the city.
 function peeled(m){
  m.portLeaves=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  m.portPaint=new T.MeshStandardMaterial({roughness:.84,normalMap:m.concrete.normalMap,normalScale:new T.Vector2(.29,.29)});
  m.portPaint.onBeforeCompile=shader=>{
   shader.uniforms.lime={value:m.concrete.map};shader.uniforms.chip={value:m.civicGrime.map};
   shader.vertexShader='varying vec3 shellPt;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    shellPt=(instanceMatrix*vec4(position,1.)).xyz;
    vNormalMapUv=vec2(dot(shellPt.xz,vec2(.97,-.79)),shellPt.y)*.79;
   `);
   shader.fragmentShader='varying vec3 shellPt;uniform sampler2D lime,chip;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 grid=vec2(dot(shellPt.xz,vec2(.97,-.79)),shellPt.y);
    float dirt=texture2D(lime,grid*vec2(.38,.61)).g;
    float run=texture2D(lime,grid*vec2(4.6,.24)).g;
    float granules=texture2D(chip,grid*vec2(2.26,1.76)).r;
    float broad=texture2D(chip,grid*vec2(.39,.52)).r;
    float red=step(1.16*diffuseColor.g,diffuseColor.r);
    float exposure=.161+.009*red+.038*red*(1.-smoothstep(.22,1.33,shellPt.y));
    float layerCoarse=texture2D(lime,grid*vec2(.71,.433)).g;
    float layer=dirt*.44+run*.13+granules*.16+broad*.24+layerCoarse*.245;
    layer+=.019*smoothstep(1.45,1.91,shellPt.y)*red;
    layer+=(texture2D(lime,grid*vec2(4.29,3.8)).r-.15)*.102;
    float slope=min(.011,fwidth(layer)*.54);
    float wear=1.-smoothstep(exposure-.002-slope,exposure+.002+slope,layer);
    float edge=1.-smoothstep(.0,.008,abs(layer-exposure));
    vec3 primer=mix(vec3(.133,.122,.113),vec3(.202,.058,.031),red);
    vec3 intact=diffuseColor.rgb*clamp(.37+dirt*1.54+run*.98+granules*.48,.19,1.33);
    diffuseColor.rgb=mix(intact,primer*(.31+2.8*granules+.8*run),wear);
    diffuseColor.rgb*=1.-edge*.29;
   `);
  };
 }
 window.buildRiverTerminal=function(host,site){
  const w=new Zone.World(host.root,host.materials,host.field);
  w.layer='detail';w.cell=1e5;host.terminalBounds=Zone.bounds(site.points);
  const local=(x=0,z=0,a=0)=>w.builder(...at(x,z),A+a),b=local();
  let seed=531017927;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const shade=(hex,k=.75+r()*.4)=>new T.Color(hex).multiplyScalar(k);
  const int=n=>Math.floor(n*r());
  const face=(material,a,c,d,color)=>{
   const uv=([x,y,z])=>[(x-.79*z)*.71,(y+.24*z)*.68];
   w.triangle(material,world(...a),world(...c),world(...d),uv(a),uv(c),uv(d),color);
  };
  peeled(w.materials);
  // Only solid parts obstruct people. The east tip of the mapped roof is a
  // canopy: you can go under it and around the actual concrete supports.
  const west=-64.40,L=-53.29,R=-42.56,W=-45.75,sill=.795,top=3.73,F=1.69,B=-2.21;
  const body=[[west,2.92],[L,2.92],[L,F],[W,F],[W,B],[-48.55,B],[-48.55,-2.93],
              [-54.59,-8.89],[-54.59,-12.09],[-56.79,-12.09],[-56.79,-8.89],[west,-8.89]];
  const area=[[-48.55,-2.93],[R,-2.93],[-42.83,-10.43],[-48.62,-15.71],[-70.78,-15.45],
              [-70.8,9.19],[R,9.19],[R,2.92],[west,2.92],[west,-8.89],[-56.79,-8.89],
              [-56.79,-12.09],[-54.59,-12.09],[-54.59,-8.89]];
  w.field.register(outline(body),'wall');
  w.field.register(outline(area),'paving');
  w.parcel(outline(area),.064,'paving',0xa9a498,4.4);
  const court=Zone.rect(...at((R+L)/2,0),R-L,5.87,A);
  w.field.register(court,'paving');w.parcel(court,.066,'paving',0xadaaa0,4.4);
  // Service wing. The panel with the row of vertical windows isn't a flat
  // texture. Slot reveals are left empty with individual rear panes.
  const sx=(west+L)/2,sw=L-west;
  b.box(sx,.167,-2.985,sw,.391,11.81,0xa67666,'rose');
  b.box(sx,.44,-2.97,sw-.13,.14,11.71,0x635749,'stone');
  b.box(sx,4.034,-2.97,sw,.25,11.85,0xb6b0a7,'shopSoffit');
  b.box(sx,4.227,-2.97,sw+.083,.15,11.88,0x877b6b,'stone');
  b.box(-64.23,2.16,-2.96,.34,3.8,11.78,chalk,'civicGrime');
  b.box(sx,2.16,-8.73,sw,3.8,.33,0xb4b6ae,'portPaint');
  b.box(L-.22,2.16,-.107,.4,3.8,5.92,0xb1b1a6,'civicGrime');
  b.box(sx,2.05,-.51,sw-.15,3.72,.23,0x9a9988,'civicGrime');
  const westFace=(l,r,y,h,col=0xd0d0ce,z=2.735,d=.347)=>b.box((l+r)*.5,y,z,r-l,h,d,col,'portPaint');
  westFace(west,-55.89,.77,.94);westFace(west,-55.89,3.665,1.056);
  westFace(west,-63.11,2.185,1.897);
  for(let i=0;i<5;i++){
   const x=-62.873+i*.904;
   westFace(x+.237,x+.667,2.185,1.897);
   b.box(x,1.232,2.74,.51,.054,.42,shade(0xbab4a9),'aggregate');
   for(const side of [-1,1])b.box(x+side*.21,2.17,2.612,.031,1.88,.073,shade(steel),'rust');
   b.plane(x,2.206,2.572,.435,i===3?1.06:1.858,0xffffff,'vitre');
   b.box(x,2.999,2.647,.42,.031,.048,steel,'rust');
  }
  westFace(-58.59,-55.89,2.185,1.897);
  westFace(-55.89,L,3.37,1.67);westFace(-55.89,L,1.5,2.514,0x75675c,2.234,.23);
  b.rod(-55.66,.25,2.723,-55.66,4.169,2.723,.31,cream,'aggregate',22);
  for(const x of [-55.33,-54.446,-53.55])b.box(x,1.456,2.53,.072,2.27,.138,0xbbab93,'portPaint');
  b.box(-54.465,2.525,2.556,1.89,.077,.154,0x968872,'metal');
  for(const x of [-54.87,-53.99])b.plane(x,1.77,2.514,.796,1.42,0xffffff,'vitre');
  b.box(-54.46,.762,2.519,1.79,.663,.062,0x738472,'portPaint');
  b.box(-54.46,.162,3.03,1.94,.274,.772,0x939084,'aggregate');
  b.box(-54.46,.104,3.53,2.138,.102,.39,0x8e8477,'civicGrime');
  b.block(-54.46,3.2,2.03,.754);
  const parapet=(l,r,z,h=.364)=>{
   b.box((l+r)*.5,4.261+h*.5,z,r-l,h,.236,chalk,'civicGrime');
   b.box((l+r)*.5,4.278+h,z,r-l,.063,.323,0x797267,'metal');
  };
  parapet(west,L,2.82);parapet(west,-56.79,-8.79);
  b.box(-64.29,4.44,-2.975,.235,.38,11.78,chalk,'civicGrime');
  b.box(-64.29,4.642,-2.975,.31,.05,11.94,steel,'metal');
  for(let j=0;j<7;j++){
   const x=west+.16+j*1.51;
   b.box(x,3.746,2.921,.022,.7,.023,0xa39989,'rust');
   if(j===0||j===6)b.box(x,1.899,2.923,.017,2.92,.025,0x9d9580,'rust');
  }
  b.box(-60.36,3.484,2.943,6.53,.15,.117,0xb3a99b,'aggregate');
  b.box(-60.36,3.572,2.963,6.64,.045,.153,0x8a8275,'rust');

  // Sharp diagonal return from the riverside pier to the waiting room.
  const AX=-54.59,AZ=-8.89,DX=6.04,DZ=5.96,diag=Math.hypot(DX,DZ);
  const back=local(AX,AZ,-Math.atan2(DZ,DX));
  back.box(diag*.5,2.14,.161,diag,4.28,.32,0xb6b8ad,'portPaint');
  back.box(diag*.5,.204,-.022,diag,.511,.13,0x995f52,'rose');
  back.box(diag*.5,4.312,.029,diag+.164,.31,.336,cream,'civicGrime');
  back.box(diag*.5,4.486,.01,diag+.16,.061,.377,0x756353,'rust');
  b.box(-48.69,2.12,-2.573,.281,4.18,.785,0xafa79b,'civicGrime');
  b.box(-55.69,2.228,-10.48,2.195,4.53,3.2,0xb3aea0,'portPaint');
  for(const x of [-56.69,-54.69])b.box(x,2.308,-10.48,.24,4.46,3.211,cream,'aggregate');
  w.parcel(outline([[-54.58,-8.89],[-48.55,-2.93],[L,-2.93],[L,-8.89]]),4.317,'stone',0x847964,3);
  b.box(-53.457,2.01,-5.65,.523,4.083,5.531,chalk,'aggregate');
  b.box(-55.392,4.234,-6.02,3.499,.368,5.78,0xa3a194,'shopSoffit');
  // The concrete plinth is panelled on the outer face in individual rose
  // plates. Partly detached tiles expose their rough grey backing.
  const length=W-L;
  b.box((L+W)/2,.343,(B+F)/2,length,.721,F-B,0x886e62,'civicGrime');
  b.box((L+W)/2,.713,(B+F)/2,length,.098,F-B,0x958673,'stone');
  w.parcel(outline([[L,B],[L,F],[W,F],[W,B]]),.767,'terrazzo',0x757567,.98);
  const cladding=(x,z,a,wid)=>{
   const g=local(x,z,a),n=Math.ceil(wid/.541);
   for(let j=0;j<n;j++){
    const u=(j+.5)*wid/n,offset=r()*.016;
    if(r()>.04)g.box(u,.421,.028+offset,wid/n-.014,.683,.064,shade(0xd89888),'rose',0,(r()-.5)*.043);
    else g.box(u,.243,.036,wid/n-.021,.296,.071,0xa48174,'rose',0,.024);
    g.box(u,.76,.063,wid/n-.008,.075,.176,shade(0xa19783),'aggregate');
   }
  };
  cladding(L,F,0,length);cladding(W,F,PI/2,F-B);cladding(W,B,PI,W+48.55);
  // Hand-profiled glass losses around the three central breaks. Black is
  // never used to stand for an opening; see through to the frame behind it.
  function broken(g,x,y,wid,h,damage){
   if(!damage){g.plane(x,y+h/2,0,wid,h,0xffffff,'vitre');return}
   const direction=damage==='hang'?-1:1,edge=direction<0?y+h:y;
   const cuts=direction<0?[.895,.856,.934,.79,.712,.759,.92,.699,.67,.725,.601]:
     damage==='gone'?[.114,.09,.034,.052,.025,0,.007,.014,.026,.13,.31]:
      [.88,.65,.27,.25,.13,.07,.092,.044,.18,.23,.47];
   const profile=[];
   for(let j=1;j<cuts.length;j++){
    const u=cuts[j-1],v=cuts[j],m=3+int(4);
    for(let i=0;i<m;i++)profile.push(Math.min(.96,Math.max(0,u+(v-u)*i/m+(i?(r()-.53)*.108:0))));
   }
   profile.push(cuts.at(-1));
   const p=(j,offset)=>[x+wid*(j/(profile.length-1)-.5),edge+offset,0];
   for(let j=1;j<profile.length;j++){
    const left=p(j-1,direction*profile[j-1]*h),right=p(j,direction*profile[j]*h);
    if(profile[j-1])g.face(left,p(j-1,0),p(j,0));
    if(profile[j])g.face(left,p(j,0),right);
    g.rod(...left,...right,.0028,0xc5cbbc,'metal',4);
   }
  }
  function windows(x,z,a,widths,y0,y1,mid,damage=[]){
   const g=local(x,z,a),c=Math.cos(a),s=Math.sin(a);
   g.face=(...pts)=>face('vitre',...pts.map(([u,y])=>[x+c*u,y,z-s*u]),0xffffff);
   const length=widths.reduce((p,q)=>p+q,0);
   for(const y of [y0,y1]){
    g.box(length/2,y,-.021,length,.061,.096,0x8b7b63,'rust');
    g.box(length/2,y+.012,.044,length,.024,.035,0xdedbc3,'portPaint');
   }
   let left=0;
   for(let i=0;i<=widths.length;i++){
    const u=left;
    g.box(u,(y0+y1)/2,-.028,.051,y1-y0,.101,shade(steel),'rust');
    g.box(u,(y0+y1)/2,.037,.036,y1-y0,.039,shade(0xebe4c7),'portPaint');
    if(i===widths.length)break;
    const wid=widths[i],y=mid[i%mid.length],center=u+wid/2;
    g.box(center,y,-.028,wid,.084,.085,shade(0xb89168),'rust');
    g.box(center,y+.008,.026,wid,.053,.027,shade(cream),'portPaint');
    g.box(center,y-.059,.024,wid,.011,.061,shade(rust),'metal');
    broken(g,center,y0+.027,wid-.047,y-y0-.063,damage[i]?.[0]);
    broken(g,center,y+.048,wid-.047,y1-y-.074,damage[i]?.[1]);
    // Oxide at bearings, remnants of glazing compound, joining screws.
    for(const dir of [-1,1]){
     g.rod(center+dir*(wid/2-.048),y+.015,.033,center+dir*(wid/2-.048),y+.015,.053,.008,steel,'metal',6);
     if(r()<.7)g.box(u,y+dir*.071,.058,.032,.029+r()*.123,.005,shade(rust),'rust');
    }
    left+=wid;
   }
  }
  windows(-53.07,F,0,[.57,1.35,1.35,1.35,1.35,1.35],sill,top,[2.24,2.24,2.52,2.24,2.52,2.24],
          [[],[],['gone'],['gone','hang'],['gone','hang'],[]]);
  windows(W,F,PI/2,[.93,1.495,1.475],sill,top,[2.24,2.52],[[],['gone'],[]]);
  windows(W,B,PI,[1.45,1.35],sill,top,[2.24,2.52],[[],['gone','hang']]);
  b.box(-50.92,2.16,-2.103,4.684,3.249,.217,0x555848,'portPaint');
  b.box(-53.17,2.16,-.34,.235,3.29,4.076,0x6a7263,'portPaint');
  b.box((L+W)*.5,3.911,F-.049,length,.303,.233,faded,'portPaint');
  b.box(W-.041,3.911,-.26,.227,.303,F-B,faded,'portPaint');
  b.box((L+W)*.5,3.911,B+.052,length,.303,.238,0xa7997c,'portPaint');
  // Broken glazing on the sill, displaced channel and old desks visible in
  // IMG_4112 / IMG_4113. Interior included for parallax, not a walkable room.
  for(let j=0;j<92;j++){
   const x=-52.971+r()*7.09,z=1.74-r()*.84,k=.03+r()*.151;
   b.plane(x,.777+r()*.012,z,k,k*.62,0xffffff,'vitre',r()*PI,-PI*.5,r()*.12);
  }
  b.rod(-50.61,.835,1.47,-47.6,1.28,1.516,.044,0xb9c4a4,'portPaint',8);
  b.rod(-47.42,.82,1.658,-47.082,2.516,1.669,.011,0xb2885b,'rust',5);
  for(const [x,z,a] of [[-51.57,-1.47,.52],[-51.713,.135,-.12],[-49.2,-1.42,.33]]){
   const t=local(x,z,a);
   t.box(0,1.566,0,1.17,.067,.638,shade(0xa19887),'wood');
   for(const d of [-1,1])t.box(d*.533,1.146,0,.063,.78,.549,shade(0x9c9172),'wood');
   t.box(0,1.208,-.219,1.09,.591,.072,0x72583c,'wood');
   t.box(.385,1.296,.036,.305,.046,.452,0x9f8463,'wood');
   t.box(.199,1.163,.041,.046,.748,.491,0x826145,'wood');
  }
  // V trestles in the hall and the first open bay. A square section changes
  // slope at the junction, as opposed to a column decorated with a decal.
  const stations=[-53.09,-50.72,-48.19,-44.78];
  const yRoof=4.276;
  const nPanel=7,panel=(R-L)/nPanel;
  for(let i=0;i<nPanel;i++){
   const x=L+(i+.5)*panel;
   b.box(x,4.369,0,panel-.007,.187,6.11,shade(cream),'shopSoffit');
   b.box(x,4.483,0,panel-.002,.063,6.16,shade(0x655f59),'stone');
   for(const d of [-1,1]){
    b.box(x,4.406,d*3.018,panel-.003,.19,.155,shade(cream),'civicGrime');
    b.box(x,4.512,d*3.081,panel,.042,.101,shade(0x766856),'rust');
   }
  }
  for(const x of stations){
   const open=x===stations.at(-1),base=open?.067:.757,y0=base+.258,y1=4.051;
   b.box(x,4.158,0,.298,.25,6.161,shade(chalk),'aggregate');
   b.box(x,4.04,0,.282,.043,6.122,shade(0x917d65),'rust');
   b.box(x,base+.135,-.245,.456,.307,.829,0xb2a58c,'aggregate');
   if(open){
    b.block(x,-.245,.45,2.36);
    b.box(x,.638,1.64,.302,1.246,.303,0x948975,'aggregate');
    b.box(x,2.526,1.64,.254,2.90,.288,0xb0a38e,'portPaint');
    b.block(x,1.64,.304,.304);
   }
   for(const d of [-1,1]){
    const dz=d*(open?2.566:1.524),dy=y1-y0,rx=Math.atan2(dz,dy);
    b.box(x,(y0+y1)/2,dz*.5-.245,.343,Math.hypot(dy,dz)+.048,.36,
          shade(open?0xd4d3bc:x===-50.72?0x799881:0x9c9b8a),'portPaint',0,rx);
    // Flaked edges curl away from the face. Keep them on the spar, not
    // suspended on an alpha card.
    for(let i=0;i<32;i++){
     const t=.1+.84*r(),dx=(r()-.5)*.24;
     const a=.183+(i%3)*.002;
     b.box(x+dx,y0+t*dy-Math.sin(rx)*d*a,-.245+dz*t+Math.cos(rx)*d*a,
           .016+r()*.054,.029+r()*.078,.009,shade(i%4?0xaca595:0x585648),'civicGrime',0,rx+.08,r()*.51);
    }
   }
  }
  for(const [x,z] of [[-49.16,2.381],[-45.26,-2.576]]){
   b.box(x,yRoof-.045,z,1.213,.091,.317,0x979586,'portPaint');
   for(const d of [-1,1])b.rod(x-.526,yRoof-.117,z+.072*d,x+.526,yRoof-.117,z+.072*d,.024,0xcac9b4,'plain',8);
   for(const d of [-1,1])b.box(x+.551*d,yRoof-.094,z,.054,.084,.274,0x62554a,'rust');
  }
  // w531017914: 6 mapped points simplified along two collinear sides. The overhanging
  // floor is separate from the street-level volume used by collisions.
  // Three × five bays, counted in IMG_4117; two concrete cheeks rise above
  // the top room. Recessed opening and flank slots are actual voids.
  const tx=-55.69,tz=-8.973,cabin=local(tx,tz);
  const a=2.563,l=4.577,xf=tx-a,xh=tx+a,zf=tz+l,zh=tz-l;
  const p=Array(3).fill(2*a/3),side=Array(5).fill(2*l/5);
  const base=4.33,cap=6.35;
  cabin.box(0,4.177,0,2*a+.224,.284,2*l+.231,0xbfb8a5,'civicGrime');
  cabin.box(0,4.333,0,2*a+.092,.052,2*l+.063,0x797168,'stone');
  for(const d of [-1,1]){
   cabin.box(d*1.643,3.951,0,.298,.262,2*l-.02,0x8c8679,'aggregate');
   cabin.box(0,3.924,d*3.882,4.72,.237,.296,0xa9a395,'aggregate');
  }
  windows(xf,zf,0,p,base,cap,[5.378,5.481,5.378],[[],['gone'],['missing']]);
  windows(xh,zf,PI/2,side,base,cap,[5.378,5.442],[[],[],[],[],['gone']]);
  windows(xh,zh,PI,p,base,cap,[5.378,5.481,5.378],[[],[],['gone']]);
  windows(xf,zh,-PI/2,side,base,cap,[5.378,5.442],[[],['gone'],[],[],[]]);
  cabin.box(0,6.454,0,2*a+.168,.209,2*l+.172,0xc6bfae,'civicGrime');
  cabin.box(0,6.58,0,2*a+.214,.069,2*l+.223,0x655842,'rust');
  cabin.box(0,6.618,0,2*a+.164,.066,2*l+.163,0x736855,'stone');
  // w531017913, stair core around the stair opening. Its whole footprint is
  // not extruded up to the crown: IMG_6641 and IMG_4117 show a short slot.
  for(const d of [-1,1]){
   cabin.box(d*1.018,5.438,-.737,.17,2.127,4.77,0x829584,'portPaint');
   cabin.box(d*1.018,6.366,-.737,.185,.239,4.77,0xb9b2a1,'aggregate');
   cabin.box(d*.979,4.82,1.644,.18,1.14,.136,0x899e90,'portPaint');
  }
  cabin.box(0,5.359,-3.04,2.181,2.018,.183,0x859e88,'portPaint');
  cabin.box(0,6.188,1.524,2.148,.331,.213,0xb8bca7,'portPaint');
  // Cast cheek walls. Each side window is a gap stood between two piers.
  const tower=local(tx,-9.6),high=11.52;
  tower.box(0,7.237,-1.029,1.854,5.831,1.21,0x9ca892,'portPaint');
  for(const d of [-1,1]){
   tower.box(.884*d,8.408,-.846,.432,3.647,1.692,0xd4cbbd,'aggregate');
   for(const z of [-1.53,-.154])tower.box(.884*d,10.691,z,.432,.935,.326,0xd0c8b7,'civicGrime');
   tower.box(.884*d,high-.188,-.846,.433,.376,1.692,0xc7bca9,'civicGrime');
   tower.box(.884*d,high+.014,-.846,.442,.038,1.714,steel,'rust');
   tower.box(0,10.92,-.847+d*.521,1.536,.089,.215,0x635345,'rust');
   if(d===1)tower.box(0,10.929,-.846,1.326,.054,1.276,0x464135,'metal');
   // Vertical seams on surviving limestone panels, interrupted where
   // delamination exposes the cracked backing.
   for(let j=0;j<8;j++){
    const y=6.943+.441*j;
    for(let i=0;i<3;i++)if(!(r()<.18)){
     tower.box(d*1.103,y,-.273-i*.563,.021,.43,.555,shade(cream),'civicGrime');
    }
    if(j!==4)tower.box(.884*d,y,.008,.427,.43,.036,shade(chalk),'aggregate');
   }
   // Internal stairwell guard visible through the glazed control room.
   cabin.rod(d*.916,4.368,1.702,d*.916,5.251,1.702,.022,rust,'rust');
   cabin.rod(d*.916,4.368,2.57,d*.916,5.251,2.57,.022,rust,'rust');
   for(const y of [4.781,5.238])cabin.rod(d*.916,y,1.702,d*.916,y,2.57,.019,rust,'rust');
  }
  // Irregular limestone veneer with recessed joints on the tower face.
  for(let j=0;j<9;j++){
   let x=-.674;
   while(x<.61){
    let wid=.253+r()*.326;if(x+wid>.53)wid=.674-x;
    const h=.376+r()*.015;
    for(const z of [-.42,-1.627])tower.box(x+wid*.5,6.867+j*.394,z,wid-.016,h,.061,shade(0xe4ddca),'civicGrime',0,.024*r(),(r()-.5)*.077);
    x+=wid;
   }
  }
  // Fixed external ladder documented in both views from the flat roof.
  for(const d of [-1,1])cabin.rod(d*.282,4.329,l+2.10,d*.282,6.724,l+.02,.021,0x613f32,'rust',8);
  for(let j=0;j<=10;j++){
   const t=.021+j*.095;
   cabin.rod(-.296,4.329+2.395*t,l+2.10-2.08*t,.296,4.329+2.395*t,l+2.10-2.08*t,.014,0x785442,'rust',6);
  }
  // The upstairs sapling in IMG_4120 is rooted inside the broken glazing.
  // Local stems are needed here: the city's generic tree system assumes soil.
  const shrub=(g,x,y,z,height)=>{
   const px=g===cabin?tx:0,pz=g===cabin?tz:0;
   const leaf=(x,y,z,q,a)=>{
    const dx=Math.cos(a)*q,dz=Math.sin(a)*q,dy=(r()-.63)*q;
    const k=shade([0x644e25,0x707041,0x8e692e,0x758148][int(4)]),center=[x+.527*dx,y+.6*dy,z+.527*dz];
    const root=[x,y,z],tip=[x+dx,y+dy,z+dz];
    for(const d of [-1,1]){
     const near=[x+.28*dx+.27*d*dz,y+.196*dy+.125*q,z+.28*dz-.27*d*dx];
     const far=[x+.582*dx+.247*d*dz,y+.572*dy+.143*q,z+.582*dz-.247*d*dx];
     face('portLeaves',root,center,near,k);face('portLeaves',near,center,far,k);face('portLeaves',far,center,tip,k);
    }
   };
   for(let j=0;j<3;j++){
    const startX=x+r()*.168,startZ=z+r()*.162,angle=PI*2*r(),dx=.27*Math.cos(angle)*height,dz=.21*Math.sin(angle)*height,H=height*(.73+r()*.27);
    g.rod(startX,y,startZ,startX+dx*.38,y+H*.52,startZ+dz*.38,.015,0x898171,'wood');
    g.rod(startX+dx*.38,y+H*.52,startZ+dz*.38,startX+dx,y+H,startZ+dz,.008,0x6a654a,'wood');
    for(let k=0;k<8;k++){
     const t=.23+r()*.692,u=startX+dx*t,v=startZ+dz*t,h=y+H*t,ex=u+(r()-.5)*.63,ez=v+(r()-.5)*.66,ey=h+r()*.218;
     g.rod(u,h,v,ex,ey,ez,.0058,0x514439,'wood',4);
     for(let l=0;l<6;l++){
      const s=.24+r()*.76,q=.038+r()*.063;
      leaf(px+u+(ex-u)*s,h+(ey-h)*s,pz+v+(ez-v)*s,q,r()*2*PI);
     }
    }
   }
  };
  shrub(cabin,1.814,4.34,3.281,1.918);
  shrub(cabin,1.692,4.34,-2.681,1.33);
  // Kvas booth, double reference IMG_6629 (street side of the door) and
  // IMG_4109 (reverse, with service façade). The exact site is estimated.
  const kx=-58.401,kz=6.117,ka=1.83,R0=.566;
  const booth=local(kx,kz,ka);
  const ring=(a,radius)=>{
    const x=radius*Math.sin(a),z=radius*Math.cos(a);
    return local(kx+Math.cos(ka)*x+Math.sin(ka)*z,kz-Math.sin(ka)*x+Math.cos(ka)*z,ka+a);
  };
  booth.block(0,.01,1.145,1.194);
  booth.rod(0,.033,0,0,.147,0,.791,0x704332,'rust',27);
  booth.rod(0,.134,0,0,.184,0,.589,0x51483c,'metal',28);
  booth.rod(0,2.185,0,0,2.324,0,.613,0x917159,'rust',28);
  booth.rod(0,2.311,0,0,2.389,0,.969,0xb4a070,'portPaint',28);
  booth.rod(0,2.371,0,0,2.423,0,.979,0x7d4230,'rust',28);
  const n=42,arc=2*PI/n,sector=2*R0*Math.tan(arc/2);
  for(let j=0;j<n;j++){
   const a=j*arc,g=ring(a,R0),door=j<=3||j>=n-3;
   if(!door){
    g.box(0,1.177,0,sector+.001,2.093,.037,0xe9bd58,'portPaint');
    if(j%7===3)g.box(0,1.18,.023,.023,2.07,.024,0xb47c42,'rust');
    if(j%7===3)for(const y of [.24,.46,.88,1.11,1.58,2.13])g.rod(0,y,.031,0,y,.045,.009,steel,'rust',6);
   }else g.box(0,2.126,0,sector+.003,.346,.042,0xdbb34e,'portPaint');
   g.box(0,2.258,0,sector+.003,.109,.057,0x956038,'rust');
  }
  for(const d of [-1,1])booth.box(d*.305,1.031,.451,.046,1.822,.095,0x4c5a4f,'portPaint');
  booth.box(0,1.959,.455,.66,.041,.09,0x9ca495,'rust');
  const hingeX=-.313,hingeZ=.481,turn=-2.049;
  const door=local(kx+Math.cos(ka)*hingeX+Math.sin(ka)*hingeZ,kz-Math.sin(ka)*hingeX+Math.cos(ka)*hingeZ,ka+turn);
  door.box(.324,1.029,0,.648,1.736,.052,0xb48149,'portPaint');
  door.block(.321,0,.661,.086);
  for(const d of [-1,1]){
   door.box(.319+d*.301,1.032,-.023,.047,1.742,.074,rust,'rust');
   door.box(.32,1.034+d*.799,-.027,.639,.063,.078,rust,'rust');
   door.rod(.028,1.034+d*.782,-.063,.62,1.034-d*.782,-.063,.019,steel,'rust',6);
   door.rod(0,1.034+d*.526,0,0,1.034+d*.691,0,.033,0x5d452f,'rust',7);
  }
  booth.box(.41,.535,.428,.179,.743,.072,0x4e493c,'rust');
  booth.rod(.407,.165,.49,.407,.871,.49,.031,0xa0ad93,'portPaint',9);
  booth.rod(.407,.831,.49,.409,.833,.652,.028,0xa0ad93,'portPaint',8);
  // Raised rims and weathered pale strokes on the oxidised individual boards.
  // Letter shapes are original linework, not sampled imagery.
  const glyphs=[
   [[0,0,0,1],[0,.54,1,1],[.12,.54,1,0]],
   [[0,0,0,1],[0,1,.84,1],[.84,1,1,.81],[1,.81,.82,.59],[0,.53,.82,.59],
    [.82,.59,1,.31],[1,.31,.71,0],[.71,0,0,0]],
   [[0,0,.47,1],[.47,1,1,0],[.24,.39,.73,.39]],
   [[1,.87,.79,1],[.79,1,.19,.91],[.19,.91,.04,.58],[.04,.58,.13,.14],[.13,.14,.82,0],[.82,0,.99,.14]]
  ];
  for(let i=0;i<15;i++){
   const g=ring(i*2*PI/15,1.013),tilt=(r()-.5)*.09;
   g.box(0,2.566,0,.416,.477,.047,shade(0x9e543d),'portPaint',0,tilt,.005);
   g.box(.178,2.526,-.068,.033,.387,.096,0x643a2c,'rust');
   if(i%5===4)continue;
   for(const [x,y,a,z] of glyphs[i%5]){
    if(r()<.13&&i>4)continue;
    const dx=.254*(a-x),dy=.309*(z-y);
    g.box((x+a-1)*.127,2.574+(y+z-1)*.155,.031,.038,Math.hypot(dx,dy)+.01,
          .008,shade(i>4?0xb6ab9c:0xe4dcc9),'portPaint',0,tilt,-Math.atan2(dx,dy));
   }
  }
  // Patchy colonisation of the forecourt joints, not a row of identical
  // trees planted across the middle of the pedestrian path.
  const patches=[[-63.076,3.54,2.64,.63],[-59.74,4.59,1.72,.99],[-56.982,6.638,2.104,.98],
    [-58.64,6.047,2.07,.38],[-52.15,2.282,2.8,.82],[-48.68,2.114,4.064,.87],
    [-45.13,3.02,1.68,.754],[-43.81,5.521,2.05,.93],[-61.06,-9.613,5.772,1.26],
    [-51.89,-9.01,2.172,1.07],[-65.941,-.87,1.21,6.93],[-55.11,-13.251,3.264,.63]];
  for(const [x,z,width,depth] of patches){
   b.plane(x,.081,z,width*1.24,depth*1.793,0x565849,'contact',0,-PI*.5);
   for(let i=0;i<33;i++){
    const u=x+(r()-.5)*width,v=z+(r()-.5)*depth;
    const h=.119+r()**1.5*.63;
    // Twisted blades are actual individual triangles. Seed stalks on tall
    // plants branch towards the light; no view-facing grass cards.
    const tint=shade(0xcbbf90),phase=r()*PI,tilt=(r()-.5)*.195;
    for(let j=0;j<13;j++){
     const a=phase+j*2.4,si=Math.sin(a),co=Math.cos(a);
     const f=(Math.sin(j*47+u*137)*.5+.5),H=h*(.25+.75*f);
     const width=.005+.007*(1.-f),R=j*.0082;
     const px=u+R*co,pz=v+R*si,g=H*(.094+(j%4)*.068);
     const P=[px,.064,pz],M=[px+co*g*.455+tilt*.219,.061+H*.662,pz+si*g*.34];
     const bottom=[px+width*si,.064,pz-width*co];
     const left=[M[0]+width*si*.6,M[1]+.002,M[2]-width*co*.96];
     const tip=[px+co*g+tilt*.269,.061+H,pz+si*g+.113*tilt];
     const tone=tint.clone().multiplyScalar(.153+.31*f);
     face('portLeaves',P,bottom,M,tone);face('portLeaves',bottom,left,M,tone);
     face('portLeaves',left,tip,M,tone.multiplyScalar(1.46));
     if(j===0&&H>.36){
      const offset=[tip[0]-.009,tip[1]+.052,tip[2]-.008];
      const seed=[tip[0]+.011,tip[1]+.092,tip[2]+.006];
      face('portLeaves',tip,offset,seed,tone.multiplyScalar(1.4));
     }
    }
    if(i%2===0)b.box(u,.085,v,.036+r()*.19,.01+r()*.041,.03+.129*r(),shade(0x8a8268),'stone',r()*PI,r()*.258,r()*.139);
   }
  }
  for(const [u,v,h,type] of [
    [-59.81,3.75,9.362,1],[-55.008,6.254,6.582,1],[-60.41,3.92,6.9,1],[-64.76,3.582,8.086,1],[-55.36,5.1,2.099,1],
    [-42.951,3.96,11.754,2],[-42.71,4.24,8.814,2],[-42.58,5.27,4.92,1],[-42.468,5.183,2.694,0],
    [-61.14,-9.79,9.732,1],[-60.918,-10.362,4.59,0],[-65.39,-3.93,5.51,1],[-68.84,-7.41,13.61,2],
    [-67.04,-.131,13.584,1],[-62.72,-10.73,3.438,0],[-46.114,-7.897,12.58,1],[-46.84,-6.913,3.12,0],
    [-45.7,-8.22,7.138,2],[-43.573,-6.989,8.184,2],[-42.685,-6.917,3.15,0],[-44.911,-5.731,2.14,0]
  ]){
   const [x,z]=at(u,v);
   if(!w.field.free(x,z,.284))continue;
   host.trees.push({x,z,h,type,yaw:r()*PI*2,shade:.71+r()*.24,variant:int(3)});
   if(h>4)b.block(u,v,.165,.165);
  }
  shrub(b,-52.36,.097,3.146,1.842);shrub(b,-57.813,.108,6.819,1.624);
  shrub(b,-44.39,.104,3.661,1.697);
  w.flush();host.nodes.push(...w.nodes);
 };
})();
