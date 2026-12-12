import { C } from './cityMasonry.js'
import { addGuardCasts } from './guard-casts.js'

// GUARDS.md / tools/guard_fit.py: the upper facade is BEHIND the portico.
const white=C('#efe9d9'), lime=C('#dad2bf'), warm=C('#cbc3ad'), dry=C('#978b79')
const iron=C('#494540'), copper=C('#887054'), bronze=C('#80613c'), brass=C('#c49959')
const wood=C('#674733'), oak=C('#b58a54'), dark=C('#453934'), sandstone=C('#c8aa79')
const plinth=C('#896f62'), pink=C('#aa8278'), stone=C('#d9c5ac')
const glass=[0x3d4748,0x596568,0x344242,0x646e6a,0x444545,0x46555e].map(C)
const repeat=(n,fn)=>{for(let i=0;i<n;i++)fn(i)}
const belt=11.32,ceiling=21.58,back=-1.305
const title='Штаб Гвардейского корпуса'
const barrier=10.63

function surround(f,l,r,y,h,w,z,d,col,open=false){
  const q=(a,c)=>f.quad(f.finish,[a[0],a[1],z],[c[0],c[1],z],
    [c[2],c[3],d],[a[2],a[3],d],col)
  const bottom=open?y:y-w
  const p=[l,y,l-w,bottom],s=[r,y,r+w,bottom],t=[r,h,r+w,h+w],u=[l,h,l-w,h+w]
  if(!open)q(p,s)
  q(s,t);q(t,u);q(u,p)
}

// A cut through the wall, then splayed inner reveals. No wall panel under the
// glass, nor a painted rectangle over the door recess.
function cut(f,a,c,y0,y1,l,r,y,h,z,d,col=lime){
  f.panel(f.body,a,l,y0,y1,z,f.wall)
  f.panel(f.body,r,c,y0,y1,z,f.wall)
  f.panel(f.body,l,r,y0,y,z,f.wall)
  f.panel(f.body,l,r,h,y1,z,f.wall)
  surround(f,l+.061,r-.061,y,h-.05,.061,d,z,col)
  f.quad(f.finish,[l,y,z],[r,y,z],[r-.061,y,d],[l+.061,y,d],dry)
}

function sash(f,l,r,y,h,d,col,rows=3,bars=2,pane=glass[3]){
  f.panel(f.lights,l,r,y,h,d,pane)
  const rail=(u,t,lo,hi,w)=>f.block(f.finish,u,t,lo,hi,d,d+w,col)
  for(const x of [l,r])rail(x-.053,x+.053,y,h,.075)
  for(const v of [y,h])rail(l,r,v-.048,v+.048,.075)
  for(let i=1;i<bars;i++){
    const x=l+(r-l)*i/bars
    rail(x-.036,x+.036,y,h,.095)
  }
  for(let j=1;j<rows;j++){
    const k=j/rows,v=y+(h-y)*k,t=j===rows-1?.041:.022
    rail(l,r,v-t,v+t,.08)
  }
}

function windowCut(f,l,r,y0,y1,y,h,width,d,rows,opts={}){
  const x=(l+r)/2,u=x-width/2,v=x+width/2
  const shade=glass[Math.abs(Math.round(x*213+y*77))%glass.length]
  const depth=d-(opts.depth??.355)
  cut(f,l,r,y0,y1,u,v,y,h,d,depth)
  sash(f,u+.055,v-.055,y+.031,h-.048,depth,opts.sash??wood,rows,2,shade)
  const t=opts.trim??.086
  surround(f,u,v,y,h,t,d+.032,d+.012,opts.col??white)
  f.block(f.finish,u-.088,v+.088,y-.071,y+.009,depth,d+.124,dry)
  f.stats.windows++
}

function reliefTile(f,x,detail=true){
  f.block(f.finish,x-1.339,x+1.339,5.668,6.476,.016,.105,lime)
  f.block(f.finish,x-1.252,x+1.252,5.749,6.388,.096,.117,dry)
  f.band(6.461,.085,.161,lime,x-1.397,x+1.397)
  f.rosette(x,6.074,.243,.164,white,8)
  for(const s of [-1,1]){
    f.beam(f.detail,x+s*.16,6.024,x+s*1.193,6.219,.137,.103,.179,warm)
    if(detail)for(let i=0;i<4;i++){
      const u=x+s*(.271+i*.201)
      f.beam(f.detail,u,6.14,u+s*.251,5.851+i*.034,.089,.129,.19,white)
      f.beam(f.detail,u,6.085,u+s*.163,6.286,.062,.141,.205,lime)
    }
  }
}

function ashlar(f,a,c,y0,y1,divisions=false){
  if(c-a<.025)return
  const rise=.498
  const line=(x,u,y,h)=>f.panel(f.detail,x,u,y,h,.0055,sandstone)
  for(let y=1.2;y<y1-.01;y+=rise){
    if(y<y0)continue
    line(a,c,y,y+.014)
    if(divisions&&y+rise<y1){
      let x=a+(Math.round(y/rise)%2?.5:1)*1.018
      for(;x<c-.03;x+=1.018)line(x,x+.016,y,y+rise)
    }
  }
}

function frontBase(f,a,c){
  f.band(-.12,1.314,.087,plinth,a,c)
  const n=Math.round((c-a)/1.766)
  for(let i=1;i<n;i++){
    const x=a+(c-a)*i/n
    f.panel(f.detail,x-.008,x+.008,.001,1.191,.094,dark)
  }
}

function lower(f,l,r,mode){
  const x=(l+r)/2,isFront=mode==='main',small=mode==='return'
  // Vents are small recessed openings in the pink granite, not painted marks.
  f.panel(f.body,l,r,-.09,1.954,0,f.wall)
  if(isFront||mode==='street'){
    const w=isFront?.689:.529
    frontBase(f,l,x-w)
    frontBase(f,x+w,r)
    f.block(f.finish,x-w,x+w,.001,.083,0,.088,plinth)
    f.block(f.finish,x-w,x+w,.831,1.195,0,.089,plinth)
    f.panel(f.finish,x-w,x+w,.083,.832,.012,isFront?pink:dark)
    for(const s of [-1,1]){
      const u=x+w*s
      f.panel(f.finish,u-.042,u+.042,.083,.833,.094,dry)
    }
    f.band(.819,.049,.138,plinth,x-w-.093,x+w+.093)
  }else frontBase(f,l,r)
  f.band(1.896,.082,.135,lime,l,r)
  const w1=isFront?1.527:1.55,w2=isFront?1.657:1.714
  const trim=small?.066:Math.min(.403,(r-l-w2)*.33)
  windowCut(f,l,r,1.954,5.674,1.977,5.233,w1,0,4,{trim,sash:isFront?wood:iron})
  windowCut(f,l,r,5.674,barrier,6.974,9.532,w2,0,3,{trim,sash:isFront?wood:lime})
  if(r-l>2.82)reliefTile(f,x,isFront)
  const half=w2/2+trim+.027
  ashlar(f,l,x-half,1.214,barrier,!isFront)
  ashlar(f,x+half,r,1.214,barrier,!isFront)
  ashlar(f,x-half,x+half,1.227,1.865,!isFront)
  ashlar(f,x-half,x+half,9.97,barrier)
}

function upper(f,l,r,mode){
  const central=mode==='main',d=central?back:0,x=(l+r)/2
  const trim=mode==='return'?.063:.086
  const opts={trim,col:sandstone,depth:central?.318:.34}
  windowCut(f,l,r,belt,17.332,12.531,15.997,1.738,d,4,opts)
  windowCut(f,l,r,17.332,ceiling,18.653,21.034,1.726,d,3,opts)
  for(const y of [11.497,17.528]){
    f.block(f.finish,x-.955,x+.955,y,y+.891,d-.012,d+.035,sandstone)
    f.block(f.finish,x-.834,x+.834,y+.058,y+.767,d+.032,d+.056,f.wall)
    f.block(f.detail,x-.834,x+.834,y+.709,y+.768,d+.054,d+.112,lime)
  }
  for(const [y,h,w,col] of [[16.314,.087,.081,lime],[16.4,.109,.114,white],
    [16.508,.561,.068,lime],[17.064,.153,.17,white],[17.218,.108,.216,warm]])
    f.block(f.finish,l,r,y,y+h,d-.012,d+w,col)
}

function pilaster(f,x,w,d){
  f.block(f.finish,x-w,x+w,belt,ceiling,back,d,white)
  for(const [y,h,t,v,col] of [[belt,.164,.094,.133,lime],[belt+.17,.075,.046,.069,warm],
    [20.909,.081,.017,.024,warm],[20.989,.228,.037,.054,lime],[21.228,.152,.073,.105,white],
    [21.392,.188,.105,.155,lime]]){
    f.block(f.finish,x-w-t,x+w+t,y,y+h,back,d+v,col)
  }
  const n=Math.round(w*8)
  repeat(n,i=>{
    const u=x+w*((2*i+1)/n-1)
    f.rosette(u,21.099,.089,d+.082,white,6)
  })
}

function horizontal(f,main){
  const L=f.L
  f.block(f.finish,0,L,barrier,belt,back-.08,.099,white)
  f.band(barrier-.032,.124,.234,lime)
  f.band(10.764,.065,.201,warm)
  f.block(f.finish,0,L,11.184,belt+.006,back-.087,.341,white)
  f.block(f.finish,0,L,ceiling,22.352,back-.116,.18,lime)
  for(const [y,h,t,col] of [[21.561,.153,.252,white],[21.767,.087,.205,warm],
    [22.017,.222,.266,white],[22.239,.167,.381,lime],[22.406,.115,.423,white]])
    f.band(y,h,t,col)
  f.panel(f.body,0,L,22.35,f.H,0,f.wall)
  if(!main)f.band(22.603,.143,.095,warm)
  for(const [y,h,t,col] of [[23.308,.086,.173,warm],[23.404,.232,.321,white],
    [23.643,.229,.518,lime],[23.882,.257,.733,white],[24.139,.057,.816,dry],
    [25.304,.128,.139,white],[25.436,.109,.224,lime]])
    f.band(y,h,t,col)
  f.block(f.finish,0,L,24.181,24.292,.193,.741,copper)
}

function riser(f,x,inset){
  // The downpipe bends through the horizontal belt and again under the eave.
  const path=[[.126,.434,.119],[.26,.428,.114],[.473,.177,.112],[10.577,.177,.112]]
  if(inset)path.push([11.361,.193,.11],[11.881,-.874,.109],[21.129,-.874,.109],[21.579,.215,.11])
  path.push([23.522,.209,.118],[24.005,.838,.112],[24.229,.838,.179])
  const p=([h,d,r],i)=>[x+r*Math.cos(i*Math.PI/5),h,d+r*Math.sin(i*Math.PI/5)]
  for(let j=1;j<path.length;j++)repeat(10,i=>{
    f.quad(f.finish,p(path[j-1],i),p(path[j],i),p(path[j],i+1),p(path[j-1],i+1),i<3?warm:dry)
  })
  for(const y of [.563,3.349,5.931,8.094,10.43,12.516,15.773,19.754,23.356]){
    const d=y>11&&y<21&&inset?-.873:.177
    f.block(f.detail,x-.128,x+.128,y,y+.051,d-.223,d+.121,dry)
  }
  f.panel(f.finish,x-.072,x+.072,.125,.211,.535,dark)
}

function light(f,x){
  f.block(f.finish,x-.073,x+.073,4.399,4.817,0,.111,bronze)
  f.block(f.finish,x-.034,x+.034,4.401,4.469,.104,.351,iron)
  f.block(f.finish,x-.081,x+.081,4.424,4.649,.238,.41,stone)
  for(const s of [-1,1]){
    const u=x+s*.074
    f.block(f.detail,u-.014,u+.014,4.418,4.633,.22,.426,iron)
    f.beam(f.finish,x+s*.119,4.636,x,4.77,.057,.201,.446,bronze)
  }
  f.block(f.detail,x-.107,x+.107,4.397,4.434,.206,.441,bronze)
  f.block(f.finish,x-.031,x+.031,4.738,4.842,.282,.346,bronze)
}

function door(f,x,w,h,d,right){
  const l=x-w/2,r=x+w/2
  f.block(f.finish,l,r,0,h,d-.088,d,oak)
  for(const s of [-1,1]){
    const c=x+s*w*.25
    f.block(f.detail,c-w*.25+.029,c+w*.25-.029,.084,h-.061,d,d+.023,bronze)
    for(const [y,t] of [[.135,h*.357],[h*.409,h-.116]]){
      const a=c-w*.25+.087,b=c+w*.25-.087
      f.block(f.detail,a,b,y,t,d+.022,d+.049,oak)
      surround(f,a,b,y,t,.026,d+.051,d+.067,stone)
    }
  }
  if(right){
    for(const y of [.975,1.423])f.block(f.detail,x-.141,x-.095,y,y+.063,d,d+.133,bronze)
    f.block(f.finish,x-.151,x-.091,.962,1.472,d+.11,d+.162,bronze)
    f.block(f.finish,x+.036,x+.089,.993,1.421,d+.091,d+.145,brass)
  }else{
    repeat(14,i=>{
      const p=j=>[x+.119*Math.cos(j*.371+.54),1.126+.119*Math.sin(j*.371+.54)]
      f.beam(f.detail,...p(i),...p(i+1),.027,d+.052,d+.148,brass)
    })
  }
  f.stats.doors++
}

function portal(f,x,a,c,right){
  const l=x-2.013,r=x+2.013,top=8.939,d=right?-1.057:-.76
  cut(f,a,c,-.093,barrier,l,r,-.047,top,0,d,lime)
  for(const [s,t] of [[a,x-3.308],[x+3.308,c]]){
    frontBase(f,s,t);ashlar(f,s,t,1.22,barrier)
  }
  // The actual portals are NOT identical: two doors at the north end, one
  // with sidelights on the south. Their first-floor mullions differ too.
  f.panel(f.finish,l,r,-.061,top,d-.124,right?dark:lime)
  f.block(f.finish,l,r,4.941,5.341,d-.166,d+.258,lime)
  f.block(f.finish,l,r,5.3,5.474,d-.05,d+.341,white)
  f.block(f.finish,l,r,-.069,.061,d-.06,.183,plinth)
  if(right){
    door(f,x,1.467,2.573,d,true)
    sash(f,x-.737,x+.737,2.569,4.918,d-.026,iron,2,1)
    sash(f,x-.711,x+.711,6.831,8.863,d-.039,wood,2,2)
    f.panel(f.finish,x-.735,x+.735,5.475,6.831,d-.075,wood)
    for(const s of [-1,1]){
      const u=x+s*1.679
      sash(f,u-.345,u+.345,.921,4.918,d-.063,iron,2,1)
      f.block(f.finish,u-.352,u+.352,0,.928,d-.11,d+.091,lime)
      f.block(f.finish,u-.354,u+.354,5.45,8.881,d-.136,d-.079,wood)
      const p=x+s*1.021
      for(const [y,t] of [[.035,4.921],[5.45,8.92]]){
        f.block(f.finish,p-.244,p+.244,y,t,d-.12,d+.183,white)
        f.block(f.finish,p-.317,p+.317,t-.214,t,d-.034,d+.278,lime)
        f.block(f.detail,p-.275,p+.275,t-.278,t-.221,d+.112,d+.224,warm)
        f.rosette(p,t-.335,.084,d+.208,lime,6)
      }
      light(f,x+s*3.745)
    }
    f.block(f.finish,x-5.96,x-3.739,2.136,3.418,0,.119,bronze)
    f.block(f.detail,x-5.865,x-3.83,2.21,3.34,.116,.148,wood)
  }else{
    for(const s of [-1,1]){
      const u=x+s*1.079
      door(f,u,1.326,2.921,d,false)
      sash(f,u-.638,u+.638,2.95,3.821,d-.037,iron,1,1)
      f.block(f.finish,u-.734,u+.734,3.782,4.951,d-.145,d+.058,lime)
      sash(f,u-.565,u+.565,5.958,8.294,d-.023,wood,3,2)
      surround(f,u-.626,u+.626,5.91,8.349,.11,d+.077,d+.099,stone)
      f.block(f.finish,u-.769,u+.769,5.406,5.844,d-.131,d+.096,lime)
    }
    f.block(f.finish,x-.421,x+.421,0,4.971,d-.157,d+.128,white)
    f.block(f.finish,x-.332,x+.332,5.431,8.902,d-.177,d+.074,lime)
  }
  // Deep, stepped stone archivolt with carved consoles at either end.
  for(const [e,w,t,col] of [[0,.219,.123,white],[.219,.092,.183,lime],[.311,.123,.149,warm],
    [.434,.241,.124,white],[.675,.051,.189,dry],[.726,.128,.216,lime],
    [.854,.301,.175,white],[1.155,.123,.256,lime],[1.278,.071,.284,white]]){
    surround(f,l-e,r+e,-.06,top+e,w,t,t+.036,col,true)
    for(const s of [-1,1]){
      const u=x+s*(2.013+e)
      f.block(f.finish,u-.017,u+.017,-.061,top+e,.0,t+.006,col)
    }
  }
  for(const s of [-1,1]){
    const u=x+s*3.259
    f.block(f.finish,u-.177,u+.177,8.401,10.229,.006,.374,warm)
    for(const [y,t] of [[8.564,.443],[8.704,.478],[8.852,.394],[8.997,.327],
      [9.141,.387],[9.296,.467],[9.449,.542],[9.61,.62],[9.771,.696],[9.927,.742]])
      f.block(f.detail,u-.145,u+.145,y,y+.165,.316,t,white)
    f.rosette(u,8.703,.157,.487,lime,9)
    repeat(9,i=>f.rosette(x+s*3.016,.516+i*1.012,.113,.227,lime,8))
  }
  f.band(10.023,.102,.473,lime,x-3.437,x+3.437)
  f.band(10.127,.326,.577,white,x-3.525,x+3.525)
  f.band(10.454,.112,.764,warm,x-3.684,x+3.684)
  repeat(27,i=>f.rosette(x+(i-13)*.249,10.289,.123,.593,lime,6))
}

function main(f){
  const L=f.L,x=L/2
  // The gates are in solid piers, not symmetrically placed copies of a
  // standard shop bay. Eight reliefs alternate with seven paired windows.
  const a=x-3.5*5.145
  for(const s of [-1,1]){
    const end=s===-1?0:L-a
    portal(f,x+s*5*5.16,end,end+a,s===1)
  }
  repeat(7,i=>lower(f,a+i*5.145,a+(i+1)*5.145,'main'))
  const start=x-5.5*5.16
  repeat(11,i=>upper(f,start+i*5.16,start+(i+1)*5.16,'main'))
  for(const [l,r] of [[0,start],[L-start,L]])f.panel(f.body,l,r,belt,ceiling,back,f.wall)
  // Recessed upper wall, with backing pilasters behind the fluted shafts.
  repeat(12,i=>{
    const station=x+(i-5.5)*5.16
    f.block(f.finish,station-1.144,station+1.144,belt,ceiling,back-.045,back+.118,lime)
  })
  for(const edge of [1.035,L-1.035])pilaster(f,edge,1.036,.138)
  horizontal(f,true)
  for(const u of [x-18.962,x+1.685,x+18.962])riser(f,u,true)
}

function wing(f,mode){
  const n=mode==='return'?1:mode==='street'?20:3
  const square=mode==='flank',slim=mode==='return'
  // Only one axis on the deep return, towards the recessed corner.
  const m=slim?f.L*.41:0
  const a=slim&&f.flip?0:m,c=slim&&f.flip?f.L-m:f.L
  if(slim){
    const l=f.flip?c:0,r=f.flip?f.L:a
    f.panel(f.body,l,r,-.101,barrier,0,f.wall)
    frontBase(f,l,r)
    f.panel(f.body,l,r,belt,ceiling,0,f.wall)
    ashlar(f,l,r,1.209,barrier)
  }
  const pitch=(c-a)/n
  repeat(n,i=>{
    const l=a+pitch*i,r=l+pitch
    lower(f,l,r,mode)
    upper(f,l,r,mode)
  })
  horizontal(f,false)
  if(slim){
    pilaster(f,f.flip?f.L-1.035:1.035,1.036,.113)
  }else{
    for(let i=0;i<=n;i++){
      const end=i===0||i===n
      if(!square&&i>3&&i<n-3)continue
      const w=end?.767:.564
      pilaster(f,i===0?w:i===n?f.L-w:i*pitch,w,.138)
    }
    if(!square)for(const x of [3,7,10,13,17])riser(f,x*pitch,false)
    if(square)riser(f,f.flip?f.L-.153:.153,false)
  }
}

export function registerGuard(register,byId,scene,stats){
  const b=byId.get('w41289421')
  if(!b)return
  const draw=(face,[mode,flip=false])=>{
    const f={...face,stats,flip}
    if(mode==='main')main(f)
    else wing(f,mode)
  }
  register(b.id,25.55,4,'#debf7e',title,[
    [12,11,draw,['main']],[14,13,draw,['flank',true]],[10,9,draw,['flank']],
    [11,10,draw,['return']],[13,12,draw,['return',true]],[9,6,draw,['street']]],'#767870')
  addGuardCasts(scene,stats,b.rings[0])
}
