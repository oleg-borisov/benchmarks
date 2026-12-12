// Architectural uplighting is an albedo-modulated contribution, not extra
// shadow maps or point lights. Share the existing camera, normal and emissive
// uniforms, including in the reflected pass. No second facade texture fetch.
function wallWash(shader) {
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    if(emissive.r > 0.0){
      vec3 site = cameraPosition - vViewPosition * mat3(viewMatrix);
      vec3 face = normal * mat3(viewMatrix);
      // The ground floor receives pools from the lamp row. Project the
      // dominant axis onto the measured bearing of Palace Square.
      float u = dot(site.xz, vec2(.8086,-.5884));
      float side = fract(u / 23.6 + .5) - .5;
      float y = (site.y-4.)*.15;
      float pool = 1. / (1. + 48.*side*side + y*y);
      // A perimeter cornice highlight must not cross the column shaft,
      // domes or other landmarks at the height of the Palace eaves.
      float radius2 = dot(site.xz,site.xz);
      float perimeter = smoothstep(2500.,6400.,radius2)*(1.-smoothstep(23000.,40000.,radius2));
      float cap = perimeter / (1. + 3.*(site.y-22.3)*(site.y-22.3));
      float wash = clamp(.67+.28*face.x-.33*face.z-.54*face.y,.09,1.12);
      float footing = .36+.64*smoothstep(.15,3.8,site.y);
      float strength = (.58+1.24*pool+.63*cap)*wash*footing;
      float focus = .48 + .52*smoothstep(144.,400.,radius2);
      totalEmissiveRadiance *= diffuseColor.rgb * strength * focus;
    }
  `)
}

const landmarks=new Set([
  'Главное Адмиралтейство','Исаакиевский собор','Казанский собор · Невский проспект',
])

// Called once as the street layer is assembled. Materials are shared across
// meshes, so a change of time updates each distinct light only once.
export function monumentLighting(scene) {
  const flood=new Set(), lamps=new Set()
  scene.traverse(mesh=>{
    const m=mesh.material
    if(!m?.isMeshStandardMaterial)return
    if(m.name==='Palace Square: opal'){lamps.add(m);return}
    const palace=m.name.startsWith('Palace Square: ')
    const nearby=mesh.name.startsWith('Фасад / ')
    const landmark=landmarks.has(mesh.parent?.name)
    if(!(palace||nearby||landmark)||m.emissiveMap||m.emissive.getHex()!==0)return
    if(Object.hasOwn(m,'onBeforeCompile'))return
    m.onBeforeCompile=wallWash
    m.emissive.setRGB(1.,.79,.52)
    m.emissiveIntensity=0
    flood.add(m)
  })
  return day=>{
    const night=1-day
    for(const m of lamps)m.emissiveIntensity=.20+7.5*night
    for(const m of flood)m.emissiveIntensity=night
  }
}
