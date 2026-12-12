/* Nursery no. 2 "Ivushka", w84141730 inside w776620966.
 * Historic elevations, 1976 and 1980 or later, in an abandoned condition.
 * One local failure reconstructed from an undated view published in 2021.
 * See tools/IVUSHKA.md. No date of collapse or series designation asserted.
 */
(() => {
 'use strict';
 const {PI,hypot,sin,cos,min,max,abs}=Math;
 const {frame,noise}=NurseryForm;
 const {sides,pad,construct,range,vent,first,rise,deck,top}=NurseryWings;
 const id='w84141730',a=PRIPYAT_MAP.buildings.find(o=>o.id===id);
 if(!a||a.levels!==2||a.points.length!==20)return;
 const edge=sides(a.points),F=edge[0],N=edge[16];
 const local={...F,x:F.p(34,-1)[0],z:F.p(34,-1)[1]};
 pad(local,[[34,-9.6,70,21.2],[34,-24.4,42.4,14],[45,11.8,25.9,17.1]]);
 const tile=0xd6cbb2,biscuit=0xc6b89a,peach=0xc09360,amber=0xa39373;
 const iron=0x794832,steel=0x665747,frameBlue=0x6a807f,sky=0x74939b;
 const pair=[-1,1],wings=[0,4,8,12,16];
 function materials(m){
   if(m.ivushkaWall)return;
   m.ivushkaLeaf=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true});
   m.ivushkaSheet=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,vertexColors:true,
     map:m.concrete.map,normalMap:m.concrete.normalMap,normalScale:new THREE.Vector2(.29,.29),roughness:.913});
   m.ivushkaSheet.customProgramCacheKey=()=>'ivushka-sheet-1';
   m.ivushkaSheet.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
       vec3 sheet=texture2D(map,vMapUv).rgb;
       diffuseColor.rgb*=clamp(.268+3.46*sheet,.2,1.35);
     `);
   };
   const mat=m.ivushkaWall=m.concrete.clone();
   mat.roughness=.827;mat.normalScale?.set(.184,.184);
   mat.customProgramCacheKey=()=>'ivushka-faced-brick-1';
   mat.onBeforeCompile=shader=>{
     shader.uniforms.uIvushkaSalt={value:m.plaster.map};
     shader.uniforms.uIvushkaMoss={value:m.stone.map};
     shader.vertexShader='varying vec3 vIvushka;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
       #include <uv_vertex>
       vec3 worldPos=(instanceMatrix*vec4(position,1.)).xyz;
       vec3 axis=normalize(instanceMatrix[0].xyz);
       vec3 depthAxis=normalize(instanceMatrix[2].xyz);
       vec2 along=vec2(dot(worldPos,axis),dot(worldPos,depthAxis));
       vec2 ux=abs(normal.x)>.8?along.yx:along.xy;
       vIvushka=vec3(ux.x,worldPos.y,ux.y);
       vMapUv=(abs(normal.y)>.8?along:vIvushka.xy)*.482+vec2(.457,.721);
       #ifdef USE_NORMALMAP
         vNormalMapUv=vMapUv;
       #endif
       #ifdef USE_ROUGHNESSMAP
         vRoughnessMapUv=vMapUv;
       #endif
     `);
     shader.fragmentShader='varying vec3 vIvushka;uniform sampler2D uIvushkaSalt,uIvushkaMoss;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
       vec2 grid=vIvushka.xy/vec2(.246,.149);
       vec2 fr=fract(grid);
       vec2 deriv=clamp(fwidth(grid)*.5,.001,.7);
       vec2 d=min(1.-fr,fr);
       vec2 cover=smoothstep(vec2(.011,.018)-deriv,vec2(.011,.018)+deriv,d);
       float clay=mix(cover.x*cover.y,.934,smoothstep(.15,.55,max(deriv.x,deriv.y)));
       vec3 h3=fract((floor(grid).xyx+vIvushka.z*.177)*vec3(.1031,.1030,.0973));
       h3+=dot(h3,h3.yxz+33.33);
       float idx=fract((h3.x+h3.y)*h3.z);
       float hue=texture2D(map,vMapUv).r;
       float loss=texture2D(uIvushkaSalt,vIvushka.xy*.317+vIvushka.z*.167).r;
       float wash=texture2D(map,vIvushka.xy*vec2(.739,.071)+vIvushka.z*.17).g;
       float leak=1.-smoothstep(.055,.175,wash+loss*.096);
       vec3 glaze=diffuseColor.rgb*(.794+.195*idx)*clamp(.816+hue*.749+loss*.351,.411,1.114);
       glaze*=1.-leak*(.161+.391*smoothstep(5.41,7.73,vIvushka.y));
       vec3 salt=vec3(.497,.281,.164)*(.378+hue+.49*loss);
       float scar=(1.-smoothstep(.061,.154,loss+.203*hue))*smoothstep(.23,.71,idx);
       vec3 fired=mix(glaze,salt,scar);
       vec3 moss=texture2D(uIvushkaMoss,vIvushka.xy*.341).rgb;
       float wet=1.-smoothstep(.16,1.71,vIvushka.y+.746*wash);
       fired=mix(fired,moss*vec3(1.,1.16,.71),.61*wet);
       diffuseColor.rgb=mix(vec3(.091,.077,.052)*(.58+loss),fired,clay);
     `);
   };
 }
 // Five diamond crosses above each row of tall lights. The five-by-five
 // units are individual relief tiles with a pale centre and darker arms.
 function frieze(b,x,L,out,seed){
   const dx=L/25,dy=.156;
   b.box(x,7.075,.016,L,.795,.041,0x806f60,'stone');
   for(let j=0;j<5;j++)for(let i=0;i<25;i++){
     const n=seed*117+i+j*41,r=noise(n);
     const a=abs(i%5-2),t=abs(j-2);
     if(r<.033||(seed===16&&i>=10&&i<17))continue;
     const dark=a+t===1;
     const shade=dark?(r>.55?0x493a2b:0x564633):(a+t===2?0xa78c65:r>.57?0xd9cfaf:0xc9bb99);
     b.box(x+(i-12)*dx,7.075+(j-2)*dy,.052+.006*r,dx-.008,dy-.007,.044,shade,'concrete');
     out.frieze++;
   }
 }
 // The broad blue-painted group-room windows in the 1976 photograph have
 // their own split lights, two transoms and low centre rails.
 function lights(b,x,low,high,width,n,key,out){
   const cy=(low+high)*.5,h=high-low;
   const join=key%2?frameBlue:sky;
   const timber=(u,y,l,t,d=-.171)=>b.box(u,y,d,l,t,.098,join,'wood');
   for(const k of pair){
     timber(x+k*(width*.5-.043),cy,.086,h);
     timber(x,cy+k*(h*.5-.041),width-.12,.082);
   }
   const pitch=(width-.131)/n;
   for(let j=1;j<n;j++)
     timber(x+(j-.5*n)*pitch,cy,.078,h-.116);
   for(let j=0;j<n;j++){
     const u=x+(j+.5-.5*n)*pitch,uid=key*133+j*11;
     const transom=n===5?(j===1||j===3):j%2===0;
     const centre=n===5&&j===2;
     const bottom=low+(centre?.351:.084),cap=high-(transom?.464:.074),span=pitch-.077;
     if(centre)timber(u,bottom-.039,pitch-.069,.074);
     if(transom){
       timber(u,cap+.034,pitch-.052,.074);
       if(noise(uid+.5)>.219){
         b.plane(u,(cap+high)*.5,-.177,span,high-cap-.151,0xffffff,'vitre');
         out.panes++;
       }
     }
     if(noise(uid+.761)<.132){
       const k=j%2?1:-1,theta=k*(.491+.662*noise(uid+.313));
       const mid=(cap+bottom)*.5,tx=u+k*span*.5*(cos(theta)-1),tz=-.217-k*span*.5*sin(theta);
       for(const s of pair){
         b.box(tx+s*span*.5*cos(theta),mid,tz-s*span*.5*sin(theta),.045,cap-bottom,.044,join,'wood',theta);
         b.box(tx,mid+s*(cap-bottom)*.5,tz,span,.044,.047,join,'wood',theta);
       }
       if(uid%3===0){b.plane(tx,mid,tz,span-.071,cap-bottom-.056,0xffffff,'vitre',theta);out.panes++;}
       out.open++;
     }else if(noise(uid+.501)>.449){
       b.plane(u,(cap+bottom)*.5,-.178,span+.007,cap-bottom+.011,0xffffff,'vitre');out.panes++;
     }
     if(n===5&&j%2===1){
       b.box(u+span*.5-.027,low+.774,-.106,.02,.146,.039,0x493929,'metal');
       b.box(u+span*.5-.063,low+.81,-.079,.089,.024,.044,steel,'metal');
     }
   }
   b.box(x,low+.008,-.061,width+.065,.041,.396,0xb0a38e,'metal',0,.09);
   b.box(x,low-.027,.142,width+.064,.035,.02,steel,'rust');
   out.bays++;
 }
 function schedule(i,row,L){
   if(wings.includes(i))return [L*.252,L*.748].map(x=>({x,width:L*.414,n:5}));
   if(i===9||i===19)return [7.132,10.104,13.139,16.066].map(x=>({x:i===9?x:L-x,width:1.877,n:2})).sort((a,b)=>a.x-b.x);
   if([1,3,5,7].includes(i)){
     const q=range(L,4,1.954,2,.809);
     if(i===3||i===7)q[0]={x:1.46,width:1.276,exit:true};
     if(i===1||i===5)q[3]={x:L-1.42,width:1.167,n:1};
     return q;
   }
   if(i===10||i===18)return range(L,3,2.4,2,.73);
   if(i===14)return range(L,6,1.972);
   if(i===2||i===6)return range(L,5,2.171);
   return range(L,4,1.912,2,.696);
 }
 function facade(w,out,i){
   const f=edge[i],b=f.builder(w),L=f.length;
   const wall=(l,r,a,h,col=tile,m='ivushkaWall',d=.364)=>{
     if(r<=l||h<=a)return;
     b.box((l+r)*.5,(a+h)*.5,-d*.5,r-l,h-a,d,col,m);
   };
   const wing=wings.includes(i),colour=wing?tile:([2,6,14].includes(i)?biscuit:0xcbbea5);
   wall(-.013,L+.013,-.273,first,0x61594c,'stone',.394);
   wall(-.017,L+.013,first-.033,first,0x938776,'concrete',.413);
   for(const row of [0,1]){
     const y=row?deck:first,end=row?top:deck;
     const holes=schedule(i,row,L);
     let last=0;
     for(const [j,{x,width,n,exit}]of holes.entries()){
       const l=x-width*.5,r=x+width*.5;
       if(l<last-.001||r>L+.01)throw Error('Ivushka overlapping apertures '+i);
       const low=y+(exit?0:wing?.686:.771),high=y+(wing?2.798:2.635);
       wall(last,l,y,end,colour);wall(l,r,y,low,wing&&!row?0xb7a088:colour);wall(l,r,high,end,colour);
       if(exit){
         b.box(x,y+1.251,-.493,width,2.617,.119,0x20201a,'dark');
         for(const s of pair)b.box(x+s*(width*.5-.04),y+1.31,-.183,.08,2.62,.175,frameBlue,'wood');
         b.box(x,y+2.301,-.161,width-.095,.086,.129,frameBlue,'wood');
         b.plane(x,y+2.471,-.176,width-.113,.239,0xffffff,'vitre');
         b.box(x+.331,y+.559,-.281,.415,1.031,.076,sky,'wood',.062,0,-.031);
         out.exits++;
       }else lights(b,x,low,high,width,n,831*i+j*13+row*107,out);
       if(wing&&row)frieze(b,x,L*.466,out,10*i+j);
       last=r;
     }
     wall(last,L,y,end,colour);
     if(wing){
       for(const u of [.159,L*.5,L-.159])b.box(u,(y+end)*.5,.025,.303,end-y,.095,tile,'ivushkaWall');
     }
   }
   b.box(L*.5,top+.036,-.149,L+.067,.11,.43,grayTint(i),'stone');
   b.box(L*.5,top,.075,L+.091,.058,.022,0x736855,'metal');
   out.runs++;
 }
 function grayTint(i){return i%2?0x797065:0x63594b}
 // The relief can be read as a trunk, a long low base and reaching branches;
 // precise figurative imagery and colours are not recoverable from the views.
 function treePanel(w,out){
   const b=edge[9].builder(w),W=3.665,H=2.816,x=3.093,y=3.549;
   const knots=[[[.106,.116],[.172,.293],[.163,.594],[.143,.909]],
     [[.16,.362],[.307,.538],[.543,.705],[.751,.797],[.924,.831]],
     [[.168,.534],[.248,.708],[.363,.827],[.443,.896]],
     [[.357,.577],[.436,.723],[.673,.871]],
     [[.564,.711],[.652,.624],[.836,.635]],
     [[.433,.67],[.52,.823],[.645,.927]]];
   const dist=(u,v,[x0,y0],[x1,y1])=>{
     const dx=x1-x0,dy=y1-y0,t=min(1,max(0,((u-x0)*dx+(v-y0)*dy)/(dx*dx+dy*dy)));
     return hypot(x0+t*dx-u,y0+t*dy-v);
   };
   b.box(x,y+H*.5,.014,W+.019,H+.021,.052,0xa89b80,'plaster');
   for(let i=0;i<45;i++)for(let j=0;j<37;j++){
     const u=(i+.5)/45,v=(j+.5)/37,q=noise(492*i+j);
     if(q<.032||(u>.793&&v>.926-.277*noise(j+.347*i)))continue;
     let k=q>.68?0xd4c4a4:0xc9b994;
     if(((u-.442)/.434)**2+((v-.113)/.072)**2<1)k=0x776047;
     for(const [n,list]of knots.entries())for(let m=1;m<list.length;m++){
       if(dist(u,v,list[m-1],list[m])<(n===0?.025+.039*(1-v):n===1?.022:.014))
         k=q>.697?0x5d4c38:0x66573e;
     }
     if((((u-.629)/.172)**2+((v-.182)/.084)**2<1))k=0x797347;
     b.box(x+W*(u-.5),y+H*v,.049+q*.004,W/45-.003,H/37-.003,.031,k,'concrete',0,0,(q-.5)*.021);
     out.chips++;
   }
   for(let i=0;i<4;i++){
     const x=5.769+3.531*i;
     b.box(x,.639,.004,.499,.227,.048,0x332c28,'dark');
     for(let j=0;j<7;j++)b.box(x+(j-3)*.061,.638,.04,.021,.194,.027,steel,'rust');
   }
 }

 function stair(w,f,out,stairs){
   const b=f.builder(w),entry=.454,start=2.455,L=5.28,riseN=20,front=1.491;
   const H=deck,pitch=L/riseN;
   // An exterior approach to the upper landing. The interior corridor
   // remains closed. Both stringers, open rises, nosings and rails are solids.
   b.box((entry+start)*.5,H-.113,front*.5,start-entry,.226,front,0x928571,'stone');
   b.box((entry+start)*.5,H-.22,front-.046,start-entry+.021,.129,.125,iron,'rust');
   for(let j=0;j<riseN;j++){
     const x=start+(j+.5)*pitch,y=H*(riseN-j)/riseN;
     b.box(x,y-.054,.805,pitch+.015,.108,1.336,0x9c9788,'concrete');
     b.box(x+pitch*.5,y-.027,.805,.034,.054,1.37,0x705e49,'rust');
   }
   for(const v of [.176,1.438]){
     b.box(start+L*.5,H*.5-.124,v,hypot(H,L)+.091,.175,.094,0x6e513d,'rust',0,0,-Math.atan2(H,L));
     for(let i=0;i<6;i++){
       const x=start+i*L/5;
       b.rod(x,H*(1-i/5)-.044,v,x,H*(1-i/5)+.929,v,.025,0x8c8270,'metal',8);
     }
     for(const h of [.487,.924])b.rod(start,H+h,v,start+L,h,v,.026,iron,'rust',8);
   }
   for(const [x,v]of [[entry,.098],[entry,front],[start,front]]){
     b.rod(x,H-.056,v,x,H+.948,v,.026,0x8a8773,'metal',8);
   }
   for(const h of [.461,.938]){
     b.rod(entry,H+h,.042,entry,H+h,front,.024,iron,'rust',8);
     b.rod(entry,H+h,front,start,H+h,front,.024,iron,'rust',8);
   }
   // The step strip cannot be entered sideways through the railing.
   b.block((entry+start+L)*.5,1.477,start+L-entry,.083);
   b.block(entry,front/2,.081,front);
   w.field.register(f.rect((entry+start+L)*.5,front/2,start+L-entry,front),'covered');
   stairs.push({f,entry,start,L,H,pitch,riseN,front});
   out.stairs++;
 }
 function brokenWing(w,out){
   const b=N.builder(w),W=N.length;
   // Opened roof, tilted ribbed concrete, a reddish brick pier, birches,
   // fluorescent fitting and caught bed rails. Placement on this return and
   // the amount missing are hypotheses; there is no surveyed collapse plan.
   b.box(W*.5,.072,-.194,W,.819,.421,0x686257,'stone');
   for(const side of pair){
     const x=side<0?1.336:W-1.339;
     b.box(x,3.911,-.191,2.658,7.391,.387,biscuit,'ivushkaWall');
     b.box(x,7.666,-.139,2.648,.103,.461,0x786954,'stone');
   }
   const brick=(u,y,v,wide,d,n)=>{
     const q=noise(n);
     b.box(u,y,v,wide,.088,d,q>.761?0xb67456:q>.36?0xb8936f:0x9a6f53,'concrete',
       (q-.5)*.084,0,(noise(n+4.51)-.5)*.079);
     out.bricks++;
   };
   for(const sign of pair){
     for(let j=0;j<74;j++){
       const y=.432+j*.096,fuzz=noise(j+sign*.406);
       const n=1+Math.floor((sign<0?1.64:2.544)*fuzz+.8-.84*sin(j*.237));
       for(let i=0;i<n;i++){
         const x=sign<0?2.739+.23*i:W-2.739-.23*i;
         brick(x,y,-.211,.246,.343+.106*noise(i*3+j),j*151+71*i+sign);
       }
     }
   }
   b.box(W*.5,3.8,-5.51,7.633,7.51,.19,0x39362b,'plaster');
   for(const sign of pair){
     b.box(W*.5+3.626*sign,3.716,-2.636,.191,7.316,5.325,0x72604c,'plaster');
   }
   b.box(6.218,1.549,-5.112,6.771,2.846,.274,0x936444,'brick');
   b.box(5.58,4.876,-5.187,2.472,4.135,.19,0x1d1b16,'dark');
   for(const [x,wid]of [[3.581,1.412],[7.948,2.613]]){
     b.box(x,5.161,-5.029,wid,4.126,.31,0xb08a6b,'brick');
   }
   for(const x of [4.316,5.548,6.701])b.box(x,4.908,-4.915,.087,3.424,.129,0x97866e,'wood',0,0,.033);
   b.box(5.592,5.825,-4.908,2.337,.085,.112,0xa29275,'wood',0,0,-.021);
   b.box(5.631,6.708,-4.799,3.119,.299,.691,0x796954,'stone',0,0,.024);
   function brokenSlab(x,y,z,run,H,D,lean){
     const t=Math.atan2(H,run),L=hypot(H,run);
     b.box(x,y,z,L,.263,D,0x77705e,'stone',0,lean,t);
     for(const side of [-.429,0,.429]){
       b.box(x+.122*sin(t),y-.122*cos(t),z+D*side,L-.042,.211,.176,0x635f4e,'stone',0,lean,t);
     }
     for(let j=0;j<24;j++){
       const u=(j/23-.5)*L,d=.021+.097*noise(j*5.11+y);
       b.box(x+u*cos(t),y+u*sin(t)+.037,z+D*.497,L/23+.019,.124+noise(j+.882)*.161,d,
         j%3?0x746e5f:0x907c67,'concrete',.07*j,lean,t+.35*(noise(99+j)-.5));
     }
     out.slabs++;
   }
   brokenSlab(6.46,2.956,-2.078,6.392,3.885,2.682,.041);
   brokenSlab(6.007,1.538,-3.288,5.259,1.337,1.724,-.095);
   brokenSlab(3.43,6.992,-1.628,1.772,-.261,2.722,-.019);
   b.box(3.444,6.523,-.942,.291,.132,1.638,0xa6a090,'metal',.12,0,-.071);
   for(const s of [-1,1])b.rod(3.44+s*.072,6.431,-1.651,3.44+s*.072,6.431,-.184,.032,0xd4c6a9,'plain',8);
   for(let j=0;j<11;j++){
     const x=3.538+noise(j+.4)*4.473;
     b.rod(x,5.881+.583*noise(j+.32),-1.992,x+1.516,4.697+.861*noise(j+.6),-.914,.013,iron,'rust',5);
   }
   // Thin blue enamel steel frames with red-edged corners caught in rubble.
   for(const x of [5.084,6.933]){
     b.box(x,.821,-1.239,.721,.589,.079,0x54716e,'metal',-.126,0,.012);
     for(const s of pair){
       b.box(x+s*.382,.839,-1.244,.041,1.054,.043,0x8d3e2d,'rust',-.126);
       b.box(x,.818+s*.312,-1.244,.788,.056,.067,0x7d4237,'metal');
     }
     for(let j=0;j<7;j++)b.box(x+(j-3)*.116,.49,-1.187,.021,.411,.022,0x7d8f81,'metal');
   }
   for(let j=0;j<113;j++){
     const x=2.711+noise(j*.371)*6.994,z=-.11-noise(j*2.7)*1.272;
     const h=.269+.41*noise(j+.787)+.525*max(0,1-abs(x-3.59));
     b.box(x,h,z,.089+.24*noise(j+.67),.124+noise(j+.43)*.182,.271,
       j%2?0xa58060:0x766857,'stone',j*2.61,j*.563,j*.54);
   }
   for(const [i,[x,z]]of [[4.83,-3.874],[6.282,-4.09]].entries()){
     let last=[x,.13,z];
     for(let j=1;j<=6;j++){
       const next=[x+.116*sin(j*.72+i)+.075*j,1.505*j,z+.143*cos(j*.39+i)];
       b.rod(...last,...next,.133-j*.01,0xc1bcb0,'wood',8);
       for(let k=0;k<4;k++){
         const q=k/4,u=next[0]*q+last[0]*(1-q),v=next[2]*q+last[2]*(1-q);
         b.box(u+.046*sin(j*k),last[1]+q*1.471,v+.137-j*.011,.086,.027,.039,0x574b3e,'wood',0,0,.177*k);
       }
       if(j>=4){
         const sign=j%2?1:-1;
         b.rod(...next,next[0]+1.66*sign,next[1]+1.255,next[2]+.815,.039,0x6d6456,'wood',6);
       }
       last=next;
     }
   }
   out.runs++;
 }
 function inside(w){
   const b=F.builder(w);
   for(const [x,z,width,depth]of [[34.2,-15.99,66.54,.169],[6.21,-7.12,.147,13.686],
     [34.89,-7.733,.161,14.01],[62.205,-6.431,.152,12.422],[48.16,-23.53,.152,13.36],
     [20.11,-19.165,.156,6.211]]){
     b.box(x,deck,z,width,2*rise,depth,0x645e51,'plaster');
   }
   for(const [x,z,width,depth] of [[6.4,-7.2,11.8,13.39],[34.5,-7.4,11.525,13.8],
       [62.5,-8.245,10.8,15.752],[35.8,-15.741,59.87,5.009],[48.36,-23.728,11.119,13.438]]){
     for(const r of [0,1])b.box(x,deck+rise*r-.179,z,width,.241,depth,0x665f50,'plaster');
   }
   for(const [x,z,size]of [[9.717,-8.44,1.099],[29.882,-10.711,1.233],[59.105,-8.127,1.301],
       [61.476,-11.06,1.084],[22.638,-20.71,1.202],[49.14,-23.051,1.053]])vent(b,x,z,size,.454);
   for(const [x,z]of [[7.136,-7.11],[34.165,-6.644],[61.024,-8.215]]){
     b.rod(x,top-.229,z,x,top+3.73,z,.025,0x665242,'rust',6);
     for(const h of [2.354,3.71])b.rod(x-1.029,top+h,z-.22,x+1.043,top+h,z+.22,.014,steel,'metal',6);
   }
 }
 window.buildIvushka=(w,site)=>{
   if(site.id!==id||site.points.length!==20||site.levels!==2)return false;
   w.ivushkaAudit=construct(w,site,out=>{
     materials(w.materials);
     Object.assign(out,{frieze:0,chips:0,slabs:0,stairs:0,bricks:0});
     w.field.register(site.points,'wall',site.holes);
     w.parcel(site.points,first,'road',0x6f6552,3.37);
     const upper=[...site.points.slice(0,17),N.p(2.641,0),N.p(2.641,-4.644),
       N.p(4.139,-5.155),N.p(7.856,-5.26),N.p(9.667,-5.192),N.p(9.667,0),...site.points.slice(17)];
     w.parcel(upper,deck-.119,'road',0x665d4b,3.79);
     w.parcel(upper,top-.127,'road',0x72695f,4.28);
     for(let i=0;i<edge.length;i++)if(i!==16)facade(w,out,i);
     brokenWing(w,out);inside(w);treePanel(w,out);
     const stairs=[];
     for(const i of [3,7])stair(w,edge[i],out,stairs);
     const previous=w.field.stepAt?.bind(w.field);
     w.field.stepAt=(x,z)=>{
       if(x>399&&x<468&&z>237&&z<310){
         for(const {f,entry,start,L,H,pitch,riseN,front}of stairs){
           const [u,v]=f.uv(x,z);
           if(u<entry||u>=start+L||v<0||v>front)continue;
           if(u<start)return H;
           return H*(riseN-Math.floor((u-start)/pitch))/riseN;
         }
       }
       return previous?.(x,z)||0;
     };
     buildIvushkaYard(w,F,out);
   });
   return true;
 };
})();
