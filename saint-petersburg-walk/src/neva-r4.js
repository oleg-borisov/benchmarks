import { C } from './cityMasonry.js'

// Local x, y, d in metres; d is measured *out* from the mapped face.
// The plan, elevation, photographic stations and limits are in NEVA-R4.md.
const shell=C('#c4beb3'), rose=C('#d3b8ad'), blue=C('#aaa8a2'), edge=C('#ded6c9')
const granite=C('#9e8374'), plinth=C('#877166'), joint=C('#795e50'), vein=C('#8c8076')
const gold=C('#b58d50'), bronze=C('#493c2d'), ash=C('#45463e'), iron=C('#303332')
const green=C('#4b7467'), pale=C('#ded8c9'), oak=C('#967246'), milk=C('#efe6d3')
const interval=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const middle=(a,b)=>(a+b)*.5

// Measured centre lines need not be evenly spaced. Partition at clear gaps
// while keeping each opening centred on its traced axis.
function bay(f,axes,i,y0,y1,opts) {
  const x=axes[i],a=i?middle(axes[i-1],x):0,b=i+1<axes.length?middle(x,axes[i+1]):f.L
  const w=Math.min(x-a,b-x)
  f.panel(f.body,a,x-w,y0,y1,0,f.wall)
  f.panel(f.body,x+w,b,y0,y1,0,f.wall)
  return f.opening(x-w,x+w,y0,y1,opts)
}

// Small turned objects (finials, stone vases, lamp bodies), not billboard silhouettes.
function turn(f,t,x,y,d,profile,col,n=10){
  const at=(i,[h,r])=>[x+r*Math.cos(i*2*Math.PI/n),y+h,d+r*Math.sin(i*2*Math.PI/n)]
  for(let j=1;j<profile.length;j++){
    const lo=profile[j-1],hi=profile[j]
    for(let i=0;i<n;i++)f.quad(t,at(i,lo),at(i,hi),at(i+1,hi),at(i+1,lo),col)
  }
}
function vase(f,x,y,d){
  f.block(f.finish,x-.23,x+.23,y,y+.14,d-.23,d+.23,blue)
  turn(f,f.detail,x,y,d,[[.14,.135],[.31,.098],[.53,.279],[.68,.251],
    [.74,.157],[.82,.21],[.87,.21],[.94,.09],[1.06,0]],shell,9)
}
function swag(f,x,y,w,d,col){
  const p=t=>[x+w*(t-.5),y-.26*Math.sin(t*Math.PI)]
  for(let i=0;i<8;i++){
    const [a,b]=p(i/8),[c,h]=p((i+1)/8)
    f.beam(f.detail,a,b,c,h,.102,d,d+.083,col)
    f.rosette((a+c)/2,(b+h)/2,.083,d+.09,i%2?edge:col,4)
  }
}
function cap(f,x,y,w,d=.34,col=shell){
  f.block(f.finish,x-w/2,x+w/2,y,y+.18,-.02,d,col)
  f.block(f.detail,x-w/2-.05,x+w/2+.05,y+.174,y+.237,d-.072,d+.074,edge)
}
function bowed(f,x,y,w,rise,d,col){
  const p=t=>[x+w*(t-.5),y+rise*4*t*(1-t)]
  for(let i=0;i<12;i++){
    const [a,b]=p(i/12),[c,h]=p((i+1)/12)
    f.beam(f.finish,a,b,c,h,.149,-.021,d,col)
    f.beam(f.detail,a,b+.089,c,h+.089,.083,d-.06,d+.053,edge)
  }
}
function grit(f,a,c,y,h,d,col) {
  // Thin recessed-colour joints follow the actual window boundaries.
  for(let t=.56;t<h;t+=.54)if(t>y) {
    f.panel(f.detail,a,c,t-.012,t+.012,d,col)
    const x=a+(c-a)*(Math.round(t/.54)%2?.29:.71)
    f.panel(f.detail,x-.012,x+.012,t,Math.min(h,t+.54),d,col)
  }
}
function basement(f,x,y,w){
  f.block(f.finish,x-w/2-.1,x+w/2+.1,y-.09,y+.75,0,.065,plinth)
  f.panel(f.finish,x-w/2,x+w/2,y,y+.661,.078,iron)
  for(let i=1;i<8;i++){
    const k=x+w*(i/8-.5)
    f.block(f.detail,k-.022,k+.022,y,y+.661,.077,.124,vein)
  }
  f.block(f.detail,x-w/2,x+w/2,y+.313,y+.352,.086,.135,vein)
}
function acanthus(f,x,y,d,w=.8){
  f.block(f.finish,x-w*.58,x+w*.58,y,y+.195,d-.21,d+.07,shell)
  for(let i=-1;i<=1;i++){
    const k=x+i*w*.34
    f.beam(f.detail,x+i*w*.2,y-.48,k,y,.116,d-.1,d+.095,vein)
    f.rosette(k,y-.112,i?w*.17:w*.193,d+.105,gold,7)
  }
}
function pier(f,x,urn){
  const w=.76
  f.block(f.finish,x-w*.5,x+w*.5,6.51,17.38,-.025,.203,rose)
  for(const [y,h,d] of [[6.5,.7,.289],[7.2,.087,.32],[7.32,.102,.284],[16.81,.121,.281]])
    f.block(f.finish,x-.45,x+.45,y,y+h,0,d,shell)
  acanthus(f,x,17.41,.276)
  if(urn){
    f.block(f.finish,x-.375,x+.375,19.65,21.31,-.23,.33,shell)
    vase(f,x,21.31,.05)
  }
}
function parapet(f,x,w,y,d,col){
  const a=x-w/2,b=x+w/2
  f.block(f.finish,a,b,y-.11,y,-.021,d+.12,blue)
  f.block(f.finish,a,b,y+.76,y+.88,d-.09,d+.08,edge)
  f.block(f.finish,a,b,y+.88,y+.942,d-.11,d+.1,col)
  for(const k of [a,b])f.block(f.finish,k-.09,k+.09,y,y+.8,-.012,d+.083,shell)
  const n=Math.floor(w/.246)
  for(let i=1;i<n;i++) {
    const k=a+i*w/n
    turn(f,f.detail,k,y,d,[[0,.087],[.09,.088],[.16,.045],[.29,.102],[.4,.093],
      [.62,.046],[.698,.08],[.76,.08]],col,6)
  }
}
// The attic ornament is a framed, tapering shield. A generic radial flower
// would give both palaces an invented star silhouette when seen from below.
function cartouche(f,x,y,d,s){
  const chain=[[-.03,-.83],[-.44,-.64],[-.58,-.34],[-.61,.26],[-.72,.47],
    [-.28,.512],[0,.676],[.28,.512],[.72,.47],[.61,.26],[.58,-.34],[.44,-.64],[-.03,-.83]]
  for(let i=1;i<chain.length;i++){
    const [a,b]=chain[i-1],[c,h]=chain[i]
    f.quad(f.finish,[x,y,d+.11],[x+a*s,y+b*s,d],[x+c*s,y+h*s,d],[x,y,d+.11],shell)
    f.beam(f.finish,x+a*s,y+b*s,x+c*s,y+h*s,.084*s,d-.05,d+.148,edge)
  }
  for(const sign of [-1,1]){
    for(let i=0;i<14;i++){
      const bend=t=>{
        const angle=t*.392
        const r=(.73-.039*t)*s
        return [x+sign*(.646*s+r*Math.sin(angle)),y+.112*s+r*Math.cos(angle)]
      }
      const [a,b]=bend(i),[c,h]=bend(i+1)
      f.beam(f.detail,a,b,c,h,.089*s,d-.09,d+.093,shell)
    }
    for(let i=0;i<8;i++){
      const k=x+sign*(.114+.041*i)*s,t=y+(-.443+.092*i)*s
      f.beam(f.detail,k,t,k+sign*.17*s,t+.18*s,.056*s,d+.088,d+.173,edge)
    }
    f.rosette(x+sign*s*.628,y-.349*s,.152*s,d+.114,edge,7)
  }
  f.rosette(x,y+.74*s,.274*s,d+.119,pale,6)
  f.rosette(x,y-.05*s,.214*s,d+.124,edge,6)
  swag(f,x,y-.627*s,1.52*s,d+.029,edge)
}
function allegory(f,x,y,sign) {
  f.block(f.finish,x-.38,x+.38,y,y+.09,-.45,.493,shell)
  turn(f,f.finish,x,y,.086,[[.09,.26],[.225,.309],[.689,.199],[.853,.226],
    [1.01,.167],[1.257,.207],[1.369,.098]],shell)
  turn(f,f.finish,x+.061*sign,y+1.317,.114,[[0,.087],[.088,.118],[.221,.133],[.303,0]],pale)
  for(const side of [-1,1]){
    f.beam(f.finish,x+.162*side,y+1.234,x+.267*side,y+.942,.143,.032,.18,pale)
    f.beam(f.finish,x+.267*side,y+.94,x+(side===sign?.361:0)*side,
      y+(side===sign?.801:1.168),.113,.153,.326,edge)
  }
  for(let i=-2;i<=2;i++)
    f.beam(f.detail,x+i*.096,y+.208,x+i*.068+sign*.097,y+.941,.051,.172,.31,edge)
}
function clock(f,x){
  const cy=24.98, disk=1.307
  f.block(f.finish,x-6.57,x+6.57,19.63,22.72,-1.62,.293,rose)
  f.block(f.finish,x-6.73,x+6.73,22.64,22.83,-1.69,.526,shell)
  for(const k of [-6.13,-2.16,2.16,6.13]){
    f.block(f.finish,x+k-.22,x+k+.22,19.65,22.81,.21,.49,shell)
    if(Math.abs(k)>3)vase(f,x+k,22.8,.26)
    else allegory(f,x+k,22.83,Math.sign(k))
  }
  f.block(f.finish,x-1.955,x+1.955,22.71,26.832,-2.19,.25,rose)
  f.panel(f.finish,x-1.765,x+1.765,22.855,26.741,.265,edge)
  for(const side of [-1,1]){
    const p=t=>[x+side*2.167*t,26.59+.825*(1-t)**2]
    for(let i=0;i<9;i++){
      const [a,b]=p(i/9),[c,h]=p((i+1)/9)
      f.quad(f.finish,[a,26.564,.247],[c,26.564,.247],[c,h,.247],[a,b,.247],rose)
      f.beam(f.finish,a,b,c,h,.234,-2.38,.531,blue)
      f.beam(f.detail,a,b+.127,c,h+.127,.094,-2.41,.587,edge)
    }
    f.rosette(x+side*.263,27.081,.283,.575,edge,8)
    f.block(f.finish,x+side*1.77-.069,x+side*1.77+.069,22.817,26.609,.208,.349,shell)
  }
  f.block(f.finish,x-.26,x+.26,27.25,27.54,-.58,.35,shell)
  vase(f,x,27.53,.077)
  const p=(a,r,d)=>[x+Math.sin(a)*r,cy+Math.cos(a)*r,d]
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24,b=(i+1)*Math.PI/24
    f.quad(f.finish,p(a,0,.373),p(a,disk,.373),p(b,disk,.373),p(b,0,.373),iron)
    f.quad(f.finish,p(a,disk,.376),p(a,disk+.114,.532),p(b,disk+.114,.532),p(b,disk,.376),gold)
    f.quad(f.finish,p(a,disk+.114,.532),p(a,disk+.16,.261),p(b,disk+.16,.261),p(b,disk+.114,.532),shell)
    if(!(i%4)){
      const [x0,y0]=p(a,.977,0),[x1,y1]=p(a,1.193,0)
      f.beam(f.finish,x0,y0,x1,y1,.072,.367,.467,gold)
    }
  }
  for(const [a,r] of [[.88,.839],[-1.064,1.128]]){
    const [u,v]=p(a,r,0)
    f.beam(f.finish,x,cy,u,v,.078,.405,.557,gold)
  }
  f.rosette(x,cy,.174,.558,gold)
  swag(f,x,cy-1.203,1.98,.431,gold)
}

// In the elevation drawing the masonry edges are at x=20 and x=1212.
// The left-hand return is measured independently from the floor plan.
const south=[77,140,237,295,352,411,474,541,608,673,743,803,861,921,978,1077,1142]
const west=[82,130,188,242,294,349,404,455,533,618,673,732,786,844,901,958,1017]
const NEVA=interval(23,i=>i+.69)
const COURT=[.069,.183,.327,.5,.673,.817,.931]
const MARBLE=[
  [5,3,'river',NEVA.map(x=>x/23.38)],
  [3,1,'west',west.map(x=>1-(x-12)/1074).reverse()],
  [1,0,'street',south.map(x=>(x-20)/1192)],
  [0,11,'south-end',[.088,.241,.439,.578,.72,.879]],
  [11,9,'south-court',[.087,.232,.389,.545,.704,.887]],
  [9,7,'clock',COURT],
  [7,6,'north-court',[.093,.218,.348,.477,.612,.744,.874]],
  [6,5,'north-end',[.12,.356,.598,.783]],
]
function marble(f,{aspect,lines}){
  const axes=lines.map(k=>k*f.L),n=axes.length,center=axes[n>>1],court=aspect==='clock'
  const outer=aspect==='river'||aspect==='street',end=aspect.endsWith('-end')
  const inner=aspect.endsWith('-court'),top=f.H,ordinary=f.wall.clone()
  const mainAxis=court||outer, middleIndex=(n-1)/2
  // Panel joints in the ground floor are interrupted by the openings, not
  // drawn over them. Basement grilles alternate with the granite socle.
  f.wall.copy(granite)
  axes.forEach((x,i)=>{
    const a=i?middle(axes[i-1],x):0,b=i+1<n?middle(x,axes[i+1]):f.L
    const entrance=court&&i===3,nearGate=court&&Math.abs(i-3)<=1
    const passage=aspect==='south-court'&&i===n-1
    const head=passage?4.988:nearGate?5.305:5.05, base=entrance||passage?0:court||inner?1.294:2.174
    const {l,h}=bay(f,axes,i,-.102,6.53,{width:passage?2.996:nearGate?2.32:1.75,
      door:entrance||passage,top:head,bottom:base,arch:passage?1.31:nearGate?1.13:0,
      recess:passage?1.427:entrance?.634:.387,sash:ash,trim:shell,rows:3})
    for(const [l0,h0] of [[a,l],[h,b]])grit(f,l0,h0,0,6.44,.018,joint)
    grit(f,l,h,head+.11,6.44,.018,joint)
    if(!nearGate&&!passage)cap(f,x,head+.083,2.117,.18,blue)
    if(!entrance&&!passage){
      f.band(-.12,1.197,.038,plinth,a,b)
      if(!inner&&!court)basement(f,x,.29,1.36)
    }else{
      for(const [s,t] of [[a,l],[h,b]])f.band(-.12,1.197,.038,plinth,s,t)
      if(entrance){
        cap(f,x,5.47,3.151,.49)
        f.block(f.finish,x-1.49,x+1.49,5.665,6.276,-.01,.36,pale)
        for(const k of [-1.46,1.46]){
          f.block(f.finish,x+k-.129,x+k+.129,.06,4.223,0,.248,shell)
          f.beam(f.finish,x+k,4.83,x+k,5.52,.244,.056,.344,blue)
        }
      }
    }
    if(nearGate&&!entrance)for(const k of [-1.68,1.68]){
      f.block(f.detail,x+k-.056,x+k+.056,5.18,5.29,0,.462,bronze)
      turn(f,f.detail,x+k,4.842,.381,[[0,0],[.104,.166],[.231,.161],[.341,.069]],milk)
    }
  })
  f.wall.copy(ordinary)
  axes.forEach((x,i)=>{
    const front=court&&Math.abs(i-3)<=1
    const main=mainAxis&&i===middleIndex
    const arch=main?1.34:front?.962:0,w=main?2.707:front?2.073:1.693
    const hi=main?13.426:front?12.327:11.534
    bay(f,axes,i,6.53,13.89,{bottom:main||front?7.04:7.827,top:hi,width:w,
      arch,trim:shell,sash:front?oak:ash,recess:.351,rows:front||main?4:3})
    if(arch)bowed(f,x,hi-.039,w+.411,.538,.31,shell)
    else {
      cap(f,x,11.947,2.143,.317)
      f.block(f.finish,x-.917,x+.917,11.618,11.947,0,.081,rose)
    }
    if(!main){
      f.block(f.finish,x-.894,x+.894,12.518,13.567,-.01,.064,vein)
      f.block(f.finish,x-.838,x+.838,12.589,13.51,.062,.105,blue)
      if(front)f.rosette(x,13.03,.453,.137,shell)
      else swag(f,x,13.246,1.292,.135,shell)
    }
    bay(f,axes,i,13.89,top,{bottom:14.44,top:16.822,width:1.687,
      rows:2,trim:shell,sash:ash,recess:.328})
  })
  f.band(6.245,.23,.287,vein)
  f.band(6.462,.151,.428,shell)
  f.band(6.613,.134,.364,rose)
  f.band(6.747,.471,.111,blue);f.band(7.197,.136,.207,edge)
  f.band(17.583,.288,.412,blue);f.band(17.856,.158,.355,rose)
  f.band(18.007,.573,.276,vein);f.band(18.571,.257,.368,shell)
  f.cornice(top,1.237)
  f.block(f.finish,0,f.L,top+.011,21.16,-.677,.199,rose)
  f.band(21.118,.113,.291,vein)
  const columns=court?[2,3,4,5]:end?(n===6?[2,3,4,5]:[1,2,3]):[]
  const ax=i=>i===0?.518:i===n?f.L-.518:middle(axes[i-1],axes[i])
  for(let i=0;i<=n;i++){
    const x=ax(i)
    if(columns.includes(i)){
      f.column(x,6.79,17.625,.541,.212,rose)
      acanthus(f,x,17.258,.796,.764)
      f.block(f.finish,x-.864,x+.864,17.62,19.71,0,.684,blue)
      cap(f,x,19.492,1.946,1.094)
    }else if(!inner&&(!court||i===0||i===n)){
      pier(f,x,(!outer||Math.abs(i-n/2)>1.5)&&!court)
    }
  }
  if(outer) {
    const w=axes[middleIndex+1]-axes[middleIndex-1]+3.71
    parapet(f,center,w,6.64,1.227,gold)
    for(const offset of [-.446,-.187,.187,.446]){
      const x=center+offset*w
      f.beam(f.finish,x,5.126,x+.016,6.579,.412,-.035,.662,vein)
      f.block(f.finish,x-.269,x+.269,6.06,6.565,.046,1.198,shell)
      f.rosette(x,5.991,.269,.682,shell)
    }
    f.block(f.finish,center-w/2,center+w/2,21.038,22.26,-.596,.265,rose)
    f.block(f.finish,center-w/2-.124,center+w/2+.124,22.25,22.365,-.644,.313,shell)
    cartouche(f,center,22.237,.401,1.424)
    if(aspect==='street')for(const q of [24,43,169,194,1036,1061,1178,1203]){
      const x=(q-20)/1192*f.L
      if(!interval(n+1,ax).some(k=>Math.abs(k-x)<.91)&&x>.41&&x<f.L-.41)pier(f,x,true)
    }
  }
  if(court||end){
    for(let i=1;i<columns.length;i++){
      const a=ax(columns[i-1])+.636,b=ax(columns[i])-.636
      parapet(f,middle(a,b),b-a,6.751,.482,gold)
    }
  }
  if(outer||court){
    const div=court?[2,5]:[4,middleIndex-1,middleIndex+2,n-4]
    for(const i of div){
      const x=ax(i)-.512
      f.block(f.finish,x-.079,x+.079,.12,18.935,.226,.389,green)
      for(let y=.8;y<18.6;y+=3.01)
        f.block(f.detail,x-.106,x+.106,y,y+.054,-.032,.408,ash)
      f.beam(f.finish,x,18.773,x+.389,19.637,.159,.312,.619,green)
    }
  }
  if(court)clock(f,center)
}

// Accents measured on the near-frontal Neva photo rather than regularising
// the whole frontage to 23 equal cells. The centre has wider flanking bays.
const NOVO=[58,90,121,153,186,214,244,273,300,333,374,407,439,478,508,536,563,592,620,651,680,709,741]
const lead=C('#71747a'),darkStone=C('#8e8982'),shadow=C('#938d81')
function support(f,x,y,d,sign){
  // A simplified three-dimensional support under the attic, not a scan of
  // sculptor Jensen's individual figures. Hip and arm angles alternate.
  f.block(f.finish,x-.48,x+.48,y,y+.26,0,d+.44,edge)
  turn(f,f.finish,x,y,d,[[.25,.354],[.4,.327],[1.428,.278],[1.94,.368],
    [2.192,.234],[2.67,.33],[2.736,.118]],shell)
  const k=x+.106*sign
  turn(f,f.finish,k,y+2.67,d,[[.005,.111],[.182,.261],[.453,.251],[.563,.12],[.57,0]],pale)
  for(const s of [-1,1]){
    const p=s===sign
    f.beam(f.finish,x+s*.255,y+2.61,x+s*.43,y+(p?3.04:2.08),.185,d-.094,d+.146,edge)
    f.beam(f.finish,x+s*.43,y+(p?3.04:2.08),x+s*.288,y+(p?3.324:1.88),.163,d-.075,d+.137,pale)
  }
  for(const s of [-1,0,1])f.beam(f.detail,x+s*.245,y+.331,x+s*.113+.072*sign,
    y+1.972,.101,d+.139,d+.332,edge)
  f.block(f.finish,x-.365,x+.365,y+3.238,y+3.354,0,d+.348,shell)
  cap(f,x,y+3.347,1.055,d+.541)
}
function awning(f,x,w) {
  // A three-gabled metal porte-cochère, with an open, walkable underside.
  const a=x-1.5*w,d=3.878,y=5.44,h=y+1.008
  for(let i=0;i<3;i++){
    const l=a+i*w,r=l+w,peak=(l+r)/2
    for(const k of [l,r]){
      f.quad(f.finish,[k,y,.041],[peak,h,.041],[peak,h,d],[k,y,d],iron)
      f.beam(f.finish,k,y,peak,h,.193,d-.224,d+.079,bronze)
      f.beam(f.detail,k,y+.126,peak,h+.126,.062,d-.272,d+.128,lead)
      for(let j=1;j<9;j++){
        const s=k+(peak-k)*j/9,v=y+(h-y)*j/9
        f.block(f.detail,s-.021,s+.021,v-.04,v+.047,.054,d-.073,bronze)
      }
    }
    for(const q of [-1,1]) {
      const t=peak+q*w*.5
      f.beam(f.finish,t,y-.81,t-q*w*.283,y+.54,.079,d-.479,d-.358,bronze)
      for(let j=1;j<5;j++)f.rosette(t-q*j*w*.045,y-.419+j*.189,.126+j*.021,d-.319,bronze,5)
    }
  }
  for(let i=0;i<=3;i++){
    const k=a+i*w,p=d-.412
    f.column(k,.053,y,.109,p,bronze)
    f.block(f.finish,k-.115,k+.115,y-.16,y+.11,.017,d,bronze)
    f.block(f.finish,k-.146,k+.146,.098,.518,p-.151,p+.151,bronze)
    for(const t of [1.01,4.384,5.02])turn(f,f.detail,k,t,p,[[0,.127],[.068,.137],[.084,.108]],gold)
    if(i===1||i===2){
      const offset=k+(i===1?.46:-.46)
      f.beam(f.finish,k,3.717,offset,4.273,.055,p-.044,p+.04,bronze)
      turn(f,f.finish,offset,3.419,p,[[0,.045],[.172,.178],[.507,.239],
        [.619,.149],[.689,.033]],gold,6)
      turn(f,f.finish,offset,3.893,p,[[0,.274],[.183,.149],[.278,.071],[.443,0]],bronze,6)
    }
  }
}
function novo(f){
  const axes=NOVO.map(q=>(q-35)*f.L/724), upper=f.H
  const p=i=>middle(axes[i-1],axes[i])
  axes.forEach((x,i)=>{
    const main=i>=10&&i<=12,side=i>=1&&i<=3||i>=19&&i<=21
    const projection=main||side,principal=[2,11,20].includes(i),entry=i===11
    const a=i?p(i):0,b=i===22?f.L:p(i+1)
    const w=main?2.387:1.811,top=main?5.462:4.996
    const {l,h}=bay(f,axes,i,-.102,7.17,{width:w,bottom:main?.568:2.376,
      top,door:entry,arch:main?1.128:0,sash:ash,trim:pale,recess:projection?.56:.35,rows:2})
    for(const [left,right] of [[a,l-.133],[h+.133,b]]){
      f.block(f.finish,left,right,-.087,6.949,-.051,projection?.233:.045,shell)
      grit(f,left,right,0,6.94,projection?.249:.062,shadow)
    }
    if(!main){
      f.band(-.091,1.72,.044,darkStone,a,b)
      basement(f,x,.323,1.469)
      f.block(f.finish,x-.957,x+.957,5.431,6.664,.017,.106,vein)
      f.block(f.finish,x-.902,x+.902,5.491,6.609,.088,.132,shell)
      for(const q of [-1,0,1])f.rosette(x+q*.494,6.033,q?.264:.406,.172,edge,8)
      cap(f,x,5.122,2.079,.315)
    }else{
      bowed(f,x,5.089,3.354,.858,.459,pale)
      for(const k of [l-.194,h+.194])f.block(f.finish,k-.144,k+.144,.32,4.311,0,.382,edge)
      if(entry){
        f.block(f.finish,x-.489,x+.489,4.006,4.599,.064,.186,bronze)
        f.rosette(x,4.37,.381,.221,bronze)
      }
    }
    if(i){
      f.block(f.finish,a-.272,a+.272,.123,7.112,0,.36,edge)
      f.block(f.finish,a-.172,a+.172,.722,6.623,.277,.407,shell)
      f.rosette(a,4.064,.375,.441,edge)
    }
    const tall=entry?13.16:12.518
    bay(f,axes,i,7.17,14.084,{bottom:projection||i===9||i===13?7.443:8.376,top:tall,
      width:entry?2.48:1.898,arch:entry?1.218:.947,sash:ash,trim:pale,rows:3,recess:.419})
    if(principal){
      bowed(f,x,tall-.022,3.202,.944,.528,pale)
      f.rosette(x,tall+.37,.612,.58,shell)
      swag(f,x,tall+.823,1.77,.573,edge)
    }else if(projection||i===9||i===13)f.pediment(x,12.737,2.924,.879,pale)
    else bowed(f,x,12.543,2.931,.734,.422,edge)
    if(projection||i===9||i===13)f.balcony(x,7.51,w+.21)
    if(!entry)bay(f,axes,i,14.084,upper,{bottom:15.524,top:17.924,width:1.465,
      trim:edge,sash:ash,rows:2,recess:.38})
    else{
      f.panel(f.body,a,b,14.084,upper,0,f.wall)
      f.block(f.finish,a+.067,b-.067,14.908,19.36,0,.192,shell)
      cartouche(f,x,17.218,.218,1.441)
      bowed(f,x,18.425,b-a+.228,1.354,.907,edge)
      for(let q=-1;q<=1;q++)f.rosette(x+q*.849,15.46,.354,.24,edge)
    }
    if(i){
      if([1,2,3,4,9,10,11,12,13,14,19,20,21,22].includes(i)){
        f.column(a,7.214,14.085,.408,.411,pale)
        acanthus(f,a,13.69,.874,.703)
      }else{
        f.block(f.finish,a-.298,a+.298,7.229,13.97,0,.192,edge)
        for(let q=-2;q<=2;q++)f.block(f.detail,a+q*.101-.021,a+q*.101+.021,
          7.923,13.218,.182,.215,shell)
        acanthus(f,a,13.39,.197,.628)
      }
      if([1,4,10,11,12,13,19,22].includes(i))support(f,a,14.858,.64,i%2?1:-1)
      else{
        f.block(f.finish,a-.216,a+.216,14.735,18.528,0,.194,edge)
        f.rosette(a,18.082,.27,.249,shell)
      }
    }
  })
  for(const [y,h,d,col] of [[6.786,.148,.489,shadow],[6.922,.304,.603,pale],
    [7.221,.105,.718,edge],[13.967,.318,.614,shell],[14.238,.136,.768,pale],
    [14.374,.321,.387,shell],[14.686,.093,.667,edge]])f.band(y,h,d,col)
  f.cornice(upper,1.374)
  for(const [lo,hi] of [[1,4],[10,13],[19,22]]){
    const center=middle(p(lo),p(hi)),width=p(hi)-p(lo)
    const rise=lo===10?1.862:1.46,base=lo===10?21.682:20.048
    f.block(f.finish,p(lo)-.381,p(hi)+.381,upper-.22,base,-.32,.316,shell)
    f.pediment(center,base,width+1.406,rise,pale)
    f.rosette(center,base+rise*.393,rise*.358,.389,edge,12)
    for(const q of [-1,1])for(let i=1;i<=3;i++){
      const x=center+q*i*width*.104
      f.rosette(x,base+.676-i*.114,.601-i*.112,.353,pale,7)
    }
    for(const i of [lo,hi])cap(f,p(i),upper-.176,1.36,1.142)
  }
  for(const [lo,hi] of [[4,9],[14,19]]){
    const a=p(lo),b=p(hi)
    parapet(f,(a+b)/2,b-a,upper+.011,.074,shell)
  }
  awning(f,axes[11],(axes[12]-axes[10])/2)
}

export function addNeva(register){
  register('r969622',19.65,3,'#b7b8b8','Мраморный дворец',
    MARBLE.map(([l,r,aspect,lines])=>[l,r,marble,{aspect,lines}]),'#77736d')
  register('r17343294',19.54,3,'#dad3c6','Ново-Михайловский дворец',[[17,15,novo]],'#82888d')
}
