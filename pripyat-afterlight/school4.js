/*
 * Middle School 4, Sportyvna 5A. Type 224-1-314, exterior.
 * OSM r2815667 (w209650393 / w209650392), raised part w783679736.
 * © OpenStreetMap contributors, ODbL 1.0; see tools/SCHOOL4.md.
 */
(()=>{
  'use strict';
  const site=window.PRIPYAT_MAP?.buildings?.find(v=>v.id==='r2815667');
  if(!site)return;
  const [x0,z0]=site.points[0],[x1,z1]=site.points[1];
  const yaw=Math.atan2(z0-z1,x1-x0),c=Math.cos(yaw),s=Math.sin(yaw);
  const local=(x,z)=>[c*(x-x0)-s*(z-z0),s*(x-x0)+c*(z-z0)];
  const world=(u,v)=>[x0+c*u+s*v,z0-s*u+c*v];
  // These two door nodes were dropped when simplifying collinear edges.
  // Restored from the same OSM snapshot and tangent plane as pripyat-map.js.
  const entries=[[7316863929,-798.79,-251.97],[7316863930,-802.45,-249.44]];
  const doors=entries.map(([,x,z])=>local(x,z)[0]);
  const mid=(doors[0]+doors[1])*.5;
  if(typeof window.cityElevation==='function'){
    const original=window.cityElevation,h=original(...world(24,-19));
    const pad=(x,z)=>{
      if(x< -850||x> -731||z< -294||z> -182)return original(x,z);
      const u=c*(x-x0)-s*(z-z0),v=s*(x-x0)+c*(z-z0);
      const t=(Math.max(-u,u-48,-41.12-v,v-11)-2.4)/8;
      if(t<=0)return h;
      if(t>=1)return original(x,z);
      return h+(original(x,z)-h)*t*t*(3-2*t);
    };
    pad.datum=original.datum;
    window.cityElevation=pad;
  }

  // Pale silicate brick in alternating stretcher and header courses. Continuous
  // metre coordinates let the bond pass across piers, lintels and sill strips.
  function finishes(m){
    if(!m.concrete||m.eduFourBrick)return;
    for(const mode of ['eduFourBrick','eduFourStone','eduFourPlaster']){
      const mat=m.concrete.clone();
      mat.normalScale.set(.27,.27);mat.roughness=.91;
      mat.customProgramCacheKey=()=>mode;
      mat.onBeforeCompile=shader=>{
        shader.uniforms.mossFour={value:m.stone.map};
        shader.uniforms.scarsFour={value:m.plaster.map};
        shader.uniforms.pitsFour={value:m.chips.map};
        shader.vertexShader='varying vec2 wallFour; varying vec3 posFour;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
          #include <uv_vertex>
          #ifdef USE_INSTANCING
            vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
            vec3 d=abs(normal.x)>.8?instanceMatrix[2].xyz:instanceMatrix[0].xyz;
            vec2 off=p.xz-vec2(${x0.toFixed(5)},${z0.toFixed(5)});
            posFour=vec3(dot(off,vec2(${c.toFixed(8)},${(-s).toFixed(8)})),p.y,dot(off,vec2(${s.toFixed(8)},${c.toFixed(8)})));
            wallFour=vec2(dot(p,normalize(d)),p.y);
            if(abs(normal.y)>.8)wallFour=p.xz;
            vMapUv=wallFour*.81;
            vNormalMapUv=vMapUv*1.63;
            vRoughnessMapUv=vMapUv;
          #endif`);
        shader.fragmentShader='varying vec2 wallFour; varying vec3 posFour; uniform sampler2D mossFour,scarsFour,pitsFour;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          vec3 grain=texture2D(map,vMapUv).rgb;
          vec2 off=posFour.xz*vec2(.113,.035);
          float runoff=texture2D(mossFour,wallFour*vec2(.91,.065)+grain.xy*.035+off).g;
          float water=texture2D(map,wallFour*vec2(.109,.026)+.068*grain.gr+off).r;
          float fissure=texture2D(scarsFour,wallFour*vec2(.363,.189)+.028*grain.gb+off).g;
          float coarse=texture2D(pitsFour,wallFour*vec2(.75,.566)+.024*grain.rb+off).g;
          float hue=.81+.227*smoothstep(.04,.196,runoff);
          float veil=.71+.323*smoothstep(.071,.186,fissure+.29*runoff);
          vec3 tint=diffuseColor.rgb;
          ${mode==='eduFourBrick'?`
            float row=floor(wallFour.y/.116);
            float brickPitch=mod(row,4.)<1.0 ? .137 : .269;
            vec2 brick=vec2(wallFour.x/brickPitch+.5*mod(row,2.),wallFour.y/.116);
            brick+=.067*(grain.gb-.14)+.087*(coarse-.131);
            vec2 d=abs(fract(brick+.5)-.5),fw=max(fwidth(brick),vec2(.0001));
            vec2 e=1.-smoothstep(vec2(.003/brickPitch,.019)-fw*.5,vec2(.006/brickPitch,.042)+fw*.5,d);
            float mortar=max(e.x,e.y)*(1.-smoothstep(.41,1.,max(fw.x,fw.y)));
            float seed=fract(sin(dot(mod(floor(brick),97.),vec2(23.01,18.717)))*717.21);
            float yellow=smoothstep(.62,1.,seed)*(1.-smoothstep(.021,.235,water));
            vec3 face=mix(tint,tint*vec3(.9,.69,.454),yellow);
            face*=.678+.181*seed+.77*grain+.383*coarse;
            float dark=.076+.37*runoff+.215*grain.g;
            diffuseColor.rgb=mix(face,vec3(dark,dark*.931,dark*.87),mortar)*hue*veil;
          `:`
            float fine=texture2D(pitsFour,wallFour*vec2(1.991,2.52)+off).r;
            float patches=.347*grain.g+.334*coarse+.441*fine+.338*water+.422*runoff;
            vec3 base=mix(vec3(.067,.054,.043),vec3(.364,.318,.223),smoothstep(.11,.29,coarse+.29*water));
            float loss=1.-smoothstep(.156,.207,patches);
            vec3 face=mix(tint,base,loss*${mode==='eduFourStone'?'.35':'.87'});
            diffuseColor.rgb=face*(.467+1.436*grain+.923*fine+.94*coarse)*veil*hue;
          `}
          // Shade under the recessed bay and along the undercroft soffit.
          float deep=smoothstep(2.42,5.,posFour.x)*(1.-smoothstep(43.,46.,posFour.x));
          float cover=smoothstep(-.4,.9,posFour.z)*(1.-smoothstep(4.01,11.06,posFour.z));
          diffuseColor.rgb*=1.-.401*deep*cover*(1.-smoothstep(3.35,4.37,posFour.y));
        `);
      };
      m[mode]=mat;
    }
  }

  window.buildSchoolFour=(w,a)=>{
    finishes(w.materials);
    const oldCell=w.cell,oldLayer=w.layer;w.cell=104;
    w.schoolFourBounds=Zone.bounds(a.points);
    const b=w.builder(x0,z0,yaw),{box,plane,rod,block}=b;
    const frame=(u,v,rot=0)=>w.builder(...world(u,v),yaw+rot);
    const X=47.884,A=2.658,B=45.866,V=10.898,Q=-41.076,PI=Math.PI;
    const G=.84,H=3.325,R=G+4*H,top=11.249,soffit=3.449;
    const span=4.282,sideL=mid-span,sideR=mid+span;
    const landing=1.228,step=.346,tip=landing+step*4;
    const white=0xe1dfd3,cream=0xddd8c9,ivory=0xd7d0bc,mocha=0x8c8275,grey=0x818076;
    const steel=0x5d5a50,rust=0x684330,soot=0x38302a,green=0x6a8076;
    let seed=2815667;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const pick=arr=>arr[Math.floor(arr.length*rand())];
    const colors=[0xd5cfbe,0xb7af97,0xb8b4a9,0xcac1ab,0x9d9587];
    const survey=w.schoolFourSurvey={entries,stories:4,portico:0,bays:7,panes:0,openings:0};
    const wall=(l,r,lo,hi,p,q,col=white,mat='eduFourBrick')=>{
      if(r<=l||hi<=lo||q<=p)throw Error('Empty school 4 shell');
      box((l+r)*.5,(lo+hi)*.5,(p+q)*.5,r-l,hi-lo,q-p,col,mat);
    };
    const mask=(l,r,v,t)=>block((l+r)*.5,(t+v)*.5,r-l,t-v);
    const shade=(x,z,w,d,y=.052)=>plane(x,y,z,w,d,0xc1b8aa,'contact',0,-PI/2);
    // Keep the interior void in the physical, occlusion and collision models.
    // Do not block the upper hall's whole footprint at street level.
    const shell=[0,5,6,7].map(i=>a.points[i]),court=a.holes[0];
    const backL=13.962,backR=31.944,backDepth=2.69;
    const ground=[shell[0],shell[1],shell[2],world(backR,Q+.021),
      world(backR,Q+backDepth),world(backL,Q+backDepth),world(backL,Q+.021),shell[3]];
    w.field.register(ground,'wall',[court]);
    // The two wings at the ends of the passage have windows on its inner side.
    const rooms=4.688;
    mask(A,sideL,0,rooms);mask(sideR,B,0,rooms);
    const guard=w.field.stepAt?.bind(w.field);
    w.field.stepAt=(x,z)=>{
      if(x> -812&&x< -793&&z> -260&&z< -241){
        const [u,v]=local(x,z);
        if(u>=sideL&&u<=sideR&&v>=0&&v<=tip){
          return G*Math.min(5,1+Math.floor((tip-v)/step))/5+.038;
        }
      }
      return guard?.(x,z)||0;
    };
    function slab(poly,h,material,col,holes=[]){
      w.parcel(poly,h,material,col,3.54,holes);
      const ring=arr=>arr.map(p=>new THREE.Vector2(...p)),shape=ring(poly),cuts=holes.map(ring);
      const source=poly.concat(...holes);
      for(const f of THREE.ShapeUtils.triangulateShape(shape,cuts)){
        const tri=f.map(i=>[source[i][0],h-.202,source[i][1]]);
        w.triangle('paving',...tri,...tri.map(p=>[p[0]/3.27,p[2]/3.27]),0x827967);
      }
    }
    for(let i=0;i<5;i++)slab(i?shell:ground,
      G+.038+H*i,i===4?'road':'terrazzo',i===4?0x8a867d:0x938776,[court]);
    const canopy=[1,2,3,4].map(i=>a.points[i]);
    slab(canopy,top,'road',0x757165);
    const split=G+H+.038;
    // Internal shadow returns behind the two outer rows, not a fictional
    // accessible classroom layout. The rear court stays open to the sky.
    wall(5.899,6.142,G,R,-38.716,-1.31,0x716955,'eduFourPlaster');
    wall(41.47,41.72,G,R,-39.082,-.92,0x776a57,'eduFourPlaster');
    wall(6.08,41.69,G,R,-35.622,-35.36,0x746e5f,'eduFourPlaster');
    wall(6.07,41.71,G,R,-4.74,-4.522,0x837963,'eduFourPlaster');
    for(let i=0;i<4;i++){
      const v=-8.137-i*7.864;
      wall(.398,12.113,G,R,v,v+.181,0x766c61,'eduFourPlaster');
      wall(35.863,X-.372,G,R,v,v+.184,0x746763,'eduFourPlaster');
    }
    // 'f' is outward facing. All openings cut completely through their wall;
    // rough sill, lintel, fragments of glass and timber sash are independent.
    function casement(f,x,y,width,h,sections=2,keep=.47,fan=true){
      const color=pick(colors),half=width*.5,split=fan?h-.404:h;
      f.box(x,y-.05,-.109,width+.119,.081,.349,mocha,'metal',0,-.041);
      f.box(x,y+h+.063,-.176,width+.259,.114,.392,0xc6bfaf,'eduFourStone');
      if(rand()<.061&&keep<.6)return;
      for(const side of [-1,1]){
        f.box(x+side*(half-.04),y+.5*h,-.166,.084,h,.144,color,'wood');
        f.box(x,y+.5*h+side*(.5*h-.034),-.167,width-.1,.073,.133,color,'wood');
      }
      if(fan)f.box(x,y+split,-.161,width-.106,.065,.142,color,'wood');
      for(let j=0;j<sections;j++){
        const a=x-half+j*width/sections,b=a+width/sections;
        if(j>0)f.box(a,y+h*.5,-.177,.081,h-.09,.147,color,'wood');
        const pane=(lo,hi,survival)=>{
          if(rand()>=survival)return;
          f.plane((a+b)*.5,y+(hi+lo)*.5,-.179,b-a-.086,hi-lo,0xffffff,'vitre');
          survey.panes++;
        };
        pane(.067,split-(fan?.034:.061),keep);
        if(fan)pane(split+.031,h-.069,keep+.222);
      }
    }
    function row(f,len,start,end,holes,{base=true,tint=white,cap=true}={}){
      const fill=(a,b,y,top,col=tint,mat='eduFourBrick',d=.41)=>{
        if(b>a+.001&&top>y+.001)f.box((a+b)*.5,(y+top)*.5,-.5*d,b-a,top-y,d,col,mat);
      };
      if(!start&&base){
        let left=0;
        const plinth=right=>{
          const x=(left+right)*.5,w=right-left;
          fill(left,right,-.11,G-.092,grey,'eduFourStone',.433);
          f.box(x,G-.095,-.154,w,.088,.473,0xb7b09d,'eduFourStone');
          f.box(x,G-.044,-.143,w,.031,.508,mocha,'metal',0,-.049);
        };
        for(const [x,width,,kind] of holes)if(kind==='exit'){
          plinth(x-width*.5);left=x+width*.5;
        }
        plinth(len);
      }
      for(let k=start;k<end;k++){
        let q=0;
        const y=k*H+G,next=y+H;
        for(const [x,width,n,kind] of holes){
          const l=x-width*.5,r=x+width*.5;
          if(l<q-.001||r>len)throw Error('Inconsistent aperture '+x+' / '+len);
          fill(q,l,y,next);
          if(!k&&kind==='exit'){
            fill(l,r,y+1.621,next);
            f.box(x,1.309,-.215,width,2.41,.146,0x514b44,'wood');
            for(const sign of [-1,1]){
              f.box(x+sign*(width*.5-.056),1.33,-.105,.107,2.4,.139,0x7d7462,'metal');
              f.box(x+sign*.076,1.154,-.118,.019,.286,.076,0x898077,'metal');
            }
            f.box(x,2.612,.257,width+.731,.158,.886,0xa9a190,'eduFourStone');
            f.box(x,2.712,.242,width+.832,.061,.936,steel,'metal');
          }else if(!k&&kind==='blank')fill(l,r,y,next);
          else{
            const short=kind==='stair',sill=y+(short?1.044:.74),height=short?1.472:1.885;
            fill(l,r,y,sill);fill(l,r,sill+height,next);
            casement(f,x,sill,width,height,n,.333+.105*k,!short);
          }
          survey.openings++;q=r;
        }
        fill(q,len,y,next);
      }
      if(cap){
        fill(0,len,R,R+.439,tint,'eduFourBrick',.294);
        f.box(len*.5,R+.476,-.121,len+.069,.078,.426,0x665f55,'metal');
        f.box(len*.5,R+.388,-.337,len,.085,.133,soot,'eduFourStone');
      }
    }
    const east=frame(X,0,PI/2),west=frame(0,Q,-PI/2),rear=frame(X,Q,PI);
    // Ten classroom axes plus the narrower stair on the end wall, as seen
    // in the historic view from above the courtyard of Sportyvna Street.
    const wing=[[3.026,1.662,1,'exit']];
    for(let k=0;k<10;k++)wing.push([7.03+k*3.16,2.003,2]);
    row(east,-Q,0,4,wing);
    row(west,-Q,0,4,wing.slice().reverse().map(([x,width,n,j])=>[-Q-x,width,n,j]));
    for(const f of [east,west]){
      for(let i=0;i<10;i++){
        const x=f===east?5.39+3.16*i:-Q-5.39-3.16*i;
        f.box(x,(R+G)*.5,.075,.29,R-G+.194,.177,cream,'eduFourBrick');
        f.box(x,R+.384,.036,.34,.399,.318,cream,'eduFourBrick');
        f.box(x,R+.604,.047,.398,.062,.371,steel,'metal');
      }
    }
    // The opposite elevation changes from narrow pairs to three broad bays
    // above three dark recesses. Their depth is not dimensioned in imagery.
    const narrow=(n,dx)=>Array.from({length:n},(_,i)=>[dx+(i+.5)*3.148,2.106,2]);
    const last=narrow(4,1.012),first=narrow(5,.066);
    const W=(backR-backL)/3,wide=Array.from({length:3},(_,k)=>[X-backR+(k+.5)*W,4.558,3]);
    row(rear,X,1,4,first.concat(wide,last.map(([x,...t])=>[x+X-backL,...t])));
    row(rear,X-backR,0,1,first,{cap:false});
    row(frame(backL,Q,PI),backL,0,1,last,{cap:false});
    row(frame(backR,Q+backDepth,PI),backR-backL,0,1,wide.map(([x,...v])=>[x-X+backR,...v]),{cap:false});
    for(let i=0;i<=3;i++){
      const u=backL+W*i;
      wall(u-.412,u+.412,0,split-.172,Q,Q+backDepth,cream);
      mask(u-.411,u+.411,Q,Q+backDepth);
      wall(u-.443,u+.443,.021,G,Q-.039,Q+backDepth,grey,'eduFourStone');
    }
    wall(backL,backR,split-.405,split,Q,Q+backDepth,0xa59e89,'eduFourStone');
    const lights=(n,len,width)=>Array.from({length:n},(_,i)=>[(i+.5)*len/n,width,2]);
    const inner=[
      [12.49,-9.717,PI/2,21.359],[35.524,-31.076,-PI/2,21.359]
    ];
    // Reversed contours face into the light well.
    row(frame(12.49,-31.076,0),23.034,0,4,lights(6,23.034,2.677),{tint:cream});
    row(frame(35.524,-9.717,PI),23.034,0,4,lights(6,23.034,2.674),{tint:cream});
    for(const [u,v,r,len] of inner)row(frame(u,v,r),len,0,4,lights(5,len,2.926),{tint:cream});
    // Elevated end block. There is a classroom band and higher annex roof
    // behind the hall. Preserve the actual void under the front, not a plinth.
    row(frame(0,0),X,1,4,[[4.16,1.244,1,'stair'],[9.249,1.332,1,'stair'],
      ...Array.from({length:6},(_,k)=>[16.072+k*3.16,2.536,2,'stair']),
      [38.626,1.332,1,'stair'],[43.816,1.244,1,'stair']],{tint:cream});
    wall(0,sideL,-.062,split,-.307,.012,ivory);
    wall(sideR,X,-.062,split,-.307,.012,ivory);
    for(const [l,r] of [[0,A],[B,X]]){
      wall(l,r,-.053,.779,-.341,.026,grey,'eduFourStone');
      wall(l,r,.778,.824,-.349,.088,mocha,'metal');
    }

    // Side rooms face the shaded walk. Both masonry ends carry the lower
    // horizontal four-light window next to the transverse passage (photo 01).
    for(const [l,r] of [[A,sideL],[sideR,B]]){
      const f=frame(l,rooms);
      row(f,r-l,0,1,lights(4,r-l,2.218),{cap:false});
      for(let j=0;j<4;j++){
        const x=l+(r-l)*(j+.5)/4;
        box(x,1.219,rooms-.695,1.873,.59,.126,0x59716a,'metal');
        for(let i=0;i<9;i++)box(x+(i-4)*.183,1.236,rooms-.618,.047,.514,.074,0x798876,'metal');
      }
      for(const x of [l,r]){
        const f=x===l?frame(x,0,-PI/2):frame(x,rooms,PI/2);
        // Full-height return beside the entrance; real glazing on the ends.
        if(x!==A&&x!==B){
          wall(x+(x===l?0:-.328),x+(x===l?.328:0),-.026,soffit,.025,rooms,cream);
          box(x,.419,rooms*.5,.087,.804,rooms,grey,'eduFourStone');
          box(x,.815,rooms*.5,.139,.04,rooms,mocha,'metal');
          continue;
        }
        f.box(rooms*.5,.376,-.187,rooms,.828,.44,grey,'eduFourStone');
        f.box(rooms*.5,.815,-.132,rooms,.052,.553,mocha,'metal');
        f.box(rooms*.5,1.063,-.188,rooms,.445,.377,white,'eduFourBrick');
        f.box(rooms*.5,3.051,-.188,rooms,.981,.377,white,'eduFourBrick');
        for(const q of [-1,1])f.box(rooms*.5+q*(rooms*.5-.279),1.928,-.187,.558,1.291,.374,white,'eduFourBrick');
        casement(f,rooms*.5,1.283,rooms-1.11,1.279,4,.34,false);survey.openings++;
      }
      wall(l,r,.748,.858,0,rooms,grey,'eduFourStone');
    }

    // Seven-bay composition from the open elevation of 224-1-314. The short
    // sides are solid at upper level. No glazing is painted over a solid wall.
    const pierW=1.077,pierD=1.325,start=A+pierW*.5,end=B-pierW*.5,pitch=(end-start)/7;
    const hallFace=V-.358;
    const lower=[5.383,6.672],upper=[7.479,9.426],hallFloor=split+.087;
    wall(A,B,soffit,split,.04,V-.188,0xc0bcae,'eduFourPlaster');
    wall(A,B,split,lower[0],hallFace-.384,hallFace,white);
    wall(A,B,lower[1],upper[0],hallFace-.384,hallFace,cream);
    wall(A,B,upper[1],top,hallFace-.384,hallFace,cream);
    wall(A,B,top,top+.066,hallFace-.417,hallFace+.045,steel,'metal');
    for(const x of [A,B-.408]){
      wall(x,x+.408,soffit,top,-.02,hallFace,white);
      wall(x-.034,x+.445,top,top+.084,-.057,hallFace+.026,steel,'metal');
    }
    for(let i=0;i<7;i++){
      const left=start+i*pitch,right=left+pitch;
      for(const [lo,hi] of [lower,upper]){
        casement(frame(left,hallFace),pitch*.5,lo,pitch-1.144,hi-lo,i===3?4:3,.514,lo===upper[0]);
        survey.openings++;
        for(const x of [left+.493,right-.493])box(x,(lo+hi)*.5,hallFace-.194,.176,hi-lo,.387,white,'eduFourBrick');
      }
      // Individual jointed concrete soffit panels and cast beam at each bay.
      for(let j=0;j<5;j++){
        const x=left+(j+.5)*pitch/5;
        box(x,soffit-.054,(V-.132)*.5,pitch/5-.019,.112,V-.168,
          pick([0xb4b3ad,0xb7b4af,0xc0bfb4,0xb9b4a9]),'eduFourPlaster');
      }
      box((left+right)*.5,soffit-.155,V-.902,pitch,.32,.567,0xaaa593,'eduFourStone');
      box((left+right)*.5,soffit-.133,rooms-.144,pitch,.297,.412,0xa9a492,'eduFourStone');
      for(const x of [left+.218,right-.218])box(x,soffit-.193,7.144,.079,.094,4.981,0x766e5b,'eduFourStone');
    }
    // Real brick returns on the eight piers. The setback mortar core does
    // not protrude through the physical face. Kept in a single instanced batch.
    const bricks=[0xddd8c9,0xc6c0b1,0xd3cdbf,0xbbb5a3,0xcecbb8,0xd9d4c6,0xc9c3b4];
    const pierZ=V-pierD/2;
    for(let i=0;i<8;i++){
      const x=start+i*pitch;
      mask(x-pierW/2-.022,x+pierW/2+.022,pierZ-pierD/2-.028,pierZ+pierD/2+.028);
      box(x,.36,pierZ,pierW+.028,.815,pierD+.047,0x787272,'eduFourStone');
      box(x,.784,pierZ,pierW+.116,.064,pierD+.127,0xb5ab96,'eduFourStone');
      box(x,.822,pierZ,pierW+.139,.025,pierD+.148,0x988772,'metal');
      box(x,2.142,pierZ,pierW-.059,2.632,pierD-.061,0x635c50,'eduFourStone');
      box(x,(soffit+top)*.5,pierZ,pierW,top-soffit,pierD,cream,'eduFourBrick');
      box(x,top+.049,pierZ,pierW+.075,.104,pierD+.117,steel,'metal');
      box(x,soffit-.072,pierZ,pierW+.053,.143,pierD+.081,0xb4aa96,'eduFourStone');
      box(x,soffit-.128,7.074,.44,.157,4.965,0xb1a389,'eduFourStone');
      const course=(soffit-.143-.834)/21;
      for(let j=0;j<21;j++){
        const y=.834+(j+.5)*course;
        for(const face of [-1,1]){
          const full=j%2===0;
          const n=full?4:3,step=(pierW-(full?0:.24))/n;
          for(let k=0;k<n;k++){
            const l=(k-(n-1)*.5)*step,d=.114+.009*rand();
            box(x+l,y,pierZ+face*(pierD/2-.057),step-.009,course-.008,d,pick(bricks),'eduFourStone');
          }
          const m=full?4:5,side=(pierD-(full?.242:0))/m;
          for(let k=0;k<m;k++){
            const l=(k-(m-1)*.5)*side,d=.112+.011*rand();
            box(x+face*(pierW/2-.057),y,pierZ+l,d,course-.009,side-.01,pick(bricks),'eduFourStone');
          }
        }
      }
      shade(x,pierZ,pierW+1.764,pierD+1.61);
      survey.portico++;
    }
    // Double-height assembly hall visible through the two stacked ribbons
    // of windows. The stage and relief panels refer to photograph 13. Only
    // fragments are visible from outside and their placement is interpretive.
    wall(A+.41,B-.411,split,hallFloor,.01,hallFace-.399,0x827363,'wood');
    wall(A+.432,A+3.156,hallFloor,hallFloor+.536,.221,9.963,0x825c43,'wood');
    wall(A+.399,A+.591,hallFloor+.533,top-.394,.04,hallFace-.433,0xb8ac96,'eduFourPlaster');
    for(let i=0;i<3;i++){
      const z=5.17+(i-1)*1.798;
      box(A+.621,hallFloor+2.189,z,.094,3.14+(i===1?.851:0),1.748,0xbcae94,'eduFourPlaster');
      box(A+.663,hallFloor+1.96,z,.045,.055,1.744,mocha,'wood');
    }
    wall(A+.402,B-.411,top-.397,top-.293,.02,hallFace-.405,0x897f6c,'eduFourPlaster');
    for(let i=1;i<7;i++){
      const x=start+i*pitch;
      box(x,top-.568,5.195,.297,.384,10.331,0x968870,'eduFourStone');
      for(let j=0;j<3;j++)box(x-1.249,top-.441,2.542+j*2.612,.605,.114,1.301,0xc6c2b9,'metal');
    }

    // Paired recessed entries beneath the large volume. Positions are OSM
    // observations. Rises, number of treads, landing and closed leaves are
    // estimates. No invisible interior teleport or cut-through to the court.
    const doorWidth=1.911;
    const doorY=G+.038,doorH=2.295;
    let jamb=sideL;
    for(const x of doors){
      wall(jamb,x-doorWidth/2,.017,split,-.414,.021,cream);
      wall(x-doorWidth/2,x+doorWidth/2,doorY+doorH,split,-.413,.022,ivory);
      for(const d of [-1,1]){
        const px=x+d*doorWidth*.246;
        box(px,doorY+.39,-.162,doorWidth*.492,.781,.123,0x71634b,'wood');
        box(px,doorY+1.224,-.26,doorWidth*.46,1.106,.037,0x474133,'eduFourStone');
        plane(px,doorY+1.264,-.146,doorWidth*.385,.938,0xffffff,'vitre');
        box(px,doorY+1.99,-.157,doorWidth*.495,.628,.128,0x847862,'wood');
        for(const dir of [-1,1])box(px+dir*doorWidth*.223,doorY+doorH*.5,-.106,.086,doorH,.14,0x776b55,'wood');
        for(const h of [.72,1.736,2.249])box(px,doorY+h,-.104,doorWidth*.475,.112,.146,mocha,'wood');
        const u=x+d*.169;
        for(const h of [.927,1.241])rod(u,doorY+h,-.051,u,doorY+h,.086,.016,steel,'metal');
        rod(u,doorY+.92,.086,u,doorY+1.258,.086,.02,mocha,'metal');
      }
      box(x,doorY-.039,-.067,doorWidth+.191,.092,.454,mocha,'metal');
      survey.openings++;jamb=x+doorWidth/2;
    }
    wall(jamb,sideR,.017,split,-.413,.021,ivory);
    wall(sideL,sideR,.02,doorY,-.452,landing,0x887f71,'eduFourStone');
    for(let i=0;i<4;i++){
      const back=landing+i*step,h=.038+(4-i)*G/5;
      wall(sideL+.03,sideR-.03,.01,h,back,back+step,0x91877d,'eduFourStone');
      box(mid,h-.034,back+step-.011,sideR-sideL-.004,.071,.104,0xb5a892,'civicMasonry');
    }
    for(const x of [sideL+.127,mid,sideR-.127]){
      const root=landing+.007;
      mask(x-.056,x+.056,.167,tip+.022);
      for(const [v,h] of [[.244,doorY],[root,doorY],[tip-.393,.366],[tip-.056,.211]]){
        rod(x,h-.084,v,x,h+.836,v,.024,rust,'rust',8);
        box(x,h+.002,v,.129,.054,.107,steel,'metal');
      }
      for(const y of [.29,.865]){
        rod(x,doorY+y,.168,x,doorY+y,root,.0242,steel,'rust',8);
        rod(x,doorY+y,root,x,.206+y,tip+.057,.0242,steel,'rust',8);
      }
    }
    // Two small roof stacks and a projecting end pilaster at the stair.
    for(const x of [2.414,43.941]){
      box(x,R+.666,-3.261,1.815,1.464,2.178,ivory,'eduFourBrick');
      box(x,R+1.381,-3.261,2.066,.118,2.431,mocha,'eduFourStone');
      for(let i=0;i<5;i++)box(x,R+1.072+i*.049,-2.163,1.364,.026,.072,0x574e46,'metal');
      box(x,R+.106,-27.21,1.097,.846,1.681,cream,'eduFourBrick');
      box(x,R+.571,-27.21,1.238,.087,1.901,steel,'metal');
    }
    for(const x of [A-.216,B+.216]){
      box(x,(R+.056)*.5,.147,.477,R+.083,.377,cream,'eduFourBrick');
      box(x,R+.174,.137,.559,.204,.529,mocha,'eduFourStone');
      mask(x-.258,x+.258,.001,.374);
    }
    // Sparse pioneer growth at the ends. Preserve the two mapped pedestrian
    // surfaces in cityGround; only add a floor inside the rear recess.
    const rearCourt=[[backL,Q],[backR,Q],[backR,Q+backDepth],[backL,Q+backDepth]].map(p=>world(...p));
    w.field.register(rearCourt,'paving');w.parcel(rearCourt,.038,'paving',0x9c9b8a,3.22);
    const apron=[[backL,-42.411],[backR,-42.22],[backR,Q],[backL,Q]].map(p=>world(...p));
    w.field.register(apron,'paving');w.parcel(apron,.038,'paving',0xaba493,3.648);
    for(const [u,v,h,type] of [[51.254,-5.982,15.37,3],[51.67,-6.399,10.57,2],[50.97,-9.376,4.816,1],
      [51.261,-21.981,13.4,1],[-3.31,-8.619,12.331,2],[4.155,18.596,10.993,3],
      [35.318,24.486,6.258,1],[43.468,18.582,4.615,1],[15.809,-16.517,9.187,1],
      [32.673,-24.666,7.924,3],[50.848,12.924,2.506,3],[-1.475,7.926,2.826,0]]){
      const [x,z]=world(u,v);
      w.trees.push({x,z,h,type,yaw:rand()*PI*2,shade:.8+rand()*.16,variant:Math.floor(3*rand())});
      if(h>=3.3)block(u,v,.02*h,.02*h);
      shade(u,v,.319*h,.301*h);
    }
    w.layer='detail';
    for(let i=0;i<7;i++){
      const x=start+(i+.5)*pitch;
      shade(x,6.747,11.551,8.566);
      for(let k=0;k<23;k++){
        const u=x+pitch*(rand()-.5),v=k<15?9.071+rand()*1.27:5.064+rand()*.891;
        const d=.025+rand()*.081;
        box(u,.043+d*.217,v,d*.731,d*.634,d*1.573,pick([0x81694d,0xaf9e7a,0x776350]),
          'civicMasonry',rand()*PI,rand()*.172,rand()*.18);
      }
    }
    for(const x of [A+.34,B-.354]){
      for(let i=0;i<18;i++){
        const v=4.771+rand()*.909,u=x+rand()-.5;
        const h=.271+rand()*.936;
        rod(u,.01,v,u+.19*rand(),h,v-.291*rand(),.009,0x66573e,'wood',4);
      }
    }
    w.layer=oldLayer;w.cell=oldCell;
  };
})();
