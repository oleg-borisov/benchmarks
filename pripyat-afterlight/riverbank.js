'use strict';
// Visual-only riparian layer near the city pier. Clipped wetland and heath:
// © OpenStreetMap contributors, ODbL 1.0; provenance in tools/RIVERBANK.md.
(()=>{
 const T=THREE,{pointIn,clamp}=Zone,{sin,cos,hypot}=Math;
 const wetWest=[[513.04,-585.31],[494.44,-581.19],[482.61,-540.93],[432.09,-542.04],[425.77,-430.89],[440.17,-440.28],[443.6,-456.53],[443.17,-476.63],[450.89,-489.46],[464.18,-476.2],[478.34,-505.7],[484.76,-512.55],[495.06,-514.26],[507.49,-513.4],[511.78,-518.54],[509.2,-531.79],[510.49,-543.34],[514.78,-551.04],[527.06,-553.38]];
 const wetEast=[[532.36,-530.51],[538.79,-522.38],[546.94,-525.81],[561.95,-519.39],[567.52,-508.27],[580.38,-500.57],[588.1,-488.18],[597.53,-480.48],[613.83,-477.49],[626.26,-464.66],[637.41,-455.68],[636.12,-431.73],[633.55,-410.78],[637.41,-395.82],[653.27,-365.45],[670.43,-345.78],[678.57,-329.95],[677.71,-318.41],[687.15,-315.84],[703.44,-312.85],[713.73,-303.87],[735.6,-292.75],[759.18,-298.31],[790.05,-304.3],[808.49,-308.58],[829.93,-312.85],[847.94,-306.01],[859.52,-294.9],[861.66,-290.19],[872.81,-293.6],[881.38,-295.74],[906.68,-298.31],[915.25,-309.86],[931.98,-314.13],[974.0,-309.86],[1028.03,-327.39],[1050.0,-325.9],[1050.0,-341.1],[899.61,-330.2],[888.49,-302.07],[855.75,-303.87],[848.07,-327.8],[724.11,-332.3],[686.61,-337.85],[664.23,-354.47],[663.27,-386.56],[667.75,-500.17],[621.54,-504.42],[615.58,-533.14],[567.58,-537.02],[553.8,-539.15],[531.1,-544.19]];
 const heath=[[702.7,-636.99],[680.37,-616.65],[653.73,-608.56],[636.85,-609.29],[546.17,-615.46],[538.62,-552.84],[547.08,-543.61],[580.48,-544.01],[610.78,-537.61],[662.54,-540.6],[669.47,-534.46],[663.54,-393.95],[692.43,-370.49],[813.75,-349.64],[936.92,-352.63],[1050.0,-361.49],[1050.0,-643.0],[706.59,-643.0]];
 const wet=(x,z)=>pointIn(x,z,wetEast)||pointIn(x,z,wetWest);
 // Deterministic models, not camera-aligned tree sprites. Branch tips use
 // individual shoots from the same leaf atlas as the street trees.
 function prototype(kind,r){
  const pos=[],rgb=[],uv=[],ix=[];
  const vert=(x,y,z,m,u=-1,v=0)=>{
   const i=pos.length/3;pos.push(x,y,z);uv.push(u,v);rgb.push(m,m,m);return i;
  };
  if(kind==='reed'){
   for(let j=0;j<19;j++){
    const a=2.4*j,b=a+r()*3,h=.54+.62*r(),l=.51*Math.sqrt(r());
    const x=cos(a)*l,z=sin(a)*l,dx=.051*cos(b),dz=.051*sin(b);
    const i=vert(x-dx,-.26,z-dz,.19);
    vert(x+dx,-.26,z+dz,.26);vert(x+.11+cos(a)*.09,h,z+.09*sin(a),.84+.86*r());
    ix.push(i,i+1,i+2);
   }
  }else{
   const low=kind==='scrub',thin=kind==='spire',n=low?18:42;
   const shift=r()*.18-.09,h0=low?.024:thin?.10:.17;
   function branch(x,y,z,X,Y,Z,a,w){
    const u=w*cos(a),v=w*sin(a),i=vert(x-u,y,z-v,.18);
    vert(x+u,y,z+v,.17);vert(X,Y,Z,.36);ix.push(i,i+1,i+2);
   }
   for(const a of [0,1.57])branch(0,-.078,0,shift,.87,0,a,low?.029:.014);
   for(let j=0;j<n;j++){
    const t=j/n,a=2.4*j+r()*.9,b=a+1.12+r()*1.04;
    const spread=(thin?.154:low?.43:.315)*(.64+.36*sin(t*3.4))*(.49+.51*r())*(1-t*t*.61);
    const y=h0+(.83-h0)*t,x=shift*y+cos(a)*spread,z=sin(a)*spread;
    if(j%3===0)branch(shift*(y-h0),y-h0,0,x,y,z,b,.009);
    const width=(thin?.19:low?.55:.335)*(.75+.56*r())*(1-.37*t*t),h=.16+.18*r();
    const tile=8+(r()*4|0),u=(tile%4+.018)*.25,v=.254;
    const dx=width*cos(b)/2,dz=width*sin(b)/2;
    const m=(.46+.76*t)*(.69+.62*r()),slant=(low?.26:.15)*r();
    const X=x+cos(a)*slant,Z=z+sin(a)*slant;
    const i=vert(x-dx,y-.068,z-dz,m*.52,u,v);
    vert(x+dx,y-.068,z+dz,m*.54,u+.241,v);
    vert(X+dx,y+h,Z+dz,m*1.41,u+.241,v+.241);
    vert(X-dx,y+h,Z-dz,m*1.5,u,v+.241);
    ix.push(i,i+1,i+2,i,i+2,i+3);
   }
  }
  const geo=new T.BufferGeometry();
  for(const [k,v,n] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])
   geo.setAttribute(k,new T.Float32BufferAttribute(v,n));
  geo.setIndex(ix);geo.computeVertexNormals();return geo;
 }
 // Only this added stand has a longer visibility range over open water. The
 // dry city fog, sky, lights, water material and every other mesh stay as-is.
 function material(map,fade){
  const m=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,fog:false});
  m.onBeforeCompile=s=>{
   s.uniforms.bankFade=fade;
   s.vertexShader='varying float bankRange;\n'+s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    bankRange=length(mvPosition.xyz);`);
   s.fragmentShader='varying float bankRange;uniform float bankFade;\n'+
    s.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',`
     #include <color_fragment>
     if(bankFade<.999 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>bankFade)discard;
     if(vMapUv.x>0.){
       vec4 leaf=texture2D(map,vMapUv);
       if(leaf.a<.18)discard;
       diffuseColor.rgb*=.69+.66*leaf.r;
     }
     float haze=1.-exp(-.0000046*bankRange*bankRange);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.353,.425,.503),haze);`);
  };
  m.customProgramCacheKey=()=>'city-pier-riparian-v1';
  return m;
 }
 // Calculate the actual visible water height from its original triangulation.
 // A coarse DEM sample alone does not match the surface between its vertices.
 function hydrograph(field,p){
  const xy=p.map(([x,z])=>new T.Vector2(x,z));
  const tris=T.ShapeUtils.triangulateShape(xy,[]).map(ids=>ids.map(i=>new T.Vector3(...p[i],.036+field.groundY(...p[i]))));
  return (x,z)=>{
   for(const [a,b,c] of tris){
    const ax=a.x-c.x,az=a.y-c.y,bx=b.x-c.x,bz=b.y-c.y,d=ax*bz-az*bx;
    if(Math.abs(d)<1e-8)continue;
    const u=((x-c.x)*bz-(z-c.y)*bx)/d,v=((z-c.y)*ax-(x-c.x)*az)/d;
    if(u>=0&&v>=0&&u+v<=1)return u*a.z+v*b.z+(1-u-v)*c.z;
   }
   return -Infinity;
  };
 }
 function fill(group,w,map,water,wood,fade){
  let seed=783755688;
  const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const surface=hydrograph(w.field,water),mat=material(map,fade);
  const beds={reed:[],scrub:[],crown:[],spire:[]};
  const green=[0x747338,0x535932,0x676735,0x7d6b38,0x827735,0x584d2b,0x996c32];
  const straw=[0xb69b53,0x958345,0x806531,0x968248,0xc0a364];
  function plant(kind,x,y,z,h){
   const reed=kind==='reed',range=reed?straw:green;
   const color=new T.Color(range[r()*range.length|0]).multiplyScalar(.69+r()*.56);
   const m=new T.Matrix4().makeRotationY(r()*6.283),width=h*(reed?.98:1)*(.78+.46*r());
   m.scale(new T.Vector3(width,h,width*(.77+.45*r())));m.setPosition(x,y,z);
   beds[kind].push({m,color});
  }
  // Patchy straw bands. Only the mapped overlap between wetland and water;
  // never turn them into a new bank, path, shadow-caster or collision body.
  for(const area of [wetWest,wetEast]){
   const {x1,x2,z1,z2}=Zone.bounds(area);
   for(let i=x1;i<=x2;i+=1.89)for(let j=z1;j<=z2;j+=1.89){
    const x=i+1.8*r(),z=j+1.8*r();
    if(!pointIn(x,z,area)||!pointIn(x,z,water))continue;
    const v=.51+.23*sin(x*.195+z*.073)+.14*cos(z*.31-x*.04)+.19*sin(z*.078+x*.09);
    if(v<.13+.44*r())continue;
    const level=surface(x,z);
    if(Number.isFinite(level))plant('reed',x,level,z,.85+v*.9+r()*.48);
   }
  }
  // Intermittent high crowns, lower thickets and breaks follow the actual
  // shore segments. Do not copy the denser southern wood onto the heath.
  for(let i=0;i<water.length;i++){
   const [x0,z0]=water[i],[x1,z1]=water[(i+1)%water.length];
   const dx=x1-x0,dz=z1-z0,L=hypot(dx,dz),nx=-dz/L,nz=dx/L;
   for(let s=r()*1.6;s<L;s+=1.38+r()*1.47){
    const a=x0+dx*s/L,b=z0+dz*s/L;
    if(a>1020||(a<612&&b>-310))continue;
    const vig=.48+.21*sin(a*.081+b*.17)+.18*cos(a*.183-b*.073)+.12*sin(b*.26);
    for(const offset of [1.4+r()*4,7+r()*8,16+r()*13,30+r()*14]){
     const x=a+nx*offset,z=b+nz*offset;
     if(hypot(x-524,z+251)<91||pointIn(x,z,water)||wet(x,z)||w.field.ground(x,z)!=='soil')continue;
     const dense=pointIn(x,z,wood),open=pointIn(x,z,heath);
     if(a>608&&b>-282&&!dense)continue;
     if(r()>(dense?.93:open?.19:.37)+vig*.54)continue;
     const low=offset<6||r()<(dense?.23:open?.69:.47);
     const type=low?'scrub':r()<(dense?.12:.29)?'spire':'crown';
     const h=low?(1.8+3.4*r()):(dense?11:open?6:8)+r()*8+(type==='spire'?4:0);
     plant(type,x,w.field.groundY(x,z)-.08,z,h*(.78+vig*.46));
    }
   }
  }
  for(const [kind,instances] of Object.entries(beds)){
   const mesh=new T.InstancedMesh(prototype(kind,r),mat,instances.length);
   instances.forEach(({m,color},j)=>{mesh.setMatrixAt(j,m);mesh.setColorAt(j,color)});
   mesh.name='riverbank:'+kind;
   mesh.computeBoundingSphere();group.add(mesh);
  }
 }
 window.makeRiverbank=(w,map)=>{
  const area=id=>PRIPYAT_MAP.areas.find(a=>a.id===id)?.points;
  const water=area('r3490431'),wood=area('w846996315');
  if(!w.riverPier||!water||!wood||!map)return;
  const group=new T.Group(),fade={value:0};
  group.name='riverbank';group.visible=false;w.root.add(group);
  return (x,z)=>{
   const d=hypot(x-524,z+251);
   group.visible=d<50;
   if(!group.visible)return;
   if(!group.children.length)fill(group,w,map,water,wood,fade);
   const k=clamp((50-d)/15,0,1);fade.value=k*k*(3-2*k);
  };
 };
})();
