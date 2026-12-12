import * as T from 'three'
import { clipTiles } from './tiles.js'

// Cache a separate reduced mip chain on the software path. Never resize the
// source atlas: the photo, "High" and "Ultra" paths retain the original pixels.
export function travelTextures(software) {
  const reduced = new WeakMap()
  return function proxy(t, cap = 896) {
    if (!software || !t?.isTexture || t.isDataTexture || t.isRenderTargetTexture || !t.image?.width) return t
    if (reduced.has(t)) return reduced.get(t)
    const w = t.image.width,
      h = t.image.height
    const s = Math.min(1, cap / Math.max(w, h))
    const compact = t.clone()
    compact.anisotropy = 1
    compact.minFilter = T.LinearMipmapNearestFilter
    if (s < 1) {
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(w * s))
      canvas.height = Math.max(1, Math.round(h * s))
      const context = canvas.getContext('2d')
      context.imageSmoothingQuality = 'medium'
      context.drawImage(t.image, 0, 0, canvas.width, canvas.height)
      // Texture.clone shares the Source. Replace, don't change, its data.
      compact.source = new T.Source(canvas)
    }
    compact.needsUpdate = true
    reduced.set(t, compact)
    return compact
  }
}

export function travelLight(scene, software = false) {
  const cache = new WeakMap(),
    proxy = travelTextures(software)
  const changed = [],
    previous = []
  const sun = { value: 1 },
    bounce = { value: 1 },
    torch = { value: 0 }
  const tiles = clipTiles()
  let crop = false
  function material(src) {
    const basic = src.isMeshBasicMaterial
    const m = basic
      ? src.clone()
      : new T.MeshBasicMaterial({
          color: src.color,
          side: src.side,
          vertexColors: src.vertexColors,
          alphaTest: src.alphaTest,
          alphaMap: src.alphaMap,
          fog: src.fog,
          depthWrite: src.depthWrite,
          polygonOffset: src.polygonOffset,
          polygonOffsetFactor: src.polygonOffsetFactor,
          polygonOffsetUnits: src.polygonOffsetUnits,
          toneMapped: false,
        })
    m.map = proxy(src.map)
    if (basic) {
      // Preserve calibrated projective UVs, per-vertex alpha and coverage
      // masks. The originals remain under the control of the day/night system.
      m.customProgramCacheKey = () => src.customProgramCacheKey()
      m.onBeforeCompile = (shader, renderer) => {
        src.onBeforeCompile(shader, renderer)
        if (shader.uniforms.endView) shader.uniforms.endView.value = proxy(shader.uniforms.endView.value)
      }
      cache.set(src, m)
      return m
    }
    m.customProgramCacheKey = () => (src.userData.terrain ? 'ground-travel' : 'lit-travel')
    m.onBeforeCompile = (shader) => {
      if (src.userData.terrain) {
        src.onBeforeCompile(shader)
        for (const key of ['grass', 'soil', 'pathMap', 'landMask'])
          shader.uniforms[key].value = proxy(shader.uniforms[key].value, key === 'landMask' ? 2048 : 768)
        shader.fragmentShader = shader.fragmentShader.replace('#ifdef LAMBERT', '#if 1')
      }
      Object.assign(shader.uniforms, { fastSun: sun, fastBounce: bounce, fastBeam: torch })
      shader.vertexShader =
        `
        uniform float fastSun,fastBounce,fastBeam;
        varying vec3 daylight;
      ` +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        #include <project_vertex>
        vec3 n=normal;
        #ifdef USE_INSTANCING
          mat3 im=mat3(instanceMatrix);
          n=im*(n/max(vec3(.000001),vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]))));
        #endif
        n=mat3(modelMatrix)*n;
        n*=inversesqrt(max(.000001,dot(n,n)));
        float w=dot(n,vec3(-.376,.624,.686));
        float haze=fastBounce*(.49+.12*n.y);
        float beam=0.;
        if(fastBeam>0.) {
          float range=max(.01,-mvPosition.z);
          beam=fastBeam*(1.-smoothstep(.20,.44,length(mvPosition.xy)/range))*min(2.,110./(1.+range*range));
        }
        daylight=vec3(haze)+max(w,0.)*fastSun*vec3(.76,.67,.59)+vec3(1.,.86,.67)*beam;
      `,
        )
      shader.fragmentShader =
        'varying vec3 daylight;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\n diffuseColor.rgb *= daylight;',
        )
    }
    cache.set(src, m)
    return m
  }
  function swap(o) {
    if (!o.isMesh) return
    if (crop) tiles.apply(o)
    const src = o.material
    if (src.isMeshBasicMaterial) {
      if (!software || !src.map) return
    } else if ((!src.isMeshStandardMaterial && !src.isMeshLambertMaterial) || src.transparent) return
    const m = cache.get(src) || material(src)
    m.color.copy(src.color)
    m.opacity = src.opacity
    if (src.emissive && src.emissiveIntensity) {
      const a = src.emissiveIntensity
      m.color.r += a * src.emissive.r
      m.color.g += a * src.emissive.g
      m.color.b += a * src.emissive.b
    }
    previous.push(src)
    changed.push(o)
    o.material = m
  }
  const run = (opts, draw, camera) => {
    const ev = Math.pow(2, opts.exposure || 0)
    sun.value = ev * (opts.dusk ? 0.055 : 1)
    bounce.value = ev * (opts.bounce ? 1 : 0.6) * (opts.dusk ? 0.21 : 1)
    torch.value = opts.torch ? ev : 0
    crop = !!camera
    if (crop) tiles.begin(camera, scene)
    try {
      scene.traverseVisible(swap)
      return draw()
    } finally {
      if (crop) tiles.restore()
      for (let i = 0; i < changed.length; i++) changed[i].material = previous[i]
      changed.length = previous.length = 0
    }
  }
  run.proxy = proxy
  return run
}
