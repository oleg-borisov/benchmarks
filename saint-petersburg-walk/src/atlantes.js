import * as T from 'three'
import { atlantes,portico } from './atlantesPlan.js'
import { atlantesNear,atlantesFar } from './atlantesData.js'

// Decode just one sculpt for all ten figures. Coordinates are signed, indices
// unsigned; use explicit little-endian reads so the authoring format is portable.
function geometry({vertices,data}) {
  const b=Uint8Array.from(atob(data),c=>c.charCodeAt(0)),src=new DataView(b.buffer)
  const xyz=new Float32Array(vertices*3),indices=new Uint16Array(b.length/2-xyz.length)
  const rgb=new Float32Array(xyz.length)
  for(let i=0;i<xyz.length;i++)xyz[i]=src.getInt16(i*2,true)/5000
  for(let i=0;i<indices.length;i++)indices[i]=src.getUint16((i+xyz.length)*2,true)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.setIndex(new T.BufferAttribute(indices,1))
  g.computeVertexNormals()
  for(let i=0;i<vertices;i++){
    const y=xyz[i*3+1],z=xyz[i*3+2],x=Math.abs(xyz[i*3])
    // Occlusion from the stone behind each figure and the projecting lintel.
    const tint=(.77+Math.min(.23,z*.4+.064))*(1-.38*Math.max(0,y-3.98))
    const shade=(.73+.26*Math.min(1,x*1.6+Math.max(0,z)))*tint
    rgb[i*3]=shade;rgb[i*3+1]=shade;rgb[i*3+2]=shade
  }
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  g.computeBoundingSphere()
  return g
}

export function addAtlantes(scene,frame){
  const near=geometry(atlantesNear),far=geometry(atlantesFar)
  const granite=new T.MeshStandardMaterial({color:'#706e71',roughness:.427,metalness:.075,vertexColors:true})
  const mesh=new T.InstancedMesh(near,granite,atlantes.length)
  const matrix=new T.Matrix4()
  for(const [i,[s,d,as,ad]] of atlantes.entries()){
    const [x,z]=frame.world(s,d),[tx,tz]=frame.world(s+as,d+ad)
    matrix.makeRotationY(Math.atan2(tx-x,tz-z))
    matrix.setPosition(x,portico.rise+portico.pedestal,z)
    mesh.setMatrixAt(i,matrix)
  }
  mesh.name='Фасад / Новый Эрмитаж / Атланты'
  mesh.castShadow=mesh.receiveShadow=true
  mesh.matrixAutoUpdate=false
  mesh.computeBoundingSphere()
  mesh.userData.lod={at:32,far}
  mesh.userData.range=216
  scene.add(mesh)
  return mesh
}
