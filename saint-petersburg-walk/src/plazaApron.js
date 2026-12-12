import * as T from 'three'
import { Batch } from './geometry.js'
import { random } from './geography.js'

// Arc distances from the centre of the passage. The three groups on each
// wing are interrupted at doors, not continued across the arch. The pattern
// count comes from the overhead Winter Palace view. See PAVING.md.
export const apronRuns=[[-128.8,-96.1,4],[-91.6,-58.6,4],[-54.3,-13.7,5],
  [13.7,55.8,5],[60.1,93.2,4],[97.4,132.7,4]]

// Compute an offset curve using mitres at the actual OSM curb vertices. A
// concave bend must not leave a triangular gap between two granite units.
function rim(points,origin=0){
  const seg=[],lengths=[0],normal=[]
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],d=Math.hypot(u-x,v-z)
    lengths.push(lengths[i-1]+d)
    seg.push([(z-v)/d,(u-x)/d])
  }
  for(let i=0;i<points.length;i++){
    const a=seg[Math.max(0,i-1)],b=seg[Math.min(seg.length-1,i)]
    const k=1/(1+a[0]*b[0]+a[1]*b[1])
    normal.push([(a[0]+b[0])*k,(a[1]+b[1])*k])
  }
  function point(t,d,y){
    t+=origin
    let i=0
    while(i+2<points.length&&t>lengths[i+1])i++
    const q=(t-lengths[i])/(lengths[i+1]-lengths[i])
    const offset=j=>(points[i][j]+normal[i][j]*d)*(1-q)+(points[i+1][j]+normal[i+1][j]*d)*q
    return [offset(0),y,offset(1)]
  }
  return {point,marks:lengths.map(t=>t-origin)}
}
function frontPath(points){
  const source=points.filter(([u,v])=>v>39&&u>=-96&&u<98).sort((a,b)=>a[0]-b[0])
  // Reconstruct round transitions between the map's coarse chords. Sample
  // near every two kerbstones, retaining the centre and full end extents.
  const curve=new T.CatmullRomCurve3(source.map(([x,z])=>new T.Vector3(x,0,z)))
  curve.arcLengthDivisions=512
  const path=curve.getSpacedPoints(113).map(({x,z})=>[x,z])
  // Project the centre of the arch, U=1.09m, onto the kerb.
  let origin=0
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i]
    origin+=Math.hypot(u-x,v-z)*Math.min(1,(1.09-x)/(u-x))
    if(u>=1.09)break
  }
  return rim(path,origin)
}

export function plazaCurves(square){
  const az=square.azimuth*Math.PI/180,c=Math.cos(az),s=Math.sin(az)
  const outline=square.asphalt[0][0].map(([x,z])=>[x*c-z*s,x*s+z*c])
  const staff=frontPath(outline)
  const winter=rim(outline.filter(([u,v])=>v< -90&&v> -92.5&&u<121).sort((a,b)=>b[0]-a[0]))
  const guard=rim(outline.filter(([u,v])=>u>120.5&&v< -17).sort((a,b)=>b[1]-a[1]))
  return {staff,winter,guard}
}

const pale=new T.Color(1.37,1.56,1.7),gutter=new T.Color(.34,.36,.38)
const brown=new T.Color(.53,.465,.503)
const flank=new T.Color(.72,.74,.77)
const spanY=.078

function curb(batch,line,a,b,width){
  // The plaza itself stays level. Raise the footway at its nose and return
  // to the existing sidewalk grade at the wall. The arch is a flush opening.
  const sorted=[a,...line.marks.filter(t=>t>a&&t<b),b]
  const stone=(t,d,y)=>line.point(t,d,y)
  const fade=t=>Math.max(0,Math.min(1,t-a,b-t))
  const profile=[[0,-.001],[0,.065],[.017,.082],[.197,.082],[.212,spanY]]
  for(let i=1;i<sorted.length;i++){
    const A=sorted[i-1],B=sorted[i]
    const n=Math.max(1,Math.round((B-A)/1.16)),step=(B-A)/n
    for(let k=0;k<n;k++){
      const lo=A+step*k,hi=A+step*(k+1)
      const point=(t,d,y)=>stone(t,d,y>0?.001+(y-.001)*fade(t):y)
      const quad=(d,y,D,Y,tint,l=lo,r=hi)=>{
        batch.quad(point(l,d,y),point(l,D,Y),point(r,D,Y),point(r,d,y),tint,
          .033,.05,.033+Math.hypot(D-d,Y-y)/1.8,.05+(r-l)/1.8)
      }
      quad(-.116,.0012,0,.0012,gutter)
      quad(.212,spanY,width,.001,pale)
      // Dark joint return behind non-coplanar end faces.
      quad(.006,0,.006,.066,gutter)
      quad(.006,.066,.212,.076,gutter)
      for(let j=1;j<profile.length;j++){
        const [d,y]=profile[j-1],[D,Y]=profile[j]
        quad(d,y,D,Y,j===1?flank:pale,lo+.002,hi-.002)
      }
      for(const t of [lo+.002,hi-.002]){
        batch.quad(point(t,0,-.001),point(t,0,.065),point(t,.212,spanY),point(t,.212,-.001),gutter)
      }
    }
  }
}

function medallions(batch,line){
  const vary=random(6019)
  // Measured offsets from the OSM lip to the fronts of the General Staff.
  // Keep the rear line clear of the walls and the front line behind the posts.
  const setback=[[-130,9.6],[-94,9.84],[-56,11.1],[-28,10.6],[-12,8.85],
    [12,8.92],[26,9.7],[58,10.65],[95,10.38],[133,10.69]]
  const back=t=>{
    const j=setback.findIndex(([v])=>v>=t)
    const [a,A]=setback[j-1],[b,B]=setback[j]
    return A+(B-A)*(t-a)/(b-a)-.88
  }
  function local(t,d,rise=0){
    return line.point(t,d,spanY-(spanY-.001)*(d-.212)/(11.55-.212)+rise)
  }
  function sector(pts){
    // Offset by the inradius so that diagonal and axial joints have the
    // same physical width. The small bevel is real, not a second painted X.
    const weights=pts.map((_,i)=>{
      const p=pts[(i+1)%3],q=pts[(i+2)%3]
      return Math.hypot(q[0]-p[0],q[1]-p[1])
    })
    const sum=weights.reduce((x,y)=>x+y)
    const center=[0,1].map(k=>pts.reduce((x,p,i)=>x+p[k]*weights[i]/sum,0))
    const [a,b,c]=pts
    const radius=Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/sum
    const inset=(dist,h)=>pts.map(([t,d])=>local(t+(center[0]-t)*dist/radius,d+(center[1]-d)*dist/radius,h))
    const upper=inset(.155,.008),lower=inset(.144,-.001)
    const tint=brown.clone().multiplyScalar(.92+.16*vary())
    const n=batch.xyz.length/3
    for(const p of upper)batch.vertex(...p,p[0]/2.35,-p[2]/2.35,tint)
    batch.indices.push(n,n+2,n+1)
    for(let i=0;i<3;i++){
      const j=(i+1)%3
      batch.quad(lower[i],upper[i],upper[j],lower[j],flank,0,0,.01,1.2)
    }
  }
  for(const [a,b,n] of apronRuns){
    const step=(b-a)/n
    for(let i=0;i<n;i++){
      const l=a+i*step,r=l+step,m=(l+r)/2,front=1.08
      const L=back(l),R=back(r),M=(L+R)/2
      const corners=[[l,front],[m,front],[r,front],[r,(front+R)/2],
        [r,R],[m,M],[l,L],[l,(front+L)/2]]
      const center=[m,(front+M)/2]
      for(let j=0;j<8;j++)sector([corners[j],corners[(j+1)%8],center])
    }
  }
}

// White markings visible in 2016, 2022 and 2026. A separate narrow stripe
// and four interrupted centre lines alternate with the five solid lines.
export function paradeLines(batch){
  const chalk=new T.Color(2.7,2.8,2.94)
  for(let i=-1;i<9;i++){
    const z=i===-1?-73.9:-70.34+i*1.38,dashed=i>0&&i%2===1
    for(let x=-154;x<101;x+=3){
      const end=Math.min(101,x+(dashed?2.36:3))
      batch.strip(x,z,end,z,i===-1?.163:.26,.0014,chalk,3)
    }
  }
}

export function addPlazaApron(group,square,granite,asphalt){
  const {staff,winter,guard}=plazaCurves(square)
  const stone=new Batch(),paint=new Batch(),yellow=new T.Color(2.85,1.75,.41)
  function front(line,a,b,width){
    curb(stone,line,a,b,width)
    for(let t=a;t<b-.03;t+=3){
      const end=Math.min(b,t+2.67)
      const [x,,z]=line.point(t,-.28,0),[u,,v]=line.point(end,-.28,0)
      paint.strip(x,z,u,v,.111,.0015,yellow,3)
    }
  }
  front(staff,-129.15,-11.8,11.55)
  front(staff,11.8,133.4,11.55)
  front(guard,.6,guard.marks.at(-1)-.6,3.8)
  front(winter,.65,257.5,3.8)
  medallions(stone,staff)
  paradeLines(paint)
  const az=square.azimuth*Math.PI/180
  // Use the very same crack positions as the asphalt below the paint.
  // Restarting the UVs on each three-metre dash repeats the same crack.
  const c=Math.cos(az),s=Math.sin(az)
  for(let i=0;i<paint.xyz.length;i+=3){
    const u=paint.xyz[i],v=paint.xyz[i+2]
    paint.uv[i/3*2]=(u*c+v*s)/3
    paint.uv[i/3*2+1]=(u*s-v*c)/3
  }
  function mount(batch,source,name){
    const mat=new T.MeshStandardMaterial({map:source.map,normalMap:source.normalMap,
      normalScale:new T.Vector2(.47,.47),vertexColors:true,roughness:.72,side:T.DoubleSide,
      polygonOffset:batch===paint,polygonOffsetFactor:-.45,polygonOffsetUnits:-1})
    const mesh=batch.mesh(group,mat,false,true)
    mesh.rotation.y=az;mesh.updateMatrix()
    mesh.name='Дворцовая / '+name
  }
  mount(stone,granite,'гранитный борт и тротуар у Главного штаба')
  mount(paint,asphalt,'разметка вдоль Зимнего дворца')
}
