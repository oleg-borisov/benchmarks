import * as T from 'three'
import { bounds, colorHash, random, clamp, contains, segmentDistance2 } from './geography.js'
import { Batch, Instances } from './geometry.js'
import { cityBays } from './cityBays.js'

// Only use these defaults where no colour was surveyed.
const palette=['#d8b576','#d2c8a9','#b6c4b1','#d8ad97','#b4c3ce','#a16b52','#d0ccbd','#e3c88e']
const roofColors=['#555f62','#4a5553','#495964','#60716d','#785148','#535861','#475b62']
const names={yellow:0,beige:1,green:2,pink:3,blue:4,red:5,white:6,orange:7}
function plaster(b,hash) {
  const value=typeof b.color==='string'?b.color.toLowerCase():''
  if(/^#[0-9a-f]{6}$/.test(value))return new T.Color(value)
  return new T.Color(palette[names[value]??(b.material==='brick'?5:hash%8)])
}

// Earcut first, then sample a capped distance-to-eaves field on the constrained
// triangulation. Adjacent triangles sample exactly the same midpoint; no gaping
// seams, no roof filling an inner courtyard, no long mitres at acute corners.
export function roofForm(batch,rings,eave,color,rise,shape) {
  if(!rise){batch.floor(rings,eave,color);return}
  const vectors=rings.map(r=>r.map(([x,z])=>new T.Vector2(x,z)))
  const faces=T.ShapeUtils.triangulateShape(vectors[0],vectors.slice(1))
  const points=vectors.flat(), cache=new Map()
  const sample=(x,z)=>{
    let min=Infinity
    for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++)
      min=Math.min(min,segmentDistance2(x,z,ring[j],ring[i]))
    const d=Math.sqrt(min)
    const y=shape==='mansard'?Math.min(rise,Math.min(d*1.35,rise*.71)+d*.14):
      Math.min(rise,d*(shape==='pyramidal'?.95:.43))
    return [x,eave+y,z]
  }
  function mid(i,j){
    const k=Math.min(i,j)*65536+Math.max(i,j)
    if(!cache.has(k)){
      const a=points[i],b=points[j]
      cache.set(k,sample((a.x+b.x)*.5,(a.y+b.y)*.5))
    }
    return cache.get(k)
  }
  for(const [i,j,k] of faces){
    const a=points[i],b=points[j],c=points[k]
    const center=sample((a.x+b.x+c.x)/3,(a.y+b.y+c.y)/3)
    const ab=mid(i,j),bc=mid(j,k),ca=mid(k,i)
    batch.quad([a.x,eave,a.y],ca,center,ab,color)
    batch.quad([b.x,eave,b.y],ab,center,bc,color)
    batch.quad([c.x,eave,c.y],bc,center,ca,color)
  }
}

export function addBlocks(scene, buildings, reserved, collider) {
  const tiles=new Map()
  const details=new Instances(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.7}))
  const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide})
  const stats=scene.userData.cityStats={blocks:0,shelters:0,pitched:0,flat:0,
    doors:0,windows:0,mappedHeight:0,mappedFloors:0,mappedColor:0,specialEdges:0,near:0,mid:0}
  const bays=cityBays(scene,stats)
  const trim=new T.Color('#ded4bd'),base=new T.Color('#736864'),pipe=new T.Color('#727778')
  for(const b of buildings) {
    if(reserved.has(b.id))continue
    stats.blocks++
    const source=b.cityOriginal||b
    if(source.height)stats.mappedHeight++
    if(source.levels)stats.mappedFloors++
    if(source.color)stats.mappedColor++
    const hash=colorHash(b.id),rnd=random(hash)
    const ring=b.rings[0], [a,c,d,e]=bounds(ring)
    const width=d-a,depth=e-c
    const small=Math.max(width,depth)<8||['garage','garages','shed','kiosk'].includes(b.type)
    const tile=Math.floor((a+d)/320)+':'+Math.floor((c+e)/320)
    if(!tiles.has(tile))tiles.set(tile,new Batch())
    const t=tiles.get(tile),wall=plaster(b,hash)
    const y0=Math.max(0,b.minHeight||b.minLevel*3.6||0),open=b.type==='roof'
    const height=clamp(b.height||((b.levels||(small?1:3+hash%3))*3.65+1.8), y0+1, 150)
    const levels=clamp(Math.round(b.levels||(height-y0)/4),1,12)
    const rise=(b.roof==='flat'||open)?0:Math.min(b.roof==='mansard'?3.15:2.4,
      Math.min(width,depth)*.24,(height-y0)*.20)
    const eave=b.cityFacadeEdges?height:height-rise
    const dy=(eave-y0)/levels
    const fallbackRoof=roofColors[Math.floor(rnd()*roofColors.length)]
    const roof=new T.Color(b.cityRoofColor??fallbackRoof)
    if(!open&&y0<1.9)for(const rings of b.cityCollisionRings || [b.rings])collider.obstacle(rings)
    for(const [x,z,r] of b.cityFacadeObstacles||[])collider.post(x,z,r)
    if(rise)stats.pitched++;else stats.flat++
    roofForm(t,b.cityRoofRings||b.rings,eave,roof,rise,b.roof)
    if(open){stats.shelters++;continue}
    for(const loop of b.rings) {
      for(let i=0,j=loop.length-1;i<loop.length;j=i++) {
        const [x,z]=loop[j], [u,v]=loop[i]
        const len=Math.hypot(u-x,v-z)
        if(len<.02)continue
        const dx=(u-x)/len,dz=(v-z)/len,angle=Math.atan2(-dz,dx)
        const mx=(x+u)/2,mz=(z+v)/2
        // Hero assemblies own their external face (including its back wall).
        // Keep the original contour at the roof and the existing collisions.
        if(loop===ring&&b.cityFacadeEdges?.has(j)){stats.specialEdges++;continue}
        const color=wall.clone().multiplyScalar(.92+rnd()*.12)
        t.quad([x,y0-.13,z],[x,eave,z],[u,eave,v],[u,y0-.13,v],color)
        if(len>=2&&!small&&dy>=2.1){
          const n=Math.max(1,Math.round(len/3.55)),step=len/n
          const doorway=(len>9&&y0<.1)?Math.floor(n*.42):-1
          for(let k=0;k<n;k++){
            const along=(k+.5)*step
            bays.add(x+dx*along,z+dz*along,dx,dz,step,y0,dy,levels,color,
              k===doorway,hash+j*137+k*23,hash%3===0)
          }
          if(doorway!==-1){
            const left=(doorway+.231)*step,right=(doorway+.769)*step
            for(const [p,q] of [[0,left],[right,len]]){
              const off=(p+q)*.5
              details.add(x+dx*off,.263,z+dz*off,q-p,.562,.38,base,angle)
            }
          }else if(y0<.1)details.add(mx,.263,mz,len,.562,.38,base,angle)
          // Projecting belt caps and shadow lines have different projections.
          if(levels>1)details.add(mx,y0+dy-.045,mz,len+.09,.145,.43,trim,angle)
        }
        if(len>1.5){
          details.add(mx,eave-.15,mz,len+.22,.24,.53,trim,angle)
          details.add(mx,eave+.018,mz,len+.34,.116,.69,roof,angle)
          if(len>13&&rnd()<.63&&contains(mx+2.7*(-dz),mz+2.7*dx,b.rings)){
            const h=rise+.9
            details.add(mx-dz*2.7,eave+h*.5,mz+dx*2.7,.91,h,.73,base,angle)
            details.add(mx-dz*2.7,eave+h,mz+dx*2.7,1.1,.135,.89,roof,angle)
          }
          if(len>9){
            details.add(x+dz*.165+dx*.17,(eave+y0)*.5,z-dx*.165+dz*.17,
              .095,eave-y0,.112,pipe,angle)
          }
        }
      }
    }
  }
  for(const t of tiles.values()){
    const mesh=t.mesh(scene,stone)
    if(mesh){mesh.name='Кварталы / стены и кровли';mesh.renderOrder=-2}
  }
  for(const mesh of details.build(scene,true,true,110,190))mesh.name='Кварталы / карнизы и цоколи'
  bays.finish()
  return stats
}
