// A new, procedural OpenGL normal / sRGB albedo pair for one 6.10 m bay.
// No photo pixels or runtime noise synthesis. The outer courses are cut by
// the light-stone grid, just as on the ground. Run from the app directory.
import { mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { random } from '../src/geography.js'

const N=1024, metres=6.10, pixel=metres/N, seed=random(0xd1aba5e)
const folder='public/assets/paving'
mkdirSync(folder,{recursive:true})
const color=new Uint8ClampedArray(N*N*3)
const normal=new Uint8ClampedArray(N*N*3)
const height=new Float32Array(N*N)
const tau=2*Math.PI
const rnd=()=>seed()+seed()+seed()-1.5
const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))

// Spatially continuous noise with different scales for dressing, chipped
// arrises, mineral inclusions and broad, worn patches of a stone.
function grain(size) {
  const values=Float32Array.from({length:size*size},rnd)
  return (x,y)=>{
    x=x*size/N;y=y*size/N
    const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
    const c=(a+1)%size,d=(b+1)%size
    return (values[a+b*size]*(1-u)+values[c+b*size]*u)*(1-v)
      +(values[a+d*size]*(1-u)+values[c+d*size]*u)*v
  }
}
const wear=grain(80),chips=grain(361),vein=grain(17)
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

for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const id=y*N+x
  const u=(x+.5)*pixel-metres/2,v=(y+.5)*pixel-metres/2
  const a=wear(x,y),b=chips(x,y),c=vein(x,y)
  const r=Math.hypot(u,v)+a*.0038+b*.0027
  let row=0
  while(r>courses[row].outer)row++
  const {inner,outer,n,phase,stones}=courses[row]
  const angle=(Math.atan2(v,u)/tau+1)*n+phase
  let j=Math.floor(angle)
  const stone=k=>stones[(k+n)%n]
  if(angle-j<stone(j).offset)j--
  else if(angle-j>1+stone(j+1).offset)j++
  const s=stone(j)
  const dt=n===1?1:Math.min(angle-j-s.offset,1-angle+j+stone(j+1).offset)*tau*r/n
  const dr=Math.min(row===0?1:r-inner,outer-r)
  const edge=Math.min(dr,dt)-Math.max(0,.014-Math.max(dr,dt))*.45
  const noise=rnd()
  const distance=edge+.0024*b+.0015*noise
  const joint=smooth((distance-.0012)/s.chip)
  const bevel=smooth((distance-.0009)/(.008+s.chip))
  const lift=bevel*(s.depth+.0019*a+s.tilt*((r-inner)/.103-.5))
  height[id]=lift+.00087*b+.00066*noise
  const speckle=noise*23+b*12+a*7
  const val=48+joint*(50+s.light+c*14)+speckle+4*(bevel-1)
  color[id*3]=val-5+s.temperature
  color[id*3+1]=val-1
  color[id*3+2]=val+4-s.temperature*.52
}

// Texture V increases upwards. Differentiate the original relief in metres,
// not its luminance; the aggregate colors do not imply deep cavities.
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const id=y*N+x
  const dx=(height[y*N+(x+N-1)%N]-height[y*N+(x+1)%N])/(2*pixel)
  const dy=(height[((y+1)%N)*N+x]-height[((y+N-1)%N)*N+x])/(2*pixel)
  const k=127.5/Math.hypot(dx,dy,1)
  normal[id*3]=127.5+k*dx;normal[id*3+1]=127.5+k*dy;normal[id*3+2]=127.5+k
}
for(const [name,input,quality] of [['diabase',color,81],['diabase-normal',normal,79]]){
  execFileSync('magick',['-size',N+'x'+N,'-depth','8','rgb:-','-quality',String(quality),
    '-define','webp:method=5',folder+'/'+name+'.webp'],{input})
}
