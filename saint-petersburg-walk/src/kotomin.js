import { C } from './cityMasonry.js'
import { along, eave, kotominId, kotominPlan, mainAxes, passageHeight, porticoes } from './kotomin-plan.js'

// Local metres. Outer walls follow the photographed 2021 arrangement.
// Only the two confirmed covered service links are open, not the shops.
const milk=C('#f1eadb'),bone=C('#d6c9b0'),buff=C('#eac578'),shade=C('#aa8c61')
const wood=C('#493932'),coal=C('#292724'),iron=C('#363531'),gold=C('#b99152')
const granite=C('#735e56'),metal=C('#6f6961')
const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i)}
const middle=(a,b)=>(a+b)/2
const split=(axes,L,draw,start=0)=>axes.forEach((x,i)=>{
  draw(i?middle(x,axes[i-1]):start,x,i===axes.length-1?L:middle(x,axes[i+1]),i)
})

// The printed axes are not exactly evenly spaced. Keep each window on its
// axis and fill the remaining strip, rather than centring the whole bay.
function opening(f,a,x,b,y0,y1,opts){
  const r=Math.min(x-a,b-x)
  f.panel(f.body,a,x-r,y0,y1,0,f.wall)
  f.panel(f.body,x+r,b,y0,y1,0,f.wall)
  return f.opening(x-r,x+r,y0,y1,{sash:wood,rows:2,...opts})
}

// Translate an entire set of bays, including its stonework and all the glass,
// into the two loggias. Ambient darkening acts on the returns as well.
function setback(f,frame,d,draw){
  const batches=[f.body,f.finish,f.detail,f.lights],starts=batches.map(g=>g.xyz.length)
  const [x,z]=frame.p(0,d),[x0,z0]=frame.p(0)
  draw()
  batches.forEach((g,j)=>{
    for(let i=starts[j];i<g.xyz.length;i+=3){
      g.xyz[i]+=x-x0
      g.xyz[i+2]+=z-z0
      for(let k=0;k<3;k++)g.rgb[i+k]*=.62
    }
  })
}

// The arches above the drives contain windows, not the passage itself.
// Route walls, reveals and pavement use both actual ends of each OSM line.
function drive(f,street,yard){
  const point=([x,z],h)=>[x,h,z]
  const ends=[[street.left,yard.right],[street.right,yard.left]]
  const path=(side,t,h)=>point(along(...ends[side],t),h)
  const quad=(...args)=>f.finish.quad(...args)
  for(const [a,b] of ends){
    for(const [lo,hi,col] of [[-.08,.53,C('#695e59')],[.53,passageHeight,C('#e7decf')]]){
      const p=along(a,b,.12),q=along(a,b,.88)
      quad(point(a,lo),point(p,lo),point(p,hi),point(a,hi),col)
      quad(point(p,lo),point(q,lo),point(q,hi),point(p,hi),col.clone().multiplyScalar(.52))
      quad(point(q,lo),point(b,lo),point(b,hi),point(q,hi),col)
    }
  }
  for(const [y,col] of [[.012,C('#645f54')],[passageHeight,C('#aaa397')]]){
    quad(path(0,0,y),path(1,0,y),path(1,1,y),path(0,1,y),col)
  }
  for(const t of [.22,.52,.79]){
    const p=(s,h)=>path(s,t,h)
    quad(p(0,2.88),p(1,2.88),p(1,passageHeight),p(0,passageHeight),bone)
    quad(p(0,2.88),p(1,2.88),path(1,t+.012,2.88),path(0,t+.012,2.88),shade)
  }
  // Slim joints across the stone floor still visible looking down the bore.
  each(51,i=>{
    const t=i/51
    f.detail.quad(path(0,t,.019),path(1,t,.019),path(1,t+.0007,.019),path(0,t+.0007,.019),wood)
  })
}

function yardWall(f,gate) {
  // Plain returns, without the coloured street order. The exact current
  // finish of these two inner elevations isn't recorded in the archive set.
  f.wall.copy(C('#dac7a5'))
  const n=7
  for(const [lo,hi,lower,upper] of [[3.89,8.05,4.42,6.65],[8.05,12.68,8.77,11.44],
    [12.68,eave,13.63,15.92]]){
    each(n,i=>f.opening(i*f.L/n,(i+1)*f.L/n,lo,hi,
      {bottom:lower,top:upper,width:1.26,trim:bone,sash:wood,rows:2}))
    f.band(lo,.091,.119,bone)
  }
  for(const [x0,x1] of [[0,gate.l],[gate.h,f.L]]){
    const count=Math.floor((x1-x0)/2.54)
    if(!count)f.panel(f.body,x0,x1,-.12,3.89,0,f.wall)
    each(count,i=>{
      const w=(x1-x0)/count
      f.opening(x0+i*w,x0+(i+1)*w,-.12,3.89,
        {bottom:.83,top:2.99,width:1.26,rows:2,trim:bone,sash:wood})
    })
    f.band(-.12,.66,.095,granite,x0,x1)
  }
  f.panel(f.body,gate.l,gate.h,passageHeight,3.89,0,f.wall)
  f.band(eave-.28,.29,.27,bone)
}

// Approximate projecting brackets between alternating rosettes and masks.
// The small mouldings live in the close-range mesh, not a photograph.
function bracket(f,x){
  const profile=[[16.32,.132],[16.59,.195],[16.94,.398],[17.138,.704],[17.327,.664]]
  for(let i=1;i<profile.length;i++){
    const [y,d]=profile[i-1],[h,e]=profile[i]
    const v=(s,a,b)=>[x+.109*s,a,b]
    f.quad(f.detail,v(-1,y,d),v(1,y,d),v(1,h,e),v(-1,h,e),milk)
    for(const s of [-1,1])f.quad(f.detail,v(s,y,.008),v(s,h,.008),v(s,h,e),v(s,y,d),bone)
  }
  f.block(f.detail,x-.14,x+.14,17.207,17.36,.282,.711,milk)
}

function face(f,x){
  // Stylised relief mask on an inset square, not a traced cast.
  f.panel(f.detail,x-.408,x+.408,16.407,17.205,.013,bone)
  for(const s of [-1,1]){
    const jaw=[x,16.48,.183],brow=[x+s*.173,16.951,.221]
    f.quad(f.detail,jaw,[x+s*.147,16.679,.157],brow,[x,17.056,.191],milk)
    f.quad(f.detail,brow,[x+s*.205,17.12,.044],[x,17.146,.053],[x,17.056,.191],milk)
    f.beam(f.detail,x+s*.16,16.655,x+s*.364,16.99,.088,.018,.162,milk)
  }
  f.quad(f.detail,[x-.052,16.735,.214],[x+.053,16.735,.214],
    [x+.02,16.931,.211],[x,16.739,.315],bone)
}

function frieze(f,n,left=0,right=0) {
  const {L}=f
  // Mitre the horizontal mouldings where the two street fronts meet.
  const ledge=(y,h,d,col)=>{
    const a=-left*d,b=L+right*d
    f.panel(f.finish,a,b,y,y+h,d,col)
    for(const t of [y,y+h])f.quad(f.finish,[0,t,-.008],[L,t,-.008],[b,t,d],[a,t,d],col)
    for(const [s,t] of [[0,a],[L,b]])f.quad(f.finish,[s,y,0],[s,y+h,0],[t,y+h,d],[t,y,d],col)
  }
  for(const [y,h,d,col] of [
    [6.827,.112,.129,bone],[6.939,.741,.094,buff],[7.68,.112,.193,milk],
    [7.792,.115,.284,bone],[7.907,.15,.382,milk],[8.675,.152,.167,bone],
    [8.827,.049,.212,metal],[12.784,.055,.116,bone],[12.839,.275,.154,milk],
    [13.114,.061,.215,metal],[16.135,.098,.152,bone],[16.233,.101,.224,milk],
    [17.302,.069,.741,bone],[17.371,.137,.815,milk],[17.508,.131,.867,bone],
    [17.639,.081,.922,metal],
  ])ledge(y,h,d,col)
  const bays=Math.round(L/.936),step=L/bays
  each(bays,i=>{
    const x=(i+.5)*step
    f.block(f.finish,x-.179,x+.179,6.886,7.691,.084,.144,milk)
    f.block(f.detail,x-.207,x+.207,6.855,6.932,.126,.184,bone)
    for(const k of [-1,1])f.panel(f.detail,x+k*.06-.011,x+k*.06+.011,6.941,7.642,.146,bone)
  })
  const pitch=L/(n*2)
  each(2*n,i=>{
    const x=i*pitch
    bracket(f,x+.089)
    if(i%2===0)f.rosette(x+.56*pitch,16.821,.371,.086,milk,12)
    else face(f,x+.56*pitch)
    for(let k=0;k<3;k++)f.rosette(x+pitch*(k+.5)/3,12.974,.114,.169,bone,6)
  })
}

// Turned stone balusters above the porches and beside the two corners.
function balustrade(f,a,b){
  const n=Math.max(1,Math.round((b-a)/.315)),step=(b-a)/n
  f.block(f.finish,a,b,8.056,8.138,.05,.289,bone)
  f.block(f.finish,a,b,8.626,8.74,.138,.307,milk)
  const section=[[8.13,.089],[8.193,.073],[8.293,.106],[8.523,.052],[8.634,.079]]
  each(n,i=>{
    const x=a+(i+.5)*step
    const p=(j,[h,r])=>[x+Math.cos(j*Math.PI/3)*r,h,.21+Math.sin(j*Math.PI/3)*r]
    for(let k=1;k<section.length;k++)each(6,j=>{
      const lo=section[k-1],hi=section[k]
      f.quad(f.detail,p(j,lo),p(j,hi),p(j+1,hi),p(j+1,lo),k===1?bone:milk)
    })
  })
}

function upper(f,a,x,b,peak){
  opening(f,a,x,b,6.977,12.86,{bottom:8.891,top:11.537,width:1.29,
    trim:milk,rows:1,recess:.304})
  f.block(f.finish,x-.638,x+.638,10.762,10.84,-.302,-.21,wood)
  opening(f,a,x,b,12.86,eave,{bottom:13.197,top:15.432,width:1.246,
    trim:buff,rows:1,recess:.293})
  f.block(f.finish,x-.613,x+.613,14.777,14.842,-.292,-.199,wood)
  if(peak){
    f.pediment(x,11.935,2.277,.438,milk)
    for(const s of [-1,1]){
      const p=x+s*.837
      f.block(f.detail,p-.083,p+.083,11.287,11.866,.056,.214,bone)
      f.block(f.detail,p-.116,p+.116,11.619,11.832,.207,.323,milk)
      f.beam(f.detail,p,11.363,p,11.73,.093,.173,.253,milk)
    }
  }
}

function lower(f,a,x,b,door,rust=true){
  const width=door?1.31:1.245
  opening(f,a,x,b,-.12,3.89,{bottom:.927,top:2.979,width,
    trim:buff,door,sash:wood,recess:door?.483:.312,rows:1})
  opening(f,a,x,b,3.89,6.977,{bottom:4.304,top:6.449,width:1.268,
    trim:buff,sash:wood,rows:1,recess:.33})
  f.block(f.finish,x-.619,x+.619,5.785,5.842,-.321,-.247,wood)
  f.band(3.83,.087,.113,buff,a,b)
  for(const [l,r] of door?[[a,x-width*.5],[x+width*.5,b]]:[[a,b]]){
    f.band(-.12,.573,.079,granite,l,r)
    f.band(.453,.074,.111,metal,l,r)
  }
  if(door){
    for(const [d,h] of [[.443,.055],[.277,.128]])f.block(f.finish,x-.804,x+.804,0,h,-.086,d,granite)
  }
  if(!rust)return
  for(let i=0;i<=7;i++){
    const y=.581+i*.417,w=y<.88&&!door||y>3.18?0:width*.5+.082
    for(const [l,r] of [[a,x-w],[x+w,b]])f.panel(f.detail,l,r,y,y+.028,.003,shade)
  }
  for(let j=-2;j<=2;j++)f.beam(f.detail,x+j*.291,3.129,x+j*.386,3.809,.021,.001,.012,shade)
}

function porch(f,frame,{a,b,centres},east,end){
  const depth=2.363
  for(const s of [a,b]){
    f.quad(f.finish,[s,.014,0],[s,6.977,0],[s,6.977,-depth],[s,.014,-depth],shade)
    f.block(f.finish,s-.038,s+.038,.011,.526,-depth,.01,granite)
  }
  for(const [h,col] of [[.016,granite],[6.977,bone]]){
    f.quad(f.finish,[a,h,-depth],[b,h,-depth],[b,h,0],[a,h,0],col)
  }
  const pitch=(b-a)/5
  setback(f,frame,-depth,()=>{
    each(5,j=>{
      const l=a+j*pitch
      lower(f,l,l+pitch/2,l+pitch,j===2)
    })
  })
  for(const x of centres){
    f.column(x,.071,6.974,.505,-.233,milk,'tuscan')
    f.block(f.finish,x-.674,x+.674,6.842,6.993,-.886,.459,milk)
    f.block(f.detail,x-.678,x+.678,6.972,7.063,-.718,.451,bone)
  }
  // The screens sit *behind* the columns, leaving their round sides visible.
  for(const h of [.189,.348,2.364,2.622])f.block(f.finish,a,b,h,h+.045,-1.18,-1.106,iron)
  const count=70
  each(count+1,i=>{
    const x=a+(b-a)*i/count
    f.block(f.detail,x-.014,x+.014,.102,2.687,-1.164,-1.121,iron)
    if(i%2===0){
      f.block(f.detail,x-.039,x+.039,2.559,2.755,-1.185,-1.115,iron)
      f.rosette(x,2.416,.079,-1.117,gold,5)
    }
  })
  balustrade(f,a,b)
  for(const [l,r] of [[east?end:0,a],[b,east?f.L:end]]){
    const mid=middle(l,r)
    f.panel(f.body,l,r,-.12,6.977,0,f.wall)
    f.band(-.12,.535,.081,granite,l,r)
    f.block(f.finish,mid-.777,mid+.777,5.593,6.453,-.013,.071,milk)
    for(const sign of [-1,1]){
      f.beam(f.detail,mid+sign*.026,5.77,mid+sign*.626,6.235,.097,.063,.133,bone)
      f.rosette(mid+sign*.41,6.125,.211,.119,milk)
    }
    const slab=east&&mid>b?bone:milk
    f.block(f.finish,mid-.481,mid+.481,.916,2.393,-.015,.068,slab)
    each(14,j=>{
      const q=t=>[mid+.48*Math.cos(t*Math.PI/14),2.393+.462*Math.sin(t*Math.PI/14),.068]
      f.quad(f.finish,q(j),q(j+1),[mid,2.393,.068],[mid,2.393,.068],slab)
    })
  }
}

// Stroked brass lettering. Each stroke has side faces. No fonts, image
// decals, or shopfront photographs are loaded into the renderer.
const letters={
  С:'5849190801104051', В:'00093948463505 3544413000', О:'104051584919080110',
  Л:'001125295950', Ф:'3930 281807041323 284857544323', Ъ:'0929204051543524',
  Т:'0959 2920', Б:'5909004152543505', Е:'59090050 0444', Р:'00094958554404',
  А:'00293960 1454', Н:'0900 0454 5950', Ж:'093559 003550 3930', У:'092559 252010',
  К:'0900 0459 0450', И:'09005950', '.':'0010', и:'06004640',
}
function lettering(f,str,x,y,w,h,d,col){
  const pitch=w/str.length
  Array.from(str).forEach((letter,i)=>{
    const shape=letters[letter]
    if(!shape)return
    for(const line of shape.split(' ')){
      const p=k=>[x+pitch*(i+.085+Number(line[k])*.138),y+Number(line[k+1])*h/9]
      for(let j=2;j<line.length;j+=2){
        f.beam(f.detail,...p(j-2),...p(j),.068*h,d,d+.035,col)
      }
    }
  })
}
function sign(f,a,b,y=6.486){
  f.block(f.finish,a,b,y,y+.482,-.041,.234,coal)
  for(const z of [y+.005,y+.458])f.block(f.detail,a,b,z,z+.019,.233,.251,gold)
  lettering(f,'С.ВОЛФЪ и Т.БЕРАНЖЕ',a+.086,y+.058,b-a-.172,.361,.237,bone)
}

function drain(f,x){
  const points=[[.41,.335],[.66,.214],[3.92,.214],[4.32,.292],[4.58,.292],[4.98,.214],
    [6.59,.214],[7.83,.493],[8.16,.493],[8.73,.266],[15.687,.266],[16.613,.619],[17.641,.987]]
  const vertex=(i,[h,d])=>[x+Math.cos(i*Math.PI/4)*.105,h,d+Math.sin(i*Math.PI/4)*.105]
  for(let k=1;k<points.length;k++)each(8,i=>{
    const lo=points[k-1],hi=points[k]
    f.quad(f.detail,vertex(i,lo),vertex(i,hi),vertex(i+1,hi),vertex(i+1,lo),k>=11||k===1?metal:buff)
  })
  for(const [h,d] of [[.69,.211],[3.85,.211],[6.58,.214],[8.81,.266],[12.69,.266],[15.61,.266]]){
    f.block(f.detail,x-.114,x+.114,h,h+.047,.023,d+.102,metal)
  }
}

function avenue(f,{frame,cornerW,cornerE}){
  const axes=mainAxes(f.L),[west,east]=porticoes(f.L)
  const l=middle(axes[6],axes[7]),r=middle(axes[23],axes[24])
  porch(f,frame,west,false,l)
  porch(f,frame,east,true,r)
  split(axes,f.L,(a,x,b,i)=>{
    upper(f,a,x,b,i%2===1)
    if(i>6&&i<24)lower(f,a,x,b,[11,14,16,19,22].includes(i))
  })
  frieze(f,31,cornerW,cornerE)
  for(const x of [west.a-.44,l,r,east.b+.31])drain(f,x)
  sign(f,east.a+3.516,east.b-.311,7.103)
}

function flank(f,params){
  const {axes,first,gate,yard,river,last}=params
  const centre=river?6:5
  const peak=river?[1,3,5,6,7,9,11]:[1,3,5,7,9]
  const bay=gate?1.927:0
  split(axes,f.L,(a,x,b,j)=>{
    const i=first+j
    upper(f,a,x,b,peak.includes(i))
    if(i===centre-1)b=gate.s-bay
    if(i===centre+1)a=gate.s+bay
    if(i===centre){
      const {l,h,s}=gate
      f.panel(f.body,s-bay,l,-.12,3.89,0,f.wall)
      f.panel(f.body,h,s+bay,-.12,3.89,0,f.wall)
      f.panel(f.body,l,h,passageHeight,3.89,0,f.wall)
      f.opening(s-bay,s+bay,3.89,6.977,{bottom:4.29,top:6.548,
        width:3.156,arch:1.591,recess:.48,bars:4,rows:1,sash:wood,trim:milk})
      for(const q of [-1,1])f.block(f.finish,s+q*1.692-.063,s+q*1.692+.063,
        -.05,3.132,-.058,.092,granite)
      f.band(3.83,.087,.113,buff,s-bay,s+bay)
      for(let t=-3;t<=3;t++)f.beam(f.detail,x+t*.403,3.1,x+t*.552,3.798,.027,.001,.012,shade)
      drive(f,gate,yard)
    }else{
      lower(f,a,x,b,river?[3,5,11].includes(i):[1,4].includes(i),Math.abs(i-centre)<=3)
      if(river&&i===11)f.pediment(x,3.226,2.079,.337)
    }
  })
  frieze(f,axes.length,params.left,params.right)
  if(!river){
    balustrade(f,.84,axes[2]+.843)
    balustrade(f,axes[8]-.835,f.L-.838)
    drain(f,middle(axes[2],axes[3]))
    drain(f,middle(axes[7],axes[8]))
  }else if(!last){
    balustrade(f,1.081,axes[2]+.85)
    drain(f,middle(axes[2],axes[3]))
    sign(f,axes[0]-.865,axes[2]+.821)
    lettering(f,'ЛИТЕРАТУРНОЕ КАФЕ',axes[0]-.569,3.272,6.853,.31,.05,gold)
  }else{
    balustrade(f,axes[5]-.86,f.L-.82)
    drain(f,middle(axes[4],axes[5]))
  }
}

// Extrusion beyond the corner for one metre of cornice projection.
function miter(a,b) {
  const direction=frame=>frame.p(1).map((v,i)=>v-frame.p(0)[i])
  const [x,z]=direction(a),[u,v]=direction(b)
  return (z*u-x*v)/(1+x*u+z*v)
}

export function addKotomin(register,byId){
  const b=byId.get(kotominId)
  if(!b)return
  const {west,westYard,eastStart,east,eastYard,nevsky,westAxes,eastAxes,volumes}=kotominPlan(b)
  const cornerW=miter(west,nevsky),cornerE=miter(nevsky,eastStart),bend=miter(eastStart,east)
  b.cityCollisionRings=volumes
  register(kotominId,eave,4,'#eac578','Дом Котомина / Невский, 18',[
    [10,5,flank,{axes:westAxes,first:0,gate:west,yard:westYard,right:cornerW}],
    [5,2,avenue,{frame:nevsky,cornerW,cornerE}],
    [2,0,flank,{axes:eastAxes.slice(0,5),first:0,river:true,left:cornerE,right:bend}],
    [0,34,flank,{axes:eastAxes.slice(5).map(x=>x-eastStart.L),first:5,
      gate:east,yard:eastYard,river:true,last:true,left:bend}],
    [15,11,yardWall,westYard],[33,29,yardWall,eastYard],
  ],'#754837')
}
