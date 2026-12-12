/* No. 6 Druzhba, mapped envelope 84141240; see tools/FRIENDSHIP.md.
 * The upper link and the low adjoining wing are two distinct OSM parts.
 */
(()=>{
 'use strict';
 const {sin,cos,hypot,abs,min,max,atan2,PI}=Math;
 const {frame,noise}=NurseryForm;
 const {sides,pad,construct,range,elevation,vent,first,rise,deck,top}=NurseryWings;
 const id='w84141240',a=PRIPYAT_MAP.buildings.find(o=>o.id===id);
 if(!a||a.points.length!==50||a.levels!==2)return;
 const P=a.points,s=sides(P),local=frame(265.8,672.2,s[0].angle+PI/2);
 // OSM 529047098: five nodes, two not present in the parent ring. Rounded
 // in the same tangent plane. 529047100 reuses four vertices of the ring.
 const A=[262.92,655.69],B=[243.75,665.29];
 const low=[P[49],A,P[21],P[22],B],link=[P[34],P[35],P[48],P[49]];
 const gallery=s[34],length=gallery.length,width=hypot(P[34][0]-P[49][0],P[34][1]-P[49][1]);
 const upperWest=[...P.slice(22,35),P[49],B],upperEast=[...P.slice(0,22),A];
 const west=P.slice(35,49),balcony=s[4],lip=6.136,recess=2.86,end=balcony.length-.356;
 const ground=[...P.slice(0,5),balcony.p(lip,0),balcony.p(lip,-recess),
   balcony.p(end,-recess),balcony.p(end,0),...P.slice(5,35),P[49]];
 pad(local,[[0,-26,64,23],[0,26,64,21],[-16,1,7,37],[20,1,11,37],[43,32,14,15]]);
 const amber=0xe0b68f,cream=0xd6c6b3,peach=0xc9977b,iron=0x6a4836;
 const gray=0x6e665c,slate=0x847e73,ivory=0xc3bbaa;
 function mats(m){
   if(m.druzhbaFired)return;
   m.druzhbaFired=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.79,vertexColors:true,
     map:m.concrete.map,normalMap:m.concrete.normalMap,normalScale:new THREE.Vector2(.116,.116)});
   m.druzhbaFired.customProgramCacheKey=()=>'druzhba-fired-1';
   m.druzhbaFired.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
       vec3 kiln=texture2D(map,vMapUv).rgb;
       diffuseColor.rgb*=clamp(.377+kiln*3.58,.184,1.227);
     `);
   };
 }
 function face(w,f,a,b,c,k){
   const uv=q=>[(q[0]+q[2]*.738)*.584,(q[1]+q[2]*.517)*.501];
   w.triangle('druzhbaFired',f.vertex(...a),f.vertex(...b),f.vertex(...c),uv(a),uv(b),uv(c),k);
 }
 function quad(w,f,a,b,c,d,k,t=k){
   face(w,f,a,b,c,k);face(w,f,a,c,d,t);
 }
 function span(p,q){
   return {...frame(...p,atan2(p[1]-q[1],q[0]-p[0])),length:hypot(q[0]-p[0],q[1]-p[1])};
 }
 function gable(w,out){
   const b=gallery.builder(w),L=length,D=width,post=6,pitch=L/post;
   const eaves=deck+2.826,ridge=eaves+.645;
   w.field.register(link,'covered');
   b.box(L/2,deck-.177,-D/2,L+.012,.351,D,0x948e80,'concrete');
   // Tiled piers and separate long girders. Nothing spans the path at grade.
   for(const v of [-.212,.212-D]){
     b.box(L/2,deck-.456,v,L,.286,.413,0xbfb8a0,'tile');
     b.box(L/2,deck-.618,v,L,.056,.439,gray,'concrete');
     b.box(L/2,deck+.433,v,L,.886,.209,peach,'wingSlip');
     b.box(L/2,deck+.986,v,L,.221,.208,slate,'metal');
     b.box(L/2,deck+1.131,v,L,.064,.265,gray,'metal');
     b.box(L/2,eaves-.051,v,L,.093,.239,iron,'rust');
     for(let j=1;j<post;j++){
       const u=j*pitch;
       b.box(u,1.537,v,.477,3.184,.462,0xd1c7b2,'tile');
       b.box(u,.171,v,.513,.413,.493,gray,'stone');
       b.box(u,3.033,v,.541,.138,.526,0x9a9386,'concrete');
       b.block(u,v,.513,.493);
       out.piers++;
     }
     // Breaks in the grey fascia, actual voids and a few pivoted frames.
     const n=post*2;
     for(let i=0;i<n;i++){
       const u=L*(i+.5)/n,W=L/n-.093,j=i+(v<-1?31:0);
       const y=deck+1.148,H=1.233;
       b.box(i*L/n,eaves-1.189,v,.079,2.411,.111,iron,'rust');
       b.box(u,y+H,v,W,.059,.096,iron,'rust');
       if(j%5!==3)b.box(u,eaves-.248,v,W,.416,.065,0x8c877f,'metal');
       else{
         face(w,gallery,[u-W*.5,eaves,v],[u+.71,eaves,v],[u-.732,eaves-.466,v],0x7d7a71);
         quad(w,gallery,[u+.59,eaves,v],[u+W*.5,eaves,v],[u+W*.5,eaves-.309,v],[u+.779,eaves-.501,v],0x938f86);
       }
       if(j%7===2||j%9===4)continue;
       b.box(u+.424,y+H*.5,v,.064,H,.081,0x87725b,'wood');
       if(j%4){
         b.plane(u-.439,y+H*.5,v,W*.5+.373,H-.066,0xffffff,'vitre');
         b.box(u+.891,y+H-.342,v,.836,.047,.061,0x9c8059,'wood');
       }else{
         b.box(u-.011,y+H*.5,v+.358,.061,H,.068,0x857056,'wood',.619);
         for(const h of [y+.031,y+H-.03])b.box(u-.548,h,v+.179,1.142,.052,.054,0x8b765f,'wood',-.331);
       }
     }
   }
   for(let j=0;j<=post*2;j++){
     const x=L*j/(2*post);
     b.box(x,deck-.291,-D/2,.158,.247,D-.27,0x807566);
     for(const k of [-1,1]){
       const v=-D*.5+k*(D*.5-.202);
       b.box(x,deck+1.593,v,.086,2.411,.111,iron,'rust');
       b.rod(x,eaves-.075,v,x,ridge-.078,-D/2,.098,iron,'rust',4);
       b.box(x,eaves-.141,v,.133,.411,.157,0x8e5c40,'rust');
     }
   }
   // Actual roof ridges run down the two slopes. Coarse purlins below.
   const N=4*Math.ceil(L/.204);
   for(const k of [-1,1]){
     const depth=D/2+.24;
     const q=(j,t)=>[L*j/N,ridge-(ridge-eaves)*t+.027*cos(j*PI*.5),-D/2+k*t*depth];
     for(let j=0;j<N;j++)
       quad(w,gallery,q(j,0),q(j,1),q(j+1,1),q(j+1,0),j%51<24?0x98958b:0x85837d);
     for(let j=1;j<5;j++)b.box(L/2,ridge-.073-(ridge-eaves)*j/4,-D/2+k*depth*j/4,L,.081,.087,iron,'rust');
   }
   b.box(L*.5,ridge+.042,-D*.5,L,.064,.321,0x7e7569,'metal');
   // Slatted partitions photographed from within the upper gallery.
   for(const u of [8.102,24.608]){
     for(let j=0;j<16;j++){
       const v=(j+.5)/16*D,h=ridge-deck-.645*abs(1-v*2/D)-.11;
       const gap=j>9&&j<14?2.135:0;
       b.box(u,deck+(h+gap)*.5,-v,.059,h-gap,.177,j%3?0x846645:0x997756,'wood');
     }
   }
   out.bridge={length:L,width:D,clearance:deck-.646,folds:N/4};
 }
 function portal(w,out){
   const F=balcony,b=F.builder(w),R=s[5],r=R.builder(w);
   const cx=1.456,cy=1.645,radius=.932,edge=1.058;
   const xm=.007,xM=2.942,ym=.118,yM=deck;
   const angles=Array.from({length:64},(_,i)=>i*PI/32);
   for(const u of [xm,xM])for(const v of [ym,yM])angles.push((atan2(v-cy,u-cx)+PI*2)%(PI*2));
   angles.sort((a,b)=>a-b);
   const point=(a,t,z)=>[cx+t*cos(a),cy+t*sin(a),z];
   const dist=a=>min((cos(a)>0?xM-cx:xm-cx)/cos(a),(sin(a)>=0?yM-cy:ym-cy)/(sin(a)||1e-10));
   const ceramic=[0xbba38e,0xd2bba3,0xbfa990,0xc3ae95,0xc9a692];
   for(let i=0;i<angles.length;i++){
     const a=angles[i],c=angles[(i+1)%angles.length]||2*PI;
     const e=min((c-a)*.131,.003);
     // Three courses of blue tile line a full-depth circular reveal, with a
     // white collar. The surrounding masonry actually stops at the circle.
     for(let j=0;j<3;j++){
       const p=-.118*j,q=p-.118;
       quad(w,R,point(a,radius,p),point(a,radius,q),point(c,radius,q),point(c,radius,p),
           (i+j)%3===1?0x819fb0:0x9dbaca);
       quad(w,R,point(a,radius-.003,p),point(c,radius-.003,p),point(c,radius-.003,p-.005),point(a,radius-.003,p-.005),0x6a7068);
     }
     quad(w,R,point(a,radius,.012),point(c,radius,.012),point(c,edge,.012),point(a,edge,.012),0x827263);
     quad(w,R,point(a+e,radius,.018),point(c-e,radius,.018),point(c-e,edge,.018),point(a+e,edge,.018),0xd6d2c8,0xe2dfd4);
     quad(w,R,point(a,radius,-.357),point(c,radius,-.357),point(c,dist(c),-.357),point(a,dist(a),-.357),0xc8b6a4);
     quad(w,R,point(a,edge,0),point(c,edge,0),point(c,dist(c),0),point(a,dist(a),0),0x766956);
     // Broken rose-coloured pieces with recessed grout. Radial construction
     // gives each segment the exact outer corner, not a circle decal.
     const count=5;
     const ring=(ang,t)=>edge+(dist(ang)-edge)*t;
     for(let j=0;j<count;j++){
       const l=j/count+.009,h=(j+1)/count-.008;
       const ta=a+e,tc=c-e;
       const p=(ang,t)=>point(ang,ring(ang,t),.009);
       quad(w,R,p(ta,l),p(tc,l),p(tc,h),p(ta,h),ceramic[(3*i+4*j)%5],ceramic[(2*i+3*j)%5]);
     }
   }
   const W=end-lip,X=(end+lip)/2;
   r.box(cx,.031,-.171,xM,.178,.354,gray,'concrete');
   r.box((R.length+xM)*.5,deck*.5,-.177,R.length-xM,deck,.354,cream,'wingSlip');
   r.box((R.length+xM)*.5,.165,-.198,R.length-xM,.386,.421,gray,'stone');
   const left=span(P[4],F.p(lip,0));
   elevation(out,w,left,0,range(left.length,1,5.206,5,.3),202,cream);
   b.box(lip+.067,1.796,-recess/2,.151,3.724,recess,0xc5ac92,'wingSlip');
   b.box(X,.021,-recess*.5,W,.215,recess,slate,'tile');
   b.box(X,deck-.198,-recess*.5,W,.368,recess,0x6b5642,'wood');
   for(let j=0;j<27;j++)b.box(X,deck-.408,-(j+.5)*recess/27,W,.066,.097,j%3?0x92755a:0x775944,'wood');
   b.box(X,deck*.5,-recess-.506,W,deck,.11,0x302a23,'dark');
   const pitch=W/8;
   for(let j=0;j<8;j++){
     const u=lip+pitch*(j+.5);
     b.box(u-pitch/2,1.713,-recess,.067,3.23,.117,0x877460,'wood');
     b.box(u,2.803,-recess,pitch,.068,.134,0x927861,'wood');
     b.plane(u,3.073,-recess,pitch-.051,.435,0xffffff,'vitre');
     if(j===5)continue;
     b.box(u,.57,-recess,pitch-.033,.893,.064,0x947b5c,'wood');
     b.box(u,1.05,-recess,pitch,.074,.081,0x8f7a5f,'wood');
     b.plane(u,1.911,-recess,pitch-.041,1.655,0xffffff,'vitre');
   }
   for(let i=0;i<8;i++){
     const y=3.423-.135*i;
     b.box(X,y,-.061,W-.047,.138,.132,i%2?0x746e5e:0x8a8778,'metal');
     b.box(X,y+.04,.031,W-.036,.052,.119,0x918a7a,'metal',0,-.254);
   }
   for(let j=0;j<15;j++){
     const y=.317+j*.193;
     b.box(end+.147,y,.004,.299,.182,.059,j%3?0x99785b:0x87674b,'concrete');
   }
   // Both storeys retain the steel awning skeleton.
   for(const k of [3.58,6.693]){
     b.box(F.length*.5,k,1.13,F.length-.18,.055,.049,iron,'rust');
     for(let j=0;j<8;j++){
       const x=.116+j*(F.length-.23)/7;
       b.box(x,k,.553,.047,.06,1.173,iron,'rust');
     }
   }
   const previous=w.field.stepAt?.bind(w.field);
   w.field.stepAt=(x,z)=>{
     if(abs(x-F.x)<17&&abs(z-F.z)<17){
       const [u,v]=F.uv(x,z);
       if(u>=lip&&u<=end&&v<0&&v>=-recess)return .1285;
     }
     return previous?.(x,z)||0;
   };
   w.field.register(F.rect(X,-recess*.5,W,recess),'covered');
   out.port={centre:R.vertex(cx,cy,0),radius,depth:recess};
 }

 function pattern(i,k,L){
   if(i===11){
     const rows=[{x:3.84,width:1.324,n:1},{x:6.098,width:1.201,n:1}];
     if(!k)rows.splice(1,0,{x:5.041,width:.872,exit:true});
     return rows;
   }
   if(i===12){
     const left=[1.529,4.104].map(x=>({x,width:1.41,n:1}));
     const centre=[6.861,9.662,12.476].map(x=>({x,width:k?1.67:1.286,exit:!k,n:1}));
     return [...left,...centre,...[15.33,18.109,20.896,23.75,26.67,28.867].map(x=>({x,width:1.578,n:1}))];
   }
   if([4,6,8,10,14,16,18,20,24,26,28,30,38,40,42,44].includes(i))
     return range(L,L>17?3:2,5.118,5,.293);
   if([5,9,15,19,25,29,39,43].includes(i))return [];
   if(i===0)return range(L,11,1.899,2,.417);
   if(i===21)return range(L,4,1.931,2,.39);
   if(i===33||i===47||i===1){
     const g=range(L,2,1.945,1,1.01);
     if(!k)g[0]={x:g[0].x,width:1.293,exit:true};
     else g[0].style='split';
     return g;
   }
   if(L<4.75)return [];
   if([7,13,17,27,41].includes(i))return range(L,2,1.997,2,.719);
   return [{x:L*.51,width:1.55,n:1,style:'split'}];
 }
 function office(w,out){
   const b=s[12].builder(w),c=s[11].builder(w);
   // Photo 01: the shallow return has horizontal pale tiles on yellow brick.
   // Individually missing slips expose staggered courses in the mortar.
   const N=28,M=45,dx=s[11].length/N,dy=(top-first)/M;
   const forbid=(x,y)=>x>3.055&&x<4.592&&((y>1.031&&y<3.19)||(y>4.42&&y<6.57))||
     (x>4.51&&x<5.566&&y<3.171)||(x>5.364&&x<6.815&&((y>1.045&&y<3.192)||(y>4.42&&y<6.58)));
   for(let j=0;j<M;j++){
     const y=first+dy*(j+.5);
     for(let i=0;i<N;i++){
       const x=dx*(i+.5);
       if(forbid(x,y))continue;
       const t=noise(i*44+j*7),rot=cos(x*4.839-y*1.028)*.334;
       const bare=y<.918+t*.36+rot||y>7.449-.35*t||((x-2.352+y*.052)**2*.983+(y-4.283-rot)**2*.606<.734+t*.404)
         ||(abs(y-3.52-rot)<.255+t*.213&&x>2&&x<5);
       if(bare){
         for(let k=0;k<2;k++)
           c.box(x+(k?min(.053,s[11].length-x-.118):0),y+(k-.5)*dy/2,.016,dx-.009,dy*.5-.007,
             .03+t*.018,t<.31?0xb08866:t<.68?0x9a795d:0xc2a078,'concrete');
       }else{
         c.box(x,y,.04,dx-.006,dy-.006,.072,y<1.46?peach:t<.31?0xcbb7a3:cream,'concrete');
       }
     }
   }
   for(let j=0;j<20;j++){
     const h=.494+j*.089;
     for(let i=0;i<36;i++){
       const u=(i+.5)*.242+(j%2)*.103;
       if(u>.724&&h>1.068&&u<2.391||u>3.3&&h>1.068&&u<4.91||u>6.065)continue;
       if(h>1.171+.276*noise(j+18*i)+.1*cos(u*3.409))continue;
       b.box(u,h,.014,.232,.082,.038,(j+2*i)%3?0xaa8569:0xb78d6a,'concrete');
     }
   }
   // Stepped entry, open side door, three shaded service doors. The middle
   // door retains the lower half of a wooden leaf.
   b.box(9.662,1.419,-.179,1.019,1.947,.048,0x928573,'wood');
   for(let j=0;j<3;j++)
     b.box(9.662,.753+j*.529,-.132,.833,.419,.068,0x766e5b,'wood');
   b.box(9.624,3.239,1.143,8.461,.198,2.489,0x928973,'stone');
   b.box(9.624,3.357,2.373,8.51,.059,.106,0x7d745b,'metal');
   const steps=[];
   for(const [sf,x,W]of [[s[11],5.041,1.082],[s[12],9.624,8.41]]){
     const t=sf.builder(w);
     for(let j=0;j<3;j++){
       const l=1.945-.345*j,h=first/3;
       t.box(x,h*(j+.5),l/2,W,h,l,0x80776a,'stone');
       t.box(x,h*(j+1)-.022,l,W,.044,.061,0x97866f);
     }
     for(const side of [-1,1]){
       const u=x+(W/2-.046)*side;
       for(const [v,y]of [[.17,.423],[1.132,.414],[1.914,.114]]){
         t.rod(u,y,v,u,y+.881,v,.022,iron,'rust',8);
         t.block(u,v,.056,.056);
       }
       for(const h of [.84,.455]){
         t.rod(u,.41+h,.17,u,.41+h,1.132,.023,iron,'rust',8);
         t.rod(u,.41+h,1.132,u,.102+h,1.914,.023,iron,'rust',8);
       }
     }
     steps.push({sf,x,W});
     w.field.register(sf.rect(x,.975,W,1.95),'covered');
   }
   const prior=w.field.stepAt?.bind(w.field);
   w.field.stepAt=(x,z)=>{
     if(abs(x-s[12].x)<20&&abs(z-s[12].z)<20){
       for(const p of steps){
         const [u,v]=p.sf.uv(x,z);
         if(v<0||v>1.945||abs(u-p.x)>p.W/2)continue;
         return (v<1.255?3:v<1.60?2:1)*first/3;
       }
     }
     return prior?.(x,z)||0;
   };
   out.steps=steps.length;
 }
 function mass(w,out){
   // The cuts are at the actual corners, not a hollow in the collision grid.
   // At grade the warm passage blocks the northern edge of the inner court.
   for(const p of [ground,west]){
     w.field.register(p,'wall');
     w.parcel(p,first,'road',0x776b5a,3.1);
     w.parcel(p,deck-.166,'road',0x625e55,4.4);
   }
   for(const p of [upperEast,upperWest,west])w.parcel(p,top-.179,'road',0x696759,4.5);
   w.parcel(low,deck-.074,'road',0x716859,4.46);
   for(const [i,f] of s.entries()){
     if(i===34||i===48||i===49)continue;
     for(const k of [0,1]){
       if((!k&&(i===4||i===5))||(k&&i===21))continue;
       const coat=[11,4,5,14,15,25,29].includes(i)?cream:(i%4?amber:peach);
       elevation(out,w,f,k,pattern(i,k,f.length),1201+i*113,coat,
         {band:i===4||i===10||i===30,ledge:i===21});
     }
   }
   const extra=(p,q,k,count,style,seed)=>{
     const f=span(p,q);
     elevation(out,w,f,k,count?range(f.length,count,1.879):[],seed,style,{ledge:seed===33});
   };
   extra(P[49],A,0,7,peach,33);
   extra(A,P[0],0,2,amber,34);extra(A,P[0],1,2,amber,35);
   extra(P[21],A,1,0,cream,36);extra(P[49],B,1,0,cream,37);extra(B,P[22],1,3,cream,38);
   for(const [i,j]of [[34,49],[48,35]]){
     const f=span(P[i],P[j]);
     elevation(out,w,f,0,[{x:f.length*.5,width:1.335,exit:true}],i*37,amber);
     elevation(out,w,f,1,[],i*71,cream);
   }
   // Short interior walls behind the banks of sash windows.
   const b=local.builder(w);
   for(const [x,z,W,D]of [[19.47,1.513,.209,33.6],[18.962,-19.805,18.279,.136],
      [-17.544,-20.202,18.245,.164],[-15.945,19.555,14.561,.18],[18.451,19.101,20.98,.166],
      [-25.935,26.827,.131,11.31],[9.905,-26.595,.13,11.13],[26.783,26.185,.127,11.023],
      [10.986,26.573,.143,11.452]]){
     b.box(x,deck,z,W,rise*2,D,0x645d4c,'plaster');
   }
   for(const [x,z,W,D]of [[19.58,2.215,7.269,28.834],[-16.408,-19.823,16.91,2.872],
       [18.794,19.45,22.128,2.988],[-16.876,19.73,12.225,2.721]]){
     for(const row of [0,1])b.box(x,first+(row+1)*rise-.171,z,W,.199,D,0x5e584d,'plaster');
   }
   for(const [x,z,W]of [[8.513,23.488,1.261],[11.047,-25.133,1.733],[18.585,2.048,1.289],
       [25.297,19.819,1.514],[-26.533,-25.742,1.558],[-19.619,19.445,1.525]])vent(b,x,z,W);
 }
 window.buildFriendship=(w,feature)=>{
   if(feature.id!==id||feature.points.length!==50||feature.levels!==2)return false;
   w.friendshipAudit=construct(w,a,out=>{
     mats(w.materials);
     out.piers=0;
     mass(w,out);gable(w,out);portal(w,out);office(w,out);
     window.buildFriendshipYard(w,local,out);
   });
   return true;
 };
})();
