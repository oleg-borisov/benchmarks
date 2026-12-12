/* The landward approach to Prypiat river port. Projection, coverage and
 * the deliberate opening at the steps: tools/SHORE-WALK.md.
 * w531017912 and w279475358 © OpenStreetMap contributors, ODbL 1.0.
 */
(()=>{
 'use strict';
 const {abs,cos,sin,hypot,PI,min,max,round}=Math;
 const A=-.3175311701536387,C=cos(A),S=sin(A);
 const at=(u,v)=>[532.585+C*u+S*v,-214.555-S*u+C*v];
 const raw=[[521.64,-229.14],[495.15,-237.84],[491.30,-244.66],[470.17,-251.33],[468.20,-245.32]];
 // The coarse terrain under the path used to cover its middle by 17 cm
 // in survey mode. Sample only the existing DEM, with shorter edges at
 // this particular seam. Do not lower the grid or raise the walking floor.
 const prior=window.cityGradeDetail;
 window.cityGradeDetail=function(points,type,y){
  if((type==='earth'&&y<0)||type==='trail'){
   const {x1,z1,x2,z2}=Zone.bounds(points);
   if(x1<536&&z1< -161&&x2>510&&z2> -208)
    return {span:type==='trail'?1.55:2.95,refine:([x,,z],[u,,v])=>
     min(x,u)<536&&max(x,u)>510&&min(z,v)<-161&&max(z,v)>-208};
  }
  return prior?.(points,type,y);
 };
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const norm=([x,z],[a,b])=>{const d=hypot(a-x,b-z);return [(z-b)/d,(a-x)/d]};
 function offset(p,i){
  const n=norm(p[max(i-1,0)],p[max(i,1)]),k=norm(p[min(i,p.length-2)],p[min(i+1,p.length-1)]);
  const d=1+n[0]*k[0]+n[1]*k[1];
  return [(n[0]+k[0])/d,(n[1]+k[1])/d];
 }
 const side=([x,z],[nx,nz],s)=>[x+nx*s,z+nz*s];
 const xyz=([x,z],h)=>[x,h,z];
 const flat=([x,y,z])=>[x*.44,z*.44];
 const strength=(rgb,n)=>new THREE.Color(rgb).multiplyScalar(n);
 function materials(m){
  if(m.shoreFace)return;
  // This uses the existing local CC0 maps only. UVs are attached to the
  // separate stone surfaces, rather than projected through the whole wall.
  const rock=m.shoreFace=new THREE.MeshStandardMaterial({map:m.concrete.map,
   normalMap:m.concrete.normalMap,normalScale:new THREE.Vector2(.71,.65),
   side:THREE.DoubleSide,roughness:.985,vertexColors:true});
  rock.onBeforeCompile=g=>{
   g.uniforms.shoreLime={value:m.trail.map};
   g.fragmentShader='uniform sampler2D shoreLime;\n'+g.fragmentShader.replace('#include <map_fragment>',`
    vec2 k=vMapUv;
    vec3 grain=texture2D(map,k*1.72).rgb;
    float pit=texture2D(map,k*5.4).g;
    float dirt=texture2D(shoreLime,k*.485).g;
    float clump=texture2D(shoreLime,k*1.83).g;
    float moss=smoothstep(.22,.37,dirt+.52*clump+pit*.27);
    diffuseColor.rgb*=clamp(.24+1.91*grain+pit*.96+.43*clump,.31,1.53);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.124,.055)*(.33+2.7*clump),moss*.71);`);
  };
  m.shoreGrass=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true});
 }
 // Intersect a convex stone cell with the bisector of two seed points.
 function trim(poly,a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1],t=(dx*(a[0]+b[0])+dy*(a[1]+b[1]))*.5;
  const sd=p=>p[0]*dx+p[1]*dy-t;
  const out=[];
  let p=poly[poly.length-1],s=sd(p);
  for(const q of poly){
   const f=sd(q);
   if((s>0)!==(f>0))out.push(mix(p,q,s/(s-f)));
   if(f<=0)out.push(q);
   p=q;s=f;
  }
  return out;
 }
 window.buildShoreWalk=function(host,map){
  const path=map.roads.find(r=>r.id==='w279475358'),square=map.areas.find(r=>r.id==='w531017917');
  if(!path||path.points.length!==4||!square||!host.riverPier||host.shoreWalk)return;
  const w=new Zone.World(host.root,host.materials,host.field);
  w.root.name='shore-walk';w.cell=1e5;w.layer='detail';
  materials(w.materials);
  let seed=531017912;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(r()*a.length)];
  const wall=raw.map(p=>p.slice());
  // The mapped centreline of the stairway is not its edge. Stop at the
  // existing outer stringer, not in the middle of the playable treads.
  wall[0]=at(-16.85,-10.44);
  const stats=host.shoreWalk={raw,wall,approach:path.points,stones:0,slabs:0,clumps:0,chain:0};
  const tri=(mat,a,b,c,color,uv=flat)=>w.triangle(mat,a,b,c,uv(a),uv(b),uv(c),color);
  const quad=(m,a,b,c,d,k)=>{tri(m,a,b,c,k);tri(m,a,c,d,k)};
  // Fine physical blades, staggered at the seams. Narrow plants do not
  // introduce invisible collisions or change the city's tree sequence.
  function tuft([x,z],h,size){
   stats.clumps++;
   const base=pick([0x74713c,0x645931,0x84763d,0x757844,0x877044]);
   const lean=(r()-.53)*size;
   for(let j=0;j<7;j++){
    const a=2*PI*r(),dx=cos(a),dz=sin(a),ring=.036*r(),b=.004+.008*r();
    const X=x+ring*dx,Z=z+ring*dz,H=size*(.35+.66*r()),l=(.13+.73*r())*H;
    const foot=[X+dz*b,h,Z-dx*b],other=[X-dz*b,h,Z+dx*b];
    const m=[X+.25*l*dx+lean*.33,h+.58*H,Z+.26*l*dz];
    const tip=[X+l*dx+lean,h+H,Z+l*dz];
    const edge=[m[0]-b*dz,m[1],m[2]+b*dx];
    const tint=strength(base,.65+r()*.63);
    tri('shoreGrass',foot,other,m,strength(tint,.54));
    tri('shoreGrass',other,edge,m,strength(tint,.88));
    tri('shoreGrass',m,edge,tip,tint);
   }
  }
  // Light, dry litter. The central crease folds individual blades and
  // leaflets out of plane, including edge-on views at pedestrian height.
  function leaf([x,z],h){
   const a=2*PI*r(),s=sin(a),c=cos(a),q=.03+.06*r();
   const pt=(u,v,k)=>[x+q*(c*u-s*v),h+q*k,z+q*(c*v+s*u)];
   const root=pt(-.63,0,.065),tip=pt(.89,.014,.1+.14*r()),mid=pt(0,0,.01);
   const tint=pick([0x765034,0x67452e,0x857149,0x69543e,0x826036,0x58432f]);
   for(const d of [-1,1]){
    const p=pt(-.19,d*(.24+.19*r()),.06+.19*r()),v=pt(.39,d*.32,r()*.29);
    tri('shoreGrass',p,mid,root,tint);tri('shoreGrass',p,v,mid,strength(tint,.77+.28*r()));
    tri('shoreGrass',tip,mid,v,tint);
   }
  }
  // The top and both faces of the wall are visible from public ground.
  // A stone spans the section. The two bevels are independently fractured;
  // the darker core is inset to leave real recesses, including at the bends.
  for(let i=1;i<wall.length;i++){
   const a=wall[i-1],b=wall[i],na=offset(wall,i-1),nb=offset(wall,i);
   const length=hypot(a[0]-b[0],a[1]-b[1]);
   stats.chain+=length;
   const point=(u,d)=>mix(side(a,na,d),side(b,nb,d),u/length);
   const outline=d=>[point(0,-d),point(length,-d),point(length,d),point(0,d)];
   w.field.register(outline(.208),'wall');
   const core=outline(.157);
   for(let t=0;t<4;t++){
    const p=core[t],q=core[(t+1)%4];
    quad('shoreFace',xyz(p,-.04),xyz(q,-.04),xyz(q,.788),xyz(p,.788),0x554d40);
   }
   w.parcel(core,.788,'shoreFace',0x635a4d,1.33);
   const seeds=[];
   for(let row=0;row<3;row++){
    const n=round(length/(.31+.092*r()));
    for(let j=0;j<n;j++)seeds.push([(j+.18+.64*r())*length/n,.008+(.19+.62*r()+row)*.274]);
   }
   for(const seed of seeds){
    const [u,h]=seed;
    let face=[[0,-.055],[length,-.055],[length,.837],[0,.837]];
    for(const k of seeds)if(k!==seed&&abs(k[0]-u)<1.17)face=trim(face,seed,k);
    const color=strength(pick([0xa98c7e,0xbdaca1,0xa49a84,0x998e7c,0x836b67,0x9d8b7b,0x958074]),.72+.38*r());
    const front=[],rear=[];
    const p=(a,d)=>xyz(point(a[0],d),a[1]);
    const depth=.189+.028*r();
    for(const q of face){
     const n=mix(q,seed,.024+.038*r());
     front.push(p(n,depth-.015));rear.push(p(n,.016-depth));
    }
    const N=face.length;
    for(let j=0;j<N;j++){
     const k=(j+1)%N,open=face[j][1]>.83&&face[k][1]>.83;
     quad('shoreFace',front[j],rear[j],rear[k],front[k],strength(color,open?.95:.53));
    }
    for(const d of [-1,1]){
     const rim=d>0?front:rear,cap=face.map(q=>p(mix(q,seed,.112+.108*r()),d*(depth+.019*r())));
     const t=p(seed,d*(depth+.023*r())),ox=r(),oy=r();
     const uv=([x,y,z])=>[(x*.885+z*.43)*.74+ox,y*.87+oy];
     for(let j=0;j<N;j++){
      const k=(j+1)%N,bevel=strength(color,.49+.43*r());
      tri('shoreFace',rim[j],rim[k],cap[j],bevel,uv);
      tri('shoreFace',cap[j],rim[k],cap[k],bevel,uv);
      tri('shoreFace',cap[j],cap[k],t,strength(color,.93+.1*r()),uv);
     }
    }
    stats.stones++;
   }
   for(const d of [-1,1]){
    for(let u=.16;u<length-.13;u+=.12+.46*r()){
     const gap=.22+.19*r(),H=.11+.49*r()**2;
     tuft(point(u,gap*d),-.031,H+.094);
     if(r()<.65)leaf(point(u,(gap+.095)*d),.081);
     if(r()<.27)tuft(point(u+.035,(gap+.06)*d),-.032,H*.831);
    }
   }
  }
  // ± sides of the covered walk. Use the actual, non-rectangular mapped
  // forecourt as a boundary; keep the existing roof, trestles and stairs.
  function flags(x0,z0,x1,z1,nx,nz){
   const sx=(x1-x0)/nx,sz=(z1-z0)/nz;
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const u=x0+sx*(i+.5),v=z0+sz*(j+.5);
    if(!Zone.pointIn(...at(u,v),square.points))continue;
    const joint=.011+.012*r(),du=.5*sx-joint,dv=.5*sz-joint;
    const up=.069+.017*r(),ax=.019*(r()-.5),az=.014*(r()-.5);
    const k=strength(pick([0xcdc6bd,0xbfb8ab,0xc0bfb7,0xb5b0a7]),.946+.135*r());
    const p=(x,z,h)=>xyz(at(u+x,v+z),h);
    const rim=[],base=[],broken=r()<.128;
    for(const [x,z] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
     const nick=(broken&&r()<.56?.104:.026)*r()+.009;
     const q=[[x*du,z*(dv-nick)],[x*(du-nick*.84),z*dv]];
     if(x===z)q.reverse();
     for(const [a,b] of q){
      rim.push(p(a,b,up+ax*a+az*b));base.push(p(a,b,.021));
     }
    }
    const cut=broken&&r()<.49;
    for(let t=0;t<8;t++){
     const n=(t+1)%8;
     tri('paving',rim[t],rim[n],p(0,0,up),k);
     quad('paving',rim[t],base[t],base[n],rim[n],strength(k,.62));
    }
    stats.slabs++;
    if(cut){
     let prev;
     for(let s=0;s<=6;s++){
      const x=du*(s/3-1),z=dv*((s/6-.5)*.8+(r()-.5)*.2);
      const h=up+ax*x+az*z+.0015;
      const crack=[p(x,z,h),p(x,z+.008+r()*.015,h)];
      if(prev)quad('shoreGrass',...prev,crack[1],crack[0],0x4d483a);
      prev=crack;
     }
    }
    if(r()<.38)tuft(at(u+sx*.5,v+(r()-.5)*sz),.035,.051+r()**3*.36);
    if(r()<.43)leaf(at(u+(r()-.5)*du,v+(r()-.5)*dv),up+.004);
   }
  }
  flags(-42.55,2.964,-10.49,9.186,36,7);
  flags(-42.55,-10.203,-17.07,-2.974,28,8);
  // w279475358: the mapped trace has no surface or width tag. Retain the
  // trail underneath and taper a worn, leaf-strewn crown into the verge.
  // No invented stairs or rows of intact plaza slabs on this part.
  const pathPoints=path.points;
  let chain=0,prev;
  for(let i=1;i<pathPoints.length;i++){
   const p=pathPoints[i-1],q=pathPoints[i],L=Zone.dist(...p,...q),N=Math.ceil(L/.41);
   const a=offset(pathPoints,i-1),b=offset(pathPoints,i);
   for(let j=i===1?0:1;j<=N;j++){
    const t=j/N,d=chain+t*L;
    if(d>49.1)break; // fade to existing mapped sidewalk & roadway
    const base=mix(p,q,t),n=mix(a,b,t),l=min(1,.64+d/.81,(49.1-d)*.37);
    const edge=.813+.063*sin(d*.91),left=-edge-.081*r(),right=edge+.11*r();
    const center=.114*sin(d*1.1)+.09*r();
    const profile=[left-.176*r(),left,center-.42,center+.41,right,right+.24*r()];
    const height=[-.051,.041,.067,.064,.043,-.043];
    const line=profile.map((f,k)=>xyz(side(base,n,f*l),height[k]+(r()-.38)*.014));
    if(prev)for(let k=1;k<line.length;k++){
     const mat=k===3?'trail':'earth',tone=k===3?0xe1d7c5:0xb8a991;
     quad(mat,prev[k-1],line[k-1],line[k],prev[k],tone);
    }
    prev=line;
    if(d>1&&l>.93)for(const e of [-1,1]){
     const s=e>0?right:left;
     tuft(side(base,n,s+e*r()*.18),-.035,.154+r()**2*.38);
     if(r()<.84)tuft(side(base,n,s+e*r()*.21),-.03,.136+.275*r());
     for(let k=0;k<3;k++)leaf(side(base,n,(s-.25*e)*r()),.072);
    }
   }
   chain+=L;
  }
  w.flush();host.nodes.push(...w.nodes);
 };
})();
