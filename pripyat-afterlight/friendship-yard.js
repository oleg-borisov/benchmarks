/* Separate playground: Forgotten Chernobyl / No. 6, frames 04 and 51–53.
 * Orientation and positions relative to the main building are approximate.
 */
(() => {
 'use strict';
 const {PI,abs,sqrt,sin,cos,min,max,hypot}=Math;
 const {frame,noise}=NurseryForm;
 const shades=[0xc79588,0xb87f77,0xd29995,0xab786f,0xcd9489,0xc39083];
 const iron=0x77523c,yellow=0xc09537,teal=0x44796c;
 function build(w,local,out){
   const f=frame(...local.p(43.55,32.774),local.angle+PI+.562);
   const b=f.builder(w),signs=[-1,1];
   const stats=out.yard={masonry:0,portals:0,tread:0,x:f.x,z:f.z,yaw:f.angle};
   const face=(a,b,c,k)=>{
     const uv=q=>[(q[0]+q[2]*.74)*.84,(q[1]+q[2]*.54)*.98];
     w.triangle('druzhbaFired',f.vertex(...a),f.vertex(...b),f.vertex(...c),uv(a),uv(b),uv(c),k);
   };
   const quad=(a,b,c,d,k)=>{face(a,b,c,k);face(a,c,d,k)};
   const h=.082;
   function course(a,z,edge,j,d,k=0){
     if(edge-a<.014)return;
     // A recessed lime bed and staggered blocks; sporadic projecting courses.
     const y=.019+h*(j+.5);
     b.box((a+edge)/2,y,z,edge-a,h+.001,d-.022,0x806d5d,'stone');
     let x=a,i=0;
     while(x<edge-.014){
       const end=min(edge,x+(!i&&j%2?.127:.252));
       const seed=101*j+7*i+z*79+a*11;
       const pick=shades[Math.floor(noise(seed)*6)];
       b.box((x+end)*.5,y,z,end-x-.006,h-.008,d+.006+noise(seed*2.347)*.012,
         k||((j>20&&noise(seed*2.11)<.193)?0x897157:pick),'concrete',0,0,(noise(seed*31)-.5)*.023);
       x=end;i++;stats.masonry++;
     }
   }
   function pier(x,y,r,zA,zB,half=false,trim=.079){
     const n=half?14:28;
     const q=(ang,R,Z)=>[x+R*cos(ang),y+R*sin(ang),Z];
     for(let i=0;i<n;i++){
       const a=PI*i/14,u=PI*(i+1)/14;
       const A=q(a,r,zA),B=q(u,r,zA),C=q(u,r,zB),D=q(a,r,zB);
       quad(A,B,C,D,half?0x794d3d:0x5e493e);
       for(const z of [zA,zB]){
         quad(q(a,r,z),q(u,r,z),q(u,r+trim,z),q(a,r+trim,z),0x6a5246);
         const off=z+(z===zA?.008:-.008);
         quad(q(a+.011,r,off),q(u-.011,r,off),q(u-.011,r+trim,off),
             q(a+.011,r+trim,off),shades[(i*11)%6]);
       }
     }
     stats.portals++;
   }
   // The openings are gaps between real masonry courses with radial brick
   // jambs and tunnel liners. The main arch is child-height, not an adult route.
   for(let j=0;j<24;j++){
     const y=.019+h*(j+.5),ornate=[0,5,9,13,17,21,23].includes(j);
     const d=ornate?.291:.241,X=ornate?1.086:1.034;
     const door=.392,half=y<1.064?door:sqrt(max(0,door**2-(y-1.064)**2));
     if(half){
       course(-X,.725,-half,j,d);
       course(half,.725,X,j,d);
     }else course(-X,.725,X,j,d);
     course(-X,-.717,X,j,d);
     const halfWidth=ornate?.273:.219;
     for(const sign of signs){
       b.box(sign*(X-.12),y,0,halfWidth,h-.004,1.214,shades[(j*7)%6],'concrete');
       if(j>=23)continue;
       const reach=3.032-j*.083;
       const opening=sqrt(max(0,.302**2-(y-.436)**2));
       const segment=(lo,hi,z)=>course(sign>0?lo:-hi,z,sign>0?hi:-lo,j,.172);
       for(const z of [.377,-.367]){
         if(opening){
           segment(X-.012,1.554-opening,z);
           segment(1.554+opening,reach,z);
         }else segment(X-.012,reach,z);
       }
       const A=1.996-j*.083;
       if(j<22)b.box(sign*(1.042+A),y+.024,0,.117,.081,.896,j%4?0xbb8976:0x877557,'stone');
     }
   }
   pier(0,1.064,.372,.874,.581,true,.094);
   for(const k of signs)pier(k*1.554,.436,.272,.494,-.469,false,.067);
   b.box(0,1.996,0,2.117,.106,1.634,0xb17f72,'stone');
   for(const k of signs){
     b.box(k*2.039,1.011,.011,2.764,.063,.844,0x8e754e,'stone',0,0,-k*.773);
     for(let j=0;j<10;j++){
       const x=1.116+j*.202;
       b.box(k*x,1.931-j*.197,.09*noise(j*5),.13+.14*noise(j+.661),.057,.51*noise(j*4.71)+.214,
         0x686531,'stone',0,0,-k*.741);
     }
   }
   // Small lantern above the parapet with four corner piers, yellow hip cap.
   for(const i of signs)for(const j of signs)
     for(let n=0;n<8;n++)
       b.box(i*.289,2.067+n*.085,j*.279,.19,.082,.182,shades[(n+3)%6],'concrete');
   for(const sign of signs){
     b.box(0,2.727,sign*.282,.767,.164,.186,0xbe8d80,'concrete');
     b.box(sign*.289,2.727,0,.183,.164,.738,0xc9968d,'concrete');
   }
   b.box(0,2.812,0,.881,.085,.863,0xbc8e39,'metal');
   const apex=[0,3.126,0];
   for(const k of signs){
     face([-.461,2.841,k*.466],[.461,2.841,k*.466],apex,0xd4a03e);
     face([k*.461,2.841,-.466],[k*.461,2.841,.466],apex,0xbe8e31);
   }
   b.block(0,0,2.156,1.734);
   for(const sign of signs)b.block(2.067*sign,.011,1.995,.935);
   w.field.register(f.rect(0,.011,6.141,1.86),'covered');
   // The separate, faded blue A-frame with a dark opening low in the gable.
   const x=3.814,z=-3.41,width=1.45,depth=2.013,H=1.684;
   for(const k of signs){
     const tilt=k*Math.atan2(H,width*.5);
     for(let j=0;j<9;j++){
       b.box(x+k*width*.25,.875,z+depth*((j+.5)/9-.5),hypot(H,width*.5),.038,
         depth/9-.006,j%3?0x6a8590:0x728998,'wood',0,0,-tilt);
     }
     for(const n of signs)b.box(x+k*width*.25,.875,z+n*depth*.5,hypot(H,width*.5)+.086,.072,.077,iron,'rust',0,0,-tilt);
   }
   for(let j=0;j<12;j++){
     const a=((j+.5)/12-.5)*width,lo=abs(a)<.232?.303:.045,hi=H*(1-2*abs(a)/width)+.052;
     b.box(x+a,(lo+hi)*.5,z+.949,width/12-.006,hi-lo,.039,j%2?0x779587:0x789384,'wood');
   }
   face([x-width*.5,.018,z-depth*.5],[x+width*.5,.018,z-depth*.5],[x,H,z-depth*.5],0x526962);
   b.block(x,z,width,depth);
   // Painted ladder and a suspended tyre. Both beads, the tread, recesses
   // and the steel rims follow the cross-section, not a texture on a disk.
   const Y=2.181,u=-4.385,v=-.291;
   for(const k of signs)for(const l of signs){
     const a=u+k*.478,t=v+l*.936;
     b.rod(a,0,t,a,Y,t,.035,yellow,'rust',9);
     b.block(a,t,.079,.079);
     b.rod(a,Y,t,a,Y,v,.031,teal,'rust',8);
   }
   for(let j=0;j<7;j++){
     const t=v-.92+j*.307;
     b.rod(u-.478,Y,t,u+.478,Y,t,.026,iron,'rust',8);
     b.rod(u-.475,.238+j*.27,v-.934,u+.475,.238+j*.27,v-.934,.026,j%3?yellow:iron,'rust',8);
   }
   const centre=1.063,d=v+.931;
   b.rod(u,centre+.403,d,u,Y,d,.017,0x8b7b62,'wood',7);
   const profile=[[.166,-.05],[.181,-.078],[.277,-.089],[.34,-.063],[.35,0],
     [.34,.063],[.277,.089],[.181,.078],[.166,.05],[.166,-.05]];
   const tyre=(a,[r,z])=>[u+r*cos(a),centre+r*sin(a),d+z];
   for(let i=0;i<56;i++){
     const a=i*PI/28,c=(i+1)*PI/28;
     for(let j=1;j<profile.length;j++){
       const p=profile[j-1],q=profile[j],color=j===9?0x272721:noise(i+j*71)<.135?0x4d5040:0x668778;
       quad(tyre(a,p),tyre(c,p),tyre(c,q),tyre(a,q),color);
     }
     b.box(u+.345*cos(a),centre+.345*sin(a),d,.028,.029,.177,i%5?0x668774:0x404c3b,'concrete',0,0,a);
     stats.tread++;
   }
   b.block(u,d,.728,.191);
 }
 window.buildFriendshipYard=build;
})();
