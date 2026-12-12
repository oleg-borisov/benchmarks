'use strict';
// A single local coordinate system: X east, -Z north, Y up. Units: metres.
window.Zone = (() => {
 const T = THREE;
 let seed = 19860426;
 const rand = () => {seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const sample = a => a[Math.floor(rand()*a.length)];
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const dist=(x,z,a,b)=>Math.hypot(x-a,z-b);
 function pointIn(x,z,points){
   let inside=false;
   for(let i=0,j=points.length-1;i<points.length;j=i++){
     const [a,b]=points[i], [c,d]=points[j];
     if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
   }
   return inside;
 }
 function bounds(points) {
   let x1=Infinity,z1=Infinity,x2=-Infinity,z2=-Infinity;
   for (const [x,z] of points){x1=Math.min(x1,x);z1=Math.min(z1,z);x2=Math.max(x2,x);z2=Math.max(z2,z)}
   return {x1,z1,x2,z2,x:(x1+x2)/2,z:(z1+z2)/2};
 }
 // Independent map tiles extend one edge without opening an unrelated
 // rectangular strip. The physical collision grid is still authoritative.
 function cityArea(data=window.PRIPYAT_MAP){
   const radius=Number.isFinite(data?.extent)?data.extent:1200;
   const box=[[-radius,-radius,radius,radius],...(data?.walkAreas||[])];
   if(box.some(q=>!Array.isArray(q)||q.length!==4||!q.every(Number.isFinite)||q[0]>=q[2]||q[1]>=q[3]))
      throw new Error('Invalid playable tile bounds');
   const xs=[...new Set(box.flatMap(q=>[q[0],q[2]]))].sort((a,b)=>a-b);
   const zs=[...new Set(box.flatMap(q=>[q[1],q[3]]))].sort((a,b)=>a-b);
   const inside=(x,z)=>box.some(q=>x>=q[0]&&x<=q[2]&&z>=q[1]&&z<=q[3]);
   const segments=[];
   for(let i=0;i<xs.length;i++)for(let j=0;j<zs.length;j++){
    const [x,z]=[xs[i],zs[j]];
    if(i+1<xs.length){
      const u=(x+xs[i+1])*.5;
      if(inside(u,z-.001)!==inside(u,z+.001))segments.push([[x,z],[xs[i+1],z]]);
    }
    if(j+1<zs.length){
      const u=(z+zs[j+1])*.5;
      if(inside(x-.001,u)!==inside(x+.001,u))segments.push([[x,z],[x,zs[j+1]]]);
    }
   }
   const minX=xs[0],maxX=xs.at(-1),minZ=zs[0],maxZ=zs.at(-1);
   // Interior joins are open. Only exterior edges keep the one-metre
   // original walking setback. Clip function is shared with atlas jumps.
   const contains=(x,z)=>{
    const a=1.00001;
    return inside(x,z)&&inside(x-a,z-a)&&inside(x-a,z+a)&&inside(x+a,z-a)&&inside(x+a,z+a);
   };
   return {box,segments,minX,maxX,minZ,maxZ,contains};
 }
 function rect(x,z,w,d,yaw=0) {
   const c=Math.cos(yaw),s=Math.sin(yaw);
   return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>[x+c*u+s*v,z-s*u+c*v]);
 }
 // Collision and ground cover share one grid. A ray never decides whether a walk is legal.
 class Field {
  constructor(){this.cells=new Map();this.shapes=[]}
  register(points,kind='wall',holes=[]) {
    if(!points || points.length<3)return;
    const o={...bounds(points),points,kind,holes}; this.shapes.push(o);
    for(let i=Math.floor((o.x1-1)/24);i<=Math.floor((o.x2+1)/24);i++)
     for(let j=Math.floor((o.z1-1)/24);j<=Math.floor((o.z2+1)/24);j++){
       const k=i*65536+j;
       if(!this.cells.has(k))this.cells.set(k,[]);
       this.cells.get(k).push(o);
     }
    return o;
  }
  at(x,z){return this.cells.get(Math.floor(x/24)*65536+Math.floor(z/24))||[]}
  contains(o,x,z){return x>=o.x1&&x<=o.x2&&z>=o.z1&&z<=o.z2&&pointIn(x,z,o.points)&&!o.holes.some(q=>pointIn(x,z,q))}
  ground(x,z){
    let kind='soil';
    for (const o of this.at(x,z)) if(this.contains(o,x,z)){
      if(o.kind==='wall'||o.kind==='water')return o.kind;
      if(o.kind!=='soil')kind=o.kind;
    }
    return kind;
  }
  groundY(x,z){return this.elevation?this.elevation(x,z):0}
  surfaceY(x,z,kind){return this.groundY(x,z)+this.surfaceOffset(x,z,kind)}
  surfaceOffset(x,z,kind){
    if(kind==='soil')return .009*Math.sin(x*1.93+z*.70)+.007*Math.sin(z*1.66-x*.41)+.0035*Math.sin(5.1*x+1.6*z)*Math.cos(3.2*z);
    if(kind==='trail')return .045;
    if(kind==='road')return .071;
    if(kind==='paving')return this.coast?.088:.038;
    if(kind==='pitch')return .023;
    return 0;
  }
  free(x,z,r=.36) {
    for(const o of this.at(x,z)){
      if(o.kind!=='wall'&&o.kind!=='water')continue;
      if(x<o.x1-r||x>o.x2+r||z<o.z1-r||z>o.z2+r)continue;
      if(this.contains(o,x,z))return false;
      for(const path of [o.points,...o.holes]){
        for(let i=0,j=path.length-1;i<path.length;j=i++){
          const [a,b]=path[i], [c,d]=path[j], dx=c-a,dz=d-b;
          const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1);
          if((x-a-t*dx)**2+(z-b-t*dz)**2<r*r)return false;
        }
      }
    }
    return true;
  }
 }
 const temp=new T.Object3D(), local=new T.Matrix4(), col=new T.Color();
 const kinds={box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,10,7),plane:new T.PlaneGeometry()};
 const ys=new T.Vector3(0,1,0),dv=new T.Vector3();
 const chunks=['vegetation','houses','detail'];
 class World {
  constructor(scene,materials,field=new Field()){
    this.scene=scene;this.materials=materials;this.field=field;this.groups=new Map();
    this.tri=new Map();this.nodes=[];this.labels=[];this.root=new T.Group();scene.add(this.root);
    this.layer='detail';this.cell=155;this.trees=[];
  }
  // Merge thousands of geometric parts into spatially culled, per-material batches.
  emit(shape,material,matrix,color){
    const e=matrix.elements, x=e[12],z=e[14],k=shape+'|'+material+'|'+Math.floor(x/this.cell+.5)+'|'+Math.floor(z/this.cell+.5)+'|'+this.layer;
    let group=this.groups.get(k);
    if(!group){group={shape,material,matrices:[],colors:[],layer:this.layer};this.groups.set(k,group)}
    const dy=this.field.groundY(x,z);
    group.matrices.push(...e);group.matrices[group.matrices.length-3]+=dy;
    col.set(color);group.colors.push(col.r,col.g,col.b);
  }
  builder(x0=0,z0=0,yaw=0) {
    const world=this,c=Math.cos(yaw),s=Math.sin(yaw),M=new T.Matrix4().makeRotationY(yaw).setPosition(x0,0,z0);
    function transform(shape,x,y,z,w,h,d,color,material,ry=0,rx=0,rz=0){
       temp.position.set(x,y,z);temp.rotation.set(rx,ry,rz,'YXZ');temp.scale.set(w,h,d);temp.updateMatrix();
       world.emit(shape,material,local.multiplyMatrices(M,temp.matrix),color);
    }
    return {
     box(x,y,z,w,h,d,color,material='concrete',ry=0,rx=0,rz=0){transform('box',x,y,z,w,h,d,color,material,ry,rx,rz)},
     plane(x,y,z,w,h,color,material,ry=0,rx=0,rz=0){transform('plane',x,y,z,w,h,1,color,material,ry,rx,rz)},
     ball(x,y,z,w,h,d,color,material='metal'){transform('ball',x,y,z,w,h,d,color,material)},
     rod(x1,y1,z1,x2,y2,z2,radius,color,material='metal',sides=6){
       const key='rod'+sides;
       if(!kinds[key])kinds[key]=new T.CylinderGeometry(1,1,1,sides);
       dv.set(x2-x1,y2-y1,z2-z1);
       const L=dv.length();if(L<.0001)return;
       temp.position.set((x1+x2)*.5,(y1+y2)*.5,(z1+z2)*.5);
       temp.quaternion.setFromUnitVectors(ys,dv.multiplyScalar(1/L));temp.scale.set(radius,L,radius);temp.updateMatrix();
       world.emit(key,material,local.multiplyMatrices(M,temp.matrix),color);
     },
     label(text,x,y,z,w,h,color,ry=0,font='bold'){
       const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
       canvas.width=Math.max(128,Math.min(2048,Math.ceil(w/h*160))); canvas.height=192;
       const style=String(font).toLowerCase();
       ctx.font=(style.includes('italic')?'italic ':'')+(style.includes('light')?'400':'bold')+' 150px Arial, sans-serif';
       ctx.fillStyle=new T.Color(color).getStyle();ctx.textBaseline='middle';ctx.textAlign='center';
       ctx.translate(canvas.width/2,104);
       ctx.scale(canvas.width/Math.max(1,ctx.measureText(text).width)*.98,1.42);ctx.fillText(text,0,0);
       const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
       const mat=new T.MeshLambertMaterial({map:texture,alphaTest:.32,side:T.DoubleSide});
       const node=new T.Mesh(kinds.plane,mat);
       node.position.set(x0+c*x+s*z,y+world.field.groundY(x0+c*x+s*z,z0-s*x+c*z),z0-s*x+c*z);node.rotation.y=yaw+ry;node.scale.set(w,h,1);
       node.castShadow=true;node.receiveShadow=true;world.root.add(node);world.labels.push(node);
     },
     block(x,z,w,d,ry=0){world.field.register(rect(x0+c*x+s*z,z0-s*x+c*z,w,d,ry+yaw))}
    }
  }
  // Triangulated parcels, paths and facades, preserving holes in mapped courtyards.
  triangle(material,a,b,c,uvA,uvB,uvC,color=0xffffff){
    const tx=Math.floor((a[0]+b[0]+c[0])/810+.5),tz=Math.floor((a[2]+b[2]+c[2])/810+.5);
    const key=material+'|'+tx+'|'+tz+'|'+this.layer;
    let group=this.tri.get(key);
    if(!group){group={material,vertices:[],uv:[],colors:[],layer:this.layer};this.tri.set(key,group)}
    for(const v of [a,b,c])group.vertices.push(v[0],v[1]+this.field.groundY(v[0],v[2]),v[2]);
    group.uv.push(...uvA,...uvB,...uvC);
    col.set(color);for(let i=0;i<3;i++)group.colors.push(col.r,col.g,col.b);
  }
  parcel(points,y,material,tint=0xffffff,scale=5,holes=[]){
    if(points.length<3)return;
    const shape=points.map(p=>new T.Vector2(...p)),cut=holes.map(h=>h.map(p=>new T.Vector2(...p)));
    const faces=T.ShapeUtils.triangulateShape(shape,cut);
    const coords=shape.concat(...cut).map(p=>[p.x,y,p.y]),uv=coords.map(p=>[p[0]/scale,p[2]/scale]);
    const ground=this.field.elevation&&y<.10&&material!=='water';
    // A local edge rule can refine existing 21 m leaves only. Adjacent
    // faces share their split decision, avoiding height cracks at the seam.
    const detail=ground&&window.cityGradeDetail?.(points,material,y);
    const edges=(a,b)=>{
      const d=Math.max(Math.abs(a[0]-b[0]),Math.abs(a[2]-b[2]));
      return detail&&d<=21&&!detail.refine(a,b)?0:d;
    };
    const mid=(a,b)=>a.map((v,i)=>(v+b[i])/2);
    const tri=(a,b,c,u,v,w)=>{
      const ab=edges(a,b),bc=edges(b,c),ca=edges(c,a);
      if(ground&&Math.max(ab,bc,ca)>(detail?.span??21)){
        if(ab>=bc&&ab>=ca){const p=mid(a,b),q=mid(u,v);tri(a,p,c,u,q,w);tri(p,b,c,q,v,w);}
        else if(bc>=ca){const p=mid(b,c),q=mid(v,w);tri(a,b,p,u,v,q);tri(a,p,c,u,q,w);}
        else{const p=mid(c,a),q=mid(w,u);tri(a,b,p,u,v,q);tri(p,b,c,q,v,w);}
      }else this.triangle(material,a,b,c,u,v,w,tint);
    };
    for(const [a,b,c] of faces)tri(coords[a],coords[c],coords[b],uv[a],uv[c],uv[b]);
  }
  bind(node,layer,mat){
    const matName=mat.toLowerCase(), low=/grass|debris|litter|contact/.test(matName);
    node.receiveShadow=!/contact/.test(matName);node.castShadow=!low&&!/road|earth|paving|trail|field|water|vitre/.test(matName);
    node.frustumCulled=true;node.matrixAutoUpdate=false;node.updateMatrix();node.name=layer+':'+mat;
    this.root.add(node);
    if(node.isInstancedMesh)node.computeBoundingSphere();else node.geometry.computeBoundingSphere();
    const ball=node.isInstancedMesh?node.boundingSphere:node.geometry.boundingSphere;
    this.nodes.push({node,layer,low,x:ball.center.x,z:ball.center.z,r:ball.radius});
  }
  flush(){
    for(const {shape,material,matrices,colors,layer} of this.groups.values()){
      const mat=this.materials[material];if(!mat)throw Error('Missing material '+material);
      const n=colors.length/3,mesh=new T.InstancedMesh(kinds[shape],mat,n);
      mesh.instanceMatrix.array.set(matrices);
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(colors),3);
      this.bind(mesh,layer,material);
    }
    for(const {material,vertices,uv,colors,layer} of this.tri.values()){
      const mat=this.materials[material];if(!mat)throw Error('Missing face material '+material);
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
      const mesh=new T.Mesh(g,mat);this.bind(mesh,layer,material);
    }
    this.groups.clear();this.tri.clear();
  }
  cull(x,z,range){
    for(const n of this.nodes){
      const far=n.r+(n.low?Math.min(125,range*.44):n.layer==='detail'?Math.min(340,range):range);
      n.node.visible=(n.x-x)**2+(n.z-z)**2<far*far;
    }
    for(const n of this.labels)n.visible=dist(x,z,n.position.x,n.position.z)<range;
  }
 }
 return {World,Field,rand,sample,dist,clamp,rect,bounds,pointIn,cityArea,T};
})();
