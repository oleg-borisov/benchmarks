/*
 * Yubileyny, w84141431. Street elevation and NE canopy from the
 * archived Domophoto 251119 view; open south corner from Jurg3n, 2016.
 * Documentary sources, floor count disagreement: tools/YUBILEYNY.md.
 */
(() => {
 'use strict';
 const ID='w84141431',floor=3.60,plinth=4.2,bandTop=plinth+4*floor,top=bandTop+2.55;
 const {dist,rect}=Zone,site=window.PRIPYAT_MAP.buildings.find(o=>o.id===ID);
 if(!site)return;
 const [A,B]=site.points, yaw=Math.atan2(A[1]-B[1],B[0]-A[0]);
 const c=Math.cos(yaw),s=Math.sin(yaw),length=dist(...A,...B);
 const at=(u,v)=>[A[0]+u*c+v*s,A[1]-u*s+v*c];
 const level=window.cityElevation;
 if(level){
  const center=level(...at(length*.5,-12));
  const pad=(x,z)=>{
   const dx=x-A[0],dz=z-A[1],u=c*dx-s*dz,v=s*dx+c*dz;
   const d=Math.hypot(Math.max(-2-u,0,u-length-2),Math.max(-33-v,0,v-4.3));
   const a=Math.max(0,1-d/10),y=level(x,z);
   return y+(center-y)*a*a*(3-2*a);
  };
  pad.datum=level.datum;
  window.cityElevation=pad;
 }
 window.buildYubileyny=(w,a)=>{
  if(a.id!==ID)return false;
  const f=w.field, colors=[0xc9c9bc,0xc0c1b6,0xc5c8bb,0xbec1b9,0xc7c8bc,0xb8bcb3];
  const ash=0xc6c7be, faded=0x9d9a85, frame=0x747c72,sill=0xaaa79a, dark=0x373a35;
  let pieces=0,panes=0,missing=0;
  const porch=w.builder(...A,yaw);
  const local=(u,v,x,y)=>[at(u,x),at(v,x),at(v,y),at(u,y)];
  // Actual facade opens onto a shallow exterior colonnade. The southern and
  // eastern pilotis stay distinct from the enclosed, inferred ground-floor core.
  const core=[at(0.7,-3.15),at(length-0.7,-3.15),
    at(length-.7,-28.3),at(.7,-28.3)];
  f.register(core);w.parcel(a.points,.037,'paving',0xc2bdb2,3);
  const apron=local(-1,length+1,5.25,-.8);
  f.register(apron,'paving');w.parcel(apron,.044,'paving',0xc1bcb0,3.8);
  w.parcel(a.points,top,'road',0x6a6860,4);
  const wall=(builder,u0,u1,y0,y1,z=.0,t=.29,tone=ash,mat='yubileynyPanel')=>{
   if(u1-u0>.009&&y1-y0>.009){builder.box((u0+u1)/2,(y0+y1)/2,z,u1-u0,y1-y0,t,tone,mat);pieces++}
  };
  const aperture=(b,start,end,bot,head,seed,subdivide=true,allowLoss=true)=>{
   const span=end-start, H=head-bot;
   wall(b,start,end,bot-.15,bot,-.11,.42,sill,'stone');
   wall(b,start,end,head,head+.11,-.13,.37,0xaaa89b,'stone');
   wall(b,start,start+.058,bot,head,-.14,.42,faded,'metal');
   wall(b,end-.058,end,bot,head,-.14,.42,faded,'metal');
   const halves=subdivide&&span>1.04?2:1, pane=span/halves;
   for(let j=0;j<halves;j++){
    const x=start+j*pane;
    if(j)wall(b,x-.023,x+.024,bot,head,-.115,.11,frame,'metal');
    if(allowLoss&&((seed+j*29)%17)<7){
     missing++;
     b.box(x+pane*.5,bot+.59*H,-.65,pane+.05,H+.35,.065,dark,'dark');
     if((seed+j*29)%5<2){
      b.box(x+pane*.54,bot+.91*H,-.194,pane*.76,.14*H,.012,0x536560,'glass',0,0,(seed%3-1)*.063);
     }
    }else{
     panes++;
     b.box(x+pane*.5,(bot+head)/2,-.198,pane-.064,H-.054,.015,
        [0x6b7678,0x536562,0x686b63,0x434d4c,0x586165][(seed+j)%5],'glass');
    }
   }
  };
  const windows=(b,from,to,y,h,n,seed,split=true)=>{
   const pitch=(to-from)/n,joint=split?.115:.078;
   for(let i=0;i<n;i++){
    const u=from+i*pitch;
    wall(b,u,u+joint,y,y+h,-.007,.32,colors[(i+seed)%colors.length]);
    aperture(b,u+joint,u+pitch-.027,y+.02,y+h-.02,seed+i*41,split);
   }
  };
  const trim=(b,L,h,tf)=>{
   for(let x=.06;x<L;x+=1.47) for(const dy of [.4,1.77,2.7])
    wall(b,x,Math.min(x+.99,L),h+dy,h+dy+.019,.171,.011,tf);
  };
  const edges=[[0,1],[1,2],[2,4],[4,0]];
  for(let idx=0;idx<edges.length;idx++){
   const [i,j]=edges[idx], P=a.points[i],Q=a.points[j],L=dist(...P,...Q),ry=Math.atan2(P[1]-Q[1],Q[0]-P[0]);
   const b=w.builder(...P,ry);
   if(idx===2){
    // Preserve the minor jog in the OSM corner as concrete enclosure.
    const R=a.points[3], r1=w.builder(...P,Math.atan2(P[1]-R[1],R[0]-P[0]));
    wall(r1,0,dist(...P,...R),0,plinth,-.12,.35,ash);
   }
   for(let y=0;y<4;y++){
    const base=plinth+y*floor, bot=base+.75,head=base+2.14;
    wall(b,.01,L,base-.009,bot,-.032,.3,colors[(y+idx)%6]);
    wall(b,.01,L,head,base+floor,-.028,.3,colors[(y+idx+2)%6]);
    const l=idx===0?8.15:1.04,r=idx===0?L-7.15:L-1.11;
    const fullBand=idx!==0||y===0;
    const u=fullBand?.79:l,v=fullBand?L-.69:r;
    wall(b,.01,u,bot,head,-.018,.30,ash);wall(b,v,L,bot,head,-.018,.30,ash);
    windows(b,u,v,bot,head-bot,Math.max(3,Math.round((v-u)/(idx===0?.97:1.28))),idx*13+y*23,false);
    // Two narrow vertical split bays straddle the central front ribbon. Their
    // grids continue vertically past sill/head, as opposed to a flat dark decal.
    if(idx===0){
     for(const x of [l-.78,r+.27]){
      const buildOut=2.96, rail=.086;
      wall(b,x-.47,x+.56,base+.30,base+.30+buildOut,.149,.13,0x65706b,'metal');
      wall(b,x-.445,x+.535,base+.35,base+3.19,.221,.018,0x485153,'dark');
      for(const q of [-.47,.043,.517])wall(b,x+q,x+q+.048,base+.33,base+3.24,.263,.083,0xc0c1b4,'metal');
      for(let d=0;d<3;d++){
       const y0=base+.38+d*.97,z=.262;
       wall(b,x-.43,x+.514,y0,y0+rail,z,.08,0xb7b9aa,'metal');
       for(let j=0;j<2;j++){
        const k=y*17+d*3+j;
        if(k%7>1)b.box(x-.20+j*.5,y0+.476,z-.034,.45,.754,.012,
          [0x49514d,0x738281,0x60665b,0x73817d][k%4],'glass');
       }
      }
      wall(b,x-.47,x+.56,base+3.22,base+3.27,.259,.10,0xa7a696,'metal');
     }
    }
    trim(b,L,base,0x91998f);
   }
   wall(b,0,L,bandTop-.09,bandTop+.46,-.043,.38,ash);
   wall(b,0,L,bandTop+.46,bandTop+.60,.16,.29,0xaaa89b,'stone');
   wall(b,0,L,top-.24,top,.0,.38,0xc4c6be,'stone');
   if(idx===0){
    // Upper recessed screen; frontal archive shows a single dark stripe below
    // a projecting crown. Shade comes from the actual recess.
    wall(b,0,7.2,bandTop+.6,top-.24,-.05,.31,0xc3c5bb);
    wall(b,L-6.1,L,bandTop+.6,top-.24,-.05,.31,0xc3c5bb);
    wall(b,7.2,L-6.1,bandTop+.6,top-.24,-1.11,.22,0x3c474a,'dark');
    for(let i=0;i<42;i++){
     const x=7.2+i*(L-13.3)/42;
     wall(b,x,x+.055,bandTop+.6,top-.24,-.71,.12,0x69716a,'metal');
    }
   }else wall(b,0,L,bandTop+.60,top-.24,-.105,.28,colors[idx+1]);
  }
  for(const [i,[P,Q]] of core.map((v,i)=>[v,core[(i+1)%core.length]]).entries()){
   const L=dist(...P,...Q), y=Math.atan2(P[1]-Q[1],Q[0]-P[0]),b=w.builder(...P,y);
   if(i===2){wall(b,0,L,0,plinth,.02,.28,ash);continue;}
   for(let j=0;j<Math.ceil(L/2.5);j++){
    const u=j*L/Math.ceil(L/2.5),v=(j+1)*L/Math.ceil(L/2.5);
    wall(b,u,v,0,.24,.0,.27,0xa9a89a,'stone');
    wall(b,v-.38,v,.24,3.19,.06,.36,colors[j%6]);
    wall(b,u,v,3.19,plinth,.02,.28,ash);
    aperture(b,u+.045,v-.38,.3,3.18,7+j*31+i*19);
   }
  }
  const cover=(u0,u1,y,z,d,tint)=>{
   porch.box((u0+u1)/2,y,z,u1-u0,.24,d,tint,'stone');
   porch.box((u0+u1)/2,y+.14,z,u1-u0,.04,d,0x575955,'road');
  };
  cover(2.4,length-3.3,3.43,1.25,4.4,0xa5a398);
  for(let j=0;j<8;j++){
   const x=3.11+j*(length-7.3)/7,z=2.91;
   porch.box(x,1.64,z,.30,3.28,.32,colors[j%6],'stone');
   porch.box(x,.12,z,.47,.21,.49,0x8e8d81,'concrete');
   porch.block(x,z,.47,.49);
  }
  const south=w.builder(...a.points[4],Math.atan2(a.points[4][1]-A[1],A[0]-a.points[4][0]));
  const southL=dist(...a.points[4],...A);
  for(let j=0;j<7;j++){
   const u=1.61+j*(southL-3.22)/6;
   south.box(u,2.08,-.13,.47,4.16,.47,colors[(j+3)%6],'yubileynyPanel');
   south.block(u,-.13,.49,.5);
  }
  // Soffits over the accessible gallery, not an entrance to the unsurveyed interior.
  porch.box(length*.5,plinth-.18,-15.31,length-.015,.23,30.60,0x939287,'concrete');
  w.yubileynyAudit={pieces,panes,missing,front:length};
  return true;
 };
})();
