import { bounds, contains, segmentDistance2 } from './geography.js'

// Use the same public Palace Square mapped polygon as the rendered atlas.
// Roads visible through the gaps are background, not playable extensions.
export const palaceId='r1947508'
export function squareLimits(areas){
  const area=areas.find(a=>a.id===palaceId&&a.type==='square')
  if(!area?.rings?.[0]||area.rings[0].length<3)throw new Error('Missing Palace Square boundary')
  const rings=area.rings
  const box=bounds(rings[0])
  return {
    rings,
    bounds:box.map((n,i)=>n+(i<2?-37:37)),
    contains(x,z,radius=0){
      if(!Number.isFinite(x)||!Number.isFinite(z)||x<box[0]||z<box[1]||x>box[2]||z>box[3]||
        !contains(x,z,rings))return false
      if(radius<=0)return true
      const rr=radius*radius
      for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++)
        if(segmentDistance2(x,z,ring[j],ring[i])<rr)return false
      return true
    },
  }
}
