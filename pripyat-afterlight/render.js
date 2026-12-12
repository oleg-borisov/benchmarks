'use strict';
Object.assign(Zone, (()=>{
 const {T,World,rect,rand:R,plant,sample,dist,clamp}=Zone,PI=Math.PI;
 function river(w) {
   w.cell=550;w.layer='vista';
   window.buildVista(w.builder());
   const b=w.builder();
   // A scenic, deliberately un-georeferenced view; visitors remain on this bank.
   w.parcel(rect(0,-207,3200,640),.21,'earth',0xbbbd98,6);
   b.box(0,.13,112.8,2250,.55,1.2,0x6d6c5a,'stone');
   w.field.coast=true;
   w.field.register(rect(0,192,3400,158.1),'water');
   w.field.register(rect(0,282,1490,9),'paving');
   w.field.register(rect(0,316,1490,6.6),'road');
   w.parcel(rect(0,626,3200,710),-.044,'earth',0xd1d2aa,6);
   w.parcel(rect(0,282,1490,9),.088,'paving',0xc6c7bf,3.8);
   w.parcel(rect(0,316,1490,6.6),.07,'road',0xc7c8c0,4.2);
   for(let i=0;i<420;i++){
      const x=R()*1680-840,z=R()*27+82;
      const h=3+R()**2*9;
      plant(w,b,x,z,h,Math.floor(R()*4),false);
   }
   for(let i=0;i<980;i++){
     const x=R()*1440-720,z=333+R()*262;
     plant(w,b,x,z,6+R()*15,Math.floor(R()*4),z<401);
   }
   for(let x=-642;x<640;x+=5){
     b.box(x,.13,272,4.94,.26,1.3,0xaba493,'concrete');
     b.box(x,.065,273.12,4.93,.11,.84,0x867454,'stone',0,.12);
   }
   for(let i=0;i<10;i++){
     const x=sample([-377,-367,-276,-136,-92,71,200,243,302,390])+R()*4;
     plant(w,b,x,289+R()*17,7+R()*8,i%4,true,true);
   }
   b.block(0,271.3,1500,2.7);
   w.flush();
 }
 const sunDir=new T.Vector3(.40,.64,.91).normalize();
 function sky(pix){
  const u={sky:{value:pix.sky||null},hasImage:{value:!!pix.sky},sun:{value:sunDir},warm:{value:.44}};
  const mat=new T.ShaderMaterial({depthWrite:false,side:T.BackSide,uniforms:u,
   vertexShader:`varying vec3 ray;
    void main(){ ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w; }`,
   fragmentShader:`varying vec3 ray;uniform sampler2D sky;uniform bool hasImage;uniform vec3 sun;uniform float warm;
    void main(){
     vec3 r=normalize(ray);float y=smoothstep(-.03,.82,r.y);
     vec3 upper=vec3(.21,.32,.43); vec3 fog=vec3(.68,.74,.79);
     vec3 col=mix(fog,upper,y);
     vec2 uv=vec2(atan(r.z,r.x)*.15915494+.5,asin(clamp(r.y,-1.,1.))*.31830989+.5);
     if(hasImage){
       vec3 clouds=textureLod(sky,uv,0.).rgb;
       float edge=min(uv.x,1.-uv.x);
       if(edge<.007){
        vec3 opposite=textureLod(sky,vec2(1.-uv.x,uv.y),0.).rgb;
        clouds=mix(clouds,opposite,.5*(1.-smoothstep(0.,.007,edge)));
       }
       col=mix(col,clouds*1.12,smoothstep(.0,.18,r.y)*.89);
     }
     float n=max(0.,dot(r,sun));
     col+=vec3(.95,.73,.45)*warm*(pow(n,12.)*.8+1.6*pow(n,214.)+3.*pow(n,3400.));
     gl_FragColor=vec4(col,1.);
    }`});
   const mesh=new T.Mesh(new T.SphereGeometry(1024,44,28),mat);
   mesh.frustumCulled=false;mesh.renderOrder=990;return mesh;
 }
 function makeWater(reflection){
  const mat=new T.ShaderMaterial({
   uniforms:{mirror:{value:reflection.texture},resolution:{value:new T.Vector2()},flow:{value:0},reflecting:{value:true}},
   vertexShader:`varying vec3 p; void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:`varying vec3 p;uniform vec2 resolution;uniform float flow; uniform bool reflecting;uniform sampler2D mirror;
    void main(){
     vec3 ray=normalize(cameraPosition-p);
     vec2 st=gl_FragCoord.xy/resolution;st.y=1.-st.y;
     float rip=sin(p.z*8.2+p.x*.72+flow)*.45+sin(p.z*13.9-p.x*.37-flow*.92)*.26+sin(p.x*.62+flow*.47)*.34;
     float r2=sin(p.z*29.41+p.x*1.2+flow*1.47+sin(p.x*.93));
     vec3 light=vec3(.53,.58,.61);
     if(reflecting){
        vec2 perturb=vec2(rip*.002,.0028*rip+.0009*r2);
        light=texture2D(mirror,clamp(st+perturb,vec2(.002),vec2(.998))).rgb;
     }
     float fres=pow(max(1.-ray.y,0.),4.);
     vec3 water=mix(vec3(.048,.076,.083),light*vec3(.61,.71,.76),.35+.44*fres);
     gl_FragColor=vec4(water+vec3(rip*.012+r2*.006),1.);
    }`});
   const plane=new T.Mesh(new T.PlaneGeometry(3400,158.1),mat);plane.rotation.x=-PI/2;plane.position.set(0,-.045,192);return plane;
 }
 function optics(){
  const m=new T.ShaderMaterial({depthTest:false,depthWrite:false,
   uniforms:{frame:{value:null},depth:{value:null},project:{value:new T.Vector2()},ao:{value:true},aoSamples:{value:12},texel:{value:new T.Vector2()},ev:{value:1},lens:{value:.65},sharp:{value:.36},
    grain:{value:0},shafts:{value:true},lightPos:{value:new T.Vector2()},front:{value:0}},
   vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`varying vec2 coord;uniform sampler2D frame;uniform vec2 texel;uniform float ev,lens,sharp,grain,front;
    uniform vec2 lightPos;uniform bool shafts,ao;uniform int aoSamples;uniform sampler2D depth;uniform vec2 project;
    vec3 surface(vec2 p){
     const float near=.082, far=2300.;
     float d=near*far/(far-texture2D(depth,p).x*(far-near));
     return vec3((p*2.-1.)*project,-1.)*d;
    }
    // A compact horizon contact pass in view space. Choose the shorter of
    // forward/back differences, so the sky is not a wall around a silhouette.
    float occlusion(vec2 p){
     vec3 c=surface(p);float d=-c.z;if(d>102.)return 1.;
     vec2 hx=vec2(texel.x,0.),hy=vec2(0.,texel.y);
     vec3 e=surface(p+hx)-c,w=c-surface(p-hx);
     vec3 n=surface(p+hy)-c,s=c-surface(p-hy);
     vec3 tangent=cross(abs(e.z)<abs(w.z)?e:w,abs(n.z)<abs(s.z)?n:s);
     vec3 normal=tangent*inversesqrt(max(1.e-14,dot(tangent,tangent)));
     float radius=clamp(.19+.029*d,.18,2.75);
     vec2 texR=radius*.5/(d*project);
     float occ=0.;
     float a=fract(dot(floor(gl_FragCoord.xy),vec2(.073,.311)))*6.283;
     vec2 dir=vec2(cos(a),sin(a));
     for(int i=1;i<=12;i++){
       if(i>aoSamples)break;
       float k=(float(i)+1.)/float(aoSamples+1);
       vec3 v=surface(p+texR*dir*k*k)-c;
       float l=length(v);
       float toward=max(dot(normal,v)/max(l,.0005)-.085,0.);
       occ+=toward*(1.-smoothstep(radius*.12,radius*1.23,l))*smoothstep(.004,.016,l);
       dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
     }
     return 1.-min(.53,occ*.176*12./float(aoSamples))*(1.-smoothstep(68.,100.,d));
    }
    float noise(vec2 p){return fract(52.982 * fract(dot(p,vec2(.06711056,.00583715))));}
    vec3 srgb(vec3 x){return mix(12.92*x,1.055*pow(max(x,0.),vec3(1./2.4))-.055,step(.0031308,x));}
    void main(){
     vec2 xy=coord*2.-1.;float rad=dot(xy,xy);
     vec2 u=(xy*(1.+lens*(rad-2.)*.064))*.5+.5;
     vec4 frameSample=texture2D(frame,u);vec3 mid=frameSample.rgb;
     vec2 t=texel,dx=vec2(t.x,0.),dy=vec2(0.,t.y);
     vec3 near4=(texture2D(frame,u+dx).rgb+texture2D(frame,u-dx).rgb+texture2D(frame,u+dy).rgb+texture2D(frame,u-dy).rgb)*.25;
     vec3 c=mid+clamp(mid-near4,vec3(-.035),vec3(.038))*sharp;
     vec2 ch=xy*lens*rad*t*.64;
     c.r+=texture2D(frame,u+ch).r-mid.r;c.b+=texture2D(frame,u-ch).b-mid.b;
     if(ao&&frameSample.a>.05)c*=occlusion(u);
     if(shafts&&front>0.){
       float scatter=0.;vec2 toSun=lightPos-u;
       for(int i=1;i<=9;i++) {
         vec2 tap=u+toSun*float(i)*.055;vec3 l=texture2D(frame,tap).rgb;
         scatter+=smoothstep(.48,.92,dot(l,vec3(.21,.72,.07)));
       }
       c+=scatter*.0095*front*vec3(1.,.79,.51)*max(0.,1.-length(toSun));
     }
     c=max(c*ev,0.);
     // Gentle shoulder, low-end teal lift and a warm print response.
     c=c*(1.12+.32*c)/(1.+.65*c);
     c=srgb(c);
     float l=dot(c,vec3(.23,.66,.11));
     c=mix(vec3(l),c,.925);
     c=(c-.44)*1.055+.44;
     c=c*vec3(1.027,1.007,.968)+vec3(.004,.009,.017)*(1.-l);
     c*=max(.4,1.-(.038+.050*lens)*rad*rad);
     c+=(noise(gl_FragCoord.xy+grain)-.5)*.010;
     gl_FragColor=vec4(c,1.);
    }`});
  return m;
 }
 class Painter {
  constructor(canvas){
    const options={antialias:false,powerPreference:'high-performance',alpha:false,stencil:false,preserveDrawingBuffer:false};
    const gl=canvas.getContext('webgl2',options);
    if(!gl)throw Error('WebGL 2');
    this.gl=new T.WebGLRenderer({canvas,context:gl,...options});
    this.gl.shadowMap.enabled=true;this.gl.shadowMap.type=T.PCFSoftShadowMap;
    this.gl.shadowMap.autoUpdate=false;
    this.gl.autoClear=true;
    this.cam=new T.PerspectiveCamera(61,1,.082,2300);this.cam.rotation.order='YXZ';
    this.secondary=this.cam.clone();this.scene=new T.Scene();
    this.scene.fog=new T.FogExp2(0xa2b1bd,.0061);
    this.hemi=new T.HemisphereLight(0xe0ecff,0xa69783,1.26);this.scene.add(this.hemi);
    this.sun=new T.DirectionalLight(0xffedcd,2.75);
    this.sun.castShadow=true;
    Object.assign(this.sun.shadow.camera,{left:-86,right:86,bottom:-86,top:86,near:1,far:330});
    this.sun.shadow.camera.updateProjectionMatrix();this.sun.shadow.bias=-.00023;this.sun.shadow.normalBias=.021;
    this.sun.shadow.mapSize.set(3072,3072);
    this.scene.add(this.sun,this.sun.target);
    this.torch=new T.SpotLight(0xfff2d6,0,49,.46,.74,1.7);
    this.scene.add(this.torch,this.torch.target);
    this.shadowAt=new T.Vector3(1e6,0,0);
    this.mirror=new T.WebGLRenderTarget(510,310);
    this.target=new T.WebGLRenderTarget(32,32,{depthTexture:new T.DepthTexture(32,32,T.UnsignedIntType),type:gl.getExtension('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType});
    const formats=gl.getInternalformatParameter(gl.RENDERBUFFER,this.target.texture.type===T.HalfFloatType?gl.RGBA16F:gl.RGBA8,gl.SAMPLES);
    this.msaa=Math.min(4,Math.max(0,...(formats||[])));
    this.quickSamples=Math.max(0,...Array.from(formats||[]).filter(n=>n<=2));
    this.renderScale=1;this.slowFrames=0;this.quickFrames=0;this.lastAdjust=-Infinity;
    this.cullAt=new T.Vector2(Infinity,Infinity);this.cullRange=0;
    this.mirrorPosition=new T.Vector3();this.mirrorRotation=new T.Quaternion();
    this.post=new T.Scene();this.postCam=new T.OrthographicCamera(-1,1,1,-1,0,2);this.postCam.position.z=1;
    this.finish=optics();this.post.add(new T.Mesh(new T.PlaneGeometry(2,2),this.finish));
    this.water=makeWater(this.mirror);
    this.finish.uniforms.frame.value=this.target.texture;this.finish.uniforms.depth.value=this.target.depthTexture;
    this.quality='balanced';this.reflections=true;this.shore=false;this.lastMirror=0;
  }
  load({pix,m,breeze}){
    this.breeze=breeze;this.pix=pix;this.movement=!matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.dome=sky(pix);this.scene.add(this.dome);
    this.city=new World(this.scene,m);this.coast=new World(this.scene,m);
    this.coast.root.add(this.water);this.coast.root.visible=false;
  }
  place(shore){
   this.shore=shore;this.city.root.visible=!shore;this.coast.root.visible=shore;
   this.scene.fog.density=shore?.00102:this.quality==='low'?.008:.0047;
   this.shadowAt.x=1e6;this.lastMirror=-Infinity;this.cullAt.set(Infinity,Infinity);
   this.cam.fov=shore?49:61;
  }
  adapt(frameMs,now){
    if(this.quality!=='balanced'||frameMs<1||frameMs>2000)return false;
    this.slowFrames=frameMs>34?this.slowFrames+(frameMs>80?3:1):Math.max(0,this.slowFrames-2);
    this.quickFrames=frameMs<19?this.quickFrames+1:0;
    if(now-this.lastAdjust<1300)return false;
    const prev=this.renderScale;
    if(this.slowFrames>=9)this.renderScale=Math.max(.56,prev-(frameMs>80?.18:.12));
    else if(this.quickFrames>=100)this.renderScale=Math.min(1,prev+.08);
    if(Math.abs(this.renderScale-prev)<.001)return false;
    this.lastAdjust=now;this.slowFrames=this.quickFrames=0;
    return this.resize();
  }
  resize(quality=this.quality){
    const different=this.quality!==quality;
    if(different){this.renderScale=1;this.slowFrames=this.quickFrames=0;this.lastAdjust=-Infinity}
    this.quality=quality;
    const w=innerWidth,h=innerHeight;
    const maxPixels={low:610000,balanced:940000,native:3600000,ultra:6240000}[quality];
    const dpr=Math.min(Math.sqrt(maxPixels/(w*h)),({low:.7,balanced:1,native:devicePixelRatio,ultra:Math.max(1.5,devicePixelRatio)})[quality])*(quality==='balanced'?this.renderScale:1);
    const width=Math.max(2,Math.floor(w*dpr)),height=Math.max(2,Math.floor(h*dpr));
    const size=quality==='low'?1536:quality==='balanced'?2560:quality==='ultra'?4096:3072;
    if(size!==this.sun.shadow.mapSize.x){
       if(this.sun.shadow.map)this.sun.shadow.map.dispose();
       this.sun.shadow.map=null;this.sun.shadow.mapSize.set(size,size);
    }
    this.gl.setSize(width,height,false);
    this.cam.aspect=w/h;
    this.cam.updateProjectionMatrix();
    const msaa=quality==='low'?0:quality==='balanced'?this.quickSamples:this.msaa;
    if(this.target.samples!==msaa){this.target.dispose();this.target.samples=msaa}
    this.target.setSize(width,height);this.mirror.setSize(Math.ceil(width*.6),Math.ceil(height*.6));
    this.finish.uniforms.texel.value.set(1/width,1/height);
    this.water.material.uniforms.resolution.value.set(width,height);
    this.scene.fog.density=this.shore?.00102:quality==='low'?.008:.0047;
    if(different||!this.sun.shadow.map)this.shadowAt.x=1e6;
    this.lastMirror=-Infinity;
    return width+' × '+height;
  }
  draw(player,t){
    const {cam,gl,scene,sun,torch,water,mirror,secondary}=this;
    const {x,z,y,pitch,yaw,roll}=player;
    if(this.breeze)this.breeze.value=this.movement?t:0;
    cam.position.set(x,y,z);cam.rotation.set(pitch,yaw,roll||0,'YXZ');
    cam.updateMatrixWorld();this.dome.position.copy(cam.position);
    torch.position.copy(cam.position);torch.target.position.set(0,0,-1).applyMatrix4(cam.matrixWorld);
    if(this.shadowAt.distanceToSquared(cam.position)>(this.quality==='balanced'?8:12)**2){
      this.shadowAt.copy(cam.position);
      sun.position.copy(cam.position).addScaledVector(sunDir,151);
      sun.target.position.copy(cam.position);this.gl.shadowMap.needsUpdate=true;
    }
    const world=this.shore?this.coast:this.city;
    world.stream ||= new Zone.Stream(world,this.pix,this.breeze);
    const streamed=world.stream.sync(x,z,this.quality,cam);
    if(streamed&&(this.quality==='native'||this.quality==='ultra'))gl.shadowMap.needsUpdate=true;
    const range=this.shore?1380:this.quality==='low'?200:340;
    if(this.cullRange!==range||(x-this.cullAt.x)**2+(z-this.cullAt.y)**2>9){
      this.cullRange=range;this.cullAt.set(x,z);world.cull(x,z,range+3);
    }
    this.finish.uniforms.ao.value=this.quality!=='low';
    this.finish.uniforms.aoSamples.value=this.quality==='balanced'?7:12;
    const fy=Math.tan(cam.fov*Math.PI/360);this.finish.uniforms.project.value.set(fy*cam.aspect,fy);
    const lens=this.finish.uniforms,origin=cam.position.clone().addScaledVector(sunDir,900).project(cam);
    lens.front.value=clamp(sunDir.dot(cam.getWorldDirection(new T.Vector3()))*3-1.6,0,1);
    lens.lightPos.value.set(origin.x*.5+.5,origin.y*.5+.5);
    lens.grain.value=(t*31)%257;
    if(this.shore){
     water.material.uniforms.flow.value=t;water.material.uniforms.reflecting.value=this.reflections;
     const quick=this.quality==='balanced'||this.quality==='low';
     const mirrorMoved=!quick||this.mirrorPosition.distanceToSquared(cam.position)>.23**2||
       Math.abs(this.mirrorRotation.dot(cam.quaternion))<.99999;
     if(this.reflections&&(t<this.lastMirror||this.lastMirror===-Infinity||
        (mirrorMoved&&t-this.lastMirror>(quick?.105:.06)))){
      this.mirrorPosition.copy(cam.position);this.mirrorRotation.copy(cam.quaternion);
      this.lastMirror=t;secondary.copy(cam);secondary.position.y=-cam.position.y-.09;
      secondary.rotation.set(-pitch,yaw,-(roll||0),'YXZ');secondary.updateMatrixWorld();
      water.visible=false;this.dome.position.copy(secondary.position);
      gl.setRenderTarget(mirror);gl.render(scene,secondary);
      water.visible=true;this.dome.position.copy(cam.position);
     }
    }
    if(!this.shore)window.updateGlassProbe(this,world,cam);
    gl.setRenderTarget(this.target);gl.render(scene,cam);
    this.stats={...gl.info.render};gl.setRenderTarget(null);gl.render(this.post,this.postCam);
  }
 }
 return {Painter,river};
})());
