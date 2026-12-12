// Nevskiy 1 / Admiralteyskiy 4. See NEVSKY-1.md for the two published 2007
// plates and for the distinction between survey, plan fit and visual inference.
export const bankId='r1027340'
export const runs=Object.freeze([31.77,4.81,28.44])
export const length=runs[0]+runs[1]+runs[2]
export const centre=runs[0]+runs[1]/2

// Heights from the street edge on section 1-1 (raster ordinate ~975). A second
// floor at y=829 and the 5 m storey interval suggest ~29.2 px/m. Values rounded
// to decimetres; no claim that the original survey's precision transfers here.
const level=y=>Math.round((975-y)/29.2*10)/10
export const bankHeights=Object.freeze({
  first:level(829), second:level(708), balcony:level(567), upper:level(442),
  eaves:level(312), dormer:level(216), ridge:level(156),
})

// Fit an arc with tangent ends between the two party walls, without changing
// those endpoints or the chain length. Only the bank has this fitted envelope:
// cityFacadeEdges still references the original, unmodified OSM indices.
export function bankPlan(ring) {
  const [x,z]=ring[1],[u,v]=ring[11],D=Math.hypot(u-x,v-z)
  // The actual upper order turns across five bays, not just at the door.
  const A=centre-7.15,B=length-centre-7.15,E=length-A-B
  const chord=t=>[(A+B)*Math.cos(t/2)+2*E*Math.sin(t/2)/t,(A-B)*Math.sin(t/2)]
  let lo=.001,hi=Math.PI/2
  if(D>Math.hypot(...chord(lo))||D<Math.hypot(...chord(hi)))
    throw Error('Recheck bank party-wall anchors')
  for(let i=0;i<42;i++){
    const a=(lo+hi)/2
    if(Math.hypot(...chord(a))>D)lo=a
    else hi=a
  }
  const theta=(lo+hi)/2,R=E/theta,[p,q]=chord(theta)
  const phi=Math.atan2(v-z,u-x)-Math.atan2(q,p)+theta/2
  const dx=Math.cos(phi),dz=Math.sin(phi),ex=Math.cos(phi-theta),ez=Math.sin(phi-theta)
  const ox=x+A*dx+R*dz,oz=z+A*dz-R*dx
  function map([s,y,d]){
    if(s<=A)return [x+s*dx-d*dz,y,z+s*dz+d*dx]
    if(s>=A+E)return [u+(s-length)*ex-d*ez,y,v+(s-length)*ez+d*ex]
    const t=phi-(s-A)/R
    return [ox-(R+d)*Math.sin(t),y,oz+(R+d)*Math.cos(t)]
  }
  function plan(s,d=0){
    const [a,,b]=map([s,0,d])
    return [a,b]
  }
  const bend=Array.from({length:25},(_,i)=>plan(A+E*(24-i)/24))
  return {map,plan,theta,R,ring:[...ring.slice(1),...bend]}
}
