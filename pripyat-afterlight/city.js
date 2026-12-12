'use strict';
Object.assign(Zone, (()=>{
 const {T,World,rect,bounds,rand:R,dist,sample,clamp}=Zone,PI=Math.PI;
 const streetWidth={tertiary:11,tertiary_link:7,residential:7,unclassified:6,service:4,living_street:5,footway:2.4,path:1.55,steps:2.3,track:3};
 function strip(a,b,w,extra=0){
  const n=dist(...a,...b)||.1;
  return rect((a[0]+b[0])/2,(a[1]+b[1])/2,w,n+extra,Math.atan2(b[0]-a[0],b[1]-a[1]));
 }
 function cityGround(w,map){
   w.layer='terrain';
   // An underlay extends beyond the walkable district so the outer tree line meets the fog.
   for(let x=-1440;x<1440;x+=240)for(let z=-1440;z<1440;z+=240){
    w.parcel(rect(x+120,z+120,240.07,240.07),0,'earth',0xefebc2,6.6);
   }
   for(const a of map.areas){
    const p=a.points;
    if(a.type==='water'){
      w.field.register(p,'water',a.holes);w.parcel(p,.036,'water',0xffffff,12,a.holes);
    }else if(a.type==='pedestrian'||a.type==='parking'||a.type==='track'){
      w.field.register(p,'paving',a.holes);
      const grey=a.type==='track'?0xbb7950:a.landmark==='amusementPark'?0xb8bab6:0xe6e9eb;
      w.parcel(p,a.type==='parking'?.023:.038,a.type==='parking'?'road':'paving',grey,5.5,a.holes);
    }else if(a.type==='pitch'){
      w.field.register(p,'pitch',a.holes);w.parcel(p,.023,'earth',0xc2cb89,5,a.holes);
    }
   }
   const kerb=w.builder();
   for(const r of map.roads){
    const width=streetWidth[r.type]||3;
    const foot=width<3.1,main=width>=6;
    for(let i=1;i<r.points.length;i++){
     const a=r.points[i-1],b=r.points[i],L=dist(...a,...b);
     if(L<.2)continue;
     const p=strip(a,b,width,width*.48);
     const type=foot?'trail':'road';
     w.field.register(p,type);
     w.parcel(p,foot?.045:main?.071:.057,type,foot?0xc2b599:0xeeeeeb,foot?2.8:5.7);
     if(!main)continue;
     const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;
     const yaw=Math.atan2(dx,dz);
     for(const side of [-1,1]){
       const u=(width/2+1.3)*side;
       const s=strip([a[0]+dz*u,a[1]-dx*u],[b[0]+dz*u,b[1]-dx*u],2.65,.18);
       w.parcel(s,.053,'paving',0xc0beba,3.8);w.field.register(s,'paving');
       const mid=(width*.5+.10)*side;
       kerb.box((a[0]+b[0])/2+dz*mid,.064,(a[1]+b[1])/2-dx*mid,.22,.15,L,0x9f9e90,'concrete',yaw);
     }
    }
   }
   w.flush();
 }
 function wallSurface(w,a,b,base,top,material,color,repeatU,repeatV,shift){
   const u=shift||0;
   const A=[a[0],base,a[1]],B=[b[0],base,b[1]],C=[b[0],top,b[1]],D=[a[0],top,a[1]];
   const s=[u,0],t=[u+repeatU,0],r=[u+repeatU,repeatV],q=[u,repeatV];
   w.triangle(material,A,B,C,s,t,r,color);w.triangle(material,A,C,D,s,r,q,color);
 }
 const namedSigns={market:'УНІВЕРМАГ',rainbow:'РАДУГА',post:'ПОЧТА',cinema:'ПРОМЕТЕЙ',cafe:'ПРИП’ЯТЬ'};
 function town(w,map){
  w.layer='houses';w.cell=210;
  const skip=new Set(['palace','hotel','restaurant','restaurantAnnex','colonnade']);
  if(window.buildSports){skip.add('pool');skip.add('grandstand')}
  const base=w.builder();
  for(const a of map.buildings){
    if(skip.has(a.landmark))continue;
    if(a.id==='w769145670'){
      // The little operator's booth is separately mapped, not a featureless dwelling.
      const k=w.builder(-106.145,-249.69,.586);
      k.box(0,.14,0,2.1,.28,2.48,0x897a64,'stone');
      k.box(0,.74,0,1.84,.99,2.22,0x8c8771,'metal');
      k.box(0,1.70,0,1.78,1.02,2.16,0x262b29,'glass');
      k.box(0,2.28,0,1.88,.19,2.26,0x966d42,'rust');
      k.box(0,2.42,0,2.14,.11,2.49,0x5c5145,'rust');
      for(const side of [-1,1]){
        for(let i=0;i<5;i++){
          k.box(side*.933,1.7,-1.08+i*.54,.054,1.01,.047,0x6d6959,'metal');
          k.box(-.89+i*.445,1.7,side*1.107,.046,1.03,.06,0x786146,'metal');
        }
        for(let i=0;i<17;i++)k.box(-.875+i*.11,.74,side*1.123,.04,.94,.03,0x71694e,'rust');
        for(const y of [1.18,1.93,2.16])k.box(0,y,side*1.13,1.88,.05,.06,0x827658,'metal');
        k.box(0,1.16,side*1.13,1.98,.09,.19,0x655a46,'wood');
      }
      k.block(0,0,2.12,2.48);continue;
    }
    const o=bounds(a.points),levels=a.levels||2,apartment=['apartments','residential','dormitory'].includes(a.type);
    const tall=levels>=9;
    const retail=!!namedSigns[a.landmark];
    const h=a.landmark==='cinema'?11:a.landmark==='market'?8.1:retail?Math.max(4.5,levels*3.6):levels*(apartment?2.92:3.37)+.46;
    const p=a.points,detail=Math.hypot(o.x,o.z)<670;
    const tint=sample([0xf4eee2,0xe3e6e2,0xf2eee6,0xe2dfd3,0xe5e4d8,0xe0dcd1,0xe3d3bb]);
    const accent=sample([0x9b6244,0x986552,0x7d6953,0xc0b091,0x9e9a80]);
    w.field.register(p,'wall',a.holes);w.parcel(p,h+.12,'road',0x847966,4,a.holes);
    let front=0,best=-1;
    for(let i=0;i<p.length;i++){
      const a=p[i],b=p[(i+1)%p.length],length=dist(...a,...b);
      if(length<4)continue;
      // Outward direction for OSM contours normalized to clockwise XZ.
      const facing=(-(b[1]-a[1])*(-o.x)+(b[0]-a[0])*(-o.z))/length;
      const score=length+facing*.03;
      if(score>best){front=i;best=score}
    }
    for(const contour of [p,...(a.holes||[])])for(let i=0;i<contour.length;i++){
      const A=contour[i],B=contour[(i+1)%contour.length],L=dist(...A,...B);if(L<.02)continue;
      const angle=Math.atan2(A[1]-B[1],B[0]-A[0]);
      const wall=w.builder((A[0]+B[0])/2,(A[1]+B[1])/2,angle);
      const blank=L<(apartment?12.3:4.7)||retail;
      const units=Math.max(1,Math.round(L/3.15));
      wallSurface(w,A,B,.02,h+.12,blank?'endwall':'panel',tint,units*.25,levels*.25,(i%4)*.25);
      if(L<2||!detail)continue;
      wall.box(0,.35,0,L,.7,.25,0x615e52,'concrete');
      wall.box(0,h,0,L+.10,.33,.31,0x554f48,'concrete');
      if(L>6)wall.box(0,h-.42,.09,L,.47,.16,accent,'tile');
      if(retail&&L>8){
        const open=a.landmark==='cinema'?6.4:3.1;
        wall.box(0,open*.5+.44,.11,L-.7,open,.27,0x253032,'glass');
        for(let j=0;j<=Math.floor(L/1.53);j++){
          wall.box((j/Math.floor(L/1.53)-.5)*(L-.75),open*.5+.45,.29,.12,open,.20,0xbfb8a1,'metal');
        }
        wall.box(0,open*.71+.47,.32,L-.6,.095,.15,0x9f987f,'metal');
        wall.box(0,open+.65,.66,L-.14,.30,1.45,0xc3bca4,'concrete');
        if(i===front&&contour===p&&a.landmark!=='market'){
          wall.label(namedSigns[a.landmark],0,h+.64,.18,Math.min(L-.5,14),1.25,0xa05938);
          wall.box(0,.14,1.3,Math.min(11,L-.4),.28,2.4,0x917e65,'concrete');
        }
      }
      if(!apartment||L<15)continue;
      const bayWidth=L/units;
      let first=R()>.5?1:2;
      for(let j=first;j<units-1;j+=6){
        const left=-L/2+(j-.48)*bayWidth, span=Math.min(L/2-left-.3,bayWidth*1.98);
        if(span<2.1)continue;
        const x=left+span*.5;
        for(let k=1;k<levels;k++){
          const y=.1+k*(h/levels);
          wall.box(x,y,.58,span,.17,1.2,0xc5bcaa,'concrete');
          wall.box(x,y+.51,1.11,span,.93,.12,k%4===0?accent:0xbdb9aa,'tile');
          if(k%2===1&&R()<.33)wall.box(x,y+1.81,1.05,span,1.61,.12,0x414744,'glass');
        }
        for(const side of [-1,1])wall.box(x+side*span*.49,(h+2.9)*.5,.57,.15,h-2.9,1.18,0xc4bcaa,'concrete');
        wall.box(x,h,.55,span,.21,1.19,0xa9a191,'concrete');
      }
      if(L>20){
        for(let j=-L*.5+7;j<L*.5-2;j+=17){
          wall.box(j,1.29,.19,1.83,2.48,.46,0x282420,'wood');
          wall.box(j,2.58,.65,3,.18,1.45,0x958975,'concrete');
          if(i%2===0)wall.box(j,h+.57,-2,1.52,1.12,1,0xa59c8d,'brick');
        }
      }
    }
  }
  w.flush();w.layer='detail';w.cell=170;
  const build=(name,x,z,a)=>{if(window[name])window[name](w.builder(x,z,a))};
  build('buildEnergetik',-68.887,-65.433,.600);
  build('buildPolissya',66.815,-106.89,-.968);
  build('buildRestaurant',53.075,-81.068,.6);
  build('buildColonnade',0,0,0);build('buildSports',0,0,0);build('buildMarketSign',0,0,0);
  build('buildWheel',-113.7,-254.7,.564);
  build('buildCarousel',-133.2,-224.5,0);
  build('buildDodgems',-156.5,-170.8,-1.0604);
  build('buildSwing',-138.5,-201.8,.634);
  for(const k of ['fountainSouth','fountainNorth']){
    const {x,z}=map.landmarks[k],b=w.builder(x,z,.6);
    b.box(0,.13,0,8.7,.26,7.1,0x807d65,'stone');
    for(const s of [-1,1]){
      b.box(0,.39,s*3.46,8.73,.63,.36,0xa8a491,'tile');
      b.box(s*4.22,.39,0,.36,.63,6.75,0x989582,'tile');
    }
    b.block(0,0,8.7,7.1);
    for(let i=0;i<4;i++)b.rod(0,.32,0,0,1.4-i*.2,0,.16+i*.18,0x555345,'metal',12);
  }
  w.flush();
 }
 function furniture(w,map){
  w.layer='detail';w.cell=245;
  function lamp(x,z,yaw){
    if(!w.field.free(x,z,.2))return;
    const b=w.builder(x,z,yaw);
    b.rod(0,0,0,0,6.88,0,.095,0x827965,'concrete',8);b.rod(0,0,0,0,.96,0,.19,0x767263,'concrete',8);
    b.rod(0,6.62,0,0,7.31,1.44,.046,0x5b4f38,'rust');
    b.ball(0,7.28,1.6,.24,.14,.56,0x49453a,'metal');b.ball(0,7.21,1.6,.18,.12,.43,0xcac0a6,'plain');
    b.block(0,0,.24,.24);
  }
  for(const [x,z] of map.lamps||[])lamp(x,z,.6);
  for(const r of map.roads)if(r.type==='tertiary'||r.type==='residential')for(let i=1;i<r.points.length;i++){
   const [x,z]=r.points[i-1],[a,b]=r.points[i],d=dist(x,z,a,b),dx=(a-x)/d,dz=(b-z)/d;
   const offset=streetWidth[r.type]*.58+.76;
   for(let j=8;j<d-2;j+=32){
    const side=R()>.5?1:-1;lamp(x+dx*j+side*dz*offset,z+dz*j-side*dx*offset,Math.atan2(-side*dz,side*dx));
   }
  }
  for(const [x,z,yaw] of [[-13,-38,.6],[-20,-34,.6],[-103,-221,2.1],[-86,-249,2.1],[-144,-199,-1.1],[12,-42,-1],[-14,-96,2.31],[-170,-463,.06],[518,-198,-2.1],[544,-239,1]]){
   const b=w.builder(x,z,yaw);
   for(const u of [-.89,.89]){
    b.box(u,.27,0,.15,.51,.68,0x88816b,'stone');
    b.rod(u,.42,-.19,u,.99,-.33,.038,0x624b37,'rust');
   }
   for(let j=0;j<4;j++)b.box(0,.54,-.22+j*.14,2.3,.063,.12,0x816b44,'wood');
   for(let j=0;j<2;j++)b.box(0,.79+j*.15,-.28-j*.04,2.3,.12,.063,0x786040,'wood');
   b.block(0,0,2.24,.57);
  }
  w.flush();
 }
 const protectedViews=[
  [-87,-232,-114,-255,9],[-95,-226,-114,-255,8],[-82,-242,-113,-255,5],[-95,-230,-133,-224,5],
  [-13,4,-42,-52,11],[-13,4,64,-104,9],[9,-14,61,-101,10],[4,-33,54,-109,6],
  [-144,-151,-157,-170,6],[-534,-112,-548,-90,12],[-169,-468,-170,-541,24]];
 function heroView(x,z){
   for(const [a,b,c,d,w] of protectedViews){
    const dx=c-a,dz=d-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
    if((a+t*dx-x)**2+(b+t*dz-z)**2<w*w)return true;
   }
   return false;
 }
 function plant(w,b,x,z,h,type,near,landmark=false){
    const width=h*(type===2?.52:1.04),yaw=R()*PI,tint=sample([0xeeeeee,0xc6c0a9,0xddddcd,0xe0d4be,0xcac9b6,0xfff3db]);
    b.plane(x,h*.5,z,width,h,tint,'crown'+type,yaw);
    b.plane(x,h*.5,z,width,h,tint,'crown'+type,yaw+PI*.5);
    if(!near)return;
    const r=clamp(h*.008,.039,.162);
    const bark=type===1?0xaaa18b:0x655340;
    b.rod(x,0,z,x,h*.49,z,r,bark,'wood',6);
    if(landmark){
     for(let i=0;i<3;i++){
      const dir=R()*PI*2,spread=.14*h;
      b.rod(x,h*(.18+i*.06),z,x+Math.sin(dir)*spread,h*(.36+i*.04),z+Math.cos(dir)*spread,r*.4,bark,'wood',5);
     }
    }
    b.plane(x,.081,z,h*.39,h*.39,0xffffff,'contact',yaw,-PI/2);
    b.block(x,z,r*1.63,r*1.63);
 }
 function vegetation(w,map){
  const b=w.builder();w.layer='vegetation';w.cell=132;
  const tryTree=(x,z,row=false)=>{
    if(Math.abs(x)>1340||Math.abs(z)>1340)return;
    const kind=w.field.ground(x,z),d=Math.hypot(x,z);
    if(kind!=='soil'&&!(kind==='paving'&&d<338&&R()<.043))return;
    if((d<640&&heroView(x,z))||!w.field.free(x,z,1.05))return;
    const near=d<777;
    const type=row?2:sample([0,0,1,1,1,2,3]),h=(row?18+R()*7:5+R()*16)*(kind==='paving'?.53:1);
    plant(w,b,x,z,h,type,near,d<282);
  };
  for(const path of map.treeRows||[])for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[a,c]=path[i],L=dist(x,z,a,c);
    for(let j=0;j<L;j+=8.7)tryTree(x+(a-x)*j/L,z+(c-z)*j/L,true);
  }
  // Denser tree cover close to the mapped centre and a low-cost woodland horizon.
  for(let i=0;i<13200;i++)tryTree((R()-.5)*2680,(R()-.5)*2680);
  for(let i=0;i<4750;i++)tryTree((R()-.5)*1270,(R()-.5)*1270);
  for(let i=0;i<2750;i++)tryTree((R()-.5)*474,(R()-.5)*600-120);
  w.flush();w.cell=85;w.layer='floor';
  function litter(x,z,r=1.5){
    b.plane(x,.083+R()*.009,z,r,r,0xffffff,'litter',R()*PI,-PI*.5);
  }
  function tuft(x,z,tall){
    const h=(.19+R()*.57)*(tall?1.66:1),angle=R()*PI;
    const color=sample([0xc3b594,0xf0f0d7,0xc5b785,0xccc99d]);
    const mat=tall?'tallgrass':'grass';
    for(let i=0;i<2;i++)b.plane(x,h*.5+.05,z,h*1.97,h,color,mat,angle+i*PI*.5);
  }
  for(let i=0;i<19000;i++){
    const near=i<11000;
    const x=(R()-.5)*(near?425:1370)-(near?56:0),z=(R()-.5)*(near?485:1110)-(near?133:85);
    const kind=w.field.ground(x,z);
    if(kind==='water'||kind==='wall')continue;
    if(kind==='soil'||kind==='paving'&&R()<.18){
      tuft(x,z,kind==='soil'&&R()<.5);
      if(R()<.66)tuft(x+R()*.65,z+R()*.63,false);
    }
    if(kind!=='soil'||R()<.23)litter(x,z,1.05+R()*2.75);
  }
  // Ground litter, broken curbs and the broken seams in the central square.
  for(let i=0;i<1250;i++){
    const x=R()*208-187,z=R()*335-293,kind=w.field.ground(x,z);
    if(kind!=='paving'&&kind!=='road')continue;
    if(R()>.25)litter(x,z,.46+R()*1.7);
    if(R()<.46)b.box(x,.081,z,.07+R()*.29,.01+R()*.1,.04+R()*.17,sample([0x887b66,0x797364,0x5f5545]),'concrete',R()*PI,R()*.24);
  }
  // Saplings colonize the margins and seams instead of covering the former rides.
  for(const [x,z,h] of [[-126,-251,3.8],[-127,-250,2.7],[-115,-264,3.4],
    [-107,-247,1.1],[-107.8,-248,1.7],[-108,-248.7,1.32],[-125,-238,4.2],
    [-117,-236,1.5],[-118,-234,2.5],[-110,-233,1.4],[-79,-251,7.2],
    [-7,-53,8.5],[1,-56,6.4],[2.5,-55,4.1],[-19,-35,1.6],[-71,-18,6.1],
    [-84,-13,15.2],[-76,-20,12.4],[-13,-46,3.4],[-86,-23,18.1],[12,-42,7.2],
    [40,-55,2],[36,-59,3.6],[106,28,8.2],[-28,-18,1.3],[-66,-32,7.1]]){
    if(w.field.free(x,z,.3)){
      const mat=h>12?'crown2':h<4?'crown1':'crown0';
      for(let j=0;j<3;j++)b.plane(x,h*.36,z,h*(h>12?.69:1.13),h,0xb8aa78,mat,j*PI/3);
      if(h>3)b.rod(x,0,z,x,h*.45,z,.07,0x65533b,'wood',6);
      b.plane(x,.096,z,h*.58,h*.50,0xffffff,'contact',0,-PI/2);
    }
  }
  for(const [x,z] of [[-97,-224],[-22,-19],[5,-24],[-166,-160],[-534,-112],[-174,-489],[21,106]]){
    for(let n=0;n<125;n++){
      const radius=4+R()*21,theta=R()*PI*2;
      const a=x+Math.sin(theta)*radius,c=z+Math.cos(theta)*radius;
      const ground=w.field.ground(a,c);
      if(ground==='wall'||ground==='water')continue;
      if(ground==='soil'||n%7===0)tuft(a,c,false);
      if(R()<.51)litter(a,c,.4+R()*1.27);
      if(R()<.38)b.box(a,.069,c,R()*.18+.03,.03+R()*.08,.05+R()*.08,0x867b64,'stone',theta,.15*R());
    }
  }
  w.flush();
 }
 return {cityGround,town,furniture,vegetation,plant,streetWidth};
})());
