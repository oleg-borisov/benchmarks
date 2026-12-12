/* Three-dimensional components for late two-storey preschools in Pripyat.
 * No global placement, generic fallback or use of the shared random stream.
 * Each named school supplies its own elevations, attachments and evidence.
 */
(() => {
 'use strict';
 const {abs,sin,cos,hypot,atan2,min,max,floor,PI}=Math;
 const H=7.41,step=3.302,base=.394,stone=0x9e9a8f,lead=0x554b41;
 const flip=[-1,1];
 const noise=i=>{const f=sin(i*35.11+79.65)*51784.53;return f-floor(f)};
 function frame(x,z,angle){
   const c=cos(angle),s=sin(angle);
   const p=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
   const uv=(a,b)=>[(a-x)*c-(b-z)*s,(a-x)*s+(b-z)*c];
   return {x,z,angle,p,uv,builder:w=>w.builder(x,z,angle),
     rect:(u,v,width,depth)=>Zone.rect(...p(u,v),width,depth,angle),
     vertex:(u,h,v)=>{const [a,b]=p(u,v);return [a,h,b]}};
 }
 function survey(a){
   if(!a||a.type!=='kindergarten'||a.levels!==2||a.points.length!==28)return null;
   const o=Zone.bounds(a.points);
   const sides=a.points.map(([x,z],i)=>{
     const [u,v]=a.points[(i+1)%a.points.length];
     return {...frame(x,z,atan2(z-v,u-x)),length:hypot(u-x,v-z)};
   });
   return {id:a.id,sides,local:frame(o.x,o.z,sides[0].angle)};
 }
 function gradePad(s){
   const prior=window.cityElevation;
   if(!s||!prior)return;
   const {x,z,uv}=s.local,h=prior(x,z);
   // Limit leveling to the projected cross and wings. The relief grid is a
   // smoothed DEM; this is a construction assumption, not a local survey.
   function elevation(a,b){
     const y=prior(a,b);
     if(abs(x-a)>65||abs(z-b)>65)return y;
     const [u,v]=uv(a,b);
     const d=min(max(abs(u)-22.3,abs(v)-25.2),
       max(abs(u+29.25)-8.55,abs(v-7.7)-5),
       max(abs(u-30)-8.3,abs(v+7.61)-5));
     const f=min(1,max(0,(d-4.8)/10.25));
     return h+(y-h)*f*f*(3-2*f);
   }
   elevation.datum=prior.datum;window.cityElevation=elevation;
 }
 function materials(m){
   if(m.nurseryLime)return;
   m.nurseryLeaf=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
   m.nurserySheet=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,
     map:m.stone.map,roughness:.89,normalMap:m.concrete.normalMap,normalScale:new THREE.Vector2(.29,.29)});
   m.nurserySheet.customProgramCacheKey=()=>'nursery-sheet-1';
   m.nurserySheet.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
       vec3 stains=texture2D(map,vMapUv).rgb;
       diffuseColor.rgb*=clamp(.19+4.4*stains,.181,1.33);
     `);
   };
   const lime=m.nurseryLime=m.concrete.clone();
   lime.roughness=.91;lime.normalScale?.set(.21,.21);
   lime.customProgramCacheKey=()=>'nursery-lime-1';
   lime.onBeforeCompile=shader=>{
     shader.uniforms.uFissures={value:m.plaster.map};
     shader.uniforms.uMoss={value:m.stone.map};
     shader.vertexShader='varying vec3 limeLocal;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
       #include <uv_vertex>
       vec3 obj=(instanceMatrix*vec4(position,1.)).xyz;
       vec3 along=normalize(instanceMatrix[0].xyz);
       vec3 across=normalize(instanceMatrix[2].xyz);
       float u=dot(obj,along),d=dot(obj,across);
       limeLocal=vec3(u,obj.y,d);
       vec2 projected=abs(normal.x)>.8?vec2(d,obj.y):(abs(normal.y)>.8?vec2(u,d):vec2(u,obj.y));
       vMapUv=projected*.72+vec2(.31,.82);
       #ifdef USE_NORMALMAP
         vNormalMapUv=vMapUv;
       #endif
       #ifdef USE_ROUGHNESSMAP
         vRoughnessMapUv=vMapUv;
       #endif
     `);
     shader.fragmentShader='varying vec3 limeLocal;uniform sampler2D uFissures,uMoss;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
       float height=limeLocal.y;
       vec2 xy=limeLocal.xy;
       float fine=texture2D(map,vMapUv).g;
       float washed=texture2D(uFissures,xy*.223+limeLocal.z*.071).g;
       float drip=texture2D(map,xy*vec2(.72,.058)+limeLocal.z*.6).r;
       float cap=1.-smoothstep(.0,2.4,7.44-height);
       float runoff=smoothstep(.03,.175,.21-drip+.08*cap-.089*washed);
       float wet=(1.-smoothstep(.16,1.62,height+drip*1.6-.42));
       vec3 moss=texture2D(uMoss,xy*vec2(.27,.58)).rgb;
       float fissure=1.-smoothstep(.041,.114,washed+.147*fine);
       float shade=clamp(.66+fine*1.06+washed*.48,.30,1.18);
       shade*=(1.-.45*fissure)*(1.-(.182+.41*cap)*runoff);
       vec3 oldPaint=diffuseColor.rgb*shade;
       diffuseColor.rgb=mix(oldPaint,moss*vec3(.96,1.19,.74),min(.68,wet*(.91+drip)));
     `);
   };
 }
 // Transoms and catches are on the mobile frame, not projected on the wall.
 function casement(b,x,low,high,width,n,seed,stats){
   const y=(high+low)*.5,h=high-low;
   const join=seed%2===0?0xb0a99b:0x9d998e;
   const rib=(u,a,g,t,z=-.121)=>b.box(u,a,z,g,t,.084,join,'wood');
   for(const k of flip){
     rib(x+k*(width/2-.039),y,.078,h);
     rib(x,y+k*(h/2-.037),width-.12,.074);
   }
   b.box(x,low+.014,-.015,width+.07,.043,.244,stone,'metal',0,.088);
   b.box(x,low-.005,.104,width+.07,.028,.018,lead,'metal');
   const span=(width-.135)/n;
   for(let j=1;j<n;j++)rib(x+(j-.5*n)*span,y,.072,h-.14);
   for(let j=0;j<n;j++){
     const uid=seed*113+j*7,c=x+(j+.5-n*.5)*span;
     const transom=(j+(seed&1))%2===0;
     const highPane=high-.508,l=low+.093,r=transom?highPane-.047:high-.093;
     if(transom){
       rib(c,highPane,span-.047,.068);
       if(noise(uid+.5)>.18){
         b.plane(c,(highPane+high-.054)*.5,-.137,span-.057,high-highPane-.102,0xffffff,'vitre');
         stats.panes++;
       }
     }
     if(noise(uid+.136)<.145){
       // A sash pivots about a real jamb. Turn inward so no collision is needed
       // outside the footprint even on the first floor.
       const sign=noise(uid+.7)<.5?-1:1,rot=(.41+noise(uid+.1)*.86)*sign;
       const gap=span-.056,hinge=c-sign*gap*.5;
       const centre=hinge+sign*.5*gap*cos(rot),dep=-.172-sign*.5*gap*sin(rot);
       const cy=.5*(l+r);
       for(const k of flip){
         b.box(centre+k*.5*gap*cos(rot),cy,dep-k*.5*gap*sin(rot),.047,r-l,.049,join,'wood',rot);
         b.box(centre,cy+k*.5*(r-l),dep,gap,.05,.049,join,'wood',rot);
       }
       if(uid%3){
         b.plane(centre,cy,dep,gap-.046,r-l-.055,0xffffff,'vitre',rot);stats.panes++;
       }
       stats.openSashes++;
     }else if(noise(uid+.756)>.36){
       b.plane(c,(l+r)*.5,-.133,span-.053,r-l+.033,0xffffff,'vitre');stats.panes++;
     }
     if((uid%4)===1){
       b.box(c+span*.5-.073,l+.76,-.065,.024,.17,.041,lead,'metal');
       b.box(c+span*.5-.09,l+.807,-.024,.059,.034,.076,0x806951,'metal');
     }
   }
   stats.bays++;
 }
 function door(b,x,y,top,width,upper,stats){
   const h=top-y,c=(top+y)*.5;
   b.box(x,c,-.311,width-.036,h-.026,.055,0x242723,'dark');
   for(const s of flip)b.box(x+s*(width*.5-.056),c,-.177,.102,h,.217,0x837665,'wood');
   b.box(x,top-.061,-.174,width,.11,.203,lead,'wood');
   b.box(x,top-.44,-.16,width-.073,.076,.146,0x9e9589,'wood');
   b.plane(x,top-.254,-.138,width-.118,.318,0xffffff,'vitre');
   b.box(x,y+.017,-.008,width+.07,.036,.328,stone,'concrete');
   if(!upper){
     b.box(x+.242,y+.287,-.193,width*.48,.546,.069,0x6f6954,'wood',0,.011,-.104);
     b.box(x-.28,y+1.062,-.173,.071,2.04,.061,0x927c66,'wood',-.056,0,.079);
   }
   stats.exits++;
 }
 function envelope(w,a,spec,preset){
   const out={id:a.id,edges:0,bays:0,panes:0,openSashes:0,exits:0};
   const layer=w.layer,cell=w.cell;w.flush();w.layer='detail';w.cell=1e5;
   materials(w.materials);
   w.field.register(a.points,'wall',a.holes);
   w.parcel(a.points,H-.201,'road',0x716b5e,4.26);
   const inside=spec.local.builder(w);
   // Dark circulation spines, slabs and partial cross walls visible through
   // the broken glazing. No walkable rooms or claimed historic floor plan.
   for(const [x,z,width,depth] of [[0,1.5,35,11.3],[-16.47,.38,8.52,49],
      [16.59,.18,7.5,48.65],[-29.01,7.74,16.76,8.8],[29.24,-7.65,17.1,9.12]]){
     for(const y of [base-.1,base+step-.1,7.016])
       inside.box(x,y,z,width,.204,depth,0x625e54,'plaster');
   }
   for(const [x,z,width,depth] of [[0,1.51,30.2,.111],[-16.82,.38,.153,48.3],
     [16.04,.175,.128,48.5],[-26.18,7.72,17.1,.183],[27.5,-7.67,18.42,.19]]){
     inside.box(x,3.664,z,width,6.70,depth,0x564f42,'plaster');
   }
   for(const [x,z] of [[-16.35,-14.53],[-16.35,1.22],[-16.35,13.07],
     [16.54,10.64],[16.63,-14.05],[16.53,-2.14]]){
     inside.box(x,3.67,z,7.69,6.58,.148,0x45473c,'plaster');
   }
   for(let i=0;i<spec.sides.length;i++){
     const site=spec.sides[i],b=site.builder(w),L=site.length;
     const face=(x0,x1,y0,y1,color,skin='nurseryLime',D=.351)=>{
       if(x1<=x0||y1<=y0)return;
       b.box((x0+x1)/2,(y0+y1)/2,-D*.5,x1-x0,y1-y0,D,color,skin);
     };
     const color=(i+preset.seed)%3===1?preset.mid:preset.pale;
     face(-.02,L+.02,-.41,base-.034,0x655f53,'stone',.38);
     face(-.012,L+.012,base-.034,base,lead,'concrete',.34);
     for(const row of [0,1]){
       const y=base+row*step,top=y+2.67,head=y+step;
       const scheme=preset.row(i,row,L);
       let cursor=0;
       for(const [j,{x,width,n,exit}] of scheme.entries()){
         const l=x-width/2,r=x+width/2,low=y+(exit?0:.683);
         if(l<cursor-.01||r>L+.01)throw Error('Overlapping nursery bays: '+a.id+' / '+i);
         face(cursor,l,y,top,color);
         face(l,r,y,low,color);
         if(exit)door(b,x,y,top,width,row,out);
         else casement(b,x,low,top,width,n,i*89+j*17+row*427+preset.seed,out);
         cursor=r;
       }
       face(cursor,L,y,top,color);
       face(0,L,top,head-.027,color);
       face(0,L,head-.027,head,0x695f51,'stone',.325);
       // Flush of old mastic and occasional open seams at the precast ends.
       if(!scheme.length){
         for(let m=0;m<2;m++)b.box(L*.5,y+.93+m*1.23,.003,L,.023,.013,0x8e8477,'stone');
       }
       for(let j=0;j<L/3.44;j++){
         const u=(j+.27)*3.35;
         if(u>L-.15)continue;
         b.box(u,head-.31,.001,.012,.567,.016,0x968a7e,'stone');
       }
     }
     face(-.009,L+.009,base+2*step,H,preset.rim);
     b.box(L*.5,H+.037,-.136,L+.089,.086,.416,0x5d584d,'stone');
     b.box(L*.5,H+.003,.074,L+.09,.052,.025,0x747067,'metal');
     out.edges++;
   }
   for(const [x,z,wid] of preset.vents){
     inside.box(x,7.556,z,wid,.827,.871,0xa69c87,'plaster');
     for(let i=0;i<4;i++)inside.box(x+(i-1.5)*wid*.216,7.85,z+.446,wid*.127,.163,.034,0x443b33,'dark');
     inside.box(x,8.018,z,wid+.238,.139,1.058,0x645d51,'stone');
   }
   preset.extra(w,spec,out);
   w.flush();w.cell=cell;w.layer=layer;
   return out;
 }
 function bank(L,count,n=2,border=.24,ratio=.83){
   const pitch=(L-2*border)/count;
   return Array.from({length:count},(_,j)=>({x:border+pitch*(j+.5),n,width:Math.min(pitch*ratio,n*1.22)}));
 }
 function tri(w,mat,f,a,b,c,k){
   w.triangle(mat,f.vertex(...a),f.vertex(...b),f.vertex(...c),
     [a[0]*.78,a[1]*.77+a[2]*.74],[b[0]*.78,b[1]*.77+b[2]*.74],[c[0]*.78,c[1]*.77+c[2]*.74],k);
 }
 window.NurseryForm={survey,frame,gradePad,envelope,bank,tri,noise,base,step};
})();
