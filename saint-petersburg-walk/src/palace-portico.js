// The two southern balconies are carried on open porticoes, not two
// windowed extensions to the rooms upstairs. Local +z faces the square;
// the front edge of the canopy is at z=0. See WINTER-PALACE.md.
import { shell as crest, capitalLeaves } from './palace-relief.js'
const shell=0xf5ebd8,shadow=0xc6bca9,mint=0x81b3a5,shade=0x605752
const granite=0x906f63,bronze=0x464844,brass=0xb08a4f,green=0x244136
const spring=5.29, rise=2.16
const N=14

// Four ruled wedges of the groin vault. Each edge arch continues inward
// to the two diagonals; adjacent wedges share the same diagonal profiles.
function wedge(f,r,run,face){
  const pt=(j,offset=0,d=0)=>{
    const a=j*Math.PI/N
    return [-(r+offset)*Math.cos(a),spring+(rise+offset)*Math.sin(a),d]
  }
  for(let i=0;i<N;i++){
    const a=pt(i),b=pt(i+1)
    const inner=p=>[p[0],p[1],-run*(1-Math.abs(p[0]/r))]
    const c=inner(a),d=inner(b)
    f.quad(i===0?[a,d,b]:i===N-1?[a,c,b]:[a,c,d,b],0xd9cbb9,'masonry',
      undefined,i===0?[.68,.46,.68]:i===N-1?[.68,.46,.68]:[.68,.46,.46,.68])
    if(!face)continue
    f.quad([pt(i,0,.42),pt(i+1,0,.42),[b[0],8.87,.42],[a[0],8.87,.42]],mint)
    const p=(j,o,z)=>pt(j,o,z)
    f.quad([a,b,p(i+1,0,.54),p(i,0,.54)],shadow)
    for(const [lo,hi,z,col] of [[0,.209,.54,shell],[.209,.253,.57,shadow]]){
      f.quad([p(i,lo,z),p(i+1,lo,z),p(i+1,hi,z),p(i,hi,z)],col)
      f.quad([p(i,hi,z),p(i+1,hi,z),p(i+1,hi,.41),p(i,hi,.41)],shell)
    }
  }
}

function door(f,w){
  const x=w*.5,leaf=w*.407
  f.box(0,5.08,-.32,w+.27,7.65,.59,0x829c8c)
  f.box(0,2.911,.011,w,3.719,.21,green)
  for(const s of [-1,1]){
    f.box(s*x*.966,3.05,.098,.147,3.73,.24,shade)
    f.box(s*x*.498,3.055,.087,leaf,3.41,.108,0x345348)
    for(const y of [2.12,3.794]){
      f.box(s*x*.498,y,.146,leaf*.843,1.323,.084,0x19362d)
      f.box(s*x*.498,y,.186,leaf*.737,1.19,.079,0x355548)
    }
    f.box(s*.116,2.595,.248,.041,.354,.085,brass,'metal')
  }
  f.box(0,4.914,.103,w,.218,.294,shade)
  for(let i=0;i<N;i++){
    const p=(j,t,d)=>[x*t*Math.cos(j*Math.PI/N),5.03+1.68*t*Math.sin(j*Math.PI/N),d]
    f.quad([[0,5.03,.007],p(i,1,.007),p(i+1,1,.007)],0x273333)
    f.quad([p(i,.89,.075),p(i,1,.075),p(i+1,1,.075),p(i+1,.89,.075)],shadow)
    if(i%4===0)f.bar([0,5.03,.041],p(i,.9,.041),.045,shadow,'masonry')
  }
}

// The 4 corner supports carry clusters of shafts, rather than one square
// extrusion. Corner blocks share the underside of the gallery/parapet.
function pier(f,x,z,s,back){
  const r=.355
  f.box(x,.65,z,1.533,1.31,1.47,granite)
  f.box(x,1.322,z,1.558,.126,1.52,0xac8e75)
  f.box(x,3.187,z,.942,3.635,.934,shell)
  const shafts=back?[[s*.357,.085]]:[[s*.361,.244],[-s*.356,.244],[s*.361,-.474]]
  for(const [u,v] of shafts){
    f.cyl(x+u,1.356,z+v,r,3.475,shell,r*.924,20,'masonry',true)
    f.cyl(x+u,4.708,z+v,r,.5,brass,r*1.216,14,'masonry',true)
    capitalLeaves(f,x+u,5.24,z+v,r*.916)
  }
  for(const [y,w,h,col] of [[5.315,1.61,.21,shell],[5.488,1.71,.133,shadow],
    [5.65,1.82,.194,shell],[8.93,1.72,.298,shell],[9.63,1.36,.98,mint],[10.223,1.54,.213,shell]])
    f.box(x,y,z,w,h,w*.963,col)
  f.box(x,7.185,z,1.317,2.897,1.29,mint)
}

// The mitres terminate inside the horizontal rails, no hidden end caps.
function strap(f,a,b){
  const ang=Math.atan2(b[1]-a[1],b[0]-a[0])
  const dx=-.017*Math.sin(ang),dy=.017*Math.cos(ang)
  const ring=([x,y,z])=>[[x-dx,y-dy,z+.017],[x+dx,y+dy,z+.017],
    [x+dx,y+dy,z-.017],[x-dx,y-dy,z-.017]]
  const l=ring(a),r=ring(b)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    f.quad([l[i],r[i],r[j],l[j]],bronze,'metal')
  }
}
function handrail(f,r){
  f.box(0,10.185,.251,r*2,.082,.078,bronze,'metal')
  f.box(0,9.362,.251,r*2,.053,.069,bronze,'metal')
  const n=Math.ceil(r*2/.233)
  for(let i=0;i<n;i++){
    const x=(i+.5)*r*2/n-r
    f.box(x,9.659,.251,.032,.978,.042,bronze,'metal')
    if(i%2===0)for(const s of [-1,1]){
      strap(f,[x,9.377,.243],[x+s*.219,9.796,.243])
      strap(f,[x+s*.219,9.796,.243],[x,10.183,.243])
    }
  }
}

export function portico(f,width,depth){
  const r=width*.5-.76,run=(depth-1.42)*.5
  const centre=f.child(0,-run-.694)
  const front=centre.child(0,run)
  const rear=centre.child(0,-run,Math.PI)
  wedge(front,r,run,true);wedge(rear,r,run,false)
  handrail(front,r)
  crest(front,0,8.093,.508,1.59,1.18,true)
  for(const s of [-1,1]){
    const side=centre.child(s*r,0,-s*Math.PI/2)
    wedge(side,run,r,true)
    handrail(side,run)
    crest(side,0,8.093,.501,1.493,1.12,true)
    for(const back of [false,true])pier(centre,s*r,back?-run:run,s,back)
  }
  for(const [y,h,p,c] of [[8.718,.196,.035,shadow],[8.93,.273,.207,shell],[9.107,.11,.271,shadow]])
    centre.box(0,y,0,width+2*p,h,depth-.08+p,c)
  // Door and landing lie on the facade line, behind both front shafts.
  door(f.child(0,-depth),4.03)
  centre.box(0,.633,0,width-.33,1.276,depth,granite)
  centre.box(0,1.302,0,width-.222,.105,depth,0xa18b7a)
  // The photographs show solid granite below the front opening. Access
  // is from the two sloping side approaches, not a fictional front stair.
  for(const s of [-1,1]){
    const length=8.87
    const base=width/2-.16
    const slab=(x,z)=>[s*(base+x),1.345*(1-x/length)+.009,z]
    const near=run+.26,far=-run-.26
    const A=slab(0,near),B=slab(length,near),C=slab(length,far),D=slab(0,far)
    centre.quad(s>0?[A,B,C,D]:[D,C,B,A],0x9b8981)
    centre.quad(s>0?[[A[0],0,near],B,A]:[A,B,[A[0],0,near]],granite)
    centre.quad(s<0?[[D[0],0,far],C,D]:[D,C,[D[0],0,far]],granite)
    const p=(u,v)=>[u*s+s*base,v+1.35*(1-u/length),near-.044]
    for(const y of [.05,.51])centre.bar(p(0,y),p(length,y),.033,bronze,'metal',.033,6)
    for(let i=0;i<4;i++){
      const [x,y,z]=p(i*length/3,.013)
      centre.box(x,y+.28,z,.316,.569,.33,granite)
      centre.box(x,y+.576,z,.346,.062,.36,shadow)
    }
    for(let i=0;i<30;i++){
      const a=i*length/30,b=(i+1)*length/30
      strap(centre,p(a,.07),p(b,.504))
      strap(centre,p(a,.504),p(b,.07))
    }
  }
}
