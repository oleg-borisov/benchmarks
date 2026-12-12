// The relief is a closed bronze shell at either distance. The four registered
// source plates provide colour, not geometry; see COLUMN-STEREO.md.
import { castGeometry } from './cast-relief.js'
import { guardHiddenFaces } from './column-occlusion.js'
import { columnProfiles } from './column-stereo-data.js'

export function columnGeometry(T, name, corners, step = 1) {
  const profile = columnProfiles[name]
  const geometry = castGeometry(T, profile, corners, step)
  // Convert the rectified coordinates back to their positions on the original
  // image. The photographs look up: a bilinear crop displaces the middle rows.
  const [a,b,c,d,e,f,g,h] = profile.projection
  const uv = geometry.attributes.uv
  for (let i=0; i<uv.count; i++) {
    const x = uv.getX(i), y = uv.getY(i), w = g*x+h*y+1
    uv.setXY(i, (a*x+b*y+c)/w, (d*x+e*y+f)/w)
  }
  return geometry
}

export function mountColumnStereo(T, parent, p, name, map) {
  const corners = [p(-2.575,4.85,2.699), p(2.575,4.85,2.699), p(-2.575,7.828,2.699)]
  const bronze = new T.MeshStandardMaterial({
    map, color: 0xf8f5ef, metalness: .12, roughness: .69,
  })
  const mesh = new T.Mesh(columnGeometry(T, name, corners), bronze)
  mesh.name = 'Александровская колонна / стереорельеф / ' + name
  mesh.castShadow = mesh.receiveShadow = true
  mesh.userData.lod = { at: 17, far: columnGeometry(T, name, corners, 8) }
  guardHiddenFaces(T, mesh, corners)
  parent.add(mesh)
  return mesh
}
