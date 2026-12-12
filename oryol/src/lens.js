import * as T from 'three'
import { softwareRenderer } from './adaptive.js'
import { clamp } from './land.js'

const settings = {
  low: [0.78, 1, 0.72, 768, 0],
  balanced: [1, 1.35, 1.45, 2048, 0],
  native: [1, 1.75, 3.8, 3072, 2],
  ultra: [1.26, 2, 7.9, 4096, 4],
}

// The film pass is intentionally applied to the scene alone. The interface
// exists in HTML and is never part of a captured photograph.
function cameraPass(target) {
  const u = {
    depthMap: { value: target.depthTexture },
    ao: { value: true },
    base: { value: target.texture },
    texel: { value: new T.Vector2() },
    lens: { value: 0.25 },
    travel: { value: false },
    sun: { value: new T.Vector2() },
    shafts: { value: 0 },
    edge: { value: 0.55 },
    resolution: { value: new T.Vector2() },
    seed: { value: 0.5 },
  }
  const mat = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: u,
    vertexShader: `
      varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader: `
      uniform sampler2D base,depthMap;
      uniform bool ao,travel;
      uniform vec2 texel,sun,resolution;
      uniform float lens,shafts,edge,seed;
      varying vec2 coord;
      float hash(vec2 p) {
        vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      // Paired samples cancel the first-order slope of a flat road. A shallow
      // foreground occluder on only one side still darkens a contact corner.
      // Compare in view metres, not perspective buffer units, and reject
      // disconnected silhouettes so they do not halo against the sky.
      float distanceAt(vec2 uv) {
        float z=texture2D(depthMap,uv).r;
        return (.065*485.)/(485.+z*(.065-485.));
      }
      float occlusion(vec2 at) {
        float z=distanceAt(at);
        if(z>108.) return 1.;
        float radius=clamp(.24*resolution.y/z,1.58,18.);
        float range=clamp(.037*z,.19,1.53);
        float sum=0.;
        vec2 turn=vec2(.913,.408);
        for(int i=0;i<6;i++) {
          float scale=(.3+.14*float(i))*radius;
          vec2 offset=turn*texel*scale;
          vec2 diff=(z-vec2(distanceAt(at+offset),distanceAt(at-offset)))/range;
          vec2 weight=1.-smoothstep(vec2(.62),vec2(1.7),abs(diff));
          sum+=clamp(dot(diff,weight)-.044,0.,.66);
          turn=mat2(.258819,.965926,-.965926,.258819)*turn;
        }
        return max(.54,1.-.136*sum*(1.-smoothstep(42.,108.,z)));
      }
      void main() {
        vec2 p=coord*2.-1.;
        float r=dot(p,p);
        float curve=1.+lens*(r*.065-.10);
        vec2 uv=clamp(.5+p*.5*curve,.0001,.9999);
        vec3 c=texture2D(base,uv).rgb;
        if(edge>.01) {
          vec3 blur=texture2D(base,uv+vec2(texel.x,0)).rgb+texture2D(base,uv-vec2(texel.x,0)).rgb+
            texture2D(base,uv+vec2(0,texel.y)).rgb+texture2D(base,uv-vec2(0,texel.y)).rgb;
          // Do not amplify single-pixel metalwork against bright water.
          vec3 high=c-blur*.25;
          float silhouette=smoothstep(.12,.34,dot(abs(high),vec3(.25,.55,.20)));
          c+=mix(clamp(high,vec3(-.052),vec3(.054))*edge,-.27*high,silhouette);
        }
        if(lens>.01 && !travel){
          vec2 offset=texel*p*min(r,1.)*lens*1.12;
          c.r+=.47*(texture2D(base,uv+offset).r-c.r);
          c.b+=.47*(texture2D(base,uv-offset).b-c.b);
        }
        if(ao)c*=occlusion(uv);
        float grain=hash(gl_FragCoord.xy+seed*3.)-.5;
        if(shafts>.001) {
          vec2 ray=sun-uv;
          vec2 at=uv+ray*grain*.067;
          float accum=0.;
          for(int i=0;i<14;i++){
            at+=ray*.064;
            vec3 t=texture2D(base,at).rgb;
            float l=dot(t,vec3(.26,.65,.09));
            accum+=smoothstep(.75,1.27,l)*max(0.,1.-float(i)*.045);
          }
          c+=vec3(1.,.72,.35)*shafts*(.009*accum+.21*exp(-dot(ray,ray)*10.));
        }
        // A soft shoulder and slightly cooler shadow tint.
        c=max(vec3(.0003),c*vec3(1.005,1.006,1.012));
        c+=vec3(.001,.002,.0042)*(1.-smoothstep(.05,.4,c.g));
        c*=1.-(.13+.21*lens)*smoothstep(.26,1.82,r);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=grain*.010;
        gl_FragColor.rgb*=1.-.94*smoothstep(.991,1.04,max(abs(p.x),abs(p.y))+.058*pow(r*.51,4.))*lens;
      }
    `,
  })
  const post = new T.Scene(),
    screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  post.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat))
  return { post, screen, u }
}

// The panorama supplies sky only, never Oryol geography. Its low sun is
// oriented to the same azimuth as the shadow light and reflected in glass.
function environment(scene, tex, evening) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 384
  canvas.getContext('2d').drawImage(tex.image, 0, 0, 768, 384)
  const env = new T.CanvasTexture(canvas)
  env.mapping = T.EquirectangularReflectionMapping
  env.colorSpace = T.SRGBColorSpace
  evening.wrapS = T.RepeatWrapping
  evening.needsUpdate = true
  tex.wrapS = T.RepeatWrapping
  tex.needsUpdate = true
  scene.environment = env
  scene.environmentIntensity = 0.38
  const uniforms = {
    dome: { value: tex },
    evening: { value: evening },
    day: { value: 1 },
    fastSky: { value: false },
    azimuth: { value: 0 },
    beam: { value: new T.Vector3() },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(425, 38, 19),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 v;
      varying vec2 domeUV;
      void main(){v=position;domeUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
      fragmentShader: `
      varying vec3 v;
      varying vec2 domeUV;
      uniform bool fastSky;
      uniform float azimuth;
      uniform sampler2D dome,evening;
      uniform float day;
      uniform vec3 beam;
      void main(){
        vec3 dir=normalize(v);
        // SphereGeometry already interpolates longitude across the seam.
        // On the walking path reuse its UVs, no three trigonometric inversions per pixel.
        float rot=fastSky?(0.5-domeUV.x)*6.2831853-azimuth:atan(dir.z,dir.x)-atan(beam.z,beam.x);
        float beta=fastSky?max(0.,domeUV.y-.5)*3.1415926:asin(clamp(dir.y,0.,1.));
        float shift=day>.5?1.12:.45;
        float alt=beta*mix(shift,1.,smoothstep(.58,1.52,beta));
        vec2 st=vec2(.598+rot/6.2831853,.5+alt/3.1415926);
        vec3 sk=day>.5?textureLod(dome,st,.22).rgb:textureLod(evening,st,.23).rgb;
        float scatter=max(dot(beam,dir),0.);
        sk=sk*vec3(1.48,1.55,1.65)+vec3(5.,4.1,3.8)*pow(scatter,2900.);
        sk=mix(vec3(.72,.745,.751),sk,smoothstep(-.056,.082,dir.y));
        gl_FragColor=vec4(mix(sk*vec3(.085,.132,.220),sk,day),1.);
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  sky.renderOrder = 300
  scene.add(sky)
  return sky
}
export function cameraRig(canvas, scene, textures) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  })
  const software = softwareRenderer(renderer.getContext())
  document.documentElement.classList.toggle('software', software)
  const camera = new T.PerspectiveCamera(67, 1, 0.065, 485)
  camera.rotation.order = 'YXZ'
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.info.autoReset = false
  renderer.toneMapping = T.NeutralToneMapping
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const target = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthBuffer: true,
  })
  target.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType)
  const { post, screen, u } = cameraPass(target)
  const sky = environment(scene, textures.daySky, textures.sky)
  const originalEnvironment = scene.environment
  const sun = new T.DirectionalLight(0xffedcf, 3.5)
  const dir = new T.Vector3(-68, 113, 124).normalize()
  sky.material.uniforms.beam.value.copy(dir)
  sky.material.uniforms.azimuth.value = Math.atan2(dir.z, dir.x)
  scene.add(sun, sun.target)
  sun.castShadow = true
  const sc = sun.shadow.camera
  Object.assign(sc, { left: -59, right: 59, top: 59, bottom: -59, near: 1, far: 351 })
  sc.updateProjectionMatrix()
  sun.shadow.bias = -0.00015
  sun.shadow.normalBias = 0.031
  const hemi = new T.HemisphereLight(0xd3e4ff, 0xcbbeaf, 1.8)
  const torch = new T.SpotLight(0xffecd4, 285, 37, 0.385, 0.72, 1.62)
  torch.target.position.set(0.03, -0.08, -1)
  torch.position.set(0.18, -0.21, 0.025)
  camera.add(torch, torch.target)
  scene.add(hemi, camera)
  scene.fog = new T.FogExp2(0xd3d8d8, 0.00292)
  const old = new T.Vector3(5000, 5000, 5000),
    screenSun = new T.Vector3(),
    forward = new T.Vector3()
  let previous = '',
    w,
    h
  function resize(quality, factor = 1) {
    const [scale, limit, mp, res, samples] = settings[quality] || settings.balanced
    const width = canvas.clientWidth || innerWidth,
      height = canvas.clientHeight || innerHeight
    const ratio = Math.min(limit, devicePixelRatio) * scale
    const r = Math.min(Math.sqrt((mp * 1e6) / (width * height)), ratio)
    if (quality === 'low' && factor < 1) {
      // Keep a 196 px (software) or 216 px short edge and a bounded pixel
      // count on high-DPI monitors. HTML controls stay at native resolution.
      factor = Math.min(1, Math.max(factor, (software ? 196 : 216) / (Math.min(width, height) * r)))
    }
    w = Math.max(1, Math.round(width * r * factor))
    h = Math.max(1, Math.round(height * r * factor))
    camera.aspect = width / height
    camera.fov = camera.aspect < 0.82 ? 78 : camera.userData.capture ? 56 : 66
    camera.updateProjectionMatrix()
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false)
    if (previous !== quality) {
      const fast = quality === 'low'
      document.documentElement.classList.toggle('quick', fast)
      renderer.shadowMap.enabled = !fast
      scene.environment = fast ? null : originalEnvironment
      renderer.toneMapping = fast ? T.NoToneMapping : T.NeutralToneMapping
      target.samples = hdr ? Math.min(renderer.capabilities.maxSamples, samples) : 0
      target.dispose()
      sun.shadow.map?.dispose()
      sun.shadow.map = null
      sun.shadow.mapSize.setScalar(Math.min(res, renderer.capabilities.maxTextureSize))
      renderer.shadowMap.needsUpdate = true
      previous = quality
    }
    if (quality !== 'low') target.setSize(w, h)
    u.ao.value = quality !== 'low'
    u.texel.value.set(1 / w, 1 / h)
    u.resolution.value.set(w, h)
    return w + ' × ' + h
  }
  function draw(opts, t, force = false, moving = false) {
    const grade = opts.quality || previous,
      quick = moving && (grade === 'low' || grade === 'balanced')
    u.ao.value = grade !== 'low' && !quick
    const pos = camera.position
    if (force || pos.distanceToSquared(old) > (quick ? 484 : 49)) {
      old.copy(pos)
      sun.target.position.copy(pos)
      sun.position.copy(pos).addScaledVector(dir, 175)
      sun.target.updateMatrixWorld()
      renderer.shadowMap.needsUpdate = true
    }
    const dusk = opts.dusk
    sun.intensity = dusk ? 0.16 : 3.47
    hemi.intensity = (opts.bounce ? 1.91 : 0.91) * (dusk ? 0.157 : 1)
    scene.environmentIntensity = (opts.bounce ? 0.41 : 0.082) * (dusk ? 0.25 : 1)
    sky.material.uniforms.day.value = dusk ? 0.02 : 1
    sky.material.uniforms.fastSky.value = grade === 'low' && moving
    scene.fog.density = dusk ? 0.0049 : 0.00262
    scene.fog.color.setHex(dusk ? 0x4a5368 : 0xc3cedc)
    torch.visible = opts.torch
    sky.position.copy(pos)
    renderer.toneMappingExposure = Math.pow(2, opts.exposure)
    camera.updateMatrixWorld()
    screenSun.copy(pos).addScaledVector(dir, 100).project(camera)
    camera.getWorldDirection(forward)
    u.sun.value.set(0.5 + 0.5 * screenSun.x, 0.5 + 0.5 * screenSun.y)
    u.shafts.value = opts.shafts && !dusk && !quick ? clamp((forward.dot(dir) - 0.63) * 2.8) : 0
    u.lens.value = opts.lens
    u.travel.value = quick
    u.edge.value = quick ? 0 : opts.sharpness
    u.seed.value = t
    renderer.info.reset()
    if (grade === 'low') {
      renderer.render(scene, camera)
      return
    }
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(post, screen)
  }
  return { renderer, camera, resize, draw, dir, hdr, software, quality: () => previous }
}
