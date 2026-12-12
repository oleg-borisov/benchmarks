import * as T from 'three'
import { addPlazaApron } from './plazaApron.js'
import { addSquareOutlets } from './squareDrainage.js'
import { settEdges } from './settEdges.js'
import { settField } from './setts.js'
import { slabField } from './slabs.js'
import { carriagewayY, curbs } from './curbs.js'
import { Batch, Instances } from './geometry.js'
import { inside, segmentDistance2, random } from './geography.js'
const white = new T.Color(0xffffff)
const names=['square','asphalt','foot','lawn','sidewalk','bank','bridge','granite-joints']
const loading = new T.TextureLoader()
export function matTexture(name, linear=false, folder='materials') {
  const img = loading.load('./assets/'+folder+'/'+name+'.webp')
  img.colorSpace = linear ? T.NoColorSpace : T.SRGBColorSpace
  img.wrapS = img.wrapT = T.RepeatWrapping
  img.anisotropy = 8
  return img
}
async function surface(name) {
  const layer=name==='square'?'square-paving':name
  const r=await fetch('./data/'+layer+'.bin')
  if(!r.ok)throw Error('Missing ground: '+name)
  const stream=r.body.pipeThrough(new DecompressionStream('gzip'))
  const response=new Response(stream)
  return [name,name==='granite-joints'?new Int16Array(await response.arrayBuffer()):await response.json()]
}
export async function surfaceData() {
  return Object.fromEntries(await Promise.all(names.map(surface)))
}

function paving(name,tint,strength,roughness,folder) {
  return new T.MeshStandardMaterial({
    map:matTexture(name,false,folder),normalMap:matTexture(name+'-normal',true,folder),
    normalScale:new T.Vector2(strength,strength),color:tint,
    vertexColors:true, roughness, side:T.DoubleSide,
  })
}

export function addGround(scene, data, roads, collider) {
  const sidewalk=paving('sidewalk',new T.Color(1.9,1.86,1.72),.7,.74)
  const granite=paving('granite',new T.Color(1.45,1.28,1.2),.65,.59)
  const square=data.square
  const bearing=-square.azimuth*Math.PI/180
  const vary=random(8791)
  const surfaces={
    square:[paving('diabase',new T.Color(.58,.65,.76),.95,.53,'paving'),square.metres,bearing],
    asphalt:[paving('asphalt',new T.Color(.94,.97,1),.59,.66),3],
    foot:[sidewalk,2.3],
    lawn:[paving('grass',new T.Color(.79,1.18,.79),.83,.9),2.51],
    sidewalk:[granite,1.802],
  }
  addPlazaApron(scene,square,granite,surfaces.asphalt[0])
  const outletCuts=addSquareOutlets(scene,square.azimuth,granite)
  const edges=settEdges(scene,surfaces.square[0])
  const setts=settField(scene,surfaces.square[0],square.metres)
  const inlays={
    gray:new T.Color(1.30,1.80,2.20),
    rose:new T.Color(1.48,1.55,1.65),
    base:new T.Color(1.14,.86,.83),
  }
  const slabs=slabField(scene,data['granite-joints'],bearing,granite,Object.values(inlays))
  scene.userData.moist = [surfaces.square[0],surfaces.asphalt[0],sidewalk,granite]
  scene.userData.moist.forEach((m,i)=>m.userData.damp=[.84,.49,.5,.38][i])
  for(const [kind,[mat,scale,angle]] of Object.entries(surfaces)){
    const batches=new Map()
    function floor(rings,color=white,pitch=scale,rotation=angle,grout=false,height=0){
      const [x,z]=rings[0][0]
      const key=Math.floor((x+1300)/520)+','+Math.floor((z+1040)/520)
      if(!batches.has(key))batches.set(key,new Batch())
      const batch=batches.get(key),first=batch.uv.length
      batch.floor(rings,height,color,pitch,rotation)
      // Center the granite slabs over the inlay rather than splitting a
      // narrow strip down its entire length with a false grout line.
      if(grout)for(let i=first;i<batch.uv.length;i+=2){
        batch.uv[i]=batch.uv[i]/grout+1/6
        batch.uv[i+1]=batch.uv[i+1]*3/(2*grout)+.25
      }
    }
    // Real inlays, not a color mask over a cobble normal map. Share the
    // existing road and granite batches; no extra per-pixel grid shader.
    if(kind==='square'){
      // Quarter turns keep each circular course centered but break up
      // the repetition of chipped edges / light stones from bay to bay.
      for(const rings of square.diabase){
        const rotation=bearing+Math.floor(vary()*4)*Math.PI/2
        setts.add(outletCuts(edges.add(rings)),rotation)
        floor(rings,new T.Color().setScalar(.92+.16*vary()),scale,rotation)
      }
    }else{
      for(const rings of data[kind])floor(rings,white,scale,angle,false,kind==='asphalt'?carriagewayY:0)
      if(kind==='asphalt')for(const rings of square.asphalt)floor(rings)
      if(kind==='sidewalk'){
        for(const [key,tint] of Object.entries(inlays))for(const rings of square[key])floor(rings,tint,square.metres*.30,bearing,key==='gray'?2:1)
      }
    }
    for(const batch of batches.values())batch.mesh(scene,mat,false,true)
  }
  const banks=new Batch(), caps=new Batch()
  const lanterns=new Instances(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.55}))
  const rails=new T.Color('#393f40')
  for(const ring of data.bridge)collider.bridge(ring)
  for(const ring of data.bank)collider.river(ring)
  for(const [rings,isBridge] of [...data.bank.map(r=>[r,false]),...data.bridge.map(r=>[r,true])]){
    for(const loop of rings)for(let i=0,j=loop.length-1;i<loop.length;j=i++){
      const [x,z]=loop[j], [u,v]=loop[i]
      const len=Math.hypot(u-x,v-z)
      if(len<.08)continue
      const mx=(x+u)*.5,mz=(z+v)*.5
      const bottom=isBridge?-.71:-3.18
      banks.quad([x,bottom,z],[u,bottom,v],[u,0,v],[x,0,z],white,0,0,len/1.802,-bottom/1.802)
      if(isBridge||Math.abs(mx)>1217||mz<-885||mz>1117)continue
      // Do not put stone parapets across a walkable bridge.
      if(data.bridge.some(p=>inside(mx,mz,p[0])||p[0].some((a,k)=>segmentDistance2(mx,mz,a,p[0][(k+1)%p[0].length])<1.6)))continue
      if(len>110)continue
      const angle=Math.atan2(z-v,u-x)
      caps.strip(x,z,u,v,.53,.78,white,1.8,.12)
      const dx=(v-z)/len*.19,dz=(x-u)/len*.19
      for(const s of [-1,1]){
        banks.quad([x+dx*s,0,z+dz*s],[u+dx*s,0,v+dz*s],[u+dx*s,.78,v+dz*s],[x+dx*s,.78,z+dz*s],white,0,0,len/1.8,.5)
      }
      if(len>5){
        lanterns.add(mx,.8,mz,len,.055,.52,rails,angle)
      }
    }
  }
  banks.mesh(scene,granite,false,true);caps.mesh(scene,granite,false,true)
  lanterns.build(scene,false,true,320,240)
  const lanes=new Batch()
  for(const r of roads){
    if(r.tunnel||r.width<7||!['primary','secondary','tertiary','residential'].includes(r.type))continue
    for(let i=1;i<r.path.length;i++){
      const [x,z]=r.path[i-1],[u,v]=r.path[i],len=Math.hypot(u-x,v-z)
      if(len<1)continue
      const dx=(u-x)/len,dz=(v-z)/len
      for(let d=.7;d<len-1;d+=8){
        const q=Math.min(d+2.55,len-1)
        if(q>d)lanes.strip(x+d*dx,z+d*dz,x+q*dx,z+q*dz,.106,carriagewayY+.003,white)
      }
    }
  }
  const paint=new T.MeshStandardMaterial({color:'#ddd5bf',roughness:.89,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  lanes.mesh(scene,paint,false,true)
  const edgeRows=edges.finish()
  const edging=curbs(scene,data.asphalt,roads,granite)
  return (position,quality)=>{
    edgeRows(position,quality)
    setts.update(position,quality)
    slabs(position,quality)
    edging(position,quality)
  }
}
