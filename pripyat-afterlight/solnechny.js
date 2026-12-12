/* Solnechny and Lastivka on Ohnieva Street. See SOLNECHNY.md for the two
   disputed addresses and which elevations could be traced to photographs.
   Local units are metres, +v outside each facade, u along the mapped edge. */
(() => {
 'use strict';
 const SUN='w508438413', SWALLOW='w776574365';
 const white=0xe0e2de, old=0x938e7d, steel=0x635749;
 const small='sunTessera', large='sunGlaze';
 const noise=i=>{const f=Math.sin(165.283*i+13.41)*41786.452;return f-Math.floor(f)};
 function finishes(w){
  if(w.materials[small])return;
  // Continue joints across piers, spandrels and reveals. Fade grout below a
  // pixel. Derivatives here are of the continuous coordinates, not fract().
  for(const name of [small,large]){
   const mat=w.materials.schoolPanel.clone();
   mat.roughness=name===small?.84:.68;
   mat.customProgramCacheKey=()=>name+'-1';
   mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 sunWall;\n'+s.vertexShader.replace('#include <uv_vertex>',[
     '#include <uv_vertex>',
     'sunWall=(instanceMatrix*vec4(position,1.)).xyz;',
     'vMapUv=vec2(sunWall.x+sunWall.z,sunWall.y)*.37;',
     'vNormalMapUv=vMapUv*1.72;'
    ].join('\n'));
    s.fragmentShader='varying vec3 sunWall;\n'+s.fragmentShader.replace('#include <map_fragment>',[
     'vec2 sw=vec2(sunWall.x+sunWall.z,sunWall.y);',
     'float grain=texture2D(map,sw*1.07).g;',
     'float spot=texture2D(map,sw*.125).g;',
     'float ochre=texture2D(map,sw*vec2(.71,.106)+vec2(.055*grain,0.)).g;',
     'vec2 modules=sw/'+(name===small?'.052':'.303')+';',
     'vec2 aa=max(fwidth(modules),vec2(.0001));',
     'float cover=1.-smoothstep(.15,.83,max(aa.x,aa.y));',
     'float sizeJoint='+(name===small?'.036':'.012')+';',
     'vec2 line=smoothstep(vec2(.50-sizeJoint)-aa*.53,vec2(.50)+aa*.53,abs(fract(modules)-.5));',
     'float shade=fract(sin(dot(mod(floor(modules),512.),vec2(17.325,7.14)))*383.43);',
     'float damp=smoothstep(.15,.25,ochre+.41*spot-.17*grain);',
     'float decay=clamp(.65+.9*spot+1.06*grain,.57,1.14);',
     'vec3 enamel=diffuseColor.rgb*decay*(1.+cover*(shade-.5)*.24)*(1.-damp*vec3(.143,.153,.176));',
     'float mortar=cover*max(line.x,line.y);',
     'float loss=smoothstep(.20,.24,.63*spot+.42*grain+.31*ochre);',
     'diffuseColor.rgb=mix(enamel,vec3(.197,.185,.158)*decay,max(.72*mortar,loss));'
    ].join('\n'));
   };
   w.materials[name]=mat;
  }
 }
 function frame(w,a,i){
  const [x,z]=a.points[i],[ax,az]=a.points[(i+1)%a.points.length];
  const dx=ax-x,dz=az-z,L=Math.hypot(dx,dz),c=dx/L,s=dz/L;
  const X=(x+ax)/2,Z=(z+az)/2;
  const f=w.builder(X,Z,Math.atan2(-dz,dx));
  f.level=(u,v)=>w.originalField.groundY(X+u*c-v*s,Z+u*s+v*c)-w.datum;
  f.L=L;
  return f;
 }
 // No simulated rooms. Each aperture receives a deep dark stop behind its
 // returns. Damaged leaves have frame and hinges but no reflecting glass.
 function glazing(f,{x,b,w,h,k,kind}){
  const l=x-w/2,r=x+w/2,y=b+h/2;
  const paint=[0xc4c2b9,0xcac9be,0x939380,0xb7bdba,0xb6aea0][Math.floor(noise(k)*5)];
  const lobby=kind==='lobby',door=kind==='door',suite=kind==='suite',hotel=kind==='hotel';
  const base=lobby?-1.42:-.606;
  f.box(x,y,base,w+.04,h+.012,.082,0x1c1c18,'dark');
  // Return planes bridge the recess at grazing angles.
  for(const side of [l,r])f.box(side,y,(base-.306)/2,.023,h,-.306-base,0x6a655b,'concrete');
  for(const Y of [b,b+h])f.box(x,Y,(base-.306)/2,w,.023,-.306-base,0x6e6b5b,'concrete');
  if(lobby){
   for(const u of [l+.065,r-.065])f.box(u,y,-.211,.113,h,.15,old,'wood');
   f.box(x,b+h-.17,-.22,w,.218,.2,0x827667,'concrete');
   f.box(x,b+.031,-.108,w,.062,.485,old,'stone');
   return;
  }
  const split=suite?[0,.32,.78,1]:hotel?[0,.214,.657,1]:door?[0,.177,.5,.823,1]:[0,.316,.69,1];
  const head=b+h-.045,foot=b+.042;
  const trans=hotel?head:door?b+h-.466:b+h*.786;
  for(let i=0;i<split.length;i++){
    const u=l+w*split[i];
    f.box(u,y,-.177,i===0||i===split.length-1?.086:.052,h,.117,paint,'wood');
    if(!i)continue;
    const start=l+w*split[i-1],len=u-start-.044,m=(start+u)/2,id=k*13+i*5;
    const slab=(lo,hi,key,p)=>{if(noise(key)>p)f.plane(m,(lo+hi)/2,-.196,len,hi-lo,0xffffff,'vitre')};
    const kick=door?.382:suite&&i===1?.565:0;
    if(kick)f.box(m,foot+kick/2,-.177,len,kick,.071,paint,'wood');
    else if(suite)f.box(m,foot+.373,-.174,len,.745,.335,white,small);
    const bottom=foot+(kick||(suite?.745:0));
    slab(bottom,trans,id,door?.49:suite?.256:.185);
    if(!hotel){
     f.box(m,trans,-.176,len,.055,.073,paint,'wood');
     slab(trans,head,id+2,.16);
    }
    if(suite||door)f.box(m,bottom,-.171,len,.06,.116,paint,'wood');
    if((suite&&i===1)||(door&&i===2))f.box(u-.08,b+1.00,-.092,.027,.207,.04,steel,'metal');
    if(noise(id+3)<.055)f.box(m,bottom+.186,-.094,len*.962,.044,.061,old,'wood',0,0,.224);
  }
  for(const Y of [foot,head])f.box(x,Y,-.182,w,.084,.117,paint,'wood');
  f.box(x,b-.03,-.08,w+.102,.064,.426,0x8d8982,'metal',0,.052);
 }
 // Outer face coincides with OSM. Storey bands are solid only between
 // apertures; window groups aren't texture cards laid on an opaque wall.
 function course(f,y,pitch,slots,mat,tint=white){
  const pier=(l,r,b,t)=>{
    if(r-l>.001&&t-b>.001)f.box((l+r)/2,(b+t)/2,-.166,r-l,t-b,.332,tint,mat);
  };
  let at=-f.L/2;
  for(const s of slots.sort((a,b)=>a.x-b.x)){
   const {x,b,w,h}=s,l=x-w/2,r=x+w/2;
   if(l<at-.001||r>f.L/2+.001||b<y||b+h>y+pitch)throw Error('Solnechny: bay outside pier grid');
   pier(at,l,y,y+pitch);pier(l,r,y,b);pier(l,r,b+h,y+pitch);
   glazing(f,s);at=r;
  }
  pier(at,f.L/2,y,y+pitch);
 }
 function footing(f,level){
  f.box(0,(level-5.3)/2,-.182,f.L,level+5.3,.365,0x6e6960,'stone');
  f.box(0,level-.116,-.163,f.L+.019,.226,.389,0x9d9c8b,'concrete');
  // Where the optional broad DSM falls away, break the footing into lifts
  // below the stone facing rather than warping the building to the hill.
  for(let y=level-.62;y>-4.7;y-=.74){
   if(y<Math.min(f.level(-f.L/2,0),f.level(f.L/2,0)))break;
   f.box(0,y,.001,f.L,.036,.035,0x615c4c,'stone');
  }
 }
 function cornice(f,top,roof,mat){
  f.box(0,(top+roof)/2,-.167,f.L,roof-top,.334,0xcdd1ca,mat);
  f.box(0,roof-.057,-.159,f.L+.041,.113,.533,0x756f60,'metal');
  f.box(0,top+.036,-.007,f.L,.084,.06,0x989487,'concrete');
 }
 function stairs(f,u,start,width,height){
  let count=3;
  for(let i=0;i<4;i++)count=Math.max(1,Math.min(11,Math.round((height-f.level(u,start+count*.30))/.166)));
  const rise=Math.max(.08,(height-f.level(u,start+count*.30))/count);
  for(let j=0;j<count;j++){
    const d=start+.151+j*.302,y=height-(j+1)*rise;
    f.box(u,y-.443,d,width+.011*j,.886,.304,0x979683,'stone');
    f.box(u,y-.029,d+.147,width+.011*j,.057,.044,0x9e9a8b,'concrete');
  }
  f.block(u,start+count*.151,width+.08,count*.302);
 }
 function loggias(f,level,pitch){
  const n=8,bay=f.L/n;
  // Three deep, continuous loggias with paired window/door assemblies.
  // The concrete beam ends are visible between adjacent white panels.
  for(let floor=1;floor<=3;floor++){
   const y=level+floor*pitch;
   f.box(0,y-.111,.842,f.L+.023,.222,1.695,0xa6a59a,'concrete');
   for(let j=0;j<n;j++){
    const u=-f.L/2+(j+.5)*bay;
    f.box(u,y+.445,1.564,bay-.033,.887,.148,white,small);
    f.box(u,y+.935,1.565,bay-.017,.095,.223,0xb7b9b1,'concrete');
    f.box(u,y+.999,1.57,bay-.008,.034,.234,0x6b5b4b,'rust');
    f.box(u,y-.191,1.672,bay-.012,.067,.049,0x737367,'concrete');
   }
   for(let j=0;j<=n;j++){
    const u=(-.5+j/n)*(f.L-.178);
    const color=noise(j+floor*10)<.2?0x918976:0xb8b8b0;
    f.box(u,y+.5,.767,.137,1.016,1.54,color,small);
    f.box(u,y+pitch-.30,.806,.177,.353,1.767,color,'concrete');
    f.box(u,y+pitch-.455,1.676,.17,.08,.063,0x68533f,'rust');
    if(!j||j===n)continue;
    f.box(u,y+pitch/2,.326,.146,pitch,.68,color,small);
    f.box(u,y+1.79,1.295,.034,1.625,.05,steel,'metal');
    f.box(u,y+2.617,.798,.046,.048,1.05,old,'metal');
   }
  }
  f.box(0,level+4*pitch-.093,.857,f.L+.113,.19,1.79,0xc0c1ba,'concrete');
  f.box(0,level+4*pitch+.015,1.713,f.L+.173,.042,.101,0x57534d,'metal');
 }
 function portico(f,base,pitch,linkDepth){
  const span=16.38,mid=f.L/2-span/2,end=linkDepth-.12,H=base+pitch-.3;
  // The pergola-like beam at the entrance in the gallery is a continuous,
  // solid canopy on square posts. An open route remains between the posts.
  f.box(mid,H-.082,end/2,span,.17,end,0xbab9ad,'concrete');
  f.box(mid,H+.023,end/2,span,.044,end,0x635c51,'metal');
  for(const u of [mid-span/2+.088,mid+span/2-.088])f.box(u,H+.327,end/2,.18,.785,end,0xbcbbb0,'concrete');
  f.box(mid,H+.338,end-.108,span,.932,.232,0xc7c5b9,'concrete');
  f.box(mid,H+.823,end-.091,span+.115,.062,.28,0x8e8d86,'metal');
  f.rod(mid+6.53,H+.327,end-.13,mid+6.53,H+.285,end+.312,.091,0x716b62,'metal',10);
  f.rod(mid+6.53,H+.285,end+.312,mid+6.53,H+.284,end+.324,.068,0x2a251f,'dark',10);
  for(const d of [end-.45,3.88]){
   for(const s of [-1,0,1]){
    const u=mid+(span/2-.356)*s;
    f.box(u,(H-1.42)/2,d,.348,H+1.42,.368,0xbdc0b9,'concrete');
    f.box(u,H-.277,d,.424,.273,.507,0xa5aaa0,'concrete');
    f.box(u,.171,d,.486,.64,.501,0x817e70,'stone');
    f.block(u,d,.486,.501);
   }
   f.box(mid,H-.207,d,span-.131,.214,.33,0x9c9b8e,'concrete');
  }
  for(const u of [mid-span/2+.356,mid,mid+span/2-.356]){
   f.box(u,H-.318,end/2,.278,.303,end,0xb3b4ab,'concrete');
  }
  f.box(mid,(base-1.56)/2,.994,span,base+1.56,2,0xa5a394,'concrete');
  f.block(mid,1,span,2);
  stairs(f,mid-2.95,2,6.51,base);
  for(let j=0;j<39;j++){
   const k=121+j*61;
   f.box(mid+(noise(k)-.5)*(span-.3),base+.027,.15+noise(k+8)*1.62,.08+noise(k+3)*.297,.043,.095,0x82735c,'stone',noise(k+7)*4.2);
  }
  // Low retaining bench beside the opening. Leave a gap towards the steps.
  f.box(mid+4.25,-.375,end-.398,7.61,1.572,.785,0xaaa593,'concrete');
  f.block(mid+4.25,end-.398,7.61,.785);
 }
 function roofVents(f,roof){
  for(const [x,z,width,depth] of [[-19.31,-8.6,1.8,1.52],[-14,-9.6,1.76,1.25],[-7.43,-8.6,1.61,1.54],[.23,-8.6,2.77,1.56],[6.79,-9.64,1.98,1.26]]){
   f.box(x,roof-.303,z,width+.2,.247,depth+.22,0x918e85,'metal');
   for(let row=0;row<5;row++){
    f.box(x,roof-.163+.078*row,z,width,.073,depth,row%2?0xb39767:0xc2a96c,'stone');
   }
   f.box(x,roof+.248,z,width+.28,.068,depth+.28,0x878479,'concrete');
   for(const d of [-1,1]){
    f.rod(x+d*(width/2+.41),roof-.465,z,x+d*(width/2+.41),roof+.121,z,.073,steel,'rust',8);
   }
  }
  f.box(18.20,roof+.443,-7.41,9.81,1.88,5.87,white,small);
  f.box(18.20,roof+1.42,-7.41,9.97,.112,6.13,0x6e6c63,'metal');
 }
 function solnechny(w,a){
  const base=.899,pitch=3.176,top=base+4*pitch,roof=top+.657;
  const low=base+2*pitch,lowerRoof=low+.502;
  const front=frame(w,a,13);
  for(let i=0;i<14;i++){
   const f=i===13?front:frame(w,a,i);
   const main=i>=11,levels=main?4:2;
   footing(f,base);
   for(let j=0;j<levels;j++){
    const y=base+j*pitch,slots=[];
    const put=(x,width,b,h,kind)=>{
     slots.push({x,w:width,b:y+b,h,kind,k:i*1000+j*101+slots.length+75});
    };
    if(i===13&&j){
      for(let m=0;m<16;m++)put(((m+.5)/16-.5)*f.L,2.57,.087,2.584,'suite');
    }else if(i===13){
      for(let m=0;m<8;m++){
       const x=((m+.5)/8-.5)*f.L;
       if(m>4)put(x,f.L/8-.472,.044,2.825,'lobby');
       else put(x,f.L/8-.476,.641,2.13,'band');
      }
    }else if(i===12){
      for(const x of [-4.94,4.87])put(x,1.56,.853,1.678,'band');
    }else if(i===11){
      for(let m=0;m<15;m++)put(((m+.5)/15-.5)*f.L,1.947,.819,1.757,'band');
    }else if(i===3||i===4||i===5||i===1){
      const n=i===1?2:Math.round(f.L/4.15);
      for(let m=0;m<n;m++)put(((m+.5)/n-.5)*f.L,f.L/n-.527,j?.384:.673,j?2.385:2.144,'band');
    }else if(i===0&&!j){
      for(const x of [-2.081,2.065])put(x,3.48,.312,2.397,'band');
    }else if(f.L>6.7){
      const n=Math.floor(f.L/3.27);
      for(let m=0;m<n;m++)put(((m+.5)/n-.5)*f.L,1.715,.857,1.72,'band');
    }
    course(f,y,pitch,slots,small);
   }
   cornice(f,main?top:low,main?roof:lowerRoof,small);
  }
  // Two complementary rings share exactly one segment, 0--11. Close the
  // exposed upper gable above the two-storey wing before adding the roofs.
  const gable=frame(w,{points:[a.points[0],a.points[11]]},0);
  course(gable,low,top-low,[],small);
  cornice(gable,top,roof,small);
  w.parcel([a.points[0],...a.points.slice(11)],roof-.478,'road',0x776e63,4.1);
  w.parcel(a.points.slice(0,12),lowerRoof-.337,'road',0x777772,4.1);
  loggias(front,base,pitch);
  portico(front,base,pitch,frame(w,a,0).L);
  roofVents(front,roof);
 }
 function cross(f,a,z,b,v,y){
  const c=0xc6c7b9;
  for(const yy of [y+.121,y+.912])f.rod(a,yy,z,b,yy,v,.032,c,'metal',7);
  f.rod(a,y+.116,z,b,y+.915,v,.019,c,'metal',6);
  f.rod(a,y+.915,z,b,y+.116,v,.019,c,'metal',6);
  f.rod(a,y-.006,z,a,y+.944,z,.032,c,'metal',7);
  f.rod(b,y-.006,v,b,y+.944,v,.032,c,'metal',7);
 }
 function balcony(f,side,y){
  const start=side*(f.L/2-.116),end=start-side*5.271,z=1.722;
  f.box((start+end)/2,y-.127,z/2,5.364,.247,z+.08,0xb9bdb6,'concrete');
  f.box((start+end)/2,y-.218,z,5.374,.065,.102,0x776b5e,'metal');
  for(const x of [start,end]){
   for(let j=0;j<2;j++)cross(f,x,j*z/2,x,(j+1)*z/2,y);
   f.box(x,y-.381,.527,.19,.207,1.127,0x939187,'concrete');
  }
  for(let j=0;j<5;j++)cross(f,start+(end-start)*j/5,z,start+(end-start)*(j+1)/5,z,y);
 }
 function trellis(f,base,pitch){
  const mid=-.405,wid=6.362,d=3.48,y=base+pitch-.106;
  f.box(mid,y-.071,d/2,wid,.149,d,0xcacbc1,'concrete');
  f.box(mid,y+.025,d/2,wid+.12,.057,d+.08,0x757163,'metal');
  for(let j=0;j<13;j++){
   const u=mid+(j-6)*.505;
   f.box(u,y-.163,d/2+.154,.087,.134,d+.317,0xbfb8a4,'wood');
  }
  for(const x of [mid-2.38,mid+1.151]){
   f.rod(x,base-.034,d-.285,x,y-.118,d-.285,.126,0xdddccd,'concrete',12);
   f.box(x,base+.077,d-.285,.356,.226,.389,0xaaa999,'stone');
   f.rod(x,y-.251,d-.285,x,y-.122,d-.285,.197,0xb9b9ae,'concrete',12);
  }
  f.box(mid,(base-1.355)/2,d/2,wid-.29,base+1.355,d,0xa4a496,'stone');
  f.block(mid,d/2,wid-.29,d);
  stairs(f,mid,d,3.389,base);
  // Slim climbing frame in front of the blind panel to the left of the door.
  for(let j=0;j<6;j++){
   const u=-5.78+j*.319;
   f.rod(u,-.19,1.162,u+.308,base+pitch+.974,.208,.016,steel,'rust',5);
  }
  for(let j=1;j<=7;j++){
   const t=j/7;
   f.rod(-5.78+.308*t,t*(base+pitch+.974),1.162-.954*t,-4.18+.308*t,t*(base+pitch+.974),1.162-.954*t,.014,steel,'metal',5);
  }
 }
 function swallow(w,a){
  // The archival street photograph shows two tiers, not the four levels
  // currently tagged in OSM. Keep this local to the model, not the map.
  const base=.938,pitch=3.597,top=base+2*pitch,roof=top+.618;
  for(let i=0;i<4;i++){
   const f=frame(w,a,i);
   footing(f,base);
   for(let j=0;j<2;j++){
    const y=base+j*pitch,slots=[];
    const put=(r,width=2.49,door=false)=>{
      slots.push({x:(r-.5)*f.L,b:y+(door?.049:.901),w:width,h:door?2.656:1.617,kind:door?'door':'hotel',k:9871+i*113+j*31+slots.length});
    };
    if(i===0){
     // Outer corners 132 and 586 on an 840 px reference reproduction.
     for(const px of j?[172,282,362,443,526]:[172,443,526])put((px-132)/454,px===172?2.311:2.495);
     if(!j)put((350-132)/454,1.966,true);
    }else if(i===2){
     for(const t of [.108,.288,.471,.684,.891])put(t,2.235);
    }else{
     const at=r=>i===1?r:1-r;
     if(j)put(at(.211),1.916,true);else put(at(.211),2.217);
     put(at(.683),2.17);
    }
    course(f,y,pitch,slots,large);
   }
   cornice(f,top,roof,large);
   for(let row=0;row<3;row++)f.box(0,roof-.197-row*.132,.002,f.L+.054,.065,.116,0xb7bbb4,'concrete');
   if(i===1||i===3)balcony(f,i===1?-1:1,base+pitch);
   if(i===0){
    trellis(f,base,pitch);
    f.box(2.612,roof-.035,-5.412,.722,.744,1.101,0xbfbdb1,'stone');
    f.box(2.612,roof+.37,-5.412,.898,.095,1.272,old,'metal');
    f.rod(-.168,roof-.372,-4.82,-.157,roof+3.839,-4.83,.026,steel,'metal',7);
   }
  }
  w.parcel(a.points,roof-.365,'road',0x77766c,3.82);
 }
 // Sidewalk slabs follow the actual terrain. Paving is not a collider.
 function apron(w,x1,x2,z1,z2){
  const path=[[x1,z1],[x1,z2],[x2,z2],[x2,z1]];
  w.field.register(path,'paving');
  const cols=Math.ceil((x2-x1)/2.19),rows=Math.ceil((z2-z1)/2.04);
  const sx=(x2-x1)/cols,sz=(z2-z1)/rows;
  for(let u=0;u<cols;u++)for(let v=0;v<rows;v++){
   const x=x1+(u+.5)*sx,z=z1+(v+.5)*sz;
   if(noise(u*145+v*113+53)<.081)continue;
   w.parcel(Zone.rect(x,z,sx-.033,sz-.027),.035,'road',noise(x+z)>.32?0xb5b3aa:0x9a9585,3.84);
  }
 }
 function gate(w){
  const f=w.builder(1071.93,-138.56,.073);
  const grey=0x9b9a91;
  for(const u of [-1.77,0]){
   f.box(u,.728,0,.389,2.21,.439,grey,'concrete');
   f.box(u,1.846,0,.401,.053,.472,0x767466,'stone');
   f.block(u,0,.407,.457);
  }
  const u=-.888,c=0x804d37;
  for(const x of [-1.546,-.236])f.box(x,.967,0,.064,1.661,.069,c,'rust');
  for(const y of [.143,.493,.736,1.797])f.box(u,y,.006,1.362,.066,.059,c,'rust');
  f.box(u,.328,0,1.274,.333,.028,c,'rust');
  f.block(u,0,1.372,.076);
  for(let i=0;i<10;i++)f.rod(-1.463+i*.126,.509,0,-1.463+i*.126,1.793,0,.0056,steel,'rust',5);
  for(let j=1;j<10;j++)f.rod(-1.515,.504+j*.127,0,-.254,.504+j*.127,0,.0054,steel,'rust',5);
  for(let j=0;j<5;j++){
   const x=-1.87-(j+.5)*3.467;
   f.box(x,.001,0,3.455,.673,.286,grey,'concrete');
   f.box(x,.361,0,3.461,.082,.351,0x88867a,'stone');
   f.box(x-1.697,.68,0,.157,1.824,.224,0x777669,'concrete');
   f.block(x,0,3.474,.351);
  }
  // Pipe in the verge: actual circular edge, annular end and recessed bore.
  const p=w.builder(1065.22,-135.97,-.162);
  for(let j=0;j<22;j++){
   const t=(j+.5)*2*Math.PI/22,dy=Math.cos(t),dz=Math.sin(t);
   p.box(0,.285+.265*dy,.265*dz,8.514,.026,.079,0x96513c,'rust',0,t);
   p.box(3.96,.285+.246*dy,.246*dz,.601,.015,.077,0x4c3025,'metal',0,t);
  }
  p.rod(3.604,.285,0,3.615,.285,0,.251,0x211d16,'dark',22);
  p.block(0,0,8.54,.552);
 }
 function gardenFence(w){
  const f=w.builder(988.18,-162.63,.036),whitewash=0xb4b6ad;
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
     const x=side*(1.533+i*3.693);
     f.box(x,.598,0,.168,1.623,.187,whitewash,'concrete');
     f.block(x,0,.181,.212);
     if(i===3)continue;
     const m=x+side*1.846;
     f.block(m,0,3.726,.064);
     for(const y of [.095,1.34])f.box(m,y,0,3.571,.056,.059,0x998e7c,'metal');
     for(let j=0;j<23;j++){
       if((j+5*i)%19===1)continue;
       f.rod(m-1.676+j*.15,.105,0,m-1.676+j*.15,1.323,0,.0063,steel,'rust',5);
     }
    }
  }
 }
 function thicket(w,id){
  const f=w.builder(),trees=id===SUN?[
   [1040.7,-148.2,12.4],[1043.8,-151.4,11.3],[1047.6,-146.5,9.3],[1053.8,-147.1,14.7],
   [1058.1,-152.1,12.9],[1065.7,-150.7,14.3],[1066.9,-149.5,9.2],[1063.7,-149.8,11.8],
   [1072.6,-145.1,9.3],[1076.9,-141.7,11.7],[1087.4,-142.4,13.2],[1084.8,-144.9,8.3],
   [1095.7,-139.8,12.1],[1106.4,-142.1,13.2],[1114.6,-143.8,8.4],[1124.7,-158.3,9.7],
   [1056.3,-184.1,13.7],[1076.2,-185.7,12.1],[1104.6,-190.5,9.6],[1032.1,-171.3,13.1]
  ]:[
   [977.3,-167.6,10.3],[981.8,-164.6,11.7],[998.7,-168.7,12.5],[1004.1,-171.5,8.3],
   [976.1,-191.4,9.2],[983.6,-193.6,12.6],[996.2,-194.5,10.1],[1006.1,-185.3,12.4]
  ];
  for(let j=0;j<trees.length;j++){
    const [x,z,h]=trees[j];
    if(!w.field.free(x,z,.58)||w.field.ground(x,z)!=='soil')continue;
    w.trees.push({x,z,h,type:[1,0,0,1,2][j%5],variant:j%3,yaw:noise(x+z)*6.283,shade:.77+noise(j+31)*.2});
    f.block(x,z,h*.016,h*.016);f.plane(x,.081,z,h*.32,h*.32,0x969184,'contact',0,-Math.PI/2);
    for(let s=0;s<8;s++){
     const k=j*47+s*13+1,dx=noise(k+2)-.5,dz=noise(k+4)-.5,height=.38+noise(k)*1.7;
     const px=x+dx*2.7,pz=z+dz*2.1,X=px+noise(k+8)-.5,Z=pz+noise(k+10)-.5;
     f.rod(px,-.025,pz,X,height,Z,.009+noise(k+7)*.013,0x635540,'wood',5);
     f.rod((px+X)*.5,height*.5,(pz+Z)*.5,px+dz,height*.84,pz-dx,.008,0x554634,'wood',4);
    }
  }
 }
 window.buildSolnechny=(w,a)=>{
  if(a.id!==SUN&&a.id!==SWALLOW)return false;
  finishes(w);
  (w.sanatoriumBounds??=[]).push(Zone.bounds(a.points));
  w.field.register(a.points,'wall',a.holes);
  const local=Object.create(w),floor=Math.max(...a.points.map(([x,z])=>w.field.groundY(x,z)));
  local.datum=w.field.elevation?floor-(a.id===SUN?.658:.034):0;
  local.originalField=w.field;
  local.field=Object.create(w.field);
  local.field.groundY=()=>local.datum;
  if(a.id===SUN){
    solnechny(local,a);
    apron(w,1073.3,1080.1,-157,-118.5);gate(w);
  }else{
    swallow(local,a);
    apron(w,986.78,989.71,-171,-149.9);gardenFence(w);
  }
  thicket(w,a.id);
  return true;
 };
})();

