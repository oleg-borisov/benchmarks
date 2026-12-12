/* Two detached buildings east of the hospital. Facade and roof controls:
   HOSPITAL-EAST.md. The 4 older outlines remain owned by hospital.js. */
(() => {
 'use strict';
 const MAT='w84141285', WARD='w84141660';
 const white=0xe0e6e5, clay=0xd6ac8b, steel=0x776b5d;
 const precast='eastPrecast', masonry='eastBrick', chipped='eastDistemper';
 const noise=i=>{const f=Math.sin(175.283*i+13.41)*41786.452;return f-Math.floor(f)};
 function finishes(w){
  if(w.materials[precast])return;
  // Project the bond over the assembled facade, not each window-sized piece.
  for(const name of [precast,masonry,chipped]){
   const mat=w.materials.schoolPanel.clone();
   mat.roughness=.88;
   mat.customProgramCacheKey=()=>name+'-1';
   mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 eastPos;\n'+s.vertexShader.replace('#include <uv_vertex>',`
     #include <uv_vertex>
     eastPos=(instanceMatrix*vec4(position,1.)).xyz;
     vMapUv=vec2(eastPos.x+eastPos.z,eastPos.y)*.36;
     vNormalMapUv=vMapUv*1.89;`);
    s.fragmentShader='varying vec3 eastPos;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     vec2 ea=vec2(eastPos.x+eastPos.z,eastPos.y);
     float pigment=texture2D(map,ea/3.36).g;
     float speck=texture2D(map,ea*1.75).g;
     float rain=texture2D(map,ea*vec2(.46,.101)+vec2(0.,pigment*.24)).g;
     float grime=texture2D(map,ea*.083).g;
     float mottling=clamp(.65+1.20*pigment+.64*speck+.54*grime,.58,1.10);
     float wet=1.-.155*smoothstep(.133,.24,rain-.31*speck+.21*grime);
     vec3 outer=diffuseColor.rgb*mottling*wet;
     ${name===precast?`
       diffuseColor.rgb=outer;
     `:`
       vec2 course=ea/vec2(.261,.076);
       vec2 aa=max(fwidth(course),vec2(.0001));
       course.x+=.5*mod(floor(course.y),2.);
       vec2 joints=smoothstep(vec2(.47,.415)-aa*.38,vec2(.492,.48)+aa*.38,abs(fract(course)-.5));
       float full=1.-smoothstep(.20,.87,max(aa.x,aa.y));
       float tone=fract(sin(dot(mod(floor(course),512.),vec2(17.325,7.14)))*383.43);
       vec3 fired=outer*(1.+full*(tone-.5)*.37);
       float bed=max(joints.x,joints.y);
       fired=mix(fired,vec3(.265,.221,.182)*mottling,bed*full*.8);
       ${name===chipped?`
         vec2 panel=ea*vec2(.294,.232)+vec2(.055*rain,.085*speck);
         float abrade=texture2D(map,panel.yx).g*.46+.22*pigment+.13*speck+.19*rain;
         float scab=smoothstep(.112,.131,abrade);
         diffuseColor.rgb=mix(fired,vec3(.435,.527,.545)*mottling*wet,scab);
       `:'diffuseColor.rgb=fired;'}
     `}
    `);
   };
   w.materials[name]=mat;
  }
 }
 function wallFrame(w,site,i){
  const [x,z]=site.points[i],[ax,az]=site.points[(i+1)%4];
  const dx=ax-x,dz=az-z,L=Math.hypot(dx,dz),c=dx/L,s=dz/L;
  const X=(x+ax)/2,Z=(z+az)/2;
  const f=w.builder(X,Z,Math.atan2(-dz,dx));
  f.level=(u,v)=>w.originalField.groundY(X+u*c-v*s,Z+u*s+v*c)-w.datum;
  f.L=L;
  return f;
 }
 // Solid wall pieces stop at real reveals. The only backing is a dark
 // plane inside the return, with separate sills, hinges, opening lights.
 function opening(f,x,b,w,h,k,brick){
  const t=brick?.049:.058,y=b+h/2,l=x-w/2,r=x+w/2;
  const mid=l+w*(noise(k)>.5?.303:.697), trans=b+h*.76;
  const paint=[0xbab9ad,0xc1beb1,0x958f80,0x9ca39b,0xaba9a4][Math.floor(noise(k+2)*5)];
  f.box(x,y,-.643,w+.13,h+.12,.085,0x25231e,'dark');
  f.box(x,b-.042,-.067,w+.126,.078,.405,0x8c8981,'metal',0,.038);
  for(const u of [l+t/2,mid,r-t/2])f.box(u,y,-.185,t,h,.081,paint,'wood');
  for(const v of [b+t/2,b+h-t/2])f.box(x,v,-.189,w,t,.08,paint,'wood');
  const [a,d]=mid<x?[mid,r]:[l,mid];
  f.box((a+d)/2,trans,-.183,d-a,t,.078,paint,'wood');
  const lite=(u,v,j,m,key)=>{
   if(noise(key)<(brick?.32:.22))return;
   f.plane((u+v)/2,(j+m)/2,-.214,v-u-.041,m-j-.038,0xffffff,'vitre');
  };
  if(mid<x)lite(l,mid,b,b+h,k+7);else lite(mid,r,b,b+h,k+7);
  lite(a,d,b,trans,k+13);lite(a,d,trans,b+h,k+17);
  if(noise(k+11)<.106)f.box((a+d)/2,b+h*.15,-.123,(d-a)*.96,.044,.052,0x978677,'wood',0,0,.24);
 }
 function entrance(f,x,b,w,h,isBrick,k){
  const shade=isBrick?0x995332:0xc2c3b9, left=x-w/2;
  f.box(x,b+h/2,-.651,w+.12,h+.1,.085,0x1b1b19,'dark');
  for(const d of [-1,1])f.box(x+d*(w/2-.039),b+h/2,-.137,.079,h,.15,0x9a9280,'wood');
  f.box(x,b+h-.34,-.143,w,.076,.146,0x9a9280,'wood');
  f.plane(x,b+h-.175,-.159,w-.14,.285,0xffffff,'vitre');
  const leaf=(w-.16)/2,H=h-.4;
  for(let j=0;j<2;j++){
   const yaw=j===1&&k%3!==0?1.12:0;
   const X=j?left+w-.08-leaf/2*Math.cos(yaw):left+.08+leaf/2;
   const Z=-.131+leaf/2*Math.sin(yaw);
   const part=(x1,y1,z1,W,L,D,color,mat)=>f.box(X+x1*Math.cos(yaw)+z1*Math.sin(yaw),b+y1,Z-x1*Math.sin(yaw)+z1*Math.cos(yaw),W,L,D,color,mat,yaw);
   const fill=isBrick?H:H*.66;
   part(0,fill/2,0,leaf-.015,fill,.061,shade,'wood');
   if(!isBrick){
    for(const side of [-1,1])part(side*(leaf/2-.04),(H+fill)/2,0,.071,H-fill,.064,shade,'wood');
    part(0,H-.035,0,leaf,.073,.064,shade,'wood');
   }
   part((j?-.36:.36)*leaf,.94,.062,.032,.24,.046,steel,'metal');
  }
 }
 function course(f,o){
  const {slots,level,pitch,finish,tint,brick}=o;
  const section=(a,b,y0,y1)=>{
   if(b-a>.002&&y1-y0>.002)f.box((a+b)/2,(y0+y1)/2,-.173,b-a,y1-y0,.346,tint,finish);
  };
  let u=-f.L/2;
  slots.sort((a,b)=>a.x-b.x);
  for(const s of slots){
   const {x,w,h,b,k}=s;
   const left=x-w/2,right=x+w/2;
   if(left<u-.003||right>f.L/2+.003)throw Error('Overlapping hospital bays');
   section(u,left,level,level+pitch);section(left,right,level,b);section(left,right,b+h,level+pitch);
   if(s.door)entrance(f,x,b,w,h,brick,k);
   else if(s.slot){
    f.box(x,b+h/2,-.31,w,h,.067,0x22221e,'dark');
    f.box(x,b+h/2,-.175,.04,h,.056,steel,'metal');
   }else opening(f,x,b,w,h,k,brick);
   u=right;
  }
  section(u,f.L/2,level,level+pitch);
 }
 function steps(f,u,start,width,height){
  // Height is measured on the (level) porch. The last riser follows the
  // optional DSM at this entrance rather than floating over the ground.
  let count=4;
  for(let i=0;i<3;i++)count=Math.max(2,Math.min(16,Math.round((height-f.level(u,start+count*.30))/.166)));
  const rise=(height-f.level(u,start+count*.30))/count;
  for(let j=0;j<count;j++){
   const d=start+.151+j*.302,y=height-j*rise;
   f.box(u,y-.43,d,width+.011*j,.86,.304,0x8b8b79,'stone');
   f.box(u,y-.026,d+.149,width+.011*j,.051,.056,0x938e82,'concrete');
   if(j%2===0)f.box(u+width*(noise(j+u)-.5),y+.009,d,.32,.021,.095,0x6a654a,'stone',.085);
  }
  f.block(u,start+count*.151,width+.08,count*.302);
 }
 function frontMaternity(f){
  // u points west, so stations from the western end increase towards -u.
  const west=d=>f.L/2-d, blue=0xb1babc;
  const twin=west(74.8);
  f.box(twin,.366,2.77,11.21,.904,5.55,0x939694,'concrete');
  // Individual threshold slabs and the dark edge below the exposed header.
  for(let i=0;i<6;i++)f.box(twin+(i-2.5)*1.85,.828,4.848,1.841,.037,1.343,0xb7b6af,'concrete');
  for(const side of [-1,1]){
    const x=twin+side*2.675;
    f.box(x,3.966,3.024,4.966,.10,.138,0x7f7b76,'concrete');
    f.box(x,3.955,5.41,4.977,.147,.297,0x7c8680,'concrete');
  }
  f.box(twin,4.08,2.81,11.26,.245,5.68,0xb7b8b3,'concrete');
  f.box(twin,4.402,5.486,11.23,.52,.314,0x99492c,chipped);
  f.box(twin,4.706,2.766,11.38,.096,5.68,0x797871,'metal');
  for(const s of [-1,0,1]){
   const u=twin+s*5.42;
   f.box(u,2.389,2.72,.354,3.15,5.53,0x984f35,chipped);
   // Uneven surviving caps of pale bluewash, receding towards the doorway.
   for(const side of [-1,1]){
    if(s!==0&&s===side)continue;
    for(let i=0;i<14;i++){
      const low=.84+noise(s+i+.2)*.34,up=3.63-noise(i*.3)*.65;
      const start=.38*i+.11;
      f.box(u+side*.176,(up+low)/2,start,.024,up-low,.381,0x9baeb0,precast);
     }
   }
   if(s)f.box(u,4.403,2.67,.35,.522,5.36,0x984f35,chipped);
   for(let j=0;j<37;j++){
    if(noise(j+u)<.24)continue;
    f.box(u+.024*(noise(j+31)-.5),.89+j*.083,5.493,.35,.073,.046,
      noise(j+192)>.47?0x97452e:0x735443,'concrete');
   }
  }
  // Missing stucco along the lintel exposes individual bricks and bed joints.
  for(let j=0;j<41;j++){
   for(let r=0;r<4;r++){
    if(noise(j*.51+r*.35)<.28)continue;
    f.box(twin-5.31+j*.258+(r%2)*.128,4.249+r*.085,5.651,.249,.075,.034,
      [0x9e4f31,0xb96645,0xa3593e,0x98603f][(j+r*21)%4],'concrete');
   }
  }
  f.block(twin,2.76,11.23,5.62);steps(f,twin,5.55,11.21,.815);
  // Narrow porch over the double pair of painted doors and the smaller
  // recessed service doorway seen to its right.
  for(const [d,W,D] of [[28.7,5.86,3.31],[16.4,2.47,2.17]]){
   const u=west(d);
   f.box(u,.335,D/2,W,1.12,D,0x928a79,'stone');
   f.box(u,4.052,D/2,W+.23,.25,D+.32,blue,'concrete');
   f.box(u,4.205,D/2,W+.28,.069,D+.42,0x666462,'metal');
   for(const sign of [-1,1]){
    f.box(u+sign*(W/2-.123),2.40,D/2,.247,3.11,D,blue,precast);
    f.box(u+sign*(W/2-.123),1.03,D+.008,.247,.24,.047,0xad724a,'exposed');
   }
   f.block(u,D/2,W,D);steps(f,u,D,W,.894);
  }
  for(const [d,y,w,h] of [[24.45,1.07,.83,.31],[22.4,.603,1.14,.28],[17.52,1.3,.27,.68]]){
    f.box(west(d),y,.017,w,h,.043,0xbf8563,'exposed');
  }
 }
 function maternity(w,a){
  const pitch=3.30,base=.81,roof=16.78,top=base+4*pitch;
  // Paired window axes; the nonuniform window grouping near the east end and
  // closure of the final bay follow the oblique archival image.
  const axes=[1.54,5.10,7.54,10.88,13.18,16.75,19.04,22.64,24.94,28.46,30.77,34.36,36.64,40.16,42.47,46.01,48.32,51.90,54.2,57.82,60.09,63.73,66.02,69.62,71.88,75.44,77.76,81.29,83.62,87.18];
  for(let i=0;i<4;i++){
   const f=wallFrame(w,a,i),L=f.L;
   f.box(0,-1.03,-.163,L,3.68,.37,0x9a9587,'stone');
   f.box(0,.827,-.143,L,.061,.419,0xa3937c,'metal');
   for(let floor=0;floor<4;floor++){
    const level=base+floor*pitch,slots=[];
    const bay=(x,w,h,b,k,extra)=>slots.push({x,w,h,b,k:k+floor*83+i*393,...extra});
    if(i===2){
     for(const x of [-2.84,0,2.84])bay(x,1.56,1.74,level+.87,x+15);
    }
    if(i===1||i===3){
     axes.forEach((v,j)=>{
      const x=i===1?L/2-v:v-L/2;
      if(floor===0&&i===1&&(v>15&&v<18||v>22&&v<32||v>68&&v<82))return;
      if(i===3&&floor===0&&v>71)return;
      bay(x,1.61,1.77,level+.817,j);
     });
     if(i===1&&!floor){
      const x=d=>L/2-d;
      for(const d of [16.4,27.50,29.89,71.15,78.66])bay(x(d),1.59,2.34,base+.075,d,{door:true});
      for(const d of [73.34,76.26])bay(x(d),2.52,1.93,base+.67,d);
      bay(x(23.91),.98,1.85,base,24,{door:true});
     }
     if(i===3&&floor===0){
      bay(75.31-L/2,2.04,2.32,base,41,{door:true});
      for(const d of [80.19,83.58,86.97])bay(d-L/2,2.67,.635,base+1.97,d,{slot:true});
     }
    }
    course(f,{level,pitch,slots,tint:white,finish:precast});
    f.box(0,level+pitch-.024,.005,L,.028,.021,0x8c8981,'concrete');
   }
   const vents=[];
   if(i===1||i===3)for(let j=0;j<7;j++){
    for(const shift of [0,3.04])vents.push({x:-L/2+5.33+j*12.11+shift,b:top+1.06,w:1.55,h:.502,k:j,slot:true});
   }
   course(f,{level:top,pitch:roof-top,slots:vents,tint:white,finish:precast});
   f.box(0,roof+.017,-.136,L+.03,.101,.489,0x6f6b60,'metal');
   // Vertical panel seals alternate with broad continuous bands.
   if(i===1||i===3){
    for(let d=3.32;d<L-.5;d+=5.87)f.box((i===1?-1:1)*(d-L/2),8.80,.008,.031,15.92,.025,0x8e8e87,'concrete');
   }else if(i===0){
    for(const x of [-3.9,.05])f.box(x,8.80,.008,.034,15.92,.025,0x99978c,'concrete');
   }
   if(i===1)frontMaternity(f);
  }
  w.parcel(a.points,roof-.23,'road',0x6b706d,4);
  const f=wallFrame(w,a,1);
  // Flat roof: separate vent banks with metal caps, two low skylight
  // housings, the higher east overrun and the large central curb.
  for(const [d,v,width,depth,h] of [[8.8,5.32,3.3,1.29,.57],[8.8,8.4,3.3,1.29,.57],
       [15.8,6.6,6.4,4.29,1.12],[31.92,6.5,12.41,6.85,1.26],
       [51.71,6.23,13.75,4.44,1.32],[70.7,6.63,9.75,4.06,1.16],[88.87,6.54,7.94,13.08,1.72]]){
    const u=f.L/2-d;
    f.box(u,roof-.24+h/2,-v,width,h,depth,0xa6a49a,precast);
    f.box(u,roof-.194+h,-v,width+.16,.109,depth+.19,0x514f47,'metal');
  }
 }
 function gallery(f){
  // Thin pressed canopy above the line of narrow red doors. The deck,
  // two horizontal rails, grouted standards and piers are separate objects.
  const start=-23.08,end=21.26,span=end-start,mid=(start+end)/2;
  const h=1.065;
  f.box(mid,h-.104,.903,span,.208,1.81,0xa69b85,'stone');
  f.box(mid,h-.089,1.818,span,.188,.027,0x765d46,'rust');
  f.box(mid,4.105,.772,span,.164,1.56,0xc0b5a2,'concrete');
  f.box(mid,4.131,1.572,span,.175,.038,0x796456,'rust');
  for(let j=0;j<=16;j++){
   const u=start+.17+j*(span-.34)/16;
   f.box(u,-.76,.74,.338,3.407,1.37,0x756550,'stone');
   f.box(u,4.008,.70,.093,.122,1.4,steel,'metal');
   f.rod(u,h-.05,1.82,u,h+.865,1.82,.029,0x7d583e,'rust',7);
   if(j===16)continue;
   f.rod(u,h+.861,1.82,u+(span-.34)/16,h+.861,1.82,.032,0x796149,'rust',8);
   if(j!==12)f.rod(u,h+.42,1.82,u+(span-.34)/16,h+.42,1.82,.016,0x805b45,'rust',6);
   for(const du of [.46,.91,1.37,1.83,2.29]){
    if(j===12&&du<1.6)continue;
    f.rod(u+du,h+.025,1.82,u+du+.012,h+.85,1.82,.012,0x664a39,'rust',5);
   }
  }
  f.block(mid,.915,span,1.84);
  // One short flight faces along the gallery, so reach it from the south
  // without clipping into the brick corner. Concrete extends below DSM.
  for(let j=0;j<4;j++)f.box(start-.15-.302*j,.006-.081*j,.914,.304,2.078-.162*j,1.70,0x9d947b,'stone');
  f.block(start-.604,.91,1.21,1.72);
  for(let j=0;j<34;j++){
   const u=start+noise(j+71)*span;
   f.box(u,h+.015,.32+noise(j+32)*1.3,.12+noise(j*31)*.17,.029,.083,0x7d6644,'stone',noise(j)*5);
  }
  // Low side door in the projecting northern bay, glass-block transom.
  f.box(23.34,-.53,1.762,3.92,4.16,.33,clay,masonry);
  f.box(23.34,2.44,1.50,3.90,2.25,.25,0x383c32,'dark');
  for(const s of [-1,1])f.box(23.34+s*1.52,2.09,1.85,.878,2.14,.36,clay,masonry);
  f.box(23.34,3.186,1.867,3.94,.229,.42,0x948977,'concrete');
  f.box(23.34,3.773,1.846,3.93,1.015,.4,clay,masonry);
  for(let j=0;j<8;j++)for(let r=0;r<3;r++)f.box(22.40+j*.265,3.45+r*.264,2.034,.252,.252,.077,0x939d92,'glass');
  f.box(23.97,2.158,1.90,.832,1.85,.049,0x9b5630,'wood',.281);
  for(const s of [-1,1])f.box(23.34+s*1.82,.43,.847,.304,7.44,1.694,clay,masonry);
  f.box(23.34,4.295,1.03,4.06,.146,2.22,0x8c8272,'metal');
  f.block(23.34,1.02,3.965,2.08);
  steps(f,23.34,2.08,2.26,1.49);
 }
 function ward(w,a){
  const pitch=3.29,base=1.014,top=base+2*pitch,roof=9.625;
  for(let i=0;i<4;i++){
   const f=wallFrame(w,a,i),L=f.L;
   f.box(0,-1.30,-.168,L,3.67,.365,0x383832,'tile');
   f.box(0,.762,-.17,L,.505,.343,clay,masonry);
   for(let floor=0;floor<2;floor++){
    const level=base+pitch*floor,slots=[];
    const bay=(x,w,h,b,k,extra)=>slots.push({x,w,h,b,k:k+floor*83+i*393+800,...extra});
    if(i===1||i===3){
     for(let j=0;j<16;j++){
      const x=-23.94+j*3.192;
      if(floor===0&&i===1){
       if(j===15)continue;
       if([1,4,7,10,14].includes(j))bay(x,1.55,2.55,base+.047,j,{door:true});
       else bay(x,1.43,1.698,level+.87,j);
      }else if(!floor&&i===3&&j===6)bay(x,1.61,2.55,base+.05,j,{door:true});
      else bay(x,2.006,1.718,level+.835,j);
      if(floor===1||i===3){
       f.box(x,level+2.617,.014,2.212,.157,.068,0xa39a8b,'concrete');
      }
     }
    }else{
     bay(-.06,1.59,1.716,level+.829,37);
     if(!floor&&i===0)bay(-3.90,1.47,2.52,base+.03,39,{door:true});
    }
    course(f,{level,pitch,slots,brick:true,finish:masonry,tint:clay});
   }
   const vents=[];
   if(i%2)for(let j=0;j<7;j++)vents.push({x:-19.16+j*6.384,b:top+.71,w:.864,h:.432,k:j,slot:true});
   course(f,{level:top,pitch:roof-top,slots:vents,tint:clay,finish:masonry});
   f.box(0,roof+.023,-.157,L+.06,.117,.57,0x797267,'metal');
   if(i===1)gallery(f);
   if(i===0||i===3){
    const u=i===0?-3.90:-23.94+6*3.192;
    f.box(u,3.76,.84,2.61,.174,1.82,0x9c978a,'concrete');
    steps(f,u,0,2.48,1.043);
   }
  }
  w.parcel(a.points,roof-.151,'road',0x6e6c63,4);
 }
 function thicket(w,site){
  // Stems beside, never in, the two documented footways. Reuse 3D tree LODs.
  const f=w.builder(),trees=site===MAT?[
    [696,-50,13.2],[703,-54.4,10.5],[712.2,-50.6,8.7],[714.7,-51.8,11.3],
    [727,-50.3,14.7],[730.4,-52.7,6.8],[739,-53,13.2],[743,-56.7,10.7],
    [751.4,-51.8,11.7],[753.6,-53.4,13.2],[756.5,-50.2,8.5],[769.1,-54.3,7.7],
    [774,-53.9,10.1],[776.3,-50.8,15.2],[780.4,-55.9,9.3],[790.4,-51,7.7],
    [692.4,-68,12.9],[719.4,-70,15.3],[727,-67,11.4],[740,-63,12.4],[771,-65.8,13.7],
    [756.6,-64.7,13.5],[744,-23.3,9.7],[714.3,-24.4,16.9],[770.1,-26,13.9]
  ]:[
    [672.6,-47.6,13.4],[673.2,-52.7,11.2],[671.6,-61.1,14.5],[673.7,-64,8.5],
    [672.2,-80.6,12.3],[676,-86,10.4],[673.1,-96.8,11.8],[671.9,-88.4,5.1],
    [650.3,-94,8.8],[652.2,-88.5,13.6],[650.6,-65.7,10.1],[652,-55.6,13.2],
    [652.7,-46.5,12.1],[661.8,-39.4,11.4],[665.3,-39.6,8.5],[649.3,-75.5,7.7]
  ];
  for(let j=0;j<trees.length;j++){
   const [x,z,h]=trees[j];
   if(!w.field.free(x,z,.60)||w.field.ground(x,z)!=='soil')continue;
   w.trees.push({x,z,h,type:[1,0,0,1,2][j%5],variant:j%3,yaw:noise(x+z)*6.283,shade:.77+noise(j+31)*.2});
   f.block(x,z,h*.016,h*.016);f.plane(x,.081,z,h*.32,h*.32,0x969184,'contact',0,-Math.PI/2);
   if(j%3===0)continue;
   for(let s=0;s<7;s++){
    const k=j*47+s*13+1,dx=noise(k+2)-.5,dz=noise(k+4)-.5,height=.38+noise(k)*1.7;
    const px=x+dx*2.7,pz=z+dz*2.1,X=px+noise(k+8)-.5,Z=pz+noise(k+10)-.5;
    f.rod(px,-.025,pz,X,height,Z,.009+noise(k+7)*.013,0x635540,'wood',5);
    f.rod((px+X)*.5,height*.5,(pz+Z)*.5,px+dz,height*.84,pz-dx,.008,0x554634,'wood',4);
   }
  }
 }
 window.buildHospitalEast=(w,a)=>{
  if(a.id!==MAT&&a.id!==WARD)return false;
  finishes(w);
  const bounds=Zone.bounds(a.points);
  (w.hospitalEastBounds??=[]).push(bounds);
  w.field.register(a.points,'wall',a.holes);
  // Footings can extend into the slope but masonry courses, galleries and
  // roof planes stay exactly level for each building. Never flatten the site.
  const local=Object.create(w),floor=Math.max(...a.points.map(([x,z])=>w.field.groundY(x,z)));
  local.datum=w.field.elevation?floor-(a.id===MAT?.361:.34):0;
  local.originalField=w.field;
  local.field=Object.create(w.field);
  local.field.groundY=()=>local.datum;
  (a.id===MAT?maternity:ward)(local,a);
  thicket(w,a.id);
  return true;
 };
})();
