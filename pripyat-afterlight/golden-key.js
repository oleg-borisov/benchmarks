/* Kindergarten 7 "Golden Key", 209561884 in 306554080.
 * See tools/GOLDEN-KEY.md for the two independent exterior views.
 * The ceramic terrace, offset roof and dormitory are actual volumes.
 */
(() => {
 'use strict';
 const {PI,hypot,sin,cos,min,abs}=Math;
 const {frame,noise}=NurseryForm;
 const {sides,pad,construct,range,elevation,vent,first,rise,deck,top}=NurseryWings;
 const id='w209561884',site=PRIPYAT_MAP.buildings.find(o=>o.id===id);
 if(!site||site.points.length!==51||site.levels!==2)return;
 const side=sides(site.points),local=frame(-285,188,side[24].angle);
 pad(local,[[0,-26,68,19],[-21,1,18,37],[20,1,21,37],[-1,25,68,18]]);
 const pink=0xc5937e,pale=0xd4a48a,rose=0xb88b78,iron=0x6e4937;
 const silk=0xbeb9a8,plain=0x968d7f,dusk=0x5e574c;
 const major=[5,13,19,29,35,40],blank=[0,4,14,18,30,34,41,45];
 const west=4.103,east=26.811,depth=5.81;
 // Front edge of the projecting hall, directed from the SE towards the NW.
 const F=side[37];
 const upperRing=[...site.points.slice(0,38),F.p(west,0),F.p(west,-depth),
                   F.p(east,-depth),F.p(east,0),...site.points.slice(38)];
 function apertures(i,row,L){
   if(i===35){
     // The white-tiled vertical mullion separates two long white-edged bands.
     const a=[{x:3.87,width:5.72,n:5},{x:11.42,width:5.706,n:5}];
     if(!row)a[0].style='clear';
     return a;
   }
   if(major.includes(i))return range(L,2,5.25,5,.42);
   if(blank.includes(i)||[6,10,12,20,21,27,28,36,39,47].includes(i))return [];
   if(i===38)return [{x:2.164,width:1.75,n:1,style:'split'},
     {x:6.43,width:1.46,exit:!row,n:1,style:'split'}];
   if(i===11||i===7)return [{x:L*.51,width:1.945,n:1,style:'split'}];
   if(i===24)return range(L,9,2.117);
   if(i===9||i===23||i===25){
     const boxes=range(L,i===9?9:10,2.068,2,.48);
     if(!row)boxes[i===9?4:1]={x:boxes[i===9?4:1].x,width:1.206,exit:true};
     return boxes;
   }
   if([1,3,15,17,31,33,42,44,50].includes(i))return range(L,3,2.63,2,.7);
   if([2,16,32,43].includes(i))return range(L,2,1.97,2,.83);
   if(i===49||i===22)return range(L,3,2.12);
   if(L<4.2)return [];
   return [{x:L*.49,width:1.95,n:1,style:'split'}];
 }
 function threshold(w,s,u,list){
   const b=s.builder(w);
   for(let j=0;j<3;j++){
     const l=1.54-.319*j;
     b.box(u,first*(j+.5)/3,l/2,2.168-j*.110,first/3,l,0x948e80,'stone');
     b.box(u,first*(j+1)/3-.023,l+.004,2.166-j*.110,.04,.031,0xaaa090);
   }
   w.field.register(s.rect(u,.768,2.166,1.54),'covered');
   list.push({s,u});
 }
 function terrace(w,out){
   const b=F.builder(w);
   const other=(a,d,c,e)=>({...frame(...F.p(a,d),F.angle+Math.atan2(d-e,c-a)),length:hypot(a-c,d-e)});
   const middle=other(west,-depth,east,-depth),end=other(east,-depth,east,0);
   // Lower band and higher, recessed row have distinct sill elevations.
   const count=8,pitch=middle.length/count;
   const band=Array.from({length:count},(_,j)=>({x:(j+.5)*pitch,n:2,width:2.122}));
   elevation(out,w,F,0,band.map(a=>({...a,x:west+a.x,sill:.953,lintel:2.751})),410,pink);
   for(const [j,g]of [other(0,0,west,0),other(west,0,west,-depth),middle,end,other(east,0,F.length,0)].entries()){
     let holes=[];
     if(j===2)holes=band.map(a=>({...a,sill:.686,lintel:2.691}));
     if(j===3)holes=[{x:.767,width:.731,exit:true},{x:4.54,n:1,width:1.273,style:'split'}];
     elevation(out,w,g,1,holes,416+j*17,pink);
   }
   out.terrace={width:east-west,depth,bays:count,returnWidth:end.length};
   b.box((east+west)*.5,deck-.081,-depth*.5-.048,east-west,.172,depth-.086,0x4c4942,'stone');
   b.box((east+west)*.5,deck+.102,-.133,east-west,.201,.266,0x94806a,'brick');
   b.box((east+west)*.5,deck+.235,-.139,east-west+.092,.075,.342,0x9a9080,'concrete');
   // Narrow white courses and the bare segment of the parapet.
   for(let i=0;i<34;i++){
     if([21,22,23].includes(i))continue;
     b.box(west+.334+(east-west)*i/34,deck+.097,-.287,.662,.127,.046,silk,'plaster');
   }
   const wall=end.builder(w);
   wall.box(2.223,deck+1.963,.277,1.635,3.951,.651,pale,'wingSlip');
   wall.box(2.223,deck+3.983,.286,1.742,.142,.738,dusk,'stone');
   wall.box(2.304,deck+3.684,.821,1.438,.067,.538,plain,'metal',0,.055);
   wall.box(2.023,deck+3.429,.609,.17,.48,.03,0x2a2922,'dark');
   wall.rod(2.716,top+.033,.27,2.716,top+.501,.27,.249,iron,'rust',14);
   wall.rod(2.716,top+.394,.27,2.716,top+.469,.27,.284,dusk,'rust',14);
   wall.rod(2.716,top+.51,.27,2.716,top+.517,.27,.203,0x241e18,'dark',14);
   for(let j=0;j<15;j++){
     const h=.491+.129*j,k=j%2;
     wall.box(5.58+k*.068,deck+h,.026,.441-k*.123,.117,.062,
       j%3?0xab8058:0xb88a59,'concrete');
   }
   // The tipped cylinder on the 2010 roof is visible above the moss and felt.
   b.rod(22.632,deck+.307,-1.8,23.688,deck+.307,-1.712,.275,iron,'rust',16);
   for(const s of [-1,1]){
     const x=23.16+s*.534,z=-1.756+s*.044;
     b.rod(x,deck+.307,z,x+s*.033,deck+.307,z,.305,0x854632,'rust',16);
     b.rod(x+s*.033,deck+.307,z,x+s*.04,deck+.307,z,.258,0x291e18,'dark',16);
   }
   for(let j=0;j<41;j++){
     const x=west+.52+(east-west-1.3)*noise(j+534);
     b.box(x,deck+.025,-.67-noise(j*2.71)*4.386,.088+.55*noise(j*4.85),
       .017,.122+.42*noise(j*13),j%4?0x4c5030:0x705e45,'stone',.705*j);
   }
   // On Joosse's view several external steel outriggers remain below the band.
   for(let j=0;j<7;j++){
     const u=west+pitch*(1+j);
     b.box(u,1.547,.557,.043,.052,1.149,iron,'rust');
     b.rod(u,1.212,.033,u,1.543,1.082,.021,iron,'rust',6);
     b.box(u,1.416,.032,.141,.46,.068,0x725440,'metal');
     b.block(u,.557,.043,1.149);
   }
   b.box((west+east)/2,1.566,1.121,pitch*6+.03,.048,.045,iron,'rust');
   // Below head height: a very narrow physical stop along the actual frame.
   b.block((west+east)/2,1.121,pitch*6+.03,.045);
 }
 function crib(b,x,z,j){
   const y=first,off=j%2===0?.97:.915,H=y+off;
   const paint=j%2?0xa48963:0xab9f7f;
   const tube=(p,q,r=.014,t=iron)=>b.rod(...p,...q,r,t,'rust',6);
   // Bowed head and foot hoops with tangent elbows.
   for(const sign of [-1,1]){
     const v=z+sign*.655;
     for(const side of [-1,1]){
       const u=x+.325*side,end=H-.106;
       tube([u,y,v],[u,end,v],.019,paint);
       let a=[u,end,v];
       for(let n=1;n<=4;n++){
         const rad=PI*n/8,q=[x+side*(.219+.106*cos(rad)),end+.106*sin(rad),v];
         tube(a,q,.018);a=q;
       }
     }
     tube([x-.219,H,v],[x+.219,H,v],.018);
     tube([x-.325,H-.145,v],[x+.325,H-.145,v],.014,paint);
     for(let i=-2;i<=2;i++){
       const u=x+.099*i;
       tube([u,y+.267,v],[u,H-.145,v],.009,(j+i)%2?iron:paint);
     }
   }
   for(const s of [-1,1]){
     b.box(x+s*.318,y+.27,z,.031,.061,1.337,dusk,'rust');
     tube([x+s*.324,y+.667,z-.655],[x+s*.324,y+.667,z+.655],.013,paint);
   }
   for(let i=0;i<12;i++)
      b.box(x,y+.28,z+(i-5.5)*.102,.633,.021,.031,0x715644,'rust');
 }
 function rooms(w,out){
   // Partial internal divisions and soffits set well behind the independent
   // sashes. The particular allocation of rooms to wings is not surveyed.
   const b=local.builder(w);
   for(const [x,z,u,v]of [[-20.51,.7,.151,39.8],[17.497,0,.129,39.7],
      [-2.939,-20.4,32.2,.152],[-13.7,25.9,.129,10.8],[23.884,23.96,.14,9.3],
      [-25.494,-30.7,.136,7.6]]){
     b.box(x,deck,z,u,2*rise,v,0x625e51,'plaster');
   }
   for(const [x,z,u,v]of [[-28.68,-28.1,7.26,10.33],[25.9,-28,9.311,10.81],
    [26,25.09,9.31,13.71],[17.22,.68,9.906,28.76],[-20.65,.2,6.52,27.18]]){
     for(const r of [0,1])b.box(x,first+(r+1)*rise-.17,z,u,.286,v,dusk,'plaster');
   }
   const C=side[35].builder(w);
   C.box(4.024,first+1.507,-6.804,7.828,3.015,.207,0x999687,'plaster');
   C.box(7.965,first+1.566,-3.591,.177,3.14,6.717,0x918978,'plaster');
   for(let j=0;j<6;j++)C.box(.559+j*1.292,deck-.348,-3.592,.117,.237,6.724,0x968e7b,'plaster');
   out.cribs=0;
   for(const [j,[x,z]]of [[1.958,-1.668],[3.344,-2.163],[4.689,-1.707],[6.26,-1.612],[5.833,-4.233]].entries()){
     crib(C,x,z,j);out.cribs++;
   }
   // Short, open, nursery-height shelf along the side, and two overturned
   // bed ends stacked behind the front row, as in Another Bedroom.
   for(const [x,z]of [[3.217,-4.321],[4.26,-4.019]]){
     const u=x-.373,v=x+.373;
     for(const side of [-1,1]){
       const t=z+.326*side;
       C.rod(u,.656,t,v,1.68,t,.017,iron,'rust',6);
       C.rod(u+.365,.395,t,v+.365,1.419,t,.021,plain,'rust',6);
       for(let j=0;j<6;j++)C.rod(u+j*.075,.656+j*.102,t,u+.365+j*.075,.395+j*.102,t,.01,0x9d8e6e,'rust',6);
     }
     C.rod(v,1.68,z-.326,v,1.68,z+.326,.017,iron,'rust',6);
     C.rod(v+.365,1.419,z-.326,v+.365,1.419,z+.326,.017,plain,'rust',6);
   }
   for(const t of [-5.073,-4.079,-3.086])C.box(7.617,first+.522,t,.419,1.044,.043,0x908566,'wood');
   for(let j=0;j<4;j++)C.box(7.617,first+.067+j*.319,-4.079,.421,.035,2.053,0xb4a38d,'wood');
   C.box(7.793,first+.523,-4.079,.032,1.046,2.052,0x706247,'wood');
   C.box(7.508,first+.539,-4.43,.327,.265,.359,0x705632,'wood',.056);
   // Exposed low pipe and radiator ribs beneath the broken sill.
   for(let i=0;i<18;i++)C.box(2.594+i*.059,first+.351,-.521,.045,.477,.121,0x8e8165,'metal');
   C.rod(1,first+.115,-.56,6.911,first+.115,-.56,.024,0x876b56,'rust');
   // Lost outer slips uncover stepped, individually recessed brick courses.
   for(let j=0;j<9;j++){
     const l=1+Math.floor(noise(j+.731)*3);
     for(let n=0;n<l;n++)
       C.box(7.118+n*.217+(j%2)*.087,1.459+j*.087,.051,.208,.08,.048,
         (j+n)%3?0x976d4f:0xb88763,'concrete');
     C.box(7.041,1.447+j*.087,.06,.073,.079,.066,0xc3aa95,'stone',0,0,.08*j);
   }
 }
 window.buildGoldenKey=(w,a)=>{
   if(a.id!==id||a.points.length!==51||a.levels!==2)return false;
   w.goldenKeyAudit=construct(w,a,out=>{
     w.field.register(a.points,'wall',a.holes);
     w.parcel(a.points,first,'road',0x7d745f,3.7);
     w.parcel(a.points,deck-.074,'road',0x837665,3.8);
     w.parcel(upperRing,top-.176,'road',0x6b6458,4.27);
     const ledges=[];
     for(const [i,s]of side.entries()){
       if(i===37)continue;
       for(const row of [0,1]){
         const holes=apertures(i,row,s.length);
         elevation(out,w,s,row,holes,701+i*151,i%7<3?rose:pale,
           {band:major.includes(i),drip:!row&&blank.includes(i)});
         for(const h of holes)if(h.exit&&!row)threshold(w,s,h.x,ledges);
       }
     }
     const previous=w.field.stepAt?.bind(w.field);
     w.field.stepAt=(x,z)=>{
       if(abs(x-local.x)<53&&abs(z-local.z)<53){
         for(const {s,u}of ledges){
           const [a,b]=s.uv(x,z);
           if(b<0||b>1.54)continue;
           for(let j=2;j>=0;j--)
             if(b<=1.54-j*.319&&abs(a-u)<=1.084-.055*j)return first*(j+1)/3;
         }
       }
       return previous?.(x,z)||0;
     };
     terrace(w,out);rooms(w,out);
     const b=local.builder(w);
     for(const [x,z,L]of [[20.254,10.5,1.221],[19.71,2.525,1.38],[19.9,-8.011,1.45],
         [15.771,-11.621,1.342],[-20.25,8.118,1.601],[-20.533,-8.709,1.29],
         [-2.623,-20.4,1.035],[-9.87,24.39,1.31],[8.49,-26.44,1.03]])vent(b,x,z,L);
   });
   return true;
 };
})();
