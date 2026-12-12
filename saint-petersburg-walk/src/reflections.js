import * as T from 'three'

// The reflecting surfaces in this scene are below the camera. Compute the
// lowest of all four perspective rays, including the small walking roll.
// When the whole view is above the horizon, the mirror cannot affect a pixel.
export function seesReflectingGround(camera) {
  if(camera.position.y<=.8)return true
  const {x,y,z,w}=camera.quaternion
  const forwardY=2*(x*w-y*z), upY=1-2*(x*x+z*z), rightY=2*(x*y+z*w)
  const half=Math.tan(camera.fov*Math.PI/360)/camera.zoom
  return forwardY-half*(Math.abs(upY)+camera.aspect*Math.abs(rightY))<.01
}

// One reflected frustum, reprojected in world space onto wet stone, water and
// road surfaces. The river is below grade, so a separate matrix corrects its
// parallax; the two surfaces reuse the same urban skyline at eye level.
export function makeReflections(renderer,scene,camera,level,env,opts) {
  const floating=renderer.extensions.has('EXT_color_buffer_float')
  const target=new T.WebGLRenderTarget(1,1,{type:floating?T.HalfFloatType:T.UnsignedByteType})
  const mirrorCamera=camera.clone(false)
  const rain={
    reflectedCity:{value:target.texture},
    mirrorMatrix:{value:new T.Matrix4()},reflectStrength:{value:1},
  }
  for(const mat of level.userData.moist){
    const original=mat.onBeforeCompile
    const base=mat.userData.damp
    mat.customProgramCacheKey=()=> 'rain-'+base
    mat.onBeforeCompile=(shader,renderer)=>{
      original.call(mat,shader,renderer)
      Object.assign(shader.uniforms,rain)
      shader.vertexShader='varying vec3 worldPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nworldPoint=(modelMatrix*vec4(position,1.)).xyz;')
      shader.fragmentShader=`
        varying vec3 worldPoint;
        uniform mat4 mirrorMatrix;
        uniform sampler2D reflectedCity;
        uniform float reflectStrength;
        float randomTile(vec2 p){return fract(sin(dot(mod(p,vec2(71.37)),vec2(23.23,37.14)))*9458.352);}
        float dampness(vec2 p) {
          vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(randomTile(i),randomTile(i+vec2(1.,0.)),f.x),mix(randomTile(i+vec2(0.,1.)),randomTile(i+1.),f.x),f.y);
        }
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(reflectStrength>.01){
          vec4 coords=mirrorMatrix*vec4(worldPoint,1.);
          vec2 hit=.5+.5*coords.xy/coords.w;
          if(coords.w>0.&&all(greaterThan(hit,vec2(.01)))&&all(lessThan(hit,vec2(.99)))){
            vec3 worldN=inverseTransformDirection(normal,viewMatrix);
            vec2 pp=worldPoint.xz;
            float depth=dampness(pp*.29)*.57+dampness(pp*.69)*.27+dampness(pp*1.72)*.16;
            float wet=smoothstep(.42,.72,depth);
            vec2 wobble=worldN.xz * mix(.079,.012,wet);
            vec3 bounce=texture2D(reflectedCity,hit+wobble).rgb;
            float glancing=1.-clamp(dot(normalize(cameraPosition-worldPoint),vec3(0.,1.,0.)),0.,1.);
            float fresnel=.026+.91*pow(glancing,4.);
            float factor=(.05+.77*wet*wet)*fresnel*reflectStrength*${base.toFixed(3)};
            outgoingLight=mix(outgoingLight*(1.-wet*.245),bounce,factor);
          }
        }
        #include <opaque_fragment>
      `)
    }
    mat.needsUpdate=true
  }
  Object.assign(env.water.material.uniforms,rain)
  const last=new T.Vector3(1e6,0,1e6),lastQ=new T.Quaternion()
  let currentTime=-1
  function resize(w,h){
    const factor=opts.quality==='ultra'?.77:opts.quality==='high'?.55:.39
    target.setSize(Math.max(2,Math.round(w*factor)),Math.max(2,Math.round(h*factor)))
    currentTime=-1
  }
  function draw(){
    const enabled=opts.reflections && opts.quality!=='low'
    rain.reflectStrength.value=enabled?1:0
    if(!enabled||!seesReflectingGround(camera))return
    // Wet surfaces use world-space reprojection. A wider overscan lets several
    // adjacent views reuse one reflection without swimming as the camera turns.
    const ultra=opts.quality==='ultra',high=opts.quality==='high'
    const step=ultra?.30:high?.62:1.18
    const turn=ultra?.016:high?.055:.102
    if(last.distanceToSquared(camera.position)<step*step&&lastQ.angleTo(camera.quaternion)<turn&&currentTime===opts.dayTime)return
    last.copy(camera.position);lastQ.copy(camera.quaternion);currentTime=opts.dayTime
    const c=mirrorCamera
    c.position.copy(camera.position);c.position.y*=-1
    c.rotation.set(-camera.rotation.x,camera.rotation.y,-camera.rotation.z,'YXZ')
    c.aspect=camera.aspect;c.fov=Math.min(108,camera.fov+(ultra?10:17))
    c.updateProjectionMatrix();c.updateMatrixWorld()
    rain.mirrorMatrix.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    const visible=level.visible
    level.visible=false;env.water.visible=false
    env.sky.position.copy(c.position)
    renderer.setRenderTarget(target);renderer.render(scene,c)
    env.sky.position.copy(camera.position)
    level.visible=visible;env.water.visible=true
  }
  return {draw,resize,invalidate(){currentTime=-1}}
}
