// Portico frame, in metres. The external wall faces Millionnaya, +s points
// east along it and +d faces out towards the street. See NEW-HERMITAGE.md.
import { clamp } from './geography.js'

export const portico={
  // Centre on OSM way 579071832, between the two recorded ramp crests.
  axis:31.30, half:10.14, depth:5.20,
  // Right and left ramps follow ways 579071830 and 579071831 respectively.
  west:28.36, east:26.59, back:.12, guard:5.36,
  // Steps run *across* the frontage, not perpendicularly from the road.
  landing:2.05, stairEnd:5.86, stairFront:8.83, steps:11,
  // The rise is an estimate; 6.50 m includes the statue's granite plinth.
  rise:1.70, pedestal:1.50, clear:6.50, street:.052,
}

export const piers=[[-10.14,-9.31],[-4.73,-2.62],[2.62,4.73],[9.31,10.14]]
// In each tuple: s, depth, then the facing direction along s and along d.
// Six figures face each other across three bays. The other four turn 90°
// and form two further pairs in the narrow side openings.
export const atlantes=[
  ...[-8.84,-5.19,-2.16,2.16,5.19,8.84].map((s,i)=>[s,4.75,i%2?-1:1,0]),
  ...[-9.73,9.73].flatMap(s=>[[s,.82,0,1],[s,3.83,0,-1]]),
]

export function rampLevel(s) {
  const {half,east,west,rise,street}=portico
  return street+(rise-street)*clamp(1-(Math.abs(s)-half)/((s<0?west:east)-half),0,1)
}
export function stairLevel(s) {
  const {landing,stairEnd,rise,street}=portico
  // Continuous camera track over the individually solid stone treads.
  return street+(rise-street)*clamp((stairEnd-Math.abs(s))/(stairEnd-landing),0,1)
}

export function porticoFrame(ring) {
  const [x,z]=ring[46],[u,v]=ring[37],L=Math.hypot(u-x,v-z)
  if(Math.abs(L-63.249)>.09)throw Error('Re-register Millionnaya against new OSM vertices')
  const dx=(u-x)/L,dz=(v-z)/L,{axis,depth,stairFront,stairEnd,east,west}=portico
  const world=(s,d)=>[x+dx*(s+axis)-dz*d,z+dz*(s+axis)+dx*d]
  const height=(px,pz)=>{
    // Reject the rest of the city before testing the four terraces.
    const s=(px-x)*dx+(pz-z)*dz-axis
    if(s < -west || s > east)return 0
    const d=(pz-z)*dx-(px-x)*dz
    if(d<0||d>stairFront)return 0
    if(d<=depth+.1)return rampLevel(s)-portico.street
    return Math.abs(s)<=stairEnd ? stairLevel(s)-portico.street : 0
  }
  const walls=[]
  const rect=(a,c,d,e)=>walls.push([world(a,d),world(c,d),world(c,e),world(a,e)])
  for(const [a,c] of piers)rect(a,c,4.29,5.2)
  for(const s of [-9.73,9.73])rect(s-.41,s+.41,0,.4)
  for(const [s,d] of atlantes)rect(s-.48,s+.48,d-.48,d+.48)
  rect(-west,-1.98,5.17,5.42)
  rect(1.98,east,5.17,5.42)
  rect(-stairEnd,stairEnd,stairFront-.14,stairFront+.13)
  return {world,height,walls}
}
