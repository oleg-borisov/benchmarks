import * as T from 'three'
import { Batch } from './geometry.js'
import { glazing, renderFinish } from './citySurface.js'

export const C=hex=>new T.Color(hex)
const white=C('#e9e3ce'),bone=C('#cec5af'),shade=C('#827865'),dark=C('#413d34')
const iron=C('#303432'),silk=C('#f4eddd'),brass=C('#ae8249')
const glass=[0x47535d,0x69767b,0x4e575c,0x485253,0x59645f,0x384446].map(C)

// A local street elevation measured from its left edge as seen from outside.
// X runs to the right, Y is up, and depth is positive towards the street.
// The endpoints are OSM vertex indices. The other walls remain in addBlocks.
export function elevation(scene,b,left,right,label,stats) {
  const loop=b.rings[0],[x,z]=loop[left], [u,v]=loop[right]
  const chord=Math.hypot(u-x,v-z),dx=(u-x)/chord,dz=(v-z)/chord,H=b.height
  let L=chord
  const wall=C(b.color)
  for(let i=right;i!==left;i=(i+1)%loop.length)b.cityFacadeEdges.add(i)
  const body=new Batch(),finish=new Batch(),detail=new Batch(),lights=new Batch(),storefront=new Batch(),bulbs=new Batch()
  let P=([s,y,d])=>[x+dx*s-dz*d,y,z+dz*s+dx*d]
  function requireEmpty(){
    if(body.xyz.length||finish.xyz.length||detail.xyz.length||lights.xyz.length||
      storefront.xyz.length||bulbs.xyz.length)throw Error('Choose the contour before drawing')
  }
  // Opt in before emitting geometry. Preserve the plan's intermediate points
  // on a rounded corner instead of running a straight wall across its chord.
  // Cache a local frame every ~12 cm, shared by masonry, panes and collisions.
  function followContour(){
    requireEmpty()
    const points=[]
    for(let i=left;i!==right;i=(i+loop.length-1)%loop.length)
      points.push(new T.Vector3(loop[i][0],0,loop[i][1]))
    if(points.length<2)return
    points.push(new T.Vector3(u,0,v))
    const path=new T.CatmullRomCurve3(points)
    L=path.getLength()
    const n=Math.ceil(L*8),sample=path.getSpacedPoints(n)
    const tangent=sample.map((p,i)=>{
      const a=i?sample[i-1]:sample[0],c=i<n?sample[i+1]:sample[n]
      return new T.Vector3().subVectors(c,a).normalize()
    })
    P=([s,y,d])=>{
      const t=s*n/L,i=Math.max(0,Math.min(n-1,Math.floor(t))),w=t-i
      const a=sample[i],c=sample[i+1],m=tangent[i],q=tangent[i+1]
      return [a.x+w*(c.x-a.x)-d*(m.z+w*(q.z-m.z)),y,
        a.z+w*(c.z-a.z)+d*(m.x+w*(q.x-m.x))]
    }
  }
  // A measured station chain can differ from both an OSM chord and its
  // interpolation. Apply one coordinate frame to every material and collision.
  function followProfile(length,frame){
    requireEmpty()
    if(!(Number.isFinite(length)&&length>0)||typeof frame!=='function')throw Error('Invalid elevation profile')
    L=length
    P=frame
  }
  function post(s,d,r){
    const [px,,pz]=P([s,0,d])
    b.cityFacadeObstacles.push([px,pz,r])
  }
  function quad(target,a,b,c,d,color) {
    if(target===body){
      const n=target.xyz.length/3
      for(const p of [a,b,c,d])target.vertex(...P(p),p[0]/4.5,p[1]/4.5,color)
      target.indices.push(n,n+1,n+2,n,n+2,n+3)
    }else target.quad(P(a),P(b),P(c),P(d),color)
  }
  function panel(t,a,c,y,h,d,col) {
    if(c-a<.0001||h-y<.0001)return
    quad(t,[a,y,d],[c,y,d],[c,h,d],[a,h,d],col)
  }
  function block(t,a,c,y,h,back,d,col) {
    if(c-a<.0001||h-y<.0001)return
    panel(t,a,c,y,h,d,col)
    quad(t,[a,y,back],[a,y,d],[a,h,d],[a,h,back],col)
    quad(t,[c,y,d],[c,y,back],[c,h,back],[c,h,d],col)
    quad(t,[a,h,d],[c,h,d],[c,h,back],[a,h,back],col)
    quad(t,[a,y,back],[c,y,back],[c,y,d],[a,y,d],col)
  }
  function band(y,h,d,col=white,a=0,c=L) {
    block(finish,a,c,y,y+h,-.018,d,col)
  }
  function cornice(y,size=1,a=0,c=L) {
    for(const [dy,h,d,col] of [[-.67,.09,.21,bone],[-.58,.26,.15,white],
      [-.32,.08,.28,bone],[-.24,.11,.4,white],[-.13,.13,.56,silk],[0,.055,.59,shade]])
      band(y+dy*size,h*size,d*size,col,a,c)
    const n=Math.max(2,Math.round((c-a)/.45)),w=(c-a)/n
    for(let i=0;i<n;i++)block(detail,a+(i+.26)*w,a+(i+.74)*w,
      y-.5*size,y-.31*size,.13*size,.29*size,bone)
  }
  // Extruded beam with a sloping axis. Used for pediments and curved
  // surrounds, not just a stripe on the elevation.
  function beam(t,x0,y0,x1,y1,w,back,d,col) {
    const len=Math.hypot(x1-x0,y1-y0)
    if(len<.001)return
    const a=-(y1-y0)*w/(len*2),b=(x1-x0)*w/(len*2)
    const q=[[x0-a,y0-b],[x1-a,y1-b],[x1+a,y1+b],[x0+a,y0+b]]
    quad(t,...q.map(p=>[...p,d]),col)
    for(const i of [0,2])quad(t,[...q[i],back],[...q[i+1],back],[...q[i+1],d],[...q[i],d],col)
  }
  function pediment(cx,y,w,rise,col=white) {
    const a=cx-w*.5,c=cx+w*.5
    quad(finish,[a,y,.09],[c,y,.09],[cx,y+rise,.09],[a,y,.09],bone)
    for(const e of [a,c]){
      beam(finish,e,y,cx,y+rise,.13,.01,.28,col)
      beam(detail,e,y+.07,cx,y+rise+.07,.04,.12,.32,silk)
    }
    band(y-.12,.13,.31,col,a,c)
  }
  function rosette(cx,y,r,depth=.06,col=bone,n=10) {
    const point=(i,s,d)=>[cx+r*s*Math.cos(i*Math.PI/n),y+r*s*Math.sin(i*Math.PI/n),d]
    for(let i=0;i<n*2;i++){
      quad(detail,point(i,.18,depth+.045),point(i,i%2?1:.64,depth),
        point(i+1,i%2?.64:1,depth),point(i+1,.18,depth+.045),col)
    }
    panel(detail,cx-.18*r,cx+.18*r,y-.18*r,y+.18*r,depth+.048,white)
  }
  // Turned bases, tapered shaft, astragal, spreading capital and an abacus.
  function column(cx,y0,y1,r,d=.19,col=white,order='') {
    stats.columns++
    if(y0<1.88)post(cx,d,r*1.12)
    block(finish,cx-r*1.29,cx+r*1.29,y0-.112,y0+.096,d-1.27*r,d+1.27*r,col)
    const profile=[[y0,r*1.25],[y0+r*.27,r*1.25],[y0+r*.33,r],
      [y0+r*.47,r*1.11],[y0+r*.58,r],[y1-1.42*r,r*.84],[y1-1.35*r,r*.97],
      [y1-1.24*r,r*.97],[y1-1.2*r,r*.88],[y1-.48*r,r*1.26],[y1-.26*r,r*1.27]]
    if(order==='tuscan'){
      profile[5]=[y1-r*.82,r*.86]
      profile[6]=[y1-r*.79,r*.936]
      profile[7]=[y1-r*.705,r*.936]
      profile[8]=[y1-r*.675,r*.89]
      profile[9]=[y1-r*.339,r*1.131]
      profile[10]=[y1-r*.281,r*1.131]
    }
    const N=order?24:20
    const point=(i,[h,rad])=>[cx+Math.cos(i*Math.PI*2/N)*rad,h,d+Math.sin(i*Math.PI*2/N)*rad]
    if(order){
      // A shaft needs shared ring vertices for continuous normals at eye level.
      // Keep the cornices, abacus and astragals hard edged.
      const offset=finish.xyz.length/3
      const rings=[[0,.701],[.118,.974],[.846,.959],[1,.558]]
      for(let i=0;i<N;i++){
        // Approximate sky occlusion behind the shaft and under the abacus.
        // This is local to the wall, not a directional shadow baked for one sun.
        const outward=Math.sin(i*Math.PI*2/N)
        const sky=.415+.585*Math.max(0,outward)
        for(const [t,falloff] of rings){
          const section=profile[4].map((lo,k)=>lo+(profile[5][k]-lo)*t)
          finish.vertex(...P(point(i,section)),0,0,col.clone().multiplyScalar(sky*falloff))
        }
        for(let j=1;j<rings.length;j++){
          const a=offset+i*rings.length+j-1,b=offset+((i+1)%N)*rings.length+j-1
          finish.indices.push(a,a+1,b+1,a,b+1,b)
        }
      }
    }
    for(let i=0;i<N;i++)for(let j=1;j<profile.length;j++){
      if(order&&j===5)continue
      const lo=profile[j-1],hi=profile[j]
      quad(finish,point(i,lo),point(i,hi),point(i+1,hi),point(i+1,lo),j===3||j===7?bone:col)
    }
    block(finish,cx-r*1.34,cx+r*1.34,y1-r*.28,y1,d-1.27*r,d+1.27*r,col)
    if(!order)for(let i=-1;i<=1;i++)rosette(cx+i*r*.71,y1-.75*r,.31*r,d+(i?.94:1.13)*r,col,7)
  }
  function balcony(cx,y,w) {
    const a=cx-w*.5,c=cx+w*.5
    block(finish,a,c,y-.21,y,-.04,.94,bone)
    for(const side of [a,c])block(finish,side-.026,side+.026,y,y+.96,0,.92,iron)
    for(const t of [.09,.84,.97])block(finish,a,c,y+t,y+t+.045,.85,.92,iron)
    const n=Math.ceil(w/.21)
    for(let i=0;i<=n;i++){
      const s=a+w*i/n
      block(detail,s-.017,s+.017,y,y+.98,.86,.9,iron)
      if(i%2===0)rosette(s,y+.55,.083,.9,brass,5)
    }
    for(const t of [.15,.85])block(detail,a+w*t-.13,a+w*t+.13,y-.56,y-.2,0,.55,bone)
  }
  // Each opening owns a complete bay, including the wall pieces bounding it.
  // Arc samples drive spandrels, soffits, trim and mullion heights together.
  function opening(a,c,y0,y1,{bottom,top,width,arch=0,door=false,head=false,
      bars=2,rows=3,trim=white,sash=bone,recess=.32,special=false}){
    const cx=(a+c)*.5,w=Math.min(width,(c-a)*.84),r=w/2,l=cx-r,h=cx+r
    const y=door?.045:bottom,ys=top-arch,segments=arch?Math.max(14,Math.ceil(w*4)):1
    const col=glass[Math.abs(Math.round(cx*57+y*19))%glass.length]
    if(door)stats.doors++;else stats.windows++
    if(arch)stats.arches++
    panel(body,a,l,y0,y1,0,wall);panel(body,h,c,y0,y1,0,wall)
    panel(body,l,h,y0,y,0,wall)
    const panes=special?storefront:lights
    let prev=[l,ys]
    for(let i=1;i<=segments;i++){
      const next=[cx-r*Math.cos(i*Math.PI/segments),ys+arch*Math.sin(i*Math.PI/segments)]
      const [x0,t0]=prev,[x1,t1]=next
      quad(body,[x0,t0,0],[x1,t1,0],[x1,y1,0],[x0,y1,0],wall)
      quad(finish,[x0,t0,-recess],[x1,t1,-recess],[x1,t1,0],[x0,t0,0],shade)
      if(arch)quad(panes,[x0,ys,-recess],[x1,ys,-recess],[x1,t1,-recess],[x0,t0,-recess],col)
      beam(finish,x0,t0,x1,t1,special?.32:.163,-.045,.111,trim)
      beam(detail,x0,t0+.094,x1,t1+.094,.048,.008,.145,silk)
      prev=next
    }
    for(const s of [l,h]){
      quad(finish,[s,y,0],[s,ys,0],[s,ys,-recess],[s,y,-recess],shade)
      block(finish,s-.082,s+.082,y,ys,-.032,.113,trim)
      block(detail,s-.037,s+.037,y,ys,.1,.152,silk)
    }
    block(finish,l-.18,h+.18,y-.115,y,-recess,door?.17:.233,bone)
    if(door){
      panel(finish,l,h,y,ys,-recess,dark)
      for(const mid of [cx-r/2,cx+r/2]){
        for(let i=0;i<3;i++){
          const yy=y+(ys-y)*i/3
          block(detail,mid-r*.41,mid+r*.41,yy+.091,yy+(ys-y)/3-.091,
            -recess,-recess+.032,C('#76523a'))
          block(detail,mid-r*.35,mid+r*.35,yy+.153,yy+(ys-y)/3-.153,
            -recess+.03,-recess+.057,C('#4b382d'))
        }
      }
      block(detail,cx-.13,cx-.082,1.03,1.34,-recess,-recess+.145,brass)
    }else panel(panes,l,h,y,ys,-recess,col)
    const lip=special?.064:.038
    if(!door)for(let i=1;i<bars;i++){
      const s=l+w*i/bars
      const end=ys+arch*Math.sqrt(Math.max(0,1-((s-cx)/r)**2))
      block(finish,s-lip,s+lip,y,end,-recess,-recess+.08,sash)
    }
    if(!door)for(let i=1;i<rows;i++){
      const t=y+(ys-y)*i/rows
      block(detail,l,h,t-lip,t+lip,-recess,-recess+.09,sash)
    }
    if(arch){
      block(finish,l,h,ys-.043,ys+.043,-recess,-recess+.105,sash)
      if(!special)block(detail,cx-.145,cx+.145,top-.12,top+.245,.035,.191,trim)
    }
    if(head==='peak')pediment(cx,top+.2,w+.62,.43,trim)
    if(head==='cap')band(top+.15,.125,.251,trim,l-.24,h+.24)
    if(head==='flower')rosette(cx,top+.208,.225,.149,trim)
    return {cx,l,h,ys}
  }
  function build(){
    const window=glazing(scene)
    if(storefront.indices.length){
      const glass=glazing(scene)
      glass.transparent=true;glass.opacity=.48;glass.depthWrite=false
      const m=storefront.mesh(scene,glass,false,true)
      m.name='Витрины / '+label
      stats.triangles+=m.geometry.index.count/3
      const light=bulbs.mesh(scene,new T.MeshBasicMaterial({color:0xffdea6,side:T.DoubleSide}),false,false)
      if(light){
        light.name='Светильники / '+label
        light.userData.range=134
        stats.triangles+=light.geometry.index.count/3
      }
    }
    const stone=new T.MeshStandardMaterial({roughness:.78,side:T.DoubleSide,vertexColors:true})
    for(const [batch,material,range,part] of [[body,renderFinish(scene),Infinity,'кладка'],
      [finish,stone,Infinity,'профиль'],[detail,stone,117,'орнамент'],[lights,window,Infinity,'стекло']]){
      const m=batch.mesh(scene,material,batch!==lights,true)
      if(!m)continue
      m.name='Фасад / '+label+' / '+part
      if(Number.isFinite(range))m.userData.range=range
      stats.triangles+=m.geometry.index.count/3
    }
    stats.elevations++
  }
  return {get L(){return L},followContour,followProfile,post,H,wall,body,finish,detail,lights,bulbs,quad,panel,block,beam,band,cornice,
    pediment,rosette,column,balcony,opening,build}
}
