/* No. 15 «Яблонька» / former Radek. OSM w443438072 inside w448514555.
 * Radek 01–03 (1 Nov 2017) and Adam X A2888–A2903 (10 Apr 2015).
 * The assignment of specific corner details to these wings is inferred.
 */
(()=>{
 'use strict';
 const {PI,sin,cos,min,max,hypot}=Math;
 const {bank,tri,survey,gradePad,envelope,noise:r,base,step}=NurseryForm;
 const id='w443438072',s=survey(PRIPYAT_MAP.buildings.find(o=>o.id===id));
 if(!s)return;
 gradePad(s);
 const iron=0x774938,steel=0x54413b,ash=0x9c9587,ivory=0xb9b2a1;
 const top=base+step;
 // Sewn into each wall strip; no floating window rectangles or black back wall.
 function row(i,k,L){
   if(i===19)return [
     {x:.894,width:1.021,n:1,exit:!!k},
     ...[2.781,5.305,8.083,10.919,13.787].map(x=>({x,width:2.194,n:2})),
     {x:17.24,width:1.467,n:1}
   ];
   if(i===18)return k?[]:[{x:6.968,width:2.205,n:2}];
   if(i===17){
     const q=bank(L,7,2,.143,.802);
     if(!k)q[4]={x:q[4].x,width:1.46,exit:true};
     return q;
   }
   if(i===5){
     const q=bank(L,7,2,.248,.801);
     if(k)q[0]={x:q[0].x,width:1.31,exit:true};
     return q;
   }
   if([0,4,11,14,25].includes(i))return k?[]:[{x:L*.32,width:2.28,n:2}];
   if([6,9,20,23].includes(i))return [];
   if(i===2||i===16)return bank(L,8,2,.179,.845);
   if(i===8||i===22)return [{x:L*.49,width:2.4,n:2}];
   const pairs=[0,5,0,6,0,0,0,2,0,0,4,0,5,3,0,6,0,0,0,0,0,3,0,0,5,0,5,3];
   return bank(L,pairs[i],2,.28,.792);
 }
 function platform(w,f,x,stairs){
   const b=f.builder(w),ox=x-.714,ex=x+.782,front=1.142;
   const rod=(a,d,r,k=steel)=>b.rod(...a,...d,r,k,'rust',8);
   for(const u of [ox+.038,ex-.038]){
     b.rod(u,.03,front-.093,u,top-.179,front-.093,.088,ash,'concrete',12);
     b.block(u,front-.093,.157,.157);
     for(const y of [.11,top-.242]){
       b.box(u,y,front-.093,.23,.093,.23,iron,'rust');
       for(let j=0;j<4;j++)b.box(u+cos(j*PI/2)*.084,y+.034,front-.093+sin(j*PI/2)*.084,.033,.068,.033,ash,'metal');
     }
     b.box(u,top-.114,.55,.114,.139,1.255,steel,'rust');
     for(const v of [.047,front])rod([u,top-.176,v],[u,top+1.12,v],.023);
     for(let j=0;j<4;j++){
       if(stairs&&u>x)continue;
       const y=top+.23+j*.285;
       b.box(u,y,.597,.034,.045,1.113,iron,'rust');
     }
   }
   b.box(x,top-.129,.55,1.565,.175,1.192,0x645648,'rust');
   for(let j=0;j<14;j++)b.box(ox+j*.107+.05,top-.035,.576,.103,.057,1.113,0x70695a,'stone',0,(r(j)-.5)*.021);
   for(const j of [0,1,2,3]){
     const y=top+.23+j*.285;
     b.box(x,y,front,1.522,.041,.045,j===3?steel:iron,'rust',0,0,(r(j+17)-.5)*.041);
     for(const u of [ox+.039,ex-.042])b.box(u,y,front+.029,.076,.073,.018,0x95543e,'rust');
   }
   if(!stairs)return;
   // The A2903 window shows an external stair. This run and the connection
   // to the landing are an interpretation; the steep remnant is blocked.
   const run=4.94,low=.146;
   for(const v of [.139,1.045]){
     b.box(ex+run*.5,(top+low)*.5-.103,v,hypot(run,top-low),.17,.064,steel,'rust',0,0,-Math.atan2(top-low,run));
     rod([ex,top+1.065,v],[ex+run,1.168,v],.028);
     rod([ex,top+.504,v],[ex+run,.597,v],.017,iron);
     for(let j=0;j<=5;j++){
       const t=j/5,y=top*(1-t)+low*t;
       rod([ex+run*t,y-.062,v],[ex+run*t,y+1.037,v],.024);
     }
   }
   for(let i=0;i<19;i++){
     const y=top-(top-low)*(i+1)/19,u=ex+(i+.5)*run/19;
     b.box(u,y-.037,.588,.256,.052,.947,iron,'rust');
     b.box(u+.129,y-.051,.588,.037,.091,.947,steel,'rust');
   }
   b.block(ex+run*.5,.589,run,.972);
 }
 function failedCanopy(w,f,info){
   const b=f.builder(w),x=bank(f.length,7,2,.143,.802)[4].x;
   // The intact red legs and lintels do not follow the collapsed sheet.
   for(const sign of [-1,1]){
     const u=x+sign*1.383;
     b.rod(u,-.064,1.887,u+.018*sign,3.187,1.9,.062,0x833e32,'rust',12);
     b.box(u,.044,1.887,.282,.192,.315,0x77705a,'stone');
     b.block(u,1.887,.22,.21);
     b.box(u,3.188,.938,.086,.093,1.956,steel,'rust');
     b.box(u,3.12,1.89,.165,.068,.188,lead,'metal');
     for(let j=0;j<19;j++){
       const y=.18+.141*j,t=5.1*r(j+sign);
       b.box(u+cos(t)*.051,y,1.889+sin(t)*.058,.047,.048+r(j)*.123,.013,0x674335,'rust',t,.033,.062);
     }
   }
   b.box(x,3.13,1.913,2.898,.133,.084,steel,'rust');
   b.box(x,3.193,.064,2.948,.148,.317,iron,'rust');
   const p=(u,v)=>{
     // Corrugation runs down the fall line. Folds in the two free ends,
     // bent lower lip, distinct peaks, valleys and moss in the grooves.
     const amp=.051*cos(2*PI*11*u);
     const turn=v*v*.233-.09*sin(v*PI);
     const t=u-.5;
     return [x+t*1.989+v*.424+.066*v*sin(PI*u),
       3.231-2.81*v-.56*sin(v*PI)-.129*u-.162*v*v+.163*t*v+amp*(1-v),
       .131+1.108*v+turn+.694*v*v+.19*t+.089*sin(PI*v)+amp*v];
   };
   const nx=88,ny=22;
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
     const u=i/nx,v=j/ny;
     const a=p(u,v),b0=p(u+1/nx,v),c=p(u+1/nx,v+1/ny),d=p(u,v+1/ny);
     const color=(i+1)%8<3?0x998e76:(i+2)%8<6?0x605943:0x626046;
     tri(w,'nurserySheet',f,a,b0,c,color);tri(w,'nurserySheet',f,a,c,d,color);
     info.sheetFaces+=2;
     if(i%8===4&&r(i*11+j)>.38){
       const mid=p(u+.004,v+.02);
       b.box(mid[0],mid[1]+.014,mid[2]+.025,.044+r(i+j)*.092,.024,.062,r(i+j)>.71?0x696b35:0x544c29,'stone',.38,1.43-v*1.2,.09);
     }
   }
   for(const u of [0,1]){
     for(let j=0;j<11;j++)b.rod(...p(u,j/11),...p(u,(j+1)/11),.027,steel,'rust');
   }
   // The detached window and timber are also present on the November image.
   for(const u of [-.855,.09]){
     b.rod(x+u-.25,.265,1.87,x+u-.606,2.627,.385,.056,ash,'wood',6);
     for(const v of [.1,.8]){
       const y=.265+2.362*v;
       b.box(x-.606-.355*v,y,1.87-1.48*v,.995,.092,.062,ivory,'wood',0,-.55,.091);
     }
   }
   for(let j=0;j<3;j++){
     b.box(x,.111+j*.103,.729-j*.239,2.61,.12,1.562-j*.469,0x7d7462,'stone');
   }
   b.block(x,.895,2.312,1.81);
   b.block(x+.42,1.98,1.97,.553);
   for(let j=0;j<63;j++){
     const z=.728+2.013*r(j+75.6),u=x+(r(j*3.1)-.5)*3.639;
     if(z<1.6&&Math.abs(u-x)<1.334)continue;
     b.box(u,.033+r(j)*.037,z,.093+.196*r(j+.126),.046,.048+.134*r(j+221),r(j)>.57?0x75624b:0x66573c,'stone',j*5.14,.017,j*.0088);
   }
   info.canopy=[...f.p(x,1.55)];
 }
 const lead=0x51483e;
 // Small, empty wooden cots seen inside the wing, no dolls or human figures.
 function cots(f,w,info){
   const b=f.builder(w);
   for(const [x,z,k] of [[3.92,-1.092,.247],[5.313,-2.636,-.127],[6.36,-1.18,-.204],[7.388,-2.6,.47]]){
     const c=cos(k),s=sin(k),color=0x957958;
     const box=(u,y,v,a,bh,d)=>b.box(x+c*u+s*v,base+y,z-s*u+c*v,a,bh,d,color,'wood',k);
     box(0,.271,0,.733,.117,1.394);
     for(const t of [-1,1]){
       for(const y of [.333,.985])box(.348*t,y,0,.035,.054,1.361);
       box(0,.9,t*.677,.712,.158,.039);
       for(const u of [-1,1])box(.348*u,.521,t*.676,.05,1.018,.049);
       for(let i=0;i<9;i++)box(.349*t,.65,-.571+.143*i,.021,.64,.028);
     }
     info.cots++;
   }
 }
 // The small wind-bent saplings belong only to this court. They do not use
 // the global city RNG. A few papery leaves still cling to the lower twigs.
 function scrub(w,f,u,v,height,seed){
   const b=f.builder(w);
   const p=(i,t)=>[u+sin(seed)*.29*t+sin(i+seed)*.076,t*height,v+cos(seed)*.47*t];
   const trace=(a,d,radius,color)=>b.rod(...a,...d,radius,color,'wood',6);
   for(let j=0;j<8;j++){
     const a=p(j,j/8),d=p(j+1,(j+1)/8);
     trace(a,d,.048-j*.005,seed%2?0xa9a090:0x534031);
     if(j<2)continue;
     for(let k=0;k<3;k++){
       const angle=seed+j*1.78+k*2.176;
       const tip=[a[0]+sin(angle)*(.61+r(j+k)*.54),a[1]+.96,a[2]+cos(angle)*.66];
       const mid=[.45*a[0]+.55*tip[0],a[1]+.39,.45*a[2]+.55*tip[2]-.08];
       trace(a,mid,.014,0x4d4234);trace(mid,tip,.0084,0x564633);
       for(let t=0;t<3;t++){
         const end=[tip[0]+.313*sin(angle+t*2),tip[1]+.226+.421*r(t+j),tip[2]+.328*cos(angle+t*2)];
         trace(t===1?mid:tip,end,.0047,0x493b2b);
         if(r(t+seed+k+j)<.42)continue;
         for(let m=0;m<7;m++){
           const len=.071+r(m+j+k)*.082,y=end[1]-.061*m;
           const px=end[0]+.063*sin(m*3.205),pz=end[2]+.066*cos(m*3.205);
           const du=len*sin(angle+4.16*m),dv=len*cos(angle+4.16*m);
           const p0=[px,y,pz],p1=[px+.5*du+.37*dv,y-.031,pz+.5*dv-.37*du],p2=[px+du,y-.095,pz+dv];
           const p3=[px+.56*du-.28*dv,y-.05,pz+.56*dv+.28*du];
           const color=[0x865330,0x72442b,0x86672f,0x634936,0x8e752d][(m+j+seed)%5];
           tri(w,'nurseryLeaf',f,p0,p1,p2,color);tri(w,'nurseryLeaf',f,p0,p2,p3,color);
         }
       }
     }
   }
   b.block(u,v,.115,.115);
 }
 function detail(w,s,audit){
   Object.assign(audit,{sheetFaces:0,cots:0});
   platform(w,s.sides[19],.894,false);
   platform(w,s.sides[5],bank(s.sides[5].length,7,2,.248)[0].x,true);
   failedCanopy(w,s.sides[17],audit);cots(s.sides[5],w,audit);
   for(const args of [[-8.45,-8.22,5.97,7],[-7.42,-12.04,3.64,4],[-6.943,-19.52,4.52,8],
      [-23.073,-21.086,5.672,9],[-23.624,-14.442,4.65,5],[-25.12,-6.258,6.21,6],[24.995,16.56,6.31,1]])scrub(w,s.local,...args);
 }
 const cfg={seed:15,pale:0xe0ded8,mid:0xd9d8d1,rim:0xc9c7bf,
     vents:[[-17,-9.6,1.74],[13.46,11.86,1.33],[8.65,1.26,.934]],row,extra:detail};
 window.buildYablonka=(w,a)=>{
   if(a.id!==id)return false;
   w.yablonkaAudit=envelope(w,a,s,cfg);
   return true;
 };
})();
