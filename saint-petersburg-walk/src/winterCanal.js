import { C, elevation } from './cityMasonry.js'

// Arch of the theatre foyer, NOT the road bridge in front of it. The two
// objects have different parallax in the boat footage; see VIDEO-SOURCES.md.
const stone=C('#d9c6a3'),light=C('#ebddbf'),ochre=C('#c9b594'),shade=C('#aa977f')
const iron=C('#303839'),granite=C('#866f66'),roof=C('#647d6d'),rib=C('#485d50')
const soffit=C('#a59782'),sash=C('#493f33'),ash=C('#d2bfa0')
const spring=1.04,rise=4.83,top=6.89,eaves=15.04
// Distances from the Theatre, facing the gallery from the Neva.
const water=[4.49,17.14],east=[1.49,3.8,3.48],west=[19.81,23.77,4.86]
const piers=[[0,east[0]],[east[1],water[0]],[water[1],west[0]],[west[1],null]]
// Rectified controls (in window pitches): arch crown 0, west lintel
// +2.50…+3.59. Keep the third window over the apex, not the midpoint
// of the entire gallery. The absolute pitch is a plan-based estimate.
const axes=[-2,-1,0,1,2,3].map(i=>(water[0]+water[1])*.5+3.6*i)
const arc=(cx,rx,y,ry,t)=>[cx-rx*Math.cos(t*Math.PI),y+ry*Math.sin(t*Math.PI)]

// Blocks above the water follow the intrados. Leave a small recessed joint
// between adjacent voussoirs rather than drawing a fan on a flat wall.
function voussoirs(f,x,r){
  const n=27
  const p=(t,w,d)=>[...arc(x,r+w,spring,rise+w,t),d]
  for(let i=0;i<n;i++){
    const a=(i+.034)/n,b=(i+.966)/n,key=i===13
    const width=key?.916:.759,depth=key?.141:.068
    const v=[p(a,0,depth),p(b,0,depth),p(b,width,depth),p(a,width,depth)]
    f.quad(f.finish,...v,key?light:i%2?stone:ash)
    for(let j=0;j<4;j++){
      const l=v[j],h=v[(j+1)%4]
      f.quad(f.finish,l,h,[h[0],h[1],0],[l[0],l[1],0],shade)
    }
  }
}

// Project the existing plaster map by travelled metres along the soffit,
// not the screen axes. Vertex light approximates the loss of sky visibility
// inside the tunnel. This is static fill, independent of directional shadows.
function tunnel(f,p,q,depth,tint,width,offset=0){
  const stops=[0,.32,1.21,depth*.5,depth-1.21,depth-.32,depth]
  const batch=f.body
  const shadeAt=d=>tint.clone().multiplyScalar(.43+.56*Math.exp(-Math.min(d,depth-d)/1.53))
  for(let i=1;i<stops.length;i++){
    const s=stops[i-1],t=stops[i]
    f.quad(batch,[...p,-s],[...q,-s],[...q,-t],[...p,-t],tint)
    const left=shadeAt(s),right=shadeAt(t),n=batch.xyz.length/3-4
    for(let j=0;j<4;j++){
      const k=n+j,col=j<2?left:right
      batch.uv[2*k]=(offset+(j===1||j===2?width:0))/4.5
      batch.uv[2*k+1]=(j<2?s:t)/4.5
      batch.rgb[3*k]=col.r;batch.rgb[3*k+1]=col.g;batch.rgb[3*k+2]=col.b
    }
  }
}

function gallery(f,back,thickness){
  const {L,body,finish,detail}=f
  const u=x=>back?L-x:x
  const span=([a,b])=>back?[u(b??L),u(a)]:[a,b??L]
  const [a,b]=span(water),x=(a+b)/2,r=(b-a)/2
  for(const bounds of piers){
    const [l,h]=span(bounds)
    f.panel(body,l,h,-.14,top,0,stone)
    f.band(0,.92,.026,granite,l,h)
    f.band(.92,.073,.081,shade,l,h)
  }
  for(const portal of [east,west]){
    const [l,h]=span(portal),y=portal[2]
    f.panel(body,l,h,y,top,0,stone)
    f.band(y,.096,.088,shade,l-.05,h+.05)
    if(!back){
      tunnel(f,[l,y],[h,y],thickness,soffit,h-l)
      for(const s of [l,h]){
        tunnel(f,[s,.91],[s,y],thickness,ochre,y-.91)
        const inside=s===l?.029:-.029
        f.block(finish,Math.min(s,s+inside),Math.max(s,s+inside),.89,.974,-thickness,0,shade)
        for(let k=1;k<7;k++){
          const d=-thickness*k/7
          f.quad(detail,[s+inside*.1,0,d],[s+inside*.1,.89,d],
            [s+inside*.1,.89,d+.019],[s+inside*.1,0,d+.019],iron)
        }
        f.quad(finish,[s,-.06,0],[s,-.06,-thickness],[s,.91,-thickness],[s,.91,0],granite)
      }
    }
    const p=t=>arc((l+h)/2,(h-l)/2,y,portal===east?.81:1.32,t)
    for(let i=0;i<20;i++)f.beam(finish,...p(i/20),...p((i+1)/20),.108,0,.074,ochre)
  }
  if(!back)for(const s of [a,b]){
    f.quad(finish,[s,-2.87,0],[s,-2.87,-thickness],[s,spring,-thickness],[s,spring,0],granite)
  }
  // Full-depth curved barrel. No hidden rectangle, black mask or picture.
  let arcLength=0
  for(let i=0;i<54;i++){
    const p=arc(x,r,spring,rise,i/54),q=arc(x,r,spring,rise,(i+1)/54)
    f.quad(body,[...p,0],[...q,0],[q[0],top,0],[p[0],top,0],stone)
    if(!back){
      const chord=Math.hypot(p[0]-q[0],p[1]-q[1])
      tunnel(f,p,q,thickness,soffit,chord,arcLength)
      arcLength+=chord
      for(const z of [-.42,-thickness+.42]){
        const v=arc(x,r-.076,spring,rise-.076,i/54)
        const w=arc(x,r-.076,spring,rise-.076,(i+1)/54)
        f.quad(finish,[...v,z],[...w,z],[...w,z-.156],[...v,z-.156],ochre)
        for(const d of [z,z-.156])f.quad(finish,[...p,d],[...q,d],[...w,d],[...v,d],shade)
      }
    }
  }
  voussoirs(f,x,r)
  // Stop the horizontal rustication at all three clear openings.
  for(let y=1.2;y<top;y+=.525){
    const half=(r+.8)*Math.sqrt(Math.max(0,1-((y-spring)/(rise+.8))**2))
    const holes=[[x-half,x+half],...[east,west].filter(p=>y<p[2]+.12).map(span)]
    let start=.04
    for(const [l,h] of [...holes.sort((p,q)=>p[0]-q[0]),[L-.04,L]]){
      if(l-start>.07)f.band(y,.062,.047,ochre,start,l)
      start=Math.max(start,h)
    }
  }
  // Six high arched French windows per visible face. Blind end bays belong
  // to the masonry and are not extra windows inferred from a repeating row.
  const w=1.56,lo=8.51,hi=12.56
  const centres=axes.map(u).sort((a,b)=>a-b)
  f.panel(body,0,centres[0]-w,top,eaves,0,f.wall)
  f.panel(body,centres.at(-1)+w,L,top,eaves,0,f.wall)
  for(const [i,c] of centres.entries()){
    if(i)f.panel(body,centres[i-1]+w,c-w,top,eaves,0,f.wall)
    f.opening(c-w,c+w,top,eaves,{bottom:lo,top:hi,width:1.57,arch:.82,
      bars:3,rows:5,recess:.34,trim:light,sash})
    const t=j=>arc(c,1.04,hi-.82,1.07,j/17)
    for(let j=0;j<17;j++)f.beam(finish,...t(j),...t(j+1),.093,0,.083,ochre)
    // Short, separately modelled iron guards on each sill.
    for(const y of [lo+.08,lo+.91])f.block(finish,c-.94,c+.94,y,y+.043,.16,.224,iron)
    for(let j=0;j<=12;j++){
      const s=c-.916+1.832*j/12
      f.block(detail,s-.0135,s+.0135,lo-.031,lo+.95,.171,.207,iron)
    }
    for(const s of [c-.91,c+.91])f.block(finish,s-.03,s+.03,lo+.91,lo+.953,-.01,.21,iron)
  }
  let prev=0
  for(const c of centres){
    f.band(hi-.898,.087,.108,light,prev,c-.866)
    prev=c+.866
  }
  f.band(hi-.898,.087,.108,light,prev,L)
  for(const [y,h,d,col] of [[6.83,.14,.133,ochre],[7.08,.087,.183,light],
    [7.73,.19,.114,ochre],[7.92,.1,.208,light],[8.02,.16,.324,light],
    [8.18,.15,.181,shade],[13.93,.11,.17,ochre]])f.band(y,h,d,col)
  f.cornice(eaves,.95)
  // Shallow standing-seam roof, one half per side, meeting at the ridge.
  const ridge=-thickness/2
  f.quad(finish,[0,eaves,.41],[L,eaves,.41],[L,eaves+1.14,ridge],[0,eaves+1.14,ridge],roof)
  for(let i=1;i<37;i++){
    const s=i*L/37
    f.quad(detail,[s-.015,eaves+.026,.41],[s+.015,eaves+.026,.41],
      [s+.015,eaves+1.166,ridge],[s-.015,eaves+1.166,ridge],rib)
  }
  for(const centre of [2.83,12.42,22.01]){
    f.block(finish,centre-.32,centre+.32,eaves+.4,eaves+.99,-3.22,-2.56,rib)
    f.block(finish,centre-.39,centre+.39,eaves+.99,eaves+1.075,-3.29,-2.49,roof)
  }
}

export function addWinterCanal(_T,scene,_project,buildings){
  const theatre=buildings.find(b=>b.id==='r1084724')?.rings[0]
  const hermitage=buildings.find(b=>b.id==='r270634')?.rings[0]
  if(!theatre||!hermitage)return {exclude:[],obstacles:[]}
  const [x,z]=theatre[1],[u,v]=hermitage[1]
  const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length
  const depth=dz*(theatre[0][0]-x)-dx*(theatre[0][1]-z)
  if(Math.abs(length-24.85)>.12||Math.abs(depth-11.60)>.12)
    throw Error('Re-survey Winter Canal gallery against updated footprint vertices')
  const point=(s,d)=>[x+dx*s-dz*d,z+dz*s+dx*d]
  const ring=[point(0,0),point(length,0),point(length,-depth),point(0,-depth)]
  const model={rings:[ring],height:eaves,color:'#ddcbb0',cityFacadeEdges:new Set()}
  const stats=scene.userData.winterCanal={elevations:0,windows:0,arches:0,triangles:0,length,depth}
  const title='Переход над Зимней канавкой'
  const front=elevation(scene,model,0,1,title,stats),back=elevation(scene,model,2,3,title,stats)
  gallery(front,false,depth)
  gallery(back,true,depth)
  // Share the material batches of both faces. Neither existing museum wing
  // is excluded or reclassified. Keep the two OSM paths through the piers.
  for(const key of ['body','finish','detail','lights']){
    const a=front[key],b=back[key],base=a.xyz.length/3
    for(const attr of ['xyz','rgb','uv'])a[attr]=a[attr].concat(b[attr])
    for(const index of b.indices)a.indices.push(base+index)
  }
  front.build()
  stats.elevations=2
  const obstacles=piers.map(([a,b])=>[point(a,.065),point(b??length,.065),
    point(b??length,-depth-.065),point(a,-depth-.065)])
  return {exclude:[],obstacles}
}
