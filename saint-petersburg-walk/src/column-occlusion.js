// The reliefs project from a solid podium. Do not spend most of a close
// view rendering the opposite side and the invisible parts of both returns.
// No depth or shadow pass is replaced: trim the main draw only, restoring
// the whole original closed mesh before the next submission.
export function guardHiddenFaces(T, mesh, corners) {
  const full=mesh.geometry, pos=full.attributes.position, indices=full.index.array
  const [a,b,c]=corners.map(p=>new T.Vector3(...p))
  const right=b.clone().sub(a).normalize(), up=c.clone().sub(a).normalize()
  const normal=new T.Vector3().crossVectors(right,up)
  const centre=a.clone().lerp(b,.5), v=new T.Vector3()
  const half=.72, extent=2.575
  const mask=new Uint8Array(pos.count)
  for(let i=0;i<pos.count;i++){
    const x=v.fromBufferAttribute(pos,i).sub(centre).dot(right)
    mask[i]=x< -half?1:x>half?2:0
  }
  // Partition once, before upload: all triangles touching the left band,
  // then the centre, then the right band. A spanning polygon must not be
  // dropped whichever side is visible.
  const part=i=>mask[indices[i]]|mask[indices[i+1]]|mask[indices[i+2]]
  const counts=[0,0,0]
  for(let i=0;i<indices.length;i+=3){
    const j=part(i)
    if(j===3)return
    counts[j]+=3
  }
  const ends=[counts[1],0,counts[1]+counts[0]]
  const sorted=new indices.constructor(indices.length)
  for(let i=0;i<indices.length;i+=3){
    const j=part(i)
    sorted[ends[j]++]=indices[i]
    sorted[ends[j]++]=indices[i+1]
    sorted[ends[j]++]=indices[i+2]
  }
  indices.set(sorted)

  // In the panel frame the pedestal contains this entire core:
  // |x|, |z| <= 2.62; 1.56 <= y <= 7.84. See footing() and granite().
  // The furthest point of the relief is z <= 2.699 + .33 < 3.03.
  // Intersect sight lines from there with the face of the solid at z=2.62.
  // Every point farther back in the same band is at least as well hidden.
  const inv=new T.Matrix4(), edge=2.62, tip=3.03
  mesh.onBeforeRender=(_renderer,_scene,camera,geometry)=>{
    if(geometry!==full||!camera.isPerspectiveCamera)return
    inv.copy(mesh.matrixWorld).invert()
    v.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv).sub(centre)
    const z=v.dot(normal)+2.699
    if(z>=edge)return
    const t=(tip-edge)/(tip-z)
    const y=v.dot(up)+4.85
    if((1-t)*4.85+t*y<1.56||(1-t)*7.828+t*y>7.84)return
    const x=v.dot(right), limit=(edge-t*Math.abs(x))/(1-t)
    if(limit>=extent)full.setDrawRange(0,0)
    else if(limit>=half) {
      if(x<0)full.setDrawRange(0,counts[1])
      else full.setDrawRange(indices.length-counts[2],counts[2])
    }
  }
  mesh.onAfterRender=()=>full.setDrawRange(0,Infinity)
}
