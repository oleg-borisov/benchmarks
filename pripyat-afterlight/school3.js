/*
 * School No. 3, 14 Sportyvna. OSM r2815251 / w84141855; holes are
 * w209561889, w209561888 and w209561890 (© OpenStreetMap contributors,
 * https://www.openstreetmap.org/copyright). See tools/SCHOOL3.md for photos
 * and distinction between observed details and inferred interior positions.
 */
(() => {
  'use strict';
  const site=window.PRIPYAT_MAP?.buildings?.find(v=>v.id==='r2815251');
  if(!site)return;
  const [x0,z0]=site.points[9], [x1,z1]=site.points[8];
  const yaw=Math.atan2(z0-z1,x1-x0),c=Math.cos(yaw),s=Math.sin(yaw);
  const local=([x,z])=>[(x-x0)*c-(z-z0)*s,(x-x0)*s+(z-z0)*c];
  const world=(u,v)=>[x0+c*u+s*v,z0-s*u+c*v];
  // A single footing for the entire compound, including the three courts.
  // Leave the original DEM completely untouched beyond a 13 m transition.
  // Installation precedes cityGround(), so its floor and Walker use one datum.
  if(typeof window.cityElevation==='function'){
    const raw=window.cityElevation,level=raw(...world(35,21));
    const pad=(x,z)=>{
      if(x< -540 || x> -375 || z< -203 || z> -18)return raw(x,z);
      const u=c*(x-x0)-s*(z-z0),v=s*(x-x0)+c*(z-z0);
      const main=Math.max(-u,u-60.22,-v,v-60.77);
      const north=Math.max(52.22-u,u-96.78,-34.82-v,v-10.04);
      const east=Math.max(60.12-u,u-84.87,51.66-v,v-78.7);
      const t=(Math.min(main,north,east)-4.25)/8.75;
      if(t<=0)return level;
      if(t>=1)return raw(x,z);
      return level+(raw(x,z)-level)*t*t*(3-2*t);
    };
    pad.datum=raw.datum;
    window.cityElevation=pad;
  }

  // Granular, weathered enamel: a chip uncovers the mineral substrate rather
  // than changing the colour of the entire wall/desk. Derivatives attenuate
  // grout at distance. All scans are already supplied with this project.
  function finishes(m) {
    if(!m.concrete || m.classroomPaint)return;
    // Unlike instanced walls, triangulated slabs carry colour per vertex.
    // Their UVs are the local building coordinates in 3.2 m units, so wear
    // and the diagonal corridor pattern meet at every triangulation edge.
    const floor=m.concrete.clone();
    floor.vertexColors=true;
    floor.roughness=.91;
    floor.normalScale.set(.164,.164);
    floor.customProgramCacheKey=()=>'classroomSlab';
    floor.onBeforeCompile=shader=>{
      shader.uniforms.aggregate={value:m.stone.map};
      shader.uniforms.cracked={value:m.plaster.map};
      shader.vertexShader='varying float uprightPlate;\n'+shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n uprightPlate=normal.y;');
      shader.fragmentShader='varying float uprightPlate; uniform sampler2D aggregate,cracked;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 point=vMapUv*3.2;
        vec2 angle=vec2(.70710678,.70710678);
        vec2 oblique=vec2(dot(point,angle),dot(point,vec2(angle.x,-angle.y)));
        float dust=texture2D(aggregate,vMapUv*vec2(.877,1.128)).g;
        float crack=texture2D(cracked,vMapUv*.596).r;
        vec3 grain=texture2D(map,oblique*1.831+vec2(crack*.081,dust*.136)).rgb;
        float stain=.79+.27*smoothstep(.011,.156,dust+.044*grain.g);
        float brightness=.821+min(.274,grain.g*.82);
        float edge=min(abs(point.y-10.152),abs(point.y-23.861));
        if(point.x<9.155&&point.y>10.067&&point.y<24.221)
          edge=min(edge,min(abs(point.x-.237),abs(point.x-8.943)));
        else if(uprightPlate>.9&&point.x>9.154&&point.x<13.68&&point.y>10.1&&point.y<47.383){
          vec2 coords=floor(oblique*.797);
          float panel=mod(coords.x+coords.y,2.);
          diffuseColor.rgb=mix(vec3(.343,.239,.211),vec3(.511,.456,.391),panel);
          edge=min(abs(point.x-9.171),abs(point.x-13.467));
        }else edge=min(abs(point.y-.2),abs(point.y-9.91));
        float shade=.583+.417*smoothstep(.024,1.16,edge+.14*dust);
        diffuseColor.rgb*=brightness*stain*shade*(.819+.241*smoothstep(.061,.177,crack));
      `);
    };
    m.classroomSlab=floor;
    for(const [name,ceramic] of [['classroomPaint',false],['schoolFacing',true]]){
      const mat=m.concrete.clone();
      mat.normalScale.set(.27,.27);
      mat.roughness=ceramic?.76:.85;
      mat.customProgramCacheKey=()=>name;
      mat.onBeforeCompile=shader=>{
        shader.uniforms.scars={value:m.plaster.map};
        shader.uniforms.wet={value:m.stone.map};
        shader.vertexShader='varying vec2 schoolFace; varying vec3 siteXYZ;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
          #include <uv_vertex>
          #ifdef USE_INSTANCING
            vec3 sz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
            vec2 side=abs(normal.x)>.8?sz.zy:abs(normal.y)>.8?sz.xz:sz.xy;
            schoolFace=uv*side;
            siteXYZ=(instanceMatrix*vec4(position,1.)).xyz;
            vMapUv=schoolFace*.77+instanceMatrix[3].xz*.35;
            vNormalMapUv=vMapUv;
            vRoughnessMapUv=vMapUv;
          #endif`);
        shader.fragmentShader='varying vec2 schoolFace; varying vec3 siteXYZ; uniform sampler2D scars,wet;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          vec2 pos=vec2(siteXYZ.x*.91+siteXYZ.z*.75,siteXYZ.y+.23*siteXYZ.x-.31*siteXYZ.z);
          vec3 grain=texture2D(map,vMapUv).rgb;
          float water=texture2D(wet,pos*vec2(.43,.29)+grain.xy*.11).g;
          float scrape=texture2D(scars,pos*.41+grain.rg*.057).g;
          float leak=texture2D(scars,pos*vec2(1.33,.16)+grain.gb*.11).g;
          vec3 tint=diffuseColor.rgb;
          ${ceramic?`
            vec2 grid=schoolFace/vec2(.117,.117);
            vec2 fw=max(fwidth(grid),vec2(.0001));
            vec2 d=abs(fract(grid+.5)-.5);
            vec2 line=1.-smoothstep(vec2(.011)-fw*.5,vec2(.012)+fw*.5,d);
            float joint=max(line.x,line.y)*(1.-smoothstep(.15,.83,max(fw.x,fw.y)));
            float fade=smoothstep(.047,.196,water*.66+scrape*.68);
            diffuseColor.rgb=tint*(.898+grain*.92)*(.788+.252*fade)*(.792+.27*smoothstep(.07,.22,leak))*(1.-joint*.48);
          `:`
            float mineral=texture2D(wet,pos*vec2(.82,.74)+.056*grain.rg).g;
            float chips=texture2D(scars,pos*.69+.073*grain.gr).g;
            float paint=smoothstep(.171,.223,.36*scrape+.49*water+.17*grain.g+.43*mineral+.23*chips);
            vec3 substrate=mix(vec3(.149,.135,.108),vec3(.531,.498,.42),smoothstep(.027,.164,water+.19*mineral));
            vec3 patina=mix(substrate,tint,paint);
            float grime=.679+.371*smoothstep(.028,.168,water+.26*leak+.068*chips);
            diffuseColor.rgb=patina*grime*(.81+1.06*grain);
          `}`);
      };
      m[name]=mat;
    }
  }

  window.buildSchoolThree=(w,a)=>{
    w.schoolThreeBounds=Zone.bounds(a.points);
    finishes(w.materials);
    const {box,rod,block,plane}=w.builder(x0,z0,yaw);
    const frame=(u,v,angle=0)=>w.builder(...world(u,v),yaw+angle);
    const wall=(l,r,lo,hi,z0,z1,tint,mat='classroomPaint')=>
      box((l+r)/2,(lo+hi)/2,(z0+z1)/2,r-l,hi-lo,z1-z0,tint,mat);
    const fence=(l,r,z0,z1)=>block((l+r)/2,(z0+z1)/2,r-l,z1-z0);
    const cover=(l,r,z0,z1)=>w.field.register([[l,z0],[r,z0],[r,z1],[l,z1]].map(p=>world(...p)),'covered');
    const TAU=Math.PI*2, levels=[.154,3.54,6.926,10.312], G=levels[0];
    const ivory=0xe0ded4, plaster=0xbeb9a3, smoke=0x5d584d, cream=0xc6c2ab;
    const rust=0x835337, green=0x779a82, blue=0x7fa7ab;
    const wood=[0x643e2a,0x936444,0x784c35,0x8c644a], paper=[0xd4cab0,0x99978c,0xc0ad8e,0xbeb092];
    const ochres=[0xc0a284,0xc6a488,0xb6957e,0xcbac91,0xbe9c83];
    const casings=[0xb9b39f,0xa7a592,0xa39e91,0x766f64,0xa9aea2];
    let seed=2815251;
    const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const pick=arr=>arr[Math.floor(arr.length*rnd())];

    // Triangulate real floor plates, keeping the courtyard voids on both faces.
    // Upper slabs in the street wing stop at the arcade and do not bridge the
    // main court. Low-polygon display maps remain the original multipolygon.
    function slab(poly,holes,y,h,top,under=0xaaa794) {
      const vec=p=>p.map(([x,z])=>new THREE.Vector2(x,z));
      const faces=THREE.ShapeUtils.triangulateShape(vec(poly),holes.map(vec));
      const pts=poly.concat(...holes);
      const xyz=(i,h)=>[pts[i][0],h,pts[i][1]];
      const uv=pts.map(p=>local(p).map(v=>v/3.2));
      for(const [i,j,k] of faces){
        w.triangle('classroomSlab',xyz(i,y),xyz(k,y),xyz(j,y),uv[i],uv[k],uv[j],top);
        if(h>0)w.triangle('classroomSlab',xyz(i,y-h),xyz(j,y-h),xyz(k,y-h),uv[i],uv[j],uv[k],under);
      }
    }
    const north=[...a.points.slice(4,9),world(52.35,10.03)];
    slab(a.points,a.holes,G,0,0x999387);
    slab(a.points,a.holes,levels[1],.197,0xaaa18d);
    slab(a.points,a.holes,levels[2],.219,0x726f67);
    slab(north,[a.holes[0]],levels[3],.215,0x73706c);
    w.field.register(a.points,'covered',a.holes);
    cover(22.32,29.99,-4.75,.2);
    cover(26.77,30.64,9.98,12.41);
    const prev=w.field.stepAt?.bind(w.field);
    w.field.stepAt=(x,z)=>{
      if(x> -530&&x< -425&&z> -146&&z< -26){
        const [u,v]=local([x,z]);
        if(u>=0&&u<=60.13&&v>=0&&v<=60.77 && !(u>13.65&&u<43.85&&v>10.03&&v<47.43))return G;
        if(v>=-3.42&&v<0&&u>=22.31&&u<=30.02)return v> -2.91?G:.083;
      }
      return prev?.(x,z)||0;
    };

    // The local +Z normal of each oriented ring faces the public side. Open
    // doorways and missing panes are absent solids, never black covers.
    const windows={full:0,open:0,glass:0};
    function elevation(A,B,stories,{count,portal=false,exposed=false,detail=false,blank=false}={}){
      const [x,z]=A,[X,Z]=B,L=Math.hypot(X-x,Z-z);
      const f=w.builder((X+x)/2,(Z+z)/2,Math.atan2(z-Z,X-x));
      const n=count||Math.max(1,Math.round(L/3.83)),pitch=L/n,H=levels[stories];
      const p=portal?Math.floor(n/2):-1;
      const aperture=portal?2.54:0, gateX=(p+.5-n/2)*pitch;
      if(portal){
        for(const [l,r] of [[-L/2,gateX-aperture/2],[gateX+aperture/2,L/2]]) {
          f.block((l+r)/2,0,r-l,.383);
          f.box((l+r)/2,G*.5,0,r-l,G,.4,smoke,'stone');
        }
      } else {
        f.block(0,0,L,.386);
        f.box(0,G*.49,0,L,G+.022,.416,smoke,'stone');
      }
      if(blank){
        f.box(0,(G+H)/2,0,L+.03,H-G,.382,pick(ochres),'schoolFacing');
      }else{
        const pier=exposed?.612:.477, W=pitch-pier;
        for(let i=0;i<=n;i++){
          const u=(i-n/2)*pitch, end=i===0||i===n;
          const thickness=end?pier*.5:pier;
          const center=u+(i===0?pier*.25:i===n?-pier*.25:0);
          f.box(center,(H+G)/2,0,thickness,H-G,.379,pick(ochres),'schoolFacing');
          if(exposed&&!end)
            f.box(center,(H+G)/2,.28,thickness-.028,H-G+.083,.21,pick(ochres),'schoolFacing');
        }
        for(let k=0;k<stories;k++){
          const lo=levels[k],hi=levels[k+1], sill=lo+.887, top=lo+2.803;
          for(let i=0;i<n;i++){
            const u=(i+.5-n/2)*pitch;
            const door=k===0&&i===p;
            if(!door) {
              f.box(u,(lo+sill)/2,0,W,sill-lo,.36,pick(ochres),'schoolFacing');
              f.box(u,sill-.022,.033,W+.018,.081,.485,smoke,'concrete');
              if(detail)f.box(u,(lo+sill)/2,-.186,W,.82,.025,pick([blue,green,0x969b8f]),'classroomPaint');
            }
            f.box(u,(top+hi)/2,0,W,hi-top,.362,ivory,'schoolFacing');
            if(door){
              const d=(W-aperture)/2;
              for(const sgn of [-1,1]){
                const a=u+sgn*(aperture*.5+d*.5);
                f.box(a,(G+top)/2,-.02,d,top-G,.276,0x887661,'wood');
                f.box(a,(G+top)/2,.138,d-.087,top-G-.104,.044,0x917d69,'classroomPaint');
                f.box(u+sgn*aperture/2,(G+top)/2,0,.101,top-G,.294,0x655b4e,'wood');
              }
              f.box(u,G+2.326,0,aperture,.094,.211,smoke,'wood');
              f.box(u,G+2.57,0,.064,.466,.14,smoke,'wood');
              continue;
            }
            windows.full++;
            const h=top-sill,midY=(top+sill)/2,post=pick(casings);
            const div=detail?3:W>3.64?4:3;
            const wing=W/div,trans=top-.435;
            const tilted=detail&&k===0&&(i%4===1||i%5===3);
            // Timber casements, high fanlights, a separate hinged sash in
            // selected rooms. Keep sash travel clear of the walking line.
            for(let j=0;j<=div;j++)
              f.box(u-W/2+j*wing,midY,-.084,.069,h,.091,post,'wood');
            f.box(u,trans,-.084,W,.063,.1,post,'wood');
            if(detail)for(const y of [sill+.038,top-.036])f.box(u,y,-.074,W,.067,.129,post,'wood');
            for(let j=0;j<div;j++){
              const a=u-W/2+(j+.5)*wing;
              if(tilted&&j===0){
                const rot=-.933-rnd()*.42,ox=a-wing/2, zc=-.08-Math.sin(rot)*wing*.5;
                const y=(sill+trans)/2;
                for(const t of [0,1])f.box(ox+wing*t*Math.cos(rot),y,-.08-wing*t*Math.sin(rot),
                  .06,trans-sill,.063,post,'wood',rot);
                for(const t of [sill+.042,trans-.04])
                  f.box(ox+wing*.5*Math.cos(rot),t,zc,wing,.052,.061,post,'wood',rot);
                if(rnd()>.49){
                  f.plane(ox+wing*.5*Math.cos(rot),y,zc,wing-.05,trans-sill-.07,0xffffff,'vitre',rot);
                  windows.glass++;
                }
              } else if(rnd()>(k===0?.682:.412)){
                f.plane(a,(sill+trans)/2,-.09,wing-.05,trans-sill-.037,0xffffff,'vitre');
                windows.glass++;
              }else windows.open++;
              if(rnd()>.40){
                f.plane(a,(top+trans)/2,-.09,wing-.05,top-trans-.041,0xffffff,'vitre');
                windows.glass++;
              }
            }
          }
        }
      }
      f.box(0,H+.168,0,L+.071,.39,.39,pick(ochres),'schoolFacing');
      f.box(0,H+.397,0,L+.117,.087,.518,smoke,'metal');
      if(L>20)for(const end of [-1,1]){
        const x=end*(L*.5-.53);
        f.rod(x,.41,.34,x,H+.26,.34,.057,0x868179,'metal',8);
        f.rod(x,.42,.34,x,.189,.578,.056,smoke,'metal',8);
        for(let k=0;k<stories;k++)f.box(x,levels[k]+2.625,.29,.164,.063,.321,smoke,'metal');
      }
    }

    a.points.forEach((p,i)=>{
      const stories=i>=4&&i<=7?3:2;
      const opts={portal:i===8,exposed:[5,6,7,8,9,10].includes(i),detail:i===8||i===9};
      if(i===8)opts.count=13;
      if(i===6)opts.count=11;
      if(i===11)opts.blank=true;
      elevation(p,a.points[(i+1)%a.points.length],stories,opts);
    });
    a.holes.forEach((ring,h)=>ring.forEach((p,j)=>{
      elevation(p,ring[(j+1)%ring.length],h===0?3:2,
        {portal:h===1&&j===0,exposed:h===1,detail:h===1&&(j===0||j===3),count:h===1&&j===0?7:0});
    }));
    // Close only the upper storey where the taller street volume meets the
    // two-storey teaching block. The third storey is a photo-based inference.
    box(52.344,8.615,5.013,.406,3.42,10.028,0xc5aaa4,'schoolFacing');
    box(52.344,10.438,5.013,.51,.298,10.06,cream,'metal');
    w.schoolThreeSurvey={...windows,voids:a.holes.length};

    // Main entrance: split concrete porch, hollow soffit, weathered door leaf.
    wall(22.32,30.015,.01,.084,-3.42,-.19,0xa0998a,'stone');
    wall(22.32,30.015,.081,G,-2.91,-.14,0xb4ac98,'concrete');
    box(26.165,2.966,-1.421,7.636,.243,3.10,plaster,'concrete');
    box(26.165,3.086,-2.936,7.71,.264,.17,cream,'schoolFacing');
    for(const q of [-1,1]){
      const x=26.165+q*3.395;
      box(x,1.52,-2.34,.173,2.852,.188,smoke,'metal');
      block(x,-2.34,.224,.24);
      box(x,.386,-2.34,.3,.472,.31,0x8a877a,'stone');
      box(x,2.759,-1.47,.177,.156,2.661,0x5a554a,'metal');
    }
    for(let i=0;i<7;i++)box(23.23+i*.98,2.835,-1.41,.054,.084,2.71,0x898674,'metal');
    box(24.61,1.302,-.814,.086,2.218,1.296,0x7e705f,'wood',.328);
    block(24.61,-.814,.103,1.325,.328);
    for(let i=0;i<6;i++)for(let j=0;j<3;j++)
      box(24.84+j*1.322,.051,-4.22-i*1.584,1.298,.091,1.55,
        pick([0xb0a590,0xa39984,0x969387]),'stone',.026*(rnd()-.5));

    // Secondary wings: room bays and cross-walls sit between window backs,
    // never against the glass. Their unverified interiors are not accessible.
    const partition=(l,r,z0,z1,top=6.735,lo=G)=>{
      wall(l,r,lo,top,z0,z1,0x9d998e,'classroomPaint');
      if(lo===G)fence(l,r,z0,z1);
    };
    partition(39.35,39.58,.22,9.96);
    partition(43.93,59.94,28.44,28.67);
    partition(51.42,51.65,10.12,51.64);
    partition(14.02,14.24,47.41,60.43);
    partition(5.42,43.89,53.01,53.26);
    partition(9.03,9.22,10.09,47.31,6.715,3.54);
    for(const z of [8.98,23.95,33.15,44.39]){
      partition(.33,8.99,z,z+.185,6.715,3.54);
    }
    for(const u of [8.5,19.5,29.6,39.1])partition(u,u+.16,.23,9.99,6.715,3.54);
    for(const u of [62.86,74.18,83.8]){
      partition(u,u+.19,-34.51,-24.99,10.116);
      partition(u,u+.19,.18,9.82,10.116);
    }
    for(const z of [-20.47,-9.41]){
      partition(52.59,60.37,z,z+.18,10.116);
      partition(88.62,96.4,z,z+.18,10.116);
    }
    partition(67.59,78.43,54.95,55.16);
    partition(67.59,78.43,75.16,75.35);
    // Hall: two spans, beam pockets, rusted diamonds in remnants of a folding
    // partition. Modelled from the 2017 lobby photo, not copied signage.
    for(const u of [3.45,9.44,15.55,21.48,31.29,37.28]){
      box(u,1.729,3.64,.36,3.167,.355,cream,'classroomPaint');
      block(u,3.64,.36,.355);
      box(u,3.091,5.03,.281,.484,9.722,0xa7a295,'classroomPaint');
      box(u,2.921,3.64,.685,.186,.615,0xbebfb3);
    }
    box(19.877,3.067,3.64,39.11,.42,.311,0xb8ac96,'classroomPaint');
    for(const root of [15.91,31.63]){
      const L=1.428,Z=3.639;
      fence(root-.06,root+L+.06,Z-.08,Z+.08);
      for(const x of [root,root+L,root+L/2])
        rod(x,G,Z,x,2.889,Z,.027,smoke,'rust');
      for(const y of [.23,1.077,1.92]){
        rod(root,y,Z,root+L,y,Z,.024,rust,'rust');
        for(const q of [0,L]){
          rod(root+q,y+.419,Z,root+L/2,y,Z,.017,rust,'rust');
          rod(root+q,y+.419,Z,root+L/2,y+.839,Z,.017,rust,'rust');
        }
      }
    }
    // Caged stair, seen through the tall balusters. This flight is closed.
    // Structure is visible under the landing, without a navigable upper level.
    fence(1.22,6.64,4.87,9.87);
    for(let j=0;j<11;j++){
      const x=5.75-.3*j, hi=.16+j*.156;
      box(x,hi,7.74,.301,.178,2.087,pick(casings),'stone');
      box(x,hi+.094,7.74,.335,.043,2.11,cream);
      box(2.75+.3*j,hi+1.69,5.712,.301,.182,1.804,0xb9b498);
    }
    box(1.94,1.69,6.77,1.481,.224,4.084,0x958875);
    box(4.241,1.815,5.71,3.7,.218,1.736,green,'classroomPaint',0,0,.468);
    for(const z of [5.017,6.527]) {
      rod(2.824,2.41,z,5.628,3.916,z,.036,smoke,'rust');
      for(let j=0;j<11;j++)rod(2.83+j*.28,1.712+j*.143,z,2.83+j*.28,2.415+j*.147,z,.022,smoke,'rust');
    }
    for(const x of [1.32,6.415])for(const z of [5.072,8.666])box(x,1.731,z,.163,3.239,.156,cream);
    for(let j=0;j<35;j++){
      const x=1.235+j*.158;
      rod(x,G,4.86,x,3.335,4.86,.02,pick([smoke,green,blue]),'rust');
    }
    for(const h of [.239,3.23])box(3.92,h,4.86,5.42,.075,.069,smoke,'rust');
    // Ground-floor western corridor. The paired casements and flaking
    // blue dado are based on photographs; exact door locations are unknown.
    partition(.29,9.12,10.06,10.27,3.349);
    partition(.29,9.12,23.89,24.145,3.349);
    partition(.29,9.12,35.22,35.425,3.349);
    partition(.29,13.71,47.26,47.49,3.349);
    for(const [a,d] of [[10.17,12.13],[13.84,47.33]]){
      wall(8.931,9.15,G,1.63,a,d,0x88afae);
      wall(8.931,9.15,1.63,3.345,a,d,0xd1c7af);
      fence(8.931,9.15,a,d);
      box(9.172,.233,(a+d)/2,.062,.157,d-a,0x756254,'wood');
    }
    wall(8.93,9.15,2.50,3.35,12.13,13.84,plaster);
    for(const z of [12.13,13.84]){
      box(9.045,1.34,z,.284,2.38,.096,smoke,'wood');
      box(9.154,1.37,z,.11,2.41,.148,0xb7ae9b,'classroomPaint');
    }
    box(9.04,2.52,12.986,.293,.143,1.863,smoke,'wood');
    box(9.407,1.307,14.45,.085,2.281,1.318,0xafaa99,'classroomPaint',.475);
    block(9.407,14.45,.117,1.352,.475);
    for(const z of [26.03,34.94,40.21]){
      box(9.182,1.342,z,.086,2.392,1.32,0x837f70,'wood');
      box(9.236,1.302,z,.04,2.287,1.21,0xc3b79f,'classroomPaint');
      box(9.291,1.227,z+.448,.11,.053,.182,0x765633,'metal');
    }
    for(const z of [20.289,28.35,39.637]){
      const x=9.61;
      for(const q of [-1,1])box(x,1.033,z+q*.501,.062,1.791,.059,ivory,'classroomPaint',0,0,.323);
      for(const y of [.23,1.819])box(x-(y-1.024)*.33,y,z,.063,.071,1.056,cream,'wood');
      box(x,1.017,z,.056,1.696,.043,plaster,'wood',0,0,.323);
      block(x,z,.582,1.03);
    }
    // Red/grey terrazzo is shaded directly on the triangulated slab.
    function strip(x,z,rot=0,broken=false){
      const U=frame(x,z,rot);
      for(const q of [-1,1])U.rod(.478*q,3.333,0,.478*q,3.188,0,.014,smoke);
      U.box(0,3.158,0,1.176,.092,.159,0x887762,'rust');
      U.box(0,3.094,0,1.127,.059,.14,0xb2b2a5,'metal');
      if(!broken)for(const dz of [-.04,.04])U.rod(-.516,3.043,dz,.516,3.043,dz,.022,0xd4cab5,'plain',8);
      else U.rod(.476,3.075,0,.422,2.87,.076,.011,smoke);
    }
    for(let i=0;i<12;i++)strip(11.29,11.44+i*3.074,0,i%5===1);
    for(const x of [6.41,12.41,18.55,24.18,30.23,34.61])strip(x,5.92,Math.PI/2,x===12.41);
    // Reference: Shanomag, 23 May 2011. Open shelves, sea-green desk
    // aprons, square tubular metal frames, split wooden bench backs, paper
    // on and under the desks. Every seat and book has its own depth.
    const notebook=(obj,x,y,z,angle,size=1,open=false)=>{
      obj.box(x,y+.014,z,.212*size,.028,.273*size,pick(paper),'schoolPanel',angle);
      obj.box(x,y+.031,z,.217*size,.007,.277*size,pick([0x79564b,0x6a8083,0x7d8966,0x9f8460]),'wood',angle);
      if(open){
        const dx=.092*size*Math.cos(angle),dz=-.092*size*Math.sin(angle);
        for(const q of [-1,1]){
          obj.box(x+q*dx,y+.052,z+q*dz,.187*size,.016,.255*size,pick(paper),'schoolPanel',angle,0,-q*.143);
          for(let j=0;j<7;j++){
            const dz0=(j-3)*.024*size;
            obj.box(x+q*dx+dz0*Math.sin(angle),y+.061,z+q*dz+dz0*Math.cos(angle),
              size*(j===6?.096:.141),.0014,.0022,0x73614e,'plain',angle,0,-q*.143);
          }
        }
      }
    };
    function desk(x,z,rot,features={}) {
      const D=frame(x,z,rot), H=G+.764;
      D.plane(0,G+.007,.136,2.14,1.624,0x423629,'contact',0,-Math.PI/2);
      for(const q of [-1,1])D.plane(q*.683,G+.009,0,.446,.924,0x443832,'contact',0,-Math.PI/2);
      const paint=pick([0x87a28b,0x6e8d77,0x77977e,0x759389]);
      // Opaque desk enclosure and book recess behind the apron.
      D.box(0,H,0,1.493,.061,.567,paint,'classroomPaint');
      D.box(0,H-.117,-.259,1.457,.197,.047,paint,'classroomPaint');
      D.box(0,H-.198,.013,1.421,.028,.441,0x7b8e79,'wood');
      D.box(0,H+.019,-.273,1.503,.028,.043,0x9a957f,'wood');
      for(const q of [-1,1]){
        const a=q*.673;
        D.box(a,H-.113,.022,.035,.194,.496,paint,'classroomPaint');
        for(const v of [-.191,.185])
          D.box(a,G+.324,v,.034,.652,.039,0x868c80,'metal');
        D.box(a,G+.024,.035,.049,.048,.566,0x756f5f,'metal');
      }
      D.box(0,G+.231,-.184,1.361,.031,.035,0x978c7a,'metal');
      if(features.notes){
        notebook(D,-.181,H+.033,.03,.13,1.247,true);
        notebook(D,.414,H+.034,.069,-.212,.945);
      }
      if(features.seats!==false){
        // Worn twin seats share a low wooden back, as in the 2011 view.
        const tilt=features.skew||0;
        for(const q of [-1,1]){
          const a=q*.382;
          D.box(a,G+.451,.637,.386,.033,.36,pick(wood),'wood',tilt);
          for (const x of [a-.153,a+.153])
            D.box(x,G+.233,.634,.035,.442,.038,0x6b7064,'metal');
          D.box(a,G+.043,.636,.397,.036,.048,0x7c7464,'metal');
          D.box(a+q*.214,G+.637,.831,.035,.396,.036,0x787462,'metal',0,.085);
        }
        for(const h of [.729,.818])D.box(0,G+h,.854,1.305,.084,.048,pick(wood),'wood',0,.079);
        for(const q of [-1,1])D.box(q*.584,G+.723,.885,.027,.038,.047,0x908777,'metal');
      }
      if(features.seats===false)D.block(0,.01,1.48,.55);
      else D.block(0,.30,1.476,1.174);
    }
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      const pos=i*3+j;
      if(pos===9)continue;
      desk([1.885,4.449,7.018][j]+(rnd()-.5)*.167,
        15.184+i*1.791+(rnd()-.5)*.178,(rnd()-.5)*.088,
        {notes:[1,2,4,8].includes(pos),seats:![6,11].includes(pos),skew:pos===8?.35:0});
    }
    desk(12.66,32.092,-Math.PI/2,{notes:true});
    // Rear bench piled on another desk, pushed to the window side.
    desk(1.812,21.692,.121,{seats:false});
    for(const x of [1.209,2.422]){
      for(const v of [21.54,21.952])
        box(x,G+1.117,v,.034,.619,.036,0x646756,'metal');
      box(x,G+.849,21.721,.051,.041,.604,0x827a61,'metal');
    }
    box(1.811,G+1.481,21.73,1.479,.145,.598,green,'classroomPaint');
    block(1.813,21.73,1.451,.584);
    // Cabinet shells have an open face aimed towards the desks; individual
    // slumped books have different widths, inclinations and losses.
    function cabinet(x,z,angle,lean=0){
      const C=frame(x,z,angle), width=1.42;
      C.plane(.07,G+.005,-.289,2.239,1.855,0x403930,'contact',0,-Math.PI/2);
      C.box(.9*lean,G+1.078,.22,width,2.154,.047,0x705038,'wood',0,0,-lean);
      for(const dx of [-.683,0,.683])C.box(dx+lean,G+1.076,0,.039,2.157,.47,pick(wood),'wood',0,0,-lean);
      for(let j=0;j<=5;j++){
        const y=.035+j*.418;
        C.box(y*lean,G+y,0,width,.033,.489,pick(wood),'wood',0,0,-lean);
        if(j===5)continue;
        for(const q of [-1,1]){
          if(rnd()<.319)continue;
          const n=1+Math.floor(rnd()*5);
          for(let k=0;k<n;k++){
            const wide=.188+rnd()*.12;
            C.box(y*lean+q*.347+(rnd()-.5)*.136,G+y+.037+k*.049,-.037,
                wide,.045,.243+rnd()*.139,pick(paper),'schoolPanel',rnd()*.47-.22,0,-lean+.035*k);
          }
        }
      }
      C.block(lean,0,width+Math.abs(lean)*2,.515);
    }
    cabinet(1.39,23.51,.037);
    cabinet(2.861,23.457,-.056);
    cabinet(7.21,23.434,.074,.248);
    box(6.337,1.061,23.172,.991,1.841,.083,0x916540,'wood',-.24,.148,.329);
    block(6.337,23.172,1.309,.316,-.24);
    wall(.284,8.925,G,1.678,23.836,23.89,0x86aa91);
    wall(.284,8.925,1.678,3.336,23.836,23.89,0xad9b77);
    wall(.31,8.924,G,1.736,10.269,10.317,0x79968d);
    box(4.38,1.935,10.383,3.497,1.295,.113,0x66543e,'wood');
    box(4.38,1.936,10.449,3.431,1.221,.044,0x344c47,'schoolPanel');
    box(4.38,1.342,10.514,3.469,.048,.122,0x997555,'wood');
    for(const x of [2.41,6.525])for(const z of [12.878,16.275,19.772,22.545])strip(x,z,0,z===19.772);
    // Paper, peeled mineral flakes and loose wooden strips are geometric.
    for(let j=0;j<153;j++){
      const x=.56+rnd()*8.07,z=10.72+rnd()*12.52;
      if(j%8===0)notebook({box},x,G+.007,z,TAU*rnd(),.95,rnd()>.48);
      else box(x,G+.023,z,.065+rnd()*.24,.021+rnd()*.026,.057+rnd()*.199,
        pick([0xa89b80,0x938875,0xc7c3ae,0xadac99]),'concrete',TAU*rnd(),.143*(rnd()-.5),.316*(rnd()-.5));
    }
    for(let j=0;j<161;j++){
      const x=9.322+rnd()**2*.836,z=10.69+rnd()*35.278;
      box(x,G+.014,z,.031+rnd()*.119,.015,.045+rnd()*.25,pick(paper),'concrete',rnd()*6.28,0,rnd()*.132);
    }
    for(let j=0;j<12;j++){
      const x=9.31+rnd()*.38,z=15.23+rnd()*29.08;
      box(x,G+.064,z,.046,.048,.584+rnd()*.531,0x887a68,'wood',rnd()*.48);
    }
    for(let j=0;j<31;j++){
      const x=1.23+rnd()*36.52,z=1.36+rnd()*7.68;
      box(x,G+.032,z,.11+rnd()*.27,.038,.13+rnd()*.26,pick(paper),'stone',rnd()*TAU);
    }
  };
})();
