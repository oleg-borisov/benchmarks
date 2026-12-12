/* Nursery no. 3, 16-A Lenin Avenue, Pripyat. See tools/SUNSHINE.md.
 * Layout: OSM w84141641. End wall and street side: 328981 / 328982.
 * Yard on the opposite side, joinery and furniture: 14 Jan 2019.
 */
(()=>{
 'use strict';
 const {PI,abs,min,max,sin,cos,hypot}=Math;
 const {frame,noise}=NurseryForm;
 const {sides,pad,construct,range,elevation,vent,first,rise,deck,top}=NurseryWings;
 const id='w84141641',a=PRIPYAT_MAP.buildings.find(o=>o.id===id);
 if(!a||a.levels!==2||a.points.length!==20)return;
 const edge=sides(a.points),F=edge[0],N=edge[14],pair=[-1,1];
 const rose=0xd4a891,buff=0xd7b499,bark=0x594638,iron=0x74503a;
 const cx=F.p(34,-9.6);
 pad({...F,x:cx[0],z:cx[1]},[[34,-9.6,69.9,21.5],[34,-25.1,43,14.4],[14,5,32,8.6]]);
 // Four alternating low rails and high transoms, not a row of painted windows.
 // The left room has a deliberately unobstructed view through one lost pane.
 function strip(b,x,l,y,i,r,j,out){
   const below=y+.648,above=y+2.787,h=above-below,mid=(below+above)*.5;
   const shade=i===4?0x809291:0x7796a1,span=(l-.12)/4;
   const bar=(a,k,w,t,d=-.193)=>b.box(a,k,d,w,t,.101,shade,'wood');
   for(const s of pair){
     bar(x+s*(l/2-.046),mid,.092,h);bar(x,mid+s*(h/2-.047),l-.17,.094);
   }
   for(let p=1;p<4;p++)bar(x+(p-2)*span,mid,.096,h-.166);
   for(let p=0;p<4;p++){
     const a=x+(p-1.5)*span,seed=i*379+r*113+j*17+p;
     const high=p%2===1,cy=high?above-.499:below+.521;
     const bottom=high?below+.095:cy+.041,cap=high?cy-.041:above-.095;
     const w=span-.095,m=(bottom+cap)*.5,clear=!i&&!r&&!j&&p===3;
     bar(a,cy,span-.076,.082);
     if(noise(seed+.16)>.221){
       const y0=high?cy+.04:below+.087,y1=high?above-.087:cy-.041;
       b.plane(a,(y0+y1)/2,-.192,w,y1-y0,0xffffff,'vitre');out.panes++;
     }
     if(!clear&&noise(seed+1.55)<.178){
       const ang=.268+.959*noise(seed+.35);
       const u=a+w*.5*(1-cos(ang)),v=-.242-w*.5*sin(ang);
       for(const s of pair){
         b.box(u+s*w*.5*cos(ang),m,v+s*w*.5*sin(ang),.044,cap-bottom,.054,shade,'wood',-ang);
         b.box(u,m+s*(cap-bottom)*.5,v,w,.045,.054,shade,'wood',-ang);
       }
       if(seed%3===0){b.plane(u,m,v,w-.038,cap-bottom-.036,0xffffff,'vitre',-ang);out.panes++;}
       out.open++;
     }else if(!clear&&noise(seed+.685)>.443){
       b.plane(a,m,-.184,w+.014,cap-bottom,0xffffff,'vitre');out.panes++;
     }
     if(high){
       b.box(a+w*.5-.041,below+.757,-.106,.02,.157,.052,0x554237,'rust');
       b.box(a+w*.5-.088,below+.771,-.081,.099,.022,.041,0x88765e,'metal');
     }
   }
   b.box(x,below+.026,-.074,l+.056,.043,.388,0xa69e90,'metal',0,.096);
   b.box(x,below-.02,.121,l+.05,.059,.022,0x8e755f,'rust');
   out.bays++;
 }
 function bays(w,i,out){
   const f=edge[i],b=f.builder(w),L=f.length,W=(L-1.331)*.5;
   const wall=(l,r,y,h,col=rose,mat='wingSlip',d=.362)=>{
     b.box((l+r)*.5,(y+h)*.5,-d*.5,r-l,h-y,d,col,mat);
   };
   wall(-.008,L+.008,-.36,first,0x746350,'stone',.394);
   wall(0,.448,first,top,buff);wall(L-.448,L,first,top,buff);
   wall(L/2-.2175,L/2+.2175,first,top,buff);
   for(const r of [0,1]){
     const y=first+rise*r;
     for(const j of [0,1]){
       const x=.448+W/2+j*(W+.435);
       wall(x-W/2,x+W/2,y,y+.648);wall(x-W/2,x+W/2,y+2.787,r?top:deck);
       strip(b,x,W,y,i,r,j,out);
       const rust=j===0?0x684433:0x865241;
       b.box(x,y+2.797,.034,W,.048,.124,rust,'metal');
       if(!r&&i<9)for(let k=0;k<11;k++)
         b.box(x+(k-5)*W/11,deck+(k%2?.286:-.238),.017,.107,.108,.042,rust,'concrete');
     }
     out.runs++;
   }
   for(const x of [.228,L*.5,L-.228]){
     b.box(x,4.006,.053,.426,7.248,.197,buff,'wingSlip');
     b.box(x,4.005,.147,.399,7.226,.022,0xd4ba9e,'wingSlip');
   }
   // Stepped, dark V pattern in the street photograph. Every dark inlay
   // has its own thickness, shadow and missing or chipped neighbours.
   if(i<9){
     const n=i===0?14:13,step=(L-.97)/n,unit=step/6;
     b.box(L/2,7.141,.017,L-.89,.961,.061,0xd6c6b0,'wingSlip');
     for(let q=0;q<n;q++){
       const center=.485+(q+.5)*step;
       for(const s of pair)for(let k=0;k<3;k++){
         const a=center+s*(2.5-k)*unit,v=noise(1021*i+q*71+k*5+s);
         if(v<.047)continue;
         b.box(a,7.433-k*.148,.063+.007*v,unit-.009,.141,.04,
           v>.58?0x69453a:0x523933,'concrete',0,0,(v-.5)*.043);out.inlays++;
       }
       b.box(center,7.012,.067,unit*.94,.154,.038,0x5c4232,'concrete');
       b.box(center,7.418,.062,unit*.83,.147,.036,0x795044,'concrete');
       out.inlays+=2;
     }
   }
   b.box(L/2,top+.018,-.133,L+.061,.077,.59,0x685344,'metal');
 }
 // Abstract ball and a small figure in blue on the short south-west end wall.
 // This is a reduced interpretation of the motif, not a reproduction of art.
 function endPanel(w,out){
   const b=edge[19].builder(w),p=.0792,x=16.714,base=4.261;
   const inStroke=(u,v,a,b,c,d,r)=>{
     const t=min(1,max(0,((u-a)*(c-a)+(v-b)*(d-b))/((c-a)**2+(d-b)**2)));
     return hypot(u-a-t*(c-a),v-b-t*(d-b))<=r;
   };
   for(let j=0;j<=32;j++)for(let k=-18;k<=17;k++){
     const u=k*p,v=j*p,r=noise(j*145+k+21.4);
     let col=0;
     if(hypot(u+.861,v-2.196)<.271)col=0xb3673d;
     if(inStroke(u,v,.63,.89,.61,.087,.113)||inStroke(u,v,.46,.88,.36,.176,.108))col=0x896e55;
     if(inStroke(u,v,.54,1.591,.54,.73,.265))col=j>12?0x427e9b:0x3f6693;
     if(inStroke(u,v,.51,1.449,.061,1.986,.109))col=0x6398b3;
     if(inStroke(u,v,.064,1.956,-.157,2.139,.084))col=0xe0c6a9;
     if(hypot(u-.51,v-2.018)<.274)col=v>2.145||u>.668?0x453731:0xe9c5a6;
     if(hypot((u+.349)*.41,v-.294)<.179)col=r>.52?0xb88144:0xb26f40;
     if(!col||r<.062)continue;
     b.box(x+u,base+v,.018+.006*r,p-.004,p-.005,.048,col,'concrete');out.chips++;
   }
   b.box(x,base-.077,.063,2.598,.059,.167,bark,'metal');
   // Small broken tile fields in both arms of the inner courtyard.
   for(const i of [1,3,13,15]){
     const sf=edge[i],t=sf.builder(w);
     for(let j=0;j<7;j++)for(let k=0;k<38;k++){
       const r=noise(i*136+j*217+k*2.7),v=(k+.5)*.201;
       if(j>2+2*sin(.868*v+.1*i)+.1*v+.94*r)continue;
       t.box(i===3||i===15?sf.length-v:v,7.552-.087*j,.022,.193,.079,.077,
          r<.45?0x9c6e50:0xa68168,'concrete',0,0,.036*(r-.5));out.bricks++;
     }
   }
 }
 const stairs=[
   {i:2,d:1,x:1.591,L:5.588,landing:2.245},
   {i:6,d:-1,x:15.312,L:5.588,landing:2.245},
   {i:14,d:-1,x:7.171,L:5.012,landing:2.102},
   {i:14,d:1,x:8.247,L:5.012,landing:2.055}
 ];
 function schedule(i,row,L){
   if(i===19||i===9)return [2.023,4.851,7.737,10.58].map(x=>
      ({x:i===19?x:L-x,n:2,width:1.974})).sort((a,b)=>a.x-b.x);
   if(i===2||i===6){
     const t=stairs.find(q=>q.i===i),mid=t.x+t.d*(t.L+t.landing*.5);
     const o=[{x:mid,exit:true,width:1.326}];
     for(const s of pair){
       const len=(s>0?L-mid:mid)-.75;
       for(const b of range(len,3,1.927,2,.223))o.push({...b,x:mid+s*(b.x+.75)});
     }
     return o.sort((a,b)=>a.x-b.x);
   }
   if(i===14)return range(L,9,1.416,2,.422).map((b,j)=>j===0||j===8?{...b,width:.895,n:1}:b);
   if(i===13||i===15){
     const al=range(L,6,1.03,1,.177);
     al[i===13?5:0]={x:i===13?L-1.044:1.044,width:1.136,exit:true};
     return al;
   }
   if(i===10||i===18)return range(L,4,1.816,2,.702);
   if(i===1||i===3||i===5||i===7)return range(L,4,1.605,2,.638);
   return range(L,4,1.648,2,.548);
 }
 // Straight flights on the connector face. In the 2019 view the two
 // landings sit opposite one another; the western return has a slim guard.
 function flight(w,t,out){
   const {i,x,d,L,landing}=t,f=edge[i],b=f.builder(w),D=1.728,W=D-.063;
   const n=i===14?21:22,p=L/n,h=deck/n,u=l=>x+d*l,end=L+landing;
   for(let j=0;j<n;j++){
     const a=u((j+.5)*p);
     b.box(a,(j+1)*h-.057,D/2,p+.016,.114,W,0xb7a189,'stone');
     b.box(a-d*.5*p,(j+1)*h-.093,D/2,.029,.138,W,0x927762,'concrete');
     b.box(a-d*.5*p,(j+1)*h-.013,D/2,.031,.023,W+.051,0x937461,'metal');
   }
   b.box(u(L+landing/2),deck-.096,D/2,landing+.02,.192,W+.041,0xa48e75,'concrete');
   const tube=(p,q,r=.022,col=iron)=>b.rod(...p,...q,r,col,'rust',6);
   for(const v of [.165,D-.17]){
     tube([x,.008,v],[u(L),deck-.177,v],.082);
     tube([u(L+.125),-.113,v],[u(L+.125),deck-.144,v],.055);
     tube([u(end-.111),-.113,v],[u(end-.111),deck-.144,v],.053);
   }
   const z=D-.036;
   for(const ht of [.548,1.007]){
     const col=ht>.9?0x80553e:0x68665c;
     tube([x,ht+.094,z],[u(L),deck+ht,z],.024,col);
     tube([u(L),deck+ht,z],[u(end),deck+ht,z],.023,col);
     if(i!==14)tube([u(end),deck+ht,z],[u(end),deck+ht,.019],.024,col);
   }
   for(let j=0;j<n;j+=2){
     const a=u((j+.5)*p);
     tube([a,(j+1)*h,z],[a,(j+1)*h+1.009,z],.016);
   }
   for(let j=0;j<8;j++){
     const a=u(L+landing*j/7);
     tube([a,deck-.026,z],[a,deck+1.006,z],.016);
   }
   if(i!==14)for(let j=1;j<=6;j++)tube([u(end),deck,.27*j],[u(end),deck+1.009,.27*j],.016);
   w.field.register(f.rect(u(end*.5),D*.5,end+.05,D+.071),'covered');
   b.block(u(end*.5),z,end-.045,.044);
   b.block(u(end),D/2,.054,D-.04);
   t.f=f;t.D=D;t.n=n;t.end=end;
   out.steps+=n;
 }
 function ceiling(w){
   const b=F.builder(w);
   for(const [x,z,W,D]of [[6.2,-9.4,11.8,18],[33.5,-9.4,10.44,18],[62,-9.51,10.961,18],
     [33,-15.6,63.4,5.66],[19.9,-24.39,11.95,12.213],[47.6,-24.39,11.95,12.213]]){
     for(const h of [deck,deck+rise])
       b.box(x,h-.087,z,W,.152,D,0x9d8b7b,'plaster');
   }
   for(const [x,z,W,D]of [[6.328,-9.2,.128,17],[33.61,-8.405,.133,15.46],[62.122,-9.441,.143,18],
     [19.859,-25.112,.139,10.856],[47.749,-25.151,.137,10.789],[33.6,-15.93,65.358,.142]]){
     b.box(x,3.892,z,W,6.997,D,0x9b947e,'plaster');
   }
   for(const [x,z,W]of [[5.897,-9.64,.998],[30.13,-13.091,1.107],[62.46,-6.443,1.17],
     [21.738,-21.399,1.118],[49.123,-25.11,1.196]])vent(b,x,z,W,.404);
   for(const x of [6.9,34.61,63.27]){
     b.rod(x,top-.128,-9.90,x,top+2.934,-9.90,.019,iron,'rust',6);
     for(const h of [1.667,2.693])b.rod(x-.815,top+h,-9.871,x+.807,top+h,-9.925,.013,0x937966,'metal',5);
   }
 }
 // Keep the original footprint collision during the tree pass. A new
 // playground must not change the random forest in unrelated districts.
 // Install all of its extra solids afterwards; no existing tree is removed.
 window.stageSunshine=(w,site)=>{
   if(site.id!==id||site.levels!==2||site.points.length!==20)return false;
   w.field.register(site.points,'wall',site.holes);
   w.finishSunshine=()=>{delete w.finishSunshine;buildSunshine(w,site,true)};
   return true;
 };
 window.buildSunshine=(w,site,staged=false)=>{
   if(site.id!==id||site.levels!==2||site.points.length!==20)return false;
   w.sunshineAudit=construct(w,site,out=>{
     Object.assign(out,{inlays:0,chips:0,bricks:0,steps:0});
     if(!staged)w.field.register(site.points,'wall',site.holes);
     for(const [h,c]of [[first,0x9d8c74],[deck,0x7b6d59],[top-.077,0x65594c]])
       w.parcel(site.points,h,'road',c,4.263);
     for(const [i,s]of edge.entries()){
       if([0,4,8,12,16].includes(i))bays(w,i,out);
       else for(const row of [0,1])
         elevation(out,w,s,row,schedule(i,row,s.length),203+67*i,i===19?buff:rose,{drip:!row});
     }
     ceiling(w);endPanel(w,out);
     for(const t of stairs)flight(w,t,out);
     const prev=w.field.stepAt?.bind(w.field);
     w.field.stepAt=(x,z)=>{
       if(x>301&&x<392&&z>75&&z<195){
         for(const t of stairs){
           const [u,v]=t.f.uv(x,z),p=t.d*(u-t.x);
           if(p<0||p>t.end||v<0||v>t.D)continue;
           if(p>=t.L)return deck;
           return deck*(1+Math.floor(p*t.n/t.L))/t.n;
         }
       }
       return prev?.(x,z)||0;
     };
     buildSunshineRoom(w,F,out);
     buildSunshineYard(w,F,N,out);
   });
   return true;
 };
})();
