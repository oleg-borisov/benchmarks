/* Children's polyclinic, Serzhanta Lazareva 5. All facade controls and the
   uncertainty of the lower annex are documented in CHILDRENS-CLINIC.md.
   Footprint: © OpenStreetMap contributors (ODbL). No image planes as walls. */
(() => {
 'use strict';
 const ID='w84141463';
 const base=.969,pitch=3.302,top=base+4*pitch,roof=17.36,low=6.91;
 const panel='clinicMosaic',tile='clinicSquare',cast='clinicCast',leaf='clinicVine';
 const chalk=0xe0e4e3,steel=0x746856,paint=0xb7b6ac;
 const hash=i=>{const a=Math.sin(67.243*i+2.036)*43125.17;return a-Math.floor(a)};
 const pick=(k,a)=>a[Math.floor(hash(k)*a.length)];
 function materials(w,c,s){
   const m=w.materials,T=Zone.T;
   // Use measured axes for both finishes. A small exposed tile, a flaked
   // area of bedding, and a long rust stain are intentionally different scales.
   for(const name of [panel,tile]){
     const mat=m.schoolPanel.clone();
     mat.roughness=name===tile?.60:.817;
     mat.customProgramCacheKey=()=>name+'-4';
     mat.onBeforeCompile=shader=>{
      shader.uniforms.uClinicAxes={value:new T.Vector2(c,s)};
      shader.vertexShader='varying vec3 clinicPosition;\n'+shader.vertexShader.replace('#include <uv_vertex>',[
       '#include <uv_vertex>',
       'clinicPosition=(instanceMatrix*vec4(position,1.)).xyz;',
       'vMapUv=vec2(clinicPosition.x+clinicPosition.z,clinicPosition.y)*.425;',
       'vNormalMapUv=vMapUv*1.27;'
      ].join('\n'));
      shader.fragmentShader='varying vec3 clinicPosition;uniform vec2 uClinicAxes;\n'+shader.fragmentShader.replace('#include <map_fragment>',[
       'vec2 dir=uClinicAxes,across=vec2(-dir.y,dir.x);',
       'vec2 basis=vec2(dot(clinicPosition.xz,dir+across),clinicPosition.y);',
       'vec2 cm=basis/'+(name===panel?'.031':'.107')+';',
       'vec2 spread=max(fwidth(cm),vec2(.0001));',
       'float subpixel=1.-smoothstep(.19,.89,max(spread.x,spread.y));',
       'vec2 line=smoothstep(vec2(.464)-spread*.34,vec2(.497)+spread*.34,abs(fract(cm)-.5));',
       'float hue=fract(sin(dot(mod(floor(cm),128.),vec2(13.097,17.29)))*232.06);',
       'float g=texture2D(map,basis*.373).g;',
       'float d=texture2D(map,basis*1.847).g;',
       'float fall=texture2D(map,basis*vec2(.42,.177)+.047*g).g;',
       'float farstain=texture2D(map,basis*.091).g;',
       'float wet=smoothstep(.154,.274,fall+.17*g-.12*d);',
       'float abrasion=.241*smoothstep(.195,.295,.33*d+.46*g+.22*farstain+.06*fall);',
       'float rough=clamp(.756+.646*g+.429*d+.303*farstain,.72,1.041);',
       'vec3 porcelain=diffuseColor.rgb*rough*(1.+subpixel*(hue-.5)*.24)*(1.-wet*vec3(.037,.045,.059));',
       'float grout=max(line.x,line.y)*subpixel;',
       'diffuseColor.rgb=mix(porcelain,vec3(.211,.199,.158)*rough,max(abrasion,grout*.57));'
      ].join('\n'));
     };
     m[name]=mat;
   }
   m[cast]=m.schoolPanel.clone();
   m[cast].vertexColors=true;m[cast].side=T.DoubleSide;
   m[leaf]=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 }
 function along(w,p,q){
   const dx=q[0]-p[0],dz=q[1]-p[1],L=Math.hypot(dx,dz),c=dx/L,s=dz/L;
   const X=(p[0]+q[0])/2,Z=(p[1]+q[1])/2;
   const f=w.builder(X,Z,Math.atan2(-dz,dx));
   f.L=L;f.u=d=>d-L/2;
   f.xz=(u,v)=>[X+u*c-v*s,Z+u*s+v*c];
   f.level=(u,v)=>w.original.groundY(...f.xz(u,v))-w.datum;
   f.face=(mat,A,B,C,D,color,du=1,dv=1)=>{
    const vertex=([u,y,v])=>[X+u*c-v*s,y,Z+u*s+v*c],a=vertex(A),b=vertex(B),e=vertex(C),d=vertex(D);
    w.triangle(mat,a,b,e,[0,0],[du,0],[du,dv],color);
    w.triangle(mat,a,e,d,[0,0],[du,dv],[0,dv],color);
   };
   return f;
 }
 // Real jambs and depth stops, no simulated or walkable hospital rooms.
 function recess(f,x,b,w,h,depth,tint,wall){
   const y=b+h/2;
   f.box(x,y,-depth-.039,w+.073,h+.041,.079,0x211e1a,'dark');
   for(const s of [-1,1]){
    f.box(x+s*w/2,y,-depth/2,.031,h,depth,tint,wall);
    f.box(x,y+s*h/2,-depth/2,w,.033,depth,tint,wall);
   }
 }
 function fenestration(f,{x,b,w,h,k,type}){
   const l=x-w/2,y=b+h/2,r=x+w/2;
   const band=type==='ribbon',triple=type==='stair',attic=type==='slot';
   const opened=hash(k+251)<.126&&!attic;
   const color=pick(k,[0x948e80,0x999780,0xb6b8ad,0xb8b2a1,0xc3bdb1,0xa5aaa0]);
   recess(f,x,b,w,h,.658,0x969586,'concrete');
   if(type==='blocks'){
    for(let i=0;i<7;i++)for(let j=0;j<7;j++){
     const tint=pick(k+14*i+j,[0x2e4149,0x4c6168,0x455b67,0x385166]);
     f.box(l+w*(i+.5)/7,b+h*(j+.5)/7,-.118,w/7-.011,h/7-.01,.095,tint,'glass');
    }
    return;
   }
   const broke=type==='ribbon'?.66:attic?.46:.247;
   const count=band?Math.round(w/.845):triple||attic?3:2;
   const rails=Array.from({length:count+1},(_,j)=>l+j*w/count);
   if(count===2)rails[1]=l+w*(hash(k+13)>.5?.371:.629);

   for(const u of rails)f.box(u,y,-.178,.067,h,.098,color,'wood');
   for(const v of [b+.038,b+h-.038])f.box(x,v,-.181,w,.075,.112,color,'wood');
   const pane=(u,v,c,d,key)=>{
    if(hash(key)>1-broke)return;
    f.plane((u+v)/2,(c+d)/2,-.214,v-u-.049,d-c-.046,0xffffff,'vitre');
   };
   for(let j=0;j<count;j++){
    const u=rails[j],v=rails[j+1],m=(u+v)/2,W=v-u;
    const trans=!attic&&(band||j===0||count===2&&W<w*.44);
    const cross=b+h*.779;
    const k0=k*13+j*44;
    if(trans){
      f.box(m,cross,-.181,W,.054,.088,color,'wood');
      pane(u,v,cross,b+h,k0+17);
    }
    const cut=trans?cross:b+h;
    if(opened&&j===0){
     // A surviving sash swung into the deep reveal. No pane on this leaf.
     const spin=.428+hash(k0)*.112,mid=u+.516*W*Math.cos(spin),z=-.167-.508*W*Math.sin(spin);
     f.box(u+W*.959*Math.cos(spin),(cut+b)/2,-.167-.959*W*Math.sin(spin),.045,cut-b-.098,.06,color,'wood',spin);
     for(const Y of [b+.056,cut-.052])f.box(mid,Y,z,W*.93,.042,.062,color,'wood',spin);
    }else pane(u,v,b,cut,k0);
    if(hash(k0+19)<.154&&!attic)f.box(v-.062,b+h*.463,-.113,.018,.147,.029,steel,'metal');
   }
   if(!attic)f.box(x,b-.042,-.08,w+.129,.076,.419,0x8c8677,'metal',0,.061);
 }
 function threshold(f,{x,b,w,h,k,type}){
   const deep=type==='port',inset=deep?1.526:.164;
   const tint=type==='service'?0x928e79:0xb8b8ae;
   const span=w/2,left=x-span,right=x+span,trans=b+h-.432;
   recess(f,x,b,w,h,inset+.795,0xb1b1a6,tile);
   if(deep){
     for(const side of [-1,1])f.box(x+side*(span+.318),b+h/2,.016,.621,h+.096,.049,chalk,tile);
     f.box(x,b+.021,-.745,w,.042,1.482,0xb5b0a7,'stone');
     f.rod(x,b+h-.012,-.384,x,b+h-.074,-.384,.098,0x494639,'metal',12);
   }
   for(const u of [left+.054,right-.054])f.box(u,b+h/2,-inset,.111,h,.132,tint,'wood');
   f.box(x,trans,-inset,w,.071,.128,tint,'wood');
   const n=deep?4:type==='service'?1:2;
   const delta=(w-.168)/n,H=trans-b-.07;
   for(let j=0;j<n;j++){
    const X=left+.084+(j+.5)*delta;
    f.box(X+delta/2,trans+.209,-inset,.068,.424,.129,tint,'wood');
    if(hash(k+j)>.234)f.plane(X,trans+.23,-inset-.046,delta-.06,.376,0xffffff,'vitre');
    if(n===4&&(j===1||j===2)||n===2&&j===1&&hash(k)>.461)continue;
    const angle=(j%2?1:-1)*(deep?.843:hash(k+j)>.48?.317:0);
    const ax=X+(j%2?1:-1)*delta*(1-Math.cos(angle))/2,z=-inset+.5*delta*Math.abs(Math.sin(angle));
    const part=(u,y,v,W,height,D,clr,mat)=>f.box(ax+u*Math.cos(angle)+v*Math.sin(angle),b+y,z-u*Math.sin(angle)+v*Math.cos(angle),W,height,D,clr,mat,angle);
    const panelH=n===1?H:deep?.526:H*.714;
    part(0,panelH/2,0,delta-.027,panelH,.066,tint,'wood');
    if(n!==1){
      for(const side of [-1,1])part(side*(delta/2-.043),(panelH+H)/2,0,.066,H-panelH,.07,tint,'wood');
      part(0,H-.038,0,delta-.015,.074,.072,tint,'wood');
    }
    part((j%2?-1:1)*delta*.381,1.009,.063,.029,.212,.049,steel,'metal');
   }
 }
 function wall(f,b,t,slots,mat=panel,tint=chalk){
   const slab=(l,r,c,d)=>{
     if(r-l>.002&&d-c>.002)f.box((l+r)/2,(c+d)/2,-.151,r-l,d-c,.302,tint,mat);
   };
   let u=-f.L/2;
   for(const a of slots.sort((v,k)=>v.x-k.x)){
    const l=a.x-a.w/2,r=a.x+a.w/2;
    if(l<u-.001||r>f.L/2+.001||a.b<b||a.b+a.h>t)throw Error('Clinic facade overrun');
    slab(u,l,b,t);slab(l,r,b,a.b);slab(l,r,a.b+a.h,t);
    if(['port','doors','service'].includes(a.type))threshold(f,a);else fenestration(f,a);
    u=r;
   }
   slab(u,f.L/2,b,t);
 }
 function toe(f){
   f.box(0,(base-3.52)/2,-.174,f.L,base+3.52,.348,0x596c6d,'stone');
   f.box(0,base-.073,-.153,f.L+.028,.146,.352,0x99978c,'concrete');
   // Narrow ventilators in the dark plinth of the two ends.
   for(let j=1.568;j<f.L-.96;j+=5.982){
     const u=f.u(j);
     f.box(u,base-.567,.008,.315,.244,.034,0x282728,'dark');
     f.box(u,base-.415,.023,.383,.059,.127,0x6a726b,'concrete');
   }
 }
 function cornice(f,h){
   f.box(0,h-.106,-.129,f.L+.042,.196,.384,0xa9a89a,'concrete');
   f.box(0,h-.021,-.131,f.L+.054,.045,.434,0x6d6a5c,'metal');
   f.box(0,h-.169,.063,f.L+.028,.079,.027,0x817e70,'concrete');
 }
 // The optional DSM rises across the recess behind the front wing.
 // Keep the side threshold above the pavement without bending its lintel.
 function courtDoor(f){
   const x=f.u(1.223*f.L/4);
   return {x,h:Math.max(base,f.level(x,1.112)+.214)};
 }
 function mainSide(f,i){
   toe(f);
   const paired=(n,j)=>[j+.223,j+.801].map(q=>f.u(f.L*q/n));
   // The seven pairs on edge 6 are placed at the stations back-projected
   // from photo 22. Do not equate window pairs to seven physical rooms.
   const projected=[1.69,5.32,7.72,11.37,13.65,17.1,19.43,22.96,25.46,29.09,31.62,34.98,37.53,40.98];
   const modules=[0,0,0,0,4,3,7,3,5,3,6,2][i];
   for(let row=0;row<4;row++){
    const y=base+pitch*row,slots=[];
    const put=(x,w=1.624,h=1.68,z=1.191,type='light')=>slots.push({x,w,h,b:y+z,type,k:i*503+row*41+slots.length});
    if(i===6){
     if(row)projected.forEach(d=>put(f.u(d)));
     else {
       for(let j=0;j<4;j++)put(f.u((j+.5)*f.L/7),5.094,1.953,.653,'ribbon');
       put(f.u(26.073),3.037,1.953,.653,'ribbon');
       put(f.u(29.827),1.386,1.895,.746);
       put(f.u(31.922),2.294,2.707,.064,'doors');
       put(f.u(35.81),1.384,1.895,.746);
       put(f.u(37.896),2.279,2.707,.064,'doors');
       put(f.u(40.701),.998,.746,1.855);
     }
    }else if(i===7){
     if(row)put(.046,3.586,1.71,1.161,'stair');
     else {put(-.074,3.558,2.929,.045,'port');put(2.818,1.426)}
    }else if(i===9){
     put(-5.628,row?1.91:.983,row?1.719:.946,row?1.145:1.482);
     put(.129,3.061,1.698,1.17,'stair');
     if(!row){
       put(4.971,1.085,2.494,.053,'service');
       put(6.777,.662,.689,1.665);
     }else put(6.412,1.336,1.652,1.183,row===2?'blocks':'light');
    }else if(i===11){
     for(const u of [-3.23,1.14,3.62])put(u);
    }else{
     for(let q=0;q<modules;q++)for(const u of paired(modules,q)){
       // The block behind the front wing has a narrow entrance onto the
       // recess, and mostly standard pairs elsewhere (occluded on photos).
       if(!row&&i===4&&q===1&&u<f.u(8.63)){
         const d=courtDoor(f),correction=d.h-base;
         put(d.x,1.81,2.622-correction,.049+correction,'doors');
       }
       else put(u);
     }
    }
    wall(f,y,y+pitch,slots);
    if(row){
      for(const v of [y+1.172,y+2.896])f.box(0,v,.002,f.L,.034,.022,0x817c71,'concrete');
    }
   }
   const slot=i===7||i===9?[{x:.101,b:top+.651,h:.839,w:3.021,type:'slot',k:4+i}]:[];
   wall(f,top,roof,slot);
   for(const v of [top+.61,top+1.552])f.box(0,v,.002,f.L,.034,.022,0x817c71,'concrete');
   if(i!==6)for(let k=1;k<modules;k++){
    const x=f.u(k*f.L/modules);
    const y0=i===7||i===9?base+.164:base;
    f.box(x,(y0+roof)/2,.003,.035,roof-y0-.058,.022,0x88867b,'concrete');
   }
   if(i===6)for(let j=1;j<7;j++){
    f.box(f.u(j*f.L/7),(base+roof)/2,.002,.033,roof-base-.069,.026,0x938f83,'concrete');
   }
   cornice(f,roof);
 }
 function annexSide(f,i){
   toe(f);
   // One lower volume on the published elevation. The blank end is
   // intentional. There is no evidence for the design's mural in Pripyat.
   const slots=[];
   const put=(d,w,h,y,type)=>slots.push({x:f.u(d),w,h,b:base+y,type,k:91*i+slots.length});
   if(i===1){
     for(let j=0;j<5;j++)put(3.127+j*4.388,2.327,2.51,1.22,'stair');
   }else if(i===3){
     put(4.781,2.064,2.554,.065,'doors');
     put(16.558,1.365,2.461,.04,'service');
   }
   wall(f,base,low,slots,panel,0xd9dcd4);
   for(let y=base+1.164;y<low-.19;y+=1.622){
    if(i===3&&y<base+2.716)continue;
    f.box(0,y,.001,f.L,.034,.023,0x909188,'concrete');
   }
   for(let x=5.941;x<f.L-.389;x+=5.997)f.box(f.u(x),(base+low)/2,.001,.031,low-base,.021,0x8e8d83,'concrete');
   cornice(f,low);
 }
 function stacks(f){
   const roofY=roof-.331;
   // Stations in metres from the south-west corner of the long front.
   // Their two independent photo back-projections are in the test fixture.
   for(const [d,z,w,h] of [[32.78,-10.872,2.811,.914],[9.246,-10.01,2.789,.887],[20.55,-12.756,1.823,.614],
          [-14.14,-27.741,2.789,.93],[-8.62,-27.921,2.87,.91],[-4.946,-27.981,1.532,.816],[-1.535,-28.055,2.347,.824]]){
      const x=f.u(d);
      f.box(x,roofY+.071,z,w+.45,.173,1.64,0x727069,'metal');
      f.box(x,roofY+h/2,z,w,h,1.213,0xaeaaa0,'concrete');
      const n=Math.max(2,Math.round(w/.727));
      for(let j=0;j<n;j++){
       const u=x+w*((j+.5)/n-.5);
       for(const side of [-1,1])f.box(u,roofY+h-.269,z+side*.613,w/n*.556,.195,.026,0x242123,'dark');
      }
      f.box(x,roofY+h+.044,z,w+.225,.094,1.398,0x7d7a70,'metal');
   }
   const x=f.u(11.98),z=-15.309;
   f.box(x,roofY+.692,z,11.97,1.384,6.12,0xcac9be,panel);
   f.box(x,roofY+1.395,z,12.084,.071,6.235,0x736e64,'metal');
   for(const y of [-3.046,3.046])f.box(x,roofY+1.491,z+y,12.11,.202,.176,0x90897c,'concrete');
   for(const u of [-5.98,5.98])f.box(x+u,roofY+1.491,z,.187,.202,6.177,0x90897c,'concrete');
   for(const [d,v] of [[35.23,-6.76],[32.76,-6.74],[30.346,-6.763],[20.84,-7.77],[4.42,-7.781],[-20.37,-31.92]]){
     const u=f.u(d);
     f.rod(u,roofY,v,u,roofY+.379,v,.154,0x716054,'rust',8);
     f.rod(u,roofY+.37,v,u,roofY+.42,v,.216,0x807b72,'metal',8);
   }
 }
 function flight(f,x,v,w,h=base,rails=true){
   let n=6;
   for(let j=0;j<3;j++)n=Math.max(2,Math.min(16,Math.round((h-f.level(x,v+n*.308))/.166)));
   const rise=(h-f.level(x,v+n*.308))/n,run=.308*n;
   f.block(x,v+run/2,w+.096,run+.063);
   for(let i=0;i<n;i++){
     const y=h-(i+1)*rise,z=v+.154+i*.308;
     f.box(x,y-.478,z,w+.014*i,.956,.31,0x939187,'stone');
     f.box(x,y-.036,z+.141,w+.014*i,.063,.071,0xada99d,'concrete');
     for(let k=0;k<8;k++){
      const n0=k*227+i*17+x;
      f.box(x+w*(hash(n0)-.5)*.995,y+.012,z+(hash(n0+2)-.5)*.271,.124*hash(n0+7)+.031,.018,.062,
       pick(n0+3,[0x948348,0xa46e3e,0x674c30,0x84724a]),'stone',hash(n0+8)*5.5);
     }
   }
   if(!rails)return;
   for(const side of [-1,1]){
    const u=x+side*(w/2-.022);
    for(const z of [0,.5,1]){
      const a=v+run*z;
      f.rod(u,h-(Math.floor(z*n)+1)*rise,a,u+side*.023,h+.835-z*n*rise,a,.022,0x6f513d,'rust',7);
    }
    for(const y of [.435,.831])f.rod(u,h+y,v-.01,u+side*.021,h+y-n*rise,v+run+.036,.025,0x6d5845,'rust',7);
   }
 }
 function sideDoor(f,x,width,start=.793,h=base){
   f.box(x,(h-3.102)/2,start/2,width,h+3.102,start+.018,0xa09c8e,'stone');
   f.block(x,start/2,width,start);
   flight(f,x,start,width-.308,h);
 }
 function airGrille(f){
   // A narrow weather grille against the north wall, not a second outline.
   const x=f.u(21.86);
   f.box(x,.65,.711,1.948,5.118,1.484,0x787462,'stone');
   f.box(x,3.253,.744,2.13,.124,1.68,0x675e51,'metal');
   f.box(x,2.341,1.466,1.614,1.498,.061,0x25231e,'dark');
   for(let i=0;i<13;i++)f.box(x,1.711+i*.105,1.503,1.612,.072,.118,0x695a44,'rust',0,-.52);
   f.block(x,.71,2.036,1.472);
 }
 // Actual raised Cyrillic lettering, resolved across gallery photos 11, 16.
 // The backboard, returns and stroke outlines carry relief at walking range.
 function plaque(f,x,y,z){
   const glyphs={
    Д:['0014','1434','3440','0040','000-','404-'],Е:['0004','0434','0222','0030'],
    Т:['0444','2420'],С:['4334','3414','1403','0301','0110','1030','3041'],
    К:['0004','0244','1240'],А:['0024','2440','1131'],
    Я:['4044','4414','1403','0312','1242','2200'],
    П:['0004','0444','4440'],О:['0110','1030','3041','4143','4334','3414','1403','0301'],
    Л:['0014','1444','4440'],И:['0004','0044','4440'],Н:['0004','0242','4440']
   };
   const words='ДЕТСКАЯ ПОЛИКЛИНИКА',advance=.433,W=(words.length+.726)*advance;
   f.box(x,y,z,W,.648,.117,0x848682,'metal');
   for(const s of [-1,1]){
     f.box(x+s*(W/2-.039),y,z+.077,.037,.637,.04,0xa1a095,'metal');
     f.box(x,y+s*.283,z+.077,W-.06,.04,.04,0xb0afa1,'metal');
   }
   const number=t=>t==='-'?-.53:Number(t);
   for(let j=0;j<words.length;j++){
    const u=x+(j-(words.length-1)/2)*advance-.145;
    for(const path of glyphs[words[j]]||[]){
      const [a,b,c,d]=[...path].map(number);
      const dx=(c-a)*.072,dy=(d-b)*.082;
      f.box(u+(a+c)*.036,y-.158+(b+d)*.041,z+.083,Math.hypot(dx,dy)+.027,.041,.046,0xbbb9ac,'metal',0,0,Math.atan2(dy,dx));
    }
   }
 }
 function pillar(f,u,v,H,side){
   // Aggregate piers flare towards the underside of the cantilever.
   const A=[u-.231,base,v-.43],B=[u+.231,base,v-.43],C=[u+.231,base,v+.43],D=[u-.231,base,v+.43];
   const offset=.193*side;
   const a=[u-.301+offset,H,v-.669],b=[u+.301+offset,H,v-.669],c=[u+.301+offset,H,v+.783],d=[u-.301+offset,H,v+.783];
   for(const [P,Q,R,S] of [[A,B,b,a],[B,C,c,b],[C,D,d,c],[D,A,a,d]]){
    f.face(cast,P,Q,R,S,0xb7af9a,.66,1.93);
   }
   f.box(u,base+.061,v,.512,.127,.904,0x938776,'stone');
 }
 function portico(f){
   const x=f.u(35.313),W=14.334,D=4.64,H=base+3.358;
   const terrace=3.472;
   f.box(x,(base-3.12)/2,terrace/2,W,base+3.12,terrace+.021,0x928e7d,'stone');
   f.block(x,terrace/2,W,terrace);
   for(let i=0;i<11;i++){
    const d=W/11;
    f.box(x+(i-5)*d,base-.029,terrace/2,d-.019,.091,terrace+.058,0xaaa79a,'concrete');
   }
   const beamHeight=t=>H+.273*t*t;
   const n=10;
   for(let j=0;j<n;j++){
     const p=j/n,q=(j+1)/n,y0=beamHeight(p),y1=beamHeight(q),v=D*(p+q)/2;
     const slope=-Math.atan2(y1-y0,D/n),length=Math.hypot(D/n,y1-y0)+.017;
     f.box(x,(y0+y1)/2+.132,v,W,.298,length,0xc0c1b6,'concrete',0,slope);
     f.box(x,(y0+y1)/2+.298,v,W+.086,.038,length,0x776b5d,'metal',0,slope);
     for(const side of [-1,1])f.box(x+side*(W/2-.043),(y0+y1)/2+.27,v,.123,.462,length,0xc6c7bd,'concrete',0,slope);
   }
   f.box(x,H+.427,D-.079,W,.728,.213,0xcbcac1,'concrete');
   f.box(x,H+.812,D-.077,W+.067,.06,.298,0x7d786b,'metal');
   plaque(f,x,H+.43,D+.045);
   f.box(x,H-.079,2.517,W-.021,.341,.479,0xb7baa9,'concrete');
   for(let j=-1;j<2;j++)pillar(f,x+j*6.034,2.57,H+.116,j);
   flight(f,x-2.282,terrace,4.027);
   flight(f,x+4.543,terrace,2.073);
   for(const [u,v] of [[-7.03,-4.303],[-.264,3.522],[5.614,7.043]]){
    for(const p of [u,v])f.rod(x+p,base,terrace,x+p,base+.851,terrace,.027,steel,'rust',7);
    for(const h of [.46,.851])f.rod(x+u,base+h,terrace,x+v,base+h,terrace,.026,0x625645,'rust',7);
   }
   // The observed fallen limb meets the outer railing. No floating log
   // across the walking strip: the end reaching the ground is collidable.
   const u=x+5.733,v=7.214,V=f.level(u,v);
   f.rod(u,V+.133,v,x+6.251,base+1.744,3.39,.118,0x75644b,'wood',9);
   f.rod(u+.214,V+.745,5.6,x+5.43,base+1.09,3.954,.067,0x77644d,'wood',7);
   f.block(u+.245,5.346,.928,3.918);
 }
 function creepers(f){
   // Folded blades along branching runners, not a flat photograph or
   // monochrome red wall. Heights and colour follow the autumn views.
   for(const [d,h,span] of [[5.967,6.17,.816],[11.897,8.448,1.27],[18.114,10.223,1.691],[23.782,7.641,1.302],[27.243,9.034,1.195]]){
    const u=f.u(d),bottom=f.level(u,.404)-.094;
    for(let i=0;i<4;i++){
     let x=u+(hash(d+i)-.5)*.436,y=bottom,v=.317;
     const height=h*(i===0?1:.511+hash(d+7*i)*.472);
     const N=13;
     for(let j=1;j<=N;j++){
       const t=j/N,k=d*57+i*73+j*184.357;
       const nx=u+span*(.275*Math.sin(.63*j+i)+.433*(i-1.42)*t)+.19*(hash(k)-.5);
       const ny=bottom+(height-bottom)*t,nv=.077+.118*hash(k+9);
       f.rod(x,y,v,nx,ny,nv,.007+.012*(1-t),0x6a4832,'wood',5);
       const sign=hash(k+3)<.5?-1:1;
       const tx=nx+sign*(.211+hash(k+6)*span*.642),ty=ny-.441+hash(k+4)*.493,tv=.186+.196*hash(k+3);
       f.rod(nx,ny,nv,tx,ty,tv,.006,0x56372b,'wood',4);
       for(let n=0;n<11;n++){
         const key=k+n*17,a=hash(key+3),r=.037+.086*hash(key+5);
         const px=nx*(1-a)+tx*a+.243*(hash(key+1)-.5);
         const py=ny*(1-a)+ty*a+.352*(hash(key+2)-.5),pz=nv*(1-a)+tv*a+hash(key+4)*.126;
         const angle=hash(key+9)*2.46-1.23,s=Math.sin(angle)*r,c=Math.cos(angle)*r;
         const clr=pick(key+13,[0x872a1e,0x841f1d,0x703124,0x632427,0x99392a,0x623720,0x9c4929,0x8c341c,0x6c4124,0x776635]);
         f.face(leaf,[px-s,py+c,pz],[px+.709*c,py+.709*s,pz+.42*r],
          [px+1.123*s,py-1.123*c,pz+.14*r],[px-.76*c,py-.76*s,pz+.67*r],clr);
       }
       x=nx;y=ny;v=nv;
     }
    }
   }
 }
 function forecourt(w,f){
   // The mapped courtyard already supplies paving. Fill only between the
   // photographed entrance and the service road, not the adjacent street.
   const corner=(u,v)=>f.xz(f.u(u),v);
   const patch=(u,v,U,V)=>[corner(u,v),corner(U,v),corner(U,V),corner(u,V)];
   w.field.register(patch(27.251,0,43.645,9.28),'paving');
   for(let j=0;j<8;j++)for(let k=0;k<5;k++){
    const u=27.251+j*2.045,v=k*1.845,id=j*29+k*19;
    if(hash(id+44)<.076)continue;
    w.parcel(patch(u,v,u+2.02,v+1.817),.039,'road',hash(id)>.27?0xabaaa2:0xb9b7ac,3.54);
   }
   const b=w.builder(),trees=[
    [-40,6.2,15.2],[-38.37,8.3,12],[-28.46,6.63,13.3],[-42.8,-19.09,12.5],
    [-23,-38.9,14.4],[-14,-38.6,13],[-5.21,-39.81,10.5],[5.01,-39.21,12.4],
    [17.12,-29.4,16.9],[20.75,-25.03,8.2],[32.76,-23.42,14.1],[39.87,-24.39,11.1],
    [49.3,-17.91,13.2],[46.9,-4.06,9.1],[48.13,.207,8.9],
    [1.73,3.46,11.2],[3.6,5.63,9.21],[9.36,6.172,13.56],[16.32,6.59,10.87],
    [19.67,4.93,8.3],[26.04,4.024,14.11],[27,6.147,7.32],[44.64,4.18,13.2]
   ];
   for(let j=0;j<trees.length;j++){
    const [u,v,h]=trees[j],[x,z]=corner(u,v);
    if(w.field.ground(x,z)!=='soil'||!w.field.free(x,z,.569))continue;
    w.trees.push({x,z,h,type:[1,0,0,1,2][j%5],variant:j%3,yaw:hash(x+z)*6.283,shade:.77+hash(j+31)*.2});
    b.block(x,z,h*.0164,h*.0164);
    b.plane(x,.081,z,h*.32,h*.32,0x969184,'contact',0,-Math.PI/2);
    for(let m=0;m<8;m++){
      const n=j*23+m*17,dx=hash(n)-.5,dz=hash(n+3)-.5;
      const X=x+dx*2.8,Z=z+dz*2.8,Y=.34+hash(n+1)*1.89;
      b.rod(X,-.113,Z,X+dx,Y,Z+dz,.012+.009*hash(n+3),0x584d35,'wood',5);
      b.rod(X+.61*dx,Y*.612,Z+.61*dz,X+dz,Y*.792,Z-dx,.008,0x614d39,'wood',4);
    }
   }
 }
 function levelWorld(w,datum){
   const q=Object.create(w);
   q.original=w.field;q.datum=datum;
   q.field=Object.create(w.field);q.field.groundY=()=>datum;
   return q;
 }
 window.buildChildrensClinic=(w,a)=>{
   if(a.id!==ID)return false;
   const p=a.points;
   if(p.length!==12)throw Error('Changed clinic outline: check survey control vertices');
   w.childrensClinicBounds=Zone.bounds(p);
   w.field.register(p,'wall',a.holes);
   const at=k=>w.field.groundY(...p[k]);
   const datum=(at(6)+at(7)+at(9))/3;
   const main=levelWorld(w,datum),annex=levelWorld(w,(at(0)+at(1)+at(2)+at(3))/4);
   const edge=(q,i)=>along(q,p[i],p[(i+1)%12]);
   const front=edge(main,6);
   const c=(p[7][0]-p[6][0])/front.L,s=(p[7][1]-p[6][1])/front.L;
   materials(w,c,s);
   for(let i=0;i<12;i++){
    const f=i===6?front:edge(i<4?annex:main,i);
    if(i<4)annexSide(f,i);else mainSide(f,i);
    if(i===3){sideDoor(f,f.u(4.781),3.88,1.134);sideDoor(f,f.u(16.558),2.167)}
    if(i===4){const d=courtDoor(f);sideDoor(f,d.x,2.256,.793,d.h)}
    if(i===7)sideDoor(f,-.074,3.145,.215);
    if(i===9)sideDoor(f,4.971,1.782,1.15);
    if(i===10)airGrille(f);
   }
   const shared=along(main,p[0],p[4]);
   wall(shared,low+annex.datum-main.datum-.403,roof,[]);
   cornice(shared,roof);
   main.parcel([...p.slice(4),p[0]],roof-.331,'road',0x696964,4.31);
   annex.parcel(p.slice(0,5),low-.277,'road',0x727069,4.02);
   stacks(front);portico(front);
   main.layer='detail';creepers(front);
   forecourt(w,front);
   return true;
 };
})();
