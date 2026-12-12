/* Playground at 16-A. The two street-facing fence runs follow portions
 * of OSM w776620975 (© OpenStreetMap contributors, ODbL 1.0); the flights,
 * local break, shelter, slide and branches are visual estimates. */
(()=>{
 'use strict';
 const {PI,hypot,sin,cos,abs,min,max}=Math;
 const {frame,noise}=NurseryForm;
 const pair=[-1,1],iron=0x875338,lead=0x665b50,blue=0x6a8082,sage=0x90947e;
 const front=[[289.389,177.554],[325.03,177.843],[402.253,125.931]];
 // Rounded wire loops: bent 3-sided tube, joined across every segment.
 // No billboards or transparency masks between the uprights.
 function wire(w,f,x,y,z,radius,thick,c){
   const count=12,verts=[];
   for(let j=0;j<count;j++){
     const a=2*PI*j/count;
     verts.push([0,1,2].map(k=>{
       const phi=k*2*PI/3,r=radius+thick*cos(phi);
       return f.vertex(x+r*cos(a),y+r*sin(a),z+thick*sin(phi));
     }));
   }
   for(let j=0;j<count;j++)for(let k=0;k<3;k++){
     const a=verts[j],b=verts[(j+1)%count],h=(k+1)%3;
     w.triangle('sunshineWire',a[k],b[k],b[h],[0,0],[1,0],[1,1],c);
     w.triangle('sunshineWire',a[k],b[h],a[h],[0,0],[1,1],[0,1],c);
   }
 }
 function fence(w,F,o){
   function run(a,c,start,end,n,seed){
     const angle=Math.atan2(a[1]-c[1],c[0]-a[0]),f=frame(...a,angle),b=f.builder(w);
     const L=(end-start)/n;
     o.panels+=n;
     // Keep the collider short at each broken end; never bridge the gate.
     b.block((start+end)/2,0,end-start,.076);
     for(let j=0;j<=n;j++){
       const x=start+j*L,key=seed+j*27,t=noise(key+.08);
       const color=t>.32?blue:iron;
       const rod=(u,y,v,k,r=.015,m=color,z=.0)=>b.rod(x+u,y,z,x+v,k,z,r,m,'rust',5);
       b.box(x,.237,0,.053,.577,.069,iron,'rust');
       b.box(x,.073,0,.144,.146,.168,0x897761,'stone');
       if(j===0||j===n){
         b.box(x,.731,0,.064,1.495,.069,color,'metal');
         const d=j===0?1:-1;
         rod(0,1.293,d*.671,1.293,.026);
         continue;
       }
       // Welded fan: a small stepped foot, sloping flats, five curls.
       for(const s of pair){
         rod(.068*s,.342,.628*s,1.295,.025);
         rod(.154*s,.306,.703*s,1.29,.017);
         rod(.337*s,.071,.152*s,.384,.015,iron);
       }
       for(let h=0;h<3;h++)rod(-.296+.051*h,.14+.085*h,.296-.051*h,.14+.085*h,.013);
       const tilt=.042*(t-.5);
       for(let k=-2;k<=2;k++){
         const u=k*.199,v=1.145-.014*k*k+tilt;
         if(noise(key+k*2.7+.51)>.071){
           wire(w,f,x+u,v,.012,.098,.0125,k%2?lead:color);o.loops++;
         }
         if(abs(k)<2)rod(k*.047,.389,u,v-.092,.012);
       }
       rod(-.387,.949,0,1.03,.013);
       rod(0,1.03,.387,.949,.013);
     }
     for(let j=0;j<n;j++){
       const mid=start+(j+.5)*L,bend=noise(seed+16.1*j);
       for(const [h,width]of [[.071,L-.002],[1.294,L-1.228]])
         b.box(mid,h,0,width,.048,.045,bend>.24?blue:iron,'rust',0,0,h>1?.023*(bend-.5):0);
     }
   }
   const [P,A,B]=front;
   const L=Zone.dist(...A,...B),side=Zone.dist(...P,...A);
   const proj=frame(...A,Math.atan2(A[1]-B[1],B[0]-A[0]));
   const u=proj.uv(343.12,168.79)[0];
   run(P,A,0,side,11,101);
   run(A,B,0,u-1.664,6,103);
   run(A,B,u+1.664,L,23,105);
   o.gate=proj.p(u,0);
   o.clearance=3.328;
   // A narrow continuation of the existing path inside the gap. It is
   // not presented as a traced road. Divisions are real slab joints.
   const [x,z]=F.uv(...o.gate);
   const b=F.builder(w);
   for(let j=0;j<10;j++){
     const v=z+.793-j*1.117;
     b.box(x+.041*sin(j),.011,v,2.067,.075,1.103,0x827867,'stone',.008*sin(j));
   }
   w.field.register(F.rect(x,z-4.262,2.113,11.418),'covered');
 }
 function shade(w,F,o){
   const f=frame(...F.p(5.773,6.572),F.angle+.035),b=f.builder(w);
   const L=7.188,D=3.719,T=2.477;
   o.shed=[f.x,f.z,f.angle];
   b.box(0,.01,0,L+.169,.178,D+.181,0x847b6d,'stone');
   w.field.register(f.rect(0,0,L+.162,D+.168),'covered');
   const roof=(x,z)=>T+.059*x+.009*z;
   const rod=(x,y,z,u,h,v,r=.022,c=iron)=>b.rod(x,y,z,u,h,v,r,c,'rust',7);
   for(const k of pair){
     const z=k*D/2;
     rod(-L*.5,roof(-L*.5,z),z,L*.5,roof(L*.5,z),z,.049,lead);
     for(let j=0;j<5;j++){
       const x=L*(j-2)/4,h=roof(x,z);
       rod(x,.021,z,x,h,z,.039,j%2?blue:iron);
       b.box(x,.191,z,.145,.266,.151,0x786952,'stone');b.block(x,z,.146,.147);
       if(k===1){
         rod(x,roof(x,-z),-z,x,h,z,.037);
         for(const s of pair){
           if(j+s<0||j+s>4)continue;
           rod(x,h-.406,z,x+.52*s,h+.019*s,z,.018);
         }
       }
     }
   }
   // The sloping canopy and screens are independent from Ivushka's gable.
   // Wavy edges, narrow metal seams, one missing board near the lower eave.
   for(let j=0;j<54;j++){
     const x=(j-26.5)*.148;
     const c=j%14<6?0x969789:0x858678;
     const l=j===8?3.462:D+.594;
     b.box(x,roof(x,0)+.064,j===8?-.418:0,.152,.04,l,c,'metal',0,-.009,.059);
     b.box(x+.071,roof(x,0)+.085,j===8?-.418:0,.028,.034,l,lead,'metal',0,-.009,.059);
   }
   for(const k of pair){
     const z=k*(D/2+.299);
     b.box(0,roof(0,z),z,L+.845,.123,.052,0xa38953,'wood',0,0,.059);
   }
   // Lower perimeter of the old pavilion: rectangular welded panels
   // with infill boards. The large open end faces the sand pit.
   function screen(x0,x1,z){
     const L=x1-x0;
     for(const h of [.181,.962])b.box(x0+L*.5,h,z,L,.059,.066,blue,'metal');
     const n=Math.floor(L/.258);
     for(let j=0;j<n;j++){
       const x=x0+(j+.5)*L/n;
       if(j===6||j===9)continue;
       b.box(x,.561,z,L/n-.014,.718,.034,j%4?0x768176:0x9a855a,'wood',0,0,.024*(noise(j)-.5));
     }
     for(let j=0;j<8;j++){
       const x=x0+L*(j+.5)/8;
       b.box(x,.566,z+.027,.026,.743,.038,j%2?sage:iron,'metal');
       b.box(x+L/32,.357+.171*(j%3),z+.035,L/16,.028,.042,blue,'metal');
     }
     b.block(x0+L/2,z,L,.076);
   }
   screen(-L/2,L/2,D/2);screen(-L/2,L/4,-D/2);
   b.box(-L/2,1.097,0,.105,2.071,D,0x785b48,'wood');
   b.block(-L/2,0,.108,D);
   for(let j=0;j<10;j++)b.box(-L/2+.064,1.096,(j-4.5)*D/10,.027,2.072,D/10-.014,0x8e7859,'wood');
   b.box(-L*.108,.493,1.534,L*.657,.072,.426,0x805a41,'wood');
   for(const x of [-2.734,-.881,.706,1.472])b.box(x,.295,1.53,.129,.406,.393,0x775538,'wood');
   b.block(-L*.108,1.531,L*.655,.431);
   const previous=w.field.stepAt?.bind(w.field);
   w.field.stepAt=(x,z)=>{
     if(abs(x-f.x)<5&&abs(z-f.z)<5){
       const [a,c]=f.uv(x,z);if(abs(a)<L*.5+.084&&abs(c)<D*.5+.091)return .099;
     }
     return previous?.(x,z)||0;
   };
 }
 function slide(w,F,o){
   const f=frame(...F.p(13.612,7.166),F.angle-.034),b=f.builder(w);
   o.slide=[f.x,f.z,f.angle];
   const T=1.644;
   const tube=(p,q,r=.022,c=blue)=>b.rod(...p,...q,r,c,'rust',7);
   for(const k of pair){
     b.box(0,.142,k*1.628,5.946,.223,.126,0x696051,'wood');
     b.box(k*2.903,.142,0,.123,.226,3.187,0x928076,'wood');
     tube([-.116,.005,.313*k],[-.116,T+.143,.313*k],.036,iron);
     tube([.449,.005,.313*k],[.449,T+.129,.313*k],.036);
     tube([.459,T,.323*k],[1.896,.047,.323*k],.028,iron);
     tube([-.212,T+.142,.317*k],[.616,T+.723,.32*k],.023);
     tube([.616,T+.723,.32*k],[1.986,.062,.885*k],.028);
     tube([.616,T+.723,.32*k],[.456,T+.104,.316*k],.018);
     tube([1.895,.049,.325*k],[1.981,.051,.886*k],.026);
     tube([-.141,T+.013,.307*k],[-2.418,.129,.307*k],.036);
   }
   for(let j=0;j<=7;j++){
     const y=T-j*.207;
     b.box(.454+.18*j,y,0,.165,.029,.622,0x836858,'wood');
   }
   b.box(.173,T,0,.649,.037,.631,lead,'metal');
   const pitch=.659;
   b.box(-1.152,.864,0,2.581,.039,.614,0x747870,'metal',0,0,pitch);
   b.box(-2.342,.111,0,.481,.038,.609,0x8e8875,'metal',0,0,.141);
   b.block(-.211,.002,4.633,.648);b.block(1.973,0,.175,1.716);
   w.field.register(f.rect(0,0,5.971,3.384),'covered');
   b.box(0,.005,0,5.729,.091,3.132,0x998365,'stone');
 }
 function limbs(w,f){
   // Slim crooked secondary branches around the large broken limb in
   // Sunshine-…-01. No snow in this autumn scene; no imported photography.
   const b=f.builder(w),branch=(p,q,r,c=0x73614e,n=6)=>b.rod(...p,...q,r,c,'wood',n);
   function trunk(p,q,r){
     branch(p,q,r);
     b.block((p[0]+q[0])/2,(p[2]+q[2])/2,hypot(p[0]-q[0],p[2]-q[2])+1.54*r,1.8*r,
       Math.atan2(p[2]-q[2],q[0]-p[0]));
   }
   trunk([13.73,.456,10.64],[11.467,.673,9.493],.151);
   trunk([11.467,.673,9.493],[8.603,.945,8.205],.112);
   trunk([8.603,.945,8.205],[5.196,1.279,7.708],.069);
   for(let j=0;j<14;j++){
     const u=noise(j+.216),v=noise(j+.545),x=6+7*u,z=7.55+(x-5.22)*.319;
     const p=[x,.608+.567*(1-u),z],q=[x-.684-v,.91+.853*v,z-.173+noise(j+.61)*.624];
     branch(p,q,.021+.015*u,bark(j));
     for(let k=0;k<4;k++){
       const a=.87*k+.2*j;branch(q,[q[0]-.56*v,q[1]+.616*sin(a),q[2]+.382*cos(a)],.009,bark(k),5);
     }
   }
   function bark(k){return k%2===0?0x5d5143:0x6f5842}
   for(const [x,z,sign]of [[7.31,5.131,-1],[12.815,7.122,1],[3.821,9.694,-1]]){
     b.block(x,z,.218,.221);
     const p=[x,-.128,z],q=[x+.217*sign,2.369,z+.137],a=[x+.132*sign,4.23,z+.031];
     branch(p,q,.115,bark(sign),8);branch(q,a,.085,0xc0ad93,7);
     for(let j=0;j<7;j++){
       const s=noise(x+j*.5);
       const t=[x+1.355*sin(j),4.817+2.251*s,z+1.191*cos(j)];
       branch(j%2?a:q,t,.033,0x7d695b);
       for(let k=0;k<6;k++){
         const m=[t[0]-.584+1.173*sin(.713*k+z),t[1]+.378+.341*k,t[2]+.831*cos(k+.31*j)];
         branch(t,m,.013,bark(j),5);
       }
     }
   }
 }
 window.buildSunshineYard=(w,F,N,out)=>{
   w.materials.sunshineWire ||= new THREE.MeshStandardMaterial({roughness:.811,metalness:.334,vertexColors:true,side:THREE.DoubleSide});
   const yard=out.yard={panels:0,loops:0};
   fence(w,F,yard);shade(w,F,yard);slide(w,F,yard);limbs(w,N);
 };
})();
