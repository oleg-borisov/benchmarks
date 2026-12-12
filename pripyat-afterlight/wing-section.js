/* Two-storey nursery wings. Shared joinery and cladding, not a building template:
 * the site modules supply the real rings, schedules, floors and individual parts.
 * This module consumes neither map IDs nor the city random sequence.
 */
(() => {
 'use strict';
 const {sin,cos,hypot,atan2,abs,min,max}=Math;
 const {frame,noise}=NurseryForm;
 const first=.41,rise=3.386,deck=first+rise,top=7.654;
 const stone=0x9b9486,steel=0x736859,lip=0x615a4d;
 const signs=[-1,1];
 function sides(points){
   return points.map(([x,z],i)=>{
     const [a,b]=points[(i+1)%points.length];
     return {...frame(x,z,atan2(z-b,a-x)),length:hypot(a-x,b-z)};
   });
 }
 function pad(local,bounds){
   const prior=window.cityElevation;
   if(!prior)return;
   const h=prior(local.x,local.z);
   // Smooth over the unsurveyed foundation and immediate aprons only.
   function elevation(x,z){
     const y=prior(x,z);
     if(abs(x-local.x)>71||abs(z-local.z)>71)return y;
     const [a,b]=local.uv(x,z);
     let d=99;
     for(const [u,v,w,l]of bounds)d=min(d,max(abs(a-u)-w*.5,abs(b-v)-l*.5));
     const f=min(1,max(0,(d-2.6)/10.25));
     return h+(y-h)*f*f*(3-2*f);
   }
   elevation.datum=prior.datum;
   window.cityElevation=elevation;
 }
 function coat(m){
   if(m.wingSlip)return;
   // Vertical ceramic slips on brick. Project the whole elevation in metres so
   // individual pieces at a sill, narrow reveals and lintels share the joints.
   const mat=m.wingSlip=m.concrete.clone();
   mat.roughness=.818;
   mat.normalScale?.set(.172,.172);
   mat.customProgramCacheKey=()=>'wing-slip-v1';
   mat.onBeforeCompile=shader=>{
     shader.uniforms.uWingSpall={value:m.plaster.map};
     shader.uniforms.uWingMoss={value:m.stone.map};
     shader.vertexShader='varying vec3 vWing;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
       #include <uv_vertex>
       vec3 wp=(instanceMatrix*vec4(position,1.)).xyz;
       vec3 wx=normalize(instanceMatrix[0].xyz);
       vec3 wz=normalize(instanceMatrix[2].xyz);
       vec2 along=vec2(dot(wp,wx),dot(wp,wz));
       vec2 run=abs(normal.x)>.8?along.yx:along.xy;
       vWing=vec3(run.x,wp.y,run.y);
       vMapUv=(abs(normal.y)>.8?along:vWing.xy)*.587+vec2(.11,.76);
       #ifdef USE_NORMALMAP
         vNormalMapUv=vMapUv;
       #endif
       #ifdef USE_ROUGHNESSMAP
         vRoughnessMapUv=vMapUv;
       #endif
     `);
     shader.fragmentShader='varying vec3 vWing; uniform sampler2D uWingSpall,uWingMoss;\n'+
       shader.fragmentShader.replace('#include <map_fragment>',`
         vec2 gr=vWing.xy/vec2(.158,.242);
         vec2 idx=floor(gr),uvg=fract(gr),edge=min(uvg,1.-uvg);
         vec2 footprint=clamp(fwidth(gr)*.52,.001,.7);
         vec2 coverage=smoothstep(vec2(.019,.013)-footprint,vec2(.019,.013)+footprint,edge);
         float fill=mix(coverage.x*coverage.y,.937,smoothstep(.15,.55,max(footprint.x,footprint.y)));
         vec3 hash3=fract(vec3(idx.xyx+vWing.z*.13)*vec3(.1031,.1030,.0973));
         hash3+=dot(hash3,hash3.yxz+33.33);
         float cell=fract((hash3.x+hash3.y)*hash3.z);
         float raw=texture2D(map,vMapUv).g;
         float scab=texture2D(uWingSpall,vWing.xy*.233+vWing.z*.021).g;
         float trail=texture2D(map,vWing.xy*vec2(.58,.062)+vWing.z*.073).r;
         vec3 moss=texture2D(uWingMoss,vWing.xy*.34).rgb;
         float leak=1.-smoothstep(.049,.193,trail+.08*scab);
         vec3 slip=diffuseColor.rgb*(.821+.216*cell)*clamp(.827+.72*raw+.28*scab,.38,1.22);
         slip*=1.-leak*(.16+.38*smoothstep(5.2,7.81,vWing.y));
         vec3 render=vec3(.145,.121,.092)*(.45+raw*1.65+scab*.71);
         float gone=(1.-smoothstep(.034,.12,scab+.142*raw))*smoothstep(.38,.93,cell);
         vec3 aged=mix(slip,render,gone);
         aged=mix(aged,moss*vec3(1.,1.24,.81),.75*(1.-smoothstep(.34,1.43,vWing.y+.74*trail)));
         diffuseColor.rgb=mix(render*.63,aged,fill);
       `);
   };
 }
 function range(L,n,width=2.21,k=2,border=.25){
   const pitch=(L-2*border)/n;
   return Array.from({length:n},(_,i)=>({x:border+pitch*(i+.5),n:k,width:min(pitch-.31,width)}));
 }
 function glazed(b,x,bottom,head,width,n,seed,out,special){
   const h=head-bottom,cy=.5*(head+bottom);
   const timber=seed%2===0?0xc0b8a9:0xa7a39a;
   const rib=(u,y,l,t,d=-.19)=>b.box(u,y,d,l,t,.098,timber,'wood');
   for(const k of signs){
     rib(x+k*(width*.5-.045),cy,.09,h);
     rib(x,cy+k*(h*.5-.04),width-.16,.08);
   }
   b.box(x,bottom+.009,-.07,width+.079,.041,.396,stone,'metal',0,.084);
   b.box(x,bottom-.022,.126,width+.081,.037,.023,steel,'metal');
   const interval=(width-.137)/n;
   for(let j=1;j<n;j++)rib(x+(j-.5*n)*interval,cy,.078,h-.161);
   for(let i=0;i<n;i++){
     const uid=seed*117+i*13,q=x+(i+.5-.5*n)*interval;
     const hasHeader=special==='split'||(special!=='plain'&&(i%2===1||n===1));
     const highPane=special==='split'?cy+.012:head-.463;
     const floor=bottom+.084,cap=hasHeader?highPane-.045:head-.081;
     const span=interval-.08;
     if(hasHeader){
       rib(q,highPane,span+.022,.079);
       if(noise(uid+.13)>.171){
         b.plane(q,(highPane+head-.041)*.5,-.206,span+.01,head-highPane-.122,0xffffff,'vitre');
         out.panes++;
       }
     }
     if(special==='clear')continue;
     if(noise(uid+1.7)<.094&&special!=='split'){
       const sign=i%2===0?-1:1,theta=sign*(.39+.72*noise(uid+.3));
       const mid=(cap+floor)*.5;
       const cx=q+sign*span*.5*(cos(theta)-1),cz=-.224-sign*span*.5*sin(theta);
       for(const k of signs){
         b.box(cx+k*span*.5*cos(theta),mid,cz-k*span*.5*sin(theta),.044,cap-floor,.048,timber,'wood',theta);
         b.box(cx,mid+k*(cap-floor)*.5,cz,span,.049,.048,timber,'wood',theta);
       }
       if(uid%3){
         b.plane(cx,mid,cz,span-.044,cap-floor-.051,0xffffff,'vitre',theta);out.panes++;
       }
       out.open++;
     }else if(noise(uid+.38)>.412){
       b.plane(q,(cap+floor)*.5,-.202,span+.012,cap-floor+.017,0xffffff,'vitre');out.panes++;
     }
     if(uid%4===0){
       b.box(q+span*.5-.028,floor+.746,-.142,.022,.134,.034,0x443c32,'metal');
       b.box(q+span*.5-.057,floor+.761,-.103,.084,.025,.054,0x837164,'metal');
     }
   }
   out.bays++;
 }
 function passage(b,x,y,cap,width,out){
   const h=cap-y,mid=(cap+y)*.5;
   b.box(x,mid,-.729,width+.01,h+.012,.082,0x1d211e,'dark');
   for(const k of signs){
     b.box(x+k*(width*.5-.037),mid,-.16,.079,h,.172,0x817361,'wood');
     b.box(x+k*(width*.5-.021),mid,-.477,.051,h,.45,lip,'plaster');
   }
   b.box(x,y+.027,-.274,width,.048,.791,stone);
   b.box(x,cap-.05,-.156,width,.10,.176,0x817361,'wood');
   b.box(x,cap-.329,-.17,width-.13,.072,.126,0xafa89b,'wood');
   b.plane(x,cap-.199,-.177,width-.135,.212,0xffffff,'vitre');
   out.exits++;
 }
 // All apertures are cut through the wall; glass is separate from the frame.
 function elevation(out,w,s,row,list,seed,colour,opts={}){
   const y=row?deck:first,end=row?top:deck,L=s.length,b=s.builder(w);
   const face=(l,r,low,high,tint=colour,coat='wingSlip',d=.361,z=0)=>{
     if(high<=low||r<=l)return;
     b.box((l+r)*.5,(low+high)*.5,z-d*.5,r-l,high-low,d,tint,coat);
   };
   if(!row){
     face(-.02,L+.02,-.343,y-.044,0x736d62,'stone',.394);
     face(-.004,L+.004,y-.044,y,lip,'concrete');
   }
   let cursor=0;
   for(const [j,{x,width,n,exit,style,sill,lintel}]of list.entries()){
     const l=x-width/2,r=x+width/2;
     if(l<cursor-.01||r>L+.01)throw Error('Overlapping nursery apertures '+seed);
     const low=y+(exit?0:sill??.766),high=y+(lintel??2.671);
     face(cursor,l,y,end);
     face(l,r,y,low);face(l,r,high,end);
     if(exit)passage(b,x,y,high,width,out);
     else glazed(b,x,low,high,width,n,seed+j*17+row*79,out,style);
     cursor=r;
   }
   face(cursor,L,y,end);
   if(row||opts.ledge){
     b.box(L*.5,end+.017,-.136,L+.06,.084,.424,lip,'stone');
     b.box(L*.5,end+.009,.071,L+.057,.058,.022,0x797065,'metal');
   }
   if(opts.band){
     face(.002,L-.002,y+2.67,y+3.15,0xd4cab9,'wingSlip',.042,.024);
     face(.002,L-.002,y+.458,y+.764,0xb8b2a5,'wingSlip',.041,.019);
     for(const j of [0,L*.5,L]){
       const u=j===0?.139:j===L?L-.139:j;
       face(u-.138,u+.138,y,y+3.156,0xcec6b8,'wingSlip',.052,.035);
     }
   }
   if(opts.drip)b.box(L*.5,end-.022,.009,L,.043,.033,lip,'stone');
   out.runs++;
 }
 function vent(b,x,z,W,H=.38,y=top){
   b.box(x,y+H*.5-.06,z,W,H+.16,.696,0xb9ad96,'plaster');
   const n=max(1,Math.round(W/.28));
   for(let i=0;i<n;i++)b.box(x+(i+.5-.5*n)*W/n,y+H-.124,z+.352,W/n*.62,.121,.028,0x393831,'dark');
   b.box(x,y+H+.062,z,W+.16,.098,.867,0x8e8578,'stone');
 }
 function construct(w,a,make){
   const layer=w.layer,cell=w.cell;
   w.flush();w.layer='detail';w.cell=1e5;coat(w.materials);
   const out={id:a.id,edges:a.points.length,runs:0,bays:0,panes:0,open:0,exits:0};
   make(out);
   w.flush();w.cell=cell;w.layer=layer;
   return out;
 }
 window.NurseryWings={sides,pad,construct,range,elevation,vent,first,rise,deck,top};
})();
