/*
 * Prypiat, music school, Kurchatova 4А. 224-2-2, exterior.
 * © OpenStreetMap contributors, ODbL 1.0; w84141772 / w782575242.
 * Interpretive 3D relief and portico, no image geometry. See tools/MUSIC.md.
 */
(()=>{
  'use strict';
  const site=window.PRIPYAT_MAP?.buildings?.find(v=>v.id==='w84141772');
  if(!site)return;
  // Both ends of the mapped artwork, before collinear points were discarded.
  // Local x runs along the *short* facade, +z looks out of the doorway.
  const ends=[[7307839125,232.55,-179.63],[7307839124,242.91,-164.74]];
  const [,a,b]=ends[0],[,d,e]=ends[1],x0=(a+d)*.5,z0=(b+e)*.5;
  const yaw=Math.atan2(b-e,d-a),c=Math.cos(yaw),s=Math.sin(yaw),PI=Math.PI;
  const local=(x,z)=>[c*(x-x0)-s*(z-z0),s*(x-x0)+c*(z-z0)];
  const world=(x,z)=>[x0+c*x+s*z,z0-s*x+c*z];
  const point=([x,y,z])=>[x0+c*x+s*z,y,z0-s*x+c*z];
  const form=(w,x,z,ry=0)=>w.builder(...world(x,z),yaw+ry);
  // One grade for both wings. Ease into the existing survey, preserving the
  // cinema's own footprint on the other side of the narrow connector.
  if(typeof window.cityElevation==='function'){
    const original=window.cityElevation,h=original(...world(-4,-6));
    const pad=(x,z)=>{
      if(x<189||x>280||z< -234||z> -140)return original(x,z);
      const u=c*(x-x0)-s*(z-z0),v=s*(x-x0)+c*(z-z0);
      const t=Math.max((-36.6-u)/6,(u-11)/6,(-26-v)/4.3,(v-15)/7);
      if(t<=0)return h;
      if(t>=1)return original(x,z);
      return h+(original(x,z)-h)*t*t*(3-2*t);
    };
    pad.datum=original.datum;
    window.cityElevation=pad;
  }

  function finishes(m){
    if(!m.concrete||m.musicStone)return;
    const stone=m.musicStone=m.concrete.clone();
    stone.normalScale.set(.27,.27);stone.roughness=.85;
    stone.customProgramCacheKey=()=> 'music-limestone-v1';
    stone.onBeforeCompile=shader=>{
      shader.uniforms.mPatina={value:m.stone.map};
      shader.uniforms.mPits={value:m.chips.map};
      shader.vertexShader='varying vec3 mPosition; varying vec2 mWall;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        #ifdef USE_INSTANCING
          vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
          vec3 dir=abs(normal.x)>.8?instanceMatrix[2].xyz:instanceMatrix[0].xyz;
          vec2 off=p.xz-vec2(237.73,-172.185);
          mPosition=vec3(dot(off,vec2(${c.toFixed(8)},${(-s).toFixed(8)})),p.y,dot(off,vec2(${s.toFixed(8)},${c.toFixed(8)})));
          mWall=abs(normal.y)>.8?mPosition.xz:vec2(dot(p,normalize(dir)),p.y);
          vMapUv=mWall*.677;
          vNormalMapUv=mWall*1.17;
          vRoughnessMapUv=vMapUv;
        #endif`);
      shader.fragmentShader='varying vec3 mPosition; varying vec2 mWall; uniform sampler2D mPatina,mPits;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 grain=texture2D(map,vMapUv).rgb;
        float pit=texture2D(mPits,mWall*.534+grain.gb*.026).g;
        float water=texture2D(mPatina,mWall*vec2(.199,.069)+grain.gr*.043).g;
        float streak=texture2D(mPatina,mWall*vec2(1.34,.138)+.052*grain.gb).g;
        float dirt=.68+.372*smoothstep(.03,.213,water+.44*streak);
        float age=.542+1.57*grain.r+.693*pit+.46*streak;
        float porch=(1.-smoothstep(8.7,10.,abs(mPosition.x)))*smoothstep(-5.,-3.,mPosition.z)
                    *(1.-smoothstep(-1.6,.6,mPosition.z))*(1.-smoothstep(2.94,3.54,mPosition.y));
        vec3 stain=mix(vec3(.79,.718,.587),vec3(1.),smoothstep(.067,.27,pit+.7*water));
        float rising=1.-smoothstep(.48,1.97,mPosition.y+(.72*grain.r+.32*pit));
        float wash=1.-smoothstep(.095,.21,water+streak*.32);
        diffuseColor.rgb*=stain*age*dirt*(1.-.492*porch)*(1.-.23*wash*rising);
      `);
    };
    // Small hand-cut glass tiles follow the UV of each curved profile, not a
    // photograph projected from one viewpoint. Fade the joints before aliasing.
    const tile=m.musicSmalt=new THREE.MeshStandardMaterial({
      map:m.concrete.map,normalMap:m.concrete.normalMap,normalScale:new THREE.Vector2(.29,.29),
      side:THREE.DoubleSide,roughness:.48,vertexColors:true
    });
    tile.customProgramCacheKey=()=> 'music-smalt-v1';
    tile.onBeforeCompile=shader=>{
      shader.uniforms.mPatina={value:m.stone.map};
      shader.fragmentShader='uniform sampler2D mPatina;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 grain=texture2D(map,vMapUv*1.84).rgb;
        float drip=texture2D(mPatina,vMapUv*vec2(.81,.248)).g;
        vec2 uv=vMapUv*vec2(37.8,53.2);
        vec2 fw=max(fwidth(uv),vec2(.001));
        uv+=.21*(grain.rb-.12)+vec2(.27*mod(floor(uv.y),3.),0.);
        vec2 id=mod(floor(uv),253.);
        vec2 d=abs(fract(uv)-.5);
        float joint=max(smoothstep(.414-fw.x*.44,.486+fw.x*.44,d.x),smoothstep(.416-fw.y*.44,.486+fw.y*.44,d.y));
        float rnd=fract(sin(dot(id,vec2(23.01,18.717)))*717.21);
        vec3 shade=diffuseColor.rgb;
        vec3 cobalt=vec3(.076,.124,.295), copper=vec3(.477,.202,.095);
        vec3 tint=rnd>.931?copper:rnd<.109?cobalt:rnd>.796?vec3(.708,.71,.64):shade;
        float fade=1.-smoothstep(.48,2.1,max(fw.x,fw.y));
        shade=mix(shade*.91,mix(shade,tint,.85)*(.72+.524*rnd),fade);
        float worn=.67+1.19*grain.g+.64*drip;
        vec2 wetUV=vMapUv*vec2(.457,.081)+grain.rg*.072;
        float veil=texture2D(mPatina,wetUV).g;
        float runoff=smoothstep(.04,.211,veil+.26*drip);
        diffuseColor.rgb=shade*worn*(1.-.41*joint*fade)*(.75+.347*runoff);
      `);
    };
  }

  function relief(w,stats){
    // Dimensions come from the surveyed span and the front view, not from an
    // assumption that the album's 2000×420 is a measured facade rectangle.
    const h=5.21,low=3.152;
    const milk=0xd4cab6,silver=0xbcbeb3,flax=0xcdbb96,dusk=0x6a7191,slate=0x6a7289;
    const lake=0x758cac,cobalt=0x35527c,indigo=0x293d5d,rose=0xb6968e,umber=0x6f5650;
    const tri=(A,B,C,colour)=>{
      const p=V=>point([V[0],V[1]+low,V[2]]);
      const uv=V=>V.length===5?[V[3],V[4]]:[V[0],V[1]];
      w.triangle('musicSmalt',p(A),p(B),p(C),uv(A),uv(B),uv(C),colour);
      stats.reliefTriangles++;
    };
    const quad=(A,B,C,D,col)=>{tri(A,B,C,col);tri(C,D,A,col)};
    const panel=(xl,xr,y0,y1,z,color)=>quad([xl,y0,z],[xr,y0,z],[xr,y1,z],[xl,y1,z],color);
    panel(-9.07,9.07,0,h,-.039,slate);
    // Closed half-round flutes, including returns at the top and at each
    // hanging mouth. UV along the arc keeps the individual courses visible.
    function pipe(x,y0,y1,r,col,depth=.293,z=-.052){
      const N=15,verts=(i,y)=>{
        const t=i/N*PI;
        return [x-r*Math.cos(t),y,z+depth*Math.sin(t),x+r*(t-PI*.5),y];
      };
      for(let i=0;i<N;i++){
        const a=verts(i,y0),b=verts(i+1,y0),c=verts(i+1,y1),d=verts(i,y1);
        quad(a,b,c,d,i===0||i===N-1?slate:i>N*.69?lake:col);
        const cap=(u,v)=>[u[0],u[1],u[2],u[0],u[2]+v];
        tri([x,y0,z,x,y0+z],cap(b,y0),cap(a,y0),y0>.02?indigo:dusk);
        tri([x,y1,z,x,y1+z],cap(d,y1),cap(c,y1),milk);
      }
      stats.flutes++;
    }
    function row(start,width,lower,upper,cols,depth=.296,z=-.055){
      for(let i=0,n=Math.max(lower.length,upper.length);i<n;i++){
        const lo=lower[i%lower.length],hi=upper[i%upper.length];
        pipe(start+(i+.5)*width,lo,hi,width*.522,cols[i%cols.length],depth,z);
      }
    }
    // A convex cap with a separate dark rim, concentric courses and inlaid top.
    function boss(x,y,rx,ry,z,q,col,center=milk, star=false){
      const N=star?32:28,M=7;
      const pos=(i,j)=>{
        const phi=i/N*2*PI,theta=j/M*PI*.5;
        const rad=Math.sin(theta)*(star?1-.62*Math.abs(Math.sin(phi*2))**.61:1);
        const u=Math.cos(phi)*rx*rad,v=Math.sin(phi)*ry*rad;
        return [x+u,y+v,z+q*Math.cos(theta),x+phi*(rx+ry)*.38,y+theta*(rx+ry)*.5];
      };
      for(let i=0;i<N;i++){
        tri([x,y,z+q,x+(i+.5)/N*2*PI*(rx+ry)*.38,y],pos(i,1),pos(i+1,1),center);
        for(let j=1;j<M;j++)
          quad(pos(i,j),pos(i,j+1),pos(i+1,j+1),pos(i+1,j),j<3?center:j===6?indigo:col);
      }
    }
    // Bending bands of varying width, swept between hand-set cross sections.
    // The asymmetric lips stand proud of the smaller pipes underneath.
    function fold(path,col,crest,striped=false){
      // Mid-stations soften the silhouette; width and depth vary continuously
      // along the sweep. The small overlap on touching profiles is deliberate.
      const N=17;
      const smooth=path.flatMap((k,i)=>{
        if(i===path.length-1)return [k];
        const p=path[Math.max(0,i-1)],q=path[i+1],r=path[Math.min(path.length-1,i+2)];
        const mid=k.map((u,j)=>(u+q[j])*.5625-(p[j]+r[j])*.0625);
        mid[2]=(k[2]+q[2])*.5;
        return [k,mid];
      });
      const sides=smooth.map(([xl,xr,y,d,b=.13])=>Array.from({length:N+1},(_,i)=>{
        const t=PI*i/N,z=b+(d-b)*Math.sin(t);
        return [(xl+xr)*.5-Math.cos(t)*(xr-xl)*.5,y,z,xl+t*(xr-xl)*.5,y];
      }));
      for(let i=0;i<sides.length-1;i++)for(let j=0;j<N;j++){
        const A=sides[i],B=sides[i+1];
        const shade=new THREE.Color(col).lerp(new THREE.Color(crest),(j+.5)/N);
        const side=Math.abs((j+.5)/N-.5)*2;
        shade.lerp(new THREE.Color(slate),side**3*.82);
        if(striped&&i%4===0)shade.lerp(new THREE.Color(lake),.54);
        quad(A[j],A[j+1],B[j+1],B[j],shade);
      }
      for(const row of [sides[0],sides.at(-1)]){
        const [l,y,,u]=row[0],r=row[N][0];
        for(let i=0;i<N;i++){
          const cap=P=>[P[0],P[1],P[2],P[0],P[2]+y];
          tri([(l+r)*.5,y,row[0][2],u+(r-l)*.5,y+row[0][2]],cap(row[i]),cap(row[i+1]),umber);
        }
      }
    }
    // Carved end masses. Cut round-headed recesses through the pale wall
    // and turn their sides inwards; ornaments sit inside, not on a flat face.
    function endBay(x,r,lower,upper){
      const z=.226,back=.031;
      for(let i=0;i<32;i++){
        const k=i/32,t=(i+1)/32;
        const cut=u=>[x-r*Math.cos(u*PI),lower+r*Math.sin(u*PI),upper-r*Math.sin(u*PI)];
        const [a,y,p]=cut(k),[b,Y,P]=cut(t);
        quad([a,y,z],[b,Y,z],[b,P,z],[a,p,z],milk);
        for(const [v,w] of [[y,Y],[p,P]])quad([a,v,z],[b,w,z],[b,w,back],[a,v,back],slate);
      }
      for(const u of [x-r,x+r]){
        for(const [y,Y] of [[0,lower],[upper,h]])quad([u,y,z],[u,Y,z],[u,Y,back],[u,y,back],dusk);
      }
      panel(x-r,x+r,0,h,back,indigo);
    }
    endBay(-8.198,.448,2.05,3.568);
    endBay(7.553,.478,2.231,3.751);
    endBay(8.598,.36,1.475,3.645);
    for(const [l,r] of [[-8.956,-8.646],[-7.75,-7.41],[6.687,7.075],[8.031,8.238],[8.958,9.04]])
      panel(l,r,0,h,.226,milk);
    for(const x of [-9.005,9.005])pipe(x,0,h,.086,silver,.281);
    row(-8.488,.176,[3.645,3.298,3.645],[h],[lake,milk],.202,.037);
    for(const y of [3.77,4.217,4.648])boss(-8.21,y,.162,.18,.176,.176,lake);
    boss(-8.342,.835,.512,.75,.095,.25,lake,cobalt);
    boss(-8.31,.84,.282,.431,.265,.123,cobalt,indigo);
    boss(-8.004,1.906,.19,.429,.083,.237,lake,milk,true);
    row(7.217,.231,[4.16],[h],[lake,milk],.166,.021);
    boss(7.529,4.466,.315,.671,.107,.301,cobalt,silver,true);
    row(7.108,.219,[0],[1.403,1.936,1.035,1.78],[silver,lake],.153,.028);
    row(7.144,.209,[2.154],[2.442,2.628,2.6,2.489],[silver],.161,.031);
    for(const [x,y,r] of [[7.57,1.831,.403],[7.363,1.288,.237],[7.74,1.047,.209]])
      boss(x,y,r,.089,.133,.188,milk,lake);
    boss(8.573,1.016,.276,.699,.086,.213,lake,silver,true);
    for(const y of [3.643,4.044,4.748])boss(8.53,y,.179,.214,.102,.164,silver);
    const pale=[milk,silver,flax,silver];
    row(-7.467,.216,[0],[1.409,1.247,1.837,2.487,3.539],[silver,flax]);
    row(-5.964,.212,[0],[2.708,2.4,1.996,2.22,2.481,2.588,3.126,2.74,2.131],pale,.149,-.039);
    row(-6.51,.25,[0],[2.62,2.398,1.903,1.415,1.25,1.03],pale,.209);
    row(-6.137,.243,[1.543,1.859,2.101,1.348,1.016,.659],[3.29],pale,.287,.098);
    row(-2.141,.387,[0],[3.318,3.431],pale);
    row(-1.47,.347,[1.287,1.924,1.066],[3.49,3.477,3.767],pale,.342);
    row(-1.493,.324,[4.612,4.981,4.977,4.82,4.585],[h],[milk,silver]);
    row(-.441,.401,[.234,.002,.001],[h,h,3.442],[silver,flax,milk],.23);
    row(-.467,.358,[2.551,2.454,2.249],[h],[milk,silver,silver],.339,.105);
    row(.948,.256,[0],[1.67,1.92,1.456,1.021],pale);
    row(1.917,.265,[.269,1.53,1.036,0,.756],[3.012],pale);
    row(2.804,.256,[0],[2.213,1.689,1.633,1.017],pale,.104,-.041);
    row(3.043,.241,[.743,1.234,1.543,1.882,2.205,2.556,2.432],[3.002,3.17,3.412,3.66,4.03,4.42,4.916],[lake,silver,milk],.315);
    row(4.614,.299,[0],[h,h,3.824],pale,.34);
    row(5.47,.329,[0],[3.535,3.348,2.234,2.79],[silver,flax],.247);
    row(5.542,.316,[1.488,.762],[3.138],pale,.275,.083);
    fold([[-7.165,-6.892,1.13,.37],[-7.422,-6.672,1.4,.46],[-7.666,-6.218,1.862,.527],
      [-7.714,-6.019,2.271,.505],[-7.712,-6.042,2.673,.514],[-7.68,-6.096,2.932,.506],
      [-7.688,-6.155,3.173,.467],[-7.687,-6.285,3.521,.501],[-7.694,-6.256,h,.389]],dusk,milk,true);
    boss(-6.548,4.01,.229,.73,.318,.261,indigo,lake,true);
    fold([[-4.763,-4.579,1.77,.312],[-4.792,-4.152,2.16,.5],[-4.841,-3.93,2.49,.561],
      [-5.204,-3.985,2.874,.565],[-5.916,-4.226,3.1,.538],[-6.247,-4.638,3.532,.497],
      [-6.472,-4.905,3.957,.47],[-6.541,-5.061,4.291,.461],[-6.566,-5.051,h,.424]],rose,silver,true);
    fold([[-3.986,-3.706,3.06,.273],[-4.542,-3.472,3.338,.438],[-4.961,-3.821,3.832,.503],
      [-5.156,-4.008,4.393,.468],[-5.177,-4.098,h,.417]],silver,milk);
    fold([[-2.782,-2.433,3.1,.25],[-3.37,-2.153,3.327,.408],[-3.808,-2.389,3.661,.397],
      [-4.117,-2.64,4.156,.438],[-4.21,-2.87,4.678,.483],[-4.166,-2.918,h,.394]],dusk,milk);
    fold([[-4.127,-2.411,0,.323],[-4.105,-2.308,.45,.456],[-4.08,-2.421,.984,.52],
      [-3.861,-2.799,1.48,.526],[-3.579,-2.572,1.856,.603],[-3.263,-2.194,2.203,.576],
      [-3.225,-2.18,2.617,.544],[-3.439,-2.149,2.917,.45],[-3.696,-2.018,3.217,.492]],rose,milk);
    boss(-2.455,1.207,.522,.864,.152,.378,rose,flax);
    pipe(-1.869,3.031,h,.287,milk,.55);
    boss(-.998,4.022,.712,.64,.102,.477,dusk,milk);
    pipe(-.815,.32,2.004,.095,silver,.13,.033);
    for(const [x,y,r] of [[-.825,.295,.286],[-.829,.947,.226],[-.829,1.558,.182],[-1.177,.641,.148],[-.447,.683,.132]])
      boss(x,y,r,r,.147,.222,lake,silver);
    fold([[1.289,1.746,1.501,.307],[.945,2.03,1.625,.436],[.761,2.319,1.896,.459],
      [.905,2.433,2.278,.499],[1.034,2.466,2.631,.504],[1.32,2.65,3.067,.323]],milk,rose);
    fold([[1.314,1.721,2.873,.438],[1.283,2.994,2.832,.551],[1.467,3.642,2.805,.643],
      [1.731,3.898,3.042,.658],[2.137,4.052,3.32,.642],[2.521,4.23,3.635,.663],
      [2.782,4.376,4.041,.646],[2.921,4.452,4.346,.591],[3.03,4.521,4.681,.503],[3.093,4.515,h,.465]],milk,dusk,true);
    fold([[1.769,2.153,3.667,.534],[1.463,2.701,3.842,.608],[1.209,2.967,4.209,.537],
      [1.235,3.071,4.635,.482],[1.543,3.135,h,.418]],rose,milk,true);
    boss(1.773,4.786,.595,.556,.321,.362,dusk,lake);
    boss(.827,3.074,.789,1.031,.083,.463,rose,silver);
    boss(4.444,.572,.564,.628,.034,.328,cobalt,lake);
    boss(4.492,.602,.378,.452,.239,.205,silver,cobalt);
    for(const [x,y] of [[3.586,.832],[3.921,1.43],[4.225,1.733]])
      boss(x,y,.345,.693,.091,.334,cobalt,0xa0bdd7,true);
    fold([[6.251,6.401,2.32,.254],[5.887,6.634,2.633,.474],[5.563,6.924,3.047,.51],
      [5.445,7.132,3.51,.524],[5.651,7.16,4.105,.458],[5.967,7.18,4.671,.459],[6.037,7.191,h,.437]],milk,lake,true);
    boss(5.662,4.713,.416,.516,.153,.31,cobalt,silver,true);
  }

  // The mapped single-storey bent link has its own six-point outline.
  // This is a plan model, not evidence that the route was passable in 2010.
  function link(w,a){
    const p=a.points;
    w.field.register(p,'wall');
    w.parcel(p,3.406,'road',0x77706a,2.4);
    for(let i=0;i<6;i++){
      const [x,z]=p[i],[u,v]=p[(i+1)%6],L=Math.hypot(u-x,v-z);
      const f=w.builder(x,z,Math.atan2(z-v,u-x));
      f.box(L*.5,1.614,0,L+.118,3.394,.23,0xb5aa94,'musicStone');
      f.box(L*.5,.221,0,L+.16,.51,.272,0x897868,'civicMasonry');
      f.box(L*.5,3.345,0,L+.167,.199,.32,0x72695f,'rust');
    }
    const barrier=[[263.18,-189],[259.72,-189.32],[259.61,-185.69]];
    for(let i=0;i<2;i++){
      const [x,z]=barrier[i],[u,v]=barrier[i+1],L=Math.hypot(u-x,v-z);
      const f=w.builder(x,z,Math.atan2(z-v,u-x));
      f.box(L*.5,1.044,0,L+.095,2.31,.226,0xc3b7a3,'civicMasonry');
      f.box(L*.5,2.212,0,L+.111,.106,.266,0x847361,'stone');
      f.block(L*.5,0,L+.131,.265);
    }
  }

  window.buildMusicSchool=(w,a)=>{
    if(!['w84141772','w777845364'].includes(a.id))return false;
    finishes(w.materials);
    if(a.id==='w777845364'){link(w,a);return true;}
    const oldCell=w.cell,oldLayer=w.layer;w.cell=113;
    w.musicBounds=Zone.bounds(a.points);
    const stats=w.musicSurvey={ends,portico:0,bays:3,flutes:0,reliefTriangles:0,windows:0,panes:0};
    const b=form(w,0,0),{box,plane,rod,block}=b;
    const cream=0xe0d5be,limestone=0xe5dccb,oak=0xc4bda9,weather=0x9e8d75,ash=0x7d766c;
    const iron=0x403f38,rust=0x6a4835,smoke=0x292621,grain=0x645344;
    const mix=[0xded3ba,0xd1c4ad,0xe3d5bd,0xcebda3,0xe6dcc9,0xc4b79e];
    let seed=84141772;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const pick=l=>l[Math.floor(rand()*l.length)];
    const wall=(f,l,r,lo,hi,front=0,col=limestone,mat='musicStone',D=.36)=>{
      if(r<=l||hi<=lo)throw Error('Empty music-school shell');
      f.box((l+r)*.5,(lo+hi)*.5,front-D*.5,r-l,hi-lo,D,col,mat);
    };
    const contact=(x,z,L,D,y=.085)=>plane(x,y,z,L,D,0x918576,'contact',0,-PI*.5);
    // The projected facade is not an at-grade barrier. Keep the portico and
    // both courts outside the collider; the vestibule is closed at its far end.
    const porch=[world(-8.434,.001),world(-8.434,-2.678),world(8.434,-2.678),world(8.434,.002)];
    w.field.register([...a.points,...porch],'wall');
    const apron=[[-9.572,-2.753],[9.694,-2.753],[9.694,7.982],[7.571,7.982],
      [7.571,14.61],[-1.935,14.61],[-1.935,8.52],[-9.572,8.52]].map(p=>world(...p));
    w.musicApron=w.field.register(apron,'paving');
    const previous=w.field.stepAt?.bind(w.field);
    w.field.stepAt=(x,z)=>{
      if(x>218&&x<249&&z> -185&&z< -153&&Zone.pointIn(x,z,apron))return .079;
      return previous?.(x,z)||0;
    };
    w.parcel(apron,.058,'trail',0x867c57,2.12);
    for(let i=-9;i<9;i++)for(let j=0;j<14;j++){
      if(j>=8&&(i< -2||i>6))continue;
      if(j>=2&&rand()<.026){
        // Narrow broken joints rather than a perfectly black missing square.
        const x=(i+.5)*1.056,z=(j+.5)*1.041;
        for(const v of [-1,1])box(x+.268*v,.04,z,.492,.066,.991,0x897e68,'musicStone',.023*v,.007*v,.008);
        continue;
      }
      const x=(i+.5)*1.056,z=(j+.5)*1.041;
      box(x,.049+rand()*.007,z,1.007+.031*rand(),.055,.987+.041*rand(),
        pick([0xb0a992,0xbeb9ab,0xa89d85,0xbab5a5,0xa9a28e]),'musicStone',.009*(rand()-.5),.008*(rand()-.5));
      if(rand()<.49)plane(x+.418,.088,z-.378,.733,.569,0x9b7752,'litter',PI*rand(),-PI*.5);
      if(rand()<.117){
        const q=rand()*.68;
        plane(x-.522,.102,z-q*.53,.36,.28,0x978c55,'grass',q);
        plane(x-.527,.092,z-q*.53,.32,.239,0xab9d64,'grass',q+1.53);
      }
    }
    const H=8.305,linkH=7.164,wingH=7.604;
    // Slabs and roof returns conform to the original 12-point concave way.
    w.parcel(a.points,.073,'terrazzo',0x918576,2.91);
    const slab=(indices,y,material,col)=>{
      const p=indices.map(k=>typeof k==='number'?a.points[k]:world(...k));
      w.parcel(p,y,material,col,3.7);
    };
    const wing=[5,6,7,8],bridge=[3,4,9,10],hall=[0,1,2,11];
    slab(wing,wingH,'road',0x81796f);slab(wing,3.751,'terrazzo',0x8c8076);
    slab(bridge,linkH,'road',0x83796b);slab(bridge,3.751,'terrazzo',0x857867);
    slab(hall,H,'road',0x756b62);
    function edge(i,j){
      const [x,z]=a.points[i],[u,v]=a.points[j],L=Math.hypot(u-x,v-z);
      return [w.builder(x,z,Math.atan2(z-v,u-x)),L];
    }
    function cap(i,j,h){
      const [f,L]=edge(i,j);
      f.box(L*.5,h-.05,-.141,L+.024,.21,.376,0x746456,'metal');
      f.box(L*.5,h+.036,-.006,L+.087,.061,.163,0x9d8c77,'rust');
    }
    for(const [ids,y] of [[wing,wingH],[bridge,linkH],[hall,H]]){
      for(let i=0;i<4;i++)cap(ids[i],ids[(i+1)%4],y);
    }
    // Backs to visible reveals. Not an accessible classroom or an asserted
    // floor plan. One tall side-light gallery appears in the concert photos.
    wall(b,-35.572,-16.16,.077,wingH-.12,6.852,0x687d76,'plaster');
    wall(b,-35.614,-16.082,.077,wingH-.12,-6.384,0x92836d,'plaster');
    for(let i=0;i<6;i++){
      const x=-32.524+i*3.052;
      box(x,3.71,9.351,.145,7.38,5.506,pick([0x83958e,0x9d9180,0x97977d]),'plaster');
    }
    wall(b,-10.16,9.806,.067,H-.127,-6.036,0x5b5345,'plaster');
    wall(b,-9.244,8.968,.067,H-.127,-22.711,0x696051,'plaster');
    box(-6.809,4.145,-14.417,.242,8.223,17.332,0x7f7c6c,'plaster');
    wall(b,-15.99,-10.253,.069,linkH-.166,-6.519,0x77746b,'plaster');

    function pane(f,x,y,z,W,H,odds=.63){
      if(rand()<odds){
        f.plane(x,y,z,W,H,0xe2e1cd,'vitre');
        stats.panes++;
      }
    }
    function windowUnit(f,x,y,W,Y,shape='lesson'){
      stats.windows++;
      const l=x-W*.5,r=x+W*.5,top=y+Y,z=-.174;
      const post=(u,v,h,w=.067)=>f.box(u,v+h*.5,z,w,h,.121,oak,'wood');
      const rail=(u,v,w,h=.062)=>f.box(u,v,z,w,h,.12,oak,'wood');
      for(const u of [l+.041,r-.041])post(u,y,Y,.085);
      rail(x,y+.046,W,.092);rail(x,top-.041,W,.085);
      f.box(x,y-.009,-.071,W+.127,.068,.497,0x918575,'metal',0,.042);
      f.box(x,y-.117,.006,W+.083,.136,.013,0x866e54,'stone');
      if(shape==='lesson'){
        const t=x-.127*W,h=top-.554;
        post(t,y,Y);rail((t+r)*.5,h,r-t); // single tall light + divided sash
        pane(f,(t+l)*.5,y+Y*.5,z,t-l-.087,Y-.125);
        pane(f,(t+r)*.5,y+(h-y)*.5,z,r-t-.083,h-y-.117);
        pane(f,(t+r)*.5,(top+h)*.5,z,r-t-.083,top-h-.118,.814);
        if(rand()<.43)for(let k=0;k<8;k++)f.box(x-.4+k*.114,y-.399,-.56,.092,.441,.104,0x978871,'metal');
      }else if(shape==='tall'){
        const cut=[y,y+.96,top-.883,top];
        for(let i=0;i<3;i++){
          const a=cut[i],b=cut[i+1];
          if(i)rail(x,a,W,.096);
          pane(f,x,(a+b)*.5,z,W-.137,b-a-.083,.74);
        }
      }else{
        const n=shape==='stairs'?2:4;
        for(let i=0;i<n;i++){
          const left=l+W*i/n,right=left+W/n,v=shape==='stairs'?y+Y*(i?.33:.69):top;
          if(i)post(left,y,Y);
          if(v<top)rail((left+right)*.5,v,W/n);
          pane(f,(left+right)*.5,(y+v)*.5,z,W/n-.08,v-y-.082);
          if(v<top)pane(f,(left+right)*.5,(top+v)*.5,z,W/n-.08,top-v-.082);
        }
      }
    }
    function side(i,j,top,holes){
      const [f,L]=edge(i,j);
      let prev=0;
      for(const [x,W,rows,kind] of holes){
        const l=x-W*.5,r=x+W*.5;
        wall(f,prev,l,-.126,top-.095);
        let y0=-.126;
        for(const [y,h] of rows){
          wall(f,l,r,y0,y);
          windowUnit(f,x,y,W,h,kind);
          y0=y+h;
        }
        wall(f,l,r,y0,top-.095);prev=r;
      }
      wall(f,prev,L,-.126,top-.095);
      f.box(L*.5,.141,.017,L,.357,.076,ash,'stone');
      for(let x=.668;x<L-.4;x+=3.068){
        f.box(x,.671,-.001,.012,.691,.014,weather,'rust');
      }
    }
    const rows=[[1.103,1.967],[4.601,1.979]];
    side(7,8,wingH,[[1.864,2.58,[[2.16,4.42]],'stairs'],
      ...Array.from({length:5},(_,i)=>[5.66+3.073*i,1.908,rows,'lesson'])]);
    // The prototype elevation does not establish hidden fenestration.
    side(5,6,wingH,Array.from({length:6},(_,i)=>[2.512+2.926*i,1.79,rows,'lesson']));
    side(6,7,wingH,[[3.48,1.68,rows,'lesson'],[20.367,1.68,rows,'lesson']]);
    side(8,9,wingH,[[3.006,1.69,rows,'lesson'],[11.303,1.69,rows,'lesson']]);
    side(4,5,wingH,[]);
    side(9,10,linkH,[[2.824,4.851,rows,'link']]);
    side(3,4,linkH,[[2.786,4.485,rows,'link']]);
    side(2,3,H,[]);side(10,11,H,[]);side(1,2,H,[]);
    side(0,1,H,Array.from({length:6},(_,i)=>[6.318+2.939*i,1.828,[[2.218,4.355]],'tall']));
    // Solid backs above and below the link hide the seams of the offset roofs.
    box(-16.052,3.756,-5.796,.277,7.455,5.161,cream,'musicStone');
    box(-10.167,4.126,-5.796,.326,8.153,5.227,cream,'musicStone');
    box(-33.958,wingH+.302,-6.917,1.7,.611,2.669,ash,'musicStone');
    box(-33.958,wingH+.669,-6.917,1.837,.154,2.81,iron,'metal');

    // The raised relief is supported by four piers. Each has real stone
    // slip faces over a darker core, and a contrasting red-brown base.
    wall(b,-10.358,-8.422,-.107,H-.106,0,cream);
    wall(b,8.422,10.05,-.107,H-.106,0,cream);
    for(const x of [-8.534,8.534])box(x,1.49,-1.487,.228,3.207,2.976,cream,'musicStone');
    wall(b,-8.429,8.429,3.03,H-.055,-.099,cream);
    box(0,3.036,-1.514,17.101,.209,3.212,0xad9d87,'shopSoffit');
    box(0,3.106,-.113,18.274,.101,.592,0xb7aa8e,'musicStone');
    for(const x of [-8.944,-2.987,2.987,8.944]){
      stats.portico++;
      const L=1.214,D=.955;
      box(x,1.492,-.4,L-.066,3.03,D-.035,ash,'musicStone');
      block(x,-.4,L+.033,D+.047);
      box(x,.249,-.4,L+.003,.449,D+.043,0xa16d5d,'civicMasonry');
      for(let i=0;i<4;i++)for(let j=0;j<3;j++){
        const w=L/3,y=.476+(i+.5)*.615;
        const u=x+(j-1)*w;
        for(const s of [-1,1]){
          box(u,y,-.4+s*D*.5,w-.007,.606,.055,pick(mix),'musicStone');
          box(x+s*L*.5,y,-.4+(j-1)*D/3,.054,.609,D/3-.006,pick(mix),'musicStone');
        }
      }
      contact(x,-.325,2.63,2.25,.091);
    }
    for(const x of [-6.033,0,6.033]){
      box(x,2.913,-1.286,.314,.048,.314,iron,'rust');
      b.ball(x,2.882,-1.286,.107,.041,.107,0x8e876c,'metal');
    }
    for(const x of [-9.708,9.668]){
      const f=form(w,x,0);
      for(let j=0;j<2;j++)for(let i=0;i<11;i++)
        f.box((j-.5)*.304,.645+i*.708,.025,.298,.702,.056,pick(mix),'musicStone');
    }
    // Glazed returns: the fan grilles and their ladder-like centre seams
    // are in front of the wooden mullions. They cast separate raking shadows.
    function grille(x,l,h,sign){
      const end=x+sign*l,z=-2.526;
      box((x+end)*.5,.331,z,l,.034,.054,rust,'rust');
      box((x+end)*.5,h,z,l,.051,.056,rust,'rust');
      for(const v of [x,end])box(v,(h+.331)*.5,z,.042,h-.331,.058,iron,'rust');
      rod(x,.356,z+.026,end,h-.022,z+.026,.017,iron,'metal');
      const n=18,L=l+h-.301;
      for(let i=1;i<n;i++){
        const t=L*i/n;
        const a=t<h-.33?end:end-sign*(t-h+.33),b=t<h-.33?.33+t:h;
        rod(x,.336,z,a,b,z,.0096,pick([iron,grain,iron,rust]),'metal');
      }
    }
    for(const s of [-1,1]){
      const half=s*5.947;
      windowUnit(bAt(half,-2.61),0,.323,5.042,2.592,'link');
      windowUnit(bAt(s*2.228,-2.61),0,.323,2.384,2.592,'link');
      wall(bAt(0,-2.614),s<0?-3.82:3.093,s<0?-3.093:3.82,.279,2.912,0,cream);
      box(s*4.793,.168,-2.719,7.335,.336,.329,0x3e3730,'tile');
      grille(half-.166,2.295,2.817,-1);grille(half+.166,2.295,2.817,1);
      grille(s*1.142,1.986,2.818,s);
      for(let k=0;k<13;k++)box(half,.433+k*.191,-2.519,.356,.026,.057,rust,'rust');
      box(s*3.477,2.476,-2.583,.551,.35,.04,0x50352a,'metal');
    }
    function bAt(x,z){return form(w,x,z)}
    wall(b,-1.173,1.173,2.826,3.002,-1.565,weather,'wood',1.148);
    // Open outer leaves as in the 2008 picture. The inner pair marks the
    // end of the walk (condition uncertain); no public route behind it.
    function leaf(f,s,z){
      const W=.96;
      for(const u of [.047,W-.048])f.box(u*s,1.145,z,.096,2.116,.074,oak,'wood');
      for(const y of [.123,.679,2.147])f.box(s*W*.5,y,z,W,.104,.074,oak,'wood');
      for(let k=0;k<6;k++)f.box(s*(.161+.128*k),.407,z,.126,.461,.042,0xbfb8a4,'wood');
      f.box(s*.849,1.19,z+.066,.023,.264,.04,iron,'metal');
      for(const y of [1.061,1.314])f.box(s*.849,y,z+.04,.034,.025,.084,iron,'metal');
    }
    for(const s of [-1,1]){
      const x=s*.975;
      // Thin jambs, transom and glazed side returns, not a metre of
      // opaque timber spanning the whole lobby.
      for(const z of [-1.579,-2.652])box(x,1.469,z,.116,2.826,.118,oak,'wood');
      for(const y of [.159,.734,2.203,2.807])box(x,y,-2.14,.11,.113,1.063,oak,'wood');
      box(x,.431,-2.14,.058,.51,1.042,weather,'wood');
      plane(x,1.47,-2.14,.991,1.343,0xdedbc8,'vitre',PI*.5);
      box(x,2.512,-2.14,.053,.445,.962,grain,'dark');
      box(x*1.08,1.55,-1.544,.068,2.655,.164,weather,'wood');
      const f=bAt(x,-1.522);
      const angle=-s*(PI*.5+.319);
      // A local leaf runs towards its hinge's opposite side; rotate it
      // outward into the porch, matching the corresponding collision rectangle.
      const outward=form(w,x,-1.522,-angle);
      leaf(outward,-s,0);
      f.block(s*.15,.455,.974,.104,-angle);
      leaf(bAt(x,-2.699),-s,0);
      pane(b,x*.5,1.406,-2.69,.815,1.346,.74);
      box(x*.5,2.532,-1.574,.904,.567,.039,0x544f42,'dark');
      pane(b,x*.5,2.51,-1.549,.883,.484,.78);
    }
    box(0,2.226,-1.556,2.071,.135,.141,oak,'wood');
    box(0,2.555,-1.562,.104,.589,.124,oak,'wood');
    box(0,2.564,-2.671,2.361,.559,.086,weather,'wood');
    box(0,1.577,-3.817,2.084,2.969,.179,0x413b2d,'dark');
    block(0,-2.678,2.115,.169);
    for(const s of [-1,1])block(s*.984,-2.097,.193,1.282);
    contact(0,-1.466,5.607,3.793,.097);
    w.layer='detail';
    relief(w,stats);
    w.cell=oldCell;w.layer=oldLayer;
    return true;
  };
})();
