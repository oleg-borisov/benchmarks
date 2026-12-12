/*
 * School 2, Kurchatova 29. Independent reconstruction from the 222-1-29
 * front elevation, Korensky's courtyard photograph and the seven views
 * by chernobylzone. 4 storeys, not the unverified blanket count of 5.
 * Plan: OSM r7618286, w84141902, w529047103. Court: w775421313.
 * © OpenStreetMap contributors, ODbL 1.0; see tools/SCHOOL2.md.
 */
(()=>{
  'use strict';
  const site=window.PRIPYAT_MAP?.buildings?.find(v=>v.id==='r7618286');
  if(!site)return;
  const [x0,z0]=site.points[0],[x1,z1]=site.points[7];
  const yaw=Math.atan2(z0-z1,x1-x0),c=Math.cos(yaw),s=Math.sin(yaw);
  const local=(x,z)=>[c*(x-x0)-s*(z-z0),s*(x-x0)+c*(z-z0)];
  const world=(u,v)=>[x0+c*u+s*v,z0-s*u+c*v];
  // Inscribe a level footing under both wings and the portico. Keep the
  // public approaches, tree roots and the two hoops on the sampled terrain.
  if(typeof window.cityElevation==='function'){
    const original=window.cityElevation,h=original(...world(19,35));
    const pad=(x,z)=>{
      if(x< -200||x> -65||z<292||z>431)return original(x,z);
      const u=c*(x-x0)-s*(z-z0),v=s*(x-x0)+c*(z-z0);
      const main=Math.max(-14.55-u,u-61.65,34.77-v,v-47.55);
      const gym=Math.max(-u,u-31.4,-v,v-34.83);
      const porch=Math.max(16.1-u,u-25.3,47-v,v-54.5);
      const t=(Math.min(main,gym,porch)-2)/8.5;
      if(t<=0)return h;
      if(t>=1)return original(x,z);
      return h+(original(x,z)-h)*t*t*(3-2*t);
    };
    pad.datum=original.datum;
    window.cityElevation=pad;
  }

  // Distinct material scales: the same faded painted wall and a chalky
  // laminate edge cannot share one stretched diffuse map. Reference photos
  // are not mapped onto the model; all inputs are bundled project surfaces.
  function finishes(m){
    if(!m.concrete||m.labPaint)return;
    const cloth=m.plaster.clone();
    cloth.vertexColors=true;cloth.side=THREE.DoubleSide;
    cloth.customProgramCacheKey=()=>'labDrape';
    cloth.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 wear=texture2D(map,vMapUv*1.1).rgb;
        float crease=sin(vMapUv.x*1420.)*.036;
        diffuseColor.rgb*=.695+2.01*wear+crease;
      `);
    };
    m.labDrape=cloth;
    for(const mode of ['labPaint','labTile','labPlaster']){
      const mat=m.concrete.clone();
      mat.map=m.chips.map;
      mat.normalMap=m.chips.normalMap;
      mat.normalScale.set(.381,.381);mat.roughness=mode==='labTile'?.67:.83;
      mat.customProgramCacheKey=()=>mode;
      mat.onBeforeCompile=shader=>{
        shader.uniforms.pitting={value:m.plaster.map};
        shader.uniforms.damp={value:m.stone.map};
        shader.vertexShader='varying vec2 enamelFace; varying vec3 labPos;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
          #include <uv_vertex>
          #ifdef USE_INSTANCING
            vec3 sz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
            enamelFace=uv*(abs(normal.x)>.8?sz.zy:abs(normal.y)>.8?sz.xz:sz.xy);
            labPos=(instanceMatrix*vec4(position,1.)).xyz;
            vMapUv=enamelFace*1.57+instanceMatrix[3].xz*.35;
            vNormalMapUv=vMapUv;
            vRoughnessMapUv=vMapUv;
          #endif`);
        shader.fragmentShader='varying vec2 enamelFace; varying vec3 labPos; uniform sampler2D pitting,damp;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          vec2 pos=vec2(dot(labPos.xz,vec2(.781,-.626)),labPos.y+.21*labPos.z+.134*labPos.x);
          vec3 grain=texture2D(map,vMapUv).rgb;
          float water=texture2D(damp,pos*vec2(.41,.19)+.079*grain.gb).g;
          float scale=texture2D(pitting,vMapUv*.31+.061*grain.rg).g;
          float fissure=texture2D(pitting,enamelFace*.267+.071*grain.gr).g;
          float dampLine=texture2D(damp,enamelFace*vec2(.367,.165)+pos*.073+.041*grain.rb).r;
          float bloom=texture2D(pitting,pos*vec2(.87,.211)+grain.gb*.033).g;
          float spread=.736+.272*smoothstep(.04,.19,water+.24*scale+.32*bloom);
          vec3 tint=diffuseColor.rgb;
          ${mode==='labTile'?`
            vec2 uv=enamelFace/.089,d=abs(fract(uv+.5)-.5);
            vec2 fw=max(fwidth(uv),vec2(.0001));
            vec2 line=1.-smoothstep(.022-fw*.5,.037+fw*.5,d);
            float joint=max(line.x,line.y)*(1.-smoothstep(.36,1.,max(fw.x,fw.y)));
            float tonal=fract(sin(dot(floor(uv),vec2(12.1,7.53)))*76.49);
            diffuseColor.rgb=mix(tint*(.836+grain+.192*tonal),vec3(.385,.375,.327),joint*.643)*spread;
          `:`
            float detail=texture2D(damp,vMapUv*1.333+.081*grain.gb).r;
            float raw=.51*water+.33*scale+.23*bloom+.218*detail+.116*grain.g+.23*dampLine;
            float coat=smoothstep(.162,.188,raw);
            float spot=smoothstep(.064,.132,.57*water+.23*fissure+.19*dampLine+.084*grain.b);
            float stain=.511+.519*spot;
            vec3 bare=mix(vec3(.039,.032,.029),vec3(.267,.230,.187),smoothstep(.108,.244,detail+.54*scale));
            vec3 patina=mix(bare,tint,${mode==='labPaint'?'coat':'.315+.685*coat'});
            diffuseColor.rgb=patina*spread*(.632+1.476*grain)*stain*(.596+.437*smoothstep(.052,.15,fissure));
          `}`);
      };
      m[mode]=mat;
    }
  }

  window.buildSchoolTwo=(w,a)=>{
    finishes(w.materials);
    w.schoolTwoBounds=Zone.bounds(a.points);
    const b=w.builder(x0,z0,yaw),{box,plane,rod,block,ball}=b;
    const frame=(u,v,angle=0)=>w.builder(...world(u,v),yaw+angle);
    const wall=(l,r,lo,hi,x,z,color,mat='labPlaster')=>box((l+r)*.5,(lo+hi)*.5,(x+z)*.5,r-l,hi-lo,z-x,color,mat);
    const fence=(l,r,x,z)=>block((l+r)*.5,(x+z)*.5,r-l,z-x);
    const contact=(x,y,z,dx,dz,rot=0)=>plane(x,y,z,dx,dz,0xffffff,'contact',rot,-Math.PI/2);
    const G=.74,H=3.325,C=G+H-.206,R=G+4*H,PI=Math.PI;
    const X=-14.4,Y=61.59,A=34.82,B=47.45,portal=20.56;
    const white=0xe0ded4,cream=0xc6c0ad,limestone=0xbeb9a3,olive=0x817956;
    const soot=0x514b44,rust=0x7d4833,iron=0x65594b,cyan=0x84a8ac,green=0x899881;
    const colors=[0xb2ac99,0x928e82,0x807467,0xabaa99,0xaea793];
    let seed=7618286;
    const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const pick=arr=>arr[Math.floor(arr.length*rnd())];
    const counts={stories:4,gaps:0,panes:0,blocks:0,models:0,bottles:0,hoops:0};
    w.schoolTwoSurvey=counts;
    const oldLayer=w.layer,oldCell=w.cell;
    w.cell=96;
    w.field.register(a.points,'covered',a.holes);
    w.field.register([[15.7,47.41],[25.27,47.41],[25.27,54.94],[15.7,54.94]].map(p=>world(...p)),'covered');
    const oldStep=w.field.stepAt?.bind(w.field);
    w.field.stepAt=(x,z)=>{
      if(x> -174&&x< -68&&z>342&&z<422){
        const [u,v]=local(x,z);
        if(u>=X&&u<=Y&&v>=A&&v<=B)return G;
        if(Math.abs(u-portal)<=3.06&&v>B&&v<51.61){
          return G*Math.min(5,1+Math.floor((51.61-v)/.34))/5;
        }
      }
      return oldStep?.(x,z)||0;
    };

    // The full ground plate uses the untouched mapped ring and courtyard.
    // Upper plates stop at the classroom bar. Both low links and the gym
    // have their own roofs/soffits; nothing bridges the open court.
    w.parcel(a.points,G,'terrazzo',0x978d7e,3.8,a.holes);
    for(let i=1;i<=4;i++)wall(X,Y,G+i*H-.206,G+i*H,A,B,i===4?0x77776c:limestone,'labPlaster');
    wall(.04,9.21,G+H-.196,G+H,.03,34.85,0x7b7468);
    wall(25.32,31.29,G+H-.196,G+H,12.01,34.85,0x777567);
    const gym=G+5.88;
    wall(9.18,31.28,gym-.237,gym,0,12.02,0x767367);

    // Every aperture has a physical reveal. Fanlights alternate with full
    // lights. Some transoms are left turned outward or lack their glazing.
    function panes(f,l,r,z,lo,hi,n,near=false){
      const size=(r-l)/n,h=hi-lo,mid=(lo+hi)/2,t=hi-.435;
      const timber=pick(colors);
      f.box((l+r)/2,lo-.019,z+.024,r-l+.051,.085,.47,0x74736b,'metal');
      f.box((l+r)/2,hi-.019,z-.037,r-l,.062,.123,timber,'wood');
      for(let i=0;i<=n;i++)f.box(l+i*size,mid,z-.041,.071,h,.115,timber,'wood');
      for(let i=0;i<n;i++){
        const x=l+(i+.5)*size,transom=i%2===1,high=transom?t:hi;
        if(transom){
          f.box(x,t,z-.041,size-.045,.067,.135,timber,'wood');
          const angle=rnd()<.16?.42+rnd()*.59:0;
          const dy=.20*Math.cos(angle),dz=.20*Math.sin(angle);
          if(angle){
            f.box(x,t+dy*2,z+dz*2,size-.06,.042,.054,timber,'wood',0,angle);
            for(const sign of [-1,1])f.box(x+sign*(size/2-.046),t+dy,z+dz,.038,.395,.06,timber,'wood',0,angle);
          }
          if(rnd()<.71){
            f.plane(x,t+dy,z-.037+dz,size-.07,.39,0xffffff,'vitre',0,angle);
            counts.panes++;
          }else counts.gaps++;
          if(near&&i===1){
            f.box(x+size*.323,hi-.229,z+.017,.331,.369,.05,soot,'metal');
            for(let k=0;k<6;k++)f.box(x+size*.323,hi-.097-k*.055,z+.057,.306,.022,.052,iron,'metal',0,-.52);
          }
        }
        const throughBirch=near&&lo<2&&z===B&&x>29.66&&x<30.89;
        if(rnd()>(near?.626:.403)&&!throughBirch){
          f.plane(x,(lo+high)/2,z-.047,size-.065,high-lo-.038,0xffffff,'vitre');
          counts.panes++;
        }else counts.gaps++;
        if(near){
          f.box(x,lo+.027,z-.019,size-.06,.06,.133,timber,'wood');
          if(transom)for(const sg of [-1,1])f.box(x+sg*(size*.5-.065),(lo+t)/2,z+.004,.047,t-lo,.057,timber,'labPaint');
        }
      }
    }
    const module=(Y-X)/13,bay=1.5*module,start=X+module;
    const bayX=i=>start+i*bay;
    // 13 precast modules: short clerestory, then eight 6-light runs.
    // The overhang, unlike the fourth-floor rhythm, is not centered.
    function bands(f,l,r,z,lo,hi,n){
      for(let j=0;j<n;j++){
        const D=(r-l)/n;
        f.box(l+D*(j+.5),(lo+hi)/2,z,D-.023,hi-lo,.36,pick([white,0xd7d8d1,0xe6e1d6]),'labPlaster');
        if(j)f.box(l+D*j,(lo+hi)/2,z,.031,hi-lo,.31,0x817c70,'concrete');
      }
    }
    function coping(f,l,r,z,y){
      f.box((l+r)/2,y+.151,z,r-l+.051,.31,.378,white,'labPlaster');
      f.box((l+r)/2,y+.34,z,r-l+.116,.083,.466,iron,'metal');
    }
    for(const [l,r] of [[X,portal-2.15],[portal+2.43,Y]]){
      fence(l,r,B-.19,B+.19);
      wall(l,r,-.09,G,B-.189,B+.186,0x696d73,'labTile');
    }
    for(let k=0;k<4;k++){
      const lo=G+k*H,sill=lo+.755,top=lo+2.887;
      if(k)bands(b,X,Y,B,lo,sill,13);
      else {
        bands(b,X,bayX(3),B,lo,sill,6);
        bands(b,bayX(4),Y,B,lo,sill,6);
      }
      bands(b,X,Y,B,top,lo+H,13);
      box(X+.195,(top+sill)/2,B,.39,top-sill,.39,white,'labPlaster');
      wall(X+.39,start-.497,sill,sill+.696,B-.18,B+.18,white);
      panes(b,X+.39,start-.497,B,sill+.696,top,4);
      for(let j=0;j<8;j++){
        const u=bayX(j),L=u+.511,U=u+bay-(j===7?.39:.51);
        box(u,(top+sill)/2,B,1.023,top-sill,.334,j%2?olive:0x767351,'labTile');
        if(!k&&j===3){
          wall(u,portal-2.15,lo,sill,B-.18,B+.18,white);
          wall(portal+2.43,u+bay,lo,sill,B-.18,B+.18,white);
          wall(L,portal-2.15,sill,top,B-.18,B+.18,olive,'labTile');
          panes(b,portal+2.43,U,B,sill,top,2,true);
        }else panes(b,L,U,B,sill,top,6,k<2);
      }
      box(Y-.192,(top+sill)/2,B,.389,top-sill,.39,white,'labPlaster');
    }
    coping(b,X,Y,B,R);
    for(const edge of [X,Y]){
      box(edge,R*.5,(A+B)/2,.379,R+.08,B-A,white,'labPlaster');
      block(edge,(A+B)/2,.379,B-A);
      coping(frame(edge,(A+B)/2,PI/2),(A-B)/2,(B-A)/2,0,R);
      for(let k=1;k<4;k++)box(edge,G+k*H,(A+B)/2,.391,.052,B-A,iron,'concrete');
    }

    // Hand-laid glass block courses with actual empty pockets. Each row is
    // framed by thin mortar, so looking obliquely gives a changing silhouette.
    function prisms(f,l,r,lo,hi,nx,ny){
      const a=(r-l)/nx,h=(hi-lo)/ny;
      for(let j=0;j<ny;j++){
        const y=lo+h*(j+.5);
        f.box((r+l)/2,y-h/2,0,r-l,.018,.158,0xada894,'concrete');
        for(let i=0;i<nx;i++){
          const x=l+a*(i+.5);
          if(rnd()<(j<4?.069:.026))continue;
          f.box(x,y,-rnd()*.024,a-.012,h-.013,.147,pick([0x4c6768,0x6a8080,0x6f8680,0x6b7974,0x586966]),'labPrism');
          counts.blocks++;
        }
      }
      for(let i=0;i<=nx;i++)f.box(l+i*a,(lo+hi)/2,.002,.014,hi-lo,.157,0xaca78f,'concrete');
    }
    if(w.materials.concrete&&!w.materials.labPrism){
      const m=w.materials.labPrism=new THREE.MeshPhysicalMaterial({
        roughness:.25,metalness:.112,clearcoat:.22,clearcoatRoughness:.35,envMapIntensity:.41
      });
      m.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec2 relief;\n'+shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nrelief=uv;');
        shader.fragmentShader='varying vec2 relief;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          vec2 d=min(relief,1.-relief);
          float seam=min(d.x,d.y),flutes=sin(relief.x*39.4)*sin(relief.y*39.4);
          diffuseColor.rgb*=.66+.23*smoothstep(.02,.07,seam)+.39*smoothstep(.07,.17,seam)+.21*flutes;
        `);
      };
    }
    // Korensky view: two darker stair shafts on the courtyard side,
    // a low open link and an asymmetrical 4-bay high glass-block gym.
    const back=frame(0,A,PI);
    block((X+Y)/2,A,Y-X,.366);
    wall(X,Y,-.065,G,A-.189,A+.189,0x666a63,'concrete');
    const rear=[X,X+module,0,5.83,29.3,35.14,Y-module,Y];
    for(let i=0;i<rear.length-1;i++){
      const l=-rear[i+1],r=-rear[i],span=r-l;
      if(i===2||i===4){
        for(const x of [l+.11,r-.11])back.box(x,(R+G)/2,0,.225,R-G,.31,white,'labPlaster');
        prisms(back,l+.219,r-.219,G,R-.37,22,54);
        for(let k=1;k<=4;k++)back.box((l+r)/2,G+H*k-.09,0,span,.214,.22,iron,'metal');
      }else{
        const narrow=i===0||i===6;
        for(let k=0;k<4;k++){
          const lo=G+k*H,sill=lo+(narrow?1.46:.759),hi=lo+2.887;
          const n=Math.max(1,Math.round(span/module));
          bands(back,l,r,0,lo,sill,n);bands(back,l,r,0,hi,lo+H,n);
          for(let j=0;j<n;j++){
            const x=l+span*j/n;
            back.box(x+.126,(sill+hi)/2,0,.252,hi-sill,.265,iron,'labTile');
            panes(back,x+.25,x+span/n,0,sill,hi,4,k===0);
          }
        }
      }
    }
    coping(back,-Y,-X,0,R);
    // Bulkheads interrupt sight through the upper classroom volumes.
    for(let k=1;k<4;k++){
      const y=G+H*(k+.5);
      box((X+Y)/2,y,39.46,Y-X,H,.152,0x9c9b89,'labPlaster');
      for(let j=0;j<8;j++)box(bayX(j),y,43.425,.17,H,7.797,0xaaa590,'labPlaster');
    }
    for(let k=0;k<8;k++){
      const x=X+4.34+k*9.39;
      box(x,R+.28,41.01,.92,.585,.839,0x858173,'metal');
      box(x,R+.649,41.01,1.16,.172,.983,limestone,'metal');
    }
    const hall=frame(0,0,PI),wing=frame(0,12.015,0);
    for(const f of [hall,wing]){
      const l=f===hall?-31.25:9.19,r=f===hall?-9.19:31.25;
      f.box((l+r)/2,(G+1.3)/2,0,r-l,G+1.49,.348,white,'labPlaster');
      f.box((l+r)/2,gym-.217,0,r-l,.44,.371,white,'labPlaster');
      for(let i=0;i<=4;i++){
        const step=(r-l-.22)/4,x=l+.11+i*step;
        f.box(x,(gym+G+1.41)/2,0,.22,gym-G-1.42,.302,cream,'labPlaster');
        if(i<4)prisms(f,x+.109,x+step-.109,G+1.39,gym-.42,21,16);
      }
      coping(f,l,r,0,gym);
    }
    for(const edge of [9.18,31.25]){
      const lo=edge>20?-.081:G+H;
      box(edge,(lo+gym)/2,6,.369,gym-lo,12.058,white,'labPlaster');
      box(edge,gym+.131,6,.411,.351,12.089,white,'labPlaster');
      for(let n=0;n<3;n++)box(edge+(edge>20?.19:-.19),lo+.38,1.73+n*3.67,.074,.039,3.644,iron,'metal');
    }
    for(const x of [9.7,15.1,20.56,26.01,30.74])box(x,gym-.481,6,.179,.51,11.86,0x99978d,'concrete');
    // Low link with alternating glass and precast walls. The court is a
    // genuine void, visible from the west corridor, not an inaccessible roof.
    for(const [u,start,end,side,n] of [[.032,0,A,-1,6],[9.185,12.026,A,1,4],[25.33,12.026,A,-1,4],[31.27,12.026,A,1,4],[4.59,0,9.18,0,2]]){
      const f=side?frame(u,(start+end)/2,PI*.5*side):frame(u,0,PI);
      const D=(end-start)/2;
      f.box(0,.775,0,2*D,1.65,.34,white,'labPlaster');
      f.box(0,3.797,0,2*D,.579,.36,white,'labPlaster');
      for(let i=0;i<n;i++){
        const x=-D+i*2*D/n;
        f.box(x+.185,2.553,0,.371,1.922,.324,olive,'labTile');
        panes(f,x+.37,x+2*D/n,0,1.58,3.522,4);
      }
      coping(f,-D,D,0,G+H);
    }
    fence(0,31.285,-.177,12.049);
    fence(-.151,9.203,12.037,A);
    fence(25.318,31.477,12.037,A);

    // The porch is a projecting vestibule with five concrete risers. The
    // right-hand leaves have been swung inward to admit the visitor; the
    // photographed image does not establish their position on a given day.
    const porch=frame(portal,B);
    for(let i=0;i<5;i++){
      const depth=4.16-.34*i,h=G*(i+1)/5;
      porch.box(0,(h-.079)/2,depth*.5,6.12,h+.079,depth,0x928572,'stone');
      porch.box(0,h-.028,depth,6.142,.059,.068,cream,'concrete');
    }
    for(const sign of [-1,1]){
      const x=sign*2.886;
      porch.box(x,2.095,1.173,.312,2.74,2.388,olive,'labTile');
      porch.block(x,1.173,.333,2.387);
      for(const z of [.315,4.866]){
        porch.box(sign*3.097,2.083,z,.104,4.234,.109,0x898653,'labPaint');
        porch.block(sign*3.097,z,.178,.168);
        porch.box(sign*3.097,.126,z,.203,.212,.211,iron,'metal');
      }
    }
    porch.box(0,3.546,1.201,6.074,.243,2.539,olive,'labTile');
    porch.box(0,3.233,2.32,5.576,.366,.165,0x51382a,'wood');
    porch.box(0,3.426,2.4,5.61,.039,.127,rust,'metal');
    for(let i=0;i<4;i++){
      const x=-2.671+i*.994;
      porch.box(x+.497,1.894,2.308,.968,2.33,.081,0x453531,'wood');
      for(let j=0;j<7;j++){
        const y=G+.208+j*.299;
        porch.box(x+.497,y,2.364,.841,.235,.047,0x65564b,'labPaint');
        porch.box(x+.491,y-.118,2.413,.864,.033,.049,0x4a2d21,'wood');
      }
      porch.box(x+.04,1.903,2.409,.069,2.343,.037,0x432d24,'wood');
    }
    porch.block(-.712,2.342,3.993,.212);
    porch.box(1.299,1.883,2.35,.107,2.3,.166,0x4b372a,'wood');
    const door=frame(portal+2.671,B+2.324,-PI*.461);
    door.box(-.641,1.919,0,1.288,2.356,.105,0x4e3a32,'wood');
    door.block(-.641,0,1.288,.113);
    for(let j=0;j<7;j++)door.box(-.64,G+.225+j*.303,0,1.163,.226,.139,0x6e5e4d,'wood');
    door.rod(-1.111,1.66,-.139,-1.111,1.907,-.139,.018,iron);
    // Recessed secondary frame. Its threshold and the right-hand door
    // overlap laterally but leave a clear line for the player's shoulders.
    porch.box(-.757,1.947,-.021,2.716,2.451,.16,0x56433b,'wood');
    porch.block(-.757,-.021,2.716,.199);
    porch.box(1.406,3.339,-.024,1.641,.531,.149,cream,'labTile');
    for(let j=0;j<3;j++)
      porch.box(-1.599+j*.857,1.915,.067,.711,2.16,.045,0x554036,'labPaint');
    porch.box(0,4.236,2.717,8.33,.112,5.419,0x4a4741,'metal');
    for(let i=0;i<34;i++){
      porch.box(-4.063+i*.246,4.164,2.691,.058,.085,5.413,pick([0x655047,iron,0x77705a]),'rust');
    }
    for(const sgn of [-1,1]){
      porch.box(4.077*sgn,4.234,2.702,.169,.294,5.442,rust,'rust');
      porch.box(4.077*sgn,4.552,2.702,.062,.091,5.487,rust,'rust');
    }
    porch.box(0,4.235,5.405,8.412,.279,.073,rust,'rust');
    for(const y of [4.085,4.381,4.563])
      porch.box(0,y,5.417,8.421,.043,.151,y===4.563?rust:soot,'metal');
    for(let j=0;j<6;j++){
      const x=(j-2.5)*1.653;
      porch.box(x,4.439,5.472,.049,.714,.047,0x593929,'rust');
      for(let k=0;k<2;k++)porch.rod(x,4.203+k*.092,5.503,x,4.203+k*.092,5.522,.016,soot);
    }
    // A small paved landing connects the porch to the surveyed plaza.
    w.parcel([[15.7,51.58],[25.27,51.58],[25.27,54.95],[15.7,54.95]].map(p=>world(...p)),.049,'road',0x958f83,3.3);
    contact(portal,.064,52.60,9.21,3.108);

    w.layer='detail';
    // Dark bead along the ceiling joints visible in the long recreation.
    for(let i=0;i<23;i++){
      const left=.281+i*1.521;
      box(left+.755,C-.019,37.135,1.496,.035,4.417,0x959385,'labPlaster');
      box(left+.009,C-.009,37.135,.035,.038,4.432,soot,'concrete');
    }
    for(let i=0;i<12;i++){
      const left=17.584+i*1.458;
      box(left+.732,C-.018,43.383,1.439,.035,7.805,0xaaa18e,'labPlaster');
      box(left+.012,C-.015,43.383,.023,.032,7.805,soot,'concrete');
    }
    // Interior partition positions inferred from the 13-module elevation,
    // the court, the hallway and the classroom photographs. The rest of the
    // first floor is deliberately closed. No shortcut through glazing.
    function partition(l,r,d,e,color=0x9ca88f){
      fence(l,r,d,e);
      wall(l,r,G,C,d,e,color);
      wall(l-.008,r+.008,G,G+.088,d-.009,e+.009,0x755b49,'wood');
    }
    partition(.068,.294,A,39.46,0x868c7c);
    partition(35.114,35.337,A,B,0xb8b9a7);
    partition(X,17.598,39.34,39.515);
    partition(17.421,17.606,39.45,B);
    // Loss of facing on the corridor's infill wall. The openings retain
    // plaster returns; blocks sit behind a few irregular remaining edges.
    for(let j=0;j<9;j++){
      const x0=11.55+(j%2)*.327;
      for(let i=0;i<8;i++){
        const x=x0+i*.713;
        if(Math.hypot((x-13.938)/3.18,(j-4)*.193)>.907&&((i+j)%3!==1))continue;
        box(x,G+.272+j*.333,39.298,.693,.313,.087,pick([0x968675,0x9b8a73,0x837160]),'labPlaster');
      }
    }
    partition(25.921,27.086,39.343,39.518);
    partition(28.545,Y,39.343,39.518);
    wall(27.081,28.552,G+2.327,C,39.343,39.518,cream);
    for(const x of [27.084,28.548])box(x,G+1.179,39.451,.096,2.352,.24,cyan,'labPaint');
    box(27.81,G+2.326,39.457,1.543,.097,.241,cyan,'labPaint');
    const open=frame(27.09,39.45,-1.478);
    open.box(.615,G+1.14,0,1.22,2.267,.087,cyan,'labPaint');
    open.box(.617,G+1.46,0,1.022,1.414,.095,green,'schoolPanel');
    open.box(.609,G+.391,0,1.023,.512,.095,0x77989a,'labPaint');
    open.rod(1.072,G+.983,-.074,1.072,G+1.216,-.074,.019,soot);
    open.block(.615,0,1.242,.119);

    // Peeling blue-green lattice, two different chairs and the fallen sash.
    for(const [x,z,D] of [[25.945,43.387,7.867],[17.582,41.515,3.96]]){
      const f=frame(x,z,PI*.5);
      const n=Math.round(D/.842),pitch=D/n;
      for(let i=0;i<=n;i++)f.box(i*pitch-D*.5,(G+C)*.5,0,.079,C-G,.118,cyan,'labPaint');
      for(const hi of [.402,1.564,2.399,2.992])f.box(0,G+hi,0,D,.082,.124,cyan,'labPaint');
      for(let j=0;j<n;j++){
        const u=(j+.5)*pitch-D*.5;
        f.box(u,G+.189,0,pitch-.068,.412,.092,0x6c908b,'labPaint');
        for(const [p,q] of [[.45,1.527],[1.602,2.361],[2.442,2.923]])if(rnd()<.42){
          f.plane(u,G+(p+q)/2,-.019,pitch-.061,q-p,0xffffff,'vitre');
          counts.panes++;
        }else counts.gaps++;
      }
      f.block(0,0,D,.145);
    }
    // Local contact shadows keep the legs and small pieces seated even
    // in the skylit openings. No screen-space shadows baked into the view.
    function chair(x,z,yaw,upholstery=false){
      const f=frame(x,z,yaw);
      for(const i of [-1,1]){
        for(const j of [-1,1]){
          const h=j>0?.872:.463;
          f.box(.19*i,G+h*.5,.188*j,.032,h,.036,0x644d35,'wood',0,j===1?.061:0);
        }
        f.box(.19*i,G+.326,0,.026,.046,.387,0x614a37,'wood');
      }
      f.box(0,G+.456,0,.445,upholstery?.086:.034,.433,upholstery?0x8c4c3b:0x9b8161,'labPaint');
      for(const h of [.608,.734,.832])f.box(0,G+h,.219,.439,.06,.034,0x7d6244,'wood',0,.061);
      f.block(0,0,.462,.478);
      contact(x,G+.007,z,.832,.778);
    }
    chair(25.486,45.188,-1.559);chair(25.442,41.19,-1.764,true);
    const sash=frame(24.67,44.083,.371);
    for(const side of [-1,1]){
      sash.box(side*.374,G+.026,0,.061,.061,1.112,0x839d94,'labPaint');
      sash.box(0,G+.027,side*.541,.81,.062,.057,0x8ca797,'labPaint');
    }
    for(const x of [5.312,10.659,15.79,31.532]){
      box(x,G+1.144,39.312,1.39,2.28,.071,cyan,'labPaint');
      box(x,G+1.375,39.271,1.176,1.524,.022,0x74908a,'labPaint');
      box(x+.562,G+1.051,39.236,.051,.23,.06,iron,'metal');
    }
    function strip(x,z,angle,droop=0){
      const f=frame(x,z,angle),base=C-.124;
      f.box(0,base-droop*.5,0,1.432,.064,.209,0x766f64,'labPaint',0,0,droop*.67);
      for(const i of [-1,1]){
        f.rod(-.633,base-.052-droop,i*.055,.622,base-.052,i*.055,.024,0xc0c0ad,'plain',8);
        f.rod(i*.58,C,i*.056,i*.58,base-(i<0?droop:0),i*.056,.013,soot);
      }
    }
    for(let i=0;i<10;i++)strip(1.867+i*3.422,36.98,0,i===3?.34:0);
    for(const x of [19.667,23.441])for(const z of [40.441,43.41,46.35])strip(x,z,PI*.5);
    for(let j=0;j<3;j++){
      const x=6.903+8.252*j;
      const f=frame(x,35.544,0);
      for(const sgn of [-1,1]){
        f.box(sgn*.898,G+.205,0,.059,.407,.387,iron,'metal');
        f.block(sgn*.898,0,.16,.431);
      }
      f.box(0,G+.439,0,2.163,.079,.393,0x916b51,'wood');
      f.block(0,0,2.171,.422);
      contact(x,G+.007,35.544,3.09,.881);
    }

    // Laboratory. The two open teaching models are rods and spheres, not
    // a texture or a filled cube. The centres of each joint coincide in 3D.
    const tableTop=G+.816;
    function table(x,z,width,depth,turn=0){
      const f=frame(x,z,turn);
      f.box(0,tableTop-.029,0,depth,.058,width,0xd3cfc4,'labPlaster');
      for(const sign of [-1,1]){
        f.box(sign*(depth*.5-.004),tableTop-.034,0,.015,.039,width-.013,0x826b55,'concrete');
        f.box(0,tableTop-.034,sign*(width*.5-.004),depth-.004,.039,.015,0x87715f,'concrete');
      }
      f.box(0,tableTop-.076,0,depth-.037,.044,width-.021,0x736047,'wood');
      for(const t of [-1,0,1]){
        const v=t*(width*.5-.079);
        f.box(0,G+.361,v,depth-.102,.747,.031,pick([0x795b43,0x95745a,0x6d563e]),'wood');
        f.box(-depth*.5+.047,G+.372,v,.019,.735,.04,0xa69379,'labPaint');
      }
      f.box(depth*.5-.117,G+.446,0,.037,.602,width-.124,0x695440,'wood');
      f.rod(-depth*.5,tableTop-.011,-width/2,-depth*.5,tableTop-.011,width/2,.012,0xc1baad,'plain',8);
      f.block(0,0,depth,width);
      contact(x,G+.006,z,depth+.661,width+.71,turn);
    }
    function bottle(x,z,h,r,cap){
      const ivory=pick([0xc3c5b5,0xa2b7b2,0xd3cfc5,0xbfb7a8]);
      const y=tableTop;
      rod(x,y,z,x,y+.596*h,z,r,ivory,'plain',12);
      ball(x,y+.589*h,z,r,.176*h,r,ivory,'plain');
      rod(x,y+.636*h,z,x,y+.859*h,z,r*.572,ivory,'plain',12);
      rod(x,y+h*.161,z,x,y+h*.52,z,r*1.031,0xcec4a4,'labPlaster',12);
      if(cap){
        rod(x,y+.806*h,z,x,y+h,z,r*.756,cap,'metal',12);
        for(let i=0;i<10;i++){
          const a=i*PI/5;
          box(x+r*.75*Math.sin(a),y+.903*h,z+r*.75*Math.cos(a),.0025,h*.166,.0025,cap,'plain',a);
        }
      }else rod(x,y+h*.845,z,x,y+h*.865,z,r*.436,0x4e4740,'plain',12);
      contact(x,y+.002,z,r*4.86,r*4.86);
      counts.bottles++;
    }
    function crystal(x,z,h,step,n,angle,colors){
      const f=frame(x,z,angle);
      const brick=(i,j,k)=>[(i-1)*step,tableTop+.017+j*h,(k-1)*step];
      for(let i=0;i<3;i++)for(let j=0;j<n;j++)for(let k=0;k<3;k++){
        const p=brick(i,j,k);
        f.ball(...p,.017,.017,.017,colors[(i+j+k)%2],'metal');
        if(!j)f.plane(p[0],tableTop+.004,p[2],.067,.067,0xffffff,'contact',0,-PI/2);
        if(i)f.rod(...p,...brick(i-1,j,k),.00268,0x634632,'metal');
        if(k)f.rod(...p,...brick(i,j,k-1),.00268,0x574633,'metal');
        if(j)f.rod(...p,...brick(i,j-1,k),.00264,0x594539,'metal');
      }
      contact(x,tableTop+.003,z,.471,.469);
      counts.models++;
    }
    const tx=29.505,tz=43.397;
    table(tx,tz,1.924,.764);
    crystal(tx-.07,tz+.245,.148,.156,3,-.224,[0x957466,0x537078]);
    crystal(tx-.05,tz-.43,.221,.162,3,.061,[0x413b39,0x504b48]);
    for(const [dx,dz,cap] of [[-.176,.715,0xb69446],[-.046,.768,0x507684],[.215,.361,0xc3beaa],
      [-.248,-.102,0],[.294,-.466,0x658387],[.18,.086,0xd1cdc4],[-.176,.844,0xccc6b2]]){
      bottle(tx+dx,tz+dz,.106+.029*rnd(),.029+.004*rnd(),cap);
    }
    for(let k=0;k<58;k++){
      const x=tx-.339+.687*rnd(),z=tz-.891+1.761*rnd(),r=.006+.027*rnd();
      box(x,tableTop+.005,z,r,.009,.45*r,pick([0x8b7b60,0xe2d6ae,0x928c81,0xa69985]),'concrete',rnd()*PI);
    }
    for(const x of [29.521,31.59,33.639]){
      for(const z of [40.731,43.399,46.068]){
        if(x<30&&z===43.399)continue;
        table(x,z,1.626,.704,(rnd()-.5)*.167);
        if(z===43.399||x<30){
          for(let j=0;j<5;j++)bottle(x-.187+rnd()*.392,z-.27+j*.139,.083+rnd()*.046,.026,pick([0x508996,cream,white,null]));
        }
        if((x>30&&z===43.399)||z===40.731)chair(x-.633,z-.29,PI*.5+rnd()*.43);
      }
    }
    box(34.991,2.426,43.65,.133,1.331,4.178,0x664737,'wood');
    box(34.912,2.415,43.65,.046,1.245,4.063,0x314541,'labPlaster');
    box(34.877,1.824,43.65,.146,.037,4.021,0xa68e62,'wood');
    for(const x of [28.717,31.378,33.636])for(const z of [40.718,43.535,46.375])
      strip(x,z,PI*.5,(x<30&&z===43.535)?.224:0);
    // Sag between surviving rings. Two-sided folded fabric; triangulated
    // silhouettes still change when the viewer walks behind the curtain.
    const drape=(x,width,phase,lift)=>{
      const N=46,M=14;
      function point(i,j){
        const u=i/N,t=j/M,q=phase+u*PI*9.39;
        const arc=.153*Math.abs(Math.sin(u*3.1*PI));
        const hem=(.059*Math.cos(2.1*q)+.112*Math.sin(5.41*u)+lift*(.5+.5*Math.cos(u*PI)));
        const y=C-.144-arc*(1-t)-(2.457-hem)*t;
        const z=46.952+.134*Math.sin(q+t*.58)+.032*Math.sin(2.48*q)-.227*t*t;
        const px=x+u*width+t*(.12*Math.sin(q*.41)+lift*.136);
        const [X,Z]=world(px,z);
        return [[X,y,Z],[u,t]];
      }
      rod(x-.213,C-.122,46.965,x+width+.222,C-.122,46.965,.017,iron);
      for(let i=0;i<N;i++)for(let j=0;j<M;j++){
        if(j>4&&i%23===6&&j<11)continue;
        const [a,p]=point(i,j),[b,q]=point(i+1,j),[c,r]=point(i+1,j+1),[d,t]=point(i,j+1);
        const tone=i%21===6?0x8c7c68:0x736558;
        w.triangle('labDrape',a,b,d,p,q,t,tone);
        w.triangle('labDrape',b,c,d,q,r,t,tone);
      }
    };
    drape(28.013,.884,2,.872);drape(30.624,1.193,.91,.032);drape(33.274,1.383,3.94,.557);
    // Through a broken lower light a thin birch reaches into the classroom.
    const bark=0xbeb9a7;
    const branch=[[29.951,G+.036,46.878],[29.832,G+.636,47.039],[29.754,G+1.106,47.281],
      [29.704,G+1.43,47.553],[29.772,G+2.361,47.925],[29.459,G+3.517,48.254],[29.336,G+4.967,48.438]];
    for(let j=1;j<branch.length;j++){
      const p=branch[j-1],q=branch[j],r=.064-.006*j;
      rod(...p,...q,r,bark,'labPaint',9);
      for(let i=0;i<5;i++){
        const t=rnd(),[x,y,z]=p.map((a,k)=>a+t*(q[k]-a));
        box(x-r*.83,y,z,r*.37,.022+rnd()*.047,r*1.09,0x443832,'wood',rnd()*.45,0,rnd()*.37);
      }
      if(j>=3)for(const sg of [-1,1]){
        const end=[q[0]+sg*(.46+rnd()*.553),q[1]+rnd()*1.14,q[2]+rnd()];
        rod(...q,...end,.013,0x615445,'wood');
        for(let i=0;i<4;i++)rod(...end,end[0]+sg*(rnd()-.21),end[1]+rnd()*.644,end[2]+rnd()*.634,.006,0x695747,'wood',4);
      }
    }
    block(29.896,46.987,.289,.534);
    // Irregular mineral fragments; a true triangle fan around an off-centre
    // summit creates a chipped perimeter instead of a pile of square tiles.
    function fragment(x,z,span){
      const theta=rnd()*PI*2,ratio=.38+rnd()*.52;
      const [cx,cz]=world(x,z),peak=[cx,G+.014+rnd()*.052,cz];
      const hue=pick([0x978c79,0xad9d80,0xdbcdbb,0x787468]);
      const verts=[];
      for(let i=0;i<5;i++){
        const r=span*(.51+.61*rnd()),a=i*1.25663;
        const u=Math.cos(a)*r,v=Math.sin(a)*r*ratio;
        const [X,Z]=world(x+Math.cos(theta)*u+Math.sin(theta)*v,z+Math.cos(theta)*v-Math.sin(theta)*u);
        verts.push([X,G+.001,Z]);
      }
      for(let i=0;i<5;i++)
        w.triangle('chips',peak,verts[(i+1)%5],verts[i],[.23,.27],[.158,.236],[.247,.354],hue);
      if(span>.118)contact(x,G+.003,z,span*2.88,span*2.28,theta);
    }
    for(let i=0;i<232;i++){
      const x=1.231+rnd()*33.257,z=38.971-rnd()**2*1.198;
      fragment(x,z,.036+.181*rnd()**2);
    }
    for(let i=0;i<124;i++){
      const x=26.23+rnd()*8.61,z=39.904+rnd()*7.14;
      fragment(x,z,.018+.112*rnd()**2);
    }

    // The survey marks TWO hoops (not two courts). Place their supports
    // symmetrically along the long axis of the four-point basketball pitch.
    const pitch=window.PRIPYAT_MAP.areas.find(o=>o.id==='w775421313');
    if(pitch){
      const midpoint=(p,q)=>p.map((a,i)=>(a+q[i])/2);
      const end=midpoint(pitch.points[0],pitch.points[1]),start=midpoint(pitch.points[2],pitch.points[3]);
      const origin=midpoint(start,end),angle=Math.atan2(end[0]-start[0],end[1]-start[1]);
      for(const sign of [-1,1]){
        const f=w.builder(origin[0]+Math.sin(angle)*sign*15.22,origin[1]+Math.cos(angle)*sign*15.22,angle+(sign<0?PI:0));
        f.block(0,.15,.23,.337);
        f.rod(0,-.116,.178,0,3.452,.178,.073,iron,'rust',10);
        f.rod(0,3.422,.178,0,3.422,-1.23,.061,iron,'rust',9);
        for(const x of [-.598,.598])
          f.rod(0,2.184,.178,x,3.225,-1.229,.029,iron,'rust',7);
        f.box(0,3.532,-1.268,1.795,1.177,.074,cream,'labPaint');
        for(const y of [3.066,3.523])f.box(0,y,-1.311,.61,.039,.015,iron,'labPaint');
        for(const x of [-.279,.279])f.box(x,3.294,-1.312,.04,.45,.014,iron,'labPaint');
        f.box(0,3.062,-1.398,.194,.077,.207,rust,'metal');
        const rim=t=>[.227*Math.cos(t),3.051,-1.677+.227*Math.sin(t)];
        for(let k=0;k<32;k++)f.rod(...rim(PI*k/16),...rim(PI*(k+1)/16),.012,rust,'metal');
        counts.hoops++;
      }
    }
    w.layer=oldLayer;w.cell=oldCell;
  };
})();
