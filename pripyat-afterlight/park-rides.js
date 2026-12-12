/* Prypiat park, photo-derived solid models. See tools/PARK-RIDES.md for evidence and estimates.
 * Patina + running surface: Hnapel, 2018, CC BY-SA 4.0, crops & UV reprojection.
 * No global change to walking, other props or lighting. All coordinates in metres. */
(() => {
 'use strict';
 const {sin,cos,PI,abs,max,min}=Math,T=THREE,TAU=2*PI,sides=[-1,1];
 const iron=0x87523b,clay=0xa06448,shade=0x584139,steel=0x777368;
 const pipe=(b,p,q,r,c=iron,n=6,m='rust')=>b.rod(...p,...q,r,c,m,n);
 const connect=(b,ps,r,c,n,m)=>ps.slice(1).forEach((q,i)=>pipe(b,ps[i],q,r,c,n,m));
 const disc=(b,x,y,z,r,h,c,n=18)=>b.rod(x,y-h*.5,z,x,y+h*.5,z,r,c,'rust',n);
 window.parkRideMaterials=(m,pix)=>{
   const paint=pix['ride-patina'],moss=pix['ride-moss'];
   paint.wrapS=paint.wrapT=moss.wrapS=moss.wrapT=T.MirroredRepeatWrapping;
   const surf=(map,roughness,metalness=0)=>new T.MeshStandardMaterial({
     map,roughness,metalness,side:T.DoubleSide,vertexColors:true,
     bumpMap:map,bumpScale:map===paint?.003:.005
   });
   m.fairEnamel=surf(paint,.66,.07);m.fairTread=surf(pix['asphalt_02-color'],.97);
   m.fairDeck=surf(moss,.96);
   // Large patches of corroded metal break through the springy moss at
   // sub-panel scale; the UVs remain continuous across the steel joints.
   m.fairDeck.customProgramCacheKey=()=> 'ride-pitted-steel';
   m.fairDeck.onBeforeCompile=shader=>{
     shader.uniforms.uPatina={value:paint};
     shader.uniforms.uRoad={value:pix['asphalt_02-color']};
     shader.uniforms.uFissures={value:pix['cracked_concrete-color']};
     shader.fragmentShader='uniform sampler2D uPatina,uRoad,uFissures;\n'+
       shader.fragmentShader.replace('#include <map_fragment>',`
       vec2 p=vMapUv;
       vec3 st=texture2D(uFissures,p*.29).rgb;
       vec2 warp=texture2D(uRoad,p*.43).rg;
       vec3 pat=texture2D(uPatina,vec2(.064,.44)+fract(p*.77)*vec2(.243,.286)).rgb;
       vec3 moss=texture2D(map,p+warp*.45+st.rg*.12).rgb;
       vec3 tiny=texture2D(map,vec2(-p.y,p.x)*1.21+warp*.32).rgb;
       vec3 road=texture2D(uRoad,p*1.95).rgb;
       float w=.52+.28*sin(p.y*1.658+p.x*.72)+.19*sin(p.x*3.1-p.y*1.36);
       float chip=smoothstep(.285,.52,w+2.*(st.g-.167)+.5*(moss.g-.135));
       vec3 rusty=vec3(.132,.093,.072)*(.33+road.g*2.7+pat.g*.83+st.g*.93);
       vec3 mulch=(moss*.87+tiny*.46)*(.64+pat.g*.46+min(.51,road.g*3.5));
       diffuseColor.rgb*=mix(rusty,mulch,chip);`);
   };
 };
 // Independent sections share normals within a bend, but retain hard seams
 // across the trim and the bonnet. Pack by material, not one draw per car.
 function loft(w,x0,z0,yaw){
   const batches={},C=cos(yaw),S=sin(yaw);
   const p=([u,h,v])=>{
     const x=x0+C*u+S*v,z=z0-S*u+C*v;
     return [x,h+(w.field.groundY?.(x,z)||0),z];
   };
   const uv=(a,b)=>[a/1280,1-b/470];
   const col=new T.Color();
   function patch(name,tint,n,m,sample){
     const g=batches[name]??={positions:[],colors:[],uv:[],faces:[]};
     const first=g.positions.length/3;
     col.set(tint);
     for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
       const [point,tex,l=1]=sample(i/n,j/m,i,j);
       g.positions.push(...p(point));g.uv.push(...tex);g.colors.push(col.r*l,col.g*l,col.b*l);
       if(i*j){
         const q=first+j*(n+1)+i;
         g.faces.push(q-n-2,q-n-1,q,q-n-2,q,q-1);
       }
     }
   }
   function flush(){
     for(const [name,g] of Object.entries(batches)){
       const geo=new T.BufferGeometry();
       for(const [a,values,item] of [['position',g.positions,3],['uv',g.uv,2],['color',g.colors,3]])
         geo.setAttribute(a,new T.Float32BufferAttribute(values,item));
       geo.setIndex(g.faces);geo.computeVertexNormals();
       w.bind(new T.Mesh(geo,w.materials[name]),'detail',name);
     }
   }
   return {patch,flush,p,uv};
 }
 function car(b,skin,x,z,yaw,index,col,accent,mode){
   const {patch,uv}=skin,C=cos(yaw),S=sin(yaw);
   const p=(u,h,v)=>[x+C*u+S*v,.105+h,z-S*u+C*v];
   const box=(u,h,v,w,t,d,c,m='rust',pitch=0)=>b.box(...p(u,h,v),w,t,d,c,m,yaw,pitch);
   const line=(a,e,r,c,n=6,m='rust')=>pipe(b,p(...a),p(...e),r,c,n,m);
   const chain=(ps,r,c,n,m)=>connect(b,ps.map(a=>p(...a)),r,c,n,m);
   const signed=(n,f)=>Math.sign(n)*Math.pow(abs(n),f);
   b.block(x,z,1.181,2.018,yaw);
   b.plane(x,.121,z,1.937,2.96,0x211c18,'contact',yaw,-PI/2);
   // Three shallow circumferential grooves, raised shoulder, and an inset
   // dark floor. The moulding is a rounded rectangle rather than a torus.
   const tyre=[[.77,.018],[.946,.021],[.993,.042],[1,.062],[.991,.069],[1,.078],
               [1,.092],[.99,.097],[1,.105],[1,.12],[.991,.127],[.996,.136],
               [.98,.152],[.941,.16],[.774,.159],[.763,.13],[.77,.018]];
   patch('fairTread',0xb7afac,48,tyre.length-1,(u,v,i,j)=>{
     const [d,h]=tyre[j],a=TAU*u;
     return [p(.617*d*signed(cos(a),.53),h,1.035*d*signed(sin(a),.55)),
       [u*4+index,h*2.7],j<2||j===4||j===7||j===10?.43:1];
   });
   box(0,.098,0,.998,.128,1.688,0x211c19,'dark');
   box(0,.19,0,.916,.105,1.51,0x342820,'metal');
   // Belt seams set from the two moulded ribs on the photographed flank.
   const belt=[[.924,.144,414],[.993,.179,386],[1,.221,355],[.989,.228,347],
               [1,.244,338],[1,.313,298],[1.01,.336,281],[.99,.349,270],[.861,.347,269]];
   patch('fairEnamel',accent,44,belt.length-1,(u,v,i,j)=>{
     const [k,h,py]=belt[j],a=TAU*u,l=signed(sin(a),.44),q=1-l;
     return [p(.526*k*signed(cos(a),.44),h,.888*k*l),uv(49+q*507,py+q*24),j<2?.58:j===3?.5:1];
   });
   const tex=(u,v)=>uv(84+306*u,119+131*v);
   // Rear cowling: domed crown and two sloping sides; turquoise vinyl roll
   // over the opening makes the empty space underneath visible in profile.
   for(const t of sides){
     patch('fairEnamel',col,10,5,(u,v)=>{
       const q=.819-u*.475+v*(.063-.029*u);
       return [p(t*(.506-.081*v-.123*(1-u)**5),.344+v*(.141+.158*u+.024*sin(u*PI)),q),
         uv(52+348*u+45*v,252+18*u-v*(75+122*u))];
     });
     patch('fairEnamel',col,12,4,(u,v)=>{
       const h=.347+.21*u*v;
       return [p(t*(.507-u*.065-v*.019),h,-.03-.678*u),
         uv(630+376*u,297+20*u-v*(3+136*u))];
     });
     chain([[t*.36,.483,.823],[t*.5,.351,.807],[t*.535,.344,.33],[t*.518,.347,-.04],
       [t*.452,.553,-.696],[t*.387,.567,-.82]],.012,0xb6b5aa,8,'metal');
     chain([[t*.444,.628,.389],[t*.457,.574,.373],[t*.484,.374,.337],
       [t*.475,.348,.258],[t*.462,.36,-.021],[t*.411,.535,-.64]],.024,0x58959b,8,'metal');
     chain([[t*.465,.64,.386],[t*.48,.586,.369],[t*.513,.36,.33]],.009,steel,6,'metal');
     // A small loose metal latch, two fasteners and dark inner kick panels.
     box(t*.539,.288,.146,.018,.118,.074,steel,'metal',.12);
     for(const y of [.259,.321])line([t*.54,y,.144],[t*.553,y,.144],.009,shade);
     box(t*.458,.272,.08,.018,.149,.992,0x443933,'metal');
   }
   patch('fairEnamel',col,16,8,(u,v)=>{
     const a=u*2-1;
     return [p(a*(.304+.121*(1-(1-v)**6)),.485+.158*v+.022*(1-a*a+sin(v*PI)),.882-.503*v),
       uv(71+353*v,138+111*u-53*v)];
   });
   patch('fairEnamel',col,14,4,(u,v)=>{
     const a=u*2-1;
     return [p(a*(.381-.077*v),.34+.145*v+.022*v*(1-a*a),.883-.059*a*a*(1-v)),
       tex(u,1-v)];
   });
   box(0,.398,.489,.788,.464,.07,0x342f2b,'metal',.08);
   box(0,.286,.22,.774,.071,.442,mode===1?0x604e3e:0x295759,'metal',-.057);
   box(0,.54,.424,.846,.19,.085,0x423e37,'metal',.03);
   chain([[-.447,.616,.386],[-.4,.651,.378],[-.16,.671,.375],[.23,.663,.378],
     [.392,.651,.381],[.441,.621,.391]],.025,0x579696,9,'metal');
   // Creased hood, recessed grille, central ridge and angled front cheeks.
   patch('fairEnamel',col,16,9,(u,v)=>{
     const a=2*u-1;
     const w=.482-.085*v;
     return [p(w*a,.536+.05*v+.023*cos(a*PI/2)-.026*v**5+.015*abs(sin(a*4))-.031*abs(a)**8,
       -.178-v*.697+.054*a*a),uv(67+328*u,135+105*v-36*u)];
   });
   for(const t of sides){
     patch('fairEnamel',col,10,4,(u,v)=>{
       const h=.347+v*(.162+.046*u-.019*u**5);
       return [p(t*(.485-.088*u+.018*(1-v)),h,-.126-.697*u),
         uv(748+278*u,284+17*u-v*(51+82*u))];
     });
     chain([[t*.061,.58,-.18],[t*.235,.581,-.24],[t*.422,.566,-.685],
       [t*.392,.535,-.841],[t*.36,.499,-.879]],.011,steel,7,'metal');
     line([t*.421,.442,-.718],[t*.445,.478,-.62],.017,steel);
   }
   box(0,.359,-.811,.828,.188,.139,0x423c33,'metal');
   patch('fairEnamel',col,16,5,(u,v)=>{
     const a=2*u-1;
     return [p(a*.397,.446+v*(.114+.023*cos(a*PI/2)+.015*abs(sin(a*4))-.031*abs(a)**8),
       -.881+v*(.006+.054*a*a)),uv(66+320*u,242-103*v),.67+.33*v];
   });
   for(const t of sides)patch('fairEnamel',col,5,3,(u,v)=>
     [p(t*(.4+.038*v),.349+.093*v,-.762-u*.105),uv(104+173*u,224-62*v),.76]);
   box(0,.449,-.881,.753,.018,.022,0xb6ac96,'metal');
   box(0,.297,-.883,.745,.021,.023,steel,'metal');
   for(let j=-5;j<=5;j++)box(j*.025,.378,-.89,.009,.118,.013,0xb4afa0,'metal');
   for(const t of sides)for(const d of [.207,.321]){
     const missing=(index%3===0&&d>.30&&t>0)||mode===2;
     line([t*d,.375,-.866],[t*d,.375,-.905],.058,steel,14,'metal');
     line([t*d,.375,-.905],[t*d,.375,-.912],.048,missing?0x312c29:0xaca89a,14,'metal');
   }
   box(0,.433,-.183,.791,.24,.093,0x41676a,'metal',-.19);
   line([-.403,.542,-.166],[.421,.535,-.173],.021,0x568b8c,8,'metal');
   if(mode!==2){
     line([-.172,.387,-.227],[-.172,.575,-.07],.021,shade);
     if(!mode){
       const wheel=a=>[-.172+.127*cos(a),.581+.095*sin(a),-.068-.09*sin(a)];
       chain(Array.from({length:17},(_,j)=>wheel(TAU*j/16)),.012,0x403731,6,'dark');
       for(let k=0;k<3;k++)line([-.172,.581,-.068],wheel(TAU*k/3),.007,shade);
     }
   }
   if(index===3||index===6||index===9){
     // The thin trolley pickups are kinked or fallen in the source views.
     const q=index===6?1:-1;
     chain([[.07,.551,-.611],[.07,.643,-.623],[.004,.69,-.447],
       [q*.22,1.18,.11],[q*.35,2.35,.17],[q*.72,3.546,.46]],.013,iron);
   }
 }
 function panel(b,x,z,a,span,style){
   const p=(u,y,v=0)=>[x+cos(a)*u+sin(a)*v,y,z-sin(a)*u+cos(a)*v];
   const half=span*.5-.046,top=1.114,bottom=.158,r=.116;
   const path=[];
   for(let j=0;j<4;j++)for(let k=0;k<=4;k++){
     const v=(j+k*.25)*PI/2;
     path.push(p((j===0||j===3?1:-1)*(half-r)+r*cos(v),
       (j<2?top-r:bottom+r)+r*sin(v)));
   }
   connect(b,[...path,path[0]],.017,style%3?iron:steel,6);
   for(let j=-3;j<=3;j++)if(!(style%7===0&&j===2))
     pipe(b,p(j*half/4,bottom),p(j*half/4,top),.0056,shade,5);
   if(style%13){
     const y=.637+.034*sin(23*style);
     pipe(b,p(0,y,-.02),p(0,y,.031),.203,style%4===0?0xac9f7d:iron,18);
     for(const q of sides)pipe(b,p(0,y,.032*q),p(0,y,.035*q),.033,shade);
   }
   b.block(x,z,span,.06,a);
 }
 window.buildDodgems=function(b,w,x0,z0,yaw){
   const skin=loft(w,x0,z0,yaw),span=4.025,h=3.78;
   w.field.register(Zone.rect(x0,z0,24.3,8.82,yaw),'covered');
   for(let i=0;i<12;i++)for(let j=0;j<5;j++)
     b.box((i-5.5)*span/2,.016,(j-2)*1.724,span/2,.088,1.724,0x443832,'rust');
   // Individually jointed oxidised floor sheets. Moss is from the floor
   // of the photographed building; only the texture, not the scene, is sampled.
   for(let i=0;i<12;i++)for(let j=0;j<5;j++){
     const x=-12.075+i*span*.5,z=-4.31+j*1.723,k=i*5+j;

     const lift=k%17===2?.07:0;
     skin.patch('fairDeck',0xf3efeb,4,3,(u,v)=>[
        [x+u*1.999,.102+lift*u*v+.003*sin(u*7+k),z+v*1.707],
        [(x+u*1.999)*.317,(z+v*1.707)*.653],
        (.74+.2*sin(k*8))*(.84+.16*sin(6*v+u*9+k))]);
   }
   // Flanking trees and volunteer growth seen beyond the open rails.
   // Their placement approximates the photographed density, not tree IDs.
   const saplings=[[-11,5.8,11],[-8,6.6,7],[-5,5.84,3],[-1.4,6.6,10.2],[1,5.53,4.7],
      [3,5.96,8.1],[9,7.2,12],[-11,-6.8,6],[-5.7,-5.85,10.54],[-3,-5.92,4],
      [3.8,-6.8,8.6],[6.3,-5.49,5.7],[10,-5.65,7],[-13.73,2,10.3],[-13.64,-2.62,7.4],
      [-6.25,3.8,1.65],[-1.33,-3.81,1.29],[6,3.72,1.15]];
   saplings.forEach(([u,v,h],i)=>{
     const [x,,z]=skin.p([u,0,v]);
     if(!w.field.free(x,z,.264))return;
     w.trees.push({x,z,h,type:i%2,yaw:i*2.412,shade:.842+.082*sin(i),variant:i%3});
     if(h>3)b.block(u,v,.22,.22);
   });
   const top=z=>h+.251+1.265*(1-abs(z)/5.27);
   for(const t of sides){
     b.box(t*12.01,.108,0,.117,.146,8.55,iron,'rust');
     for(let j=0;j<4;j++)panel(b,t*12.01,(j-1.5)*2.153,PI/2,2.139,j+17);
     for(let j=0;j<12;j++){
       if((t===1&&(j===2||j===3||j===9))||(t===-1&&(j===6||j===10)))continue;
       const x=(j-5.5)*span*.5;
       b.box(x,.112,4.29*t,span*.5,.135,.124,shade,'rust');
       panel(b,x,4.29*t,0,span*.5,j+7*t);
     }
   }
   // The observed pavilion has pale-encased uprights with thin dark
   // straps. Open roof trusses, not a fictional intact roof or wire grid.
   for(let j=-3;j<=3;j++){
     const x=j*span;
     for(const t of sides){
       const z=4.29*t;
       b.box(x,.184,z,.391,.37,.391,0x807d72,'concrete');
       b.block(x,z,.364,.368);
       b.box(x,1.975,z,.284,3.54,.291,0xcac7b7,'paint');
       for(const q of sides)for(const k of sides)
         b.box(x+q*.145,2.01,z+k*.146,.029,3.66,.03,iron,'rust');
       for(const y of [.23,.96,2.146,3.42,3.733])b.box(x,y,z,.306,.025,.308,shade,'rust');
       b.box(x,h,z,.349,.184,.456,iron,'rust');
       pipe(b,[x,h,z],[x,top(t*5.27),t*5.27],.034,iron);
       pipe(b,[x,top(t*5.27),t*5.27],[x,top(0),0],.028,iron);
       for(let k=0;k<8;k++){
         const a=z*k/8,d=z*(k+1)/8;
         pipe(b,[x,k%2?h:top(a),a],[x,k%2?top(d):h,d],.0145,iron);
         if(k%2===0)pipe(b,[x,h,a],[x,top(a),a],.013,shade);
       }
       if(j<3){
         pipe(b,[x,3.07,z],[x+span,3.07,z],.017,shade);
         pipe(b,[x,3.07,z],[x+span,h,z],.011,iron);
         pipe(b,[x+span,3.07,z],[x,h,z],.012,iron);
         if(j===2||j===-3)for(let k=0;k<19;k++)
           b.box(x+(k+.5)*span/19,3.428,z,.193,.652,.041,0x867661,'metal');
       }
     }
     b.box(x,h,0,.08,.063,8.62,iron,'rust');
     if(j%2===0)for(const z of [-2.496,2.496]){
       pipe(b,[x,h,z],[x,h-.168,z],.012,shade);
       disc(b,x,h-.219,z,.063,.149,steel,10);
       disc(b,x,h-.305,z,.113,.052,iron,14);
       disc(b,x,h-.341,z,.158,.046,clay,14);
       disc(b,x,h-.367,z,.14,.012,0xc2b7a4,14);
     }
     if(j===3)continue;
     for(const z of [-4.25,4.25])pipe(b,[x,top(z),z],[x+span,top(0),0],.012,shade);
   }
   for(let k=-6;k<=6;k++){
     const z=5.27*k/6;
     b.box(0,top(z),z,25.3,.047,.046,k%2?shade:iron,'rust');
     if(!(k%3))b.box(0,h,4.29*k/6,24.16,.037,.036,iron,'rust');
   }
   for(let i=0;i<9;i++){
     const x=10.4*sin(374*i),z=3.7*cos(292*i);
     connect(b,[[x,top(z),z],[x+.09,3.691,z-.08],[x-.06,3.153,z],[x+.138,2.766+.27*sin(i),z+.023]],.005,shade,4);
   }
   window.buildDodgemCabin(b);
   // Positions / cosmetic variations are interpretive; the same chassis
   // appears stripped, repainted and moved between the 2006 and 2018 views.
   const liveries=[[0xffffff,0xdfd5ad],[0xffe6b0,0xff9677],[0xf0f0d7,0xc9d2c5],
                   [0xffdac7,0xe29d88],[0xfff1bc,0xffd989],[0xe6e1d3,0xbdc3ba]];
   const cars=[[-10.39,2.618,-.78,1,1],[-9.056,.04,1.31,0,0],[-7.45,-2.62,2.54,3,2],
     [-5.068,1.827,.546,0,2],[-3.34,-2.532,2.881,2,1],[-.784,2.52,-1.34,4,1],
     [1.71,2.015,-1.22,5,0],[3.77,-2.36,2.31,4,2],[6.633,1.972,-1.85,1,1],
     [9.56,-2.245,-1.48,2,0],[10.23,2.498,-.24,0,1]];
   cars.forEach(([x,z,a,l,m],i)=>car(b,skin,x,z,a,i,...liveries[l],m));
   skin.flush();
   return {width:25.3,depth:10.55,height:5.30};
 };
 // A split two-place timber bench on an offset steel hanger. The arms,
 // exposed back fasteners, pivot and bent pipe can be looked at in the round.
 function bench(b,a,r,i){
   const tilt=.093*sin(i*1.49),A=a+.085*sin(i*26);
   const p=(u,y,v)=>[sin(a)*r+cos(A)*u+sin(A)*v,y+tilt*v,cos(a)*r-sin(A)*u+cos(A)*v];
   const col=(i===4||i===7)?0xdfb654:i%3===0?0xc57954:0xa36147;
   const stroke=(pts,r,c)=>connect(b,pts.map(q=>p(...q)),r,c,7);
   const y=1.927+.027*cos(i*63.1);
   const [x,,z]=p(0,0,0);
   b.block(x,z,1.496,.855,A);
   // Offset post passes behind the seat; the bend is not a straight chain.
   stroke([[0,5.51,0],[0,4.38,0],[0,4.14,-.041],[0,3.98,-.119],[0,3.56,-.44],
     [0,3.37,-.504],[0,3.17,-.523],[0,2.52,-.411],[0,2.06,-.255],
     [0,y-.06,-.12],[0,y-.071,.22]],.033,col);
   pipe(b,p(0,5.617,-.09),p(0,5.617,.09),.068,shade,10);
   pipe(b,p(0,5.615,0),p(0,5.379,0),.058,steel,10);
   for(const v of [-.182,.173])b.box(...p(0,y-.047,v),1.448,.064,.043,shade,'rust',A,-tilt);
   for(const u of [-.735,0,.735]){
     stroke([[u,y-.027,-.224],[u,y+.041,-.234],[u,y+.33,-.286],
      [u,y+.391,-.251],[u,y+.387,.219],[u,y+.365,.282],
      [u,y+.268,.301],[u,y+.03,.239],[u,y-.029,.135],[u,y-.036,-.23]],.018,col);
   }
   for(const t of sides){
     const u=t*.367;
     for(const v of [-.137,.103])stroke([[u+v,y,-.185],[u+v,y+.447,-.293]],.016,shade);
     for(let k=0;k<3;k++){
       if((i===4||i===9)&&t===1&&k===1)continue;
       b.box(...p(u,y,-.144+k*.157),.686,.032,.141,
         [0x58443a,0x776255,0x645143][(i+k)%3],'wood',A,-tilt);
     }
     for(let k=0;k<3;k++){
       if(i===2&&k===2&&t<0)continue;
       const Y=y+.104+k*.161,v=-.228-k*.044;
       b.box(...p(u,Y,v),.668,.107,.033,k===2?0x72594c:0x594638,'wood',A,-.257-tilt,.022*sin(i+k));
       for(const off of [-.137,.103])pipe(b,p(u+off,Y,v-.031),p(u+off,Y,v+.026),.011,steel,5);
     }
   }
 }
 window.buildCarousel=function(b,w,x0,z0,yaw){
   const deck=6.91,floor=1.17,n=10,step=TAU/n;
   const radial=(a,r,h)=>[sin(a)*r,h,cos(a)*r];
   const frame=(a,u,h,r)=>[sin(a)*r+cos(a)*u,h,cos(a)*r-sin(a)*u];
   const clear=Array.from({length:48},(_,k)=>[x0+sin(k*TAU/48)*10.13,z0+cos(k*TAU/48)*10.13]);
   w.field.register(clear,'covered');
   w.parcel(clear,.047,'paving',0xb7b9b8,4.86);
   // Access only across the four step openings. Preserve the shop's own
   // floor function. Treads, outer apron and inner fence are collision-aware.
   const stairs=[0,2*step,5*step,7*step];
   const oldStep=w.field.stepAt?.bind(w.field);
   w.field.stepAt=(x,z)=>{
     const u=x-x0,v=z-z0,d=Math.hypot(u,v);
     if(d<deck)return floor;
     if(d<deck+1.93)for(const theta of stairs){
       const a=theta+yaw,along=u*sin(a)+v*cos(a);
       if(along>deck-.074&&abs(u*cos(a)-v*sin(a))<.944)
         return floor*max(0,6-Math.floor((along-deck)/.308))/7;
     }
     return oldStep?.(x,z)||0;
   };
   const pitch=TAU/80;
   for(let j=0;j<80;j++){
     const a=(j+.5)*pitch;
     if(stairs.some(t=>cos(a-t)>cos(.15)))continue;
     const [x,,z]=radial(a,deck,0);
     b.block(x,z,.552,.102,a);
   }
   for(let j=0;j<4;j++){
     const a=stairs[j];
     for(const q of sides){
       const [x,,z]=frame(a,q*.978,0,deck+.873);
       b.block(x,z,.066,1.844,a);
       b.box(...frame(a,q*.965,.59,deck+.896),.069,.106,2.22,iron,'rust',a,.532);
     }
     for(let k=0;k<6;k++){
       const y=(6-k)*floor/7,r=deck+.154+k*.308;
       b.box(...frame(a,0,y-.033,r),1.98,.058,.094,iron,'rust',a);
       if(j!==2||k%2)b.box(...frame(a,0,y-.017,r-.044),1.88,.037,.234,0x554539,'wood',a,.025*sin(j+k));
     }
   }
   // The deck in both sources is elevated and open underneath. Build
   // independent radial supports with broken, narrowing wooden runs above.
   const sections=32,d=TAU/sections;
   for(let j=0;j<sections;j++){
     const a=j*d,r=deck*cos(d/2);
     b.box(...radial(a,r,floor-.083),2*deck*sin(d/2)+.02,.108,.094,iron,'rust',a);
     b.box(...radial(a+d/2,4.97,floor-.106),.073,.099,3.89,shade,'rust',a+d/2);
     pipe(b,radial(a,r,.067),radial(a,r,floor-.109),.041,iron);
     if(!(j%2))pipe(b,radial(a,r,.126),radial(a+d,r,floor-.131),.026,shade);
     b.box(...radial(a,r,.077),.201,.049,.229,iron,'rust',a);
     for(let k=0;k<16;k++){
       const t=3.33+(k+.5)*.222,m=j*173+k*63,chip=sin(9*m)>.9;
       const wave=.018*sin(m*3.13)+.006*cos(k*273);
       const width=2*t*sin(d/2)-.012;
       const u=chip&&j%3===2?.107:0;
       b.box(...frame(a,u,floor-.027+wave,t),width-u*2,.054,.213,
         [0x615142,0x665c53,0x645348,0x4b4339,0x615049][m%5],'wood',a,wave,.021*cos(m*.313));
     }
   }
   // Belt of silvery panels around the motor assembly, topped by a very
   // thin rail. Leave the underside open; do not make a concrete drum.
   for(let j=0;j<20;j++){
     const a=j*PI/10;
     const [x,,z]=radial(a,3.32,0);
     b.block(x,z,1.083,.062,a);
     b.box(x,1.49,z,1.037,.492,.027,j%4?0xb5aba2:0xb9806d,'metal',a);
     pipe(b,radial(a-PI/20,3.364,.135),radial(a-PI/20,3.364,2.183),.022,iron);
     pipe(b,radial(a-PI/20,3.364,2.183),radial(a+PI/20,3.364,2.183),.019,iron);
   }
   for(const [y,r,h,c] of [[.285,.96,.43,shade],[1.14,.258,1.34,iron],[1.734,.444,.222,shade],
       [2.089,.179,.478,iron],[2.372,.368,.189,steel],[2.655,.259,.451,shade],
       [2.998,.641,.197,iron],[3.397,.394,.682,0xa35841],[3.761,.757,.107,shade]])
     disc(b,0,y,0,r,h,c,22);
   for(let j=0;j<8;j++){
     const a=j*PI/4;
     pipe(b,radial(a,.647,2.987),radial(a,.762,3.754),.032,clay);
     pipe(b,radial(a,.755,3.735),radial(a+PI/4,.66,3.009),.021,iron);
   }
   // Ten polygonal truss bays with a characteristic arched Y-joint and
   // double top rail, instead of the former low circular cages.
   const radius=5.823,mid=radius*cos(step/2),half=radius*sin(step/2)-.392;
   for(let i=0;i<n;i++){
     const a=i*step,c=a+step/2;
     const start=radial(a,.682,3.062),upper=radial(a,.75,3.747),apex=radial(a,radius,5.172);
     pipe(b,start,apex,.024,iron);
     pipe(b,upper,apex,.029,i%3?iron:clay);
     pipe(b,upper,radial(a+step,2.847,4.322),.021,shade);
     const low=radial(a,2.958,3.994);
     pipe(b,low,radial(a+step,2.958,3.994),.019,clay);
     const blend=(u,v,t)=>u.map((e,j)=>e+(v[j]-e)*t);
     for(let k=0;k<5;k++)pipe(b,
       blend(k%2?start:upper,apex,k/5),blend(k%2?upper:start,apex,(k+1)/5),.016,iron);
     const q=(u,y,v=0)=>frame(c,u,y,mid+v);
     for(const t of sides){
       const root=radial(c+t*step/2,radius,5.172);
       connect(b,[root,q(t*(half+.244),5.41),q(t*(half+.172),5.524),
          q(t*(half+.093),5.58),q(t*half,5.61)],.021,iron);
       pipe(b,root,q(t*half,5.748),.026,clay);
       pipe(b,q(-half,5.686,t*.063),q(half,5.686,t*.063),.022,iron);
     }
     for(const y of [5.607,5.758])pipe(b,q(-half,y),q(half,y),.021,iron);
     for(let k=-4;k<=4;k++)b.box(...q(half*k/4,5.683),.055,.186,.121,k%2?iron:shade,'rust',c);
     bench(b,c,mid,i);
   }
   return {width:17.52,depth:17.52,height:5.78};
 };
})();
