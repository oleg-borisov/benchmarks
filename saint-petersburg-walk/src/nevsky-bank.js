import { C } from './cityMasonry.js'
import { bankId, bankPlan, bankHeights, centre, length } from './bank-plan.js'

// The two straight wings and the bend share ONE station chain. Keeping all
// bays together also means short rusticated blocks are not separate draws.
const {second,balcony,upper,eaves:H,dormer,ridge}=bankHeights
const ash=C('#a6a296'),lime=C('#c7bfa9'),stone=C('#a09a89'),granite=C('#71665b')
const iron=C('#373735'),bronze=C('#6f593d'),lintel=C('#d9cdb6'),sash=C('#5a4336')
const patina=C('#5d696f'),tin=C('#78838a'),rear=C('#73695c'),shadow=C('#504b44')
const repeat=(n,fn)=>{for(let i=0;i<n;i++)fn(i)}
const spans=(a,b,n,fn)=>repeat(n,i=>{
  const w=(b-a)/n
  fn(a+w*i,a+w*(i+1),a+w*(i+.5),i)
})
const W=centre-8.57,E=centre+8.57
const upperWings=[
  [0,9.24,3,'peak'],[9.24,14.61,1,'bay'],[14.61,W,4,'flat'],
  [E,51.58,3,'flat'],[51.58,56.9,1,'bay'],[56.9,length,3,'peak'],
]
const bend=(a,b,fn)=>{
  const cuts=[a]
  const lo=centre-7.15,hi=centre+7.15
  for(let i=0;i<=24;i++){
    const s=lo+(hi-lo)*i/24
    if(s>a+.001&&s<b-.001)cuts.push(s)
  }
  cuts.push(b)
  for(let i=1;i<cuts.length;i++)fn(cuts[i-1],cuts[i])
}
function belt(f,a,b,y,h,d,col,back=-.069){
  bend(a,b,(l,r)=>{
    f.panel(f.finish,l,r,y,y+h,d,col)
    f.quad(f.finish,[l,y,back],[r,y,back],[r,y,d],[l,y,d],col)
    f.quad(f.finish,[l,y+h,d],[r,y+h,d],[r,y+h,back],[l,y+h,back],col)
  })
  for(const x of [a,b])f.quad(f.finish,[x,y,back],[x,y,d],[x,y+h,d],[x,y+h,back],col)
}

// Deep stone joints, staggered as ashlar. The sides of the courses are real
// bevels; no horizontal lines are drawn over the glazing.
function mason(f,a,b,y0,y1){
  if(b-a<.08)return
  const n=Math.max(1,Math.round((y1-y0)/.485)),h=(y1-y0)/n
  repeat(n,i=>{
    const y=y0+i*h
    const brick=(l,r)=>{
      if(r-l<.07)return
      const color=stone.clone().multiplyScalar(.89+.11*((Math.round(l*101)+i*13)%7)/6)
      f.panel(f.body,l+.012,r-.012,y+.027,y+h-.017,.078,color)
      f.quad(f.detail,[l,y+.005,.004],[r,y+.005,.004],[r-.012,y+.027,.078],[l+.012,y+.027,.078],granite)
      f.quad(f.detail,[l+.012,y+h-.017,.078],[r-.012,y+h-.017,.078],[r,y+h,.002],[l,y+h,.002],lime)
      for(const [x,s] of [[l,1],[r,-1]])f.quad(f.detail,[x,y,.002],[x+s*.012,y+.027,.078],
        [x+s*.012,y+h-.017,.078],[x,y+h,.002],ash)
    }
    if(b-a>1.3&&i%2){brick(a,(a+b)/2);brick((a+b)/2,b)}
    else brick(a,b)
  })
}

// Profiled solids, never photographs. The two masks, the four high figures
// and their finials are silhouettes from the street views, not cast scans.
function turned(f,x,y,d,profile,color,n=12){
  const point=([h,w,t],i)=>{
    const a=2*Math.PI*i/n
    return [x+w*Math.cos(a),y+h,d+(t??w)*Math.sin(a)]
  }
  for(let j=1;j<profile.length;j++){
    const a=profile[j-1],b=profile[j]
    repeat(n,i=>f.quad(f.detail,point(a,i),point(b,i),point(b,i+1),point(a,i+1),color))
  }
}

function mask(f,x,y){
  // Raised keystone with a projecting brow, winged cap and tucked chin.
  const darkStone=C('#817563')
  turned(f,x,y,.272,[[0,.013,.024],[.051,.105,.119],[.199,.189,.147],
    [.329,.159,.124],[.481,.171,.171],[.545,.025,.022]],darkStone)
  for(const s of [-1,1]){
    f.beam(f.detail,x,y+.303,x+s*.132,y+.34,.031,.363,.451,stone)
    f.beam(f.detail,x+s*.051,y+.256,x+s*.106,y+.263,.018,.38,.424,shadow)
    f.beam(f.detail,x+s*.094,y+.346,x+s*.348,y+.481,.117,.245,.411,darkStone)
    for(let i=0;i<4;i++){
      const u=x+s*(.119+i*.053)
      f.beam(f.detail,u,y+.369+i*.036,u+s*.118,y+.339+i*.016,.038,.318,.455,stone)
    }
  }
  f.quad(f.detail,[x-.051,y+.192,.41],[x,y+.152,.508],[x+.051,y+.192,.41],[x,y+.352,.429],stone)
  f.beam(f.detail,x-.061,y+.116,x+.061,y+.116,.025,.38,.431,granite)
  f.block(f.detail,x-.256,x+.256,y+.365,y+.405,.197,.457,ash)
}

function finial(f,x){
  // Each end of the curved attic has two small draped supporters, then
  // a stepped stone post and a metal vase with an overhanging lip.
  f.band(H,2.733,.521,stone,x-.493,x+.493)
  for(const [h,hh,w,d] of [[.11,.272,.631,.858],[2.46,.267,.536,.733],
    [2.713,.13,.723,.832],[2.841,.312,.433,.612],[3.152,.129,.47,.649]])
    f.band(H+h,hh,d,ash,x-w,x+w)
  for(const s of [-1,1]){
    const u=x+s*.226
    turned(f,u,H+.32,.606,[[0,.175,.184],[.024,.216,.239],[.656,.18,.184],
      [1.01,.209,.191],[1.23,.154,.133],[1.42,.198,.155],[1.602,.192,.13],
      [1.632,.078,.068],[1.71,.077,.081],[1.757,.126,.133],[1.939,.123,.129],
      [1.982,.079,.081],[2.043,.001]],lintel)
    for(const delta of [-.117,-.056,.012,.087])
      f.beam(f.detail,u+delta,H+.394,u+delta*.73,H+1.414,.027,.686,.797,lime)
    f.beam(f.detail,u+s*.112,H+1.871,u+s*.311,H+2.146,.107,.52,.684,lintel)
    f.beam(f.detail,u+s*.311,H+2.146,u+s*.078,H+2.494,.106,.54,.709,lintel)
  }
  turned(f,x,H+3.276,.248,[[0,.213],[.086,.223],[.11,.157],[.179,.139],
    [.246,.198],[.403,.181],[.659,.113],[.733,.229],[.778,.248],[.8,0]],granite,16)
}

function archBlocks(f,x,y,r){
  const pt=(i,rr,d)=>[x+rr*Math.cos(i*Math.PI/11),y+rr*Math.sin(i*Math.PI/11),d]
  repeat(11,i=>{
    const outer=r+(i===5?.751:.518),d=i===5?.28:.186
    const a=pt(i+.024,r+.051,d),b=pt(i+.024,outer,d),c=pt(i+.976,outer,d),e=pt(i+.976,r+.051,d)
    f.quad(f.finish,a,b,c,e,i===5?lime:stone)
    for(const [l,h] of [[a,b],[b,c],[c,e],[e,a]])
      f.quad(f.detail,l,h,[h[0],h[1],0],[l[0],l[1],0],ash)
  })
}

// Storey one and two share the same opening, including a dark room several
// metres behind the glass. Reflections, joinery and back wall have parallax.
function shop(f,a,b,w,n,oak=false){
  const cx=(a+b)/2
  const {l,h}=f.opening(a,b,-.12,second,{bottom:.79,top:8.03,width:w,rows:1,
    bars:1,special:true,recess:.421,trim:stone})
  for(const [x0,x1] of [[a,l],[h,b]]){
    f.block(f.finish,x0,x1,-.12,.87,-.08,.16,granite)
    if(x1-x0>1.21)mason(f,x0+.02,x1-.02,.88,7.99)
  }
  f.band(-.12,.791,.115,granite,l,h)
  const back=-2.74
  f.panel(f.finish,l,h,.69,8.094,back,shadow)
  for(const x of [l,h])f.quad(f.finish,[x,.701,back],[x,.701,-.421],[x,8.11,-.421],[x,8.11,back],rear)
  for(const y of [.84,4.59,8.06])f.block(f.finish,l,h,y-.16,y,back,-.42,granite)
  f.block(f.finish,l,h,4.21,4.81,-.42,-.141,oak?bronze:ash)
  f.block(f.detail,l,h,4.212,4.268,-.142,-.087,iron)
  f.block(f.detail,l,h,4.739,4.814,-.142,-.073,bronze)
  for(const y of [3.58,5.374,7.426])f.block(f.finish,l,h,y-.035,y+.035,-.425,-.334,bronze)
  // Vertical blinds remain several decimetres behind the shopfront. Their
  // upper and lower rails actually touch them, even at grazing angles.
  if(w>2.18){
    const tint=oak?ash:C('#89918a')
    const y=oak?5.03:.903,top=oak?7.928:4.052,d=-1.372
    for(const j of [y,top])f.block(f.finish,l,h,j-.051,j+.043,d-.223,d+.066,granite)
    spans(l,h,Math.floor(w/.163),(a,b,_,i)=>{
      if(i%11===5)return
      f.quad(f.detail,[a,y,d-.102],[b-.017,y,d],[b-.017,top,d],[a,top,d-.102],tint)
    })
  }
  for(let j=1;j<n;j++){
    const x=l+(h-l)*j/n
    f.block(f.finish,x-.032,x+.032,.809,8.022,-.426,-.318,bronze)
  }
  for(const x of [l+.254,h-.254]){
    f.block(f.detail,x-.031,x+.031,4.736,8.023,-.396,-.287,bronze)
    f.block(f.detail,x-.046,x+.046,4.88,5.141,-.327,-.245,lime)
  }
  // Light apertures high on the display-room ceiling.
  for(const x of [cx-.212*w,cx+.212*w]){
    f.block(f.bulbs,x-.155,x+.155,3.956,4.01,-1.43,-1.09,lime)
  }
}

function narrow(f,a,b,w,entry=false){
  const x=(a+b)/2,spring=2.448
  const {l,h}=f.opening(a,b,-.12,4.89,{door:entry,bottom:.84,top:spring+w*.5,
    width:w,arch:w*.5,rows:1,bars:1,recess:.551,trim:granite,sash})
  const {l:p,h:q}=f.opening(a,b,4.89,second,{bottom:5.54,top:8.035,width:w,
    bars:2,rows:2,trim:stone,sash})
  for(const [x0,x1] of [[a,l-.09],[h+.09,b]]){
    f.band(-.12,.912,.167,granite,x0,x1)
    mason(f,x0,x1,.79,spring)
  }
  for(const [x0,x1] of [[a,l-.59],[h+.59,b]])mason(f,x0,x1,spring,4.571)
  for(const [x0,x1] of [[a,p-.107],[q+.107,b]])mason(f,x0,x1,5.24,8.769)
  mason(f,a,b,4.571,5.24)
  archBlocks(f,x,spring,w*.5)
  mason(f,l-.581,h+.581,spring+w*.5+.811,4.571)
  if(Math.abs(x-centre)>1)mask(f,x,spring+w*.5+.107)
  else{
    f.band(8.119,.651,.151,stone,x-.752,x+.752)
    mask(f,x,8.166)
  }
  f.band(5.343,.124,.189,stone,p-.278,q+.278)
  if(entry){
    for(const d of [-1,1]){
      const u=x+d*w*.25
      f.panel(f.lights,u-w*.187,u+w*.187,.448,2.351,-.473,shadow)
      f.block(f.detail,u-.024,u+.024,.72,1.514,-.47,-.286,bronze)
    }
  }
}

function gate(f,a,b){
  const x=(a+b)/2
  const {l,h}=f.opening(a,b,-.12,5.058,{bottom:-.04,top:4.34,width:3.13,
    arch:1.393,rows:1,bars:1,recess:1.262,trim:stone})
  f.opening(a,b,5.058,second,{bottom:5.55,top:8.028,width:3.03,bars:5,rows:2,trim:ash,sash:bronze})
  archBlocks(f,x,2.97,(h-l)/2)
  f.panel(f.finish,l,h,-.112,2.942,-1.195,iron)
  spans(l,h,19,(l,r,s)=>{
    const top=2.94+1.385*Math.sqrt(Math.max(0,1-((s-x)/1.58)**2))
    f.block(f.detail,s-.022,s+.022,0,top,-1.17,-1.056,shadow)
    f.rosette(s,2.302,.083,-1.076,bronze,5)
  })
  for(const y of [.12,2.09,2.503])f.block(f.finish,l,h,y,y+.092,-1.204,-1.032,iron)
}

function base(f){
  // Read along the Nevsky chain first, then the short centre door and the
  // Admiralteysky bays, finishing with the dark double gate by the neighbour.
  f.wall.copy(ash)
  for(const [a,b,w,n] of [[0,3.65,1.15,2],[3.65,6.712,2.22,3],[6.712,9.24,1.19,2],
    [14.61,17.465,1.37,2],[17.465,22.968,4.49,6],[22.968,W,1.37,2],
    [W,31.77,3.96,5],[36.58,E,3.96,5],[E,51.58,5.32,7],[56.9,61.175,3.09,5]]){
    shop(f,a,b,w,n,a<9.24)
  }
  narrow(f,9.24,14.61,1.61)
  narrow(f,31.77,36.58,1.61,true)
  narrow(f,51.58,56.9,1.41,true)
  gate(f,61.175,length)
  for(const x of [W+.596,E-.596]){
    f.block(f.finish,x-.295,x+.295,2.94,5.22,.023,.203,stone)
    f.rosette(x,4.13,.37,.242,bronze,9)
    f.block(f.detail,x-.043,x+.043,3.169,5.017,.201,.292,bronze)
  }
  for(const [y,h,d] of [[8.513,.093,.132],[8.839,.143,.223],[8.996,.102,.318]])
    belt(f,0,length,y,h,d,stone)
  for(const x of [.232,9.156,14.72,W-.092,E+.092,51.51,57.03,length-.132]){
    f.block(f.detail,x-.069,x+.069,.261,H-.13,.093,.267,patina)
    f.block(f.detail,x-.081,x+.081,.152,.298,.092,.331,patina)
    for(const y of [.843,4.31,7.69,11.44,14.65,17.89,21.08])
      f.block(f.detail,x-.091,x+.091,y,y+.061,.067,.312,iron)
  }
}

function scroll(f,x,y,d){
  for(const sign of [-1,1]){
    const p=(i,w)=>{
      const r=.178-.0092*i+w,a=i*.652
      return [x+sign*(.306-r*Math.sin(a)),y-.195+r*Math.cos(a),d+i*.003]
    }
    repeat(15,i=>f.quad(f.detail,p(i,-.024),p(i,.024),p(i+1,.024),p(i+1,-.024),i%4?lime:ash))
  }
}

function corbel(f,x,d){
  const points=[[balcony-1.566,.301],[balcony-1.321,.412],[balcony-.889,d*.79],
    [balcony-.713,d*.81],[balcony-.582,d*.965],[balcony-.491,d*.965],[balcony-.251,d]]
  const l=x-.231,r=x+.231
  for(let i=1;i<points.length;i++){
    const [y0,d0]=points[i-1],[y1,d1]=points[i]
    f.quad(f.finish,[l,y0,d0],[r,y0,d0],[r,y1,d1],[l,y1,d1],i%2?lime:ash)
    for(const u of [l,r])f.quad(f.finish,[u,y0,.012],[u,y0,d0],[u,y1,d1],[u,y1,.012],ash)
  }
}

function balusters(f,a,b,d){
  const n=Math.max(3,Math.floor((b-a)/.267))
  f.block(f.finish,a,b,balcony+.023,balcony+.145,d-.198,d,ash)
  f.block(f.finish,a,b,balcony+.839,balcony+.959,d-.243,d+.03,lime)
  spans(a,b,n,(_l,_r,x)=>{
    for(const [y,h,w] of [[.132,.19,.082],[.322,.129,.062],[.451,.235,.039],[.686,.174,.071]])
      f.block(f.detail,x-w,x+w,balcony+y,balcony+y+h,d-.134,d-.065+w*.69,lime)
  })
}

function segmentHead(f,x,y,w){
  const rise=t=>y+.356*(1-((t-x)/w)**2)
  spans(x-w,x+w,12,(l,r)=>{
    f.beam(f.finish,l,rise(l),r,rise(r),.139,-.04,.332,lime)
    f.beam(f.detail,l,rise(l)+.126,r,rise(r)+.126,.057,-.04,.375,ash)
  })
  f.rosette(x,y+.117,.17,.148,stone,9)
}

function wing(f,a,b,n,kind){
  const bay=kind==='bay',peak=kind==='peak'
  spans(a,b,n,(l,r,x,i)=>{
    const w=bay?1.724:1.384
    const {l:p,h:q}=f.opening(l,r,second,balcony,{width:w,bottom:9.439,top:12.33,trim:stone,rows:3,sash})
    for(const [c,k] of [[l,p-.104],[q+.104,r]])mason(f,c,k,9.151,13.47)
    f.wall.copy(lime)
    f.opening(l,r,balcony,upper,{width:w,bottom:14.975,top:17.591,head:peak?'peak':bay?false:'cap',trim:stone,rows:3,sash})
    if(!bay){
      f.opening(l,r,upper,H,{width:w-.04,bottom:18.995,top:21.012,trim:ash,rows:2,sash})
      balusters(f,x-.64,x+.64,.244)
      if(peak){
        if(i)f.block(f.finish,l-.336,l+.336,14.982,21.34,-.037,.13,lime)
        scroll(f,l,21.389,.167)
      }
    }else{
      segmentHead(f,x,17.736,1.083)
      // Broad central light flanked by narrower panes.
      f.opening(l,r,upper,H,{width:3.05,bottom:18.994,top:21.011,bars:1,rows:2,trim:ash,sash})
      for(const sign of [-1,1]){
        const v=x+sign*.689
        f.block(f.finish,v-.068,v+.068,18.994,21.017,-.33,-.194,sash)
        const u=x+sign*2.087
        f.block(f.finish,u-.337,u+.337,14.945,21.302,-.024,.326,lime)
        f.band(21.231,.154,.414,ash,u-.481,u+.481)
        scroll(f,u,21.333,.423)
        corbel(f,u,.958)
        f.band(balcony,.892,.958,ash,u-.35,u+.35)
      }
      f.band(balcony-.284,.289,1.077,lime,l,r)
      balusters(f,x-1.771,x+1.771,.93)
    }
    f.wall.copy(ash)
  })
}

function turn(f){
  const start=centre-7.15,end=centre+7.15
  const shafts=[W+.371,start]
  const edges=[W,...Array.from({length:4},(_,i)=>start+(i+1)*2.86),E]
  for(let i=0;i<5;i++){
    const x=start+(i+.5)*2.86
    const l=x-1.405,r=x+1.405
    const wall=(a,b)=>f.panel(f.body,a,b,second,H,0,lime)
    wall(edges[i],l);wall(r,edges[i+1])
    const {l:p,h:q}=f.opening(l,r,second,balcony,{width:1.32,bottom:9.429,top:12.276,trim:stone,sash})
    mason(f,edges[i],p-.117,9.164,13.54)
    mason(f,q+.117,edges[i+1],9.164,13.54)
    f.wall.copy(lime)
    f.opening(l,r,balcony,upper,{width:1.32,bottom:14.963,top:17.817,arch:.659,rows:2,trim:stone,sash})
    f.opening(l,r,upper,H,{width:1.362,bottom:18.938,top:20.949,rows:2,trim:stone,sash})
    f.rosette(x,21.728,.228,.521,stone,11)
    f.wall.copy(ash)
    shafts.push(start+(i+1)*2.86)
  }
  shafts.push(E-.371)
  belt(f,W,E,balcony-.253,.253,1.537,lime)
  belt(f,W,E,balcony-.313,.061,1.483,granite)
  for(const x of shafts){
    corbel(f,x,1.464)
    f.band(balcony,.911,1.001,stone,x-.403,x+.403)
    f.column(x,balcony+.956,21.362,.347,.248,lime,'ionic')
    scroll(f,x,21.326,.691)
  }
  for(const y of [.067,.86,1.017])belt(f,W,E,balcony+y,.052,1.427,iron,1.361)
  spans(W,E,99,(l,r,x,i)=>{
    f.block(f.detail,x-.017,x+.017,balcony+.051,balcony+1.044,1.349,1.406,iron)
    if(i%4===0){
      f.beam(f.detail,x-.168,balcony+.177,x+.168,balcony+.814,.023,1.36,1.427,iron)
      f.beam(f.detail,x+.168,balcony+.177,x-.168,balcony+.814,.023,1.36,1.427,iron)
    }
  })
  for(const x of [W,E])f.block(f.finish,x-.035,x+.035,balcony+.022,balcony+1.051,.16,1.45,iron)
  belt(f,W,E,21.358,.179,.704,lime)
  belt(f,W,E,21.535,.478,.501,stone)
}

function top(f){
  for(const [y,h,d,col] of [[13.416,.202,.171,stone],[13.609,.293,.277,lime],[13.903,.138,.468,ash],
    [14.874,.119,.201,lime],[18.258,.097,.097,ash],[21.21,.153,.174,ash],[21.937,.173,.389,lime],
    [22.11,.255,.327,ash],[22.364,.152,.595,stone],[22.516,.189,.766,lintel]])
    belt(f,0,length,y,h,d,col)
  spans(0,length,161,(l,r)=>f.block(f.detail,l+.086,r-.086,H-.606,H-.327,.306,.532,stone))
  const profile=[[H,.061],[H+.32,-.408],[H+2.041,-1.265],[dormer,-3.87],[ridge,-8.224],[H,-14.18]]
  for(let i=1;i<profile.length;i++){
    const [y0,d0]=profile[i-1],[y1,d1]=profile[i]
    bend(0,length,(l,r)=>f.quad(f.finish,[l,y0,d0],[r,y0,d0],[r,y1,d1],[l,y1,d1],patina))
    for(const x of [0,length])f.quad(f.finish,[x,H,d0],[x,H,d1],[x,y1,d1],[x,y0,d0],stone)
    if(i<=4)spans(0,length,98,(l,r,x)=>{
      f.quad(f.detail,[x-.02,y0+.02,d0+.026],[x+.02,y0+.02,d0+.026],
        [x+.02,y1+.02,d1+.026],[x-.02,y1+.02,d1+.026],tin)
    })
  }
  belt(f,W,E,H,1.814,.183,stone,-.331)
  belt(f,W,E,H+1.777,.124,.326,ash,-.279)
  for(const x of [W+.674,E-.674])finial(f,x)
  for(const [l,r,n,kind] of upperWings){
    f.band(H,.139,.374,stone,l,r)
    f.band(H+.913,.143,.311,ash,l,r)
    spans(l,r,n,(a,b,x,i)=>{
      const w=kind==='bay'?1.985:.978
      f.block(f.finish,x-w,x+w,H,H+2.473,-3.051,-.292,lime)
      f.panel(f.lights,x-w*.57,x+w*.57,H+.27,H+1.966,-.274,shadow)
      f.block(f.finish,x-w*.61,x+w*.61,H+1.978,H+2.041,-.284,-.159,ash)
      if(kind==='bay')for(const s of [-1,1])f.block(f.finish,x+s*.519-.052,
        x+s*.519+.052,H+.118,H+2.041,-.274,-.167,sash)
      const point=[x,H+2.881,-.127]
      f.quad(f.finish,[x-w,H+2.421,-.186],[x+w,H+2.421,-.186],point,point,lime)
      for(const s of [-1,1]){
        f.beam(f.finish,x,H+2.881,x+s*(w+.051),H+2.424,.119,-2.564,-.035,ash)
        f.block(f.detail,x+s*w*.733-.067,x+s*w*.733+.067,H+.653,H+2.359,-.292,-.161,ash)
      }
      f.band(H+.13,.82,.238,stone,a,a+.363)
      spans(a+.38,b,Math.round((b-a)/.168),(p,q,u)=>{
        f.block(f.detail,u-.013,u+.013,H+.13,H+.975,.109,.182,iron)
      })
      if(i%2===0){
        f.block(f.finish,x-.494,x+.494,ridge-.62,ridge+.819,-9.173,-8.341,ash)
        f.block(f.finish,x-.541,x+.541,ridge+.73,ridge+.911,-9.211,-8.28,stone)
      }
    })
  }
}

function draw(f,profile){
  f.followProfile(length,profile.map)
  base(f)
  for(const args of upperWings)wing(f,...args)
  turn(f)
  top(f)
}

export function registerBank(register,byId){
  const b=byId.get(bankId)
  if(!b)return
  const profile=bankPlan(b.rings[0])
  b.cityRoofRings=[profile.ring]
  b.cityCollisionRings=[b.cityRoofRings]
  register(bankId,H,5,'#a6a296','Невский, 1 / Адмиралтейский, 4',[[1,11,draw,profile]],'#5d696f')
}
