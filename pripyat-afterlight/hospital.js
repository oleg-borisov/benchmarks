/* МСЧ-126: main ward, glazed porch, street wing and its low link only.
 * See HOSPITAL.md for the photographic evidence and inferred dimensions.
 * All openings, glazing, lintels, steps and roof letters are 3-D primitives.
 */
(() => {
 'use strict';
 const ids = {w776890387:'main', w783440881:'porch', w776620977:'wing', w776620976:'link'};
 const tile='hospitalCeramic', glass='vitre', cream=0xe1c7b1, cool=0xd6d2c8;
 const iron=0x5c5952, trim=0x88877b, edge=0x87857c, base=0x48443e;
 const bands=[0xb0b1a7,0xa99c87,0x838579,0xc0bead,0x889294];
 const rand=i=>{const x=Math.sin(i*179.41+72.607)*49871.234;return x-Math.floor(x)};
 // A single continuous ceramic grid across fragmented spandrels. Existing
 // stone/normal maps supply mottling, not a photograph of the building.
 function ceramic(w){
   if(w.materials[tile]) return;
   const source=w.materials.schoolPanel, mat=source.clone();
   mat.roughness=.74;
   mat.customProgramCacheKey=()=> 'hospital-ceramic-v1';
   mat.onBeforeCompile=shader=>{
     shader.vertexShader='varying vec3 wardPoint;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
       #include <uv_vertex>
       wardPoint=(instanceMatrix*vec4(position,1.)).xyz;
       vMapUv=vec2(wardPoint.x+wardPoint.z,wardPoint.y)*.285;
       vNormalMapUv=vMapUv;`);
     shader.fragmentShader='varying vec3 wardPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
       vec2 p=vec2(wardPoint.x+wardPoint.z,wardPoint.y);
       vec2 uvWard=p/vec2(.181,.206);
       vec2 cell=floor(uvWard);
       float variant=fract(sin(dot(mod(cell,4096.),vec2(11.13,71.79)))*486.19);
       vec2 fw=max(fwidth(uvWard),vec2(.0001));
       vec2 ds=abs(fract(uvWard)-.5);
       vec2 grout=smoothstep(.472-fw*.42,.495+fw*.42,ds);
       float visibility=1.-smoothstep(.19,.62,max(fw.x,fw.y));
       float pattern=mix(1.,(.94+variant*.12)*(1.-max(grout.x,grout.y)*.35),visibility);
       vec3 grain=texture2D(map,vMapUv).rgb;
       float streak=texture2D(map,p*vec2(.85,.036)).g;
       float stain=texture2D(map,p*vec2(.062,.12)).g;
       float grime=1.-.24*smoothstep(.15,.295,.22-grain.g*.56+streak*.32);
       vec3 face=diffuseColor.rgb*pattern*grime*clamp(.81+.55*grain.g+.23*stain,.69,1.05);
       diffuseColor.rgb=mix(face,vec3(.195,.145,.105)*(.77+grain.g),smoothstep(.343,.43,stain+.10*streak));`);
   };
   w.materials[tile]=mat;
 }
 // Hinge and transom geometry is asymmetric. A missing pane reveals a
 // shadowed recess, never a texture or an invented ward interior.
 function sash(f,x,y,width,height,key){
   const shade=bands[Math.floor(rand(key+4)*bands.length)], d=-.18;
   const s=width*.5,h=height*.5,left=x-s,right=x+s, bot=y-h,top=y+h;
   f.box(x,y,-.55,width+.09,height+.05,.14,0x383a34,'dark');
   f.box(x,bot-.045,-.065,width+.095,.085,.38,0x878478,'metal',0,.025);
   const inner=rand(key+9)<.58?.30:.70;
   const cut=left+width*inner,trans=top-height*(.235+.035*rand(key));
   for(const u of [left+.027,cut,right-.027])
     f.box(u,y,d,.055,height,.072,shade,'metal');
   f.box(x,top-.028,d,width,.056,.075,shade,'metal');
   f.box(x,bot+.028,d,width,.056,.075,shade,'metal');
   const [a,b]=inner<.5?[cut,right]:[left,cut];
   // In a few damaged openings the bottom rail has sagged off line.
   if(rand(key+9.1)<.115)f.box((a+b)*.5,bot+.20,d+.06,(b-a)*.96,.053,.069,iron,'wood',0,0,.24);
   f.box((a+b)*.5,trans,d,b-a,.055,.070,shade,'metal');
   const lite=(x0,x1,y0,y1,k)=>{
      const state=rand(key*3+13*k);
      if(state<.24) return;
      const X=(x0+x1)/2,Y=(y0+y1)/2;
      if(state>.945&&k===1){
        f.plane(X,top-.156,d-.02,x1-x0-.048,.21,0xffffff,glass);
        return;
      }
      f.plane(X,Y,d-.03,x1-x0-.042,y1-y0-.036,0xffffff,glass);
   };
   lite(inner<.5?left:cut,inner<.5?cut:right,bot,top,0);
   lite(a,b,trans,top,1);
   lite(a,b,bot,trans,2);
 }
 function edgeFrame(w,a,i){
   const p=a.points[i],q=a.points[(i+1)%a.points.length];
   const dx=q[0]-p[0],dz=q[1]-p[1],L=Math.hypot(dx,dz);
   return [w.builder((p[0]+q[0])/2,(p[1]+q[1])/2,Math.atan2(-dz,dx)),L];
 }
 function frontSteps(f,x,width,num,dy){
   for(let j=0;j<num;j++){
     const y=(num-j)*dy;
     f.box(x,y*.5-.065,.37+j*.348,width+.045*j,y+.13,.349,j%2?0xa9a89a:0xb5b0a4,'concrete');
     f.box(x,y-.05,.562+j*.348,width+.05*j,.079,.065,0x8e8d80,'stone');
   }
 }
 function doorstep(f,x){
   frontSteps(f,x,3.56,6,.169);
   for(const side of [-1,1]){
     f.box(x+side*1.73,.63,1.15,.22,1.33,2.4,0x998e7c,'brick');
     f.box(x+side*1.73,1.335,1.15,.264,.09,2.5,0xa59c8d,'concrete');
   }
   f.box(x,2.13,-.30,1.74,2.28,.17,0x2f302b,'dark');
   f.box(x-.51,2.11,-.155,.73,2.18,.076,0x91998a,'wood',.12);
   f.box(x,3.45,.50,2.58,.15,1.39,0x9f9e91,'concrete');
   f.box(x,3.39,1.185,2.6,.083,.045,0x766659,'rust');
   f.block(x,1.04,3.56,2.52);
 }
 function run(n,start,step){return Array.from({length:n},(_,i)=>start+i*step)}
 function facade(f,L,opts){
   const {count,positions,seed,tint,porch,door,short,width=1.79,vents=[]}=opts;
   const pitch=3.28,H=1.02+count*pitch+2.01;
   const bands=(lo,hi,z=-.17,depth=.34,shade=tint,mat=tile)=>{
     if(hi>lo)f.box(0,(lo+hi)/2,z,L+.018,hi-lo,depth,shade,mat);
   };
   const fill=(a,b,y0,y1)=>{
     if(b-a>.002)f.box((a+b)/2,(y0+y1)/2,-.17,b-a,y1-y0,.34,tint,tile);
   };
   bands(-2.85,.54,-.205,.46,base,'stone');
   bands(.54,.65,-.13,.34,0x969185,'concrete');
   for(let floor=0;floor<count;floor++){
     const y=1.02+floor*pitch,lo=y+.84,hi=y+2.59;
     const row=positions.filter(u=>!(floor===0&&porch&&Math.abs(u)<17.65));
     if(floor===0&&door){
       const x=door.x,W=1.78;
       fill(-L/2,x-W/2,.65,y+pitch);fill(x+W/2,L/2,.65,y+pitch);
       fill(x-W/2,x+W/2,3.29,y+pitch);
       doorstep(f,x);
       continue;
     }
     const streetDoor=(x)=>floor===0&&opts.entries?.includes(x);
     if(!floor&&opts.entries){
       let l=-L*.5;
       for(const x of opts.entries){
         fill(l,x-width/2,.65,lo); l=x+width/2;
       }
       fill(l,L*.5,.65,lo);
     }else bands(floor===0?.65:y,lo);
     bands(hi,y+pitch);
     let last=-L/2;
     for(let j=0;j<row.length;j++){
       const x=row[j],p=x-width/2;
       fill(last,p,lo,hi);
       if(streetDoor(x)){
         f.box(x,2.24,-.34,width,2.94,.09,0x302d28,'dark');
         for(const sign of [-1,1]){
            f.box(x+sign*(width/2-.043),2.27,-.11,.086,2.55,.14,0x878478,'metal');
            f.box(x+sign*.435,1.252,-.14,.795,.5,.093,0x68594d,'wood');
         }
         f.box(x,2.99,-.124,width,.066,.12,0x938e7c,'metal');
         f.plane(x,3.292,-.14,width-.112,.53,0xffffff,glass);
         frontSteps(f,x,3.26,6,.17);
         f.block(x,1.12,3.32,2.45);
       }else sash(f,x,(lo+hi)/2,width,hi-lo,seed+j*151+71*floor);
       last=p+width;
     }
     fill(last,L/2,lo,hi);
   }
   const crown=1.02+count*pitch;
   bands(crown,H);bands(H,H+.11,-.145,.43,0x666257,'metal');
   for(const x of vents){
     f.box(x,crown+.65,.014,.84,.454,.047,0x343936,'dark');
     f.box(x,crown+.887,.04,.90,.062,.11,0x5a5c50,'metal');
     for(let j=0;j<3;j++)f.box(x,crown+.51+j*.107,.054,.805,.025,.02,trim,'metal');
   }
   if(!short){
     for(let x=-L/2+1.04;x<L/2-.65;x+=1.38+rand(x)*5.11){
       const h=.085+.33*rand(6*x);
       f.box(x,H-h/2,.014,.13+rand(x+1)*.52,h,.032,0x846e59,'exposed');
     }
   }
 }
 function flake(f,x,y,rows){
   for(let j=0;j<rows.length;j++){
     const [a,b]=rows[j],u=x+(a+b)*.5*.181;
     f.box(u,y+j*.206,.013,(b-a)*.181,.205,.034,0x988772,'exposed');
     if(j%3===0)f.box(x+a*.181-.056,y+j*.206,.033,.116,.19,.037,0xbfb5a4,'concrete',0,0,.052);
   }
 }
 function main(w,a){
   // The jog at the NW corner is present both in the old B&W photo and
   // the six-point OSM ring. Leave it intact; a single AABB loses ~2 m.
   for(let i=0;i<6;i++){
      const [f,L]=edgeFrame(w,a,i);
      const opts={count:5,positions:[],seed:831+i*91,tint:cream};
      if(i===4){
        opts.positions=[...run(14,1.65,3),45.55,48.05,52.20,...run(13,59.7,3)].map(x=>x-L/2);
        opts.vents=run(10,6.7-L/2,9.42);
        opts.porch=true;
        flake(f,11.72,14.31,[[1,8],[1,8],[1,8],[2,8],[3,8],[3,8],[3,8],[4,9],[4,9],[4,9],[4,9],[4,9],[4,9],[4,9],[3,12],[4,10]]);
        flake(f,-14,18.86,[[-5,7],[-7,7],[-8,10]]);
      }else if(i===0){
        opts.positions=run(32,-46.5,3);
        opts.vents=run(10,-43.1,9.43);
      }else if(i===1||i===5){
        opts.positions=[0]; opts.short=true;
        if(i===1)opts.door={x:0};
      }else if(i===2){
        opts.positions=[-1.10];opts.width=1.43;opts.vents=[-1.10];
      }
      facade(f,L,opts);
   }
   w.parcel(a.points,19.36,'road',0x969185,4);
 }
 function vestibule(w,a){
   const [f,L]=edgeFrame(w,a,0);
   const W=(L-.54)/7, line=4.78;
   // Flat-roofed glazed entry vestibule, not a shop window pasted to the wall.
   f.box(0,.402,-2.62,L,1.16,5.50,0xaaa18c,'concrete');
   f.box(0,line,-2.25,L+.32,.37,5.88,0xb1a692,'concrete');
   f.box(0,line+.265,-2.28,L+.39,.17,6.01,0x767269,'metal');
   f.box(0,4.492,.47,L+.22,.22,.46,0x918678,'exposed');
   f.box(0,4.292,.63,L+.26,.215,.21,0xc0ad95,'concrete');
   f.box(0,4.965,.74,L+.47,.08,.113,0x65594d,'rust');
   for(let j=0;j<8;j++){
     const u=(j-3.5)*W;
     f.box(u,2.79,-.08,.44,3.65,.42,cream,tile);
     f.box(u,1.09,-.075,.46,.32,.48,0x887f73,'stone');
   }
   for(const edge of [-1,1])f.box(edge*(L/2-.13),2.7,-2.54,.26,3.74,5.14,cream,tile);
   for(let j=0;j<7;j++){
     const u=(j-3)*W;
     f.box(u,2.8,-1.87,W,3.76,.14,0x282724,'dark');
     const door=j===1||j===5;
     const width=(W-.42)/4;
     if(!door)f.box(u,1.21,-.19,W-.41,.46,.26,cream,tile);
     for(let k=0;k<4;k++){
       const X=u+(k-1.5)*width;
       const lo=door?1.00:1.43;
       const post=door?0xba7745:0x776b5e, mat=door?'wood':'rust';
       f.box(X-width/2,(lo+4.43)/2,-.25,door?.105:.045,4.43-lo,.116,post,mat);
       f.box(X,3.28,-.25,width,.066,.094,post,mat);
       if(door){
         f.box(X,1.24,-.25,width,.455,.115,0x935939,'wood');
         f.box(X,1.445,-.165,width,.048,.045,0xb17b53,'wood');
         f.box(X+width*.343,2.00,-.158,.032,.29,.05,0x92846c,'metal');
       }
       if(rand(j*19+k+9)>.24 && !(door&&k===1)){
         f.plane(X,2.36,-.255,width-.057,1.77,0xffffff,glass);
       }else if(!door&&k%2===0){
         f.box(X,1.53,-.196,width-.065,.166,.027,0x797771,'metal',0,0,-.076);
       }
       if(rand(j*19+k+21)>.2)f.plane(X,3.85,-.252,width-.04,1.067,0xffffff,glass);
     }
     if(door){
       frontSteps(f,u,5.43,6,.165);f.block(u,1.08,5.51,2.30);
       const path=Zone.rect(580.64,-66.37+u,10.8,5.7);
       w.field.register(path,'paving');w.parcel(path,.061,'paving',0xc2bdb2,3.72);
     }
   }
   // Leaf-filled, chipped nosings; coarse masonry exposed under the cap.
   for(const pivot of [-2*W,2*W]){
     for(let j=0;j<39;j++){
       const step=Math.floor(6*rand(310+j)),xx=pivot+(rand(j+20)-.5)*5.35;
       const zz=.37+step*.348+rand(701+j)*.241-.11;
       f.box(xx,(6-step)*.165+.022,zz,.07+.21*rand(j+179),.03,.04+.15*rand(j+147),j%3===0?0x878071:0x544d37,j%3===0?'concrete':'stone',rand(j)*3.1,.10);
     }
   }
   for(let i=0;i<42;i++){
     const x=-L*.463+rand(i+9)*L*.936;
     f.box(x,4.623+rand(i+78)*.19,.706,.087+rand(i+7)*.365,.053,.032,0x705543,'exposed');
   }
 }
 // Welded rooftop lettering visible on the low, roadside four-storey block.
 // Stroke centerlines are drawn in our own local coordinates, no typeface data.
 function letters(f){
   const shapes={
    'З':'08 2A 7A A8 97 55 95 A2 70 20 02|45 65',
    'Д':'00 03 22 3A 9A 92 A2 A0|12 92',
    'О':'20 80 A2 A8 8A 2A 08 02 20', 'Р':'00 0A 8A A8 A6 84 04',
    'В':'00 0A 8A A8 A7 85 05|85 A3 A2 80 00',
    'Я':'00 54|A0 AA 3A 18 16 34 A4',
    'Н':'00 0A|A0 AA|05 A5','А':'00 5A A0|23 83',
    'У':'0A 54 21 00|AA 54','Б':'AA 0A 00 80 A2 A4 86 06',
    'Г':'00 0A AA','Т':'0A AA|5A 50','С':'A8 8A 2A 08 02 20 80 A2',
    'К':'00 0A|05 35 AA|35 A0','Ї':'20 80|50 58|28 88|2A 29|8A 89',
    'И':'00 0A|00 AA A0', '’':'49 5B 6B 59','–':'15 95'
   };
   const line='ЗДОРОВ’Я НАРОДУ – БАГАТСТВО КРАЇНИ',dx=1.283;
   const h=16.48,D=-.55; const paint=0xb8bab5;
   for(let j=0;j<line.length;j++){
     const glyph=shapes[line[j]];if(!glyph)continue;
     const x=(j-(line.length-1)/2)*dx;
     f.box(x,h+.56,D-.11,.037,1.34,.039,iron,'rust');
     f.rod(x,h+.79,D-.122,x,h-.1,D-1.06,.023,iron,'rust',5);
     for(const stroke of glyph.split('|')){
       const points=stroke.split(' ').map(str=>[(parseInt(str[0],16)-5)*.084,parseInt(str[1],16)*.103]);
       for(let n=1;n<points.length;n++){
         const [u,v]=points[n-1],[a,b]=points[n];
         f.box(x+(u+a)/2,h+.14+(v+b)/2,D,Math.hypot(a-u,b-v)+.048,.153,.075,paint,'metal',0,0,Math.atan2(b-v,a-u));
       }
     }
   }
   for(const y of [.22,.88])f.box(0,h+y,D-.12,line.length*dx,.048,.07,0x68675f,'metal');
 }
 function wing(w,a){
   for(let i=0;i<4;i++){
     const [f,L]=edgeFrame(w,a,i);
     const opts={count:4,positions:[],seed:912+i*452,tint:cool};
     if(i===0||i===2){
       opts.positions=run(18,-27.625,3.25);
       opts.vents=run(5,-23.32,11.67);
       if(i===0){
         opts.entries=[-14.625,8.125];
         for(const x of opts.entries){
           f.box(x,3.744,.57,3.73,.15,1.63,0xbdb9ae,'concrete');
           f.box(x,3.804,1.386,3.8,.07,.07,iron,'metal');
         }
         flake(f,18.42,11.79,[[0,4],[-1,4],[-2,5],[-3,5],[-2,6]]);
         letters(f);
       }
     }else{
       opts.positions=[-.81];opts.short=true;
       if(i===1)opts.door={x:-.81};
     }
     facade(f,L,opts);
   }
   w.parcel(a.points,16.09,'road',0x89857a,4);
 }
 function link(w,a){
   for(let i=0;i<4;i++){
     const [f,L]=edgeFrame(w,a,i);
     if(L<4)continue;
     f.box(0,.78,-.127,L,1.7,.254,0xb9b0a4,'concrete');
     f.box(0,3.4,-.127,L,.57,.254,cool,tile);
     f.box(0,2.36,-.39,L,1.58,.09,0x242421,'dark');
     for(let n=0;n<12;n++){
       const x=(n-5.5)*L/12;
       f.box(x,2.35,-.10,.072,1.58,.09,iron,'metal');
       if(n%4!==1)f.plane(x+L/24,2.35,-.158,L/12-.054,1.51,0xffffff,glass);
     }
   }
   w.parcel(a.points,3.68,'road',0x858073,4);
 }
 // Photographs show saplings between the path, doors and roadside. The
 // exact stems are illustrative; re-use the scene's instanced 3-D tree LODs.
 function forecourt(w){
   const b=w.builder(0,0,0);
   const layout=[
     [583,-63,12.7],[583.5,-63.7,10.6],[580.1,-68,14.8],[584,-87,12.1],
     [578.9,-80.6,8.4],[580.3,-53,7.1],[583.3,-50.6,12.4],[578,-95.7,14.4],
     [581.8,-98.6,7.1],[577,-41.8,11.4],[583.3,-33.5,14.7],
     [556,-21.5,13.8],[550.7,-19,16],[554,-16.3,9.3],[552,-7.3,13.1],
     [551,-6.8,9.8],[547,-1.7,13.6],[556,5.3,9],[553,17.4,16],[550,24.2,12.1],[551.6,28,12.9]
   ];
   for(let j=0;j<layout.length;j++){
     const [x,z,h]=layout[j];
     w.trees.push({x,z,h,type:j%3===0?1:0,variant:j%3,yaw:rand(j+361)*6.283,shade:.79+rand(j+48)*.17});
     b.block(x,z,h*.017,h*.017);b.plane(x,.099,z,h*.31,h*.31,0xb0aaa2,'contact',0,-Math.PI/2);
   }
   // Tangled stems without all-year opaque leaf cards.
   for(let j=0;j<17;j++){
     const side=j%2?1:-1,z=-56.3+side*(3.25+rand(j+30)*3.1)-(j%3===0?19.9:0),x=586-rand(j+432)*2.1;
     for(let k=0;k<6;k++){
        const key=j*7+k,h=.63+1.68*rand(key+510),sx=x+rand(key+59)-.5,sz=z+rand(key+304)-.5;
        const ex=sx+rand(key+77)-.5,ez=sz+(rand(key+352)-.5)*1.62;
        b.rod(sx,.055,sz,ex,h,ez,.012+rand(key+22)*.008,0x53432f,'wood',5);
        const mid=(sz+ez)/2;
        b.rod((sx+ex)/2,h*.50,mid,ex+rand(key+44)-.5,h*.85,ez+.29,.008,0x554937,'wood',4);
     }
   }
 }
 const builders={main,porch:vestibule,wing,link};
 window.buildHospital126=(w,a)=>{
   const kind=ids[a.id];if(!kind)return false;
   ceramic(w);w.field.register(a.points,'wall',a.holes);
   // Keep each slab level even in the optional sloping DSM test mode.
   let local=w;
   if(w.field.elevation){
     const y=w.field.groundY(...(kind==='wing'?[566,2]:kind==='link'?[582,-15]:[588,-66]));
     local=Object.create(w);
     local.field=Object.create(w.field);local.field.groundY=()=>y;
   }
   const envelope=w.hospitalBounds ||= {x1:Infinity,x2:-Infinity,z1:Infinity,z2:-Infinity};
   for(const [x,z] of a.points){
     envelope.x1=Math.min(envelope.x1,x);envelope.x2=Math.max(envelope.x2,x);
     envelope.z1=Math.min(envelope.z1,z);envelope.z2=Math.max(envelope.z2,z);
   }
   builders[kind](local,a);
   if(kind==='porch'&&w.trees)forecourt(w);
   return true;
 };
})();
