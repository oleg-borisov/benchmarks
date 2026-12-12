import * as T from 'three'
import { Batch } from './geometry.js'

// The concentric rows stop one block short of every regular rectangular bay.
// A straight soldier course follows the granite, including the corners. Don't
// extrapolate a template onto the irregular fragments of the double border.
export const courseWidth=.104
export function edgedBay(rings) {
  if(rings.length!==1||rings[0].length!==4)return null
  const p=rings[0],edges=[]
  for(let i=0;i<4;i++){
    const [x,z]=p[i],[u,v]=p[(i+1)%4]
    const len=Math.hypot(u-x,v-z)
    if(len<.6)return null
    edges.push({x,z,len,dx:(u-x)/len,dz:(v-z)/len})
  }
  for(const [i,a] of edges.entries()){
    const b=edges[(i+1)%4]
    if(Math.abs(a.dx*b.dx+a.dz*b.dz)>.009)return null
  }
  const inset=edges.map(({x,z,dx,dz},i)=>{
    const prev=edges[(i+3)%4]
    return [x+courseWidth*(dx-prev.dx),z+courseWidth*(dz-prev.dz)]
  })
  // Each corner brick belongs to one run only.
  const runs=edges.map(({x,z,len,dx,dz},i)=>{
    const prev=edges[(i+3)%4],depth=courseWidth*.5
    const px=x-depth*prev.dx,pz=z-depth*prev.dz
    const count=Math.round((len-courseWidth)/.106)
    return {x:px,z:pz,dx,dz,count,pitch:(len-courseWidth)/count}
  })
  return {inset,runs}
}

function edgeStone() {
  const block=new Batch()
  const tone=new T.Color(0xffffff),arris=new T.Color(0xa9a39a)
  const outline=(side,y,c)=>[
    [-side,y,-side+c],[-side,y,side-c],[-side+c,y,side],[side-c,y,side],
    [side,y,side-c],[side,y,-side+c],[side-c,y,-side],[-side+c,y,-side],
  ]
  const upper=outline(.43,.0062,.042),lower=outline(.485,-.0002,.048)
  // Reuse the central stone's grain at its native scale, not a second map.
  for(const [x,y,z] of upper)block.vertex(x,y,z,.5+x*.014,.5-z*.014,tone)
  for(let i=1;i<7;i++)block.indices.push(0,i,i+1)
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    block.quad(lower[i],lower[j],upper[j],upper[i],arris,.496,.499,.504,.5)
  }
  return block.mesh(new T.Group(),undefined).geometry
}

export function settEdges(group,material) {
  const lines=[],bed=new Batch(),mortar=new T.Color(0x90908a)
  const edge=new T.MeshStandardMaterial({map:material.map,normalMap:material.normalMap,
    normalScale:new T.Vector2(.56,.56),color:material.color,vertexColors:true,roughness:.65})
  function add(rings){
    const bay=edgedBay(rings)
    if(!bay)return rings
    lines.push(...bay.runs)
    for(const {x,z,dx,dz,pitch,count} of bay.runs){
      bed.strip(x,z,x+dx*pitch*count,z+dz*pitch*count,courseWidth,.00035,mortar)
    }
    return [bay.inset]
  }
  function finish(){
    if(!lines.length)return ()=>{}
    const backing=bed.mesh(group,new T.MeshStandardMaterial({color:0x30353b,roughness:.82,
      polygonOffset:true,polygonOffsetFactor:-.25,polygonOffsetUnits:-1}),false,true)
    backing.name='Дворцовая / постель кромочного ряда'
    const mesh=new T.InstancedMesh(edgeStone(),edge,2048)
    mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.visible=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.name='Дворцовая / прямой ряд у гранита'
    group.add(mesh)
    const matrix=new T.Matrix4(),color=new T.Color()
    let lastX=Infinity,lastZ=Infinity,lastQuality
    return ({x,z},quality)=>{
      if(lastQuality===quality&&(x-lastX)**2+(z-lastZ)**2<.16)return
      lastX=x;lastZ=z;lastQuality=quality
      const range=({low:3,balanced:4.7,high:6,ultra:7.5})[quality]??4.7
      let n=0
      for(const row of lines){
        const {dx,dz,pitch,count}=row
        const a=x-row.x,b=z-row.z
        if(Math.abs(a*dz-b*dx)>range)continue
        const along=a*dx+b*dz
        if(along < -range || along>pitch*count+range)continue
        for(let i=0;i<count;i++){
          const d=(i+.5)*pitch
          if((dx*d-a)**2+(dz*d-b)**2>range**2)continue
          const px=row.x+d*dx,pz=row.z+d*dz
          const seed=Math.sin(93*px+113*pz)
          matrix.set(dx*(pitch-.001),0,-dz*courseWidth,px,
            0,1+.11*seed,0,0,dz*(pitch-.001),0,dx*courseWidth,pz,0,0,0,1)
          color.setScalar(.85+.19*seed)
          mesh.setMatrixAt(n,matrix);mesh.setColorAt(n++,color)
        }
      }
      mesh.count=n;mesh.visible=n>0
      if(n)for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true
      }
    }
  }
  return {add,finish}
}
