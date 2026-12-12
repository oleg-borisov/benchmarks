'use strict';
/* Café Pripyat, public exterior. Footprint w209878496, terrace w531017918
 * © OpenStreetMap contributors, ODbL 1.0. See tools/RIVER-CAFE.md for the
 * photographic survey, limits of the reconstruction and sources.
 * Own geometry, including the lettering; no rendered facade on a box. */
(()=>{
 const T=THREE,PI=Math.PI;
 // Only the mapped city water parcels. The separate shoreline scene uses its
 // own mirror pass. Sky and normals already belong to the offline archive.
 window.riverSurface=(material,pix,breeze)=>{
  material.polygonOffset=true;material.polygonOffsetUnits=-1;
  material.onBeforeCompile=shader=>{
   shader.uniforms.riverSky={value:pix.sky};
   shader.uniforms.riverNoise={value:pix['concrete-normal']};
   shader.uniforms.riverTime=breeze;
   shader.vertexShader='varying vec3 riverAt;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    riverAt=(modelMatrix*vec4(transformed,1.)).xyz;`);
   shader.fragmentShader='varying vec3 riverAt;uniform sampler2D riverSky,riverNoise;uniform float riverTime;\n'+
    `
    float riverHash(vec2 xy){
      vec3 p=fract(vec3(xy.xyx)*.1073);
      p+=dot(p,p.yzx+33.31);
      return fract((p.x+p.y)*p.z);
    }
    float riverFoil(vec2 xy){
      vec2 i=floor(xy),f=fract(xy);
      f=f*f*(3.-2.*f);
      return mix(mix(riverHash(i),riverHash(i+vec2(1.,0.)),f.x),
                 mix(riverHash(i+vec2(0.,1.)),riverHash(i+vec2(1.)),f.x),f.y)-.5;
    }
    `+
    shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 ray=riverAt-cameraPosition;
    float dist=length(ray);
    ray=normalize(ray);
    vec2 axis=vec2(dot(riverAt.xz,vec2(.95,.312)),dot(riverAt.xz,vec2(-.312,.95)));
    float fade=1.-smoothstep(22.,136.,dist);
    vec2 drift=vec2(riverTime*.151,-riverTime*.334);
    vec2 warp=texture2D(riverNoise,axis*vec2(.011,.013)-drift*.011).rg-.5;
    vec2 rush=texture2D(riverNoise,axis*vec2(.036,.223)+drift*.068+warp*.13).rg-.5;
    vec2 wind=texture2D(riverNoise,axis*vec2(.089,.49)-drift*.214+warp*.19).rg-.5;
    vec2 slip=(warp*.076+(.45+.55*fade)*(rush*.245+wind*.13))*vec2(.54,1.);
    float narrow=(1.-smoothstep(.085,.45,fwidth(axis.y)))*riverFoil(axis*vec2(.88,6.1)+drift*2.7+warp);
    float broad=(1.-smoothstep(.38,1.3,fwidth(axis.y)))*riverFoil(axis*vec2(.35,1.73)-drift*.41+warp);
    slip.y+=narrow*.22+broad*.091;
    vec3 n=normalize(vec3(slip.x,1.,slip.y));
    vec3 reflected=reflect(ray,n);
    float fresnel=pow(1.-clamp(dot(-ray,n),.0,1.),3.8);
    vec2 st=vec2(atan(reflected.z,reflected.x)*.15915494+.5,
     asin(clamp(reflected.y*.42+.21,.16,.99))*.31830989+.5);
    vec3 sky=textureLod(riverSky,st,0.).rgb;
    float shine=pow(max(0.,dot(reflected,normalize(vec3(.4,.64,.91)))),168.);
    vec3 aerial=mix(vec3(.195,.238,.28),sky*vec3(.61,.71,.83),.54);
    vec3 water=mix(vec3(.025,.056,.055),aerial,.064+.63*fresnel);
    float spec=clamp(.49+.84*rush.y+.23*wind.x+.74*narrow+.43*broad,.15,.86);
    float shade=mix(1.,clamp(7.5*dot(outgoingLight,vec3(.3,.57,.13)),.73,1.),1.-smoothstep(8.,24.,dist));
    outgoingLight=water*shade*(.817+.38*spec)+shine*vec3(1.,.876,.65);
    #include <opaque_fragment>
    // The final opaque pass does not display alpha. Mark the water so the
    // horizon-based contact filter avoids self-occlusion at grazing angles.
    gl_FragColor.a=0.;`);
  };
 };
 window.buildRiverCafe=function(host,site){
  const w=new Zone.World(host.root,host.materials,host.field);
  w.layer='detail';w.cell=1e5;
  // Orient the front and back to the mapped ends of the long hall. Local
  // +z looks into the town; -z is the river terrace. All lengths are metres.
  const X=532.585,Z=-214.555,A=-.3175311701536387,C=Math.cos(A),S=Math.sin(A);
  const xz=(x,z)=>[X+C*x+S*z,Z-S*x+C*z];
  const local=(x,z)=>[(x-X)*C-(z-Z)*S,(x-X)*S+(z-Z)*C];
  const anchor=(x,z,a=0)=>w.builder(...xz(x,z),A+a);
  const b=anchor(0,0);
  let seed=209878496;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const shade=(color,k=.77+r()*.4)=>new T.Color(color).multiplyScalar(k);
  const int=(n)=>Math.floor(n*r());
  const rust=0x8c6449,zinc=0x8a9284,iron=0x514839,green=0x80a090;
  const F=1.09,sill=1.41,head=5.13,cy=(sill+head)*.5;
  w.field.register(site.points,'wall',site.holes);

  // Independent coloured glass and oxidised, raised lead seams. These use
  // the existing CC0 concrete samples for streaks, not an image of the mural.
  const m=w.materials;
  m.cafeVitre=new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.83,
   depthWrite:false,side:T.DoubleSide,forceSinglePass:true,specular:0x899897,
   shininess:53,normalMap:m.concrete.normalMap,normalScale:new T.Vector2(.055,.105)});
  m.cafeVitre.onBeforeCompile=shader=>{
   shader.uniforms.pitting={value:m.concrete.map};
   shader.vertexShader='varying vec3 cafeAt;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n cafeAt=position;');
   shader.fragmentShader='varying vec3 cafeAt;uniform sampler2D pitting;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 grid=vec2(cafeAt.x-.31*cafeAt.z,cafeAt.y);
    float dirt=texture2D(pitting,grid*vec2(.64,.74)).g;
    float run=texture2D(pitting,grid*vec2(4.4,.15)).g;
    float flake=smoothstep(.15,.43,dirt+.37*run);
    outgoingLight=mix(outgoingLight*.89+diffuseColor.rgb*(.25+dirt),vec3(.17,.14,.12),flake*.53);
    #include <opaque_fragment>`);
  };
  m.cafeLead=new T.MeshStandardMaterial({vertexColors:true,roughness:.71,metalness:.18,side:T.DoubleSide});
  m.cafeStone=new T.MeshStandardMaterial({vertexColors:true,roughness:.97,side:T.DoubleSide,
   map:m.concrete.map,normalMap:m.concrete.normalMap,normalScale:new T.Vector2(.61,.55)});
  m.cafeStone.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    diffuseColor.rgb*=3.43;`);
  };
  m.cafeEnamel=new T.MeshStandardMaterial({roughness:.56,normalMap:m.concrete.normalMap,
   normalScale:new T.Vector2(.21,.21)});
  m.cafeEnamel.onBeforeCompile=shader=>{
   shader.uniforms.rustSite={value:m.concrete.map};
   shader.uniforms.scratch={value:m.civicGrime.map};
   shader.vertexShader='varying vec3 paintAt;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    paintAt=(instanceMatrix*vec4(position,1.)).xyz;
    vNormalMapUv=vec2(.67*paintAt.x-.28*paintAt.z,paintAt.y);`);
   shader.fragmentShader='varying vec3 paintAt;uniform sampler2D rustSite,scratch;\n'+
    shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 grid=vec2(paintAt.x-.61*paintAt.z,paintAt.y);
    float spot=texture2D(rustSite,grid*vec2(1.35,1.06)).g;
    float pit=texture2D(scratch,grid*vec2(2.5,2.4)).r;
    float run=texture2D(rustSite,grid*vec2(5.,.85)).g;
    float rim=1.-smoothstep(.0,.49,paintAt.y);
    float corrosion=1.-smoothstep(.133,.161,spot*.51+pit*.39+run*.27-.036*rim);
    vec3 enamel=diffuseColor.rgb*clamp(.69+run*.67+spot*.67,.22,1.08);
    diffuseColor.rgb=mix(enamel,vec3(.21,.082,.038)*(.49+pit*2.),corrosion);
    `);
  };

  // Raised hall, flagstone floor, low casework, exposed steel structure and
  // set-back service core. Sight lines remain open through the real voids.
  b.box(0,.42,0,14.94,.97,26.24,0xadada1,'civicMasonry');
  b.box(0,.96,0,15.09,.21,26.38,0xc0b490,'civicGrime');
  w.parcel(site.points,F,'terrazzo',0xb7b0a5,2.1,site.holes);
  for(const [x,z,width,depth] of [[-8.94,-1.16,3.04,8.17],[8.29,.22,1.66,6.11]]){
   b.box(x,.49,z,width,1.14,depth,0xa9a38e,'civicMasonry');
   b.box(x,5.25,z,width+.46,.27,depth+.53,0xab9d88,'shopSoffit');
   b.box(x,5.43,z,width+.5,.1,depth+.58,0x645345,'rust');
  }
  b.box(0,5.31,0,17.33,.27,28.5,0xa7a297,'shopSoffit');
  b.box(0,5.494,0,17.38,.107,28.55,0x484338,'stone');
  for(let n=-14;n<=14;n++){
   const z=.966*n;
   b.box(0,5.135,z,17.08,.16,.042,shade(iron),'metal');
   b.box(0,5.047,z,17.12,.025,.113,shade(rust),'rust');
  }
  for(const x of [-6.19,-1.29,1.29,6.19]){
   b.box(x,4.963,0,.148,.209,26.3,0x504434,'rust');
   for(const z of [-11.9,-4.88,2.68,11.9]){
    b.box(x,3.08,z,.148,4.04,.157,shade(x>0?0x947d61:0x776853),'metal');
    b.box(x,4.813,z,.22,.141,.32,0x56493a,'rust');
    b.box(x,1.194,z,.248,.18,.27,0x696353,'civicGrime');
   }
  }
  for(const x of [-2.4,3.3]){
   b.box(x,3.1,-.75,.22,4.02,6.3,0x988875,'shopBrick');
   for(const z of [-3.35,-1.3,1.17])b.box(x-.126,3.01,z,.068,3.81,.076,0x71503d,'rust');
  }
  for(const z of [-3.91,2.39]){
   b.box(.45,4.26,z,5.91,1.62,.21,0x837764,'civicGrime');
   for(const x of [-1.52,2.09])b.box(x,2.268,z,1.84,2.35,.17,0x978568,'shopBrick');
  }
  for(const [x,z,length,ang] of [[-1.6,6.74,7.02,.04],[4.57,-6.84,5.33,1.53],[-4.32,-5.93,2.42,-.15]]){
   const f=anchor(x,z,ang);
   for(const s of [-1,1])f.box(s*(length*.5-.062),1.553,0,.094,.92,.82,0x665041,'wood');
   f.box(0,1.981,0,length,.11,.86,0x887259,'wood');
   f.box(0,1.38,.366,length,.48,.052,0x6a5343,'wood');
   for(let j=0;j<length-.5;j+=1.3){
    f.box(j-length/2+.24,1.638,0,.033,.61,.77,0x8e7967,'wood');
    f.box(j-length/2+.24,1.829,.387,.91,.34,.037,0x786048,'wood',0,-.25-r()*.97,r()*.04);
   }
  }
  for(let j=0;j<125;j++){
   const x=(r()-.5)*12.8,z=(r()-.5)*24.1,t=r();
   if(t<.58)b.plane(x,F+.008+r()*.032,z,.055+r()*.27,.09+r()*.39,0xeee7d7,'vitre',r()*PI,-PI/2);
   else b.box(x,F+.024+r()*.052,z,.15+r()*.75,.029+r()*.054,.073+r()*.113,shade(0x807263),t<.84?'wood':'civicGrime',r()*PI,.06*r(),.09*r());
  }
  for(const side of [-1,1])for(const end of [-1,1]){
   const x=6.86*side,z=12.52*end;
   b.box(x,3.12,z,1.23,4.026,1.218,shade(0xc3b69f),'civicGrime');
   for(let j=0;j<8;j++){
    b.box(x,1.353+j*.496,z+end*.62,1.247,.488,.052,shade(0xc5c2b5),'aggregate');
    b.box(x+side*.622,1.353+j*.496,z, .061,.488,1.224,shade(0xc7c1b2),'aggregate');
   }
  }

  // Coloured fragments in the city-facing elevation. Deformed, leaded
  // quadrilaterals describe an original non-figurative river motif, not a
  // pixel reproduction of the lost panes. Missing cells leave real holes.
  function artGlass(frame,j,left,right){
   const {point}=frame;
   const cols=4,rows=12;
   const cobalt=0x234568,jade=0x2d766c,milk=0xddcea5,am=0xda9b40,red=0x862931,ink=0x1d3b44;
   const ribbons=[ink,0x557868,0x438e8d,am,cobalt,jade,milk,red,0x63968a,milk,cobalt,0x5d736e];
   const edge=[6,4,0,1,0,1,3,6,4,5],crown=[9,10,12,11,12,12,10,11,10,8];
   const grid=[];
   for(let k=0;k<=cols;k++){
    const u=left+(right-left)*k/cols;
    grid[k]=[];
    for(let i=0;i<=rows;i++){
     const y=i/rows,f=Math.sin(y*PI),h=Math.sin(u*.89+i*.15)*.243+Math.sin(u*1.25-i*.29)*.11;
     const xx=k===0||k===cols?u:u+(r()-.5)*.177+.084*Math.sin(i*.68+j);
     grid[k].push([xx,sill+.062+(head-sill-.123)*y+f*(h+(r()-.5)*.135)]);
    }
   }
   for(let k=0;k<cols;k++)for(let i=0;i<rows;i++){
    if(i<edge[j]||i>=crown[j]||(i<=edge[j]+1&&r()<.32)||r()<.056)continue;
    const ring=[grid[k][i],grid[k+1][i],grid[k+1][i+1],grid[k][i+1]];
    const [u,v]=ring[0];
    const slope=4.8+.28*(u-1.48)**2;
    let col=ribbons[i];
    if(Math.abs(slope-i)<.97&&Math.abs(u)<4.4)col=i===5?am:milk;
    if(r()<.14)col=[am,cobalt,milk,jade,red][int(5)];
    col=shade(col,.63+r()*.63);
    const mid=ring.reduce(([x,y],[a,b])=>[x+a*.25,y+b*.25],[0,0]);
    const inner=ring.map(([x,y])=>[x*.927+mid[0]*.073,y*.927+mid[1]*.073]);
    const face=(mat,a,b,c,color,za=0,zb=0,zc=0)=>w.triangle(mat,point(...a,za),point(...b,zb),point(...c,zc),a,b,c,color);
    const dz=r()*.012;
    face('cafeVitre',inner[0],inner[1],inner[2],col,dz,dz,dz);
    face('cafeVitre',inner[0],inner[2],inner[3],col,dz,dz,dz);
    for(let t=0;t<4;t++){
     const n=(t+1)%4;
     face('cafeLead',ring[t],ring[n],inner[t],0x383430,.024,.024,dz);
     face('cafeLead',ring[n],inner[n],inner[t],0x342d24,.024,dz,dz);
    }
   }
  }
  // All four curtain walls lean outward. Each has a rolled sill, a split
  // transom, a structural frame and separate glazing, no backing plane.
  function glazed(x,z,yaw,span,n,art=false,lean=.85){
   const f=anchor(x,z,yaw),a=A+yaw,[ox,oz]=xz(x,z),ca=Math.cos(a),sa=Math.sin(a);
   const p=span/n,tilt=Math.atan2(lean,head-sill),incl=1/Math.cos(tilt);
   const depth=y=>lean*(y-head)/(head-sill);
   const point=(u,y,v=0)=>[ox+ca*u+sa*(depth(y)+v),y,oz-sa*u+ca*(depth(y)+v)];
   const cross=(u,y,dx,h,d,col,mat,shift=0)=>f.box(u,y,depth(y)+shift,dx,h*incl,d,col,mat,0,tilt);
   const glass=(u,v,y,Y)=>{
    const rand=r(),width=v-u;
    if(rand<.38)return;
    if(rand>.75){f.plane((u+v)/2,(y+Y)/2,depth((y+Y)/2),width,(Y-y)*incl,0xffffff,'vitre',0,tilt);return}
    const top=r()>.4?Y:y;
    const corner=r()>.5?u:v;
    const pp=[[corner,top],[corner===u?v:u,top],[corner===u?v-.28*width:u+.24*width,top===Y?Y-.28:y+.24],
     [corner+(corner===u?1:-1)*.23*width,top===Y?Y-.58:y+.37],[corner,top===Y?Y-1:y+.87]];
    const center=point(corner,top);
    for(let i=1;i<4;i++)w.triangle('vitre',center,point(...pp[i]),point(...pp[i+1]),[0,0],pp[i],pp[i+1],0xffffff);
   };
   f.box(0,1.222,-.529,span+.11,.293,1.055,0x9c9884,'civicMasonry');
   f.box(0,1.38,-.568,span+.15,.061,1.016,0xb7b199,'civicGrime');
   for(let j=0;j<=n;j++){
    const u=-span/2+p*j;
    cross(u,cy,.119,head-sill,.139,shade(0xbab3a4),'metal');
    cross(u-.032,cy,.029,head-sill,.026,shade(0x7d624f),'rust',.079);
    for(const y of [sill+.15,head-.146,3.12]){
     cross(u,y,.122,.098,.019,shade(rust),'rust',.082);
     cross(u+.022,y,.021,.022,.017,0x494639,'metal',.1);
    }
    if(j===n)continue;
    const mid=u+p*.5,t=art?3.29:3.076;
    for(const y of [sill+.033,t,head-.047]){
     if(y===t&&!art&&r()<.2)continue;
     cross(mid,y,p-.109,.076,.085,shade(0x988a78),'metal');
     cross(mid,y-.024,p-.11,.023,.013,shade(rust),'rust',.046);
    }
    if(art)artGlass({point},j,u+.051,u+p-.051);
    else{
     glass(u+.056,u+p-.056,sill+.063,t-.032);
     glass(u+.056,u+p-.056,t+.031,head-.07);
    }
    if(!art&&r()<.26)f.rod(u+.04,head-.12,-.07,u+.098+r()*.37,2.6,-.46,.014,iron,'rust');
   }
  }
  glazed(0,13.119,0,12.58,10,true);glazed(0,-13.119,PI,12.58,10);
  for(const [d,z0,z1,n] of [[1,-11.97,-2.83,6],[1,3.27,11.97,6],[-1,-11.97,-5.23,5],[-1,2.92,11.97,6]]){
   glazed(7.46*d,(z0+z1)/2,d*PI/2,z1-z0,n);
  }
  // Glazed projecting entrance and smaller service wing; casements open
  // obliquely to the entrance. No access through the exterior collision.
  for(const [sign,z0,z1,x] of [[-1,-5.24,2.92,10.46],[1,-2.83,3.28,9.12]]){
   const width=x-7.47,f=anchor(x*sign,(z0+z1)/2,sign*PI/2),span=z1-z0;
   for(const d of [-1,1]){
    f.box(d*(span/2-.121),3.088,-width/2,.247,3.99,width,0xc1bba8,'civicGrime');
    f.box(d*(span/2-.055),3.08,.024,.13,4.01,.138,0xbbaf98,'metal');
    f.box(d*(span/2+.011),3.16,-.036,.058,3.97,.41,0x9b624a,'rust');
   }
   f.box(0,4.42,-.1,span,1.35,.23,0xac8c6a,'shopBrick');
   f.box(0,3.725,.008,span,.104,.155,0xbeb5a5,'metal');
   for(let n=-3;n<=3;n++){
    const u=(n-.5)*(span-.3)/8,step=(span-.3)/8;
    f.box(u,2.399,0,.093,2.61,.14,shade(0xbab3a6),'metal');
    f.box(u,4.408,.036,.047,1.282,.044,shade(rust),'rust');
    if(Math.abs(n)>1&&r()>.31)f.plane(u+step/2,2.39,0,step-.07,2.524,0xdddddd,'vitre');
   }
   const door=anchor(sign*(x-.48),(z0+z1)/2+.14,sign*PI/2+.79);
   for(const d of [-1,1]){
    door.box(.443*d,2.37,0,.061,2.526,.068,0x8d8a76,'metal');
    door.box(0,2.37+d*1.225,0,.878,.096,.073,0x98826e,'metal');
   }
   door.box(0,1.49,0,.826,.596,.039,0x986346,'rust');
   door.box(.31,2.18,.076,.031,.336,.034,0x675d47,'metal');
  }
  // Bent sheet fascia, drip flanges and the open safety rail just behind it.
  for(const [x,z,rot,width] of [[0,14.24,0,17.4],[0,-14.24,PI,17.4],[8.65,0,PI/2,28.46],[-8.65,0,-PI/2,28.46]]){
   const f=anchor(x,z,rot);
   f.box(0,5.305,0,width,.59,.078,0x80796b,'metal');
   f.box(0,5.605,.022,width+.068,.048,.22,0x847b64,'rust');
   f.box(0,5.007,.036,width+.052,.054,.142,0x4a3e34,'rust');
   const count=Math.floor(width/.106);
   for(let j=0;j<count;j++){
    if(r()<.053)continue;
    const h=.55-r()**8*.21;
    f.box((j+.5)*width/count-width/2,5.57-h*.5,.054,.044,h,.061,shade(0x9a9483),'metal',0,r()*.065,r()**9*.137);
   }
   for(let j=0;j<width-1.6;j+=1.91){
    const u=j-width*.5+.24,h=.53-r()**6*.16;
    f.rod(u,5.49,-.26,u+.033,5.53+h,-.29,.018,rust,'rust');
    f.rod(u,5.53+h,-.29,u+1.92,6.025,-.29,.016,rust,'rust');
   }
  }
  // Individually extruded channels, back stays and traces of missing sheet
  // on the И and Ь. The wording is the photographed Cyrillic ПРИПЯТЬ.
  const strokes=[
   [[0,0,0,1],[0,1,1,1],[1,1,1,0]],
   [[0,0,0,1],[0,1,1,1],[1,1,1,.49],[1,.49,0,.49]],
   [[0,0,0,1],[0,.02,1,.98],[1,1,1,0]],
   [[0,0,0,1],[0,1,1,1],[1,1,1,0]],
   [[1,0,1,1],[0,1,1,1],[0,1,0,.5],[0,.5,1,.5],[0,0,.7,.5]],
   [[-.07,1,1.07,1],[.5,1,.5,0]],
   [[0,0,0,1],[0,0,1,0],[1,0,1,.49],[1,.49,0,.49]]
  ];
  for(const side of [1,-1]){
   const f=anchor(0,13.647*side,side===1?0:PI);
   f.box(0,5.81,-.013,7.44,.076,.084,0x6a5945,'rust');
   for(let j=0;j<strokes.length;j++){
    const left=(j-3)*1.02-.364;
    for(const x of [left,left+.686]){
     f.box(x,5.893,0,.042,.794,.048,0x72583d,'rust');
     f.rod(x,6.66,-.08,x,5.57,-.806,.018,iron,'rust');
    }
    for(const [u,y,v,t] of strokes[j]){
     const x=left+(u+v)*.337,Y=6.028+(y+t)*.683,dx=(v-u)*.674,dy=(t-y)*1.366;
     const length=Math.hypot(dx,dy),turn=Math.atan2(dy,dx);
     const broken=side===1&&((j===2&&u===0&&v===1)||(j===6&&u===1));
     for(const edge of [-1,1]){
      f.box(x-.078*Math.sin(turn)*edge,Y+.078*Math.cos(turn)*edge,0,length+.025,.018,.123,
       shade(0x7d8266),'metal',0,0,turn);
     }
     if(!broken)f.box(x,Y,.068,length+.067,.149,.023,shade(0xb9c5a1,.86+r()*.26),'metal',0,0,turn);
     else{
      f.box(x-dx*.29,Y-dy*.29,.069,length*.44,.149,.021,0x9da083,'rust',.11,0,turn);
      f.rod(x-dx*.46,Y-dy*.46,.018,x+dx*.5,Y+dy*.5,.024,.016,0x806444,'rust');
     }
    }
   }
  }
  // Terrace landing. The historic stone promontory stands much higher than
  // the water. Relief is compressed here to meet the existing flat streets.
  const terrace=[
   [7.44,-13.25],[6.82,-14.92],[4.86,-17.36],[2.23,-19.08],[-.81,-19.93],[-3.95,-19.78],
   [-6.89,-18.68],[-9.35,-16.71],[-11.09,-14.09],[-11.93,-11.06],[-11.93,-10.43],
   [-16.85,-10.43],[-16.85,2.93],[-10.46,2.93],[-10.46,-5.24],[-7.48,-5.24],
   [-7.47,-9.25],[13.86,-9.25],[13.86,-13.25]
  ];
  w.parcel(terrace.map(p=>xz(...p)),F,'paving',0xc6c7bf,3.8);
  w.field.register(terrace.map(p=>xz(...p)),'paving');
  const stairs=[];
  // The walker and the visible treads share this definition, including the
  // wide landing by the door. Preserve other sites' custom ground levels.
  function stair(x,z,angle,width,count,run,from,to){
   const f=anchor(x,z,angle),c=Math.cos(angle),s=Math.sin(angle);
   const level=j=>from+(to-from)*(j+1)/count;
   const len=run*count;
   for(let j=0;j<count;j++){
    const H=level(j),v=-(j+.5)*run;
    f.box(0,H/2-.022,v,width,H+.044,run-.004,shade(0xb6b6ac),'civicGrime');
    f.box(0,H-.035,v+run*.49,width+.008,.071,.047,shade(0xa6a692),'aggregate');
   }
   for(const d of [-1,1]){
    const u=d*(width*.5-.062),slope=Math.atan2(to-from,len);
    f.box(u,(from+to)/2+.044,-len*.5,.185,.165,Math.hypot(len,to-from),0xaba58e,'civicMasonry',0,slope);
    for(const v of [0,.5,1]){
     const H=from+(to-from)*v;
     f.rod(u,H+.033,-len*v,u,H+.965,-len*v,.031,rust,'rust');
    }
    for(const h of [.46,.96])f.rod(u,from+h,0,u,to+h,-len,h===.46?.017:.033,green,'metal');
    f.block(u,-len*.5,.121,len);
   }
   stairs.push((a,b)=>{
    const u=(a-x)*c-(b-z)*s,v=-(a-x)*s-(b-z)*c;
    if(v<0||v>=len||Math.abs(u)>width*.5)return 0;
    return level(Math.floor(v/run));
   });
  }
  stair(-19.58,0,-PI/2,5.86,7,.39,.055,F);
  stair(-14.39,-17.94,PI,4.92,4,.63,.054,.571);
  stair(-14.39,-15.42,PI,4.92,1,2.47,.571,.571);
  stair(-14.39,-12.95,PI,4.92,4,.63,.571,F);
  stair(11.93,.185,PI/2,5.93,7,.4,.055,F);
  // From the river straight up to the landing, then around the west face.
  const prior=w.field.stepAt;
  w.field.stepAt=function(x,z){
   const [u,v]=local(x,z);
   if(u>-21&&u<15&&v>-21&&v<4){
    if(Zone.pointIn(u,v,terrace))return F;
    for(const getY of stairs){const y=getY(u,v);if(y)return y}
   }
   return prior?.call(this,x,z)||0;
  };
  // Individual irregular stones, bevelled away from mortar. Positions and
  // UVs use the local wall frame; no baked image of the river frontage.
  function rubble(f,x,z,ang,len){
   const [ox,oz]=xz(x,z),cos=Math.cos(A+ang),sin=Math.sin(A+ang);
   const p=(u,y,v)=>[ox+cos*u+sin*v,y,oz-sin*u+cos*v];
   const tx=(a,b,c,color)=>w.triangle('cafeStone',p(...a),p(...b),p(...c),a.slice(0,2),b.slice(0,2),c.slice(0,2),color);
   f.box(0,.393,-.174,len+.095,.929,.29,0x9a9585,'civicGrime');
   const n=Math.max(2,Math.round(len/.35));
   let low=null;
   for(let i=0;i<4;i++){
    const row=Array.from({length:n+1},(_,j)=>[len*(j/n-.5)+(j>0&&j<n?(r()-.5)*.177:0),
     i*.265+.006+(i===0||i===3?0:(r()-.5)*.126)]);
    if(low)for(let k=0;k<n;k++){
     const pts=[low[k],low[k+1],row[k+1],row[k]];
     const u=(pts[0][0]+pts[2][0])*.5,y=(pts[0][1]+pts[2][1])*.5;
     const center=[u,y,.048+r()*.029],color=shade([0xb0a695,0xbaa28b,0x998576,0x88877a,0xb7af98][int(5)]);
     const sides=[];
     for(let q=0;q<4;q++){
      const a=pts[q],b=pts[(q+1)%4];
      for(const pct of [.12,.88]){
       const x=a[0]+(b[0]-a[0])*pct,Y=a[1]+(b[1]-a[1])*pct;
       sides.push([x*.936+u*.064,Y*.925+y*.075,.013+r()*.025]);
      }
     }
     for(let j=0;j<sides.length;j++){
      const a=sides[j],b=sides[(j+1)%sides.length],a0=[a[0],a[1],-.043],b0=[b[0],b[1],-.043];
      tx(center,a,b,color);tx(a0,b0,a,color);tx(b0,b,a,color);
     }
    }
    low=row;
   }
   f.box(0,.94,-.101,len+.071,.288,.529,shade(0xc8bc9e),'civicMasonry');
   f.box(0,1.025,.147,len+.031,.098,.064,shade(0xa5947b),'civicGrime');
  }
  // The town-side foundation is faced with irregular masonry as well.
  rubble(anchor(0,13.269),0,13.269,0,15.03);
  // Distinctive nested, rounded metal loops with fine uprights and a few
  // residual screen wires; individual posts follow the OSM terrace curve.
  function guard(f,len){
   const n=Math.max(1,Math.round(len/1.53)),period=len/n;
   for(let k=0;k<=n;k++){
    const u=period*k-len*.5;
    f.rod(u,F-.12,0,u,F+1.049,.002,.033,shade(rust),'rust',8);
    f.box(u,F+.037,0,.154,.059,.148,0x704e3b,'rust');
    if(k===n||period<.57)continue;
    const cx=u+period*.5,cy=F+.537,paint=r()<.2?0x877860:green;
    for(const d of [0,1]){
     const width=period*.5-.056-.172*d,height=.486-.14*d,rad=d?.069:.113;
     const pts=[];
     for(let j=0;j<4;j++)for(let q=0;q<=3;q++){
      const t=PI*.5*(j+q/3);
      pts.push([cx+(j===0||j===3?1:-1)*(width-rad)+Math.cos(t)*rad,
       cy+(j<2?1:-1)*(height-rad)+Math.sin(t)*rad,0]);
     }
     for(let i=0;i<pts.length;i++)f.rod(...pts[i],...pts[(i+1)%pts.length],d?.012:.023,shade(paint),d?'rust':'metal',6);
    }
    for(const u of [-.22,.22])for(const d of [-1,1])f.rod(cx+u,cy+.49*d,0,cx+u,cy+.346*d,0,.009,iron,'rust');
    for(const d of [-1,1])f.rod(cx+d*period*.5,cy,0,cx+d*(period*.5-.225),cy,0,.011,iron,'rust');
   }
  }
  // For a clockwise polygon, +v is the outside. Leave the two stairs and
  // the surfaces abutting the building unblocked.
  for(const i of [0,1,2,3,4,5,6,7,8,9,11,12,16,17,18]){
   let [ax,az]=terrace[i],[bx,bz]=terrace[(i+1)%terrace.length];
   if(i===11)bz=-2.93;
   if(i===16)ax=7.49;
   const len=Math.hypot(bx-ax,bz-az),ang=Math.atan2(az-bz,bx-ax),x=(ax+bx)/2,z=(az+bz)/2;
   const f=anchor(x,z,ang);
   rubble(f,x,z,ang,len);guard(f,len);f.block(0,0,len+.032,.123);
  }
  for(const i of [2,6,12]){
   const [x,z]=terrace[i];
   b.rod(x,F,z,x,4.4,z,.062,zinc,'metal',9);
   b.rod(x,4.35,z,x,4.524,z,.164,iron,'rust',10);
   b.rod(x,4.521,z,x,4.87,z,.153,0xdbd6b7,'plain',10);
   b.rod(x,4.851,z,x,4.933,z,.186,zinc,'metal',10);
  }
  // Covered connector to the neighbouring mapped building. Two rows of
  // posts leave the view down the central walk unobstructed. Beams and
  // the V-shaped trestles are separate objects, not a pasted panorama.
  const link=Zone.rect(...xz(-26.52,0),32.18,5.91,A);
  w.field.register(link,'paving');w.parcel(link,.067,'paving',0xb7b6ac,3.8);
  for(let i=0;i<8;i++){
   const x=-42.56+4.01*(i+.5);
   b.box(x,4.369,0,4,.187,6.11,shade(0xbab8a2),'shopSoffit');
   b.box(x,4.48,0,4.002,.067,6.16,shade(0x736e5e),'stone');
   for(const d of [-1,1]){
    b.box(x,4.315,d*3.012,4.01,.384,.192,shade(0xc5c5b8),'civicGrime');
    b.box(x,4.512,d*3.081,4.01,.042,.101,shade(0x746753),'rust');
   }
  }
  for(let i=0;i<7;i++){
   const x=-40.54+4.068*i,base=x<-19.58?.067:F;
   b.box(x,4.15,0,.341,.254,5.88,0xbbbaa8,'aggregate');
   for(const d of [-1,1]){
    const z=2.589*d,H=4.052-base;
    b.box(x,base+.14,z,.61,.299,.496,0xab9e82,'civicMasonry');
    b.block(x,z,.598,.529);
    b.box(x,base+H*.5,z,.28,H,.287,shade(0xc5c4ad),'aggregate');
    for(const dir of [-1,1]){
     const dy=1.27,dx=.843;
     b.box(x+dir*dx*.5,4.125-dy*.5,z,.201,Math.hypot(dy,dx),.245,shade(0xbdb6a4),'aggregate',0,0,-dir*Math.atan2(dx,dy));
    }
   }
  }

  // Three weathered soda-water cabinets: open frames, inclined faceplate
  // with a real recess, button bank, coin acceptor, return slot, and cables.
  function soda(x,z,rot,variant){
   const f=anchor(x,z,rot),caseColor=variant===1?0x99715b:0x9c6a45;
   const H=1.96,q=variant===2?.18:.047;
   f.block(0,.039,.885,.814);
   f.box(0,.119,0,.877,.183,.748,0x684933,'rust');
   f.box(0,1.055,-.344,.861,1.838,.059,0x64493b,'rust');
   f.box(0,H,0,.924,.074,.831,0x81573d,'rust');
   for(const d of [-1,1]){
    f.box(.422*d,1.041,0,.055,1.804,.75,shade(caseColor),'rust');
    f.box(.415*d,1.061,.355,.069,1.788,.061,shade(rust),'rust');
    f.box(.404*d,1.043,.394,.021,1.78,.023,0xb2a58e,'metal');
    for(const y of [.22,.71,1.48,1.86])f.rod(.416*d,y,.417,.416*d,y,.429,.016,0x583f30,'rust',8);
   }
   for(const y of [.336,.824,1.464])f.box(0,y,-.021,.76,.045,.617,0x76513b,'rust');
   if(variant===1){
    for(let i=0;i<6;i++)f.rod(-.28+i*.1,.269,-.176,-.28+i*.1,.758,-.176,.021,0x795b43,'rust');
    for(let i=0;i<4;i++){
     let x=.233-i*.116,y=1.82,z=.021;
     for(let j=0;j<7;j++){
      const tx=x+(r()-.53)*.134,ty=y-.087,tz=z+(r()-.48)*.135;
      f.rod(x,y,z,tx,ty,tz,.009,i%2?0x3f3b2e:0x8c5843,'metal');
      x=tx;y=ty;z=tz;
     }
    }
    return;
   }
   const Y=y=>1.009+(y-1.009)*Math.cos(q),D=y=>.369-(y-1.009)*Math.sin(q);
   const steel=variant===2?0xacb9bc:0xb6b8ad;
   const panel=(x,y,w,h,d,offset=0,col=steel,mat='cafeEnamel')=>f.box(x,Y(y),D(y)+offset,w,h,d,col,mat,0,-q);
   panel(0,.419,.724,.511,.055);
   panel(0,1.417,.724,.889,.055);
   panel(-.291,.825,.142,.318,.053);panel(.273,.825,.178,.318,.055);
   panel(-.019,.826,.41,.315,.026,-.148,0x423e32,'rust');
   for(const d of [-1,1]){
    panel(-.019+d*.205,.822,.025,.303,.174,-.049,0xb6b09b);
    panel(-.019,.825+d*.152,.433,.026,.172,-.049,0xb3b4a3);
    panel(-.019+d*.207,.821,.016,.312,.023,.049,0x64503d,'rust');
   }
   panel(-.063,.947,.044,.058,.044,-.066,0x4e5143);
   panel(.282,.818,.115,.066,.029,.045,0x4c4940);
   panel(.282,.894,.071,.056,.028,.045,0x928670);
   panel(.282,.891,.037,.026,.023,.065,0x352e26);
   panel(0,1.766,.7,.143,.02,.031,0x537fa0);
   if(variant===0)f.label('ВОДА',-.167,Y(1.769),D(1.769)+.054,.318,.104,0xd7cc8e);
   panel(-.058,1.522,.32,.222,.021,.036,0x939d98);
   for(let j=0;j<3;j++){
    panel(-.157+j*.101,1.557,.083,.073,.018,.052,0x2a3432);
    panel(-.157+j*.101,1.45,.053,.041,.046,.069,0x514b3d);
   }
   panel(.223,1.521,.167,.206,.038,.045,0x767d76);
   for(const y of [1.476,1.551]){
    panel(.224,y,.129,.054,.03,.067,0xa9aea3);
    panel(.209,y,.062,.015,.013,.087,0x3b3427);
   }
   for(const u of [-.322,.322])for(const v of [.221,.65,1.372,1.84]){
    f.rod(u,Y(v),D(v)+.035,u,Y(v),D(v)+.046,.009,0x513627,'rust',8);
   }
   for(let j=0;j<14;j++)panel(-.28+j*.043,.271,.016,.089,.009,.032,0x664638,'rust');
  }
  soda(-17.54,4.114,-.17,0);soda(-16.563,4.04,-.033,1);soda(-15.582,4.175,.121,2);

  // The mapped landing installs only after finding its real water-edge seam.
  if(window.buildRiverPier?.(host)){
   for(let j=0;j<36;j++)r(); // Preserve the original local planting sequence.
  }else{
   // A low landing continuing the mapped shoreline steps. Approximate
   // extents; no modern pier or ship is asserted by this reconstruction.
   const quay=[[-19.29,-27.65],[13.17,-27.84],[13.13,-23.28],[-11.91,-23.23],
     [-11.91,-17.94],[-16.85,-17.94],[-16.85,-23.24],[-19.29,-23.25]].map(p=>xz(...p));
   w.field.register(quay,'paving');w.parcel(quay,.082,'paving',0xa9a89a,3.8);
   for(let i=0;i<18;i++){
    const x=-18.43+1.805*i,z=-27.52-i*.011;
    b.box(x,.042,z,1.791,.19,.308,shade(0x989585),'civicMasonry',0,0,(r()-.5)*.021);
    if(i%4===0){
     b.box(x,.15,z+.14,.334,.119,.342,0x735640,'rust');
     b.rod(x,.179,z+.14,x,.456,z+.14,.111,0x74503a,'rust',12);
     b.rod(x-.192,.45,z+.14,x+.192,.45,z+.14,.068,0x714833,'rust',10);
    }
   }
  }
  // Young birch, willow-like volunteer growth and shrubs visible on the
  // photographic approaches. Positions are illustrative; no city-wide RNG.
  for(const [u,v,h] of [[-8.92,12.41,6.6],[-8.37,12.88,2.2],[-9.01,12.14,2.3],
    [-6.91,14.01,2.48],[-4.67,13.79,1.87],[-3.8,13.81,1.24],[2.43,13.68,1.43],
    [4.15,13.99,2.71],[5.16,14.36,2.92],[6.79,14.01,3.86],[8.65,14.11,8.5],
    [8.44,10.34,2.53],[10.27,8.07,6.31],[9.15,8.51,2.02],[11.03,9.33,2.38],
    [15.76,14.87,14.7],[15.65,11.38,7.8],[16.18,13.51,9.18],[18.91,13.73,6.5],
    [19.25,8.72,12.99],[20.71,9.26,9.54],[17.71,6.91,8.51],[20.39,6.38,13.48],
    [-11.96,9.78,1.83],[-12.78,10.02,6.1],[-13.73,11.1,4.59],[-15.98,9.97,2.32],
    [-17.81,10.03,4.65],[-21.45,12.77,11.78],[-23.69,10.12,8.89],
    [-7.85,-19.49,1.51],[-10.74,-17.6,1.93],[1.87,-21.07,1.82],[2.42,-20.71,1.43],
    [7.28,-17.19,2.16],[7.78,-17.91,3.47],[12.52,-16.11,3.52],[14.79,-13.21,6.73]]){
    const [x,z]=xz(u,v);
    if(w.field.ground(x,z)!=='soil'||!w.field.free(x,z,.44))continue;
    host.trees.push({x,z,h,type:h<4?1:h>8?2:0,yaw:r()*PI*2,shade:.65+r()*.29,variant:int(3)});
    if(h>4)b.block(u,v,.17,.17);
  }
  w.flush();
  host.nodes.push(...w.nodes);host.labels.push(...w.labels);
 };
})();
