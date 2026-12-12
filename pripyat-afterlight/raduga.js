'use strict';
/* Opaque returns, individual surviving panes and chipped plaster.
 * All measurements are a model in metres, not a survey of a particular year.
 * For provenance of the photographic materials see SOURCES.md. */
(() => {
 const T=THREE;
 const {bounds,clamp,dist}=Zone;
 function random(id){
   let s=7841;
   for(const c of String(id))s=Math.imul(s^c.charCodeAt(0),0x01000193);
   return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
 }
 const tint=(a,k)=>new T.Color(a).multiplyScalar(k);
 const mixTone=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t);
 function photoSurface(pix,key,size,brightness,rough=.91){
   const map=pix[key];
   map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
   const mat=new T.MeshStandardMaterial({map,roughness:rough,vertexColors:false,
     normalMap:pix['concrete-normal'],normalScale:new T.Vector2(.47,.47),side:T.DoubleSide});
   mat.customProgramCacheKey=()=>key+'-civic';
   mat.onBeforeCompile=shader=>{
     shader.uniforms.cell={value:new T.Vector2(...size)};
     shader.uniforms.tintL={value:brightness};
     shader.uniforms.lichen={value:pix['concrete_moss-color']};
     shader.uniforms.streak={value:pix['cracked_concrete-color']};
     shader.vertexShader='varying vec3 site; uniform vec2 cell;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
       #include <uv_vertex>
       #ifdef USE_INSTANCING
        vec3 dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec2 face=abs(normal.x)>.8?dims.zy:(abs(normal.y)>.8?dims.xz:dims.xy);
        site=(instanceMatrix*vec4(position,1.)).xyz;
        vMapUv=uv*face/cell + instanceMatrix[3].xz*vec2(.34,.45);
       #else
        site=position;
       #endif
       vNormalMapUv=vMapUv*cell*.83;
     `);
     shader.fragmentShader='varying vec3 site; uniform sampler2D lichen,streak;uniform float tintL;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
       vec3 wall=texture2D(map,vMapUv).rgb*tintL;
       vec2 weather=vec2(site.x*.7+site.z,site.y);
       vec3 scar=texture2D(streak,weather*vec2(.47,.19)+.034*wall.xy).rgb;
       float dirt=texture2D(lichen,weather*vec2(.57,.33)).g;
       float drip=texture2D(streak,weather*vec2(1.37,.063)).g;
       float faded=.65+.35*smoothstep(.083,.17,drip);
       float damp=mix(.30,1.,smoothstep(.0,.95,site.y+dirt*4.-.3));
       float dust=.69+.39*smoothstep(.046,.22,scar.g);
       diffuseColor.rgb*=clamp(wall,.017,1.81)*dust*faded*damp;
     `);
   };
   return mat;
 }
 // Only surviving sections are transparent. A broken opening has no glass
 // geometry at all. The cubemap sees the actual scene, not an aerial panorama.
 function glass(pix){
   return new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{cube:{value:null},sky:{value:pix.sky},film:{value:pix['concrete-color']},
      spot:{value:pix['cracked_concrete-color']},probe:{value:0},probeEye:{value:new T.Vector3()}},
    vertexShader:`
     varying vec3 localPos,worldNormal;varying vec2 pane;
     void main(){
       vec4 v=vec4(position,1.);
       vec3 n=normal;
       #ifdef USE_INSTANCING
         v=instanceMatrix*v;n=mat3(instanceMatrix)*normal;
       #endif
       localPos=(modelMatrix*v).xyz;worldNormal=normalize(mat3(modelMatrix)*n);pane=uv;
       gl_Position=projectionMatrix*viewMatrix*vec4(localPos,1.);
     }`,
    fragmentShader:`
     varying vec3 localPos,worldNormal;varying vec2 pane;
     uniform samplerCube cube;
     uniform sampler2D sky,film,spot;uniform float probe;uniform vec3 probeEye;
     void main(){
       vec3 V=normalize(cameraPosition-localPos),N=normalize(worldNormal);
       vec3 R=reflect(-V,N);
       vec2 uv=vec2(localPos.x+.74*localPos.z,localPos.y);
       vec3 smudge=texture2D(film,uv*vec2(.91,.42)).rgb;
       float dust=texture2D(spot,uv*vec2(1.88,.41)).g;
       float run=texture2D(film,uv*vec2(3.21,.074)).g;
       float grime=smoothstep(.13,.25,dust+.18*run);
       R=normalize(R+vec3(smudge.r-.14,run-.13,smudge.b-.12)*.017);
       vec2 latlong=vec2(atan(R.z,R.x)*.15915494+.5,asin(clamp(R.y,-1.,1.))*.31830989+.5);
       vec3 outdoor=textureLod(sky,latlong,0.).rgb*(.075+.49*smoothstep(-.04,.42,R.y));
       if(probe>.5){
         vec3 reflected=textureCube(cube,normalize(R*39.+localPos-probeEye)).rgb;
         outdoor=mix(reflected,outdoor,.15);
       }
       float fresnel=.14+.74*pow(1.-abs(dot(N,V)),3.);
       float fog=1.-exp2(-.000030*dot(cameraPosition-localPos,cameraPosition-localPos));
       vec3 col=vec3(.025,.037,.039)+outdoor*(.45+fresnel)*vec3(.78,.93,.97);
       col+=vec3(.051,.042,.032)*smoothstep(.13,.30,smudge.g);
       col=mix(col,vec3(.36,.34,.29),grime*.19);
       gl_FragColor=vec4(mix(col,vec3(.61,.67,.67),fog),min(.9,.26+fresnel*.63+.24*grime));
     }`
   });
 }
 window.civicMaterials=function(m,pix){
   m.cladding=photoSurface(pix,'raduga-porous-cladding',[.56,1.96],6.18);
   m.shopYellow=photoSurface(pix,'raduga-yellow-paint',[1.21,.50],1.45,.64);
   m.shopBrick=photoSurface(pix,'raduga-worn-brick',[1.,1.13],1.3);
   m.shopSoffit=photoSurface(pix,'raduga-ceiling',[2.91,1.09],1.45);
   m.civicMasonry=photoSurface(pix,'aggregate',[2.6,2.4],1.45);
   m.civicGrime=photoSurface(pix,'cracked_concrete-color',[2.75,2.61],4.03);
   m.vitre=glass(pix);
   const floor=pix['raduga-wet-terrazzo'];
   floor.wrapS=floor.wrapT=T.MirroredRepeatWrapping;
   m.terrazzo=new T.MeshStandardMaterial({map:floor,normalMap:pix['concrete-normal'],
     normalScale:new T.Vector2(.29,.29),roughness:.43,vertexColors:true,side:T.DoubleSide});
   m.terrazzo.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
       vec3 photo=texture2D(map,vMapUv).rgb;
       float exposed=dot(photo,vec3(.30,.57,.13));
       diffuseColor.rgb*=clamp(mix(vec3(exposed),photo,.47)*2.65,.21,1.54);
     `);
   };
   m.chips=new T.MeshStandardMaterial({map:pix['concrete-debris-color'],normalMap:pix['concrete-debris-normal'],
     normalScale:new T.Vector2(.93,.93),vertexColors:true,roughness:.89,side:T.DoubleSide});
   m.chips.userData.height=pix['concrete-debris-height'].image;
 };
 // One local reflection field for a group of neighbouring windows. Capture the
 // lower detail scene on entry, not six full-resolution passes at every frame.
 window.updateGlassProbe=function(r,w,cam){
   const mat=w.materials.vitre,u=mat.uniforms,{x,z}=cam.position;
   const stream=w.stream;
   // Standard mode uses the HDR sky reflection already in the glass shader.
   // Keep the live six-face reflection for explicit full-detail presets.
   if(!stream.hasGlass||r.quality==='low'||r.quality==='balanced'){u.probe.value=0;return}
   if(u.probe.value!==0&&u.probeEye.value.distanceToSquared(cam.position)<15*15)return;
   if(!w.probe){
     const rt=new T.WebGLCubeRenderTarget(192,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
     w.probe=new T.CubeCamera(.11,400,rt);
   }
   const held=[];
   for(const block of [...w.apartments,...w.publicSites]){
     if(!block.high?.root.visible)continue;
     // Keep the near room itself in the reflection; simplify far-away buildings.
     if(block.d<7)continue;
     held.push(block);block.high.root.visible=false;block.low.root.visible=true;
   }
   const need=r.gl.shadowMap.needsUpdate;
   const dome=r.dome.position.clone();
   try{
     r.gl.shadowMap.needsUpdate=false;
     mat.visible=false;
     stream.grove.rebuild(x,z,cam,'low',true);
     w.probe.position.copy(cam.position);
     u.probeEye.value.copy(w.probe.position);
     r.dome.position.copy(cam.position);
     w.probe.update(r.gl,r.scene);
     u.cube.value=w.probe.renderTarget.texture;
     u.probe.value=1;
   }finally{
     for(const block of held){block.high.root.visible=true;block.low.root.visible=false}
     stream.grove.rebuild(x,z,cam,r.quality);
     mat.visible=true;r.gl.shadowMap.needsUpdate=need;r.dome.position.copy(dome);
   }
 };
 // Local x runs along a clockwise OSM edge. +z always points towards the street.
 function facade(w,A,B){
   const L=dist(...A,...B),yaw=Math.atan2(A[1]-B[1],B[0]-A[0]);
   const b=w.builder(A[0],A[1],yaw),c=Math.cos(yaw),s=Math.sin(yaw);
   const p=(x,y,z)=>[A[0]+x*c+z*s,y,A[1]-x*s+z*c];
   const tri=(mat,one,two,three,color)=>{
     const uv=q=>mat==='terrazzo'?[q[0]*.615,q[2]*.787]:[q[0]/.54,q[1]/1.90];
     w.triangle(mat,p(...one),p(...two),p(...three),uv(one),uv(two),uv(three),color);
   };
   return {w,b,p,tri,yaw,L};
 }
 function pane(f,x,bot,z,width,h,rnd,broken){
   const {b,tri}=f, y=bot+h*.5;
   if(!broken){b.plane(x,y,z,width,h,0xffffff,'vitre');return}
   if(rnd()<.42)return;
   const n=3+Math.floor(rnd()*5),depth=.14+rnd()*.59;
   const side=rnd()<.70?1:-1;
   const yy=side>0?bot+h:bot;
   const pts=[];
   for(let j=0;j<=n;j++){
     const a=x-width*.5+width*j/n;
     const h0=h*depth*(.1+.77*rnd()**2+.13*(j===n||j===0));
     pts.push([a,yy-side*h0,z]);
   }
   for(let j=1;j<=n;j++){
     const a=pts[j-1],d=pts[j],c=[a[0],yy,z],b0=[d[0],yy,z];
     tri('vitre',a,d,c,0xffffff);tri('vitre',c,d,b0,0xffffff);
     if(rnd()<.69)b.rod(...a,...d,.0036,0xb7c4c0,'metal',4);
   }
 }
 function recess(f,x,base,z,ww,h,rnd,trim,budget){
   const {b}=f;
   const y=base+h/2;
   const bronze=0x5c4d3e,sill=mixTone(0xbab2a0,0x65594d,rnd()*.45);
   const rear=1.36+rnd()*1.23;
   // Independently lit side/rear faces give real parallax through empty sashes.
   b.box(x,y,z-rear,ww+.14,h+.32,.06,mixTone(0x28251e,0x4e4b45,rnd()),'civicGrime');
   for(const d of [-1,1]){
     b.box(x+d*(ww*.5+.026),y,z-rear/2,.055,h+.32,rear-.025,0x80776b,'civicGrime');
     b.box(x+d*(ww*.5-.036),y,z-.162,.072,h,.105,trim,'wood');
     b.box(x,base+h*(d+1)/2,z-.16,ww,.073,.11,trim,'wood');
     b.box(x,y+d*(h*.5+.073),z-rear/2,ww,.146,rear-.02,0x65594e,'civicGrime');
   }
   b.box(x,base-.034,z-.042,ww+.23,.062,.46,sill,'metal',0,.055);
   b.box(x,base-.067,z+.182,ww+.22,.043,.025,bronze,'rust');
   if(!budget&&rnd()<.59){
     const ofs=(rnd()-.5)*ww*.48;
     b.box(x+ofs,base+h*.72,z-rear+.1,ww*.5,h*.51,.11,0x201e1c,'dark');
     b.box(x+ofs,base+h*.48,z-rear+.1,ww*.56,.052,.23,0x5b4632,'wood');
   }
   const n=ww>1.5?3:2,span=(ww-.071)/n;
   const broken=rnd()<.32,gate=Math.floor(rnd()*n);
   for(let k=0;k<n;k++){
     const center=x+(k-(n-1)*.5)*span,wide=span-.072;
     const opened=!budget&&k===gate&&rnd()<.42;
     const crack=broken||rnd()<.26;
     if(k)b.box(center-span/2,y,z-.19,.063,h-.055,.117,trim,'wood');
     if(opened){
       const a=.43+rnd()*.78,dx=Math.cos(a)*wide*.5,dz=Math.sin(a)*wide*.5;
       const start=center-wide*.5;
       const cx=start+dx;
       for(const d of [-1,1])b.box(cx,y+d*(h/2-.075),z-.147+dz,wide,.049,.048,trim,'wood',-a);
       b.box(cx+dx,y,z-.147+2*dz,.052,h-.088,.056,trim,'wood',-a);
       if(!crack)b.plane(cx,y,z-.145+dz,wide-.02,h-.12,0xffffff,'vitre',-a);
       continue;
     }
     if(k===1&&rnd()<.8){
       b.box(center,base+h*.70,z-.18,span,.06,.10,trim,'wood');
       pane(f,center,base+h*.70+.026,z-.18,wide,h*.30-.068,rnd,rnd()<.30);
       pane(f,center,base+.041,z-.18,wide,h*.70-.069,rnd,crack);
     }else pane(f,center,base+.04,z-.18,wide,h-.08,rnd,crack);
     if(!budget&&rnd()<.43){
       b.box(center+wide*.26,base+.11,z-.112,.09,.024,.041,bronze,'rust');
       b.box(center+wide*.29,base+.17,z-.086,.023,.14,.026,bronze,'rust');
     }
   }
   if(!budget&&rnd()<.32){
     const w=ww*.24;
     b.box(x+ww*.21,y-.03,z-.54,w,h+.025,.081,0x7d7361,'civicMasonry',.21,0,.033);
     for(let j=0;j<5;j++)b.box(x+ww*.21-w*.5+w*j*.21,y-.025,z-.5-j*.011,.024,h,.044,0x9c9081,'civicMasonry',.2,0,.033);
   }
 }
 window.buildLowrise=function(w,a,H){
   const levels=a.levels||2,r=random(a.id),pick=items=>items[Math.floor(r()*items.length)];
   const tint0=pick([0xd4cab3,0xddd8c9,0xcac0ad,0xe1ddce,0xd7d3c7]);
   const plinth=pick([0x806d58,0x65706b,0x726b5f,0x6a7074]);
   const band=pick([0x9b7361,0x776a57,0x8c8772,0x9d9790,0x897972]);
   const frame=pick([0xb4a795,0xa9a090,0xa3a59a,0x92836d,0xb5b7a2]);
   const budget=levels>2||a.points.length>14;
   const low=.56,head=.6,row=(H-low-head)/levels;
   for(const path of [a.points,...(a.holes||[])])for(let i=0;i<path.length;i++){
     const A=path[i],B=path[(i+1)%path.length],f=facade(w,A,B),{L,b}=f;
     if(L<.05)continue;
     b.box(L/2,low/2,-.103,L+.015,low+.02,.379,plinth,'civicGrime');
     b.box(L/2,low+.016,-.052,L+.04,.07,.334,tint(plinth,.79),'stone');
     b.box(L/2,H-head/2+.065,-.076,L+.19,head+.13,.59,0x756651,'civicGrime');
     b.box(L/2,H+.125,-.053,L+.30,.087,.753,0x49453c,'metal');
     b.box(L/2,H-head+.059,.19,L+.22,.085,.19,0x5a4a3e,'rust');
     const nTiles=Math.max(1,Math.round(L/.53));
     for(let j=0;j<nTiles;j++)if(r()>.035)
       b.box((j+.5)*L/nTiles,H-.19,.24,L/nTiles-.009,.468,.055,tint(band,.83+r()*.26),'civicMasonry',0,0,(r()-.5)*.019);
     if(L<=4.7){
       b.box(L*.5,H/2,-.14,L,H,.28,tint0,'civicMasonry');
       if(levels===1&&L>1.5){
         b.box(L*.5,H*.68,.003,L*.49,.48,.06,0x3e382e,'rust');
         for(let j=0;j<6;j++)b.box(L*.5,H*.68-.201+j*.079,.073,L*.49,.047,.107,0x736750,'metal',0,.23);
         b.box(.072,H*.5,.027,.088,H-.48,.08,0x62584d,'rust');
         b.box(L-.035,H*.5,.027,.069,H-.57,.09,0x8e8165,'metal');
       }
       continue;
     }
     const n=Math.max(1,Math.round(L/3.15)),step=L/n,ww=step*(.58+r()*.079);
     for(let k=0;k<levels;k++){
       const y=low+k*row,winH=row*(levels===1?.71:.625),bottom=y+(row-winH)*.52;
       for(let j=0;j<n;j++){
         const x=step*(j+.5),paint=tint(tint0,.87+r()*.19),end=(step-ww)*.5;
         for(const d of [-1,1])b.box(x+d*(ww+end)/2,y+row*.5,-.168,end-.017,row-.018,.34,paint,'civicMasonry');
         b.box(x,(y+bottom)/2,-.168,ww+.014,bottom-y,.34,paint,'civicMasonry');
         b.box(x,(y+row+bottom+winH)/2,-.168,ww+.014,y+row-bottom-winH,.34,paint,'civicMasonry');
         b.box(j*step,y+row*.5,-.062,.056,row,.089,0x73695d,'civicGrime');
         b.box(x,y,-.021,step,.04,.05,0x716659,'civicGrime');
         recess(f,x,bottom,.007,ww,winH,r,tint(frame,.76+r()*.34),budget);
         if(!budget&&r()<.32){
           const u=x+ww*.5+.02;
           b.box(u,bottom-.173,.006,.136,.283,.026,0x775942,'shopBrick',0,0,-.04);
           for(let t=0;t<6;t++)b.box(u+r()*.17-.08,bottom-.131+r()*.22,.018,.056+r()*.06,.047+r()*.06,.014,paint,'civicMasonry',0,0,r()*.58);
         }
         if(!budget&&k===0&&r()<.75){
           for(let p=0;p<4;p++){
             const off=x+ww*(r()-.5),size=.05+r()*.21;
             b.box(off,.135,.18+r()*.58,size,.036,size*.61,0xb7ada0,'cladding',r()*6,r()*.23,.09);
           }
         }
       }
     }
     if(L>8&&r()<.64){
       b.rod(.24,.23,.14,.24,H-.27,.14,.068,0x6e6252,'rust',10);
       for(let y=.6;y<H-.21;y+=1.84)b.rod(.24,y,.14,.24,y+.065,.14,.083,0x514b44,'metal',10);
       b.rod(.24,.26,.14,.24,.14,.44,.071,0x5e493a,'rust',10);
     }
   }
 };
 // Broken exterior veneer and floor fragments use oblique silhouettes, not
 // a second picture closing the shop entrance.
 function cladding(f,from,to,y0,y1,z,r,worn=false){
   const {b,tri}=f,span=to-from,count=Math.max(1,Math.round(span/.34));
   b.box((from+to)/2,(y0+y1)/2,z-.104,span,y1-y0,.19,0xe3cfb8,'shopBrick');
   for(let j=0;j<count;j++){
     const l=from+j*span/count+.006,h=from+(j+1)*span/count-.006;
     const width=h-l,mid=(l+h)*.5;
     const broken=worn?(.17+.49*r()):r()<.14?r()*.53:0;
     const y=y0+(y1-y0)*broken;
     const key=y+(y1-y)*(.45+r()*.08);
     const col=tint(0xeeeadb,.93+r()*.21);
     b.box(mid,(key+y1)/2,z+.015,width,y1-key-.012,.048,col,'cladding');
     if(!broken)b.box(mid,(y+key)/2,z+.017,width,key-y-.011,.043,col,'cladding');
     else{
       let pts=[];
       const N=4+Math.floor(r()*5);
       for(let i=0;i<=N;i++)pts.push([l+i*width/N,y+Math.min(.24,(key-y)*.41)*(r()-.5),z+.04]);
       for(let i=1;i<=N;i++){
         const a=pts[i-1],d=pts[i],c=[a[0],key-.01,z+.04],e=[d[0],key-.01,z+.04];
         tri('cladding',a,d,c,col);tri('cladding',d,e,c,col);
         tri('shopSoffit',a,[d[0],d[1],z-.02],d,0xcac0ad);
         b.rod(...a,...d,.0056,0xc0ad95,'concrete',4);
       }
       if(y-y0>.4&&r()<.7){
         const q=.25+r()*.67;
         b.box(mid,y0+q*.5,z+.197,width*.87,q,.044,0xb7b19c,'cladding',.08,-.28,(r()-.5)*.49);
       }
     }
   }
 }
 function fragments(f,cx,cz,y,r,amount,radius){
   const {b}=f;
   for(let i=0;i<amount;i++){
     const a=r()*Math.PI*2,d=radius*r()**1.67;
     const x=cx+d*Math.cos(a),z=cz+.61*d*Math.sin(a);
     const beam=.035+r()**2*.36,depth=beam*(.27+r()*.62);
     const hh=.021+r()*.031,roll=(r()-.5)*(.2+.42*(1-d/radius));
     const h=y+hh/2+(1-d/radius)*r()*.12;
     b.box(x,h,z,beam,hh,depth,tint(0xdcd1ba,.49+r()*.47),
       r()>.43?'cladding':'civicGrime',a,roll,(r()-.5)*.26);
     if(i%5===0)b.box(x,h+.013,z,.124,.011,.061,0x77594c,'rust',a,.21,.067);
   }
 }
 function rubble(f,x,z,y,w,h,placement){
   // A local, non-flat patch: displace the 64×64 grid directly from the
   // scanned Poly Haven height field. Edges die into the surrounding floor.
   const geo=new T.PlaneGeometry(w,h,64,64);geo.rotateX(-Math.PI/2);
   const p=geo.attributes.position,uv=geo.attributes.uv,mat=f.w.materials.chips;
   if(!mat.userData.heights){
      const el=document.createElement('canvas');el.width=el.height=256;
      const ctx=el.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(mat.userData.height,0,0,256,256);
      mat.userData.heights=ctx.getImageData(0,0,256,256).data;
   }
   const colors=new Float32Array(p.count*3),heights=mat.userData.heights;
   for(let j=0;j<p.count;j++){
     const u=uv.getX(j),v=uv.getY(j);
     const edge=Math.min(1,Math.min(u,v,1-u,1-v)*9);
     const fade=Math.min(1,edge*edge*(2-edge));
     const hv=heights[4*(Math.floor(u*255)+256*Math.floor((1-v)*255))]/255;
     const dx=p.getX(j),dz=p.getZ(j);
     const rim=Math.hypot(u-.5,v-.5)+.086*Math.sin(u*19.2+v*11.3)*Math.cos(v*22.14);
     const margin=clamp((.55-rim)*6+(.5-hv)*.46,0,1);
     const height=y-.029+margin*fade*(.019+hv*.098);
     const q=f.p(x+dx*Math.cos(placement)+dz*Math.sin(placement),height,z-dx*Math.sin(placement)+dz*Math.cos(placement));
     p.setXYZ(j,q[0],q[1]+f.w.field.groundY(q[0],q[2]),q[2]);const t=.48+hv*.56;
     colors.set([t,t*.97,t*.87],3*j);
   }
   geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.computeVertexNormals();
   const mesh=new T.Mesh(geo,mat);
   f.w.bind(mesh,'detail','chips');mesh.castShadow=false;
 }
 function interior(f,m,span,r){
   const {b,tri}=f,d=3.68,z=-d,l=m-span*.5,h=m+span*.5;
   // A shallow, walkable threshold. All deeper space is a closed recess.
   b.box(m,.093,-.57,span+.18,.176,6.43,0x92867a,'civicGrime');
   b.box(m,.063,2.77,span+.24,.12,.43,0xb8a995,'civicGrime');
   b.box(m,3.83,-.96,span+.14,.26,6.11,0xdfd5c7,'shopSoffit');
   const cols=6,rows=6,step=span/cols;
   for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
     const x=l+i*step+.006,a=x+step-.012,t=z+j*1.04+.004,q=t+1.031;
     const y=.191+r()*.005;
     const dark=tint(0x9b9c77,.8+r()*.26),light=tint(0xd9bfa5,.74+r()*.22);
     const A=[x,y,t],B=[x,y,q],C=[a,y,q],D=[a,y,t];
     // The 2013 photograph shows an alternating terrazzo fan.
     if((i+j)%2){
       tri('terrazzo',A,B,C,light);tri('terrazzo',A,C,D,dark);
     }else{
       tri('terrazzo',B,C,D,light);tri('terrazzo',A,B,D,dark);
     }
   }
   for(const side of [-1,1]){
     const xx=m+side*span/2;
     b.box(xx,2.03,-d*.5,.228,3.72,d+.1,0xc2b39c,'shopBrick');
     b.box(xx-side*.117,1.92,-d*.31,.07,3.36,.25,0x75634e,'rust');
     for(let j=0;j<6;j++){
       const off=-d+j*d/6+d/12,cut=j>3?r()*1.45:.12;
       b.box(xx-side*.127,2.032+cut*.5,off,.042,3.52-cut,d/6-.014,0xd1c7b5,'cladding');
     }
     b.box(xx,2.07,.024,.267,3.73,.26,0x9a9880,'rust');
     b.box(xx-side*.08,2.04,.169,.13,3.58,.051,0x6a807d,'metal');
     b.block(xx,.046,.33,.31);
     for(let j=0;j<4;j++){
       const a=-d+1.02+j*1.1;
       b.rod(xx-side*.3,3.678,a,m+.1*side,3.665,a,.032,0x563e31,'rust',6);
       if(r()<.73)b.rod(xx-side*.82,3.66,a,xx-side*.87,3.57-r()*.31,a+.1,.017,0x654636,'rust',6);
     }
   }
   b.box(m,3.48,.10,span+.4,.37,.31,0x6a4130,'rust');
   for(const a of [-1,1])b.box(m,3.473+a*.176,.12,span+.32,.049,.424,0x563a2c,'rust');
   for(let t=0;t<19;t++)b.box(l+.15+t*(span-.3)/18,3.41,.274,.068,.025,.02,0x8e7564,'metal');
   // The closed inner grille, stock shelves and weathered booth are real meshes.
   b.box(m,1.96,z-1.6,span,3.68,.18,0x29251f,'civicGrime');
   b.box(m,.417,z,span,.47,.29,0x748385,'metal');
   b.box(m,3.314,z,span,.67,.29,0x948f82,'civicGrime');
   for(let i=0;i<=8;i++){
     const x=l+span*i/8;
     b.box(x,1.65,z,.085,2.65,.21,0x787462,'metal');
     if(i===8)continue;
     pane(f,x+span/16,.63,z,span/8-.102,2.35,r,r()<.54);
     for(let k=0;k<4;k++)b.box(x+span/16,.82+k*.44,z-1.1,span/8,.077,.59,0x675341,'wood');
   }
   for(let i=0;i<37;i++){
     const x=l+.06+i*(span-.12)/36;
     b.rod(x,.619,z+.142,x+.017,2.988,z+.142,.012,0x67452e,'rust',5);
   }
   for(let i=0;i<12;i++){
     const y=.664+i*.204;
     b.rod(l,y,z+.155,h,y,z+.155,.014,0x573e2f,'rust',5);
   }
   for(const offset of [-1.23,1.23])b.box(m+offset,1.76,z+.168,.065,2.526,.084,0x443832,'rust');
   // Exposed reinforcing grille and piles of broken facing slabs.
   const cx=l+1.21;
   for(let i=0;i<14;i++){
     const tx=cx-1.07+i*.176;
     b.rod(tx,.264,-.897,tx,.279,.69,.012,0x704b36,'rust',6);
   }
   for(let j=0;j<11;j++)b.rod(l+.095,.29,-.89+j*.161,l+2.49,.288,-.89+j*.161,.014,0x66412c,'rust',6);
   rubble(f,l+1.16,-.05,.191,2.28,1.87,.016);
   rubble(f,h-.82,-1.62,.191,1.88,1.62,-.52);
   rubble(f,m+.35,1.86,.191,2.44,1.22,.21);
   fragments(f,l+.66,.13,.225,r,96,.86);fragments(f,h-.34,-.88,.21,r,54,.68);
   for(let j=0;j<17;j++){
     const x=l+.24+r()*.19;
     b.box(x,.42+r()*.16,.23-r()*.95,.075,.36+r()*.57,.21+r()*.23,0xcbc1aa,'cladding',r()*.3,.16,r()*.76);
   }
   for(let j=0;j<39;j++)b.plane(m+(r()-.5)*span,.212,-3.3+r()*5.65,.055+r()*.26,.08+r()*.23,0x8e9e9a,'vitre',r()*6,-Math.PI/2,0);
   b.box(m+1.18,.991,-2.16,1.68,.061,.64,0x896a45,'wood');
   for(const d of [-1,1])b.box(m+1.18+.733*d,.577,-2.16,.045,.822,.59,0x7d603c,'wood');
   b.block(m+1.18,-2.16,1.68,.644);
   b.box(m+1.54,.952,-2.16,.183,.022,.39,0x635043,'rust');
   for(const side of [-1,1])b.plane(m+1.18+side*.733,.209,-2.16,.62,1.44,0x413526,'contact',0,-Math.PI/2);
   const grit=random('fragments below the sheet');
   for(let j=0;j<90;j++){
     const a=grit()*Math.PI*2,t=.27+grit()*1.07,x=m+.34+Math.cos(a)*t,z=1.86+Math.sin(a)*t*.48;
     const size=.023+grit()**2*.121;
     b.box(x,.217+grit()*.014,z,size,.026,size*.72,tint(0xbbab97,.72+grit()*.26),'civicGrime',a,grit()*.21,grit()*.3);
   }
 }
 function shopBay(f,left,right,r){
   const {b}=f,w=right-left,x=(right+left)*.5;
   b.box(x,.236,-.141,w,.47,.37,0x70685a,'civicGrime');
   b.box(x,.517,-.008,w+.06,.115,.51,0xb7a58d,'shopSoffit');
   b.box(x,2.04,-3.11,w,3.81,.16,tint(0x493f32,.79+r()*.42),'shopSoffit');
   b.box(x,.474,-1.63,w,.11,3.22,0x675c49,'civicGrime');
   b.box(x,3.657,-1.63,w,.11,3.22,0x544d42,'shopSoffit');
   b.box(left,2.06,-.091,.167,3.44,.47,0x6c5a51,'rust');
   b.box(left,2.061,.132,.11,3.44,.035,0x889493,'metal');
   b.box(x,2.76,-.024,w,.15,.14,0x898171,'metal');
   b.box(x,3.554,-.024,w,.092,.17,0x6b604b,'rust');
   const count=Math.max(1,Math.round(w/1.26)),step=w/count;
   for(let i=0;i<count;i++){
     const cx=left+(i+.5)*step,open=r()<.42;
     if(i)b.box(cx-step/2,2.055,-.047,.096,3.01,.14,0x7f806f,'metal');
     pane(f,cx,2.83,-.048,step-.118,.72,r,r()<.42);
     pane(f,cx,.582,-.044,step-.109,2.13,r,open);
     if(open&&r()>.55)b.rod(cx-step*.47,.613,.002,cx+step*.45,1.18+r()*1.48,.07,.032,0x6a4932,'rust',5);
     if(r()>.65){
       const ww=step*.34;
       b.box(cx+.1,1.596,-.41,ww,1.93,.061,0x7e7463,'wood',.25,0,.135);
     }
   }
   for(const side of [-1,1]){
     const st=x+side*w*.49;
     b.box(st,2.02,-1.6,.063,3.34,2.91,0x504835,'shopSoffit');
     b.box(st,1.26,-2.068,.077,1.56,.075,0x735636,'rust');
   }
   if(r()<.76){
     for(let j=0;j<4;j++)b.box(x,.722+.391*j,-2.068,w-.061,.08,.56,0x796044,'wood');
   }
   if(r()<.7)fragments(f,left+.12,.41,.075,r,8,.53);
 }
 function shopWing(f,from,to,r,n,broken){
   const {b}=f;
   if(to-from<1.6)return;
   const clips=broken?.69:1.04;
   cladding(f,from,from+clips,.12,3.67,.106,r,broken);
   cladding(f,to-clips,to,.12,3.67,.106,r,!broken);
   const step=(to-from-2*clips)/n;
   for(let j=0;j<n;j++){
     const a=from+clips+step*j;
     if(j===0||j%3===0)cladding(f,a,a+.48,.24,3.62,.062,r,j===0);
     shopBay(f,a+(j%3===0?.479:0),a+step,r);
   }
 }
 window.buildRaduga=function(w,a,H){
   const r=random('raduga-2010'),path=a.points,collision=[];
   w.rainbowBounds=bounds(path);
   for(let i=0;i<path.length;i++){
     const A=path[i],B=path[(i+1)%path.length],f=facade(w,A,B);
     const {L,b,p}=f,m=L/2;
     collision.push(A);
     if(i<9||i===15){
       b.box(m,H/2,-.167,L,H,.326,0xada392,'shopBrick');continue;
     }
     b.box(m,H-.324,-.11,L+.18,.94,.46,0x9b826b,'shopBrick');
     b.box(m,H+.129,.04,L+.3,.133,.74,0x68594d,'metal');
     const n=Math.max(1,Math.round(L/.60)),u=L/n;
     for(let j=0;j<n;j++){
       if(r()>.052)b.box(u*(j+.5),H-.303,.16,u-.013,.696+r()*.02,.072,tint(0xded7c7,.77+r()*.25),'cladding',0,0,(r()-.5)*.013);
       b.box(u*(j+.5),3.657,.37,u-.005,.17,1.029,tint(0xbab9a8,.79+r()*.19),'shopSoffit');
       if(j%5===1)b.box(u*(j+.5),3.578,.43,.079,.091,.891,0x624736,'rust');
     }
     b.box(m,3.779,.865,L+.23,.305,.149,0x8d8377,'shopSoffit');
     b.box(m,3.917,.841,L+.22,.044,.252,0x56493d,'rust');
     // Entrance bay in the long facade facing the square. Opening dimensions
     // are an interpretation; the rear barrier stops the walk in the vestibule.
     if(i===10){
       const span=6.2;
       shopWing(f,0,m-span/2,r,6,true);shopWing(f,m+span/2,L,r,6,false);
       interior(f,m,span,r);
       const left=m-span*.5+.147,right=m+span*.5-.147;
       for(const [x,z] of [[left,.0],[left,-3.433],[right,-3.433],[right,0]]){
         const [wx,_,wz]=p(x,0,z);collision.push([wx,wz]);
       }
       const [x0,_,z0]=p(m,0,0),c=Math.cos(f.yaw),s=Math.sin(f.yaw);
       w.field.register([[left-.17,-3.55],[right+.17,-3.55],[right+.17,2.95],[left-.17,2.95]].map(([u,v])=>{
         const [x,y,z]=p(u,0,v);return [x,z];
       }),'covered');
       // This approach owns only its covered landing. Keep any steps
       // already installed by the other buildings in the shared field.
       const previous=w.field.stepAt?.bind(w.field);
       w.field.stepAt=(x,z)=>{
         const X=c*(x-x0)-s*(z-z0),Z=s*(x-x0)+c*(z-z0);
         return Math.abs(X)<=span*.5&&Z>-3.62&&Z<2.96?(Z>2.65?.081:.157):previous?.(x,z)??0;
       };
       b.label('РАДУГА',m,H+.747,.57,13.07,1.31,0x985938);
       for(let k=0;k<8;k++)b.box(m-6.092+k*1.743,H+.515,.33,.062,1.1,.063,0x745a48,'rust');
       b.box(m,H+.257,.39,13.31,.064,.069,0x4d4034,'rust');
       continue;
     }
     if(i===13){
       // The phone is adjacent to a patch of missing cladding in the
       // photographic reference. Its exact position is not in the map.
       cladding(f,0,3.48,.054,3.76,.126,r,true);
       shopWing(f,3.48,L,r,5,true);
       const [x,_,z]=p(1.33,0,.783);
       if(window.addPhone)window.addPhone(w,x,z,f.yaw-.09,.09);
       rubble(f,1.6,.82,.004,3.2,1.61,.12);
       fragments(f,2.42,.823,.109,r,22,.58);
     }else if(i===12||i===11){
       cladding(f,0,L,.092,3.71,.12,r,i===12);
       b.box(m,.14,.08,L,.29,.28,0x7e7060,'civicGrime');
       if(i===12)fragments(f,L-.86,.83,.08,r,26,.76);
     }else shopWing(f,0,L,r,4,i===14);
   }
   w.field.register(collision,'wall',a.holes);
 };
})();
