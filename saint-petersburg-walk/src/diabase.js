// Both offline material baking and real-time stone geometry consume the same
// stream. The three noise grids precede the course table in the original bake.
import { random } from './geography.js'

export function diabaseCourses(seed) {
  if(!seed){
    seed=random(0xd1aba5e)
    for(let i=0;i<3*(80**2+361**2+17**2);i++)seed()
  }
  const tau=Math.PI*2,rnd=()=>seed()+seed()+seed()-1.5
  const courses=[]
  for(let i=0,inner=0;inner<4.4;i++){
    const depth=i===0?.064:.103+rnd()*.009
    const n=i===0?1:Math.round(tau*(inner+depth/2)/(.106+.008*rnd()))
    const stones=[]
    for(let j=0;j<n;j++){
      stones.push({
        light:rnd()*23,temperature:rnd()*4,
        offset:rnd()*.089,tilt:rnd()*.0017,
        depth:.0047+rnd()*.0013,chip:.0043+rnd()*.0015,
      })
    }
    courses.push({inner,outer:inner+depth,n,phase:seed(),stones})
    inner+=depth
  }
  return courses
}
