'use strict';
Object.assign(Zone, (()=>{
 const {T,World,rect,bounds,rand:R,dist,sample,clamp}=Zone,PI=Math.PI;
 const streetWidth={tertiary:11,tertiary_link:7,residential:7,unclassified:6,service:4,living_street:5,footway:2.4,path:1.55,steps:2.3,track:3};
 function strip(a,b,w,extra=0){
  const n=dist(...a,...b)||.1;
  return rect((a[0]+b[0])/2,(a[1]+b[1])/2,w,n+extra,Math.atan2(b[0]-a[0],b[1]-a[1]));
 }
 function cityGround(w,map){
   if(new URLSearchParams(location.search).get('terrain')==='survey')w.field.elevation=window.cityElevation;
   w.layer='terrain';
   // An underlay extends beyond the walkable district so the outer tree line meets the fog.
   const cover=Zone.cityArea(map);
   const from=(v)=>Math.floor((v-240)/240)*240,to=(v)=>Math.ceil((v+240)/240)*240;
   for(let x=from(cover.minX);x<to(cover.maxX);x+=240)for(let z=from(cover.minZ);z<to(cover.maxZ);z+=240){
    w.parcel(rect(x+120,z+120,240.07,240.07),-.044,'earth',0xefebc2,6.6);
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
    if(window.goldfishTrails?.(w,r))continue;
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
  const townWorld=w;
  w.layer='houses';w.cell=210;w.apartments=[];w.publicSites=[];
  // Four mapped projections belong to the parent galleries. Keep every
  // footprint for collision and provenance, not a second opaque building.
  const ids=new Set(map.buildings.map(a=>a.id)),loggias=new Map(),parts=new Set();
  if(window.buildSurveyResidence)for(const a of map.buildings){
    if(a.type!=='apartments')continue;
    const owner=window.residentialProfile?.(a),part=owner?.mapped;
    if(part&&ids.has(part.id)&&/[Gg]/.test(owner.runs?.[owner.balcony]||'')){
      loggias.set(a.id,owner);parts.add(part.id);
    }
  }
  const skip=new Set(['palace','hotel','restaurant','restaurantAnnex','colonnade']);
  if(window.buildSports){skip.add('pool');skip.add('grandstand')}
  
  for(const a of map.buildings){
    if(window.buildGoldfish?.(w,a))continue;
    if(skip.has(a.landmark))continue;
    if(a.id==='w291269234'){window.buildSchoolOne(w,a);continue;}
    if(window.buildMusicSchool?.(w,a))continue;
    if(a.id==='r2815667'){window.buildSchoolFour(w,a);continue;}
    if(a.id==='r7618286'){window.buildSchoolTwo(w,a);continue;}
    if(a.id==='r2815251'){window.buildSchoolThree(w,a);continue;}
    if(window.buildHospital126?.(w,a))continue;
    if(window.buildChildrensClinic?.(w,a))continue;
    if(window.buildSolnechny?.(w,a))continue;
    if(window.buildNeurology?.(w,a))continue;
    if(window.buildCatering?.(w,a))continue;
    if(window.buildHospitalEast?.(w,a))continue;
    if(window.buildYubileyny?.(w,a))continue;
    if(a.id==='r3864267'){window.buildSchoolFive(w,a);continue;}
    if(a.id==='w769145670'){
      window.buildWheelBooth(w);continue;
    }
    const o=bounds(a.points),levels=a.levels||2,apartment=['apartments','residential','dormitory'].includes(a.type);
    const tall=levels>=9;
    const retail=!!namedSigns[a.landmark];
    const h=a.landmark==='cinema'?11:a.landmark==='market'?8.1:retail?Math.max(4.5,levels*3.6):levels*(apartment?2.92:3.37)+.46;
    const p=a.points,detail=Math.hypot(o.x,o.z)<670;
    const tint=sample([0xf4eee2,0xe3e6e2,0xf2eee6,0xe2dfd3,0xe5e4d8,0xe0dcd1,0xe3d3bb]);
    const accent=sample([0x9b6244,0x986552,0x7d6953,0xc0b091,0x9e9a80]);
    if(a.id==='w84141584'&&window.buildOlympia){window.buildOlympia(w,a);continue;}
    if(a.id==='w84141949'&&window.buildBusStation){window.buildBusStation(w,a);continue;}
    if(a.id==='w531017927'&&window.buildRiverTerminal){window.buildRiverTerminal(w,a);continue;}
    if(a.landmark==='cafe'&&window.buildRiverCafe){window.buildRiverCafe(w,a);continue;}
    if(window.buildKindergartenFour?.(w,a))continue;
    if(window.buildYablonka?.(w,a))continue;
    if(window.buildGoldenKey?.(w,a))continue;
    if(window.buildFriendship?.(w,a))continue;
    if(window.buildIvushka?.(w,a))continue;
    if(window.stageSunshine?.(w,a))continue;
    if(window.buildSvitliachok?.(w,a))continue;
    if(window.buildKulttovary?.(w,a))continue;
    if(window.buildNeighborhoodShop?.(w,a))continue;
    if(window.buildMarket?.(w,a))continue;
    if(window.buildMunicipal?.(w,a))continue;
    if(a.landmark==='cinema'&&window.buildPrometey){window.buildPrometey(w,a);continue;}
    if(a.landmark!=='rainbow')w.field.register(p,'wall',a.holes);
    if(parts.has(a.id))continue;
    w.parcel(p,h+.12,'road',0x847966,4,a.holes);
    if(a.landmark==='rainbow'){
      window.buildRaduga(w,a,h);continue;
    }
    const civic=!apartment&&!retail;
    if(apartment||civic){
      // A separate low model can be completely hidden at close range. No flat
      // window texture behind the real reveal or glass of the detailed facade.
      w=new World(townWorld.root,townWorld.materials,townWorld.field);
      w.cell=1e5;w.layer='block';
      (civic?townWorld.publicSites:townWorld.apartments).push({a,h,bounds:o,low:w,high:null});
    }
    const profile=apartment&&window.residentialProfile?.(a);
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
      // Use the near model's own wall axes for stepped residential outlines.
      const run=profile?.runs&&contour===p ? profile.runs[i]||'_' : null;
      const blank=run ? /^_+$/.test(run) : L<(apartment?12.3:4.7)||retail;
      const units=Math.max(1,Math.round(L/3.15));
      const axes=run&&!blank ? run.length : units;
      wallSurface(w,A,B,.02,h+.12,blank?'endwall':'panel',run?profile.wall:tint,axes*.25,levels*.25,(i%4)*.25);
      if(L<2||!detail)continue;
      wall.box(0,.35,0,L,.7,.25,0x615e52,'concrete');
      wall.box(0,h,0,L+.10,.33,.31,0x554f48,'concrete');
      if(L>6)wall.box(0,h-.42,.09,L,.47,.16,accent,'tile');
      if(retail&&L>8){
        const open=a.landmark==='cinema'?6.4:3.1;
        // Weathered transoms. Panes, door rails and recesses are separate
        // geometry; the rear surface remains exposed through missing glass.
        const count=Math.floor(L/1.53),step=(L-.75)/count;
        wall.box(0,open*.5+.44,.07,L-.7,open,.13,0x191b16,'dark');
        const metal=[0xbfb8a1,0xada997,0x938774,0xa9a594], panes=[0x303736,0x444440,0x303533,0x3e4444,0x26373e,0x222120,0x363739];
        for(let j=0;j<=count;j++){
          const x=(j-count*.5)*step, u=x+.5*step;
          const seed=(j*31+Math.floor(Math.abs(A[0]-B[1])*10))%53;
          wall.box(x,open*.5+.45,.29,.12,open,.20,metal[seed%4],seed%7===1?'rust':'metal');
          if(j===count)break;
          if(seed%4)wall.box(u,open*.35+.46,.257,step-.13,.7*open-.036,.028,panes[seed%7],'glass');
          if(seed%5)wall.box(u,open*.866+.45,.257,step-.13,.266*open-.024,.028,panes[6-seed%7],'glass');
          if(seed%13===0)wall.box(u-.03,open*.32+.46,.246,step*1.35,.110,.041,0x7d6854,'wood',0,0,.79);
          if(seed%8===0)wall.box(u,open*.49+.45,.258,.049,.99*open,.075,0x8e8369,'rust',0,0,.047);
          if(seed%6===4)wall.box(u,.509,.25,step-.17,.13,.07,0x787965,'metal');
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
        // Preserve the city seed even when replacing a random balcony stack.
        if(run){for(let k=1;k<levels;k+=2)R();continue;}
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
      const owner=loggias.get(a.id);
      if(owner?.balcony===i){
        // Keep the gallery footprint at both detail levels. Preserve the
        // normal order of random draws above, so other homes do not move.
        const {lo,hi,d0,d1}=owner.mapped,d=(d0+d1)*.5;
        for(let k=0;k<levels;k++)
          wall.box((lo+hi-L)*.5,.759+k*2.694+.55,d*.5,hi-lo,.98,d,0xbdb9aa,'tile');
        continue;
      }
      if(run){
        const step=L/run.length, pitch=profile.pitch||(levels===9?2.7:2.694), base=levels===9?.801:.759;
        for(const m of run.matchAll(/[Gg]+|R+|[SL]/g)){
          const x=(m.index+m[0].length/2)*step-L/2;
          if(/[SL]/.test(m[0])){
            wall.box(x,1.29,.19,1.83,2.48,.46,0x282420,'wood');
            wall.box(x,2.58,.65,Math.min(step,3),.18,1.45,0x958975,'concrete');
            continue;
          }
          // One continuous rail per contiguous loggia group / floor.
          const open=m[0][0]==='R', z=open?1.06:profile.family==='court60'?.86:.36;
          for(let k=open?1:0;k<levels;k++)
            wall.box(x,base+k*pitch+.55,z*.5,step*m[0].length-.14,open?.71:.98,z+.06,open?0x766353:0xbdb9aa,'tile');
        }
        continue;
      }
      if(L>20){
        for(let j=-L*.5+7;j<L*.5-2;j+=17){
          wall.box(j,1.29,.19,1.83,2.48,.46,0x282420,'wood');
          wall.box(j,2.58,.65,3,.18,1.45,0x958975,'concrete');
          if(i%2===0)wall.box(j,h+.57,-2,1.52,1.12,1,0xa59c8d,'brick');
        }
      }
    }
    if(apartment)window.buildResidenceSkyline?.(w,a,h);
    if(apartment||civic){w.flush();w=townWorld}
  }
  w.flush();w.layer='detail';w.cell=170;
  const build=(name,x,z,a)=>{if(window[name])window[name](w.builder(x,z,a))};
  build('buildEnergetik',-68.887,-65.433,.600);
  build('buildPolissya',66.815,-106.89,-.968);
  build('buildRestaurant',53.075,-81.068,.6);
  window.buildColonnade?.(w,map.buildings.find(o=>o.id==='w278811217'));
  if(window.buildSports)window.buildSports(w.builder(),w);if(!window.buildMarket)build('buildMarketSign',0,0,0);
  build('buildWheel',-113.7,-254.7,.564);
  const ride=(name,...p)=>window[name](w.builder(...p),w,...p);
  ride('buildCarousel',-133.2,-224.5,0);
  ride('buildDodgems',-156.5,-170.8,-1.0604);
  ride('buildSwing',-138.5,-201.8,.634);
  window.buildSquareFurniture(w,map);
  window.installNeighborhoodShopSteps?.(w);
  w.flush();
 }
 function furniture(w,map){
  w.layer='detail';w.cell=245;
  window.buildStreetLighting(w,map,R,streetWidth);
  for(const [x,z,yaw] of [[-13,-38,.6],[-20,-34,.6],[-103,-221,2.1],[-86,-249,2.1],[-144,-199,-1.1],[12,-42,-1],[-14,-96,2.31],[-170,-463,.06],[518,-198,-2.1],[544,-239,1]]){
   if(window.addBench){window.addBench(w,x,z,yaw);continue}
   const b=w.builder(x,z,yaw);
   for(const u of [-.89,.89]){
    b.box(u,.27,0,.15,.51,.68,0x88816b,'stone');
    b.rod(u,.42,-.19,u,.99,-.33,.038,0x624b37,'rust');
   }
   for(let j=0;j<4;j++)b.box(0,.54,-.22+j*.14,2.3,.063,.12,0x816b44,'wood');
   for(let j=0;j<2;j++)b.box(0,.79+j*.15,-.28-j*.04,2.3,.12,.063,0x786040,'wood');
   b.block(0,0,2.24,.57);
  }
  if(window.addBench){
    window.addBench(w,64.7,80.8,2.1);
    window.addBench(w,84.8,41.4,-2.53);
    window.addBench(w,-27.1,232.2,.64);
  }
  w.flush();
 }
 const protectedViews=[
  [-87,-232,-114,-255,9],[-95,-226,-114,-255,8],[-82,-242,-113,-255,5],[-95,-230,-133,-224,5],
  [-13,4,-42,-52,11],[-13,4,64,-104,9],[9,-14,61,-101,10],[4,-33,54,-109,6],
  [-144,-151,-157,-170,6],[-534,-112,-548,-90,12],[-169,-468,-170,-541,24],[21,106,108,64,5],[-6,204,-36,204,3],[4,190,-60,190,3],[-382.85,-229.38,-405.4,-213.88,2.6]];
 function heroView(x,z){
   for(const [a,b,c,d,w] of protectedViews){
    const dx=c-a,dz=d-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
    if((a+t*dx-x)**2+(b+t*dz-z)**2<w*w)return true;
   }
   return false;
 }
 function plant(w,b,x,z,h,type,near,landmark=false,random=R){
    // Retain a single spatial tree record. The renderer selects a 3D prototype
    // using the camera distance rather than planting a new set after each move.
    const yaw=random()*Math.PI*2, shade=.76+random()*.23;
    // Reject saplings on the entrance slabs after consuming the same seed.
    if(w.musicApron&&w.field.contains(w.musicApron,x,z))return;
    if(w.arcadeSeed&&w.field.contains(w.arcadeApron,x,z)){
      if(h>=3.3&&near){
        const d=clamp(h*.011,.065,.185)*1.6;
        w.arcadeSeed.mask.register(rect(x,z,d,d));
      }
      return;
    }
    if(w.svitliachokApron&&w.field.contains(w.svitliachokApron,x,z))return;
    const variant=Math.abs(Math.floor(x*27.37+z*13.9))%3;
    (w.trees ||= []).push({x,z,h,type,yaw,shade,variant});
    if(h>=3.3&&near){
      const r=clamp(h*.011,.065,.185);
      b.block(x,z,r*1.6,r*1.6);
      b.plane(x,.082,z,h*.34,h*.34,0x928e84,'contact',yaw,-PI/2);
    }
 }
 function vegetation(w,map){
  const b=w.builder();w.layer='vegetation';w.cell=132;
  const soil=w.arcadeSeed?.soil||w.field;
  const tryTree=(x,z,row=false)=>{
    if(Math.abs(x)>1340||Math.abs(z)>1340)return;
    const kind=soil.ground(x,z),d=Math.hypot(x,z);
    if(kind!=='soil'&&!(kind==='paving'&&d<338&&R()<.043))return;
    if((d<640&&heroView(x,z))||!soil.free(x,z,1.05))return;
    
    const type=row?2:sample([0,0,1,1,1,2,3]),h=(row?18+R()*7:5+R()*16)*(kind==='paving'?.53:1);
    plant(w,b,x,z,h,type,true,d<282);
  };
  for(const path of map.treeRows||[])for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[a,c]=path[i],L=dist(x,z,a,c);
    for(let j=0;j<L;j+=8.7)tryTree(x+(a-x)*j/L,z+(c-z)*j/L,true);
  }
  // Denser tree cover close to the mapped centre and a low-cost woodland horizon.
  for(let i=0;i<13200;i++)tryTree((R()-.5)*2680,(R()-.5)*2680);
  for(let i=0;i<4750;i++)tryTree((R()-.5)*1270,(R()-.5)*1270);
  for(let i=0;i<2750;i++)tryTree((R()-.5)*474,(R()-.5)*600-120);
  // Clumps follow building edges, not a regular planting grid. The original
  // open approaches remain clear enough to retain sight of the civic centre.
  for(const entry of w.apartments){
    const p=entry.a.points;
    for(let i=0;i<p.length;i++){
       const [x,z]=p[i],[u,v]=p[(i+1)%p.length],L=dist(x,z,u,v);
       if(L<14)continue;
       for(let s=4+R()*11;s<L;s+=6+R()*13){
         const t=(3+R()*8)/L;
         const a=x+(u-x)*s/L-(v-z)*t,b=z+(v-z)*s/L+(u-x)*t;
         if(w.field.ground(a,b)!=='soil'||!w.field.free(a,b,1.3)||heroView(a,b))continue;
         plant(w,w.builder(),a,b,3.8+R()*10,sample([0,1,1,2,3]),true);
       }
    }
  }
  for(const [x,z,h] of [[-126,-251,3.8],[-127,-250,2.7],[-115,-264,3.4],
    [-107,-247,1.1],[-107.8,-248,1.7],[-108,-248.7,1.32],[-125,-238,4.2],
    [-117,-236,1.5],[-118,-234,2.5],[-110,-233,1.4],[-79,-251,7.2],
    [-7,-53,8.5],[1,-56,6.4],[2.5,-55,4.1],[-19,-35,1.6],[-71,-18,6.1],
    [-84,-13,15.2],[-76,-20,12.4],[-13,-46,3.4],[-86,-23,18.1],[12,-42,7.2],
    [40,-55,2],[36,-59,3.6],[106,28,8.2],[-28,-18,1.3],[-66,-32,7.1]]){
    if(w.field.free(x,z,.3))plant(w,b,x,z,h,h>11?2:h<4?1:0,false);
  }
  // Multi-stem volunteer growth under the shop and courtyard side of the
  // apartments. Short shrubs don't add new barriers across the approaches.
  for(const [x,z,h] of [[59,72,4.7],[61,72,2.1],[62.2,74.3,1.3],[62.1,74.2,2.6],[69,82,2.3],
    [73,85,1.7],[74,87,1.3],[78.2,94.3,3.8],[77.1,94.7,1.9],[79,96,1.8],
    [89,91,4.6],[87,91.3,5.3],[85,90.4,1.7],[89.1,92.8,2.1],[90,93.3,1.7],
    [94.2,96.1,3.2],[96.7,103,7.0],[96.1,104.3,2.2],[97.1,106,2.6],
    [40.7,88.6,1.3],[41.4,89,1.65],[41.3,89.3,.77],[53,99,5.9],[54,99.8,2.4],[54.5,98.8,1.2],
    [-17,179.6,3.2],[-18,179.5,1.5],[-18,180.7,1.95],[-21.4,184.4,2.3],[-38,197,5.1],
    [-39,196.7,1.85],[-40.1,198.8,1.29]]){
    if(w.field.free(x,z,.38)&&w.field.ground(x,z)!=='road')plant(w,b,x,z,h,h<2.8?1:0,h>4);
  }
  // Continue the forest visually across the old terrain edge while keeping
  // the original PRNG and streets unchanged. These are not surveyed trees.
  const buffer=110,handled=new Set();
  for(const [a,c,d,e] of map.walkAreas||[]){
    for(let i=Math.floor((a-buffer)/21);i<=Math.ceil((d+buffer)/21);i++){
      for(let j=Math.floor((c-buffer)/21);j<=Math.ceil((e+buffer)/21);j++){
        const key=i+':'+j;if(handled.has(key))continue;handled.add(key);
        let seed=(Math.imul(i,15823)^Math.imul(j,72383)^0xc9468b7b)>>>0;
        const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
        const x=21*(i+.1+.8*random()),z=21*(j+.1+.8*random());
        if(Math.max(Math.abs(x),Math.abs(z))<=1340)continue;
        if(w.field.ground(x,z)!=='soil'||!w.field.free(x,z,2))continue;
        const h=7+random()*15,type=Math.min(3,Math.floor(random()*4));
        plant(w,b,x,z,h,type,false,false,random);
      }
    }
  }
  // Keep the paving type during the tree lottery. The near-field pass may
  // then skip the threshold; local slab joints already have modeled growth.
  if(w.musicApron)w.musicApron.kind='covered';
  w.arcadeSeed=null;
  if(w.arcadeApron)w.arcadeApron.kind='covered';
  if(w.svitliachokApron)w.svitliachokApron.kind='paving';
  w.finishSunshine?.();
  w.flush();
 }
 return {cityGround,town,furniture,vegetation,plant,streetWidth};
})());
