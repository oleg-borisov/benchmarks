/* Kindergarten #4, Lesi Ukrainky 15A, Prypiat.
 * Exterior evidence: April 2015, March 2016, partial views from inside in
 * 2018. OSM w84141654 and w775421317; see tools/KINDERGARTEN.md.
 * Geometry only. Neither external photo pixels nor third-party models.
 */
(()=>{
 'use strict';
 const {PI,abs,sin,cos,hypot,atan2,max,min,floor}=Math;
 const TAU=2*PI,sides=[-1,1],id='w84141654';
 const datum=window.PRIPYAT_MAP?.buildings?.find(v=>v.id===id);
 const yard=window.PRIPYAT_MAP?.areas?.find(v=>v.id==='w775421317');
 if(!datum||!yard)return;
 const [X,Z]=datum.points[0],YAW=atan2(Z-datum.points[1][1],datum.points[1][0]-X);
 const [x0,z0]=yard.points[3],[x1,z1]=yard.points[0],[x2,z2]=yard.points[1];
 const yardX=(x0+x2)/2,yardZ=(z0+z2)/2,ya=atan2(z0-z1,x1-x0);
 const grade=window.cityElevation;
 if(grade){
  // Treat the campus as a level pad only on the opt-in approximate DEM.
  // Leave the apartment row and all distant elevations untouched.
  const level=grade(25,510),c=cos(YAW),s=sin(YAW),ca=cos(ya),sa=sin(ya);
  const local=(x,z)=>{
   if(x< -22||x>86||z<446||z>571)return grade(x,z);
   const u=(x-X)*c-(z-Z)*s,v=(x-X)*s+(z-Z)*c;
   const d=max(-u,u-70.43,-31.97-v,v);
   const play=max(abs((x-yardX)*ca-(z-yardZ)*sa)-8.43,abs((x-yardX)*sa+(z-yardZ)*ca)-9.71);
   const t=min(1,max(0,(min(d,play)-4.5)/10.7));
   return level+(grade(x,z)-level)*t*t*(3-2*t);
  };
  local.datum=grade.datum;window.cityElevation=local;
 }
 const world=(x,z,r,u,v)=>[x+cos(r)*u+sin(r)*v,z-sin(r)*u+cos(r)*v];
 const yardAt=(u,v)=>world(yardX,yardZ,ya,u,v);
 const hash=i=>{const f=sin(i*41.44+33.026)*46031;return f-floor(f)};
 const oxide=0x87533b,shadow=0x42322b,straw=0xe0b14a,scarlet=0xb34b3f,ice=0x6593a3,wood=0x886b4e;
 const terra=0xb59780,biscuit=0xd4b499,sea=0x2d5a5a;
 const rod=(b,p,q,r,k=oxide,m='rust',n=6)=>b.rod(...p,...q,r,k,m,n);
 function trace(b,ps,r,k,m='rust',n=6){
  for(let i=1;i<ps.length;i++)rod(b,ps[i-1],ps[i],r,k,m,n);
 }
 function materials(m){
  if(m.kindTile)return;
  m.kindLitter=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  m.kindMosaic=m.concrete.clone();m.kindMosaic.roughness=.74;
  m.kindMosaic.onBeforeCompile=m.concrete.onBeforeCompile;
  m.kindMosaic.customProgramCacheKey=m.concrete.customProgramCacheKey;
  // Existing concrete, chipped plaster and iron scans. Per-face physical scale
  // with world-continuous joints. Missing clusters reveal a separate brick skin.
  for(const name of ['kindTile','kindSteel']){
   const enamel=name==='kindSteel',mat=m[name]=m.concrete.clone();
   mat.roughness=enamel?.75:.82;mat.normalScale?.set(.19,.19);
   mat.customProgramCacheKey=()=>name;
   mat.onBeforeCompile=shader=>{
    shader.uniforms.uGone={value:m.plaster.map};
    shader.uniforms.uIron={value:m.rust.map};
    shader.vertexShader='varying vec3 enamelP;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
     #include <uv_vertex>
     vec3 axis=normalize(instanceMatrix[0].xyz);
     vec3 obj=(instanceMatrix*vec4(position,1.)).xyz;
     vec3 sz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
     vec2 units=abs(normal.x)>.8?sz.zy:(abs(normal.y)>.8?sz.xz:sz.xy);
     enamelP=vec3(dot(obj,axis),obj.y,dot(obj,vec3(.39,.17,.81)));
     vMapUv=uv*units*.51+instanceMatrix[3].xz*.297;
     #ifdef USE_NORMALMAP
      vNormalMapUv=vMapUv;
     #endif
     #ifdef USE_ROUGHNESSMAP
      vRoughnessMapUv=vMapUv;
     #endif
    `);
    shader.fragmentShader='varying vec3 enamelP;uniform sampler2D uGone,uIron;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     vec3 stone=texture2D(map,vMapUv).rgb;
     vec3 lost=texture2D(uGone,vMapUv*1.26).rgb;
     vec3 shade=texture2D(map,enamelP.xy*vec2(.73,.059)).rgb;
     vec3 base=diffuseColor.rgb;
     // STEEL_OR_TILE
    `.replace('// STEEL_OR_TILE',enamel?`
     vec3 rust=texture2D(uIron,vMapUv*1.35).rgb;
     float remain=smoothstep(.12,.20,stone.g+.24*lost.r+.12*shade.b);
     vec3 corroded=vec3(.217,.096,.044)*(.22+rust.r*1.36);
     diffuseColor.rgb=mix(corroded,base*(.38+min(.9,stone.g*2.7)),remain);
    `:`
     vec2 grid=enamelP.xy/vec2(.147,.205);
     vec2 uv=fract(grid);
     vec2 aa=clamp(fwidth(grid),.002,1.);
     vec2 rim=smoothstep(vec2(.016)-aa*.5,vec2(.016)+aa*.5,min(uv,1.-uv));
     vec2 ids=floor(grid);
     float n=fract(sin(dot(ids,vec2(4.217,119.63)))*471.725);
     float mortar=mix(rim.x*rim.y,.95,smoothstep(.22,.91,max(aa.x,aa.y)));
     float luma=clamp(.41+stone.g*1.49+.24*lost.g+min(.18,shade.b*.99),.39,1.14);
     vec3 colour=base*(.83+.28*n);
     diffuseColor.rgb=mix(vec3(.104,.086,.057),colour,mortar)*luma;
    `));
   };
  }
 }
 // The missing tesserae form one irregular exposed patch. Shapes are an
 // authored interpretation of the cart, wheels, bird and rooster, not a crop.
 function mural(b,x){
  const outer=4.03,h=3.25,y0=2.76,n=86,m=70;
  const dx=outer/n,dy=h/m;
  b.box(x,y0+h/2,.055,outer+.055,h+.049,.084,0x887968,'plaster');
  const red=0x9b443a,brick=0xb25444,navy=0x374e68,indigo=0x415879;
  const pale=0xddd2bb,dark=0x3c3936,glaze=0x547169;
  const feathers=[[.37,.64,.18,.231],[.37,.642,.16,.207],[.37,.642,.138,.185],[.37,.642,.117,.154]];
  let tesserae=0;
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
   const u=i/n,v=j/m,seed=j*n+i;
   const oval=(cx,cy,a,d)=>((u-cx)/a)**2+((v-cy)/d)**2<1;
   let ink=hash(seed)<.55?0xcecbb8:0xd9d4c3;
   // Small blue bird and scattered sky marks.
   if(oval(.237,.745,.058,.032)||oval(.27,.766,.023,.023)||oval(.215,.78,.021,.054))ink=indigo;
   if(oval(.296,.763,.019,.008))ink=red;
   if(v>.905&&hash(i*7)>.72&&j===65)ink=0x8e9ca1;
   // The two carriages on small wheels.
   if(v<.078)ink=glaze;
   if(v>.105&&v<.18&&((u<.337&&u>.029)||(u>.458&&u<.921)))ink=red;
   for(const axle of [.09,.279,.54,.843]){
    if(oval(axle,.092,.048,.052))ink=navy;
    if(oval(axle,.092,.033,.039))ink=pale;
    if(oval(axle,.092,.012,.014))ink=brick;
   }
   if(oval(.178,.273,.072,.089))ink=glaze;
   if(oval(.171,.398,.077,.089))ink=0x71443a;
   if(oval(.171,.382,.049,.057))ink=0xd6ac91;
   if((oval(.092,.407,.026,.041)||oval(.25,.419,.03,.046)))ink=indigo;
   // Tail, body and comb.
   for(const [k,[a,d,r,t]] of feathers.entries()){
    if(oval(a+.115,d-.164,r,t)&&u<.616)ink=[dark,ice,red,navy][k];
   }
   if(oval(.499,.45,.088,.131)&&u<.56)ink=pale;
   if(oval(.654,.318,.183,.143))ink=red;
   if(oval(.724,.352,.137,.106))ink=glaze;
   if(oval(.665,.354,.112,.087))ink=brick;
   if(oval(.803,.452,.089,.17))ink=glaze;
   if(oval(.811,.565,.071,.116))ink=red;
   if(oval(.81,.645,.064,.057)||oval(.849,.687,.047,.045)||oval(.781,.682,.043,.039))ink=brick;
   if(oval(.83,.622,.011,.014))ink=dark;
   if(oval(.884,.59,.041,.016))ink=0xc0954a;
   if(oval(.651,.47,.066,.089))ink=navy;
   if(oval(.654,.559,.054,.096))ink=red;
   if(oval(.636,.692,.062,.074))ink=dark;
   if(oval(.653,.668,.048,.05))ink=0xd8b099;
   if(v>.24&&v<.6&&ink!==pale&&hash(seed*.77)<.082)ink=0xc2b8a4;
   if(oval(.323+.02*sin(j*1.34),.211,.114+.031*cos(j*.32),.318+.04*sin(i*.56))||hash(seed+2)<.028)continue;
   b.box(x-outer/2+(i+.5)*dx,y0+(j+.5)*dy,.102+hash(seed*.693)*.004,dx*.963,dy*.964,.023,ink,'kindMosaic');
   tesserae++;
  }
  return tesserae;
 }
 function windowBay(b,x,y,width,key,roomy){
  const high=1.77,colour=key%4?0x918c7e:0x777469;
  // A genuinely open reveal, back wall, clear depth, sill, frame and bead;
  // seen sideways the wall and radiator are behind the broken pane.
  b.box(x,y,-1.34,width+.33,high+.36,.08,key%3?0x222621:0x32362d,'dark');
  for(const s of sides){
   b.box(x+s*width*.5,y,-.762,.077,high+.16,1.137,0x675f4f,'concrete');
   b.box(x,y+s*high*.5,-.759,width+.18,.059,1.145,s>0?0x514b41:0x766c58,'plaster');
   b.box(x+s*(width*.5-.045),y,-.106,.084,high,.115,colour,'wood');
   b.box(x,y+s*(high*.5-.045),-.103,width,.079,.12,colour,'wood');
  }
  b.box(x,y-high*.5-.018,.019,width+.116,.062,.437,0x706b5e,'metal',0,.067);
  b.box(x,y+high*.5+.068,-.092,width+.227,.145,.278,0x837d70,'concrete');
  const k=key%2?1:-1,cut=x+k*width*(roomy?.194:.146);
  b.box(cut,y,-.115,.067,high-.037,.104,colour,'wood');
  b.box(x,y+.422,-.107,width-.071,.062,.114,colour,'wood');
  const intervals=[[x-width*.5+.078,cut-.025],[cut+.025,x+width*.5-.078]];
  for(let i=0;i<2;i++){
   const [u,v]=intervals[i],t=(u+v)*.5;
   if((key+i*3)%6)b.box(t,y+.614,-.152,v-u,.335,.021,0x4d5656,'glass');
   if((key+3*i)%5&&key%9)b.box(t,y-.205,-.149,v-u,1.21,.024,key%3?0x464d4a:0x727674,'glass');
   else if((key+i)%3===1)b.box(t,y-.608,-.143,(v-u)*.74,.363,.018,0x455250,'glass',0,.038,.157);
  }
  if(key%5===0)b.box(x,y-.162,-.634,width*.91,.069,.083,0x817361,'wood',0,.045,-.47);
  if(roomy&&key%4===0){
   b.box(x,y-.732,-.677,width*.66,.319,.126,0x6a6b60,'paint');
   for(let i=0;i<8;i++)b.box(x+width*(i-3.5)*.081,y-.724,-.592,.045,.36,.059,0x746e64,'metal');
  }
 }
 const levelY=[2.141,5.451],low=.77,H=7.568;
 // The masonry occupies the inner 340 mm. Each detached piece of the original
 // cladding sits outside that plane. Neither layer covers the open window bays.
 function panel(b,left,right,base,top,face,n){
  if(right-left<.01||top-base<.01)return;
  const span=right-left,d=top-base,centre=(left+right)*.5;
  b.box(centre,(base+top)/2,-.192,span,d,.356,0x998173,'exposed');
  const entry=face===2;
  const offset=hash(n*7.57),rows=max(1,Math.round(d/.408)),cols=max(1,Math.round(span/.443));
  const du=span/cols,dv=d/rows;
  for(let j=0;j<rows;j++){
   let start=-1;
   const y=base+(j+.5)*dv;
   for(let i=0;i<=cols;i++){
    const u=left+(i+.5)*du;
    const wear=sin(1.02*u+.66*face+1.91*y)*.14+sin(y*.88-u*.74)*.11+.19*hash(i*41+j+n);
    const head=y>6.97,exposure=entry?.49+u*.026:face===0?.054:.16+.059*cos(face*2);
    const keep=i<cols&&(wear+.39>exposure+(head?.225:0));
    if(keep&&start<0)start=i;
    if(!keep&&start>=0){
     b.box(left+(start+i)*du/2,y,.003,(i-start)*du-.002,dv-.002,.041,
      offset<.12?0xc7ab96:biscuit,'kindTile');
     start=-1;
    }
    if(!keep&&i<cols&&(entry||face===0)){
     // Several staggered broken brick courses protrude through the tile losses.
     for(let k=0;k<4;k++){
      const e=hash(n*4+i+17*j+11*k),l=.53+.13*sin(i+k*3+j);
      if(e<.21)continue;
      b.box(u+du*(l-.5)*.81,y+dv*(k-1.5)/4,.003+e*.006,du*l,.189*dv,.04,
       e>.64?0x9d6651:0x9a816c,'exposed',0,(e-.45)*.13,.027*sin(i+e));
     }
    }
    if(!keep&&i<cols&&hash(n+i*.77+j*1.41)>.77)
     b.box(u-du*.27,y-dv*.217,.007,du*.376,dv*.425,.044,terra,'kindTile',0,.046,.026);
   }
  }
 }
 function entry(b,x,width){
  // Separate blue doors under a thin, damaged canopy. No legible plaque text
  // is supported by the reference, so only the plaque backing is modelled.
  b.box(x,1.66,-.714,width+.05,2.52,.146,0x211d18,'dark');
  for(const s of [-1,0,1])b.box(x+s*(width*.5-.057),1.69,-.055,.124,2.543,.165,0xa59275,'wood');
  b.box(x,2.919,-.061,width,.118,.181,0x786754,'wood');
  const w=(width-.27)*.5;
  b.box(x-w*.5-.059,1.693,-.079,w,2.291,.073,0x678e95,'kindSteel');
  b.box(x+.731*w,1.693,-.312,w,2.297,.071,0x90a5a0,'kindSteel',-.551);
  b.box(x-.126,1.606,-.023,.045,.244,.056,shadow,'metal');
  for(let i=0;i<5;i++){
   const height=.108*(5-i);
   b.box(x,height*.5,1.282+i*.32,4.732,height,.347,0x8e816b,'stone');
   b.box(x,height+.014,1.274+i*.32,4.773,.046,.359,0xada18d,'concrete');
  }
  b.box(x,.281,.513,4.727,.564,1.23,0x79705e,'stone');
  b.box(x,.571,.507,4.756,.047,1.259,0xa19785,'concrete');
  for(const s of sides)b.block(x+s*2.347,1.416,.079,2.61);
  b.box(x,3.618,.913,5.013,.191,1.953,0x81796a,'stone');
  b.box(x,3.734,.919,5.081,.065,1.976,0x4e5143,'stone');
  for(let i=0;i<29;i++){
   const u=x-2.423+i*.168;
   b.box(u,3.568+hash(i)*.047,1.89,.166,.11+hash(i*2)*.054,.129,0x766c60,'exposed');
  }
  b.box(x,3.163,.057,1.026,.196,.05,0x595c53,'metal');
  b.box(x-.917,3.235,.065,.185,.179,.075,0x9d8b7b,'concrete');
  for(const s of sides){
   const u=x+s*2.347;
   for(let i=0;i<4;i++){
    const t=i*.32;
    rod(b,[u,.069,1.48+t],[u,1.36-t*.34,1.48+t],.019,oxide);
   }
   trace(b,[[u,1.39,.308],[u,1.39,1.344],[u,.964,2.627],[u,.96,2.76]],.028,0x81503b);
  }
  for(let i=0;i<23;i++){
   const z=1.285+(i%5)*.32;
   b.box(x+sin(i*13.9)*2.22,.61-(i%5)*.108,z,.086+hash(i)*.18,.042,.087,0x6e6252,'stone',.38*i,.03,.146);
  }
 }
 function walls(w,a,stats){
  const pts=a.points;
  w.field.register(pts,'wall',a.holes);
  w.parcel(pts,H-.014,'road',0x54504a,3.67);
  // Two rows of projecting group rooms linked by a central strip.
  // Index order follows the 20 explicit sides of w84141654, no enclosing box.
  for(let i=0;i<pts.length;i++){
   const [x,z]=pts[i],[u,v]=pts[(i+1)%pts.length],L=hypot(u-x,v-z);
   const yaw=atan2(z-v,u-x),b=w.builder((x+u)/2,(z+v)/2,yaw);
   const isArt=i===0,isEntry=i===2,end=i===19||i===9;
   const count=isArt?3:isEntry?7:end?6:[6,10,14,18].includes(i)?5:4;
   const gap=isArt?5.39:0,run=(L-gap)/count;
   const roomy=!isEntry&&i!==6&&i!==10&&i!==18;
   const width=min(run*.756,roomy?2.176:1.324);
   if(isEntry){
    const l=-L*.5,r=L*.5,d=l+2.5*run;
    for(const [u,v] of [[l,d-.922],[d+.922,r]])
     b.box((u+v)*.5,low/2,-.166,v-u,low,.393,sea,'kindTile');
    const [ex,ez]=world((x+u)/2,(z+v)/2,yaw,d,0);
    const previous=w.field.stepAt?.bind(w.field);
    w.field.register(Zone.rect(...world(ex,ez,yaw,0,1.415),4.78,2.865,yaw),'covered');
    w.field.stepAt=(x,z)=>{
     const u=(x-ex)*cos(yaw)-(z-ez)*sin(yaw),v=(x-ex)*sin(yaw)+(z-ez)*cos(yaw);
     if(abs(u)<2.388&&v>=0&&v<2.76)
      return v<1.125?.594:max(.139,.577-.108*floor((v-1.125)/.32));
     return previous?.(x,z)||0;
    };
   }else b.box(0,low/2,-.166,L,low,.393,sea,'kindTile');
   b.box(0,.098,-.15,L+.02,.196,.434,0x31423b,'stone');
   b.box(0,H+.051,-.132,L+.153,.132,.426,0x767266,'concrete');
   b.box(0,H+.135,-.12,L+.141,.05,.427,0x625e56,'metal');
   const left=-L*.5,right=L*.5;
   for(let j=0;j<2;j++){
    const y=levelY[j],lo=y-.885,hi=y+.885;
    const start=j?(levelY[0]+levelY[1])/2:low,finish=j?H:(levelY[0]+levelY[1])/2;
    let cursor=left;
    for(let k=0;k<count;k++){
     const x=left+(k+.5)*run,door=!j&&isEntry&&k===2;
     const half=door?.922:width/2,key=i*263+j*31+k+7;
     panel(b,cursor,x-half,start,finish,i,key);
     if(!door){
      panel(b,x-half,x+half,start,lo,i,key+3);
      panel(b,x-half,x+half,hi,finish,i,key+8);
      windowBay(b,x,y,width,key,roomy);stats.openings++;
     }else{
      panel(b,x-half,x+half,2.976,finish,i,key+8);
      entry(b,x,half*2);
     }
     cursor=x+half;
    }
    panel(b,cursor,right,start,finish,i,i*187+j+55);
   }
   if(isArt)stats.tesserae=mural(b,right-3.316);
   if([1,5,8,11,17,19].includes(i)){
    const u=left+.177;
    trace(b,[[u,7.601,-.076],[u,7.33,.183],[u,.519,.183],[u,.28,.421]],.057,0x65594d,'rust',8);
    for(let n=0;n<4;n++)rod(b,[u,1.3+n*1.65,.183],[u,1.349+n*1.65,.183],.072,0x594237,'metal',8);
   }
   for(let k=0;k<L/2;k++)b.plane(left+1+k*2,.026,.097,3.19,1.2,0x53432f,'contact',0,-PI/2);
  }
 }
 function boundary(w){
  // Small chain-link screens and low lamp by the gate in the historical view.
  const gate=world(X,Z,YAW,9.12,6.43),b=w.builder(...gate,YAW);
  for(const s of sides){
   const base=s*.855;
   for(let i=0;i<3;i++){
    const u=base+s*(i*2.186+1.093),h=i===2?.915:1.177;
    b.box(u,h+.026,0,2.216,.047,.049,oxide,'rust');
    b.box(u,.109,0,2.206,.062,.047,shadow,'rust');
    b.box(u-1.093*s,h*.507,0,.052,h+.09,.052,oxide,'rust');
    for(let j=0;j<22;j++){
     const xx=u-1.037+.097*j;
     if(i!==1||j>6)rod(b,[xx,.138,0],[xx,h,0],.0042,shadow,'metal',4);
    }
    for(let k=0;k<8;k++)rod(b,[u-1.092,.15+k*.118,0],[u+1.092,.15+k*.118,0],.004,shadow,'rust',4);
    b.block(u,0,2.211,.076);
   }
   b.box(base+6.552*s,.538,0,.057,1.106,.054,shadow,'rust');
  }
  const u=-6.271,v=-1.372;
  rod(b,[u,0,v],[u,3.138,v],.042,0x61442d,'rust',9);
  rod(b,[u,3.098,v],[u,3.229,v],.082,shadow,'metal',12);
  for(let j=0;j<4;j++){
   const a=j*PI*.5;
   rod(b,[u+.074*sin(a),3.22,v+.074*cos(a)],[u+.157*sin(a),3.518,v+.157*cos(a)],.011,shadow);
  }
  rod(b,[u,3.506,v],[u,3.529,v],.23,0x4f4139,'metal',18);
  b.block(u,v,.15,.15);
 }
 function shelter(b){
  // Two adjoining shelter bays. The corrugated sheets pitch inward unequally,
  // leaving the collapsed join lower than the two high eaves.
  for(const s of sides){
   const rise=s<0?.593:1.302,span=4.958,depth=4.31,low=1.926,high=low+rise;
   const a=s*atan2(rise,span),len=hypot(span,rise);
   const h=u=>low+rise*abs(u)/span;
   for(const u of [.071,2.52,4.78]){
    for(const v of [-1.742,1.742]){
     const x=u*s,k=u===4.78&&s>0?scarlet:u<1?ice:straw;
     rod(b,[x,.036,v],[x,h(x)-.098,v],.064,k,'kindSteel',8);
     b.box(x,.112,v,.207,.226,.199,shadow,'stone');
     b.block(x,v,.219,.219);
    }
    b.box(u*s,h(u)-.117,0,.117,.164,depth,0x776b43,'kindSteel',0,0,a);
   }
   for(let j=0;j<5;j++){
    const v=-1.882+j*.941;
    b.box(s*span*.5,(low+high)*.5-.195,v,len,.143,.097,j%2?0x635c35:0x84864d,'kindSteel',0,0,a);
   }
   // Real folds perpendicular to the water flow, separate lower lip and ribs.
   for(let j=0;j<30;j++){
    const v=-depth/2+(j+.5)*depth/30;
    for(const t of sides)b.box(s*(span+.225)*.5,(low+high)*.5+.035,v+.0348*t,len+.264,.032,.087,
      j%7===1?0x88816b:0x797765,'stone',0,.478*t,a);
   }
   for(let j=0;j<12;j++){
    const u=s*(j+.5)*.406;
    if(j%5!==2)b.box(u,.628,-1.758,.051,1.19,.052,0x746e5a,'kindSteel');
    b.box(u,.637,-1.78,.347,.76,.048,[0x658893,0x857448,0x813e34,0x68734a][(j+4+(s>0?2:0))%4],'kindSteel');
   }
   b.box(2.404*s,1.187,-1.739,4.864,.085,.101,0x817c6c,'kindSteel');
   b.block(2.404*s,-1.739,4.903,.146);
   // Three horizontal shelves and an irregular pattern of faded infill panels.
   for(let j=0;j<3;j++)b.box(4.767*s,.165+j*.512,0,.196,.057,3.519,0xb0a599,'kindSteel');
   const tones=[0x8c4336,ice,0x84965e,0xb2964d,0x989076,0x6a937a];
   for(let j=0;j<8;j++){
    const v=-1.756+j*.501;
    b.box(4.764*s,.676,v,.185,1.115,.047,0x9b947b,'kindSteel');
    if(j<7)for(let k=0;k<2;k++){
     if((j+2*k+(s>0?1:0))%6===3)continue;
     b.box(4.745*s,.413+k*.512,v+.251,.067,.466,.459,tones[(j*3+k*2+2)%6],'kindSteel');
    }
   }
   b.block(4.764*s,0,.247,3.51);
   b.box(s*2.445,.061,0,4.877,.132,3.619,0x665f50,'stone');
   b.plane(s*2.416,.149,0,6.11,4.982,0x291e13,'contact',0,-PI/2);
  }
  b.box(.124,.69,-.216,.143,1.314,3.09,0x88755e,'wood',0,0,.089);
  b.block(.127,-.216,.226,3.088);
 }
 function fallenLeaf(w,origin,yaw,x,y,z,theta,size,slope,seed){
  const c=cos(theta),s=sin(theta),point=(u,v,h=0)=>{
   const p=(u*c+v*s)*size,q=(v*c-u*s)*size;
   const [px,pz]=world(...origin,yaw,x+p,z+q);
   return [px,y+h*size-q*slope,pz];
  };
  const top=point(0,-.074,.136);
  const pts=[[0,-.734],[.269,-.352],[.396,.012],[.237,.328],[0,.538],[-.261,.407],[-.422,-.107],[-.25,-.438]];
  const tint=[0x725336,0x765034,0x886141,0x906739,0x68462a][seed%5];
  const loop=pts.map(([u,v],k)=>point(u,v,.047*hash(k+seed)));
  for(let i=0;i<loop.length;i++)w.triangle('kindLitter',top,loop[i],loop[(i+1)%loop.length],[.5,.5],[1,0],[0,1],tint);
 }
 function slide(zone,b,blue,u,v,a){
  const skin=blue?ice:straw,pole=blue?0x825c43:scarlet;
  const h=blue?1.187:1.438,run=blue?2.283:2.556,len=blue?1.558:1.157,w=.659;
  const dy=h-.124,ramp=hypot(run,dy),angle=atan2(dy,run),tail=.662+run;
  b.box(0,h,0,w,.074,1.266,wood,'wood');
  b.box(0,(h+.124)/2,.626+run*.5,w,.047,ramp,0x756556,'rust',0,angle);
  b.box(0,.122,tail+.139,w,.045,.359,0x695b40,'rust',0,.107);
  for(const s of sides){
   const x=s*(w/2+.011);
   for(const v of [-.473,.451]){
    rod(b,[x,.022,v],[x,h+.592,v],.029,pole,'kindSteel',7);
    b.box(x,.03,v,.111,.14,.118,shadow,'stone');
   }
   const y=h+.564;
   trace(b,[[x,y,-.481],[x,y+.032,-.414],[x,y+.032,.362],[x,y,.443],[x,h+.142,.67],[x,.287,tail]],.022,pole,'kindSteel',7);
   b.box(x,(h+.124)*.5+.062,.62+run/2,.055,.295,ramp+.057,skin,'kindSteel',0,angle);
   b.box(x,h+.014,.013,.055,.369,1.277,skin,'kindSteel');
   b.box(x,.207,tail+.114,.05,.187,.337,skin,'kindSteel',0,.12);
   rod(b,[x,.12,-len-.466],[x,y,-.498],.023,pole,'kindSteel',7);
   b.box(x,h*.5,-.478-len*.5,.047,.245,hypot(h,len),blue?0x8d8752:skin,'kindSteel',0,-atan2(h,len));
   if(blue)for(let j=1;j<5;j++){
    const k=j/5,z=-.478-len*k;
    rod(b,[x,h*(1-k),z],[x,y*(1-k)+.131*k,z],.017,ice,'kindSteel');
   }
  }
  for(let i=1;i<=6;i++){
   const k=i/7;
   b.box(0,h*(1-k),-.478-k*len,w,.045,.205,pole,'kindSteel');
  }
  for(let i=0;i<46;i++){
   const t=hash(i)*.97+.019;
   fallenLeaf(zone,yardAt(u,v),ya+a,.241*sin(i*1.72),(h-.124)*(1-t)+.158,.626+run*t,
    i*.751,.086+hash(i+4)*.059,dy/run,i);
  }
  b.block(0,(tail+.329-.494-len)/2,.753,tail+.329+.494+len);
  b.plane(0,.022,(tail-len)*.5,1.47,tail+len+.49,0x4f4139,'contact',0,-PI/2);
 }
 function swing(b){
  const h=2.496;
  for(const s of sides){
   const u=s*.978;
   for(const t of sides){
    rod(b,[u,t>0?.04:.015,.716*t],[u,h,.062],.046,0x715741,'rust',7);
    b.block(u,.716*t,.137,.157);
   }
   rod(b,[u,.658,-.513],[u,.658,.56],.035,0x7d6751,'rust',7);
  }
  rod(b,[-1.056,h,.062],[1.056,h,.062],.042,0x787263,'metal',7);
  for(const s of sides){
   const u=-.182+s*.307;
   rod(b,[u,h+.061,.063],[u+.044,.66,.114],.014,shadow,'rust');
   rod(b,[u,h-.046,.063],[u+.061,.693,-.193],.011,oxide,'rust');
   rod(b,[u-.059,h,.06],[u+.04,h,.06],.067,oxide,'rust');
  }
  b.box(-.127,.674,-.037,.642,.041,.356,0x67503f,'wood',0,.136,-.063);
  b.block(-.126,-.037,.694,.389);
 }
 function arch(b){
  const radius=1.674;
  const p=(a,s)=>[radius*cos(a),.052+radius*sin(a),.337*s];
  for(let i=0;i<=26;i++){
   const a=PI*i/26,skin=i<4?scarlet:ice;
   if(i>0)for(const s of sides)rod(b,p(PI*(i-1)/26,s),p(a,s),.023,skin,'kindSteel',7);
   if(i%2===0)rod(b,p(a,-1),p(a,1),.019,i%3?oxide:ice,'kindSteel',6);
  }
  for(const s of sides)b.block(1.634*s,0,.229,.764);
  // A low climbing frame. Its top is below standing eye height.
  b.block(0,0,3.28,.682);
 }
 function play(w,stats){
  const make=(u,v,r=0)=>w.builder(...yardAt(u,v),ya+r);
  // The actual playground polygon is recorded separately from the household
  // fence. A site's boundary does not authorise an exact position for each ride.
  shelter(make(-.564,-6.901,.036));
  const r=ya+.036,[sx,sz]=yardAt(-.564,-6.901),prev=w.field.stepAt?.bind(w.field);
  w.field.register(Zone.rect(sx,sz,9.77,3.636,r),'covered');
  w.field.stepAt=(x,z)=>{
   const u=(x-sx)*cos(r)-(z-sz)*sin(r),v=(x-sx)*sin(r)+(z-sz)*cos(r);
   if(abs(u)<4.876&&abs(v)<1.803)return .128;
   return prev?.(x,z)||0;
  };
  slide(w,make(-3.412,-2.716,-.181),false,-3.412,-2.716,-.181);
  slide(w,make(3.794,5.118,-1.532),true,3.794,5.118,-1.532);
  swing(make(1.986,2.36,.134));
  arch(make(-4.392,5.029,.081));
  const b=make(0,0);
  // Small saplings immediately adjacent to the play structure in Adam X's
  // photographs. Clip out neither distant trees nor the user's walking routes.
  for(const [u,v,h,type,variant] of [[-2.117,-.982,8.58,1,2],[-7.609,5.447,13.07,1,1],
   [5.347,7.625,9.3,3,2],[6.291,-6.486,14.4,3,1],[-.743,-4.094,10.8,3,0],[-7.486,-2.504,8.8,3,0]]){
   const [x,z]=yardAt(u,v);
   if(!w.field.free(x,z,.58))continue;
   w.trees.push({x,z,h,type,variant,shade:.86,yaw:x*7.11+z});
   b.block(u,v,.218,.218);
  }
  // Leaf banks and short, fallen, forked sticks prevent the slide feet from
  // looking like a plastic kit floating above an otherwise featureless patch.
  for(let i=0;i<131;i++){
   const u=15.23*(hash(i+240)-.5),v=17.82*(hash(i+91)-.5);
   if(!w.field.free(...yardAt(u,v),.164))continue;
   b.plane(u,.024,v,.73,.75,0x4f381b,'contact',i,-PI/2);
   if(i%3===0)trace(b,[[u-.2,.035,v],[u,.039,v+.113],[u+.351,.021,v+.143]],.013,wood,'wood',5);
   for(let k=0;k<7;k++){
    const x=u+.214*cos(i+k*.933),z=v+.26*sin(i+k*3.94);
    fallenLeaf(w,[yardX,yardZ],ya,x,.016+hash(i*79+k)*.014,z,i*3.59+k*8.34,.097+hash(i+k)*.072,0,i+k);
   }
  }
  stats.playground=yard.id;
 }
 window.buildKindergartenFour=(w,a)=>{
  if(a.id!==id)return false;
  const layer=w.layer,cell=w.cell;w.flush();w.layer='detail';w.cell=1e5;
  materials(w.materials);
  const stats=w.kindergartenAudit={id,openings:0,tesserae:0};
  walls(w,a,stats);
  boundary(w);
  play(w,stats);
  w.flush();w.cell=cell;w.layer=layer;
  return true;
 };
})();
