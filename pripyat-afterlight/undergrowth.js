/*
 * Pripyat | forest floor, October.
 * World-anchored tiles of indexed geometry. Plants do not face the camera:
 * roots, curved blades, forked stems, folds and individual folded laminae
 * have physical positions. Only tips sway. The leaf scans are optional.
 */
window.createUndergrowth = function createUndergrowth(w, breeze, pix) {
  'use strict';
  const T = Zone.T, field = w.field, tile = 8, tau = Math.PI * 2;
  const atlas = pix && pix.leaves || null;
  const nearWind = breeze || { value: 0 };
  const extent = { value: 38 };
  const material = new T.MeshLambertMaterial({
    side: T.DoubleSide, vertexColors: true, flatShading: false
  });
  const shaderID = 'october-understorey-03-' + !!atlas;
  material.customProgramCacheKey = () => shaderID;
  material.onBeforeCompile = shader => {
    shader.uniforms.uMinute = nearWind;
    shader.uniforms.uEnd = extent;
    if (atlas) shader.uniforms.uLeaf = { value: atlas };
    shader.vertexShader = `
      uniform float uMinute;
      uniform float uEnd;
      attribute float tip;
      attribute vec2 leafUV;
      varying vec2 leafCoord;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      leafCoord = leafUV;
      float radius = length(position.xz - cameraPosition.xz);
      float gust = sin(dot(position.xz,vec2(.73,.41)) + uMinute*1.72)
                 + .51 * sin(dot(position.xz,vec2(.95,-1.28)) - uMinute*2.35);
      transformed.xz += vec2(.038,.019)*tip*gust;
      transformed.y -= smoothstep(uEnd-7.,uEnd+1.,radius)*1.6;
    `);
    shader.fragmentShader = `
      varying vec2 leafCoord;
      ${atlas ? 'uniform sampler2D uLeaf;' : ''}
    ` + shader.fragmentShader
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        ${atlas ? `
        if(leafCoord.y > 0.) {
          vec4 sampleLeaf=texture2D(uLeaf,leafCoord);
          if(sampleLeaf.a < .46) discard;
          // Real veins and minor damage, with more yellow in the canopy litter.
          float lightness = dot(sampleLeaf.rgb,vec3(.40,.49,.11));
          diffuseColor.rgb *= mix(sampleLeaf.rgb,vec3(lightness),.31)*1.48;
        }` : ''}
      `)
      .replace('#include <normal_fragment_begin>', `
        #include <normal_fragment_begin>
        // The soft light from above passes through the thin leaves.
        normal=normalize(normal*faceDirection + viewMatrix[1].xyz*.27);
      `);
  };

  // A separate, nearest-ring draw grounds hundreds of small objects with
  // a soft penumbra; one pair of triangles per patch, not one shadow pass.
  const contactMat = new T.ShaderMaterial({
    transparent:true, depthWrite:false, polygonOffset:true,
    polygonOffsetFactor:-.32, polygonOffsetUnits:-1,
    vertexShader:`
      attribute float strength;
      varying vec2 offset;
      varying float opacity;
      void main(){
        offset=uv;
        opacity=strength*(1.-smoothstep(6.,12.,length(position.xz-cameraPosition.xz)));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 offset;
      varying float opacity;
      void main(){
        float fade=max(0.,1.-dot(offset,offset));
        gl_FragColor=vec4(.006,.004,.002,opacity*fade*fade);
      }`
  });
  const acPositions=new Float32Array(4096*12), acIndices=new Uint16Array(4096*6);
  const acStrength=new Uint8Array(4096*4), acUV=new Int8Array(4096*8);
  let patches=0;
  for(let i=0;i<4096;i++){
    const a=4*i;
    acIndices.set([a,a+1,a+2,a,a+2,a+3],i*6);
    acUV.set([-1,-1,-1,1,1,1,1,-1],i*8);
  }
  function contact(x,y,z,rx,rz,opacity) {
    if(lod!==0 || patches>=4096)return;
    const o=12*patches;
    for(let i=0;i<4;i++){
      const signX=i<2?-1:1,signZ=(i===0||i===3)?-1:1;
      acPositions[o+i*3]=x+rx*signX;
      acPositions[o+i*3+1]=y+.003;
      acPositions[o+i*3+2]=z+rz*signZ;
      acStrength[patches*4+i]=opacity*255;
    }
    patches++;
  }
  function shadeMesh(sphere) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(acPositions.slice(0,patches*12),3));
    geo.setAttribute('strength',new T.BufferAttribute(acStrength.slice(0,patches*4),1,true));
    geo.setAttribute('uv',new T.BufferAttribute(acUV.slice(0,patches*8),2));
    geo.setIndex(new T.BufferAttribute(acIndices.slice(0,patches*6),1));
    geo.boundingSphere=sphere;
    const shade=new T.Mesh(geo,contactMat);
    shade.name='Root contact';
    shade.matrixAutoUpdate=false;
    return shade;
  }

  // All ranges are metres. HD mode spends its extra triangles on the foreground.
  // Maximum triangle counts per 8 × 8 m patch, in descending detail order.
  const settings = {
    low:      { ranges:[7, 14, 27], caps:[11700, 3080, 910], density:.65 },
    balanced: { ranges:[11, 22, 39], caps:[23100, 7140, 1870], density:1 },
    native:   { ranges:[13, 25, 43], caps:[30800, 8820, 2350], density:1.26 },
    ultra:    { ranges:[15, 29, 48], caps:[33200, 11000, 3010], density:1.46 }
  };
  const height = { soil:0, pitch:.023, road:.071, paving:.038, trail:.045 };
  const surfaceY = typeof field.surfaceY === 'function'
    ? field.surfaceY.bind(field) : (Zone.surfaceY || ((x,z,kind) => height[kind] || 0));

  // Integer hashes keep the vegetation stable across quality changes and movement.
  function hash(x, z) {
    let n = Math.imul(x, 0x85ebca6b) ^ Math.imul(z, 0xc2b2ae35);
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return (n ^ (n >>> 16)) >>> 0;
  }
  let seed = 0;
  function r() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function noise(x,z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const u = x - ix, v = z - iz;
    const a = u*u*(3-2*u), d = v*v*(3-2*v);
    return ((1-d)*(hash(ix,iz)*(1-a) + hash(ix+1,iz)*a)
              + d*(hash(ix,iz+1)*(1-a) + hash(ix+1,iz+1)*a)) / 4294967296;
  }
  const pick = a => a[Math.floor(r() * a.length)];
  const colors = values => values.map(c => new T.Color(c).multiplyScalar(255));
  const greens = colors([0x798036,0x646e32,0x8c873d,0x788044,0x505c29,0x9b924b]);
  const straw = colors([0xb59c54,0xbd9d60,0x91773e,0x84713e,0xb7a269,0x958345]);
  const fruit = colors([0xd1b47f,0x94723d,0xb29665,0xbc8e48]);
  const wood = colors([0x625337,0x5b4831,0x4a3e2f,0x7b6849,0x69543e]);
  const gravel = colors([0x96876c,0x716757,0x4e4c40,0x867b64,0xa69b85]);
  const leaf = colors(atlas ? [0xeed274,0xf5c470,0xb98850,0xecd99d,0xb9a687,0xed9f5a,0xc3b971]
                            : [0x896130,0xab6726,0xc9943d,0x8c5a27,0xd19c44]);
  // UV crops of three beech leaves plus a group of three, in the CC0 atlas.
  const crops = [[.025,.32,.535,.985],[.366,.615,.54,.988],[.653,.969,.527,.969],[.25,.745,.012,.531]];

  // A single scratch arena is reused; resident tiles only retain exact-length
  // typed arrays. A mesh has one draw call and no per-plant scene objects.
  const maxV = 65532;
  const p = new Float32Array(maxV*3), n = new Int8Array(maxV*3);
  const c = new Uint8ClampedArray(maxV*3), uv = new Uint16Array(maxV*2);
  const tip = new Uint8ClampedArray(maxV), indices = new Uint16Array(104000);
  let count, used, lod;
  function vert(x,y,z,shade,light,nx=0,nz=0,wind=0,u=0,v=0) {
    const o = 3*count;
    p[o] = x; p[o+1] = y; p[o+2] = z;
    n[o] = nx*103; n[o+1] = 92; n[o+2] = nz*103;
    c[o] = shade.r*light; c[o+1] = shade.g*light; c[o+2] = shade.b*light;
    uv[count*2] = u*65535; uv[count*2+1] = v*65535;
    tip[count++] = 255*wind;
  }
  function tri(a,b,c) { indices[used++]=a; indices[used++]=b; indices[used++]=c; }
  function quad(a,b,c,d) { tri(a,b,c); tri(c,d,a); }
  // Low-sided tapered cylinders, never billboard lines.
  function branch(x,y,z,ex,ey,ez,width,col,bend=0,base=0) {
    let dx=ex-x, dy=ey-y, dz=ez-z;
    const len=Math.sqrt(dx*dx+dy*dy+dz*dz)||1;
    dx/=len;dy/=len;dz/=len;
    const side=Math.sqrt(dx*dx+dz*dz);
    const ax=side > .0001 ? dz/side : 1, az=side > .0001 ? -dx/side : 0;
    const bx=dy*az,by=dz*ax-dx*az,bz=-dy*ax;
    const first=count;
    for(let i=0;i<3;i++){
      const a=i===0?1:-.5, b=i===0?0:i===1?.866:-.866;
      const vx=ax*a+bx*b,vy=by*b,vz=az*a+bz*b;
      vert(x+width*vx,y+width*vy,z+width*vz,col,.47+.14*i,vx,vz,base);
      vert(ex+width*.52*vx,ey+width*.52*vy,ez+width*.52*vz,col,.74+.16*i,vx,vz,bend);
    }
    for(let i=0;i<3;i++){
      const a=first+i*2,b=first+(i+1)%3*2;
      quad(a,b,b+1,a+1);
    }
  }

  // Fold a whole leaf along its central vein, not a screen-facing decal.
  function lamina(x,y,z,theta,len,rise,col,gain,wind=0) {
    const cs=Math.cos(theta), sn=Math.sin(theta);
    const g=pick(crops), half=len*(g===crops[3]?.48:.29);
    const w=half*(.7+r()*.45), fold=(.09+r()*.51)*w;
    const tilt=(.5-r())*fold;
    if(!atlas){
      const o=count, a=x+cs*len*.46,b=z+sn*len*.46;
      vert(x,y,z,col,gain*.48,cs*.1,sn*.1,wind);
      vert(a-sn*w,y+rise*.46+fold,b+cs*w,col,gain*.84,-sn*.48,cs*.48,wind);
      vert(x+cs*len,y+rise,z+sn*len,col,gain,cs*.27,sn*.27,wind);
      vert(a+sn*w,y+rise*.46+fold,b-cs*w,col,gain*.74,sn*.48,-cs*.48,wind);
      quad(o,o+1,o+2,o+3);
      return;
    }
    const o=count;
    for(let k=-1;k<=1;k++) {
      const px=x-k*w*sn, pz=z+k*w*cs;
      const py=y+Math.abs(k)*fold+tilt*k;
      const u=g[0]+(g[1]-g[0])*(k+1)*.5;
      const nx=.29*k*sn-.35*cs, nz=-.29*k*cs-.35*sn;
      vert(px,py,pz,col,gain*(k===0?.81:.61),nx,nz,wind,u,g[2]);
      vert(px+cs*len,py+rise,pz+sn*len,col,gain*(k>0?1.07:.95),nx,nz,wind,u,g[3]);
    }
    quad(o,o+1,o+3,o+2);quad(o+2,o+3,o+5,o+4);
  }
  function stone(x,y,z,size) {
    const o=count, col=pick(gravel), h=.26+r()*.51, stretch=.45+r()*.73;
    contact(x,y,z,size*1.72,size*stretch*1.77,.54);
    vert(x,y+h*size,z,col,1.3);
    const a=r()*tau;
    for(let i=0;i<5;i++){
      const cs=Math.cos(a+i*tau/5),sn=Math.sin(a+i*tau/5);
      vert(x+cs*size,y-.003,z+sn*size*stretch,col,.33+r()*.29,cs,sn);
    }
    for(let j=0;j<5;j++)tri(o,o+1+j,o+1+(j+1)%5);
  }
  function tuft(x,y,z,height,humid,lean,strawBias) {
    const dry = r() < strawBias, col = pick(dry ? straw : greens);
    const gains = (.65+r()*.63) * (.8+humid*.24);
    const blades = lod === 0 ? 8+Math.floor(r()*7) : lod===1 ? 7 : 5;
    const spread = .049+height*.218, phase=r()*tau, stress=r()*.4;
    const cx=Math.cos(lean),cz=Math.sin(lean);
    contact(x,y+.017,z,spread*2.7,spread*2.32,.19);
    for(let i=0;i<blades;i++){
      const a = i*2.39996 + phase + r()*.52;
      const cs=Math.cos(a),sn=Math.sin(a);
      const weight=.24+.76*r(), h=height*(1.16-.56*weight)*(.65+.59*r());
      const rad=spread*weight, sx=x+cs*rad, sz=z+sn*rad;
      const width=(.004+Math.min(.019,height*.019))*(.55+r())*(1+lod*.55);
      const wx=sn*width,wz=-cs*width;
      const bow=(weight*.73+stress)*h;
      const dx=cs*bow+cx*h*.31,dz=sn*bow+cz*h*.31;
      const high=h*(1.1-.28*weight), wind=Math.min(.91,2.16*h);
      const lum=gains*(.87+.34*r());
      const o=count;
      vert(sx-wx,y,sz-wz,col,.18*lum,cs,sn);
      vert(sx+wx,y,sz+wz,col,.23*lum,cs,sn);
      const level=lod===0 || (lod===1 && i<3);
      if(level){
        const x1=sx+dx*.32,y1=y+h*.61,z1=sz+dz*.32;
        vert(x1-wx*.65,y1,z1-wz*.65,col,.76*lum,cs*.88,sn*.88,wind*.28);
        vert(x1+wx*.65,y1,z1+wz*.65,col,.89*lum,cs*.45,sn*.45,wind*.28);
        quad(o,o+1,o+3,o+2);
      }
      vert(sx+dx,y+high,sz+dz,col,lum*1.35,cs*.28,sn*.28,wind);
      tri(count-3,count-2,count-1);
    }
  }

  // Branched woody saplings, spent goldenrod spikes and low rosettes.
  function scrub(x,y,z,h,dry) {
    contact(x,y+.014,z,h*.59,h*.57,.34);
    contact(x,y+.014,z,h*.25,h*.25,.48);
    const stem=pick(wood), yaw=r()*tau,arms=lod===2 ? 3 : 5+Math.floor(r()*4);
    const lean = r()*.26;
    const k=pick(leaf);
    for(let j=0;j<arms;j++){
      const a=yaw+j*2.4+r()*.3, cs=Math.cos(a),sn=Math.sin(a);
      const spread=h*(.12+r()*.49), ey=y+h*(.47+r()*.6);
      const ex=x+spread*cs+lean*h,ez=z+spread*sn;
      const mx=(ex+x)*.5+sn*.061, mz=(ez+z)*.5-cs*.047;
      const my=.55*ey+.45*y;
      branch(x,y,z,mx,my,mz,.013*h,stem,.28);
      branch(mx,my,mz,ex,ey,ez,.008*h,stem,.7,.28);
      for(let f=0;f<(lod===2?2:4);f++){
        const side=f%2?1:-1, t=.18+f*.23;
        const u=.13+.33*r();
        const cx=mx+(ex-mx)*t,cy=my+(ey-my)*t,cz=mz+(ez-mz)*t;
        const x2=cx+h*(cs*.091-sn*side*u*.5);
        const z2=cz+h*(sn*.091+cs*side*u*.5);
        const y2=cy+h*(.063+.179*r()), power=.28+.42*t;
        branch(cx,cy,cz,x2,y2,z2,.0048*h,stem,power+.14,power);
        const leaves=lod===2?2:dry?2:4;
        for(let l=0;l<leaves;l++){
          if(dry&&r()<.37)continue;
          const part=(.55+r()*.45);
          lamina(cx+(x2-cx)*part,cy+(y2-cy)*part,cz+(z2-cz)*part,
            a+l*2.4,.065+r()*.14,(r()-.41)*.116,k,.87+r()*.49,power+.11*part);
        }
      }
    }
  }
  // Low plantains and dock: an arched blade with a pale raised midrib.
  function rosette(x,y,z,height) {
    const color=pick(greens), yaw=r()*tau;
    contact(x,y+.014,z,height*.96,height*.84,.41);
    const leaves=lod===0?8:4;
    for(let i=0;i<leaves;i++){
      const a=yaw+i*2.39+r()*.3;
      const cs=Math.cos(a),sn=Math.sin(a);
      const h=height*(.64+r()*.64), w=height*(.071+r()*.074);
      const reach=h*(.55+r()*.6);
      const mx=x+cs*reach*.51, mz=z+sn*reach*.51, my=y+h*.64;
      const ex=x+cs*reach, ez=z+sn*reach, ey=y+h*(.12+r()*.61);
      const o=count;
      vert(x,y,z,color,.19);
      vert(mx-sn*w,my-w*.43,mz+cs*w,color,.62,-sn,cs,h*.76);
      vert(mx,my,mz,color,1.31,cs*.55,sn*.55,h*.76);
      vert(mx+sn*w,my-w*.43,mz-cs*w,color,.78,sn,-cs,h*.76);
      vert(ex,ey,ez,color,.96,cs*.55,sn*.55,h);
      tri(o,o+1,o+2);tri(o,o+2,o+3);
      tri(o+1,o+4,o+2);tri(o+2,o+4,o+3);
    }
  }

  function panicle(x,y,z,h,angle) {
    const dx=Math.cos(angle)*h*.24,dz=Math.sin(angle)*h*.24;
    const k=pick(straw),grain=pick(fruit);
    branch(x,y,z,x+dx,y+h,z+dz,.0048,k,.8);
    const phase=r()*tau;
    for(let i=0;i<6;i++) {
      const t=.26+i*.125, a=phase+i*2.4;
      const sx=x+dx*t,sz=z+dz*t,sy=y+h*t;
      const u=Math.sin(a),v=Math.cos(a);
      const o=count, width=.015*h;
      vert(sx,sy,sz,k,.72,u,v,.8*t);
      vert(sx+u*h*.132+v*width,sy+h*.068,sz+v*h*.132-u*width,k,.96,u,v,.81*t);
      vert(sx+u*h*.132-v*width,sy+h*.068,sz+v*h*.132+u*width,k,.97,u,v,.81*t);
      vert(sx+u*h*.235,sy+h*.054,sz+v*h*.235,k,1.1,u,v,.88*t);
      tri(o,o+1,o+2);tri(o+2,o+1,o+3);
    }
    const tx=x+dx,ty=y+h,tz=z+dz;
    for(let j=0;j<4;j++) {
      const a=j*2.4+phase;
      branch(tx,ty-.154*h,tz,tx+Math.cos(a)*h*.045,ty+(.066+.13*r())*h,tz+Math.sin(a)*h*.045,
        .009*h,grain,.95,.8);
    }
  }
  function twig(x,y,z,size) {
    const a=tau*r(),dx=size*Math.sin(a),dz=size*Math.cos(a);
    const mx=x+dx*.55,mz=z+dz*.55;
    const col=pick(wood);
    branch(x,y,z,mx,y+.026,mz,size*.031,col);
    branch(mx,y+.026,mz,x+dx,y+.006,z+dz,size*.019,col);
    branch(mx,y+.026,mz,mx+.34*dx+.15*dz,y+.052,mz+.34*dz-.15*dx,size*.013,col);
  }

  function natural(s){return s==='soil'||s==='pitch';}
  function forbidden(s){return s==='wall'||s==='water'||s==='covered';}
  // Cache the categorical samples, not the geometry. This is especially
  // important beside long polygonal paths and the stadium's oval. Keep the
  // exact polygon test at transitions so weeds follow sloping kerbs.
  const samples=new Array(23*23);
  let sampleX=0,sampleZ=0;
  function groundAt(i,j) {
    const k=i+j*23;
    return samples[k] || (samples[k]=field.ground(sampleX+i*.5,sampleZ+j*.5));
  }
  function classify(x,z) {
    const i=Math.floor((x-sampleX)*2),j=Math.floor((z-sampleZ)*2);
    const s=groundAt(i,j);
    return s===groundAt(i+1,j) && s===groundAt(i,j+1) && s===groundAt(i+1,j+1)
      ? s:field.ground(x,z);
  }
  function edge(x,z,d,kind) {
    const i=Math.round((x-sampleX)*2),j=Math.round((z-sampleZ)*2);
    const off=d>.7?2:1;
    return groundAt(i+off,j)!==kind || groundAt(i-off,j)!==kind ||
           groundAt(i,j+off)!==kind || groundAt(i,j-off)!==kind;
  }
  function fill(ix,iz,level,style) {
    const key=hash(ix+7193,iz-5117), x0=ix*tile,z0=iz*tile, cap=style.caps[level]*3;
    count=used=patches=0;lod=level;
    sampleX=x0-1.5;sampleZ=z0-1.5;samples.fill(null);
    // The sample order is not positional, so a cap cannot cut off a strip
    // of vegetation. Each plant is seeded independently of all other plants.
    const multiplier=style.density;
    for (let j=0;j<30 && used<cap*.21;j++){
      seed=hash(key,j+4721);
      const x=x0+r()*tile,z=z0+r()*tile,s=classify(x,z);
      if (forbidden(s))continue;
      if (field.ground(x,z)!==s)continue;
      const border=edge(x,z,.81,s), soft=natural(s);
      if (!soft && !border)continue;
      const wet=noise(x*.105,z*.105);
      const y=surfaceY(x,z,s)-.014;
      const luck=r();
      if (j<8 && s!=='road' && luck<(border?.68:wet*.40) && count<maxV-1500){
        scrub(x,y,z,(.54+r()*.94)*(soft?1:.7),r()>.5);
      }else if (lod<2 && luck<.61 && s!=='road'){
        panicle(x,y,z,(.29+r()*.74)*(soft?1:.62),tau*r());
      }
    }
    if(lod < 2){
      const size=lod===0?43:12;
      for(let j=0;j<size && used<cap*.27;j++) {
        seed=hash(key,j+8721);
        const x=x0+r()*tile,z=z0+r()*tile,kind=classify(x,z);
        if(forbidden(kind)||kind==='road')continue;
        if(!natural(kind)&&!edge(x,z,.44,kind))continue;
        const h=.12+r()*.27;
        rosette(x,surfaceY(x,z,kind)-.014,z,h);
      }
    }
    // Ground litter accumulates in shallow irregular windrows against edges.
    const piles=Math.floor((lod===0?166:lod===1?73:17)*multiplier);
    for(let j=0;j<piles && used<cap*.40;j++){
      seed=hash(key,j+9188);
      const x=x0+r()*tile,z=z0+r()*tile,s=classify(x,z);
      if (forbidden(s))continue;
      const soft=natural(s);
      const borders=edge(x,z,.61,s);
      const drift=noise(x*.29+z*.13,z*.66-x*.18);
      const depression=soft?Math.max(0,-(surfaceY(x,z,s)-field.groundY(x,z)))*9:0;
      const volume=(borders?1.16:soft?.39:s==='road'?.09:.21)+depression+drift*drift*.89;
      if(r()>volume)continue;
      const sy=surfaceY(x,z,s);
      if(lod===0 && r()<.17) twig(x,sy+.006,z,.15+r()*.62);
      if(lod<2 && r()<.27){
        const stones=1+Math.floor(r()*4);
        for(let k=0;k<stones;k++){
          const px=x+r()*.24-.12,pz=z+r()*.24-.12;
          stone(px,sy,pz,.016+r()**3*.087);
        }
      }
      const group=Math.ceil((1+r()*volume*(soft?7:s==='road'?9:15))*(lod===2?.46:1));
      const heading=noise(x*.12,z*.12)*tau;
      for(let i=0;i<group;i++){
        const f=(r()+r()-1)*.84, g=(r()+r()-1)*.38;
        const px=x+f*Math.cos(heading)+g*Math.sin(heading);
        const pz=z+f*Math.sin(heading)-g*Math.cos(heading);
        const ground=borders?classify(px,pz):s;
        if(forbidden(ground))continue;
        const y=surfaceY(px,pz,ground)+.004+r()*.009;
        const rot=tau*r(), size=.059+r()*.131;
        contact(px+Math.cos(rot)*size*.48, y-.003,pz+Math.sin(rot)*size*.48,size*.71,size*.58,.40);
        lamina(px,y,pz,rot,size,.019*r(),pick(leaf),.73+r()*.75);
      }
    }
    const tufts=Math.floor((lod===0?1210:lod===1?673:lod===2?466:0)*multiplier);
    for(let j=0; j<tufts && used<cap-174 && count<maxV-150; j++) {
      seed=hash(key,j+10319);
      const x=x0+r()*tile,z=z0+r()*tile,s=classify(x,z);
      if(forbidden(s))continue;
      const humid=noise(x*.14,z*.14), coarse=noise(x*.49+51,z*.49+13);
      const lush=humid*.51+coarse*.49;
      const soft=natural(s);
      if(soft) {
        if(r()>.16+lush*1.14)continue;
      } else {
        const colonized=edge(x,z,.44,s);
        if(!colonized && r() > (s==='trail'?.18:s==='paving'?.027:.008)*(coarse>.4?1:.1))continue;
        if (colonized && r()>.49)continue;
      }
      const lean=noise(x*.28,z*.28)*7;
      const height=(.065+lush*lush*.69)*(.54+r()*.95)*(soft?1:s==='road'?.25:.54);
      tuft(x,surfaceY(x,z,s)-.017,z,height,humid,lean,.18+.78*coarse);
    }
  }

  const tiles=new Map();
  function rebuild(job) {
    const {ix,iz,id,level,style}=job;
    fill(ix,iz,level,style);
    const previous=tiles.get(id);
    let mesh=null;
    if(used){
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.BufferAttribute(p.slice(0,count*3),3));
      geometry.setAttribute('normal',new T.BufferAttribute(n.slice(0,count*3),3,true));
      geometry.setAttribute('color',new T.BufferAttribute(new Uint8Array(c.buffer.slice(0,count*3)),3,true));
      geometry.setAttribute('tip',new T.BufferAttribute(tip.slice(0,count),1,true));
      geometry.setAttribute('leafUV',new T.BufferAttribute(uv.slice(0,count*2),2,true));
      geometry.setIndex(new T.BufferAttribute(indices.slice(0,used),1));
      geometry.boundingSphere=new T.Sphere(new T.Vector3((ix+.5)*tile,.53,(iz+.5)*tile),tile*.94);
      mesh=new T.Mesh(geometry,material);
      mesh.name='October ground • '+ix+' / '+iz;
      mesh.matrixAutoUpdate=false;
      mesh.receiveShadow=true;
      mesh.castShadow=false;
      if(patches) mesh.add(shadeMesh(geometry.boundingSphere));
      w.root.add(mesh);
    }
    erase(previous);
    tiles.set(id,{mesh,level,style});
  }
  function erase(old) {
    if(old && old.mesh){
      w.root.remove(old.mesh);
      for(const child of old.mesh.children)child.geometry.dispose();
      old.mesh.geometry.dispose();
    }
  }

  let tasks=[], next=0, lastX=Infinity,lastZ=Infinity,lastStyle=null;
  function plan(x,z,style) {
    const here=new Set(), ranges=style.ranges;
    const r0=ranges[0],r1=ranges[1],r2=ranges[2];
    extent.value=r2;
    const radius=Math.ceil((r2+4)/tile);
    const a=Math.floor(x/tile),b=Math.floor(z/tile);
    tasks=[];next=0;
    for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++) {
      const ix=a+i, iz=b+j,id=ix*65536+iz;
      const d=Math.hypot((ix+.5)*tile-x,(iz+.5)*tile-z);
      if(d>r2+1.5)continue;
      here.add(id);
      const old=tiles.get(id);
      let level=d<r0?0:d<r1?1:2;
      if(old && old.style===style){
        // Hysteresis prevents ping-pong when walking along an LOD boundary.
        if(Math.abs(d-r0)<.97 && old.level<2)level=old.level;
        if(Math.abs(d-r1)<.97 && old.level>0)level=old.level;
        if(level===old.level)continue;
      }
      tasks.push({ix,iz,id,style,level,d});
    }
    tasks.sort((a,b)=>a.d-b.d);
    for(const [id,piece] of tiles) if(!here.has(id)){
      erase(piece);
      tiles.delete(id);
    }
  }
  function update(x,z,quality) {
    const style=settings[quality] || settings.balanced;
    const shift=(x-lastX)**2+(z-lastZ)**2;
    if(lastStyle!==style || shift>2.25**2){
      plan(x,z,style);
      lastX=x;lastZ=z;lastStyle=style;
    }
    if(next===tasks.length)return;
    const jump=shift>18**2;
    // The title and photo modes may pause after a single draw. Prime the
    // foreground on arrival; walking only ever streams a small time slice.
    const end=performance.now()+(jump?72:2.5);
    const prime=jump ? Math.min(style.ranges[1],20) : 0;
    do {
      rebuild(tasks[next++]);
    } while(next<tasks.length && (tasks[next].d<prime || performance.now()<end));
  }
  function dispose() {
    for(const old of tiles.values())erase(old);
    tiles.clear();tasks=[];next=0;lastStyle=null;
    material.dispose();contactMat.dispose();
  }
  return {update,dispose};
};
