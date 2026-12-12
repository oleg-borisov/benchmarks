import { C } from './cityMasonry.js'
import { roundCorner } from './singerPlan.js'

export const stone=C('#bfbcb7'), granite=C('#78665f'), base=C('#62453d'), end=C('#55453c'),
  dark=C('#43372e'), gold=C('#b39357'), bronze=C('#796445'), iron=C('#494138'),
  copper=C('#526f66'), pale=C('#708878'), deep=C('#345246'), oak=C('#7a5536'), slate=C('#566162'),
  sky=C('#506671'), glass=C('#617075'), warm=C('#ffd69b'), ash=C('#958f89')

const {cos,sin,PI}=Math
const weathered=granite.clone().multiplyScalar(1.09)
const stoneColours=new Set([stone,granite,weathered,base,end,ash])
export { weathered }
export const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i)}
export const both=fn=>{fn(-1);fn(1)}

// A second coordinate frame on the same batched meshes: the ground portal
// follows an arc, whereas the lantern and sphere remain surfaces of revolution.
export function fabric(f, metals, round=false) {
  const corner=round?roundCorner(f.L):null
  const map=corner?.bend || (p=>p)
  const L=corner?.length || f.L
  const solid=f.finish, trim=f.detail, pane=f.lights
  const rock=(t,col)=>t===solid&&stoneColours.has(col)
  function quad(t,a,b,c,d,col) {
    if(!rock(t,col)){f.quad(t,map(a),map(b),map(c),map(d),col);return}
    // Metric UVs on each return and soffit; the source is just mineral grain,
    // from the very same GPU textures used for the embankment.
    const batch=metals.stonework,i=batch.uv.length
    f.quad(batch,map(a),map(b),map(c),map(d),col)
    const s=Math.abs(a[0]-c[0])<.001?2:0
    const v=Math.abs(a[1]-c[1])<.001?2:1
    let j=i
    for(const p of [a,b,c,d]){
      batch.uv[j++]=p[s]/2.157+.089
      batch.uv[j++]=p[v]/2.08-.0731
    }
  }
  const strips=(a,b,fn)=>{
    const n=round?Math.max(1,Math.ceil((b-a)/.27)):1
    each(n,i=>fn(a+(b-a)*i/n,a+(b-a)*(i+1)/n))
  }
  function panel(t,a,b,y,h,d,col) {
    if(b-a<.0001||h-y<.0001)return
    strips(a,b,(l,r)=>quad(t,[l,y,d],[r,y,d],[r,h,d],[l,h,d],col))
  }
  function box(t,a,b,y,h,k,d,col) {
    if(b-a<.0001||h-y<.0001)return
    if(!round&&!rock(t,col)){f.block(t,a,b,y,h,k,d,col);return}
    strips(a,b,(l,r)=>{
      quad(t,[l,y,d],[r,y,d],[r,h,d],[l,h,d],col)
      quad(t,[l,h,d],[r,h,d],[r,h,k],[l,h,k],col)
      quad(t,[l,y,k],[r,y,k],[r,y,d],[l,y,d],col)
    })
    for(const x of [a,b])quad(t,[x,y,k],[x,y,d],[x,h,d],[x,h,k],col)
  }
  function beam(t,x,y,u,v,w,k,d,col) {
    if(!round){ f.beam(t,x,y,u,v,w,k,d,col);return }
    const l=Math.hypot(u-x,v-y)
    if(l<1e-5)return
    const a=-(v-y)*w/(2*l),b=(u-x)*w/(2*l)
    quad(t,[x-a,y-b,d],[u-a,v-b,d],[u+a,v+b,d],[x+a,y+b,d],col)
    for(const s of [-1,1])quad(t,[x+s*a,y+s*b,k],[u+s*a,v+s*b,k],[u+s*a,v+s*b,d],[x+s*a,y+s*b,d],col)
  }
  // Loft true elliptical sections, allowing a drifting axis and folds in bronze.
  function loft(t,x,y,d,rings,col,n=10,lobes=0) {
    const point=(i,[h,rx,rd=rx,dx=0,dz=0])=>{
      const a=i*PI*2/n,s=lobes?1+.105*cos(lobes*a+h):1
      return [x+dx+rx*s*sin(a),y+h,d+dz+rd*s*cos(a)]
    }
    let prev=Array.from({length:n},(_,i)=>point(i,rings[0]))
    // Share vertices where gently changing normals matter, notably the sconces.
    const start=t.xyz.length/3
    function index(i,level){
      return start+(level===0?0:4*n*(level-1)+3)+4*(i%n)
    }
    for(let j=1;j<rings.length;j++){
      const ring=Array.from({length:n},(_,i)=>point(i,rings[j]))
      each(n,i=>{
        const k=(i+1)%n
        quad(t,prev[i],prev[k],ring[k],ring[i],col)
        if(n>=10&&!rock(t,col)){
          const q=t.indices.length-6
          const a=index(i,j-1),b=index(k,j-1),c=index(k,j),d=index(i,j)
          t.indices[q]=a;t.indices[q+1]=b;t.indices[q+2]=c
          t.indices[q+3]=a;t.indices[q+4]=c;t.indices[q+5]=d
        }
      })
      prev=ring
    }
  }
  function oval(t,x,y,d,w,h,r,col,n=8){
    const angles=n>10?[-1.569,-1.24,-.924,-.598,-.308,0,.308,.598,.924,1.24,1.569]:[-1.54,-.74,0,.74,1.54]
    const profile=angles.map(a=>[h*sin(a),w*cos(a),r*cos(a)])
    loft(t,x,y,d,profile,col,n)
  }
  // A folded blade with a raised keel; used for feathers and acanthus leaves.
  function blade(t,x,y,d,u,v,z,w,col){
    const l=Math.hypot(u-x,v-y),a=(v-y)*w/l,b=(x-u)*w/l
    const p=[x,y,d],q=[u,v,z]
    const spine=[x+.45*(u-x),y+.45*(v-y),d+.45*(z-d)+w*.84]
    both(s=>{
      const r=[spine[0]+a*s,spine[1]+b*s,spine[2]-w]
      quad(t,p,r,q,spine,col)
      quad(t,p,[spine[0],spine[1],spine[2]-w*1.25],q,r,col)
    })
  }
  return {L,round,post:f.post,solid,trim,pane,quad,box,panel,beam,loft,oval,blade,...metals}
}
