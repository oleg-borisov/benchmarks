import * as T from 'three'
import { Batch, Instances } from './geometry.js'
import { inside, segmentDistance2 } from './geography.js'
const white = new T.Color(0xffffff)
const names=['square','asphalt','foot','lawn','sidewalk','bank','bridge']
const loading = new T.TextureLoader()
export function matTexture(name, linear=false) {
  const img = loading.load('./assets/materials/'+name+'.webp')
  img.colorSpace = linear ? T.NoColorSpace : T.SRGBColorSpace
  img.wrapS = img.wrapT = T.RepeatWrapping
  img.anisotropy = 8
  return img
}
async function surface(name) {
  const r=await fetch('./data/'+name+'.bin')
  if(!r.ok)throw Error('Missing ground: '+name)
  const stream=r.body.pipeThrough(new DecompressionStream('gzip'))
  return [name,await new Response(stream).json()]
}
export async function surfaceData() {
  return Object.fromEntries(await Promise.all(names.map(surface)))
}

function paving(name,tint,strength,roughness) {
  const mat = new T.MeshStandardMaterial({
    map:matTexture(name),normalMap:matTexture(name+'-normal', true),
    normalScale:new T.Vector2(strength,strength),color:tint,
    vertexColors:true, roughness, side:T.DoubleSide,
  })
  if(name==='square'){
    mat.onBeforeCompile=shader=>{
      // Contrasting pink granite setts follow the same rotated axes as the palace.
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 p = vMapUv * 3.45;
        vec2 d = abs(fract(p / 10.4 + .5) - .5) * 10.4;
        float ds = min(d.x,d.y);
        float aa = max(fwidth(ds), .012);
        float band = 1.0-smoothstep(.185-aa,.185+aa,ds);
        float seam = 1.0-smoothstep(.016,.016+aa,abs(ds-.185));
        float patina = .98 + .035*sin(p.x*1.1 + sin(p.y*1.8)) + .065*sin(p.x*.22+p.y*.23);
        diffuseColor.rgb *= patina * mix(vec3(.82,.93,1.06),vec3(1.42,1.17,1.18),band)*(1.-.19*seam);
      `)
    }
  }
  return mat
}

export function addGround(scene, data, roads, collider) {
  const sidewalk=paving('sidewalk',new T.Color(1.9,1.86,1.72),.7,.74)
  const granite=paving('granite',new T.Color(1.45,1.28,1.2),.65,.59)
  const surfaces={
    square:[paving('square',new T.Color(1.1,1.17,1.24),.83,.43),3.45,-.629],
    asphalt:[paving('asphalt',new T.Color(.94,.97,1),.59,.66),3],
    foot:[sidewalk,2.3],
    lawn:[paving('grass',new T.Color(.79,1.18,.79),.83,.9),2.51],
    sidewalk:[granite,1.802],
  }
  scene.userData.moist = [surfaces.square[0],surfaces.asphalt[0],sidewalk,granite]
  scene.userData.moist.forEach((m,i)=>m.userData.damp=[.84,.49,.5,.38][i])
  for(const [kind,[mat,scale,angle]] of Object.entries(surfaces)){
    const batches=new Map()
    for(const rings of data[kind]){
      const [x,z]=rings[0][0]
      const key=Math.floor((x+1300)/520)+','+Math.floor((z+1040)/520)
      if(!batches.has(key))batches.set(key,new Batch())
      batches.get(key).floor(rings,0,white,scale,angle)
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
        if(q>d)lanes.strip(x+d*dx,z+d*dz,x+q*dx,z+q*dz,.106,.017,white)
      }
    }
  }
  const paint=new T.MeshStandardMaterial({color:'#ddd5bf',roughness:.89,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  lanes.mesh(scene,paint,false,true)
}
