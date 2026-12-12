/* Детсад № 13 «Золотая рыбка». Optional western site, always at OSM w84141722.
 * See tools/GOLDFISH.md for the 2015/2019 photo series and oblique comparison.
 * Nothing is placed if this tile is absent.
 */
(()=>{
 'use strict';
 const {PI,hypot,sin,cos,min,max,atan2,abs,ceil}=Math;
 const {frame,bank,tri,survey,gradePad,envelope,noise:r}=NurseryForm;
 const id='w84141722',s=survey(PRIPYAT_MAP.buildings.find(o=>o.id===id));
 if(!s)return;
 gradePad(s);
 const iron=0x875741,ink=0x504139,smoke=0x686153,coat=0xb3b4a1;
 const blue=0x52819c,reed=0x76664e,red=0x985446,green=0x736c44;
 const a=.192,doorX=7.216;
 // The tilted photograph looks along the building's long axis. It allows
 // one end wall and the linked wings to be treated differently from No.15.
 function row(i,k,L){
   if(i===25)return k?[]:[{x:7.51,n:2,width:2.475}];
   if(i===19)return bank(L,7,2,.21,.842);
   if(i===27)return bank(L,4,2,.12,.868);
   if(i===3&&!k)return [
     {x:1.425,n:2,width:2.071},{x:4.00,n:2,width:2.20},
     {x:doorX,exit:true,width:1.151},{x:9.994,n:2,width:2.24},
     {x:13.546,n:2,width:2.18},{x:15.917,n:1,width:1.063}
   ];
   if(i===16||i===2)return bank(L,7,3,.258,.859);
   if(i===21&&!k)return [{x:2.27,n:2,width:2.102},{x:6.074,n:2,width:2.279},{x:9.584,exit:true,width:1.327}];
   if(i===24||i===26)return bank(L,5,2,.119,.833);
   if([0,4,11,14,18].includes(i))return k?[]:[{x:L*.69,width:2.15,n:2}];
   if([6,9,20,23].includes(i))return [];
   const spans=[0,6,0,6,0,7,0,2,2,0,4,0,5,4,0,7,0,6,0,0,0,4,2,0,0,0,0,0];
   return bank(L,spans[i],2,.188,.869);
 }
 // Two joined grade5 tracks. All joints share the same centreline and right
 // vectors, so the two wheel ruts remain continuous around the bends.
 const approach='w781380676',track='w278114805';
 window.goldfishTrails=(w,road)=>{
   if(road.id!==approach&&road.id!==track)return false;
   const P=road.points,lift=road.id===approach?.004:0;
   const norm=([x,z],[a,b])=>{
     const L=hypot(a-x,b-z);
     return [(b-z)/L,(x-a)/L];
   };
   const offset=(i,r)=>{
     const [x,z]=P[i];
     const [ux,uz]=norm(P[max(i-1,0)],P[i||1]);
     const [vx,vz]=norm(P[min(i,P.length-2)],P[min(i+1,P.length-1)]);
     const c=max(1.11,1+ux*vx+uz*vz);
     return [x+r*(ux+vx)/c,z+r*(uz+vz)/c];
   };
   const stones=w.builder(),stops=P.map((p,i)=>{
     const variation=sin(p[0]*.714+p[1]*.726);
     return {left:-.781+.028*variation,right:.765+.032*variation};
   });
   const tone=(x,z)=>sin(x*.159+z*.149)*.56+sin(x*.584+z*.237)*.31;
   const mix=(x,y,t)=>x+(y-x)*t;
   const seedAt=(x,z,salt)=>{
     const n=sin(x*14.738+z*79.633+salt*13.487)*27547.931;
     return n-Math.floor(n);
   };
   const palette=[0x998365,0xa48d6d,0xaa9575,0xa99272,0xb09d80,0xa38c69];
   const edgePalette=[0x9a8f69,0xb3a47a,0xbbaa84,0xa6976d];
   for(let i=1;i<P.length;i++){
     const strip=(p,q,u=p,v=q)=>[offset(i-1,p),offset(i-1,q),offset(i,v),offset(i,u)];
     w.field.register(strip(-1.52,1.52),'trail');
     const L=hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]),div=Math.max(1,Math.ceil(L/1.26));
     const xy=(t,r)=>{
       const [p,q]=[offset(i-1,r),offset(i,r)];
       return [mix(p[0],q[0],t),mix(p[1],q[1],t)];
     };
     const row=(t)=>{
       const [x,z]=xy(t,0),noise=tone(x,z),front=lift?Math.sin(Math.PI*(1-t)*.5)*lift:0;
       return {xz:[x,z],edge:1.415+.077*noise,spread:.28+.052*noise,
         left:mix(stops[i-1].left,stops[i].left,t)+noise*.047,
         right:mix(stops[i-1].right,stops[i].right,t)-noise*.042,
         lift:front};
     };
     const tile=(t,s,u,v,w0,w1,height,mat,color,scale)=>{
       const ring=[xy(t,u),xy(t,v),xy(s,w1),xy(s,w0)],first=row(t),last=row(s);
       const y=[height+first.lift,height+first.lift,height+last.lift,height+last.lift],
          line=ring.map(([x,z],i)=>[x,y[i],z]),uv=ring.map(p=>p.map(c=>c/scale));
       w.triangle(mat,line[0],line[2],line[1],uv[0],uv[2],uv[1],color);
       w.triangle(mat,line[0],line[3],line[2],uv[0],uv[3],uv[2],color);
     };
     for(let j=0;j<div;j++){
       const t=j/div,s=(j+1)/div,F=row(t),G=row(s),
        [x,z]=xy((t+s)*.5,0),n=seedAt(x,z,0);
       tile(t,s,-F.edge,F.edge,-G.edge,G.edge,.029,'earth',edgePalette[Math.floor(n*edgePalette.length)],3.54);
       for(const side of ['left','right']){
         const A=F[side],B=G[side],p=palette[Math.floor(seedAt(x,z,side==='left'?2:3)*palette.length)];
         tile(t,s,A-F.spread,A+F.spread,B-G.spread,B+G.spread,.049,'trail',p,1.97);
         // A few partly exposed stones keep the soft compacted core visible.
         for(let m=0;m<2;m++){
           const u=seedAt(x,z,m+8+(side==='left'?0:4)),v=seedAt(x,z,m+18);
           if(u<.61)continue;
           const [a,b]=xy(t+(s-t)*v,mix(A,B,v)+(u-.82)*.37);
           const q=.014+v*.046;
           stones.box(a,.051,b,q*(1+u),.009+u*.013,q*.79,p,'stone',u*11,0,(v-.5)*.49);
         }
       }
       if(n>.48){
         const t0=t+(s-t)*n;
         for(let k=0;k<2;k++){
           const rand=seedAt(x,z,k+25),[a,b]=xy(t0,(rand-.5)*.58);
           const H=.16+.18*rand;
           stones.plane(a,H*.52,b,.19+.19*n,H,0x958859,'grass',rand*Math.PI*2);
         }
       }
     }
   }
   return true;
 };
 // Hand-built lettering on a weathered metal plate. Glyphs are short strokes
 // in a three by five grid, not a crop of the archival sign or a decal.
 const glyph={
  'З':'04 15 25 34 32.5 22.5 12.5/22.5 31.7 31 20 10 01','О':'04 15 25 34 31 20 10 01 04',
  'Л':'00 15 25 30','Т':'05 35/1.5,5 1.5,0','А':'00 1.5,5 30/0.6,1.9 2.4,1.9',
  'Я':'30 35 15 04 03 12 32/22 00','Р':'00 05 25 34 33 22 02','Ы':'05 00 10 1.6,1 1.6,2 12.5 02.5/35 30',
  'Б':'35 05 00 20 31 32 23 03','К':'05 00/35 02.5 30','С':'34 25 15 04 01 10 20 31',
  'И':'05 00 35 30','Д':'00 01 31 30/01 15 25 31','1':'04 15 10/00 20','3':'04 15 25 34 23 12.5 23 31 20 10 01',
  'Н':'05 00/35 30/02.5 32.5','-':'02.5 32.5','№':'00 05 20 25/2.4,4 34 35 2.4,5 2.4,4/2.4,3 33'
 };
 function sign(f,w,x){
   const b=f.builder(w),y=2.531;
   b.box(x,y,.067,.944,.586,.071,ink,'rust',0,.035,-.019);
   b.box(x,y,.107,.913,.555,.025,0xb27659,'rust');
   const rod=(u,v,t,q,g=.005,c=0xa89866)=>b.rod(x+u,y+v,.133,x+t,y+q,.133,g,c,'metal',6);
   function label(text,u,v,h){
     const step=h/5;
     for(const ch of text){
       const paths=glyph[ch];
       if(paths)for(const path of paths.split('/')){
         const pts=path.split(' ').map(value=>{
           const [a,d]=value.includes(',')?value.split(','):[value.slice(0,1),value.slice(1)];
           return [u+Number(a)*step,v+Number(d)*step];
         });
         for(let j=1;j<pts.length;j++){
           const p=pts[j-1],q=pts[j];
           rod(...p,...q,h*.071,0x76513b);
           rod(p[0]-.002,p[1]+.002,q[0]-.002,q[1]+.002,h*.052,0xc0ad7b);
         }
       }
       u+=step*4.32;
     }
   }
   label('ЗОЛОТАЯ',-.064,.124,.08);label('РЫБКА',-.038,.02,.081);
   label('ЯСЛИ-САД',-.42,-.118,.045);label('№13',-.333,-.199,.055);
   // Relief of a small fish and two waves, freely interpreted.
   b.ball(x-.265,y+.125,.137,.094,.044,.018,0xa48d57,'metal');
   b.ball(x-.299,y+.135,.151,.007,.007,.006,ink,'metal');
   for(const k of [-1,1]){
     rod(-.194,.126,-.118,.126+k*.047,.009);rod(-.118,.126+k*.047,-.136,.126,.008);
   }
   for(let j=0;j<19;j++){
     const u=j/19;
     rod(.031+.341*u,-.122+.036*sin(u*8.46),.031+.341*(u+1/19),-.122+.036*sin((u+1/19)*8.46),.009);
   }
   for(const sign of [-1,1]){
     b.rod(x+sign*.383,y+.286,-.024,x+sign*.383,y+.293,.162,.009,iron,'rust');
     for(let i=0;i<5;i++)b.box(x+sign*.387,y+.226+i*.016,.13,.023,.013,.008,0x785133,'metal');
   }
 }
 // Small pedal toy. Only the front wheel, fork, crank, exposed spring and
 // blue rails remain; its rear frame disappears into a split in the decking.
 function cycle(w,f,x,z,stats){
   const b=w.builder(...f.p(x,z),f.angle+.356);
   const cx=.253,cy=a+.157,rot=(angle,t,d=0)=>[cx+t*cos(angle),cy+t*sin(angle),d];
   const steel=(p,q,r,c=ink,m='metal',n=8)=>b.rod(...p,...q,r,c,m,n);
   b.rod(cx,cy,-.017,cx,cy,.017,.142,0xc5c3b9,'plaster',40);
   for(let i=0;i<40;i++){
     const t=i*PI/20,u=t+PI/20;
     steel(rot(t,.143),rot(u,.143),.0145,i%6===0?0xab9d8c:0xc2bcae,'wood');
     for(const k of [-1,1])steel(rot(t,.117,.018*k),rot(u,.117,.018*k),.0032,i%5===1?iron:0xbdb7a5,'metal',5);
   }
   for(const k of [-1,1]){
     for(let j=0;j<5;j++)steel(rot(j*PI*.4,.031,k*.018),rot(j*PI*.4,.115,k*.018),.0034,coat);
     steel([cx,cy,k*.031],[.13,a+.347,k*.031],.022,blue);
     b.box(.193,a+.25,k*.032,.245,.052,.018,0x5684a7,'metal',0,0,-.988);
     const [x1,y1,z1]=rot(.91+(k<0?PI:0),.087,k*.046);
     steel([cx,cy,k*.044],[x1,y1,z1],.007,iron);
     steel([x1,y1,z1],[x1,y1,k*.107],.007,ink);
     b.box(x1,y1,k*.081,.042,.022,.064,0xc2a052,'metal',0,0,.139*k);
   }
   steel([cx,cy,-.052],[cx,cy,.052],.017,iron);
   steel([.142,a+.33,0],[.053,a+.47,0],.022,blue);
   b.box(-.067,a+.319,0,.41,.057,.058,0x477fa5,'metal',0,0,.129);
   b.box(.097,a+.316,.009,.085,.032,.066,0xb7af83,'metal',0,0,.129);
   b.box(.097,a+.316,.044,.076,.026,.004,0xdcad45,'metal',0,0,.129);
   for(const k of [-1,1])steel([-.361,a+.001,k*.107],[.105,a+.294,k*.024],.013,blue);
   b.box(-.282,a+.206,0,.042,.123,.051,0x756047,'rust',0,0,-.252);
   for(let i=0;i<54;i++){
     const t=i=>[-.244+i*.00069+.022*cos(i*.91),a+.224+i*.00214,.022*sin(i*.91)];
     steel(t(i),t(i+1),.0031,0x443832,'rust',5);
   }
   b.box(.059,a+.458,.009,.057,.056,.076,0xbe9d58,'metal',0,0,.186);
   for(const k of [-1,1]){
     steel([.051,a+.477,0],[.023,a+.557,k*.077],.008,0xb39772);
     steel([.023,a+.557,k*.077],[.004,a+.552,k*.166],.0136,0x443d35);
   }
   b.block(0,0,.683,.323);stats.toy=f.p(x,z);
 }

 // Thin geometry on damaged render: an original group of faded animal
 // musicians references the composition, not the exact drawing on the wall.
 function painting(w,f,b){
   let depth=.116;
   function poly(color,points){
     depth+=.0008;
     const P=points.map(([x,y])=>[x,y,depth]);
     for(let i=2;i<P.length;i++)tri(w,'nurseryLeaf',f,P[0],P[i-1],P[i],color);
   }
   const oval=(x,y,r,d,color,angle=0)=>{
     const pts=Array.from({length:18},(_,j)=>{
       const u=r*cos(j*PI/9),v=d*sin(j*PI/9);
       return [x+u*cos(angle)-v*sin(angle),y+v*cos(angle)+u*sin(angle)];
     });
     poly(color,pts);
   };
   const lime=0xb3ada1,dress=0x9d694d,white=0xb9b59c,navy=0x566367;
   for(const [x,y,t,c]of [[1.544,1.336,.78,reed],[2.7,1.658,1,red],[3.876,1.536,.866,navy],[5.22,1.409,.69,dress]]){
     const n=(x0,y0,r,d,ink,angle=0)=>oval(x+x0*t,y+y0*t,r*t,d*t,ink,angle);
     for(const k of [-1,1]){
       n(.103*k,-.421,.045,.244,reed,k*.25);
       n(.176*k,-.629,.13,.066,ink,-k*.084);
       n(.301*k,-.061,.066,.235,c,k*1.1);
       n(.461*k,.013,.069,.061,white);
       n(.098*k,.527,.068,.134,smoke,k*.46);
     }
     n(0,-.116,.233,.333,c,-.174);
     n(0,.334,.213,.231,white);
     n(-.121,.293,.156,.089,0xa6967a);
     n(-.224,.334,.042,.037,ink);n(-.066,.436,.027,.033,ink);
     n(.027,.106,.099,.053,navy,.42);
     if(c===red){
       n(-.174,-.046,.204,.172,0xa78455,-.267);n(-.174,-.046,.059,.059,ink);
       n(.143,.012,.338,.036,reed,.249);
     }else{
       for(const k of [-1,1])n(k*.128,-.213,.17,.073,white,k*.499);
     }
   }
   for(let j=0;j<64;j++){
     const x=.94+r(j+21)*5.07,y=.88+r(j*2.9)*1.63;
     oval(x,y,.018+r(j+3.1)*.067,.011+r(j*7.7)*.043,j%3?lime:0x9f9e8d,j*24);
   }
   // The top-right patch has lost its render and reveals individual bricks.
   for(let j=0;j<6;j++)for(let i=0;i<5;i++){
     if((i-2)**2+.61*(j-2.37)**2>5.28+r(j*11+i))continue;
     b.box(5.439+i*.213+(j%2)*.108,2.273+j*.086,.142,.206,.081,.037,j%2?0xa4896b:0x967b5f,'stone');
   }
 }
 function shelter(w,side,info){
   // A narrow over-door hood intersects the pitched blue open shelter.
   const wall=side.builder(w),f=frame(...side.p(11.934,.012),side.angle-PI/2);
   const b=f.builder(w);
   sign(side,w,doorX);
   wall.box(doorX,3.221,.912,2.305,.131,1.966,0x928e7d,'stone',0,.054);
   wall.box(doorX,3.154,1.883,2.363,.143,.048,0x6a6456,'metal');
   for(const k of [-1,1]){
     const u=doorX+k*.962;
     wall.rod(u,.03,1.814,u,3.107,1.814,.048,coat,'metal',12);
     wall.rod(u,.013,1.814,u,.367,1.814,.051,iron,'rust',12);
     wall.block(u,1.814,.116,.116);
   }
   for(let j=0;j<3;j++){
     const h=.126*(3-j),v=1.148+.278*j;
     wall.box(doorX,h/2,v/2,1.767,h,v,0x8b8170,'stone');
     wall.box(doorX,h-.016,v,1.812,.036,.078,0x9c9788,'concrete');
   }
   b.box(3.355,1.575,0,6.818,3.26,.224,0xaaa79c,'nurseryLime');
   b.block(3.355,0,6.818,.235);
   b.box(3.392,.231,.125,6.805,.443,.089,0x7d715d,'stone');
   b.box(6.676,1.38,.472,.186,2.81,.848,0xa7a391,'nurseryLime');
   b.block(6.676,.472,.187,.846);
   painting(w,f,b);
   // Four longitudinal joists and split planks, irregular moss islands,
   // one board missing ahead of the remnants of a pedal toy.
   const top=a,wid=6.775,depth=3.693;
   w.field.register(f.rect(wid/2,depth/2,wid,depth),'covered');
   for(let i=0;i<4;i++)b.box(wid/2,.083,.234+i*1.056,wid,.149,.124,0x564633,'wood');
   b.box(wid/2,.043,depth/2,wid,.085,depth,0x383528,'dark');
   for(let j=0;j<42;j++){
     const u=.084+j*.161;
     const split=j>=21&&j<=25;
     const spans=split?[[.122,1.626+r(j)*.141],[2.168-r(j+.52)*.316,3.674]]:[[.122,3.671]];
     for(const [start,end]of spans){
       b.box(u,top-.036+.013*r(j*8.15),(start+end)/2,.155,.069,end-start,r(j)>.5?0x746749:0x5c513b,'wood',.009*(r(j+1)-.5),.016*(r(j)-.5),.062*(r(j+.2)-.5));
     }
     for(const v of [.248,3.412])b.rod(u-.033,a-.019,v,u-.033,a+.015,v,.009,iron,'rust',6);
     for(let k=0;k<8;k++){
       const v=.23+r(j*28+k+.37)*3.159;
       if(split&&v>1.41&&v<2.25)continue;
       if(r(j+k*6)<.34)continue;
       b.box(u-.03+.054*r(k+j),a+.011,v,.062+r(j+k)*.079,.024,.094+r(j+k*3)*.286,k%3?0x5c5b2b:0x746526,'stone',.137*sin(k+j),.002,.048);
     }
   }
   for(let j=0;j<92;j++){
     const t=r(j+41)*PI*2,u=.366+6.142*r(j+.17),v=.277+r(j*12.01)*3.28;
     const du=.13*cos(t),dv=.117*sin(t);
     tri(w,'nurseryLeaf',f,[u,a+.037,v],[u+.5*du-.52*dv,a+.064,v+.5*dv+.51*du],[u+du,a+.033,v+dv],
       [0x6a4226,0x83512c,0x8d7348,0x8a5a2c][j%4]);
   }
   for(const u of [.199,2.879,6.572]){
     b.rod(u,a,3.511,u+.037,3.461,3.521,.042,coat,'metal',12);b.block(u,3.513,.121,.121);
     b.rod(u,a,3.511,u+.003,.63,3.514,.044,iron,'rust',10);
     b.box(u,3.377,3.5,.161,.086,.211,blue,'wood');
   }
   b.box(wid/2,3.179,.154,wid+.187,.184,.131,blue,'wood');
   b.box(wid/2,3.413,3.532,wid+.272,.182,.13,blue,'wood');
   for(let j=0;j<11;j++)b.box(.055+j*.663,3.363,1.887,.103,.155,3.99,blue,'wood',0,-.072);
   for(let j=0;j<23;j++){
     const z=-.072+j*.18;
     b.box(wid/2,3.339+.072*z,z,wid+.308,.092,.183,j%3?0x557683:0x597789,'wood',0,-.072);
     b.box(wid/2,3.425+.072*z,z,wid+.319,.104,.186,j%4?0x676342:0x6b6852,'stone',0,-.072);
   }
   for(let j=0;j<5;j++){
     b.box(.469+1.365*j,.472,.23,.087,.751,.085,0x944435,'metal');
     b.box(.47+1.365*j,.434,.36,.078,.092,.443,iron,'rust');
   }
   b.box(3.218,.539,.36,5.984,.057,.332,0x727d55,'wood');
   b.block(3.218,.337,5.971,.392);
   cycle(w,f,3.976,1.864,info);
   // Both the low deck and the three treads are reachable, but not the room.
   const old=w.field.stepAt?.bind(w.field);
   w.field.stepAt=(x,z)=>{
     if(x < -1340||x > -1290||z < -371||z > -328)return old?.(x,z)||0;
     const [u,v]=f.uv(x,z);
     if(u>=0&&u<=wid&&v>0&&v<depth)return a;
     const [dx,dz]=side.uv(x,z);
     if(abs(dx-doorX)<.901&&dz>0&&dz<1.735)return dz<1.207?.378:dz<1.484?.252:.126;
     return old?.(x,z)||0;
   };
   info.frame=[f.x,f.z,f.angle];
 }
 function secondDoor(w,f){
   const b=f.builder(w),x=9.584;
   for(const d of [-1,1]){
     const u=x+d*.874;
     b.rod(u,.041,1.205,u,3.012,1.205,.056,coat,'metal',10);
     b.block(u,1.205,.121,.121);
   }
   b.box(x,3.065,.651,2.376,.161,1.621,0x9e9c8a,'stone');
   b.box(x,.169,.619,1.713,.344,1.351,0x847b65,'stone');
   b.block(x,.619,1.71,1.354);
 }
 function extra(w,s,stats){
   shelter(w,s.sides[3],stats);secondDoor(w,s.sides[21]);
   // Rusty rail glimpsed through the upstairs window opposite the group room.
   const b=s.sides[27].builder(w);
   b.box(6.333,3.616,.678,5.995,.193,1.455,0x746f62,'stone');
   for(let j=0;j<6;j++)b.rod(3.42+j*1.167,3.69,1.309,3.42+j*1.167,4.773,1.309,.023,iron,'rust');
   for(let j=0;j<4;j++)b.box(6.332,3.882+j*.29,1.313,5.932,.05,.04,iron,'rust');
   for(const x of [3.513,9.12]){
     b.rod(x,0,1.198,x,3.559,1.198,.083,smoke,'concrete',10);
     b.block(x,1.198,.17,.17);
     for(const y of [4.1,4.478,4.747])b.box(x,y,.63,.038,.045,1.314,iron,'rust');
   }
 }
 const cfg={seed:13,pale:0xe1dfd7,mid:0xd9dcd5,rim:0xc2c3bd,
     vents:[[-30.167,8.413,.809],[21.5,-6.564,1.487],[13.346,-8.316,1.119]],row,extra};
 window.buildGoldfish=(w,a)=>{
   if(a.id!==id)return false;
   w.goldfishAudit=envelope(w,a,s,cfg);
   return true;
 };
})();
