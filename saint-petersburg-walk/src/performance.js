import * as T from 'three'

// Adapt only the "balanced" profile, and only while moving. Measure the actual
// time between animation frames (including GPU back pressure), not draw-call
// submission time. Don't react to one shader compilation, resize or idle frame.
export function motionBudget() {
  const scales=[1,.83,.68,.55]
  let index=0,slow=0,fast=0,previous=false,still=0
  return {
    reset(){index=slow=fast=still=0;previous=false},
    pause(){slow=fast=0;still=280;previous=false},
    sample(ms,moving){
      if(!moving){
        still+=ms;previous=false
        if(still>=280)slow=fast=0
        return still>=280?1:scales[index]
      }
      still=0
      if(previous){
        slow=ms>30?slow+(ms>55?2:1):Math.max(0,slow-1)
        fast=ms<20?fast+1:0
        if(slow>=6||fast>=100){
          index=Math.max(0,Math.min(scales.length-1,index+(slow>=6?1:-1)))
          slow=fast=0
        }
      }
      previous=true
      return scales[index]
    },
  }
}

// All buildings and street furniture are static. A sphere around a long row of
// railings or trees is a very poor proxy for the closest point of the row.
// Compute world-space bounds once, including all instance transforms.
export function makeVisibility(scene) {
  const tiles=[]
  scene.updateMatrixWorld(true)
  scene.traverse(mesh=>{
    const {range=Infinity,lod,minimumParentZ}=mesh.userData
    if(!lod&&!Number.isFinite(range))return
    const source=mesh.isInstancedMesh?mesh:mesh.geometry
    if(!source.boundingBox)source.computeBoundingBox()
    const box=source.boundingBox.clone().applyMatrix4(mesh.matrixWorld)
    // Optional conservative back-plane of an architectural range.
    // Compute it once in world metres, even for rotated square sectors.
    const plane=Number.isFinite(minimumParentZ)?
      new T.Plane(new T.Vector3(0,0,1),-minimumParentZ).applyMatrix4(mesh.parent.matrixWorld):null
    tiles.push({mesh,box,range,lod,plane,full:mesh.geometry})
  })
  const last=new T.Vector3(Infinity,0,Infinity)
  let profile
  return (position,quality)=>{
    if(profile===quality&&last.distanceToSquared(position)<.49)return
    profile=quality;last.copy(position)
    const detail=({low:.75,balanced:1,high:1.55,ultra:Infinity})[quality]
    for(const {mesh,box,range,lod,plane,full} of tiles){
      const distance=box.distanceToPoint(position)
      mesh.visible=distance<range&&(!plane||plane.distanceToPoint(position)>=0)
      if(lod)mesh.geometry=distance>lod.at*detail?lod.far:full
    }
  }
}

// An RAF callback is not proof that the previous frame reached the GPU.
// Leave room for one frame rendering and one submitted, without ever blocking
// on a readback. Explicit stills, captures and paused settings bypass the queue.
export function frameQueue(gl){
  const submitted=[]
  return {
    hasRoom(){
      while(submitted.length){
        if(gl.clientWaitSync(submitted[0],0,0)===gl.TIMEOUT_EXPIRED)break
        gl.deleteSync(submitted.shift())
      }
      return submitted.length<2
    },
    mark(){
      const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
      if(sync)submitted.push(sync)
    },
  }
}
