/* Ivushka's street-facing yard, from the two historic views. Positions
 * within campus 776620966 are visual estimates, not individual OSM nodes.
 */
(()=>{
 'use strict';
 const {PI,hypot,sin,cos,abs,min,max}=Math;
 const {frame,noise}=NurseryForm;
 const pair=[-1,1],pale=0xbcb8a4,iron=0x78523e,grey=0x827a69;
 function face(w,s,a,b,c,k,mat='ivushkaSheet'){
   const uv=q=>[(q[0]+q[1]*.157)*.619,(q[2]+q[1]*.691)*.591];
   w.triangle(mat,s.vertex(...a),s.vertex(...b),s.vertex(...c),uv(a),uv(b),uv(c),k);
 }
 function quad(w,s,a,b,c,d,k,mat){
   face(w,s,a,b,c,k,mat);face(w,s,a,c,d,k,mat);
 }
 function shelter(w,F,stats){
   const f=frame(...F.p(38.45,12.81),F.angle+.023),b=f.builder(w);
   const length=8.114,depth=4.424,H=2.477,peak=3.133;
   const supports=[-.5*length,-.25*length,0,.25*length,.5*length];
   w.field.register(f.rect(0,0,length+.235,depth+.2),'covered');
   b.box(0,.01,0,length+.26,.148,depth+.222,0x857a65,'stone');
   const tube=(p,q,r=.023,k=iron)=>b.rod(...p,...q,r,k,'rust',7);
   for(const u of supports){
     for(const sign of pair){
       const v=depth/2*sign;
       tube([u,.063,v],[u,H+.014,v],.042,grey);
       b.box(u,.161,v,.157,.257,.16,0x71624e,'concrete');
       b.block(u,v,.148,.16);
       tube([u,H,v],[u,peak,0],.041);
       if(abs(u)>length*.49){
         tube([u,H*.79,v],[u,H+.18,v*.652],.023);
         for(let j=0;j<4;j++){
           const h=H+.056+j*.137;
           const L=(peak-h)*depth/(peak-H);
           if(sign===1)b.box(u,h,0,.047,.067,L,0x685340,'wood');
         }
       }
     }
     b.box(u,H-.013,0,.067,.067,depth+.119,iron,'rust');
   }
   for(const k of pair){
     for(let j=0;j<4;j++)b.box(0,peak-.061-(peak-H)*j/3,k*depth*j/6,length+.145,.072,.089,grey,'metal');
     // Cast shadows through actual corrugations and one small lost panel.
     const N=4*57;
     const roof=(j,t)=>{
       const x=(j/N-.5)*(length+.638);
       const y=peak-(peak-H+.077)*t+.026*cos(j*PI*.5);
       return [x,y,k*(depth/2+.299)*t];
     };
     for(let j=0;j<N;j++){
       const missing=k<0&&j>=16&&j<36;
       const t=missing?.357+.038*cos(j*2.7):1;
       quad(w,f,roof(j,0),roof(j+1,0),roof(j+1,t),roof(j,t),
         j%59<33?0x83908c:0x9ca8a1);
       stats.folds++;
     }
   }
   b.box(0,peak+.035,0,length+.737,.062,.197,0x716e62,'metal');
   // The historic photograph shows a short corrugated screen and an open
   // covered end. Leave the cross path between these two end frames clear.
   for(const k of pair){
     const x0=k===1?-length/2:-length/2+.066,x1=k===1?length/4:0;
     const v=k*depth*.5;
     for(const h of [.207,1.255])tube([x0,h,v],[x1,h,v],.024);
     const N=4*(k===1?43:29);
     const q=(j,y)=>[x0+(x1-x0)*j/N,y,v+.027*cos(j*PI/2)];
     for(let j=0;j<N;j++){
       quad(w,f,q(j,.115),q(j+1,.115),q(j+1,1.336),q(j,1.336),
         j%31<15?0x889487:0x93a297);
     }
     b.block((x0+x1)*.5,v,x1-x0,.103);
   }
   const prior=w.field.stepAt?.bind(w.field);
   w.field.stepAt=(x,z)=>{
     if(abs(x-f.x)<7&&abs(z-f.z)<7){
       const [u,v]=f.uv(x,z);
       if(abs(u)<=length*.5+.13&&abs(v)<=depth*.5+.111)return .084;
     }
     return prior?.(x,z)||0;
   };
   stats.shed=[f.x,f.z,f.angle];
 }
 function willow(w,F,stats){
   // A pollarded trunk forks into crooks with long hanging sprays. Every
   // leaf is folded geometry on a physical shoot, never a camera-facing disk.
   const f=frame(...F.p(54.621,3.239),F.angle),b=f.builder(w);
   const bark=[0x675545,0x7d6a53,0x57493c,0x8c7d68];
   const foliage=[0x837940,0x98904b,0x6f7442,0x777638,0x9e8d4a,0x746936];
   const tube=(a,c,r,k=0,n=7)=>b.rod(...a,...c,r,bark[k%4],'wood',n);
   const base=[0,-.209,0],knob=[-.113,1.044,.122],fork=[.309,2.273,.04];
   tube(base,knob,.271,1,11);tube(knob,fork,.249,2,11);
   b.block(0,.013,.539,.572);
   for(let j=0;j<6;j++){
     const a=PI*j/3;
     tube([.041,.481,.037],[.743*cos(a),.001,.673*sin(a)],.133-j*.008,j,7);
   }
   for(let i=0;i<9;i++){
     const a=i*2.39996,r=1.986+.742*noise(i*3.47);
     const c=[.171+.563*cos(a),3.493+1.547*noise(i+9),.77*sin(a)];
     const d=[r*.67*cos(a),4.581+1.734*noise(i*.72),r*.742*sin(a)];
     tube(fork,c,.119,i);tube(c,d,.081,i+1);
     for(let j=0;j<4;j++){
       const seed=i*31+j*11367,dir=a+(j-1.5)*.341;
       const q=r+.576*noise(seed+.21);
       const u=[q*cos(dir),d[1]-.153+noise(seed+7)*.813,q*sin(dir)];
       tube(d,u,.044,seed,6);
       for(let k=0;k<4;k++){
         const id=seed*171+k,t=dir+(k-1.5)*.094;
         const v=[u[0]+.511*cos(t),u[1]-.631*noise(id+.37),u[2]+.562*sin(t)];
         tube(u,v,.021,id,5);
         const drop=1.512+2.338*noise(id+.47);
         let prev=v;
         for(let l=1;l<=5;l++){
           const p=l/5;
           const x=v[0]+.239*sin(p*PI)*cos(t)+.101*cos(id+p*4.782);
           const y=v[1]-p*drop,z=v[2]+.263*sin(p*PI)*sin(t)+.092*sin(id+p*3.7);
           const tip=[x,y,z];
           tube(prev,tip,.011-l*.001,id+l,4);
           for(let n=0;n<6;n++){
             const b=(n+.112)/6;
             const root=prev.map((c,m)=>c+(tip[m]-c)*b);
             const jn=id*79+l*29+n,theta=t+jn*2.3831;
             const dl=.124+.149*noise(jn*.45);
             const end=[root[0]+dl*cos(theta)*.493,root[1]-dl,root[2]+dl*sin(theta)*.609];
             const mid=root.map((c,m)=>c+(end[m]-c)*.385);
             const width=dl*(.085+.061*noise(jn*.27));
             const left=[mid[0]-sin(theta)*width,mid[1]-.018,mid[2]+cos(theta)*width];
             const right=[mid[0]+sin(theta)*width,mid[1]-.02,mid[2]-cos(theta)*width];
             face(w,f,root,left,end,foliage[jn%6],'ivushkaLeaf');
             face(w,f,root,end,right,foliage[(jn+1)%6],'ivushkaLeaf');
             stats.leaves++;
           }
           prev=tip;
         }
       }
     }
   }
   stats.trunk=[f.x,f.z];
 }
 function climbingFrame(w,F,stats){
   const b=F.builder(w);
   // Alongside the willow in the 1976 view: yellow splayed frames and white
   // horizontal bars. The exact play mechanism is not recoverable.
   const X=48.511,Z=10.515,gold=0xb39046,H=2.07;
   const tube=(a,c,r=.021,k=pale)=>b.rod(...a,...c,r,k,'metal',7);
   for(const s of pair){
     const x=X+s*1.122;
     for(const k of pair){
       tube([x+s*.219,.032,Z+k*.784],[x,H,Z],.038,gold);
       b.block(x+s*.219,Z+k*.784,.092,.091);
     }
     for(let j=0;j<6;j++){
       const p=.14+.127*j,v=(1-p)*.764;
       tube([x+s*(1-p)*.219,p*H,Z-v],[x+s*(1-p)*.219,p*H,Z+v],.017);
     }
     b.block(x+s*.111,Z,.238,1.557);
   }
   tube([X-1.175,H,Z],[X+1.175,H,Z],.039,gold);
   for(const s of pair){
     const x=X+s*.421;
     tube([x,1.991,Z],[x,.241,Z+.644],.018);
   }
   for(let i=0;i<7;i++){
     const t=i/7;
     tube([X-.421,.241+t*1.732,Z+.644*(1-t)],[X+.421,.241+t*1.732,Z+.644*(1-t)],.015);
   }
   b.block(X,Z+.346,.889,.69);
   stats.play=F.p(X,Z);
 }
 window.buildIvushkaYard=(w,F,out)=>{
   const stats=out.yard={leaves:0,folds:0};
   shelter(w,F,stats);willow(w,F,stats);climbingFrame(w,F,stats);
 };
})();
