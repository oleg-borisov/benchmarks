/*
 * School 1, Druzhby Narodiv 15A, type 2С-02-7. Exterior c. 2010.
 * OSM w291269234, w296803011, w775135037, w782576766-7.
 * © OpenStreetMap contributors (ODbL 1.0). See tools/SCHOOL1.md.
 */
(()=>{
  'use strict';
  const site=window.PRIPYAT_MAP?.buildings?.find(v=>v.id==='w291269234');
  if(!site)return;
  const [x0,z0]=site.points[0],[x1,z1]=site.points[1];
  const yaw=Math.atan2(z0-z1,x1-x0),c=Math.cos(yaw),s=Math.sin(yaw);
  const local=(x,z)=>[c*(x-x0)-s*(z-z0),s*(x-x0)+c*(z-z0)];
  const world=(u,v)=>[x0+c*u+s*v,z0-s*u+c*v];
  // Continuous foundation; let the terrain recover outside each leg of the H.
  if(typeof window.cityElevation==='function'){
    const original=window.cityElevation,h=original(...world(-12,-34));
    const pad=(x,z)=>{
      if(x<331||x>460||z< -42||z>84)return original(x,z);
      const u=c*(x-x0)-s*(z-z0),v=s*(x-x0)+c*(z-z0);
      const main=Math.max(-u,u-14.4,-72.8-v,v);
      const low=Math.max(-44.6-u,u+30.3,-72.9-v,v+1.1);
      const link=Math.max(-31.9-u,u-.22,-42-v,v+29.7);
      const t=(Math.min(main,low,link)-3)/8;
      if(t<=0)return h;
      if(t>=1)return original(x,z);
      return h+(original(x,z)-h)*t*t*(3-2*t);
    };
    pad.datum=original.datum;
    window.cityElevation=pad;
  }

  // Bond and mortar run through the whole elevation, including narrow piers
  // and spandrels. Near the old breach, patches expose the brick substrate.
  function finishes(m){
    if(!m.concrete||m.schoolOneTile)return;
    for(const mode of ['schoolOneTile','schoolOneBond']){
      const mat=m.concrete.clone();
      mat.roughness=.69;
      mat.normalScale.set(.27,.27);
      mat.customProgramCacheKey=()=>mode;
      mat.onBeforeCompile=shader=>{
        shader.uniforms.mossOne={value:m.stone.map};
        shader.uniforms.brickOne={value:m.exposed.map};
        shader.uniforms.roughOne={value:m.plaster.map};
        shader.vertexShader='varying vec2 tileOne; varying vec3 wallOne;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
          #include <uv_vertex>
          #ifdef USE_INSTANCING
            vec3 pos=(instanceMatrix*vec4(position,1.)).xyz;
            vec3 d=abs(normal.x)>.8?instanceMatrix[2].xyz:instanceMatrix[0].xyz;
            tileOne=vec2(dot(pos,normalize(d)),pos.y);
            if(abs(normal.y)>.8)tileOne=pos.xz;
            vec2 off=pos.xz-vec2(${x0.toFixed(5)},${z0.toFixed(5)});
            wallOne=vec3(dot(off,vec2(${c.toFixed(8)},${(-s).toFixed(8)})),pos.y,dot(off,vec2(${s.toFixed(8)},${c.toFixed(8)})));
            vMapUv=tileOne*.927;
            vNormalMapUv=vMapUv;
            vRoughnessMapUv=vMapUv;
          #endif`);
        shader.fragmentShader='varying vec2 tileOne; varying vec3 wallOne; uniform sampler2D mossOne,brickOne,roughOne;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          vec2 st=tileOne/vec2(.191,.289);
          vec2 halfJoint=abs(fract(st+.5)-.5);
          vec2 fw=max(fwidth(st),vec2(.0001));
          vec2 edges=1.-smoothstep(.017-.43*fw,.029+.43*fw,halfJoint);
          float mortar=max(edges.x,edges.y)*(1.-smoothstep(.41,1.,max(fw.x,fw.y)));
          float hue=fract(sin(dot(mod(floor(st),121.),vec2(23.01,18.717)))*717.21);
          vec3 grain=texture2D(map,vMapUv).rgb;
          float bleed=texture2D(mossOne,tileOne*vec2(.73,.091)+grain.xy*.034).g;
          float patina=texture2D(roughOne,tileOne*vec2(.217,.116)+grain.yz*.041).g;
          vec2 snapped=(floor(st)+.5)*vec2(.191,.289);
          float exposed=texture2D(roughOne,snapped*vec2(.221,.174)).g;
          float loss=texture2D(mossOne,snapped*.24).r;
          float gap=max(abs(wallOne.z+51.97)-4.5,0.)+.4*abs(wallOne.x);
          float scar=1.-smoothstep(1.46,7.1,gap);
          float rain=.82+.186*smoothstep(.04,.184,bleed);
          float bloom=.68+.34*smoothstep(.041,.185,patina+.23*bleed);
          float veil=smoothstep(-56.,-45.,wallOne.z);
          float damage=clamp((.138+.101*veil)*scar+.086*smoothstep(11.,14.,wallOne.y)-(.75*exposed+.76*loss)+.048,.0,1.);
          float old=smoothstep(.033,.081,damage+.028*(grain.g-.16));
          vec3 face=diffuseColor.rgb*(.734+.195*hue+.903*grain);
          vec2 bond=tileOne/vec2(.258,.087)+.22*(grain.xy-.15);
          bond.x+=.5*mod(floor(bond.y),2.);
          vec2 joints=abs(fract(bond+.5)-.5);
          vec2 f0=max(fwidth(bond),vec2(.0001));
          vec2 edge=1.-smoothstep(vec2(.011,.041)-.52*f0,vec2(.032,.075)+.52*f0,joints);
          float grout=max(edge.x,edge.y)*(1.-smoothstep(.413,1.,max(f0.x,f0.y)));
          float q=fract(sin(dot(mod(floor(bond),83.),vec2(23.01,18.717)))*717.21);
          vec3 scan=texture2D(brickOne,tileOne/vec2(3.2,1.10)+.013*grain.gb).rgb;
          vec3 brick=mix(vec3(.304,.159,.095),vec3(.513,.389,.262),q);
          vec3 substrate=mix(brick,scan,.44)*(.47+1.85*grain+.924*bleed);
          substrate=mix(substrate,vec3(.115,.099,.085),grout*.773);
          ${mode==='schoolOneBond'?`
            vec2 breakUV=tileOne*vec2(.109,.201);
            float failure=texture2D(mossOne,breakUV+.06*grain.rg).g;
            float coat=smoothstep(.241,.286,.93*failure+.646*patina+.233*grain.g);
            vec3 lime=mix(vec3(.237,.205,.157),vec3(.46,.413,.321),smoothstep(.115,.326,patina));
            diffuseColor.rgb=mix(substrate,lime*(.53+grain+.42*patina),coat)*rain*bloom;
          `:`
            diffuseColor.rgb=mix(face,substrate,old)*rain*bloom;
          `}
        `);
      };
      m[mode]=mat;
    }
  }

  window.buildSchoolOne=(w,a)=>{
    finishes(w.materials);
    const oldCell=w.cell,oldLayer=w.layer;
    w.cell=112;
    w.schoolOneBounds=Zone.bounds(a.points);
    const {box,rod,block,plane}=w.builder(x0,z0,yaw);
    const points=a.points.map(p=>local(...p));
    const shape=indices=>indices.map(i=>a.points[i]);
    // The map includes three cuts. Only 8–11 existed in October 2010.
    // Rejoin 1–6 and 15–20 rather than modelling the two 2013 losses.
    const phased=shape([0,1,6,7,8,9,10,11,12,13,14,15,20,21,22,23]);
    const high=shape([0,1,6,7,8,9,10,11,12,23]);
    const low=shape([12,13,14,15,20,21,22,23]);
    w.field.register(phased);
    const debris=[[-2.53,-47.48],points[11],points[10],points[9],points[8],[-2.56,-56.51]];
    w.field.register(debris.map(p=>world(...p)));
    const survey=w.schoolOneSurvey={storeys:[4,2],cuts:[775135037],openings:0,panes:0,stairPanels:0,ribs:0};
    const G=.602,H=3.36,R=G+4*H,L=G+2*H,PI=Math.PI;
    const warm=0xd9c4aa,pale=0xe5d6be,sand=0xcdb393,iron=0x5c5148,rust=0x64392a;
    const soot=0x433d35,white=0xe1dfd5,ice=0x9da2a0;
    const core=[0x93806e,0x927969,0xb6a48b,0x9e886e,0x726252];
    const enamel=[0x998e7c,0xa29d90,0xa99d8d,0xc0b29d,0xcecec0];
    let seed=291269234;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const pick=arr=>arr[Math.floor(arr.length*rand())];

    // The two outlines share a single cut edge where the two-storey link
    // meets the taller classrooms. The courtyards are genuinely open to sky.
    function floor(poly,y,top){
      w.parcel(poly,y,top?'road':'terrazzo',top?0x726b60:0x857663,3.8);
      const vertices=poly.map(p=>new THREE.Vector2(...p));
      for(const face of THREE.ShapeUtils.triangulateShape(vertices,[])){
        const q=face.map(i=>[poly[i][0],y-.179,poly[i][1]]);
        w.triangle('paving',...q,...q.map(p=>[p[0]/4,p[2]/4]),0x837b6b);
      }
    }
    for(let i=0;i<5;i++){
      floor(high,G+H*i,i===4);
      if(i<=2)floor(low,G+H*i,i===2);
    }
    // Deep returns and shadows behind the real openings, not dark infill.
    // These partitions are interpretive and not a navigable floor plan.
    for(const [x,z,len,ht] of [[5.28,-63.06,18.92,R],[5.28,-24.99,49.94,R],
      [-37.61,-37,70.93,L]])box(x,ht*.5,z,.175,ht,len,0x726758,'plaster');
    box(-15.53,L*.5,-35.33,30.96,L,.19,0x736957,'plaster');
    for(const v of [-68.64,-59.2,-50.72,-43.1,-34.43,-26.44,-17.94,-9.41]){
      box(9.56,R*.5,v,8.48,R,.164,0x766c62,'plaster');
      if(v< -56.5||v> -47.49)box(2.84,R*.5,v,4.87,R,.16,0x796f63,'plaster');
      if(v> -68)box(-37.63,L*.5,v,12.58,L,.185,0x716356,'plaster');
    }
    function edge(i,j){
      const [x,z]=points[i],[u,v]=points[j],len=Math.hypot(u-x,v-z);
      const f=w.builder(...a.points[i],yaw+Math.atan2(z-v,u-x));
      const at=(x1,y1,d)=>{
        const t=x1/len,[a,b]=world(x+(u-x)*t+(z-v)*d/len,z+(v-z)*t+(u-x)*d/len);
        return [a,y1,b];
      };
      return {len,f,at};
    }
    function pane(seg,l,r,lo,hi,z,keep){
      if(r<=l||hi<=lo)return;
      if(rand()<keep){
        seg.f.plane((r+l)*.5,(hi+lo)*.5,z,r-l,hi-lo,0xffffff,'vitre');
        survey.panes++;
      }else if(rand()<.51){
        const left=rand()<.52,up=rand()<.62;
        const x=left?l:r,y=up?hi:lo,dx=(r-l)*(left?1:-1),dy=(hi-lo)*(up?-1:1);
        const t=seg.at;
        const p=t(x,y,z),q=t(x+dx*(.26+rand()*.61),y,z);
        const center=t(x+.13*dx,y+.153*dy,z);
        const r0=t(x,y+dy*(.29+rand()*.66),z);
        w.triangle('vitre',p,q,center,[0,0],[1,0],[.13,.15]);
        w.triangle('vitre',p,center,r0,[0,0],[.13,.15],[0,1]);
      }
    }
    function sash(seg,x,base,width,level){
      const {f}=seg,y=base+.756,h=1.986;
      const half=width*.5,frame=pick(enamel);
      const bars=width<1.6?1:2;
      const keep=.34+.129*level;
      const cut=rand()<.078;
      f.box(x,y-.04,-.075,width+.102,.087,.37,0x8e8070,'metal',0,-.055);
      f.box(x,y+h+.036,-.104,width+.162,.083,.237,0xbdb6a4,'civicMasonry');
      if(cut)return;
      for(const q of [-1,1]){
        f.box(x+q*(half-.036),y+h/2,-.164,.082,h,.115,frame,'wood');
        f.box(x,y+h/2+q*(h/2-.037),-.164,width-.115,.074,.115,frame,'wood');
      }
      f.box(x,y+h-.438,-.164,width-.135,.079,.12,frame,'wood');
      if(bars===2)f.box(x,y+(h-.42)*.5,-.177,.074,h-.455,.124,frame,'wood');
      pane(seg,x-half+.074,x+half-.074,y+h-.401,y+h-.071,-.178,keep+.209);
      for(let j=0;j<bars;j++){
        const l=x-half+width*j/bars+(j===0?.077:.035),r=x-half+width*(j+1)/bars-(j===bars-1?.077:.035);
        pane(seg,l,r,y+.073,y+h-.478,-.171,keep);
      }
    }
    // Separated glass-block strips over the two mapped stairs. Interruptions
    // are rectangular openings, each bounded by horizontal and vertical joints.
    function blocks(seg,x,base,width,level){
      const {f}=seg,n=10,dx=width/n,h=(H-.21)/12;
      for(let row=0;row<12;row++){
        const lo=base+.089+row*h;
        const hole=rand()<.27?Math.floor(rand()*n):-1;
        const rowColors=[0x7d817f,0x818481,0x939592,0x8c8f89];
        const part=(a,b)=>{
          if(a>=b)return;
          f.box(x+(a+b-n)*dx*.5,lo+h*.5,-.148,(b-a)*dx-.006,h-.012,.116,pick(rowColors),'schoolPanel');
          f.plane(x+(a+b-n)*dx*.5,lo+h*.5,-.088,(b-a)*dx-.006,h-.012,0xffffff,'vitre');
        };
        if(hole===-1)part(0,n);else{part(0,hole);part(hole+1,n)}
        f.box(x,lo,-.166,width,.018,.193,0xb7ac9a,'concrete');
      }
      for(let j=1;j<n;j++)f.box(x+(j-n*.5)*dx,base+H*.5,-.165,.019,H-.20,.197,0xaaa18f,'concrete');
      f.box(x,base+.04,-.142,width,.126,.31,0xb2a58a,'civicMasonry');
      f.box(x,base+H-.073,-.16,width,.155,.33,0xac9f87,'civicMasonry');
      survey.stairPanels++;
    }
    // A row consists of actual wall and void intervals, not a window texture.
    // Repeated rows on unphotographed faces borrow the built module.
    function front(i,j,levels,bays,opts={}){
      const seg=edge(i,j),{len,f}=seg;
      const from=opts.from||0,tint=opts.tint||warm,roof=G+levels*H;
      const fill=(a,b,lo,hi,mat='schoolOneTile',color=tint,d=.404)=>{
        if(b>a+.002&&hi>lo)f.box((a+b)*.5,(lo+hi)*.5,-.5*d,b-a,hi-lo,d,color,mat);
      };
      if(!from){
        fill(0,len,-.147,G,'stone',0x797065,.42);
        f.box(len*.5,G-.055,-.183,len,.114,.425,iron,'concrete');
      }
      for(let k=from;k<levels;k++){
        const y=G+k*H;
        let q=0;
        for(const [x,width,mode] of bays){
          const l=x-width*.5,r=x+width*.5;
          if(l<q-.001||r>len)throw Error('Bad school 1 aperture '+i);
          fill(q,l,y,y+H);
          if(mode==='blocks')blocks(seg,x,y,width,k);
          else{
            fill(l,r,y,y+.756);
            fill(l,r,y+2.742,y+H);
            sash(seg,x,y,width,k);
          }
          survey.openings++;
          q=r;
        }
        fill(q,len,y,y+H);
      }
      fill(0,len,roof,roof+.318,'exposed',0xbaa98c,.34);
      f.box(len*.5,roof+.363,-.142,len+.052,.09,.436,0x6a645c,'metal');
      f.box(len*.5,roof+.282,-.376,len,.065,.123,soot,'concrete');
      return seg;
    }
    const row=(i,j,n,width)=>{
      const step=edge(i,j).len/n;
      return Array.from({length:n},(_,k)=>[(k+.5)*step,width]);
    };
    front(0,1,4,[],{tint:pale});
    front(1,6,4,row(1,6,22,2.214));
    const end=front(6,7,4,[[8.22,1.176]],{tint:pale});
    front(7,8,4,[[2.6,1.311],[5.1,1.311],[8.95,2.412],[12.68,2.412]],{tint:pale});
    front(11,12,4,[[2.756,2.268,'blocks']],{tint:sand});
    front(12,23,4,row(12,23,4,2.149),{from:2,tint:pale});
    front(23,0,4,[[2.691,2.226,'blocks'],[5.919,2.131],[9.149,2.131],[12.379,2.131],
      [15.609,2.131],[18.839,2.131],[22.069,2.131],[25.3,1.162],[27.732,1.162]],{tint:pale});
    front(12,13,2,row(12,13,9,2.28),{tint:pale});
    front(13,14,2,row(13,14,8,2.172));
    front(14,15,2,[]);
    front(15,20,2,row(15,20,21,2.136));
    front(20,21,2,[[3.71,1.36],[6.79,1.36],[9.81,1.36]]);
    front(21,22,2,[[2.842,1.443],[24.511,1.443]]);
    front(22,23,2,row(22,23,9,2.304),{tint:pale});
    // Small address plaque on the short wall beside the willow.
    const sign=end.f;
    sign.box(.92,3.27,.039,.434,.351,.057,0xcccec1,'metal');
    sign.box(.92,3.476,.057,.484,.038,.129,iron,'rust');
    for(const [dx,dy,dx2,dy2] of [[-.119,.052,-.066,.099],[-.066,.099,-.066,-.099],
      [.115,.099,.022,.099],[.022,.099,.022,.011],[.022,.011,.10,.011],
      [.10,.011,.121,-.029],[.121,-.029,.106,-.091],[.106,-.091,.025,-.091]])
      sign.rod(.92+dx,3.27+dy,.074,.92+dx2,3.27+dy2,.074,.012,0x35312d,'metal');

    // The short wall behind the 2005 cavity: changed floor levels, remains
    // of three passage openings and a higher exposed stack of flues. Recess
    // depth follows vertices 9–10; no entry across the mound.
    const gap=edge(9,10),g=gap.f;
    const aperture=gap.len*.493;
    for(let n=0;n<4;n++){
      const y=G+n*H;
      g.box(aperture*.5-.55,y+H*.5,-.177,aperture-1.10,H,.354,0xd1ae87,'schoolOneBond');
      g.box((aperture+gap.len+1.10)*.5,y+H*.5,-.178,gap.len-aperture-1.10,H,.356,0xcca47f,'schoolOneBond');
      g.box(aperture,y+H-.467,-.182,2.2,.934,.364,0xc0ad95,'schoolOneBond');
      g.box(aperture,y+H-.86,-.157,2.25,.148,.409,0xaca292,'civicMasonry');
      g.box(aperture,y+.16,-.163,2.21,.32,.383,0xbca889,'civicMasonry');
      if(n>0&&n<3){
        const x=aperture-.32+n*.216;
        g.box(x+.46,y+1.37,.047,.063,2.199,.054,0x766247,'wood',0,0,.16*n);
        g.box(x+.24,y+.92,.076,.892,.068,.069,iron,'wood',0,0,-.116);
      }
    }
    for(let i=0;i<5;i++){
      const x=6.13+i*.267,h=1.058-i*.119;
      g.box(x,R-1.442,.047,.175,h,.061,0x392012,'wood');
      g.box(x-.111,R-1.451,.09,.092,h+.102,.19,0xa86a42,'exposed');
    }
    for(let i=0;i<11;i++){
      const d=rand()*.361+.194;
      g.box(i*gap.len/11+.43,R-.42*d,.026,.87,d,.234,0x302d28,'metal',0,.23*rand(),.14*(rand()-.5));
    }
    // Narrow concrete slab ends, reinforcement and the inner faces of rooms
    // on either side of the exposed section. Use independent jagged courses,
    // rather than a black decal or an intact outer box behind the damage.
    for(const dir of [-1,1]){
      const z=dir<0?-56.496:-47.45,span=dir<0?3.29:2.955;
      for(let n=0;n<=4;n++){
        const y=G+n*H;
        box(span/2,y-.087,z+dir*(.17+.053*n),span,.236,.708,0xb0a792,'civicMasonry',0,dir*.037);
        box(span/2,y+.015,z+dir*(.17+.053*n),span,.042,.742,iron,'wood',0,dir*.037);
        if(n===4)continue;
        if(n===1||n===2){
          box(span-.059,y+H/2,z+dir*.443,.255,H-.228,.82,0xaf9277,'exposed');
          box(2.81,y+1.171,z+.093*dir,.148,2.55,.14,0x877666,'metal',0,-dir*.127);
        }
        // Thin interior return, deeper and more broken on the right.
        box(1.47,y+1.764,z-.35*dir,2.28,H-.234,.168,
          dir>0&&n>1?0x989d90:0x938271,'schoolOneBond');
        for(let i=0;i<9;i++){
          const len=.21+.44*rand();
          rod(.257+i*.304,y-.061,z-.124*dir,.225+i*.304,y-.132-rand()*.25,z+dir*len,.0146,rust,'rust',5);
        }
      }
      let depth=.325;
      for(let i=0;i<156;i++){
        const y=.527+i*.088;
        if(i%5===0)depth=.09+.48*rand()**1.55;
        const skid=depth+.134*rand(),dx=.269+.172*rand();
        box(.185+.035*rand(),y,z+dir*(skid-.082)*.5,dx,.085,skid+.144,pick(core),'civicMasonry',0,.024*rand(),.024*rand());
        if(i%6===1)box(.449+rand()*.146,y+.015,z+dir*(.157+.167*rand()),.284,.128,.394,0xd1b490,'exposed',0,.056,-.035);
      }
      // A broken upright and a projecting partial sash on the upper edge.
      box(.225,9.391,z+.512*dir,.127,2.845,.134,0xafa394,'wood',0,-dir*.257);
      box(.242,12.42,z+.537*dir,.096,2.143,.136,0x918674,'wood',0,dir*.187);
      if(dir>0){
        box(.178,13.429,z+.701,.152,.093,.919,0xbdb7a1,'wood',0,-.12);
        plane(.203,12.569,z+.65,.731,1.688,0xffffff,'vitre',-PI/2,-.12);
      }
    }

    // Surviving white cast-iron radiator, silhouetted over the first exposed
    // doorway on the left. The two rails actually run through every fin.
    for(const [x,y] of [[.729,10.66],[.718,10.056]]){
      rod(x,y,-56.92,x,y,-55.339,.042,0x817566,'rust',8);
      rod(x,y,-55.35,x,y-.037,-55.17,.029,rust,'rust');
    }
    for(let i=0;i<8;i++){
      const z=-56.102+.092*i;
      box(.722,10.359,z,.167,.621,.048,pick([white,0xd4d8c8,0xbab9a5]),'schoolPanel',0,.037,.036);
      for(const y of [10.647,10.067])rod(.625,y,z,.807,y,z,.066,0xcac7ae,'metal',8);
      box(.646,10.396,z,.027,.337,.021,0x898267,'rust');
      survey.ribs++;
    }
    // Suspended diagonal pieces of precast floor and roofing felt.
    function slab(x,v1,y1,v2,y2,depth,t,mat='civicMasonry'){
      const len=Math.hypot(v2-v1,y2-y1),a=Math.atan2(y1-y2,v2-v1);
      const z=(v1+v2)*.5,y=(y1+y2)*.5;
      box(x,y,z,depth,t,len,0xb0a38e,mat,0,a);
      box(x,y+.51*t*Math.cos(a),z+.51*t*Math.sin(a),depth+.025,.031,len,soot,'metal',0,a);
      for(let j=0;j<4;j++)rod(x-depth*.485,y1+.049*j,v1,x-depth*.482,y2-.07+.049*j,v2,.012,iron,'rust',4);
    }
    slab(1.968,-56.46,7.23,-48.052,3.713,2.133,.211);
    slab(1.674,-51.87,10.613,-48.23,7.276,1.84,.22);
    slab(1.023,-54.39,4.118,-47.48,3.879,1.94,.253);
    slab(.926,-52.832,1.742,-48.066,4.004,1.071,.177);
    slab(.184,-56.329,6.937,-54.933,3.604,.293,.179);
    slab(.754,-52.178,6.148,-49.271,4.072,.983,.121,'wood');
    // Build an uneven spoil apron from actual triangles, then intersect
    // slabs and smaller loose fragments with the relief rather than float.
    // Spalled beam ends are hollow, with separate caps and webs.
    for(const [u,v,y,slope] of [[.267,-49.35,3.947,-.035],[.913,-49.59,8.523,-.917],[1.025,-54.09,6.239,-.418]]){
      const theta=-Math.atan(slope);
      for(let j=0;j<7;j++){
        const at=v+(j-3)*.255*Math.cos(theta),h=y+slope*(at-v);
        box(u,h,at,.511,.241,.248,0x999381,'civicMasonry',0,theta);
        rod(u-.266,h-.008,at,u-.248,h-.008,at,.089,0x28251c,'wood',9);
      }
    }
    const mound=(u,v)=>{
      const x=(u-.376)/2.947,z=(v+51.945)/4.617;
      const shape=Math.max(0,1-x*x)*Math.max(0,1-z*z);
      return (.04+2.337*shape**.69)*(1+.09*Math.sin(u*7.9+v*1.728)+.048*Math.sin(v*4.183-u));
    };
    const vert=(i,j)=>{
      const u=-2.584+5.734*i/16,v=-56.44+8.966*j/24;
      const [x,z]=world(u,v);return [x,mound(u,v),z];
    };
    const chip=(...pts)=>w.triangle('chips',...pts,...pts.map(p=>[p[0]*.679,p[2]*.679]),0xf5dfcc);
    for(let i=0;i<16;i++)for(let j=0;j<24;j++){
      const A=vert(i,j),B=vert(i,j+1),C=vert(i+1,j+1),D=vert(i+1,j);
      chip(A,B,C);chip(C,D,A);
    }
    w.layer='detail';
    for(let i=0;i<317;i++){
      const x=-2.358+rand()*5.09,v=-56.354+rand()*8.796,h=mound(x,v);
      const d=.081+.326*rand(),len=i%9===0?.46+rand()*1.7:.117+rand()*.247;
      box(x,h+.014,v,d,d*(.29+rand()*.41),len,pick(core),i%4?'civicMasonry':'exposed',PI*rand(),rand()-.5,rand()-.5);
    }
    for(let i=0;i<93;i++){
      const x=-2.211-rand()*1.674,v=-56.142+rand()*8.439;
      box(x,.067,v,.121+rand()*.193,.072,.126+rand()*.162,pick([pale,sand,iron,0xa95832]),'civicMasonry',PI*rand(),rand()*.18,.023);
    }
    box(.159,2.217,-53.523,.21,.198,3.41,soot,'wood',.297,-.21,.121);
    for(let i=0;i<9;i++){
      const v=-53+rand()*4.18,x=rand()-.5;
      rod(x,mound(x,v)-.092,v,x-.418-rand(),2.89+rand()*1.41,v+.624*rand(),.017+rand()*.009,iron,'rust');
    }
    // A fan of split boards, dust-laden fragments and torn felt on the
    // collapsed deck. Their ends overlap the main slab or the rubble below.
    for(let i=0;i<27;i++){
      const d=rand(),v=-56.29+d*7.75,y=7.21-3.52*d;
      box(1.34+.759*rand(),y+.12+rand()*.096,v,.038+rand()*.134,.097+rand()*.064,
        .574+rand()*.88,pick([0x674737,0x473d2d,0x565044,0x8e7967]),'wood',
        rand()*.59-.295,.33+rand()*.17,.16*(rand()-.5));
    }
    for(let i=0;i<17;i++){
      const x=-1.24+rand()*2.256,z=-54.52+rand()*4.41;
      box(x,mound(x,z)+.043,z,.054+rand()*.321,.062+rand()*.134,1.232+rand()*.939,
        pick([0x8f7664,0x433322,0x5a4a3e,0x988a73]),i%4?'wood':'civicMasonry',
        rand()*2.63,rand()*.653-.23,rand()*.453);
    }
    // Roof vent heads, two taller brick stacks and the downpipes visible
    // on the side streets. Preserve the broad, dark, flat roofs in the oblique.
    for(const [x,v,side,ht] of [[3.31,-44.71,2.34,1.293],[4.09,-26.91,2.11,1.136],
      [8.52,-61.01,1.43,.763],[10.49,-11.01,1.2,.725],[-5.19,-32.58,.96,.636],[-33.12,-29.526,.887,.651]]){
      const base=x>0?R:L;
      box(x,base+ht*.5,v,side,ht,side*.786,0xb29876,'exposed');
      box(x,base+ht+.042,v,side+.13,.116,side*.83,0x867969,'concrete');
      if(side<2){
        rod(x,base+ht,v,x,base+ht+.387,v,.212,0x908679,'metal',12);
        rod(x,base+ht+.364,v,x,base+ht+.467,v,.342,0x654e3a,'metal',12);
      }
    }
    for(const [u,v,h] of [[-.058,-42.609,R],[-.101,-27.889,R],[14.321,-70.465,R],
      [-30.137,-67.965,L],[-31.531,-24.968,L],[-44.673,-37.42,L]]){
      rod(u,.353,v,u,h+.151,v,.079,0x897c68,'metal',9);
      rod(u,.418,v,u-.189,.197,v,.074,0x896046,'rust',9);
      for(let y=.691;y<h;y+=1.844)rod(u,y,v,u,y+.048,v,.098,0x5d503e,'rust',9);
    }
    // The mown yard takes the same surface class as grass on sports pitches.
    // Suppress random mature trees, not the native understory or autumn litter.
    const clear=(l,r,b,t)=>w.field.register([[l,b],[r,b],[r,t],[l,t]].map(p=>world(...p)),'pitch');
    clear(-24.6,-.031,-67.99,-42.05);clear(-24.6,-4.615,-80.134,-67.8);
    clear(-6.172,18.085,-79.1,-72.862);
    clear(14.55,19.812,-79.11,3.812);clear(-19.1,19.381,.117,4.737);
    clear(-21.18,-9.443,-27.481,3.927);
    const plot=(p,mat='paving',tone=0x9d9790)=>{
      const poly=p.map(q=>world(...q));
      w.field.register(poly,'paving');
      w.parcel(poly,.04,mat,tone,4.328);
    };
    // Broken asphalt across the court and a path out to the east. Do not
    // connect the courtyards through the link, which is solid at grade.
    plot([[-23.61,-79.24],[-20.39,-79.41],[-19.88,-61.89],[-13.53,-61.566],
      [-13.008,-60.6],[-13.18,-59.627],[-8.23,-59.861],[-8.47,-56.352],
      [-9.39,-56.63],[-10.21,-55.93],[-12.165,-55.339],[-12.926,-54.854],[-12.371,-53.857],[-12.788,-53.336],
      [-9.551,-53.412],[-8.23,-53.583],[-7.61,-52.81],[-6.749,-53.01],[-5.125,-52.483],
      [-6.115,-51.306],[-9.131,-51.428],[-10.014,-51.302],[-10.366,-50.991],[-14.468,-50.583],
      [-17.867,-50.369],[-18.19,-46.501],[-21.134,-46.67],[-21.311,-50.92],
      [-23.61,-51.18],[-23.04,-55.9],[-24.238,-56.871]]);
    plot([[-14.91,-49.8],[-14.67,-48.1],[-5.14,-48.143],[-5.731,-50.3]]);
    plot([[-26.185,-12.487],[-26.09,-8.613],[-6.381,-8.494],[-6.727,-10.844],
      [-14.443,-11.89],[-14.684,-28.705],[-18.242,-28.901],[-18.091,-12.944]]);
    for(const [u,v,h,type] of [[-5.247,-67.13,13.4,3],[-3.867,-66.298,8.6,1],[-2.413,-62.586,3.8,3],
      [-4.06,-43.27,10.3,1],[-9.11,-43.752,7.64,3],[-1.95,-48.28,3.56,0],
      [-2.845,-54.96,2.715,3],[-4.174,-55.89,1.778,3],[-6.413,-48.122,1.627,1],
      [-11.17,-74.27,15.92,2],[4.47,-75.16,9.8,1],[15.34,-64.117,7.901,3],[15.38,-63.64,4.291,3],[15.21,-60.511,5.6,0],[15.2,-57.64,4.891,3],[17.31,-40.38,8.1,1],[-4.412,-12.71,13.24,2],
      [-8.441,-2.523,11.893,0],[-20.727,-5.653,14.37,2],[-29.11,-21.818,16.33,1]]){
      const [x,z]=world(u,v);
      w.trees.push({x,z,h,type,yaw:rand()*PI*2,shade:.84+.16*rand(),variant:Math.floor(rand()*3)});
      if(h>=3.3)block(u,v,.02*h,.02*h);
      plane(u,.058,v,.39*h,.36*h,0x8e806b,'contact',rand()*PI,-PI/2);
    }
    // Loose twig clusters and leaf shelves on the broken asphalt.
    for(let i=0;i<63;i++){
      const x=-2.59-rand()*1.63,z=-56.9+rand()*10.416;
      const h=.443+rand()**2*2.83,d=rand()*1.25-.625;
      rod(x,.012,z,x+d,h,z+d*.812,.013,0x504539,'wood',4);
      for(let j=0;j<5;j++){
        const u=.19+.136*j,dx=(rand()-.5)*.81,dz=(rand()-.5)*.871;
        const x1=x+d*u,y1=h*u,z1=z+d*u*.812;
        const x2=x1+dx,y2=y1+.26*h,z2=z1+dz;
        rod(x1,y1,z1,x2,y2,z2,.008,0x72654b,'wood',4);
        rod(x2,y2,z2,x2+.139*rand(),y2+.14*h,z2-.207*rand(),.004,0x6a6048,'wood',4);
      }
    }
    for(let i=0;i<92;i++){
      const x=-7.371-rand()*14.921,z=-50.625-rand()*10.424;
      plane(x,.052+rand()*.011,z,.52+rand()*1.29,.55+rand(),0xbdb08f,'litter',rand()*PI,-PI/2);
    }
    w.layer=oldLayer;w.cell=oldCell;
  };
})();
