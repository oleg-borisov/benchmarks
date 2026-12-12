'use strict';
/* Original drawn layers: Soviet panel facades, weathered finishes and autumn canopy.
   Colors are purposefully varied within a muted set sampled by eye, not photo decals. */
Object.assign(Zone, (()=>{
 const {T,rand:R,sample,clamp}=Zone;
 function draw(w,h,fn,repeat=true){
   const el=document.createElement('canvas');el.width=w;el.height=h;
   fn(el.getContext('2d',{willReadFrequently:true}),w,h);
   const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;
   if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping;
   tex.anisotropy=4;return tex;
 }
 function patina(g,w,h,amount=24){
   const pixels=g.getImageData(0,0,w,h);
   for(let i=0;i<pixels.data.length;i+=4){
     const u=(R()+R()-1)*amount;
     pixels.data[i]+=u;pixels.data[i+1]+=u;pixels.data[i+2]+=u;
   }
   g.putImageData(pixels,0,0);
   for(let n=0;n<100;n++){
     const x=R()*w,y=R()*h,b=R()*32,l=R()*h*.45;
     const grad=g.createLinearGradient(x,y,x,y+l);
     grad.addColorStop(0,'rgba(39,31,11,'+R()*.17+')');grad.addColorStop(1,'rgba(61,62,38,0)');
     g.fillStyle=grad;g.fillRect(x,y,b,l);
   }
 }
 function finish(type){
   return draw(512,512,(g,w,h)=>{
    g.fillStyle=type==='rust'?'#bcaa97':'#eeeeeb';g.fillRect(0,0,w,h);
    if(type==='tile'||type==='brick'){
     g.fillStyle='#867e70';g.fillRect(0,0,w,h);
     for(let j=0;j<20;j++)for(let i=-1;i<20;i++){
        const c=165+R()*85;
        g.fillStyle='rgb('+c+','+c+','+c+')';
        const s=type==='brick'?51.2:25.6;
        g.fillRect((i+(type==='brick'&&j%2?.5:0))*s,j*25.6,s-1.6,24);
     }
    }else if(type==='rust'||type==='metal'){
      for(let i=0;i<420;i++){
       let x=R()*w,y=R()*h;
       const n=type==='rust'?15:6;
       g.fillStyle=R()>.25?'rgba(130,57,15,.20)':'rgba(72,40,20,.19)';
       for(let j=0;j<n;j++){g.fillRect(x,y,R()*8,R()*9);x+=7*(R()-.5);y+=5*(R()-.35)}
      }
    }else if(type==='wood'){
      for(let i=0;i<2300;i++){g.fillStyle='rgba(36,24,17,'+R()*.28+')';g.fillRect(R()*w,R()*h,R()*114,R()*3)}
    }
    patina(g,w,h,type==='rust'?88:31);
   });
 }
 function apartment(bare){
  return draw(1024,1024,(g,w,h)=>{
   const panel=256;
   for(let row=0;row<4;row++)for(let col=0;col<4;col++){
    const u=panel*col,v=panel*row;
    const c=181+R()*34;
    g.fillStyle='rgb('+c+','+(c-4)+','+(c-13)+')';g.fillRect(u,v,panel,panel);
    // Precast joints; drip stains accumulate below seams and window heads.
    g.fillStyle='#665f55';g.fillRect(u,v,panel,3);g.fillRect(u,v,3,panel);
    g.fillStyle='#eadfc8';g.fillRect(u+3,v+4,2,panel);g.fillRect(u+4,v+4,251,2);
    for(let i=0;i<28;i++){
     g.fillStyle='rgba(47,44,33,'+R()*.10+')';
     g.fillRect(u+R()*panel,v+5,R()*8,R()*170);
    }
    if(bare)continue;
    const x=u+48+Math.floor(R()*12),y=v+44,win=153;
    g.fillStyle='#494539';g.fillRect(x-4,y-6,win+10,151);
    g.fillStyle='#ded4bf';g.fillRect(x+5,y+9,win,135);
    const glass=['#252d30','#555e5d','#2d3634','#172023','#756e5e','#303638','#424643','#171714'];
    for(let k=0;k<3;k++){
     const bx=x+9+k*49,by=y+14;
     const grad=g.createLinearGradient(bx,by,bx,by+122);
     grad.addColorStop(0,sample(glass));grad.addColorStop(1,sample(['#242621','#1c1917','#111615','#403e32']));
     g.fillStyle=grad;g.fillRect(bx,by,44,122);
     if(R()<.46){
       g.fillStyle='#b9ad99';g.fillRect(bx,by+40,44,4);
       g.fillStyle='#22211e';g.fillRect(bx,by+45,44,3);
     }
     if(R()<.33){
       g.fillStyle='#0c100f';g.beginPath();g.moveTo(bx,by+20);
       g.lineTo(bx+21,by+38);g.lineTo(bx+44,by+30);g.lineTo(bx+44,by+122);g.lineTo(bx,by+122);g.fill();
     }
    }
    g.fillStyle='rgba(0,0,0,.4)';g.fillRect(x+3,y+6,150,12);
    g.fillStyle='#eee2cb';g.fillRect(x-4,y+139,win+12,7);g.fillStyle='#474435';g.fillRect(x-4,y+146,win+12,5);
    for(let i=0;i<14;i++){g.fillStyle='rgba(72,61,45,.11)';g.fillRect(x+R()*156,y+151,R()*7,R()*64)}
   }
   patina(g,w,h,28);
  });
 }
 // Multi-layer crown cards generated only once. Trunks near walking paths are 3D.
 function crown(type){
  return draw(768,1024,(g,w,h)=>{
   // Keep even the outermost branches inside the transparent border of the card.
   const bare=type===3,poplar=type===2;
   g.translate(384,1020);g.scale(.69,.90);g.translate(-384,-1020);
   const palette=[
    ['#443e24','#6a602c','#8c8036','#a49843','#b5a54e','#c1af5c','#d2bb64'],
    ['#373825','#514d29','#696337','#898344','#aea452','#c2ad58','#ccb86c'],
    ['#464327','#6b632f','#797532','#938f3c','#ab9f43','#c2b85f','#ccbb74'],
    ['#493f2d','#695235','#846436','#94753c','#ad8542','#c2934d','#d5aa5e']
   ][type];
   const clusters=[];g.lineCap='round';
   function branch(x,y,angle,length,radius,depth){
    const dx=Math.cos(angle)*length*(poplar?.49:1),dy=Math.sin(angle)*length;
    const nx=x+dx,ny=y+dy, mx=x+dx*.5+(R()-.5)*length*.16,my=y+dy*.5+(R()-.5)*length*.14;
    g.lineWidth=Math.max(.55,radius);g.strokeStyle=depth>4?'#514739':'#4c402d';
    g.beginPath();g.moveTo(x,y);g.lineTo(mx,my);g.lineTo(nx,ny);g.stroke();
    if(radius>4){
     g.lineWidth=radius*.3;g.strokeStyle=type===1?'#bbb5a2':'#786d59';
     g.beginPath();g.moveTo(x+radius*.2,y);g.lineTo(mx+radius*.2,my);g.lineTo(nx+radius*.1,ny);g.stroke();
    }
    if(depth<3&&(!bare||R()<.05))clusters.push([nx,ny,R()]);
    if(depth<1)return;
    for(const dir of [-1,1]){
     let a=angle+dir*(.26+R()*.71);
     a+=( -Math.PI/2-a )*(poplar?.55:.21);
     branch(nx,ny,a,length*(.63+R()*.20),radius*.69,depth-1);
    }
   }
   const y0=1018,spine=poplar?122:185;
   branch(385,y0,-Math.PI/2,spine,19,7);
   for(let n=0;n<(poplar?24:11);n++){
    const lead=R(),a=(n%2?1:-1)*(.35+R()*.96)-Math.PI/2;
    const yy=760-lead*(poplar?460:338);
    const xx=383+Math.sin(lead*8)*7;
    g.strokeStyle=type===1?'#c3ba9d':'#5d503e';g.lineWidth=10*(1-lead)+3;
    g.beginPath();g.moveTo(385,y0);g.lineTo(xx,yy);g.stroke();
    branch(xx,yy,a,(poplar?122:148)*(1-.48*lead),5+7*R(),6);
   }
   clusters.sort((a,b)=>a[2]-b[2]);
   for(const [x,y,light] of clusters){
     const grad=clamp(.24+light*.61+.30*(.4-y/h)+.10*(x/w-.5),0,1);
     if(!bare){
       g.globalAlpha=.21;g.fillStyle=palette[Math.floor(grad*4)];
       g.beginPath();g.ellipse(x,y,17+R()*11,11+R()*10,0,0,Math.PI*2);g.fill();
     }
     g.globalAlpha=.98;
     const size=bare?9:13;
     for(let n=0;n<size;n++){
       const dx=(R()+R()-1)*65,dy=(R()+R()-1)*54,s=1.5+R()*5.6;
       g.fillStyle=palette[clamp(Math.floor((grad+.4*R()-.28-dy*.008)*7),0,6)];
       g.beginPath();g.ellipse(x+dx,y+dy,s,s*(.42+.5*R()),R()*3,0,Math.PI*2);g.fill();
     }
   }
   g.resetTransform();
   g.globalCompositeOperation='destination-in';
   g.globalAlpha=1;
   let fade=g.createLinearGradient(0,0,w,0);
   fade.addColorStop(0,'transparent');fade.addColorStop(.04,'black');fade.addColorStop(.96,'black');fade.addColorStop(1,'transparent');
   g.fillStyle=fade;g.fillRect(0,0,w,h);
  },false);
 }
 function grass(tall=false){
   return draw(384,256,(g,w,h)=>{
     for(let n=0;n<260;n++){
       const x=64+R()*(w-128),height=20+R()**2*207,dx=(R()-.46)*114;
       g.fillStyle=sample(tall?['#6d6037','#867240','#b2965d','#b9ac71','#837149']:['#77763f','#57552a','#888146','#afa363','#96844e']);
       g.beginPath();g.moveTo(x,h);g.quadraticCurveTo(x+dx*.28,h-height*.65,x+dx,h-height);
       g.quadraticCurveTo(x+dx*.35,h-height*.71,x+3+R()*3,h);g.fill();
       if(tall&&n%4===0)g.fillRect(x+dx,h-height-7,3,13);
     }
   },false);
 }
 function floorDetail(contact=false){
  return draw(256,256,(g,w,h)=>{
   if(contact){
    const grad=g.createRadialGradient(128,128,3,128,128,128);
    grad.addColorStop(0,'rgba(18,15,12,.87)');grad.addColorStop(.4,'rgba(24,22,18,.5)');
    grad.addColorStop(1,'rgba(24,22,18,0)');g.fillStyle=grad;g.fillRect(0,0,w,h);return;
   }
   for(let i=0;i<176;i++){
      const x=128+(R()+R()-1)*126,y=128+(R()+R()-1)*126,angle=R()*6.28;
      g.fillStyle=sample(['#b27933','#6c4a24','#af843d','#8e672a','#705224','#b5944e','#67532a']);
      g.beginPath();g.ellipse(x,y,2+R()*5,1.8+R()*2,angle,0,Math.PI*2);g.fill();
   }
  },false);
 }
 async function materials(){
  const m={},loader=new T.TextureLoader(),pix={},breeze={value:0};
  await Promise.all(Object.entries(window.ZONE_IMAGES).map(async([name,src])=>{
    const tex=await loader.loadAsync(src);
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
    if(!name.includes('normal')&&!name.includes('rough'))tex.colorSpace=T.SRGBColorSpace;
    pix[name]=tex;
  }));
  function wall(name,map,tiling,lift=1,normal=null,rough=null){
    const mat=new T.MeshStandardMaterial({map,normalMap:normal,normalScale:new T.Vector2(.47,.47),roughnessMap:rough,roughness:.92});
    // Per-axis UV scale keeps the frequency in metres instead of stretching single tiles across a building.
    mat.onBeforeCompile=shader=>{
     shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      #if defined(USE_INSTANCING) && defined(USE_MAP)
        vec3 dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec2 faceDim=abs(normal.x)>.8?dims.zy:(abs(normal.y)>.8?dims.xz:dims.xy);
        vMapUv=uv*faceDim/${tiling.toFixed(3)}+instanceMatrix[3].xz*.37;
        #ifdef USE_NORMALMAP
          vNormalMapUv=vMapUv;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv=vMapUv;
        #endif
      #endif`);
     shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #ifdef USE_MAP
        vec3 ink=texture2D(map,vMapUv).rgb;
        float lum=dot(ink,vec3(.30,.58,.12));
        diffuseColor.rgb*=clamp(mix(vec3(lum),ink,.44)*${lift.toFixed(3)},.061,1.32);
      #endif`);
    };
    mat.customProgramCacheKey=()=>name+tiling+lift;m[name]=mat;
  }
  wall('concrete',pix['concrete-color'],3.8,4.7,pix['concrete-normal'],pix['concrete-roughness']);
  wall('plaster',pix['cracked_concrete-color'],5,4.8);
  wall('stone',pix['concrete_moss-color'],3.3,5.3);
  for(const name of ['metal','rust','wood','brick','tile'])wall(name,finish(name),name==='brick'?2.7:1.6,name==='rust'?1.55:1);
  m.paint=m.plaster;m.plain=new T.MeshLambertMaterial();m.dark=new T.MeshLambertMaterial({color:0xbab9ad});
  m.glass=new T.MeshPhongMaterial({specular:0x96a6a8,shininess:48});
  m.glass.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 toEye=normalize(vViewPosition);
     vec3 reflected=inverseTransformDirection(reflect(-toEye,normal),viewMatrix);
     outgoingLight=mix(outgoingLight,outgoingLight+vec3(.118,.15,.166),smoothstep(-.10,.42,reflected.y)*.56);
     #include <opaque_fragment>`);
  };
  function ground(name,texture,normal=null){
   m[name]=new T.MeshStandardMaterial({map:texture,normalMap:normal,normalScale:new T.Vector2(.6,.6),roughness:.94,side:T.DoubleSide,vertexColors:true});
   m[name].onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     vec3 closeUp=texture2D(map,vMapUv).rgb;
     vec3 coarse=texture2D(map,vec2(vMapUv.y,-vMapUv.x)*.257).rgb;
     diffuseColor.rgb*=mix(closeUp,coarse,.31);
    `);
   };
  }
  ground('road',pix['asphalt_02-color'],pix['asphalt_02-normal']);
  ground('paving',pix['cracked_concrete-color'],pix['cracked_concrete-normal']);
  ground('trail',pix['concrete_moss-color']);
  ground('earth',pix['forest-color']||pix['concrete_moss-color'],pix['forest-normal']||null);
  for(const kind of ['panel','endwall']){
   m[kind]=new T.MeshLambertMaterial({map:apartment(kind==='endwall'),side:T.DoubleSide,vertexColors:true});
  }
  for(const name of ['crown0','crown1','crown2','crown3','grass','tallgrass','litter']){
    const tree=name.startsWith('crown');
    const map=tree?crown(+name.slice(-1)):name==='litter'?floorDetail():grass(name==='tallgrass');
    m[name]=new T.MeshLambertMaterial({map,alphaTest:tree?.41:.36,side:T.DoubleSide,emissive:tree?0x0b0903:0x040300});
    if(name!=='litter'){
      m[name].customProgramCacheKey=()=>tree?'crown':'grass';
      m[name].onBeforeCompile=shader=>{
        shader.uniforms.uBreeze=breeze;
        shader.vertexShader='uniform float uBreeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          #ifdef USE_INSTANCING
           float phase=instanceMatrix[3].x*.125+instanceMatrix[3].z*.14;
           transformed.x+=uv.y*uv.y*sin(uBreeze*1.20+phase)*${tree?'.007':'.059'};
          #endif`);
        if(tree)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
          #include <normal_fragment_begin>
          normal=normalize(normal*.55+vec3(0.,.81,.26));
        `);
      };
    }
  }
  m.contact=new T.MeshBasicMaterial({map:floorDetail(true),transparent:true,opacity:.67,depthWrite:false,side:T.DoubleSide});
  m.water=new T.MeshPhongMaterial({color:0x56676a,specular:0xbcc0be,shininess:32,side:T.DoubleSide,vertexColors:true});
  return {m,pix,breeze};
 }
 return {materials};
})());
