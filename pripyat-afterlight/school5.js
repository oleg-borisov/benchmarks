/* School No. 5, Hyrdoproektivska 5. OSM r3864267.
 * Exterior from design 222-1-278 (Reznikov, AMIT 2025, fig. 2a), checked
 * against Artemco 2021. All modeled geometry is original; no source image is
 * embedded. Facade depth, section heights and damage are visual estimates. */
(() => {
 'use strict';
 window.buildSchoolFive = (w, outline) => {
  w.schoolFiveBounds=Zone.bounds(outline.points);
  const x0=-204,z0=-701,a=Math.atan2(.574,.819),c=Math.cos(a),s=Math.sin(a);
  const local=([x,z])=>[(x-x0)*c-(z-z0)*s,(x-x0)*s+(z-z0)*c];
  const world=(x,z)=>[x0+c*x+s*z,z0-s*x+c*z];
  const proto=[[...outline.points.map(local)],...outline.holes.map(h=>h.map(local))];
  const b=w.builder(x0,z0,a);
  const white=0xe3e6e2, soffit=0xacada8, frame=0xa2a8a4;
  const H=9.95, ground=.174, first=3.40, second=6.54;
  const frontX=-36.22;
  const courtyard=proto[1];
  const range=(i)=>[Math.min(...courtyard.map(p=>p[i])),Math.max(...courtyard.map(p=>p[i]))];
  const [xa,xb]=range(0),[za,zb]=range(1);
  function wall(x,z,yaw,L,h,options={}){
   const f=w.builder(...world(x,z),a+yaw);
   const from=options.open?first:.08;
   const cols=options.cols||Math.max(1,Math.round(L/4.15)), delta=L/cols;
   const solid=options.solid||L<2.2;
   if(solid){f.box(0,(h+from)/2,0,L,h-from,.36,white,'schoolPanel');return}
   // Facing dimensions are in metres, not unstated pixel ratios.
   const floors=[ground,first,second].filter(y=>y>=from-.015&&y+2<h);
   for(const [fi,y] of floors.entries()){
    const W=Math.min(delta-.38,3.54), y0=y+.84,y1=Math.min(h-.37,y+2.55);
    if(y1<=y0)continue;
    const floorTop=Math.min(h,y+3.16);
    f.box(0,(y+y0)/2,0,L,y0-y,.34,white,'schoolPanel');
    f.box(0,(y1+floorTop)/2,0,L,floorTop-y1,.34,white,'schoolPanel');
    for(let i=0;i<cols;i++){
      const u=(i+.5-cols/2)*delta;
      if(options.art&&Math.abs(u)<2.35){
        f.box(u,(y0+y1)/2,-.12,delta,y1-y0,.28,0x535953,'plain');
        continue;
      }
      f.box(u-delta/2+(delta-W)*.25,(y0+y1)/2,0,(delta-W)*.5,y1-y0,.37,white,'schoolPanel');
      f.box(u+delta/2-(delta-W)*.25,(y0+y1)/2,0,(delta-W)*.5,y1-y0,.37,white,'schoolPanel');
      f.box(u,y0-.046,.065,W+.068,.10,.53,0xabada5,'schoolPanel');
     if(i!==0){
       const edge=u-delta/2;
       f.box(edge,(y+y0)/2,.172,.010,y0-y,.007,0x999e96,'plain');
       f.box(edge,(y1+floorTop)/2,.172,.010,floorTop-y1,.007,0xa0a39d,'plain');
     }
      const d=-.135, mid=y1-.43;
      for(let j=0;j<=4;j++)f.box(u-W/2+j*W/4,(y0+y1)/2,d,.044,y1-y0,.061,frame,'metal');
      f.box(u,mid,d,W,.039,.061,frame,'metal');
      for(const row of [[y0,mid],[mid,y1]])for(let j=0;j<4;j++){
        const key=i*17+j*7+fi*11+Math.round(x+z);
        if((key%11+11)%11<4)continue;
        f.plane(u+(j-1.5)*W/4,(row[0]+row[1])/2,d-.012,W/4-.041,row[1]-row[0]-.031,0xffffff,'vitre');
      }
      f.box(u,(y0+y1)/2,-.71,W-.03,y1-y0-.02,.13,0x484c44,'dark');
    }
   }
   for(const y of [first-.08,second-.07])if(y>from+.01&&y<h)f.box(0,y,-.133,L,.135,.09,0xb7bbb3,'concrete');
   const last=floors.length?floors.at(-1)+3.16:from;
   if(h>last+.03)f.box(0,(last+h)/2,0,L,h-last,.34,white,'schoolPanel');
  }
  // Existing plan, separated floors and roof (including the open courtyard).
  w.parcel(outline.points,H-.055,'road',0x776b61,4,outline.holes);
  w.parcel(outline.points,.067,'paving',0xc5c3b4,4,outline.holes);
  const court=outline.holes[0];w.field.register(court,'paving');w.parcel(court,.069,'paving',0xb9b4a1,3.44);
  const block=(xmin,xmax,zmin,zmax)=>b.block((xmin+xmax)/2,(zmin+zmax)/2,xmax-xmin,zmax-zmin);
  block(xb,35.65,-17.35,17.55);block(-30.35,29.89,-27.1,za+.005);
  block(-30.34,29.84,zb-.005,27.50);
  // There is no wall at ground under the street gallery: keep the
  // open aisle and the door-free exterior passage from street to courtyard.
  for(const z of [-16.95,-11.8,-5.22,1.37,7.89,14.4,17.22]){
    b.box(frontX+.35,1.697,z,.62,3.31,.43,0xa9ada1,'concrete'); b.block(frontX+.35,z,.62,.43);
    b.box(xa+.54,1.66,z,.65,3.24,.39,0xa4a79a,'concrete'); b.block(xa+.54,z,.65,.39);
  }
  b.box((frontX+xa)/2,first-.12,.15,xa-frontX,.21,34.8,soffit,'concrete');
  b.box((frontX+xa)/2,1.59,za-.025,xa-frontX,3.17,.23,soffit,'concrete');
  b.box((frontX+xa)/2,1.59,zb+.025,xa-frontX,3.17,.23,soffit,'concrete');
  const paintRing=(pts,court=false)=>{
   const center=pts.reduce((a,p)=>[a[0]+p[0]/pts.length,a[1]+p[1]/pts.length],[0,0]);
   for(let i=0;i<pts.length;i++){
    const [x,z]=pts[i],[X,Z]=pts[(i+1)%pts.length],L=Math.hypot(X-x,Z-z);
    const mx=(x+X)/2,mz=(z+Z)/2;
    let dx=(X-x)/L,dz=(Z-z)/L;
    // Builder's outward Z is rotated with X. On a courtyard the visible
    // side points inward; at the outside it points away from the centroid.
    const facing=-dz*(mx-center[0])+dx*(mz-center[1]);
    if((facing<0)!==court){dx=-dx;dz=-dz}
    const open=dx*dx<.01&&((!court&&mx<-35)||(court&&mx<xa+.76));
    const art=open&&!court;
    const yaw=Math.atan2(-dz,dx);
    wall(mx,mz,yaw,L,H,{open,art,cols:art?9:0,solid:L<6||(!court&&dx*dx>.8&&Math.abs(mz)<19)});
    const f=w.builder(...world(mx,mz),a+yaw);
    f.box(0,H,0,L+.03,.20,.43,0xa5aaa0,'schoolPanel');
   }
  };
  paintRing(proto[0]);paintRing(proto[1],true);
  // Project's taller end blocks. Only three occupied stories are shown;
  // the headhouse is not counted as a fourth teaching floor.
  for(const z of [-22.35,22.72]){
   b.box(-28.19,10.64,z,7.02,1.47,8.85,white,'schoolPanel');
   b.box(-28.47,11.44,z,7.38,.19,9.12,0x9e9d8d,'concrete');
   b.box(-28.45,11.63,z,3.8,.29,5.25,0x9e9d91,'schoolPanel');
  }
  for(const x of [-14.45,2.1,15.2,25.7])for(const z of [-22.77,22.32]){
   b.box(x,H+.21,z,1.13,.53,.77,0x999b90,'concrete');
   b.box(x,H+.51,z,1.28,.105,.94,0x777a72,'metal');
  }
  // Openwork signage, based on the geometry visible in the elevation and
  // street photograph. Each stroke is a tube; the glazing behind is detached.
  const strokes={
    '1':[[[.25,.78],[.49,.95],[.49,.08]],[[.26,.08],[.76,.08]]],
    '2':[[[.11,.72],[.17,.89],[.49,.96],[.78,.82],[.8,.64],[.61,.44],[.15,.095],[.83,.095]]],
    '3':[[[.12,.84],[.31,.95],[.62,.92],[.79,.76],[.66,.57],[.40,.53],[.70,.47],[.82,.29],[.69,.13],[.43,.07],[.13,.18]]],
    '8':[[[.48,.53],[.23,.62],[.16,.77],[.29,.93],[.57,.96],[.78,.83],[.73,.65],[.48,.53],[.23,.44],[.13,.27],[.26,.11],[.54,.07],[.78,.20],[.81,.38],[.65,.47],[.48,.53]]],
    '×':[[[.2,.2],[.8,.8]],[[.2,.8],[.8,.2]]],
    '=':[[[.12,.36],[.88,.36]],[[.12,.64],[.88,.64]]],
    '+':[[[.13,.5],[.86,.5]],[[.5,.13],[.5,.86]]],
    '4':[[[.61,.92],[.14,.36],[.83,.36]],[[.61,.92],[.61,.10]]],
    '6':[[[.76,.87],[.59,.94],[.32,.82],[.15,.61],[.15,.26],[.32,.10],[.60,.08],[.79,.23],[.75,.43],[.52,.52],[.29,.47],[.16,.36]]],
    '0':[[[.25,.16],[.09,.49],[.23,.85],[.46,.96],[.7,.84],[.87,.49],[.73,.16],[.49,.07],[.25,.16]]]
  };
  const Z=.28, Y=4.15, d=1.02, h=1.47, q=frontX-.23, relief=0xd2d4c7;
  for(let i=0;i<=4;i++)b.rod(q,Y,Z+(i-2)*d,q,Y+h*3,Z+(i-2)*d,.044,relief,'metal',8);
  for(let k=0;k<=3;k++)b.rod(q,Y+h*k,Z-2*d,q,Y+h*k,Z+2*d,.044,relief,'metal',8);
  ['1238','×==+','4600'].forEach((row,k)=>Array.from(row).forEach((v,i)=>{
   const x=Z+(i-2)*d;
   for(const raw of strokes[v]){
    let line=raw;
    if('23860'.includes(v))for(let j=0;j<2;j++){
     const joins=[];
     for(let i=1;i<line.length;i++){const A=line[i-1],B=line[i];joins.push([.77*A[0]+.23*B[0],.77*A[1]+.23*B[1]],[.23*A[0]+.77*B[0],.23*A[1]+.77*B[1]]);}
     line=[line[0],...joins,line.at(-1)];
    }
    for(let n=1;n<line.length;n++){const A=line[n-1],B=line[n];b.rod(q,Y+(2-k+A[1])*h,x+A[0]*d,q,Y+(2-k+B[1])*h,x+B[0]*d,.036,relief,'metal',8);}
   }
  }));
  // Worn concrete approach has slabs, joints and an uncovered threshold.
  for(let i=0;i<9;i++)for(let j=0;j<6;j++){
   const x=frontX-.76-i*1.35,z=Z+(j-2.5)*1.32,
      shade=[0xaaaba0,0x9ba094,0xb0afa1,0x93988f][(i*5+j*3)%4];
   b.box(x,.044,z,1.332,.079,1.302,shade,'concrete',Math.sin(i*1.7+j*3.1)*.015);
  }
 };
})();
