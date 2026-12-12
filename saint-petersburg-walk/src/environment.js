import * as T from 'three'
import { clamp } from './geography.js'
import { matTexture } from './ground.js'

// All cameras sample the same local equirectangular sky, including ripples on the Neva.
const skyGLSL = `
uniform sampler2D sky;
uniform vec3 sunDirection;
uniform float daylight;
uniform float dusk;
vec3 atmosphere(vec3 d){
  float a=atan(d.z,d.x)-atan(sunDirection.z,sunDirection.x);
  float lat=asin(clamp(d.y,-1.,1.));
  vec3 clouds=textureLod(sky,vec2(.60+a*.159155,clamp(.5+lat*.31831,.5,.999)),0.).rgb;
  float warmth=pow(max(0.,dot(d,sunDirection)),9.);
  float horizon=exp(-max(d.y,0.)*4.4);
  vec3 col=clouds*mix(vec3(1.,1.08,1.14),vec3(1.38,.84,.68),dusk*(.33+.67*warmth));
  col=mix(col,vec3(.74,.73,.68)*mix(vec3(1.),vec3(1.35,.8,.55),dusk),horizon*.30);
  col+=vec3(1.,.62,.31)*dusk*warmth*.40;
  float radius=distance(d,sunDirection);
  col+=vec3(1.,.81,.53)*(.048/(.019+radius)+4.0*(1.-smoothstep(.007,.011,radius)));
  vec3 blueHour=clouds*vec3(.065,.092,.17)+horizon*vec3(.026,.036,.061);
  return mix(blueHour,col*1.35,daylight);
}`
export function createEnvironment(scene, camera, opts) {
  const skyTexture = matTexture('sky')
  const sunDir=new T.Vector3(), sun=new T.DirectionalLight(),hemi=new T.HemisphereLight()
  const common={
    sky:{value:skyTexture},sunDirection:{value:sunDir},
    daylight:{value:1},dusk:{value:0}, time:{value:0}, reflective:{value:true},
  }
  const sky=new T.Mesh(new T.SphereGeometry(1950,32,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:common,
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:`varying vec3 dir; `+skyGLSL+`
      void main(){gl_FragColor=vec4(atmosphere(normalize(dir)),1.);}`,
  }))
  // Shade only clear-depth pixels after the opaque city and the river.
  sky.renderOrder=20;sky.frustumCulled=false;scene.add(sky)
  const water = new T.Mesh(new T.PlaneGeometry(4600,3900,1,1),new T.ShaderMaterial({
    uniforms:common,
    vertexShader:`varying vec3 w;
      void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:`varying vec3 w; uniform float time; uniform bool reflective;
      uniform mat4 mirrorMatrix; uniform sampler2D reflectedCity; uniform float reflectStrength; `+skyGLSL+`
    float hash(vec2 p){return fract(sin(dot(mod(p,vec2(313.37)),vec2(23.23,37.14)))*9458.352);}
    float noise(vec2 p) {
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec3 eye=cameraPosition-w;
      float range=length(eye);
      vec3 v=normalize(eye);
      vec2 p=w.xz*vec2(.55,1.55);
      float detail=1.-smoothstep(20.,135.,range);
      float r1=noise(p+time*vec2(.29,-.21))-.5;
      float r2=noise(p.yx*2.7+time*vec2(-.36,.1))-.5;
      vec3 n=normalize(vec3(.085*r1+.043*r2*detail,1.,.14*r2+.04*r1));
      vec3 ref=reflect(-v,n);
      vec3 deep=vec3(.021,.069,.081)*(.22+.78*daylight);
      vec3 lit=mix(deep,atmosphere(vec3(ref.x,abs(ref.y),ref.z))*.73,
        (reflective?.115+.56*pow(1.-clamp(dot(n,v),0.,1.),5.):.07));
      if(reflective&&reflectStrength>.01){
        vec4 q=mirrorMatrix*vec4(w.x,0.,w.z,1.);
        vec2 st=.5+.5*q.xy/q.w;
        if(q.w>0.&&all(greaterThan(st,vec2(.03)))&&all(lessThan(st,vec2(.97)))){
          vec2 ripple=vec2(r2*.018,r1*.071+r2*.029);
          vec3 bank=texture2D(reflectedCity,st+ripple).rgb;
          lit=mix(lit,bank*vec3(.50,.61,.65),.67);
        }
      }
      if(reflective)lit+=daylight*vec3(.88,.64,.34)*pow(max(dot(ref,sunDirection),0.),230.);
      lit=mix(lit,atmosphere(vec3(ref.x,.003,ref.z))*.77,smoothstep(220.,1200.,range));
      gl_FragColor=vec4(lit,1.);
    }`,
  }))
  water.rotation.x=-Math.PI*.5;water.position.y=-2.38;water.renderOrder=10;scene.add(water)
  scene.fog=new T.FogExp2(0xc9d2cd,.00139)
  scene.add(sun,sun.target,hemi,camera)
  const torch=new T.SpotLight(0xffe7c4,0,45,.345,.68,1.65)
  torch.target.position.set(0,-.08,-1)
  torch.position.set(.13,-.09,.11)
  camera.add(torch,torch.target)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-121,right:121,top:121,bottom:-121,near:1,far:760})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias=.055
  sun.shadow.bias=-.00015
  sun.shadow.radius=2
  sun.shadow.autoUpdate=false
  const last=new T.Vector2(1e6,1e6)
  function apply(refreshShadow=true){
    const t=opts.dayTime
    const day=clamp(Math.sin((t+.03)*Math.PI*1.07)*3.25,0,1)
    const dusk=clamp(1.18-Math.sin(t*Math.PI)*1.15,.06,1)
    const az=(t-.5)*Math.PI*1.105
    const el=Math.max(.083,Math.sin((t+.016)*Math.PI*1.05)*.89)
    sunDir.set(-Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el))
    common.daylight.value=day;common.dusk.value=dusk
    common.reflective.value=opts.reflections
    sun.color.set(0xfff6e1).lerp(new T.Color(0xffb273),dusk)
    sun.intensity=day*(3.25-.52*dusk)+.08
    hemi.color.set(0xdce9fc).lerp(new T.Color(0x8992ad),dusk*.59)
    hemi.groundColor.set(0xe4c3a6).lerp(new T.Color(0x52667c),1-day)
    hemi.intensity=(opts.bounce?1.66:1.04)*(.115+day*.885)
    scene.fog.color.set(0xd8dcd8).lerp(new T.Color(0xf3c798),.62*dusk).lerp(new T.Color(0x394659),1-day)
    scene.fog.density=.00147+.00024*dusk
    torch.intensity=opts.flashlight?97:0
    if(refreshShadow)last.set(1e6,1e6)
  }
  function tick(time){
    common.time.value=time
    sky.position.copy(camera.position)
    if(Math.hypot(last.x-camera.position.x,last.y-camera.position.z)>21){
      last.set(camera.position.x,camera.position.z)
      sun.target.position.set(last.x,1,last.y)
      sun.position.copy(sun.target.position).addScaledVector(sunDir,370)
      sun.shadow.needsUpdate=true
    }
  }
  apply()
  return {apply, tick, sunDir, common, water, sky, sun}
}
