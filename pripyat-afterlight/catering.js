/* МСЧ-126 · catering kitchen. This is the smaller, western building.
   See CATERING.md for the conflicting album captions and the alignment.
   Footprint: © OpenStreetMap contributors (ODbL 1.0). */
(() => {
 'use strict';
 const id='w209878492',glaze='kitchenGlaze',masonry='kitchenBrick';
 const deck=.436,sill=1.416,head=3.237,top=5.389,roof=4.154;
 const iron=0x5d4938,grout=0x826f5f,cement=0x938776;
 const rnd=k=>{const f=Math.sin(43.827*k-153.249)*13161.327;return f-Math.floor(f)};
 const pick=(k,a)=>a[Math.floor(rnd(k)*a.length)];
 const straw=[0xd1ae8d,0xcbae8a,0xd4b593,0xd0b291,0xd1b490,0xc7ab92];
 const coral=[0xbf8c6b,0xc38660,0xc48e6c,0xcf9674];
 const chalk=[0xe0cebb,0xd2c6af,0xc6b7a3,0xd6c6b7];
 const bond=[0xab895f,0x927057,0x8e795e,0x8a6c58,0xb4966d,0x845d49,0x966848,0xbb956c];
 const jade=[0x304844,0x384f4f,0x28514b];
 function finish(w){
   for(const name of [glaze,masonry]){
     const m=w.materials[name]=w.materials.schoolPanel.clone();
     const tile=name===glaze;
     m.roughness=tile?.611:.883;
     m.normalScale.multiplyScalar(tile?.76:2.17);
     m.customProgramCacheKey=()=>name+'-1';
     m.onBeforeCompile=shader=>{
       shader.uniforms.kDatum={value:w.datum};
       shader.vertexShader='varying vec3 kP; varying vec2 kEdge; uniform float kDatum;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        kP=(instanceMatrix*vec4(position,1.)).xyz;
        kP.y-=kDatum;
        kEdge=uv;
        vMapUv=vec2(kP.x+kP.z,kP.y)*.536;
        vNormalMapUv=vMapUv*${tile?'1.53':'2.19'};`);
       shader.fragmentShader='varying vec3 kP; varying vec2 kEdge;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 face=vec2(kP.x+kP.z,kP.y);
        float fine=texture2D(map,face*2.081).g;
        float stone=texture2D(map,face*.469).g;
        float grime=texture2D(map,face*.179).g;
        float drip=texture2D(map,face*vec2(.915,.138)+.052*stone).g;
        vec2 lip=min(kEdge,1.-kEdge);
        float width=min(lip.x,lip.y);
        float wear=smoothstep(.001,.036,width);
        float stains=smoothstep(.183,.314,.54*grime+.71*drip+.28*stone);
        float soil=1.-smoothstep(.15,1.35,kP.y+grime-.151);
        float body=clamp(.721+.973*stone+.441*fine+.23*grime,.73,1.115);
        vec3 layer=diffuseColor.rgb*body*(1.-stains*vec3(.183,.228,.273))*
           (1.-soil*vec3(.268,.197,.301));
        ${tile?`
         float rim=(1.-wear)*(.4+.9*fine);
         float chips=smoothstep(.231,.334,stone+.439*fine)*(1.-smoothstep(.026,.166,width));
         layer=mix(layer,vec3(.127,.099,.071),chips*.531);
         diffuseColor.rgb=layer*(1.-.33*rim);`:`
         diffuseColor.rgb=layer*(.77+.23*wear)*(.84+.86*fine);`}`);
     };
   }
 }
 function wall(w,p,b){
   const dx=b[0]-p[0],dz=b[1]-p[1],L=Math.hypot(dx,dz),c=dx/L,s=dz/L;
   const f=w.builder(...p,Math.atan2(-dz,dx));
   f.L=L;
   f.xz=(u,v)=>[p[0]+u*c-v*s,p[1]+u*s+v*c];
   f.uv=(x,z)=>[(x-p[0])*c+(z-p[1])*s,(z-p[1])*c-(x-p[0])*s];
   f.level=(u,v)=>w.original.groundY(...f.xz(u,v))-w.datum;
   return f;
 }
 function fenestration(f,{x,b,w,h,k,type}){
   const l=x-w*.5,r=x+w*.5,y=b+h*.5;
   const door=type==='door',vent=type==='vent',hole=type==='lost';
   const shade=pick(k,[0x948e84,0xaaa79c,0xb6b8ad,0x938472]);
   const deep=door?.53:vent?.22:.741;
   f.box(x,y,-deep-.024,w+.028,h+.039,.051,vent?0x38332f:door?0x27221d:0x36312c,'dark');
   for(const s of [-1,1]){
     f.box(x+s*w/2,y,-deep/2-.012,.037,h,deep,0x988470,'schoolPanel');
     f.box(x,y+s*h/2,-deep/2-.012,w,.037,deep,0x8d8072,'schoolPanel');
   }
   if(vent){
     for(let j=0;j<10;j++)f.box(x,b+(j+.5)*h/10,-.101,w-.038,.022,.086,0x675f51,'metal',0,-.331);
     return;
   }
   f.box(x,b+h+.061,-.024,w+.191,.132,.146,cement,'concrete');
   if(door){
     for(const u of [l+.021,r-.021])f.box(u,y,-.244,.071,h,.154,0x7d847a,'wood');
     f.box(x,b+h-.034,-.241,w,.084,.144,0x747970,'wood');
     f.box(x,b-.002,-.081,w+.108,.065,.242,0x786a54,'wood');
     f.box(x,b+h+.154,.031,.237,.104,.057,0x675c48,'metal');
     f.rod(x-.118,b+h+.166,.052,x-.256,b+h+.197,.063,.009,iron,'rust',5);
     return;
   }
   const centre=l+w*.641,cross=b+h*.731;
   for(const u of [l+.033,centre,r-.033])f.box(u,y,-.136,.081,h,.094,shade,'wood');
   for(const Y of [b+.043,b+h-.045])f.box(x,Y,-.132,w,.084,.1,shade,'wood');
   f.box((l+centre)/2,cross,-.128,centre-l,.079,.114,shade,'wood');
   const pane=(a,c,b,d)=>{
     f.plane((a+c)*.5,(b+d)*.5,-.177,c-a-.069,d-b-.074,0xffffff,'vitre');
   };
   if(!hole)pane(l+.041,centre,b+.038,cross);
   else{
     f.box(l+.091,(b+cross)*.5,-.182,.041,cross-b-.071,.067,0x786a57,'wood',0,0,.063);
     f.box(centre-.091,b+.143,-.115,.114,.139,.028,0x6a736e,'glass',0,0,.192);
   }
   if(rnd(k+42)>.18)pane(l+.041,centre,cross,b+h-.055);
   pane(centre,r-.041,b+.044,b+h-.038);
   for(const Y of [b+.231,b+h-.393]){
     f.rod(r-.071,Y,-.069,r-.071,Y+.099,-.069,.013,iron,'rust');
   }
   f.box(x,b-.021,-.088,w+.122,.051,.365,0x827464,'metal',0,.1);
   f.box(x,b-.061,.084,w+.109,.052,.025,iron,'rust');
 }
 function openings(i,f){
   const holes=[];
   const put=(x,w,k,type='window',b=sill,h=head-sill)=>holes.push({x,w,k,type,b,h});
   if(i===0){
     put(5.536,1.083,1,'door',deck+.023,2.185);
     put(8.107,1.719,2);
     put(10.731,1.603,3);
   }else if(i===1){
     let k=0;
     for(const x of [4.518,7.782,10.94,14.116,17.274]){
       put(x,1.693,10+k,k===2?'lost':'window');
       k++;
     }
     put(6.169,.923,17,'vent',2.136,.686);
   }else if(i===2){
     for(const [j,x] of [2.41,5.04,7.736].entries())put(x,1.546,20+j);
   }else{
     // Only the southern pair is traceable on oblique 11.
     put(f.L-4.611,1.568,31);
     put(f.L-1.947,1.541,32);
   }
   return holes.sort((a,b)=>a.x-b.x);
 }
 // Independent slips and brick stretchers. Breaks use the outline of the
 // missing runs; a wall of identical noisy rectangles would lose the pattern.
 function skin(f,i,holes,H){
   const L=f.L,rows=i%2?13:17,cols=i%2?132:80,dh=(H-deck)/rows,du=L/cols;
   const base=(a,c,y,Y)=>{
     if(c-a>.007&&Y-y>.007)f.box((a+c)*.5,(Y+y)*.5,-.203,c-a,Y-y,.291,0x816f5d,'schoolPanel');
   };
   let edge=0;
   for(const o of holes){
     const x=o.x-o.w*.5,r=o.x+o.w*.5;
     if(x<=edge||r>L)throw Error('Overlapping kitchen reveals');
     base(edge,x,deck,H);base(x,r,deck,o.b);base(x,r,o.b+o.h,H);
     fenestration(f,o);
     edge=r;
   }
   base(edge,L,deck,H);
   f.box(L*.5,deck-1.053,-.177,L,2.106,.338,0x685e50,'stone');
   const scar=(j,n,k)=>{
     if(i===0){
       const min=j<7?14.78-j*.31:j<25?12.4-(j-7)*.244:j<35?8.23+(j-25)*.184:j<44?10.46+(j-35)*.473:19;
       return n>min+rnd(k)*.76||n>15&&j<55&&rnd(k+8)<.298;
     }
     if(i===1){
       const cut=j<33?16:j<42?1.14:j<75?rnd(k+9)*2:j<87?(j-75)*.226:
         j<109?2.45+(j-87)*.207:j<124?7.43+(j-109)*.181:9.66;
       return n>cut+rnd(k+3)*1.16;
     }
     if(i===2)return n>10.23+rnd(k+2)*1.86&&j<43;
     return n>10.04+rnd(k)*1.56&&j>89;
   };
   // Clip courses to jambs. Keep each small missing fragment in the backing.
   const masked=(a,c,y,Y)=>{
     for(const o of holes){
       if(o.b>=Y||o.b+o.h<=y)continue;
       const l=o.x-o.w*.5,r=o.x+o.w*.5;
       if(c<=l||a>=r)continue;
       if(a>=l&&c<=r)return null;
       if(c>l&&a<l)c=l;
       if(a<r&&c>r)a=r;
     }
     return c-a>.031?[a,c]:null;
   };
   const palette=(j,n)=>{
     if(n<0)return jade;
     if(i===0){
       if(j>=72&&n<4)return chalk;
       if(j>=72&&n<=9+(j-72)*.51||j<10&&n>=10&&n<14)return coral;
     }
     if(i===1&&(j<22&&n<11||j>111&&n<10))return coral;
     if(i===2&&(j<9||j>70)&&n<11)return coral;
     if(i===2&&n===3)return jade;
     return straw;
   };
   for(let j=0;j<cols;j++){
     for(let n=-1;n<rows;n++){
       const k=i*55171+j*193+n*31+57;
       const y=deck+n*dh,Y=y+dh;
       if(n>=0&&scar(j,n,k))continue;
       if(n===-1&&i===1||n>=1&&rnd(k+13)<.0067)continue;
       const span=masked(j*du,(j+1)*du,y,Y);if(!span)continue;
       const [a,c]=span;
       const hanging=i===1&&j>86&&n>1&&rnd(k+1)<.115;
       const mat=i===2&&n>=4&&n<=9&&((j>20&&j<25)||(j>36&&j<43));
       if(mat){
         for(let q=0;q<2;q++)for(let r=0;r<3;r++){
           const key=k+8*q+2*r;
           f.box(a+(q+.5)*(c-a)/2,y+(r+.5)*dh/3,-.011,(c-a)*.474,dh*.316,.089,
            pick(key,[0xb78a6d,0xd4a775,0x475357,0xc7a586,0xb99467,0xd8c8a9]),glaze,0,0,(rnd(key+13)-.5)*.436);
         }
       }else{
         const D=.054+.007*rnd(k+7);
         f.box((a+c)*.5,(y+Y)*.5,-.057+D*.5,c-a-.007,dh-.007,D,
           pick(k,palette(j,n)),glaze,0,hanging?.22*rnd(k):0,hanging?.099*rnd(k+3):0);
       }
     }
   }
   // The brick dimensions and bond run continuously behind the broken tile
   // pattern. Draw only stretches exposed by loss of the render.
   for(let n=0;n<rows;n++){
     const y=deck+n*dh;
     for(let r=0;r<4;r++){
       const l=y+r*dh/4,h=l+dh/4;
       for(let j=0,a=0;a<L;j++){
         const k=317*i+275*j+1721*n+13*r;
         const b=Math.min(L,a+((!j&&r%2)?.128:.26));
         const cell=Math.min(cols-1,Math.floor((a+b)*.5/du));
         if(scar(cell,n,i*55171+cell*193+n*31+57)){
           const span=masked(a,b,l,h);
           if(span&&rnd(k+71)>.059){
             const [left,right]=span;
             const d=.023+rnd(k+10)*.024;
             f.box((left+right)*.5,(l+h)*.5,-.058+d*.5,right-left-.011,h-l-.012,d,
               pick(k+37,bond),masonry,0,.008*rnd(k),.035*(rnd(k+4)-.5));
           }
         }
         a=b;
       }
     }
   }
   f.box(L*.5,H+.052,-.097,L+.124,.113,.349,grout,'concrete');
   f.box(L*.5,H+.117,-.101,L+.151,.032,.382,0x645d56,'metal');
   if(i%2)for(let j=0;j<2;j++)f.box(L*.5,H-.193+j*.103,-.012,L+.039,.066,.136,0x85694d,masonry);
 }
 function porch(w,f){
   // Cantilever with a ragged front edge. The vertical sheet under this
   // canopy is a closed depth stop, not the start of an invented interior.
   const x=5.536,high=2.984,depth=1.264,width=3.413;
   f.box(x,high,.551,width,.159,1.158,0x897864,'concrete');
   f.box(x,high-.064,.584,width-.094,.081,1.275,0x5d564d,'concrete');
   for(let j=0;j<21;j++){
     const span=width/21,px=x+span*(j-10);
     const amount=.033+.128*rnd(j);
     f.box(px,high+.022,1.104+amount*.5,span+.001,.137,amount+.061,pick(j+7,[0x735c49,0x766755,0x907252]),'concrete',0,0,(rnd(j+3)-.5)*.064);
     f.box(px,high+.131,1.018+.016*rnd(j),span,.052,.273,pick(j+119,bond),masonry,0,.132,rnd(j+1)*.113);
   }
   f.box(x,high+.116,.472,width-.028,.067,.944,0x6a5942,'road');
   f.rod(x-1.621,high-.017,depth,x+1.577,high-.053,depth,.016,iron,'rust');
   for(let j=0;j<68;j++){
     const u=x+(rnd(j*73)-.5)*3.266,v=.163+.946*rnd(j*79+613);
     const q=.033+rnd(j+6)*.116;
     f.box(u,high+.171,v,q,.043,q*1.262,pick(j*41+73,[0x886545,0x886c50,0x594a35,0x8e744d]),'stone',j*5.7,.163,.233);
   }
   const field=w.original,run=1.805,grade=f.level(x,run),N=Math.max(2,Math.round((deck-grade)/.151));
   const widthStep=2.056,interval=.321;
   for(let j=0;j<N;j++){
     const end=run-interval*j,y=grade+(j+1)*(deck-grade)/N;
     f.box(x,y-.133,end*.5,widthStep,.264,end,0x8a8275,'concrete');
     f.box(x,y-.032,end-.031,widthStep+.026,.052,.082,0x9e8d76,'stone');
     for(let i=0;i<8;i++){
       const key=178*j+29*i;
       f.box(x+(rnd(key)-.5)*widthStep*.93,y+.008,end-.06,.063+.073*rnd(key+11),.014,.088,
         pick(key+8,[0x4b5030,0x645637,0x696348]),'stone',rnd(key),0,.017);
     }
   }
   // The front path terminates at the mapped footway; do not overwrite
   // road ground or suggest an elevated link to the neighbouring building.
   const paving=f.xz(x,run),end=f.xz(x,3.456);
   const p=[f.xz(x-1.06,0),f.xz(x+1.06,0),f.xz(x+1.06,3.456),f.xz(x-1.06,3.456)];
   field.register(p,'paving');
   const slabs=[];
   for(let j=0;j<3;j++)for(let i=-1;i<=1;i++){
     const u=x+i*.664,v=run+.286+j*.55;
     const a=f.level(u,v);
     f.box(u,a-.019,v,.644,.124,.525,pick(j*17+i,[0x787263,0x696152,0x73705d,0x7d7a61]),'concrete',.018*rnd(i+j*3));
     for(let q=0;q<5;q++){
       const k=j*17+i*317+q;
       f.box(u+(rnd(k)-.5)*.52,a+.046,v+(rnd(k+46)-.5)*.28,.112+.111*rnd(k+9),.012,.037+.113*rnd(k+12),
         pick(k,[0x58512f,0x66613c,0x5e5a36]),'stone',k*1.517);
     }
     slabs.push({u,v,a});
   }
   const old=field.stepAt?.bind(field);
   field.stepAt=(X,Z)=>{
     if(X>paving[0]-1.2&&X<paving[0]+1.2&&Z>end[1]-3.54&&Z<end[1]+.09){
       const [u,v]=f.uv(X,Z);
       if(v>=0&&v<run&&Math.abs(u-x)<widthStep*.5){
         const n=Math.min(N,1+Math.floor((run-v)/interval));
         return w.datum+grade+(deck-grade)*n/N-field.groundY(X,Z);
       }
       if(v>=run&&v<3.49)for(const s of slabs){
         if(Math.abs(s.u-u)<.334&&Math.abs(s.v-v)<.277)
           return w.datum+s.a+.043-field.groundY(X,Z);
       }
     }
     return old?.(X,Z)||0;
   };
   // Low rail beneath the left wall (16–17).
   for(const u of [.63,2.351])f.rod(u,.29,.037,u,.29,.689,.022,iron,'rust');
   for(const z of [.089,.685])f.rod(.582,.301,z,2.392,.303,z,.019,iron,'rust');
   for(let j=0;j<18;j++){
     const u=.651+j*.097;
     f.rod(u,.302,.109,u,.312,.671,.009,0x705038,'rust',5);
   }
   f.block(1.47,.347,1.824,.692);
 }
 function racks(f){
   // Openings on the east wall are windows. The slatted steel side and
   // weathered cover in front of them do not justify a doorway in the wall.
   const a=6.78,b=12.446,length=b-a,w=1.59,centre=(a+b)*.5;
   f.box(centre,-.628,w*.5,length,2.012,w,0x7b705e,'concrete');
   f.box(centre,.407,w*.5,length-.056,.029,w-.066,0x342c21,'dark');
   f.block(centre,w*.5,length,w);
   const H=1.536,h=.562,slant=Math.atan2(H-h,length);
   for(const v of [.047,w-.067]){
     f.rod(a,H,v,b,h,v,.041,iron,'rust');
     for(let j=0;j<8;j++){
       const t=j/7;
       f.rod(a+t*length,.352,v,a+t*length,H-(H-h)*t,v,.026,iron,'rust');
     }
   }
   for(let j=0;j<14;j++){
     const y=.421+.078*j,run=length*Zone.clamp((H-y)/(H-h),0,1);
     if(run>.074)f.box(a+run*.5,y,w-.044,run,.033,.031,0x765540,'rust');
   }
   for(let j=0;j<9;j++){
     const t=(j+.5)/9,x=a+length*t,y=H-(H-h)*t;
     f.box(x,y,w*.5,length/9+.027,.042,w-.081,pick(j,[0x594430,0x736047,0x675139,0x514535]),'rust',0,.018,-slant);
   }
   for(let j=0;j<57;j++){
     const t=rnd(157*j+43),x=a+length*t,y=H-(H-h)*t+.041;
     f.box(x,y,.121+rnd(41*j)*1.32,.049+.134*rnd(j),.031,.16,pick(j+9,bond),'stone',j*1.38,.14,-slant);
   }
   // Separate, tipped metal panels under the last bay (08–10).
   const u=16.78,span=2.86;
   f.box(u,-.493,.694,span,1.86,1.376,0x635947,'concrete');
   f.box(u,.846,.427,span-.032,.881,.788,0x514234,'dark');
   f.box(u,1.286,.432,span+.052,.043,.883,0x63543b,'rust');
   for(const j of [-1,1]){
     const x=u+j*.693;
     const angle=j>0?.681:.526;
     f.box(x,.809,1.35,1.328,.054,1.62,j>0?0xc1beb1:0xa27254,'metal',.037*j,angle,-.054*j);
     for(const side of [-1,1]){
       f.box(x+side*.65,.833,1.35,.034,.054,1.65,0x5a4b38,'rust',.037*j,angle);
     }
     for(const t of [-.512,.086,.633]){
       f.box(x,.844-t*Math.sin(angle),1.35+t*Math.cos(angle),1.36,.039,.037,grout,'metal',.037*j,angle,-.054*j);
     }
     f.rod(x-.417,1.25,.84,x+.362,.49,1.673,.025,iron,'rust');
   }
   f.block(u,1.045,span,2.09);
 }
 function cap(w,P,f){
   // The raised ends are visible from both the front and the winter
   // oblique; the longitudinal walls end at the lower roof line.
   w.parcel(P,roof-.102,'road',0x696056,4.176);
   const L=f.L;
   for(let j=1;j<15;j++){
     f.box(j*L/15,roof-.097,-10.789,.049,.03,20.889,0x584e45,'road');
   }
   for(const z of [-3.61,-6.69]){
     f.box(L*.5,roof-.066,z,L-.297,.084,.085,0x62544b,'metal');
   }
   for(const [x,z,r,h] of [[6.123,-2.841,.326,.403],[10.038,-6.658,.277,.764]]){
     f.box(x,roof-.036,z,.863,.179,.86,0x776b5a,'concrete');
     f.box(x,roof+h*.5,z,r*1.718,h,r*1.781,0x8c7c69,masonry);
     f.box(x,roof+h+.071,z,r*2.445,.132,r*2.642,0x5e5045,'rust');
   }
 }
 function grove(w){
   const f=w.builder(),trees=[[690.16,-98.38,11.16],[695.17,-102.77,14.01],[693.11,-110,10.76],
     [695.13,-116.7,12.41],[700.26,-122.6,8.48],[706.66,-124.08,13.7],[716.01,-121.4,11.9],
     [713.93,-114.38,8.1],[714.42,-104.53,7.77],[713.08,-100.43,7.1],[699.06,-96.92,7.79],
     [706.08,-97.23,7.05],[708.65,-97.21,11.4],[720.19,-109.51,13.91],[721.83,-99.41,12.66]];
   for(const [i,[x,z,h]] of trees.entries()){
     if(!w.field.free(x,z,.83)||w.field.ground(x,z)!=='soil')continue;
     w.trees.push({x,z,h,type:[1,1,0,1,2][i%5],variant:i%3,yaw:rnd(i+72)*6.283,shade:.71+.21*rnd(i+577)});
     f.block(x,z,h*.016,h*.016);
     f.plane(x,.071,z,h*.257,h*.257,0xa29179,'contact',0,-Math.PI/2);
   }
   // Leafless twigs crossing the lower courses without hiding the openings.
   for(const [j,[x,z]] of [[701.38,-97.613],[705.732,-97.836],[709.732,-97.29],[711.68,-103.13],[713.14,-111.4],[713.93,-119.948],[709,-121.278],[696.9,-117.562]].entries()){
     if(!w.field.free(x,z,.173)||w.field.ground(x,z)!=='soil')continue;
     for(let i=0;i<7;i++){
       const key=917*j+41*i,X=x+.76*(rnd(key)-.5),Z=z+.827*(rnd(key+3)-.5);
       const h=.725+rnd(key+77)*2.556;
       f.rod(x,-.018,z,X,h,Z,.009+.019*rnd(key+12),0x554539,'wood',5);
       for(let s=0;s<4;s++){
        const t=.294+s*.206,p=x+t*(X-x),q=z+t*(Z-z),a=rnd(s+key+18)*6.283;
        const u=p+(.32+.45*rnd(s+key))*Math.sin(a),v=q+(.451+.38*rnd(s+key+21))*Math.cos(a);
        f.rod(p,h*t,q,u,h*t+.516,v,.009,0x665342,'wood',4);
        f.rod((p+u)*.5,h*t+.258,(q+v)*.5,u+.267*Math.cos(a),h*t+.438,v-.261*Math.sin(a),.006,0x594739,'wood',4);
       }
     }
   }
 }
 window.buildCatering=(w,a)=>{
   if(a.id!==id||a.points.length!==4||a.levels!==1)return false;
   w.cateringBounds=Zone.bounds(a.points);
   w.field.register(a.points,'wall',a.holes);
   const local=Object.create(w),P=a.points;
   local.datum=(w.field.groundY(...P[0])+w.field.groundY(...P[1]))*.5-(w.field.elevation?.082:0);
   local.original=w.field;
   local.field=Object.create(w.field);
   local.field.groundY=()=>local.datum;
   finish(local);
   const faces=P.map((p,j)=>wall(local,p,P[(j+1)%4]));
   for(const [i,f] of faces.entries())skin(f,i,openings(i,f),i%2?roof:top);
   porch(local,faces[0]);racks(faces[1]);cap(local,P,faces[0]);
   grove(w);
   return true;
 };
})();
