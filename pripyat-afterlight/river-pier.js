'use strict';
// Passenger landing w531017926, rails w776529185 and w776529186,
// footway w531017923 and lower flight w531017924.
// © OpenStreetMap contributors (ODbL 1.0). See tools/RIVER-PIER.md.
(()=>{
 const T=THREE,P=Math.PI,X=532.585,Z=-214.555,A=-.3175311701536387,C=Math.cos(A),S=Math.sin(A);
 const at=(u,v)=>[X+C*u+S*v,Z-S*u+C*v];
 const inv=(x,z)=>[(x-X)*C-(z-Z)*S,(x-X)*S+(z-Z)*C];
 const L=-53.74,R=9.83,M=-19.42,B=-40.885,K=-35.145,D=-24.375;
 const edge=[[M,D],[M,K],[L,K],[L,B],[R,B],[R,D]];
 // Only subtract the deck from the collision perimeter. The immutable map,
 // rendered water polygons, elevation samples and Field.free are untouched.
 // The local shore is a single segment passing through both short edges.
 function clipBank(p){
  for(let i=0;i<p.length;i++){
   let [u,v]=inv(...p[i]),[a,b]=inv(...p[(i+1)%p.length]);
   if(Math.min(u,a)>=M||Math.max(u,a)<=R)continue;
   const meet=x=>v+(b-v)*(x-u)/(a-u);
   if(![M,R].every(x=>meet(x)>K&&meet(x)<D))continue;
   const cut=[[M,meet(M)],...edge.slice(1,-1),[R,meet(R)]];
   if(!cut.slice(1,-1).every(q=>Zone.pointIn(...at(...q),p)))continue;
   if(u>a)cut.reverse();
   return [...p.slice(0,i+1),...cut.map(q=>at(...q)),...p.slice(i+1)];
  }
 }
 // A seamless seeded patina for the tubes, sampled in arc-length UVs.
 // Rust and patches of pale celadon paint remain attached to the metal.
 function railFinish(m){
  const n=256,data=new Uint8Array(n*n*4);
  const smooth=t=>t*t*(3-2*t);
  function fb(x,y,k){
   const u=x*k,v=y*k,i=Math.floor(u),j=Math.floor(v),fx=smooth(u-i),fy=smooth(v-j);
   const v0=(i,j)=>{
    let a=Math.imul(i%k+11,747796405)^Math.imul(j%k+61,2891336453);
    a=Math.imul(a^(a>>>13),1597334677);
    return ((a^(a>>>16))>>>0)/4294967296;
   };
   return (1-fy)*((1-fx)*v0(i,j)+fx*v0(i+1,j))+fy*((1-fx)*v0(i,j+1)+fx*v0(i+1,j+1));
  }
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const x=i/n,y=j/n;
   const grain=fb(x,y,256),chip=.47*fb(x,y,8)+.24*fb(x,y,16)+.14*fb(x,y,32)+.09*fb(x,y,64)+.06*grain;
   const paint=chip>.532?[180,192,154]:chip>.515?[207,188,140]:chip>.471?[135,86,59]:[115,70,51];
   const gain=.52+.67*grain+.23*fb(x,y,128);
   for(let k=0;k<3;k++)data[4*(j*n+i)+k]=Math.min(255,Math.round(paint[k]*gain));
   data[4*(j*n+i)+3]=255;
  }
  const f=new T.DataTexture(data,n,n);
  f.colorSpace=T.SRGBColorSpace;f.wrapS=f.wrapT=T.RepeatWrapping;
  f.generateMipmaps=true;f.minFilter=T.LinearMipmapLinearFilter;f.magFilter=T.LinearFilter;
  f.anisotropy=4;f.needsUpdate=true;
  m.pierEnamel=new T.MeshStandardMaterial({map:f,roughness:.72,metalness:.18,
   normalMap:m.concrete.normalMap,normalScale:new T.Vector2(.29,.32),side:T.DoubleSide});
  m.pierWire=new T.MeshStandardMaterial({roughness:.84,metalness:.11,side:T.DoubleSide});
  m.pierAsphalt=new T.MeshStandardMaterial({map:m.civicGrime.map,
   roughness:.83,normalMap:m.concrete.normalMap,normalScale:new T.Vector2(.48,.46),
   side:T.DoubleSide,vertexColors:true});
  m.pierGrowth=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
 }
 // Swept round tubing. The mesh openings between the wires are real: the
 // far bank remains visible through the infill from either side.
 function frameGeometry(wire){
  const pos=[],uv=[],ix=[];
  const point=(x,y,z,u,v)=>{pos.push(x,y,z);uv.push(u,v);return pos.length/3-1};
  const quad=(a,b,c,d)=>ix.push(a,b,d,b,c,d);
  if(wire){
   function strip(x,y,z,w,h){
    const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5;
    quad(point(l,b,z,0,0),point(r,b,z,1,0),point(r,t,z,1,1),point(l,t,z,0,1));
   }
   for(let i=-22;i<=22;i++){
    const x=i*.0215,cut=Math.max(0,Math.abs(x)-.421);
    strip(x,0,-.0009,.00275,.626-cut*cut*17);
   }
   for(let i=-14;i<=14;i++){
    const y=i*.0215,cut=Math.max(0,Math.abs(y)-.249);
    strip(0,y,.0009,.972-cut*cut*14,.00274);
   }
  }else{
   const ring=(width,h,r,t,sides,phase)=>{
    const start=pos.length/3,loops=20;
    // 4 arc corners and four tangent straight segments; diagonals follow
    // the real tube, so a side view never collapses to a painted outline.
    let len=0,last;
    for(let i=0;i<=loops;i++){
     const j=i%loops,k=Math.floor(j/5),a=P*.5*(k+(j%5)/4);
     const c=Math.cos(a),s=Math.sin(a);
     const x=(width*.5-r)*(k===0||k===3?1:-1)+r*c;
     const y=(h*.5-r)*(k<2?1:-1)+r*s;
     if(last)len+=Math.hypot(x-last[0],y-last[1]);
     last=[x,y];
     for(let j=0;j<=sides;j++){
      const bend=2*P*j/sides,rad=t*Math.cos(bend);
      point(x+c*rad,y+s*rad,t*Math.sin(bend),len*1.6+phase,phase+j/sides*.264);
     }
    }
    for(let i=0;i<loops;i++)for(let j=0;j<sides;j++){
     const a=start+i*(sides+1)+j,b=a+sides+1;
     quad(a,b,b+1,a+1);
    }
   };
   ring(1.322,.904,.115,.0197,8,.07);ring(.991,.64,.082,.0114,6,.41);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
  g.computeVertexNormals();return g;
 }
 window.buildRiverPier=function(host){
  const area=window.PRIPYAT_MAP?.areas.find(o=>o.id==='r3490431');
  const terrain=host.field;
  const water=area&&terrain.shapes.find(o=>o.kind==='water'&&o.points===area.points);
  if(!water||host.riverPier)return !!host.riverPier;
  const clipped=clipBank(area.points);
  if(!clipped)return false;
  const old=terrain.stepAt,ground=(u,v)=>terrain.groundY(...at(u,v));
  // The deck, not the river, owns this height. Its last 3.8 m meet the
  // bank using a ruled apron. The projected water mesh stays underneath.
  const level=ground(-14.36,D)+.316;
  const height=(u,v)=>{
   if(v>D)return ground(u,v)+.082;
   if(v<D-3.8)return level;
   const t=(D-v)/3.8;
   return (1-t)*(ground(u,D)+.082)+t*level;
  };
  const deck=edge.map(q=>at(...q));
  const pierPath=[[-16.85,-17.94],[-16.85,-21.6],[-15.86,-22.95],[-15.86,D],
   [-12.86,D],[-12.86,-22.95],[-11.91,-21.6],[-11.91,-17.94]];
  const apron=pierPath.map(q=>at(...q));
  const field=Object.create(terrain);
  field.groundY=(x,z)=>height(...inv(x,z));field.elevation=null;
  const w=new Zone.World(host.root,host.materials,field);
  w.layer='detail';w.cell=1e5;railFinish(w.materials);
  const b=w.builder(X,Z,A),phi=new T.Object3D();
  const point=(u,y,v)=>{const [x,z]=at(u,v);return [x,y,z]};
  const quad=(mat,p1,p2,p3,p4,col,scale=3.24)=>{
   const uv=p=>[p[0]/scale,p[2]/scale];
   for(const [a,b,c] of [[p1,p2,p3],[p1,p3,p4]])w.triangle(mat,point(...a),point(...b),point(...c),uv(a),uv(b),uv(c),col);
  };
  let seed=531017926;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const color=(x,s=.65,d=.37)=>new T.Color(x).multiplyScalar(s+r()*d);
  water.points=clipped;
  terrain.register(deck,'paving');terrain.register(apron,'paving');
  terrain.stepAt=function(x,z){
   if(x>489&&x<559&&z>-274&&z<-219){
    if(Zone.pointIn(x,z,deck)||Zone.pointIn(x,z,apron))return height(...inv(x,z))-terrain.groundY(x,z);
    // Shared edge can be outside both polygons due to numerical rounding.
    const [u,v]=inv(x,z);
    if(Math.abs(v-D)<1e-6&&u>=-15.86&&u<=-12.86)return .082;
   }
   return old?.call(this,x,z)||0;
  };
  host.riverPier={deck,apron,level};
  // Lay out pavement with actual expansion joints, chipped kerbs and
  // individual perimeter faces. No opaque, elevated terrain replacement.
  function panels(x0,x1,z0,z1,n,k){
   for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const x=x0+(x1-x0)*i/n,u=x0+(x1-x0)*(i+1)/n;
    const z=z0+(z1-z0)*j/k,v=z0+(z1-z0)*(j+1)/k;
    quad('pierAsphalt',[x,0,z],[x,0,v],[u,0,v],[u,0,z],color(0xc0ad98,1.63,.32),3.14);
    if(i>0)quad('pierAsphalt',[x,.003,z],[x,.003,v],[x+.013,.003,v],[x+.013,.003,z],0x725742);
    if(j>0)quad('pierAsphalt',[x,.004,z],[x,.004,z+.017],[u,.004,z+.017],[u,.004,z],0x785940);
   }
  }
  panels(L,M,B,K,11,2);panels(M,R,B,D-3.8,12,4);panels(M,R,D-3.8,D,12,4);
  const seam=[[-17.94,-16.85,-11.91],[-19.52,-16.85,-11.91],[-21.6,-16.85,-11.91],
   [-22.95,-15.86,-12.86],[D,-15.86,-12.86]];
  for(let i=1;i<seam.length;i++){
   const [z,l,r]=seam[i-1],[v,a,c]=seam[i];
   for(let k=0;k<4;k++){
    const x=l+(r-l)*k/4,u=l+(r-l)*(k+1)/4,x1=a+(c-a)*k/4,u1=a+(c-a)*(k+1)/4;
    quad('paving',[x,.001,z],[u,.001,z],[u1,.001,v],[x1,.001,v],color(0xc2b7a4,.71,.22));
   }
  }
  const green=0x789483,red=0x824d35,ash=0x4f4539,lead=0x5c5145;
  for(let i=0;i<edge.length;i++){
   const [x,z]=edge[i],[u,v]=edge[(i+1)%edge.length];
   const len=Math.hypot(x-u,v-z),n=Math.ceil(len/1.94);
   const yaw=Math.atan2(z-v,u-x);
   for(let j=0;j<n;j++){
    const a=x+(u-x)*j/n,c=x+(u-x)*(j+1)/n,d=z+(v-z)*j/n,e=z+(v-z)*(j+1)/n;
    const incline=Math.atan2(height(c,e)-height(a,d),len/n);
    b.box((a+c)/2,-.581,(d+e)/2,len/n-.008,1.146,.116,
      color(0x918776),'stone',yaw,0,incline);
    b.box((a+c)/2,-.048,(d+e)/2,len/n-.016,.107,.177,
      color(0x847969),'civicMasonry',yaw,0,incline);
   }
  }
  const panes=[],postLocations=[];
  function post(x,z){
   if(postLocations.some(([u,v])=>Math.hypot(u-x,v-z)<.029))return;
   postLocations.push([x,z]);
   b.rod(x,-.018,z,x,1.005,z,.029,color(red),'rust',8);
   b.box(x,1.005,z,.089,.014,.081,color(0xae8061),'metal',r()*.22);
   b.rod(x,.012,z,x,.131,z,.047,color(0x875843),'rust',8);
   b.block(x,z,.104,.104);
  }
  function panel(x,z,yaw,wid,s=.907,drop=.0){
   const f=w.builder(...at(x,z),A+yaw);
   const cx=Math.cos(yaw),sz=Math.sin(yaw);
   const dx=cx*wid/2,dz=-sz*wid/2;
   const incline=Math.atan2(height(x+dx,z+dz)-height(x-dx,z-dz),wid);
   const center=.533-drop,scale=wid/1.322,sy=s/.904;
   phi.position.set(...point(x,center+height(x,z),z));
   phi.rotation.set(0,A+yaw,incline,'YXZ');
   phi.scale.set(scale,sy,1);phi.updateMatrix();
   panes.push([phi.matrix.clone(),color(0xfffcf8,.71,.37)]);
   for(const side of [-1,1]){
    const attach=(y)=>f.box(side*(wid+.077)/2,center+y*sy,0,.138,.047,.021,color(0x8c6651),'rust');
    attach(.241);attach(-.242);
    f.box(side*wid*.435,center,0,.145,.015,.013,color(0x87694d),'metal');
    for(let i=-1;i<2;i++)f.box(i*.322*scale,center+side*.386*sy,0,
       .011,.134*sy,.012,color(i===0?green:ash),'metal');
   }
  }
  function row(x,z,u,v,count,key){
   const step=Math.hypot(u-x,v-z)/count,angle=Math.atan2(z-v,u-x);
   const leg=(i)=>[x+(u-x)*i/count,z+(v-z)*i/count];
   for(let i=0;i<=count;i++){
    // Six full sections lead to the two-bay interruption in the west view.
    if(key===0&&i===7)continue;
    const [a,c]=leg(i);post(a,c);
    if(i===count)continue;
    if(key===0&&(i===6||i===7))continue;
    const [e,f]=leg(i+1),[m,n]=leg(i+.5);
    if(key===0&&i===33){
     // Open gate visible above water, 19 May 2019. Hinge position inferred.
     panel(e,f-.737,P*.5,1.338);
     for(const y of [.24,.782])b.rod(e,y,f,e,y,f-.078,.024,red,'metal',8);
     continue;
    }
    const turn=(r()-.5)*.032;
    panel(m,n,angle+turn,step-.153,.901+.008*r(),r()*.017);
    b.block(m,n,step-.061,.08,angle+turn);
   }
  }
  row(-53.62,-40.763,9.72,-40.763,43,0);
  row(9.72,-40.763,9.72,-24.505,11,1);
  row(-53.62,-35.264,-19.299,-35.264,23,2);
  row(-19.299,-35.264,-19.299,-24.504,7,3);
  // One short lowered end section, visible just beyond the last regular
  // post. Do not extrapolate a walkable stairway beneath the surface.
  panel(-54.233,-40.763,0,.987,.464,.169);
  b.rod(-54.818,-.4,-40.763,-54.818,.621,-40.763,.023,lead,'rust',8);
  for(const [name,wire] of [['pierEnamel',false],['pierWire',true]]){
   const mesh=new T.InstancedMesh(frameGeometry(wire),w.materials[name],panes.length);
   for(let i=0;i<panes.length;i++){
    mesh.setMatrixAt(i,panes[i][0]);
    mesh.setColorAt(i,wire?color(0x6a4e42,.5,.32):panes[i][1]);
   }
   w.bind(mesh,'detail',name);
   if(wire)mesh.castShadow=false;
  }
  // Patchy edge colonisation. Narrow twisted grass blades are formed from
  // three triangles each, not view-aligned billboards. Keep the centre clear.
  function tri(p,q,s,k){
   w.triangle('pierGrowth',point(...p),point(...q),point(...s),[0,0],[1,0],[.5,1],k);
  }
  function tussock(x,z,h,n){
   const c=color(0x9c9b57,.46,.64);
   for(let i=0;i<n;i++){
    const a=2.4*i+r(),cos=Math.cos(a),sin=Math.sin(a),l=.086*r();
    const u=x+l*cos,v=z+l*sin,sz=h*(.25+.75*r()),width=.004+r()*.012;
    const lean=sz*(.14+r()*.53),delta=sz*.09;
    const p=[u,.002,v],q=[u+width*cos,.002,v+width*sin];
    const m=[u+lean*sin*.27,sz*.68,v-lean*cos*.27],m1=[m[0]+width*cos*.62,m[1],m[2]+width*sin*.62];
    const tip=[u+lean*sin+delta,sz,v-lean*cos];
    const k=c.clone().multiplyScalar(.22+.41*r());
    tri(p,q,m,k);tri(q,m1,m,k);tri(m,m1,tip,k.multiplyScalar(1.59));
   }
  }
  for(const [x,z] of postLocations){
   const xs=x<9?x+.04:x-.13,zs=z<-37?z+.197:z-.154;
   b.plane(xs,.014,zs,.764,.679,0x513824,'contact',P*.127,-P*.5);
   if(r()<.7)for(let j=0;j<4;j++)tussock(xs+(r()-.5)*.35,zs+r()*.072,.104+r()*.394,12);
   if(r()<.72)for(let j=0;j<3;j++){
    const u=xs+(r()-.5)*.454,v=zs+r()*.06;
    b.box(u,.012,v,.048+r()*.109,.014+r()*.037,.04+r()*.063,
      color(0x807256),'stone',P*r(),.05*r(),.09*r());
   }
  }
  for(const [x,z] of [[-42.683,-40.34],[-43.446,-40.42],[-41.938,-40.28],[-32,-40.457],
   [-2.197,-39.919],[6.523,-39.59],[-4.928,-31.447],[3.001,-29.526]]){
   for(let i=0;i<7;i++)tussock(x+(r()-.5)*.388,z+(r()-.5)*.221,.133+r()*.407,12);
  }
  // A self-seeded sapling in the cracked return, behind the path in IMG_4130.
  for(const [x,z,h] of [[4.881,-34.85,1.42],[5.059,-34.913,.942]]){
   for(let s=0;s<4;s++){
    const u=x+(r()-.5)*.8,v=z+(r()-.5)*.7,y=h*(.68+.46*r());
    b.rod(x,0,z,u,y,v,.012,color(0x806942),'wood',5);
    for(let k=0;k<8;k++){
     const a=k*2.39,bx=x+(u-x)*(.22+.093*k),bz=z+(v-z)*(.22+.093*k),j=y*(.22+.093*k);
     const dx=.201*Math.cos(a),dz=.201*Math.sin(a);
     b.rod(bx,j,bz,bx+dx,j+.21,bz+dz,.004,color(0x7d6146),'wood',4);
     for(let q=1;q<=5;q++){
      const left=q%2?.28:-.24,px=bx+dx*q*.2,pz=bz+dz*q*.2,py=j+.042*q;
      const t=[px-dz*left,py+.061,pz+dx*left];
      const p=[px,py,pz],m1=[px-dz*left*.56+.014,py+.028,pz+dx*left*.58+.014];
      const m2=[m1[0]-.028,m1[1]+.012,m1[2]-.028],tone=color(0x878a4c,.55,.72);
      tri(p,m1,t,tone);tri(p,t,m2,tone.multiplyScalar(.67));
     }
    }
   }
   b.block(x,z,.097,.097);
  }
  w.flush();host.nodes.push(...w.nodes);host.labels.push(...w.labels);
  return true;
 };
})();
