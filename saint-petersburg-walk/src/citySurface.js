import * as T from 'three'

// Material maps contain plain plaster only. Windows and stone courses never
// appear in these images. Share one decode across the whole city.
const materials=new WeakMap()
export function renderFinish(scene) {
  if(materials.has(scene))return materials.get(scene)
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.89,side:T.DoubleSide})
  if(typeof document!=='undefined'){
    const loader=new T.TextureLoader()
    mat.map=loader.load('./assets/materials/plaster.webp')
    mat.map.colorSpace=T.SRGBColorSpace
    mat.normalMap=loader.load('./assets/materials/plaster-normal.webp')
    mat.normalScale.set(.27,.27)
    for(const map of [mat.map,mat.normalMap]){
      map.wrapS=map.wrapT=T.RepeatWrapping
      map.anisotropy=4
    }
    mat.color.setRGB(3.55,3.83,4.32)
  }
  materials.set(scene,mat)
  return mat
}

export function glazing(scene) {
  const mat=new T.MeshStandardMaterial({roughness:.24,metalness:.1,vertexColors:true,side:T.DoubleSide})
  const sky=scene.children.find(m=>m.material?.uniforms?.sky&&m.material.uniforms.daylight)
  if(!sky)return mat
  const uniforms=sky.material.uniforms
  mat.onBeforeCompile=shader=>{
    shader.uniforms.streetSky=uniforms.sky
    shader.uniforms.streetLight=uniforms.daylight
    shader.uniforms.streetSun=uniforms.sunDirection
    shader.fragmentShader='uniform sampler2D streetSky; uniform vec3 streetSun; uniform float streetLight;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 ray=reflect(-normalize(vViewPosition), normal)*mat3(viewMatrix);
        float azimuth=atan(ray.z,ray.x)-atan(streetSun.z,streetSun.x);
        vec2 st=vec2(.6+azimuth*.159155,.5+asin(clamp(ray.y,0.,.999))*.31831);
        vec3 clouds=texture2D(streetSky,st).rgb;
        float grazing=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);
        float daylight=streetLight*(.12+.78*smoothstep(.04,.36,ray.y));
        outgoingLight=mix(outgoingLight,clouds*daylight,.18+.60*grazing);
        #include <opaque_fragment>
      `)
  }
  return mat
}
