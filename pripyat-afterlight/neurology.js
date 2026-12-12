/* МСЧ-126 · neurology. The western porch is outside, beneath the floor
   above; there are no accessible ward interiors. See NEUROLOGY.md.
   Mapped envelope: © OpenStreetMap contributors, ODbL 1.0. */
(() => {
 'use strict';
 const id='w84141269';
 const deck=.765, beam=3.463, sill=4.213, head=6.831, parapet=10.48;
 const gallery=5.862;
 const ceramic='neuroCeramic', shards='neuroShards', paving='neuroTerrazzo';
 const sand=0xd4baa0, straw=0xceaf84, green=0x345752, iron=0x695143, grout=0x72695f;
 const random=k=>{const f=Math.sin(93.283*k-41.021)*33186.546;return f-Math.floor(f)};
 const pick=(k,a)=>a[Math.floor(random(k)*a.length)];
 function finishes(w,axis,origin){
   // Metres in a common frame: no change of tile size at a seam, and no
   // image baked into the windows. The chipped mosaics are not square tiles.
   for(const name of [ceramic,shards,paving]){
     const m=w.materials[name]=w.materials.schoolPanel.clone();
     m.roughness=name===shards?.51:.65;
     m.customProgramCacheKey=()=>name+'-1';
     m.onBeforeCompile=shader=>{
       shader.uniforms.neuroAxes={value:axis};
       shader.uniforms.neuroOrigin={value:origin};
       shader.vertexShader='varying vec3 nP; uniform vec2 neuroAxes; uniform vec3 neuroOrigin;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vec3 nPoint=(instanceMatrix*vec4(position,1.)).xyz-neuroOrigin;
        nP=vec3(dot(nPoint.xz,neuroAxes),nPoint.y,dot(nPoint.xz,vec2(-neuroAxes.y,neuroAxes.x)));
        vMapUv=${name===paving?'nP.xz':'vec2(nP.x+nP.z,nP.y)'}*.411;
        vNormalMapUv=vMapUv*1.41;`);
       const glaze=`
         vec2 grid=vec2(.153,.211);
         if(nP.y<3.47&&nP.x<.88)grid=grid.yx;
         vec2 tiles=(q-vec2(.008,.04))/grid;
         vec2 pix=max(vec2(.0001),fwidth(tiles));
         float visibility=1.-smoothstep(.15,.83,max(pix.x,pix.y));
         vec2 joint=smoothstep(.467-pix*.34,.498+pix*.34,abs(fract(tiles)-.5));
         float h=nHash(floor(tiles));
         float missing=.58*step(.986,h)*smoothstep(.127,.261,g+.4*stain);
         vec3 enamel=diffuseColor.rgb*(1.+.232*(h-.5));
         float streak=smoothstep(.185,.286,texture2D(map,q*vec2(.78,.089)).g+.102*stain);
         enamel*=1.-streak*vec3(.118,.132,.136);
         vec3 finish=mix(enamel,vec3(.112,.097,.083),max(.77*max(joint.x,joint.y),missing));
         diffuseColor.rgb=mix(diffuseColor.rgb*.963,finish,visibility)*wear;`;
       const mosaic=`
         vec2 t=q/.069;
         vec2 home=floor(t);
         float fw=max(.0001,length(fwidth(t)));
         float visibility=1.-smoothstep(.38,1.08,fw);
         float d1=9.,d2=9.,tone=0.;
         for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
           vec2 neighbor=home+vec2(float(i),float(j));
           vec2 offset=neighbor+.16+.68*vec2(nHash(neighbor),nHash(neighbor+vec2(.26,13.68)))-t;
           float d=dot(offset,offset);
           d2=min(d2,max(d,d1));
           if(d<d1){d1=d;tone=nHash(neighbor+vec2(.92,-12.3));}
         }
         vec3 glaze=tone<.071?vec3(.028,.073,.064):tone<.114?vec3(.268,.133,.085):
            tone<.252?vec3(.496,.444,.353):tone<.33?vec3(.747,.668,.568):diffuseColor.rgb;
         float edge=smoothstep(.031-fw*.36,.094+fw*.28,d2-d1);
         diffuseColor.rgb=wear*mix(diffuseColor.rgb*.818,mix(vec3(.132,.12,.099),glaze,edge),visibility);`;
       const floor=`
         vec2 t=(q+vec2(.025,.051))/.104;
         vec2 pix=max(vec2(.0001),fwidth(t));
         vec2 cell=floor(t);
         float d=abs(mod(cell.x+cell.y,18.)-9.);
         float e=abs(mod(cell.x-cell.y,18.)-9.);
         vec2 joint=smoothstep(.461-pix*.34,.50+pix*.34,abs(fract(t)-.5));
         float h=nHash(cell);
         vec3 tile=(min(d,e)<1.5)?vec3(.59,.456,.319):diffuseColor.rgb;
         tile*=.81+.34*h;
         tile*=1.-.41*max(joint.x,joint.y);
         float patina=smoothstep(.16,.29,stain*.63+g*.64);
         float rim=smoothstep(0.,.48,min(min(nP.z,14.74-nP.z),min(nP.x,5.86-nP.x)));
         diffuseColor.rgb=wear*mix(tile,vec3(.112,.083,.061),.46*patina)*(.73+.27*rim);`;
       shader.fragmentShader=`varying vec3 nP;
        float nHash(vec2 xy){return fract(sin(dot(mod(xy,128.),vec2(13.71,17.093)))*301.117);}
        `+shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 q=${name===paving?'nP.xz':'vec2(nP.x+nP.z,nP.y)'};
        float g=texture2D(map,q*.41).g;
        float grit=texture2D(map,q*1.653).g;
        float stain=texture2D(map,q*.109).g;
        float wear=clamp(.721+.766*g+.43*grit+.29*stain,.72,1.074);
        ${name===shards?mosaic:name===paving?floor:glaze}`);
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
 // Real jambs with separate opening lights, not a row of painted squares.
 function aperture(f,{x,b,w,h,k,type,n=2},v){
   const l=x-w*.5,r=x+w*.5,y=b+h*.5;
   const vent=type==='vent',ribbon=type==='ribbon',door=type==='door',blocks=type==='blocks';
   const shade=pick(k,[0x9a927f,0xaba999,0xb7b6ac,0x918b77,0x9d998e]);
   const deep=blocks?.31:vent?.29:.563;
   const tint=pick(k+1,[0x262525,0x211e19,0x383c3c,0x28251f]);
   f.box(x,y,v-deep-.026,w+.04,h+.049,.055,tint,'dark');
   for(const side of [-1,1]){
     f.box(x+side*w*.5,y,v-deep*.5,.037,h,deep,0x91816a,'schoolPanel');
     f.box(x,y+side*h*.5,v-deep*.5,w,.036,deep,0x8e8477,'schoolPanel');
   }
   if(vent){
     f.rod(x,b+.016,v-.101,x,b+h-.016,v-.101,.011,iron,'rust');
     return;
   }
   if(blocks){
     const rows=Math.round(h/.209),cols=Math.round(w/.209);
     f.box(x,y,v-.183,w,h,.101,0x9f9686,'concrete');
     for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
       const key=k+i*13+j*47;
       const color=pick(key,[0x6a8083,0x728787,0x5a7075,0x455b61,0x667474]);
       f.box(l+w*(i+.5)/cols,b+h*(j+.5)/rows,v-.132,w/cols-.018,h/rows-.017,.071,color,'glass');
     }
     return;
   }
   const centres=Array.from({length:n+1},(_,i)=>l+w*i/n);
   if(!ribbon&&!door)centres[1]=l+w*(k%2?.617:.383);
   for(const rail of centres)f.box(rail,y,v-.12,.071,h,.097,shade,'wood');
   for(const edge of [b+.04,b+h-.04])f.box(x,edge,v-.12,w,.079,.104,shade,'wood');
   for(let j=0;j<n;j++){
     const a=centres[j],c=centres[j+1],m=(a+c)*.5,width=c-a;
     const key=k*39+j*11;
     const fractions=ribbon?((k+j)%2?[0,.55,.776,1]:[0,.217,.43,1]):(width<w*.51||door?[0,.768,1]:[0,1]);
     const bars=fractions.map(i=>b+h*i);
     for(const edge of bars.slice(1,-1))f.box(m,edge,v-.123,width,.068,.099,shade,'wood');
     for(let j=0;j+1<bars.length;j++){
       const y=(bars[j]+bars[j+1])*.5,ht=bars[j+1]-bars[j];
       if(door&&j===0){
         f.box(m,y,v-.157,width-.061,ht-.065,.062,0x4a4640,'wood');
         f.box(m,y-ht*.258,v-.117,width-.142,ht*.394,.042,0x826348,'wood');
       }
       if(random(key+j)>(ribbon?.34:door?.59:.291)){
         const ht2=door&&j===0?ht*.47:ht;
         f.plane(m,y+(ht-ht2)*.5,v-(door?.117:.164),width-.064,ht2-.063,0xffffff,'vitre');
       }else if(!door&&random(key+j*3+2)<.29){
         // A partly unseated leaf dips behind the still-attached upright.
         const theta=.086+random(key+7)*.221;
         f.box(m,y+ht*.422,v-.167,width-.059,.04,.053,shade,'wood',theta,0,.027);
         f.box(a+.107,y,v-.167+width*.316*Math.sin(theta),.042,ht-.079,.058,shade,'wood',0,0,-.074);
       }
     }
     if(random(key+71)<.316)f.box(c-.054,b+h*.426,v-.051,.017,.155,.029,iron,'metal');
   }
   if(!door){
     f.box(x,b-.031,v-.066,w+.104,.047,.298,0x80776d,'metal',0,.085);
     f.box(x,b-.062,v+.079,w+.091,.048,.019,0x745b48,'rust');
   }
 }
 function course(f,b,h,holes,start=0,end=f.L,v=0,tint=sand){
   const strip=(x,X,y,Y,mat=ceramic,color=tint)=>{
     if(X-x>.007&&Y-y>.007)f.box((x+X)*.5,(y+Y)*.5,v-.163,X-x,Y-y,.326,color,mat);
   };
   let edge=start;
   for(const o of holes.sort((a,b)=>a.x-b.x)){
     const l=o.x-o.w*.5,r=o.x+o.w*.5;
     if(l<edge-.001||r>end+.001||o.b<b-.001||o.b+o.h>b+h+.001)
       throw Error('Invalid neurology opening '+[o.k,edge,l,r,end]);
     strip(edge,l,b,b+h);
     strip(l,r,b,o.b);
     strip(l,r,o.b+o.h,b+h);
     aperture(f,o,v);
     edge=r;
   }
   strip(edge,end,b,b+h);
 }
 function back(f,start,end){
   // Leave the foundation below the local grade to avoid a floating plinth.
   f.box((start+end)*.5,.008,-.182,end-start,deck*2-.016,.372,0x5b544b,'stone');
   f.box((start+end)*.5,deck-.119,-.164,end-start,.206,.366,0x47483f,ceramic);
 }
 function band(f,a,b){
   const w=b-a;
   f.box((a+b)*.5,sill-.115,.011,w,.223,.037,green,ceramic);
   f.box((a+b)*.5,head+.091,.009,w,.167,.033,0x464d46,ceramic);
   f.box((a+b)*.5,beam+.054,.009,w,.108,.028,0x466459,ceramic);
 }
 function stairTower(f,x,k){
   const width=4.05,v=1.72,top=11.86;
   const left=x-width/2,right=x+width/2;
   for(const j of [left+.142,right-.142]){
     f.box(j,(top-.641)*.5,v*.5,.284,top+.641,v-.02,sand,ceramic);
   }
   const holes=[
     {x,w:2.418,b:.106,h:1.886,k,type:'door'},
     {x,w:2.685,b:2.219,h:3.103,k:k+1,type:'blocks'},
     {x,w:2.685,b:5.632,h:3.15,k:k+2,type:'blocks'},
     {x,w:2.685,b:9.2,h:1.663,k:k+3,type:'blocks'}
   ];
   let base=-.68;
   for(const [j,h] of holes.entries()){
     const cap=j===holes.length-1?top:holes[j+1].b;
     course(f,base,cap-base,[h],left,right,v);
     base=cap;
   }
   for(const edge of [left+.298,right-.298])f.box(edge,7.011,v+.013,.565,9.661,.031,sand,shards);
   for(const y of [2.089,5.482,9.009,11.027]){
     f.box(x,y,v+.063,2.797,.196,.24,0x827b6e,'concrete');
   }
   for(const y of [2.032,5.457,8.94,11.028])f.box(x,y,v+.198,2.903,.029,.065,grout,'metal');
   f.box(x,11.472,v+.012,width-.041,.546,.034,straw,shards);
   f.box(x,top-.312,-2.337,width,1.86,4.703,sand,ceramic);
   f.box(x,top+.034,-1.456,width+.15,.144,6.631,0x746d65,'metal');
   f.box(x,top+.127,-1.481,width-.122,.052,6.318,0x484441,'road');
   const u=right+.116;
   f.rod(u,.16,.177,u,10.322,.177,.063,0x796d5d,'rust',10);
   f.rod(u,.188,.177,u,.114,.447,.063,0x756050,'rust',10);
   for(const y of [.42,3.8,7.1,10.07])f.rod(u,y,.177,u,y,.015,.029,0x817564,'metal');
   f.block(x,v*.5,width,v);
 }
 function wing(f,north){
   const L=f.L,toX=t=>north?L-t:t;
   const shift=north?1000:2000,tower=north?14.51:41.421;
   const start=north?0:gallery,end=north?L-gallery:L;
   back(f,start,end);
   for(const row of [0,1]){
     const b=row?4.539:deck,bottom=row?4.913:1.617;
     const holes=[];
     // Paired groups follow the visible vents, not the rectangular outline.
     let index=0;
     for(const c of [8.948,14.783,20.713,26.642,32.617,38.67,44.603]){
       for(const t of [c-1.189,c+1.189]){
         const k=shift+row*100+index++;
         if(Math.abs(t-tower)<3.05)continue;
         const entry=north&&!row&&Math.abs(t-27.831)<.01;
         holes.push({x:toX(t),w:entry?1.693:1.676,b:entry?deck+.022:bottom,h:entry?2.425:1.817,k,type:entry?'door':'sash'});
       }
     }
     course(f,b,(row?head:4.539)-b,holes,start,end);
     if(north){
       for(const a of holes){
         const x=a.x+(a.k%2?1:-1)*1.018;
         f.box(x,a.b+a.h/2,.016,.329,a.h,.05,straw,shards);
       }
     }
   }
   const x0=north?L-gallery:0,x1=north?L:gallery;
   course(f,beam,head-beam,[{x:(x0+x1)/2,w:gallery-.786,b:sill,h:head-sill,k:shift+81,n:4,type:'ribbon'}],x0,x1);
   for(const edge of [x0+.2,x1-.2])f.box(edge,(sill+head)*.5,.018,.387,head-sill,.043,straw,shards);
   band(f,x0,x1);
   const vents=(north?[8.48,21.02,26.99,32.98,39.06,45.05]:[3.22,8.9,14.68,20.61,26.51,32.58])
     .map((t,j)=>({x:toX(t),b:8.365,w:.607,h:.429,k:shift+131+j,type:'vent'}));
   course(f,head,parapet-head,vents);
   for(const y of [4.526,6.777])f.box((start+end)*.5,y,.007,end-start,.099,.034,green,ceramic);
   stairTower(f,toX(tower),shift+191);
   if(north){
     const x=toX(27.831);
     f.box(x,3.471,.815,3.39,.163,1.799,0x8f8475,'concrete');
     f.box(x,3.568,.824,3.47,.049,1.872,0x6d695d,'metal');
     const grade=f.level(x,1.8),N=Math.max(2,Math.round((deck-grade)/.163));
     const run=.861+N*.278;
     for(let j=0;j<N;j++){
       const top=grade+(j+1)*(deck-grade)/N,depth=run-j*.278;
       f.box(x,top-.139,depth*.5,2.22,.278,depth,0x8b8575,'concrete');
     }
     f.block(x,run*.5,2.22,run);
   }
 }
 function lostCladding(f){
   // Larger scar visible over the west ribbon on 18 / 33 / 35. Distinct,
   // stepped masonry courses behind the surviving ceramic on either side.
   const D=f.L;
   let y=head;
   const breaks=[[7.11,7.63,9.23],[7.38,7.34,9.55],[7.67,7.19,10.03],[8.04,7.05,10.49],
     [8.36,6.64,10.7],[8.67,6.78,11.44],[8.994,6.79,11.873],[9.281,6.31,11.987],
     [9.606,6.02,12.328],[9.999,5.51,12.831],[10.187,4.79,13.114],[parapet,4.496,12.806]];
   const box=(a,b,y,h,v,d,color,mat)=>f.box((a+b)*.5,y+h*.5,v-d*.5,b-a,h,d,color,mat);
   for(const [j,[Y,l,r]] of breaks.entries()){
     box(0,l,y,Y-y,0,.313,sand,ceramic);
     box(r,D,y,Y-y,0,.313,sand,ceramic);
     box(l,r,y,Y-y,-.067,.249,grout,'schoolPanel');
     const n=Math.round((Y-y)/.08),h=(Y-y)/n;
     for(let i=0;i<n;i++){
       const key=100*i+313*j;
       for(let s=l,q=0;s<r;q++){
         const X=Math.min(r,s+.246*(q||i%2?1:.54));
         if(X-s>.036&&random(key+q)>.059){
           box(s+.006,X-.006,y+i*h+.006,h-.012,-.021-.028*random(key+q+200),.055,
             pick(key+q+17,[0xa6846c,0xa48b76,0xb49675,0x927c6a,0x968374,0x9c6d54]),'schoolPanel');
         }
         s=X;
       }
     }
     y=Y;
   }
 }
 function upper(f){
   const D=f.L;
   course(f,beam,head-beam,[
    {x:2.33,w:3.208,b:sill,h:head-sill,k:410,n:2,type:'ribbon'},
    {x:7.376,w:5.342,b:sill,h:head-sill,k:413,n:4,type:'ribbon'},
    {x:D-2.33,w:3.208,b:sill,h:head-sill,k:416,n:2,type:'ribbon'}
   ]);
   for(const [u,w] of [[.364,.707],[4.319,.731],[10.432,.717],[D-.364,.707]]){
     f.box(u,(head+sill)*.5,.015,w,head-sill,.058,0xd7bd94,shards);
     for(let i=0;i<11;i++){
       const key=33*i+u;
       const t=u+(random(key)-.5)*(w-.121),y=sill+.11+random(key+8)*(head-sill-.22);
       f.box(t,y,.052,.061,.071,.016,pick(key+3,[0x485652,0xae8569,0xc0ad8e,0x9b8272]),'schoolPanel',0,.091,key);
     }
   }
   band(f,0,D);
   lostCladding(f);
 }
 function rail(f,x,y,v,length){
   // Restricted to actual perimeter balustrades, leaving both stairs open.
   for(const h of [.121,.887]){
     f.rod(x-length*.5,y+h,v,x+length*.5,y+h,v,h>.5?.026:.014,iron,'rust',8);
   }
   for(let j=0;j<=4;j++){
     const u=x-length*.5+length*j*.25;
     f.rod(u,y+.002,v,u,y+.884,v,j%2?.014:.016,iron,'rust');
     f.box(u,y+.017,v,.097,.022,.088,grout,'metal');
   }
   f.block(x,v,length,.076);
 }
 function terrace(w,west,north,south){
   const f=west,D=f.L;
   const p=[.375,4.28,D-4.28,D-.375],pw=.748;
   const stairs=[];
   for(const x of p){
     f.box(x,(beam-.685)*.5,-.36,pw,beam+.685,.719,sand,ceramic);
     f.box(x,deck-.343,-.36,pw+.027,.618,.757,green,ceramic);
     f.box(x,deck-.155,-.362,pw+.031,.038,.761,grout,'stone');
     f.block(x,-.361,pw,.733);
   }
   // The two flights have a common horizontal landing; the lower tread
   // count adapts to the surveyed slope. Keep their side cheeks separate.
   for(const [a,b] of [[p[0],p[1]],[p[2],p[3]]]){
     const x=(a+b)*.5,width=b-a-pw;
     const toe=.117;
     const grade=f.level(x,toe),N=Math.max(3,Math.round((deck-grade)/.159));
     const run=N*.283;
     stairs.push({x,width,toe,run,N,grade});
     for(let i=0;i<N;i++){
       const y=grade+(deck-grade)*(i+1)/N,v=toe-i*.283-.1415;
       f.box(x,y-.209,v,width+.023,.418,.283,0x908578,'concrete');
       f.box(x,y-.033,v+.126,width-.013,.054,.045,0xaba493,'schoolPanel');
       for(let j=0;j<4;j++){
         const key=27*x+i*52+j*11;
         f.box(x+(random(key)-.5)*(width-.181),y+.003,v+.121,.048+.103*random(key+3),.007,.043,
           pick(key+6,[0x615748,0x71624e,0x665342]),'stone');
       }
     }
     for(const side of [-1,1]){
       const u=x+(width+.124)*.5*side;
       f.box(u,deck-.251,toe-run*.5,.121,.503,run,green,ceramic);
       f.block(u,toe-run*.5,.121,run);
     }
     const end=run-toe;
     f.box(x,deck-.151,-(gallery+end)*.5,width+.02,.25,gallery-end,0x776853,'concrete');
     f.box(x,deck-.013,-(gallery+end)*.5,width+.005,.026,gallery-end,0xa6634e,paving);
   }
   for(const [a,b] of [[0,p[0]+pw*.5],[p[1]-pw*.5,p[2]+pw*.5],[p[3]-pw*.5,D]]){
      const x=(a+b)*.5;
      f.box(x,deck-.771,-(gallery+.019)*.5,b-a,1.49,gallery-.019,0x766c5f,'concrete');
      f.box(x,deck-.013,-(gallery+.019)*.5,b-a,.026,gallery-.019,0xa36650,paving);
   }
   // Red and ochre brick exposed beneath the failed tiled fascia (03,30).
   for(let j=0;j<6;j++){
     const a=p[1]+pw*.5+.006,b=p[2]-pw*.5-.006;
     for(let l=a,i=0;l<b;i++){
       const end=Math.min(b,l+(!i&&j%2?.126:.256));
       if(end-l>.032&&random(517*j+i)>.141){
         f.box((l+end)*.5,deck-.237-.083*j,-.015-.027*random(i+31*j),end-l-.013,.074,.066,
           pick(i+j*43,[0x835444,0xb38166,0x926451,0x9b6d59,0x935e4d]),'schoolPanel');
       }
       l=end;
     }
   }
   for(let j=0;j<38;j++){
     const u=p[1]+.447+.143*j;
     if(random(j+33)<.21||u>D-4.691)continue;
     f.box(u,deck-.121,.003,.138,.167,.043,sand,ceramic,0,.04*random(j),.014*random(j+51));
   }
   rail(f,D*.5,deck,-.212,p[2]-p[1]-pw+.042);
   rail(north,north.L-(gallery+.689)*.5,deck,-.298,gallery-.684);
   rail(south,(gallery+.689)*.5,deck,-.298,gallery-.684);
   for(const g of [north,south]){
     const x=g===north?g.L-gallery*.5:gallery*.5;
     g.box(x,deck-.347,-.135,gallery,.676,.192,sand,ceramic);
     g.box(x,deck-.564,-.123,gallery,.239,.249,green,ceramic);
   }
   // Sound the open canopy as a separate exterior bay, not a hollow box.
   course(f,deck,beam-deck,[
    {x:2.281,w:1.393,b:deck+.031,h:2.259,k:524,type:'door'},
    {x:4.437,w:1.746,b:deck+.741,h:1.536,k:526},
    {x:7.396,w:1.88,b:deck+.741,h:1.536,k:528},
    {x:D-4.437,w:1.746,b:deck+.741,h:1.536,k:530},
    {x:D-2.281,w:1.393,b:deck+.031,h:2.259,k:532,type:'door'}
   ],0,D,-gallery,straw);
   f.box(D*.5,beam+.101,-gallery*.5,D-.337,.201,gallery-.162,0x9a9386,'concrete');
   for(let j=1;j<12;j++)f.box(j*D/12,beam-.011,-gallery*.5,.042,.029,gallery-.481,0x796f63,'concrete');
   for(const x of [3.297,D-3.297]){
     f.box(x,beam-.071,-2.195,.199,.102,1.237,0x5e4936,'rust');
     f.box(x,beam-.121,-2.198,.138,.027,1.177,0x9c9484,'metal');
   }
   f.rod(3.14,beam-.08,-4.893,3.319,beam-.431,-4.351,.026,iron,'rust');
   // The covered walk is physically outside. Register paving, not a full
   // rectangular wall blocking the approach. Never replace prior stairs.
   const field=w.original,oldStep=field.stepAt?.bind(field);
   field.register([f.xz(0,0),f.xz(D,0),f.xz(D,-gallery),f.xz(0,-gallery)],'paving');
   field.stepAt=(x,z)=>{
     if(x>619.6&&x<627.3&&z>-123.5&&z<-107.8){
       const [u,v]=f.uv(x,z);
       if(u>=0&&u<=D&&v>=-gallery&&v<=.118){
         for(const s of stairs){
           if(Math.abs(u-s.x)>s.width*.5||v>s.toe||v<s.toe-s.run)continue;
           const j=Math.min(s.N,1+Math.floor((s.toe-v)/.283));
           return w.datum+s.grade+(deck-s.grade)*j/s.N-field.groundY(x,z);
         }
         if(v<=0)return w.datum+deck-field.groundY(x,z);
       }
     }
     return oldStep?.(x,z)||0;
   };
 }
 function copings(w,p,faces){
   w.parcel(p,parapet-.144,'road',0x716b64,4);
   for(const f of faces){
     f.box(f.L/2,parapet,-.125,f.L+.094,.09,.345,0x766c5e,'metal');
     f.box(f.L/2,parapet-.081,.024,f.L,.085,.028,0x544d42,'metal');
   }
   const f=faces[2];
   for(const [u,v] of [[4.17,-22.237],[7.341,-22.12],[4.25,-25.239]]){
     f.box(u,parapet+.003,v,.577,.281,.636,grout,'concrete');
     f.rod(u,parapet+.134,v,u,parapet+.691,v,.134,0x6d695f,'metal',10);
     f.rod(u,parapet+.69,v,u,parapet+.786,v,.256,0x7d7771,'metal',10);
   }
 }
 function grove(w){
   // Hand-placed stems avoid the northern path and the two stair axes.
   const f=w.builder(),trees=[[618.9,-124.9,9.1],[627.1,-125.56,13.8],[631.1,-126.19,8.6],
    [639.5,-124.7,7.8],[647.2,-125.76,10.8],[657.2,-125.32,7.4],[661.8,-126.48,12.9],
    [667.3,-125.339,10.89],[672.4,-121.4,11.4],[671.7,-110.9,9.77],[661.14,-105.07,8.1],
    [655.9,-106.14,12.81],[645.88,-104.5,10.83],[644.41,-105.37,7.1],[636.83,-105.2,9.18],
    [634.34,-106.59,14.61],[628.7,-104.38,12.5],[621.44,-105.36,8.1],[617.2,-112.2,10.18]];
   for(const [j,[x,z,h]] of trees.entries()){
     if(!w.field.free(x,z,.619)||w.field.ground(x,z)!=='soil')continue;
     w.trees.push({x,z,h,type:[1,0,1,2][j%4],variant:j%3,yaw:random(j+91)*6.283,shade:.71+.21*random(j+361)});
     f.block(x,z,h*.016,h*.016);
     f.plane(x,.074,z,h*.318,h*.318,0xaca38f,'contact',0,-Math.PI/2);
   }
   // Small rowan-like shoots at the tiled corner, based on the 2014 view.
   // Preserve the silhouette and red fruit in the exterior approach.
   for(const [x,z,height] of [[620.19,-123.47,3.99],[619.86,-118.621,3.511],[621.18,-107.804,2.117]]){
     if(!w.field.free(x,z,.171)||w.field.ground(x,z)!=='soil')continue;
     for(let i=0;i<4;i++){
       const key=x+i*15,u=x+(random(key+1)-.5)*.795,v=z+(random(key+9)-.5)*.609;
       const h=height*(.49+.51*random(key)),radius=.01+.018*random(i+3);
       f.rod(x,-.019,z,u,h,v,radius,0x4f4136,'wood',5);
       for(let j=0;j<5;j++){
         const a=(j+1)*1.743+key,r=.336+.271*random(key+j);
         const t=.28+j*.144,X=x+(u-x)*t,Y=h*t,Z=z+(v-z)*t;
         const A=X+r*Math.cos(a),B=Y+r*.914,C=Z+r*Math.sin(a);
         f.rod(X,Y,Z,A,B,C,.009,0x665341,'wood',4);
         for(let q=0;q<7;q++){
           const step=.394+q*.101,angle=a+(q%2?1:-1)*.86;
           const px=X+(A-X)*step,py=Y+(B-Y)*step,pz=Z+(C-Z)*step;
           const color=pick(q+key+j,[0x88824c,0x9b813c,0x878444,0x6e743f,0x646436]);
           f.box(px,py,pz,.141,.008,.036,color,'schoolPanel',angle,-.426,.392);
         }
         if(random(i*35+j+319)>.25)continue;
         for(let q=0;q<6;q++){
           const phi=q*2.39;
           f.ball(A+.031*Math.cos(phi),B-.036-.011*q,C+.031*Math.sin(phi),.017,.02,.017,0x9c3d25,'wood');
         }
       }
     }
   }
 }
 window.buildNeurology=(w,a)=>{
   if(a.id!==id||a.points.length!==4||a.levels!==2)return false;
   const P=a.points;
   const local=Object.create(w);
   local.original=w.field;
   local.datum=P.reduce((sum,p)=>sum+w.field.groundY(...p),0)*.25;
   local.field=Object.create(w.field);
   local.field.groundY=()=>local.datum;
   const faces=P.map((p,j)=>wall(local,p,P[(j+1)%4]));
   const [east,north,west,south]=faces;
   const dir=new Zone.T.Vector2(P[1][0]-P[2][0],P[1][1]-P[2][1]).normalize();
   finishes(w,dir,new Zone.T.Vector3(P[2][0],local.datum,P[2][1]));
   w.neurologyBounds=Zone.bounds(P);
   w.field.register([P[0],P[1],north.xz(north.L-gallery,0),south.xz(gallery,0)],'wall');
   wing(north,true);wing(south,false);
   upper(west);terrace(local,west,north,south);
   // No reliable full east elevation. Only the return of the envelope.
   back(east,0,east.L);
   course(east,deck,parapet-deck,[]);
   copings(local,P,faces);
   grove(w);
   return true;
 };
})();
