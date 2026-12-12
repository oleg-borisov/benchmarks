'use strict';
/* Moving, bounded geometry cache. Apartment walls, trees, ground and understory
   are independent; the collision field is never cleared during a LOD change. */
Object.assign(Zone, (()=>{
 const {T,World,clamp}=Zone;
 const performanceTiers={
  low:     {shell:72,blocks:4,grove:[12,33,96,206],budget:[4,20,115]},
  balanced:{shell:113,blocks:8,grove:[22,57,108,340],budget:[12,55,185]},
  native:  {shell:137,blocks:12,grove:[26,68,155,375],budget:[17,74,340]},
  ultra:   {shell:157,blocks:16,grove:[31,78,181,410],budget:[25,90,475]}
 };
 function release(world){
  world.root.removeFromParent();
  for(const {node} of world.nodes){
    if(node.isInstancedMesh)node.dispose();else node.geometry.dispose();
  }
  for(const label of world.labels){label.material.map.dispose();label.material.dispose()}
 }
 function edgeDistance(o,x,z){
  return Math.hypot(Math.max(0,o.x1-x,x-o.x2),Math.max(0,o.z1-z,z-o.z2));
 }
 const S=160;
 function groundPatch(w){
   const divisions=112;
   const geo=new T.PlaneGeometry(S,S,divisions,divisions);geo.rotateX(-Math.PI/2);
   const count=geo.attributes.position.count,color=new T.Color(0xefebc2),colors=new Float32Array(count*3);
   for(let i=0;i<count;i++)color.toArray(colors,3*i);
   geo.setAttribute('color',new T.BufferAttribute(colors,3));
   const ground=new T.Mesh(geo,w.materials.earth);
   ground.receiveShadow=true;ground.frustumCulled=false;ground.name='near ground';w.root.add(ground);
   let cx=Infinity,cz=Infinity;
   return (x,z)=>{
    if(Math.abs(x-cx)<17&&Math.abs(z-cz)<17)return;
    const step=S/divisions;
    cx=Math.round(x/step)*step;cz=Math.round(z/step)*step;
    const {position,uv}=geo.attributes;
    for(let i=0;i<count;i++){
      const a=position.getX(i)+cx,b=position.getZ(i)+cz;
      let y=w.field.surfaceY(a,b,'soil');
      if(w.field.coast&&b<271)y=-2;
      position.setY(i,y);uv.setXY(i,a/6.6,b/6.6);
    }
    position.needsUpdate=uv.needsUpdate=true;
    geo.computeVertexNormals();ground.position.set(cx,0,cz);
   };
 }
 const shared=new WeakMap();
 function vegetationAssets(pix,breeze){
   if(shared.has(pix))return shared.get(pix);
   const bark=new T.MeshStandardMaterial({map:pix.birch,normalMap:pix['birch-normal'],normalScale:new T.Vector2(.97,.97),roughness:.96,vertexColors:true});
   bark.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
       vec3 bark=texture2D(map,vMapUv).rgb;
       float woodL=dot(bark,vec3(.29,.57,.14));
       diffuseColor.rgb*=clamp(mix(vec3(woodL),bark,.22)*1.95,.16,1.56);`);
   };
   const leaves=new T.MeshLambertMaterial({
      map:window.makeBranchTexture(pix),alphaTest:.34,vertexColors:true,side:T.DoubleSide,
      alphaToCoverage:true,shadowSide:T.DoubleSide
   });
   leaves.onBeforeCompile=shader=>{
     shader.uniforms.uBreeze=breeze;
     shader.vertexShader='uniform float uBreeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float wind=sin(uBreeze*1.35+instanceMatrix[3].x*.16+instanceMatrix[3].z*.13+position.x*.23);
      float bend=smoothstep(.35,13.50,position.y);
      transformed.x+=.048*wind*bend;
      transformed.z+=.025*sin(position.y+uBreeze*1.63)*bend;`);
     shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      // Approximate diffuse transmission through thin autumn leaves.
      normal=normalize(normal+mat3(viewMatrix)*vec3(.0,.56,.0));
     `);
   };
   const library={bark,leaves,models:new Map()};
   shared.set(pix,library);return library;
 }
 class Grove{
   constructor(w,pix,breeze){
     this.w=w;this.pix=pix;this.breeze=breeze;this.batches=new Map();
     this.library=vegetationAssets(pix,breeze);this.cell=new Map();
     this.mx=new T.Matrix4();this.color=new T.Color();this.helper=new T.Object3D();
     for(const tree of w.trees){
       const key=Math.floor(tree.x/60)*4096+Math.floor(tree.z/60);
       if(!this.cell.has(key))this.cell.set(key,[]);
       this.cell.get(key).push(tree);
     }
   }
   batch(tree,lod){
     const key=tree.type*100+tree.variant*10+lod;
     let item=this.batches.get(key);
     if(item)return item;
     const lib=this.library;
     // Beyond the detailed mesh radius the only remaining crowns are distant
     // impostors. They are never used for nearby or medium-distance vegetation.
     let parts=[];
     if(lod===3){
       const g=this.far ||= new T.PlaneGeometry(1,1);
       parts=[[g,this.w.materials['crown'+tree.type]]];
     }else{
       let model=lib.models.get(key);
       if(!model){
          model=window.createTreePrototype(tree.type,19207+tree.variant*119+tree.type*924,lod,this.pix,this.breeze);
          lib.models.set(key,model);
       }
       parts=[[model.wood,lib.bark],[model.leaves,lib.leaves]];
     }
     item={models:[],count:0,lod};
     for(const [geo,mat] of parts){
        const node=new T.InstancedMesh(geo,mat,[30,104,512,2600][lod]);
        node.name='tree '+key;node.frustumCulled=false;node.count=0;
        node.castShadow=lod<3;node.receiveShadow=lod<3;
        node.instanceMatrix.setUsage(T.DynamicDrawUsage);
        this.w.root.add(node);item.models.push(node);
     }
     this.batches.set(key,item);return item;
   }
   add(tree,lod){
     const item=this.batch(tree,lod);
     const o=this.helper;
     const {x,z,h,type,shade,yaw}=tree;
     const u=h/14;
     this.color.setRGB(shade*1.03,shade,shade*(.91+.1*tree.variant));
     for(let j=0;j<(lod===3?2:1);j++){
       o.position.set(x,(lod===3?h*.5:-.04)+this.w.field.groundY(x,z),z);
       o.rotation.set(0,yaw+j*Math.PI*.5,0);
       if(lod===3)o.scale.set(h*(type===2?.52:1.),h,1);
       else o.scale.set(u*(.93+.065*tree.variant),u,u);
       o.updateMatrix();
       if(item.count>=item.models[0].instanceMatrix.count)return;
       for(const node of item.models){
         node.setMatrixAt(item.count,o.matrix);node.setColorAt(item.count,this.color);
       }
       item.count++;
     }
   }
   rebuild(x,z,cam,quality,omni=false){
     const {grove,budget}=performanceTiers[quality],far=grove[3];
     const yaw=cam.rotation.y,dx=-Math.sin(yaw),dz=-Math.cos(yaw),nearby=[];
     const c=omni?-1:Math.cos(Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect)+.35);
     for(const batch of this.batches.values())batch.count=0;
     for(let ix=Math.floor((x-far)/60);ix<=Math.floor((x+far)/60);ix++){
       for(let iz=Math.floor((z-far)/60);iz<=Math.floor((z+far)/60);iz++){
         const trees=this.cell.get(ix*4096+iz);if(!trees)continue;
         for(const tree of trees){
           const u=tree.x-x,v=tree.z-z,d=Math.sqrt(u*u+v*v);
           if(d>far)continue;
           if(d>35&&u*dx+v*dz<c*d-13)continue;
           tree.depth=d;
           if(d<grove[2])nearby.push(tree);else this.add(tree,3);
         }
       }
     }
     nearby.sort((a,b)=>a.depth-b.depth);
     const used=[0,0,0,0];
     for(const tree of nearby){
       let lod=0;
       while(lod<3&&(tree.depth>grove[lod]||used[lod]>=budget[lod]))lod++;
       if(tree.h<4&&lod===0)lod=1;
       this.add(tree,lod);used[lod]++;
     }
     for(const item of this.batches.values())for(const node of item.models){
       node.count=item.count;node.visible=item.count>0;
       node.castShadow=item.lod<2||(item.lod===2&&(quality==='native'||quality==='ultra'));
       if(node.visible){
         node.instanceMatrix.needsUpdate=true;
         node.instanceColor.needsUpdate=true;
       }
     }
     this.count=used;
   }
 }
 class Stream{
  constructor(w,pix,breeze){
    this.w=w;this.cx=this.cz=Infinity;this.angle=0;this.quality='';
    this.grove=new Grove(w,pix,breeze);
    if(w.riverPier)this.riverbank=window.makeRiverbank?.(w,this.grove.library.leaves.map);
    this.patch=groundPatch(w);
    this.litter=window.createUndergrowth(w,breeze,pix);
  }
  homes(x,z,quality){
    const w=this.w,level=performanceTiers[quality],residences=w.apartments;
    if(!residences)return;
    for(const unit of residences)unit.d=edgeDistance(unit.bounds,x,z);
    residences.sort((a,b)=>a.d-b.d);
    let count=0;
    for(const unit of residences){
       const keep=unit.high?.root.visible;
       const draw=unit.d<level.shell+(keep?9:0)&&count<level.blocks;
       if(draw&&!unit.high){
         const high=unit.high=new World(w.root,w.materials,w.field);
         high.layer='residence';high.cell=1e6;
         window.buildResidence(high,unit.a);high.flush();
       }
       if(unit.high){
         if(unit.d>level.shell+65){release(unit.high);unit.high=null}
         else unit.high.root.visible=draw;
       }
       unit.low.root.visible=!draw&&unit.d<level.grove[3]+30;
       if(draw)count++;
    }
    this.buildings=count;
  }
  civic(x,z,quality){
    const w=this.w, units=w.publicSites;
    if(!units)return;
    for(const entry of units)entry.d=edgeDistance(entry.bounds,x,z);
    units.sort((a,b)=>a.d-b.d);
    const depth={low:29,balanced:51,native:67,ultra:84}[quality];
    const max={low:2,balanced:4,native:6,ultra:8}[quality];
    let count=0;
    for(const it of units){
      const draw=it.d<depth+(it.high?.root.visible?6:0)&&count<max;
      if(draw&&!it.high){
        const high=it.high=new World(w.root,w.materials,w.field);
        high.cell=1e6;high.layer='civic';
        window.buildLowrise(high,it.a,it.h);high.flush();
      }
      if(it.high){
        if(it.d>depth+40){release(it.high);it.high=null}
        else it.high.root.visible=draw;
      }
      it.low.root.visible=!draw&&it.d<(quality==='low'?210:365);
      if(draw) count++;
    }
    this.publicCount=count;
    this.hasGlass=(quality!=="low"&&w.neurologyBounds&&edgeDistance(w.neurologyBounds,x,z)<23)||(quality!=="low"&&w.childrensClinicBounds&&edgeDistance(w.childrensClinicBounds,x,z)<23)||(quality!=="low"&&w.sanatoriumBounds?.some(o=>edgeDistance(o,x,z)<23))||(quality!=="low"&&w.hospitalEastBounds?.some(o=>edgeDistance(o,x,z)<23))||(quality!=="low"&&w.hospitalBounds&&edgeDistance(w.hospitalBounds,x,z)<23)||(units[0]?.d<15)||edgeDistance(w.rainbowBounds,x,z)<25||edgeDistance(w.schoolOneBounds,x,z)<18||(w.musicBounds&&edgeDistance(w.musicBounds,x,z)<18)||edgeDistance(w.schoolFourBounds,x,z)<18||edgeDistance(w.schoolTwoBounds,x,z)<18||edgeDistance(w.schoolThreeBounds,x,z)<18||edgeDistance(w.schoolFiveBounds,x,z)<18||(quality!=="low"&&w.olympiaBounds&&edgeDistance(w.olympiaBounds,x,z)<23)||(quality!=="low"&&w.busStationBounds&&edgeDistance(w.busStationBounds,x,z)<23)||(quality!=="low"&&w.terminalBounds&&edgeDistance(w.terminalBounds,x,z)<23)||(quality!=="low"&&window.nearMunicipalGlass?.(x,z))||(quality!=="low"&&window.nearMarketGlass?.(x,z))||(quality!=="low"&&window.nearNeighborhoodGlass?.(x,z))||(quality!=="low"&&window.nearKulttovaryGlass?.(x,z))||(quality!=="low"&&window.nearSvitliachokGlass?.(x,z))||window.nearCentreGlass(x,z)||((quality==="native"||quality==="ultra")&&w.apartments?.[0]?.d<6&&window.residentialProfile?.(w.apartments[0].a)!=null);
  }
  sync(x,z,quality,cam){
    const changed=this.quality!==quality||(this.cx-x)**2+(this.cz-z)**2>5;
    const turn=Math.abs(cam.rotation.y-this.angle)>.16||this.aspect!==cam.aspect;
    if(changed){
      this.homes(x,z,quality);this.civic(x,z,quality);this.patch(x,z);
      this.cx=x;this.cz=z;this.quality=quality;
    }
    if(changed||turn){
      this.angle=cam.rotation.y;this.aspect=cam.aspect;
      this.grove.rebuild(x,z,cam,quality);
    }
    this.riverbank?.(x,z);
    this.litter.update(x,z,quality);return changed;
  }
 }
 return {Stream};
})());
