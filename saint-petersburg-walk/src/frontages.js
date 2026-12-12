import { registerSinger } from './singer.js'
import { registerBank } from './nevsky-bank.js'
import { addKotomin } from './kotomin.js'
import { addMoika } from './moika-r4.js'
import { addNeva } from './neva-r4.js'
import { registerChicherin } from './chicherin.js'
import { C, elevation } from './cityMasonry.js'

// Elevation studies identified by their OSM ring vertices, not photos projected
// onto a building. See CITY-MODELS.md for source photos and surveyed limits.
const white=C('#e9e3ce'),bone=C('#cec5af'),base=C('#88786b')
const iron=C('#424344'),green=C('#43645c')
const sequence=(n,fn)=>{for(let i=0;i<n;i++)fn(i)}
const middle=(n,i)=>(i+.5)/n

// Heights in the studies below are fractions of the eave elevation.
// Each *row* can have its own axes and openings, not just its own texture.
function row(f,n,bottom,top,lo,hi,width,opts={}) {
  const {L,H}=f
  const {doors=[],offset=0,arch=0,head,trim,sash,bars,rows}=opts
  const w=(L-offset*2)/n
  if(offset){
    f.panel(f.body,0,offset,bottom*H,top*H,0,f.wall)
    f.panel(f.body,L-offset,L,bottom*H,top*H,0,f.wall)
  }
  sequence(n,i=>{
    const door=doors.includes(i),a=offset+i*w,c=a+w
    const h=(door&&opts.portal?opts.portal:hi)*H
    f.opening(a,c,bottom*H,top*H,{width:w*(door?Math.min(.78,width*1.6):width),
      bottom:lo*H,top:h,arch:door&&opts.roundGate?w*.34:arch,
      head:typeof head==='function'?head(i):head,door,trim,sash,bars,rows})
    if(!bottom&&!door)f.band(-.12,Math.min(.72,H*lo*.71),.101,base,a,c)
  })
}

function guard(f,central=false){
  const {H,L}=f
  if(central){
    const lower=L*.215
    // Two-story entrance portals at the ends flank seven paired lower lights.
    for(const a of [0,L-lower]){
      const x=a+lower*.5
      f.opening(a,a+lower,0,H*.433,{width:3.34,bottom:0,top:4.22,door:true,recess:.57})
      f.block(f.finish,x-1.82,x+1.82,5.1,8.35,0,.135,bone)
      for(const s of [-1,1]){
        f.block(f.finish,x+s*.86-.63,x+s*.86+.63,5.28,8.08,.12,.143,iron)
        f.column(x+s*2.18,0,8.97,.41,.175)
      }
      f.band(-.12,1.02,.16,base,a,x-2.66)
      f.band(-.12,1.02,.16,base,x+2.66,a+lower)
      for(const sign of [-1,1]){
        const ax=x+sign*4.58
        f.block(f.finish,ax-.064,ax+.064,1.86,8.52,0,.115,bone)
        for(let i=0;i<5;i++)f.rosette(ax,2.1+i*1.34,.31,.12,bone,8)
        f.block(f.detail,x+sign*.86-.05,x+sign*.86+.05,5.26,8.12,.14,.218,bone)
      }
      f.band(6.83,.08,.19,bone,x-1.71,x+1.71)
      f.band(4.32,.42,.49,white,x-2.85,x+2.85)
      f.cornice(9.29,.87,x-3.13,x+3.13)
    }
    const w=(L-2*lower)/7
    sequence(7,i=>{
      const a=lower+i*w
      for(const [y0,y1,lo,hi] of [[0,.238,.086,.211],[.238,.433,.289,.394]]){
        f.opening(a,a+w,H*y0,H*y1,{width:w*.4,bottom:H*lo,top:H*hi,rows:2})
      }
      f.band(-.11,1.02,.16,base,a,a+w)
      if(i){
        const x=a
        f.block(f.detail,x-.17,x+.17,1.65,8.86,0,.047,bone)
        for(const y of [2.4,4.52,6.57,8.51])f.rosette(x,y,.345,.068,white)
      }
    })
    row(f,11,.433,.69,.478,.646,.414,{offset:L*.068,rows:3})
    row(f,11,.69,1,.731,.821,.406,{offset:L*.068,rows:2})
    sequence(12,i=>f.column(L*(.068+.864*i/11),.433*H,.862*H,.824,.265))
    f.band(H*.411,.535,1.37)
    f.band(H*.404,.13,.92,bone)
    f.band(H*.858,.59,.923)
    f.cornice(H-.91,1.44)
  }else{
    const n=Math.max(2,Math.round(L/4.2))
    row(f,n,0,.238,.07,.208,.47)
    row(f,n,.238,.433,.285,.394,.43)
    row(f,n,.433,.685,.476,.64,.45,{head:'cap'})
    row(f,n,.685,1,.735,.824,.45)
  }
  f.band(H*.416,.156,.286,bone);f.band(H*.681,.09,.156);f.cornice(H,1.12)
}

function hermitage(f,style){
  const {H,L}=f
  const north=style==='north',south=style==='south',theatre=style==='theatre'
  const n=north?7:south?5:theatre?11:25
  const seam=south?.384:.347
  row(f,n,0,seam,.072,seam-.063,.42,{arch:.87,doors:theatre?[2]:south?[2]:[],sash:iron})
  row(f,n,seam,.703,seam+.051,.634,.41,{
    arch:north||south?.97:0,head:south||north?'flower':i=>i%2===1?'peak':'cap',sash:iron,rows:4})
  row(f,n,.703,1,.728,.818,.381,{rows:2,sash:iron})
  f.band(H*seam-.25,.265,.344);f.band(H*seam,.14,.53,bone)
  f.band(H*.693,.114,.174)
  if(north||theatre){
    const count=north?6:8
    sequence(count,i=>f.column(L*((n-count+1)*.5+i)/n,H*seam,H*.861,north?.642:.735,.19))
  }
  if(south){
    for(const t of [.079,.159,.416,.584,.841,.921]){
      f.column(L*t,0,H*seam,.554,.165)
    }
    for(const t of [.185,.5,.815])f.balcony(t*L,H*.421,3.54)
  }
  f.band(H*.86,.31,.565);f.band(H*.894,.14,.221,bone)
  f.cornice(H,1.22)
  if(north||south){
    f.band(H+.03,.61,.215,white,L*.32,L*.68)
    f.pediment(L*.5,H+.61,L*.36,1.28)
    f.rosette(L*.5,H+.96,.58,.21)
  }
}

function volkonsky(f,center=false) {
  const {L,H}=f,n=center?5:8
  row(f,n,0,.321,.075,.263,.421,{doors:center?[]:[2],roundGate:true,sash:iron})
  row(f,n,.321,.66,.381,.597,.423,{head:'cap',sash:iron})
  row(f,n,.66,1,.719,.856,.442,{rows:2,sash:iron})
  f.band(H*.316,.182,.264);f.band(H*.655,.097,.171)
  sequence(n,i=>f.rosette(L*middle(n,i),H*.675,.173,.1))
  if(center){
    sequence(6,i=>f.column(.33+(L-.66)*i/5,H*.322,H*.91,.392,.182))
    f.band(H+.073,.685,.071,f.wall,L*.08,L*.92)
    f.band(H+.761,.092,.183,bone,L*.08,L*.92)
  }else f.balcony(L*middle(n,2),H*.373,4.136)
  f.cornice(H,1.16)
}

function stroganov(f,nevsky){
  const {L,H}=f,n=nevsky?23:17
  row(f,n,0,.255,.077,.194,.448,{doors:nevsky?[11]:[],portal:.236,
    arch:.395,roundGate:true,sash:iron,bars:2,rows:2})
  row(f,n,.255,.688,.31,.623,.493,{arch:.8,head:'flower',bars:3,rows:4,sash:green})
  row(f,n,.688,1,.742,.85,.451,{head:'flower',bars:2,rows:2,sash:green})
  sequence(n,i=>{
    const cx=L*middle(n,i)
    f.rosette(cx,H*.278,.277,.051,white,9)
    if(i>0){
      const x=L*i/n
      f.block(f.detail,x-.108,x+.108,H*.255,H*.886,0,.119,bone)
      f.block(f.detail,x-.197,x+.197,H*.255,H*.301,0,.154,white)
    }
  })
  const axes=nevsky?[.377,.43,.45,.55,.57,.623]:[.412,.471,.529,.588]
  for(const a of axes)f.column(L*a,H*.258,H*.915,.46,.206)
  f.band(H*.244,.194,.27);f.band(H*.258,.09,.431,bone)
  f.band(H*.685,.135,.211);f.band(H*.905,.209,.54)
  f.balcony(L*.5,H*.307,L*(nevsky?.141:.218))
  f.cornice(H,1.16)
  const w=L*(nevsky?.168:.235)
  f.pediment(L*.5,H+.074,w,1.95)
  f.rosette(L*.5,H+.74,.697,.217,bone)
  for(const t of [.099,.901])f.pediment(L*t,H+.03,4.05,.81)
}

function mertens(f) {
  const {L,H,finish,detail,wall}=f
  const bay=L/3,w=bay*.796,r=w*.5,ys=H*.793-r
  const granite=C('#a39b89'),bronze=C('#514f43')
  sequence(3,i=>{
    const a=bay*i,c=a+bay,x=(a+c)*.5
    const {l,h}=f.opening(a,c,0,H*.813,{bottom:.16,top:H*.793,width:w,arch:r,
      bars:5,rows:1,trim:granite,sash:bronze,special:true,recess:.548})
    // The ground floor and three glazed upper levels are backed by actual
    // display rooms. They remain visible behind and move relative to the glass.
    const floors=[.11,H*.236,H*.419,ys]
    const rear=i===1?-5.1:-4.3
    f.panel(finish,l,h,.081,ys+r,rear,C('#51463c'))
    for(const edge of [l,h])f.quad(finish,[edge,0,rear],[edge,0,-.55],
      [edge,ys+r,-.55],[edge,ys+r,rear],C('#ad9980'))
    sequence(4,level=>{
      const y=floors[level],up=floors[level+1]||ys+r
      f.block(finish,l,h,y-.125,y,rear,-.553,C('#877762'))
      for(let j=0;j<4;j++){
        const s=l+1.18+(w-2.36)*j/3
        f.block(detail,s-.087,s+.087,y,up,rear,-2.61,C('#87705c'))
        if(level<3){
          f.block(f.bulbs,s-.125,s+.125,up-.693,up-.599,-2.81,-2.39,white)
          f.block(detail,s-.02,s+.02,up-.599,up,-2.65,-2.58,iron)
        }
      }
      const yRail=y+(up-y)*.34
      for(const s of [l+.66,h-2.08]){
        f.block(detail,s,s+1.42,y,y+.61,-2.8,-1.7,bone)
        f.block(detail,s+.08,s+1.34,y+.61,yRail,-2.48,-1.87,C('#705346'))
        if(level<3){
          f.block(detail,s-.06,s+1.48,yRail,yRail+.058,-2.91,-1.59,white)
          for(let j=0;j<4;j++)f.block(detail,s+j*.34,s+j*.34+.21,
            yRail+.06,yRail+.34+(j%3)*.07,-2.29,-1.96,j%2?granite:bronze)
        }
      }
    })
    for(const y of [H*.236,H*.419,ys]){
      f.block(finish,l,h,y-.273,y+.272,-.55,-.076,bronze)
      f.block(detail,l,h,y+.24,y+.296,-.312,-.024,bone)
      f.block(detail,l,h,y-.27,y-.18,-.27,-.036,granite)
    }
    for(const y of [H*.163,H*.33,H*.523,ys+1.56]){
      const rx=y>ys?Math.sqrt(r*r-(y-ys)**2):r
      f.block(finish,x-rx,x+rx,y-.048,y+.048,-.55,-.407,bronze)
    }
    // Projected entrance, double leaves, handles and an inset base.
    const doorX=i===2?x+1.28:x
    for(const t of [-1,0,1]){
      const s=doorX+t*.921
      f.block(finish,s-.068,s+.068,0,3.68,-.54,-.068,bronze)
      if(t!==0)f.block(detail,doorX+t*.12-.025,doorX+t*.12+.025,.86,1.67,-.29,-.036,bone)
    }
    f.block(finish,doorX-1.05,doorX+1.05,3.58,3.82,-.527,.043,bronze)
    f.rosette(x,H*.801,.57,.13,granite,16)
    f.block(finish,x-.275,x+.275,H*.771,H*.852,0,.195,granite)
    for(const end of [-1,1])f.rosette(x+end*.235,H*.808,.209,.245,bone,7)
  })
  for(const x of [.692,bay,2*bay,L-.692]){
    f.column(x,.081,ys,.693,.113,granite)
    f.block(finish,x-.899,x+.899,ys-1.3,ys-.13,0,.893,granite)
    f.band(ys-.211,.21,1.09,bone,x-1.09,x+1.09)
    f.rosette(x,ys-.86,.269,.926,bone)
  }
  row(f,6,.813,1,.833,.909,.362,{rows:2,trim:granite,sash:bronze})
  sequence(5,i=>{
    const cx=L*(1+i)/6
    f.block(finish,cx-1.15,cx+1.15,H*.833,H*.909,0,.093,granite)
    f.rosette(cx,H*.869,.54,.145,bone,14)
  })
  f.band(H*.81,.176,.208,granite);f.band(H*.916,.217,.276,bone)
  f.band(H*.956,.088,.155,wall,0,L*.364)
  f.band(H*.956,.088,.155,wall,L*.636,L)
  f.band(H-.17,.245,.31,granite)
  // Narrow brass capitals in the attic: ДОМ МЕРТЕНСА, transcribed from the
  // frontal 2013 view. Stroke geometry, not an image or a canvas decal.
  const glyphs={
    Д:[[0,-.16,0,0,1,0,1,-.16],[.09,0,.22,.21,.27,1,.8,1,.87,0]],
    О:[[.13,0,.87,0,1,.2,1,.8,.87,1,.13,1,0,.8,0,.2,.13,0]],
    М:[[0,0,0,1,.5,.38,1,1,1,0]],Е:[[1,0,0,0,0,1,1,1],[0,.51,.73,.51]],
    Р:[[0,0,0,1,.79,1,1,.87,1,.64,.79,.51,0,.51]],
    Т:[[0,1,1,1],[.5,1,.5,0]],Н:[[0,0,0,1],[1,0,1,1],[0,.5,1,.5]],
    С:[[1,.86,.84,1,.19,1,0,.79,0,.21,.19,0,.84,0,1,.14]],
    А:[[0,0,.5,1,1,0],[.21,.39,.79,.39]],
  }
  const name='ДОМ МЕРТЕНСА'
  for(const [i,ch] of [...name].entries())for(const path of glyphs[ch]||[]){
    const x=L*.5+(i-name.length/2)*.618,y=H*.946
    for(let j=2;j<path.length;j+=2)f.beam(detail,
      x+path[j-2]*.438,y+path[j-1]*.642,x+path[j]*.438,y+path[j+1]*.642,
      .075,0,.214,C('#bc9055'))
  }
}

// Neighbours of Mertens. Counted from the street views in CITY-MODELS.md.
function nevsky19(f){
  const {H,L}=f
  row(f,9,0,.248,.041,.195,.676,{doors:[0,1,2],sash:iron})
  row(f,9,.248,.486,.283,.419,.413,{sash:iron,rows:2})
  row(f,9,.486,.744,.559,.678,.416,{sash:iron,rows:2})
  row(f,9,.744,1,.795,.91,.422,{sash:iron,rows:2})
  f.band(H*.247,.137,.219,bone);f.band(H*.485,.142,.298,bone)
  for(const i of [0,2,4,6,8]){
    const x=middle(9,i)*L
    f.block(f.finish,x-1.071,x+1.071,H*.687,H*.73,0,.077,bone)
    f.rosette(x,H*.708,.239,.116,white)
    f.band(H*.731,.119,.352,white,x-1.21,x+1.21)
    f.band(H*.557,.082,.231,bone,x-1.04,x+1.04)
    for(let n=0;n<8;n++){
      const s=x-.884+n*.253
      f.block(f.detail,s-.04,s+.04,H*.497,H*.557,.076,.155,bone)
    }
  }
  f.cornice(H)
}

function nevsky23(f){
  const {H,L}=f
  // Five street levels below the parapet. The OSM storey count also
  // includes a sixth level; keep it on the courtyard and party walls.
  row(f,11,0,.286,.054,.21,.617,{arch:.782,doors:[2,5,8],sash:iron})
  row(f,11,.286,.455,.304,.404,.46,{head:'cap',sash:iron})
  row(f,11,.455,.63,.498,.585,.44,{head:i=>i%2?'peak':false,sash:iron})
  row(f,11,.63,.79,.652,.744,.445,{sash:iron})
  row(f,11,.79,1,.81,.897,.435,{sash:iron})
  f.band(H*.28,.172,.315,base)
  for(const i of [0,1,4,6,9,10]){
    const s=middle(11,i)*L
    f.rosette(s,H*.251,.449,.121,bone)
  }
  f.band(H*.923,.141,.184,bone)
  sequence(35,i=>f.rosette(middle(35,i)*L,H*.949,.212,.084,bone,7))
  f.cornice(H)
  sequence(11,i=>{
    const s=middle(11,i)*L
    f.band(H,.762,.219,f.wall,s-.309,s+.309)
  })
  f.band(H+.77,.069,.081,iron)
}

function dutch(f,part){
  const {L,H}=f
  if(part!=='portico'){
    const n=part==='river'?13:12
    row(f,n,0,.361,.068,.299,.69,{arch:.842,sash:iron,doors:[1,6],rows:2})
    row(f,n,.361,.677,.424,.584,.502,{head:'cap',sash:iron})
    row(f,n,.677,1,.718,.842,.462,{sash:iron,rows:2})
    f.band(H*.353,.17,.247);f.band(H*.665,.132,.197)
    if(part==='left')f.balcony(2.5*L/n,H*.412,3.54*L/n)
    f.cornice(H)
    return
  }
  row(f,5,0,.345,.069,.27,.374,{doors:[2],portal:.311,sash:iron})
  row(f,5,.345,.656,.399,.573,.371,{head:i=>i===0||i===4?'peak':'cap',sash:iron})
  row(f,5,.656,1,.693,.805,.319,{sash:iron,rows:2})
  for(const t of [.2,.4,.6,.8])f.column(t*L,.41,H*.83,.773,1.14,white)
  for(const t of [.028,.972]){
    f.block(f.finish,t*L-.625,t*L+.625,.36,H*.83,0,.26,bone)
    f.rosette(t*L,H*.758,.554,.302,white)
  }
  f.band(0,.419,1.939,base,L*.15,L*.85)
  f.band(H*.821,.428,2.185,white,L*.135,L*.865)
  f.band(H*.847,.405,2.298,bone,L*.123,L*.877)
  f.band(H*.872,.249,2.42,white,L*.105,L*.895)
  const a=L*.105,c=L*.895,y=H*.884,top=H+1.623
  f.quad(f.finish,[a,y,2.23],[c,y,2.23],[L*.5,top,2.23],[a,y,2.23],C('#d6d1bc'))
  for(const x of [a,c]){
    f.beam(f.finish,x,y,L*.5,top,.33,0,2.473,white)
    f.beam(f.detail,x,y+.154,L*.5,top+.154,.095,2.3,2.62,bone)
  }
  f.rosette(L*.5,y+1.16,.975,2.32,white,16)
  for(let i=1;i<=3;i++)for(const sign of [-1,1]){
    f.rosette(L*.5+sign*1.41*i,y+.989-.146*i,.628-i*.082,2.289,bone)
  }
  f.cornice(H)
  // Drum centre from the arc on the courtyard side of w73269646. Its
  // projection is slightly west of the middle of the street front.
  const center=.482*L,d=-16.98
  const profile=[[H-.48,9.947,white],[H+1.17,9.947,white],[H+1.27,10.193,bone],
    [H+1.49,10.193,white],[H+1.54,9.885,base],[H+1.77,9.806,base]]
  const metal=C('#8e4d3e')
  for(let i=1;i<=14;i++){
    const t=i*Math.PI/28
    profile.push([H+1.77+4.916*Math.sin(t),9.806*Math.cos(t),metal])
  }
  const point=(i,[h,r])=>[center+r*Math.cos(i*Math.PI/24),h,d+r*Math.sin(i*Math.PI/24)]
  for(let i=0;i<48;i++)for(let j=1;j<profile.length;j++){
    const lo=profile[j-1],hi=profile[j]
    f.quad(f.finish,point(i,lo),point(i+1,lo),point(i+1,hi),point(i,hi),hi[2])
  }
  f.block(f.finish,center-.474,center+.474,H+6.6,H+7.13,d-.474,d+.474,metal)
  f.block(f.finish,center-.132,center+.132,H+7.1,H+8.37,d-.132,d+.132,base)
}

// Short returns between protruding sections have no fictitious extra windows.
function blank(f){
  f.panel(f.body,0,f.L,-.12,f.H,0,f.wall)
  f.cornice(f.H)
}
export function addFrontages(T,scene,project,buildings) {
  const byId=new Map(buildings.map(b=>[b.id,b]))
  const stats=scene.userData.frontageStats={buildings:0,elevations:0,windows:0,
    doors:0,arches:0,columns:0,triangles:0}
  const register=(id,height,levels,color,label,spans,roofColor)=>{
    const b=byId.get(id)
    if(!b)return
    b.cityOriginal??={height:b.height,levels:b.levels,color:b.color}
    Object.assign(b,{height,levels,color,cityFacadeEdges:new Set(),cityFacadeObstacles:[]})
    if (roofColor) b.cityRoofColor=roofColor
    stats.buildings++
    for(const [left,right,draw,option] of spans){
      const face=elevation(scene,b,left,right,label,stats)
      draw(face,option)
      face.build()
    }
  }
  register('w41289421',24.2,4,'#e1c283','Штаб Гвардейского корпуса',[
    [12,11,guard,true],[14,13,guard],[10,9,guard],[11,10,guard],[13,12,guard],[9,6,guard]])
  register('r1067948',22.4,3,'#acc398','Малый Эрмитаж',[
    [5,4,hermitage,'south'],[15,14,hermitage,'north']])
  register('r270634',23.6,3,'#d7ad79','Большой Эрмитаж',[[0,15,hermitage,'great']])
  register('r1084724',22.9,3,'#b8c6b8','Эрмитажный театр',[[8,3,hermitage,'theatre']])
  register('r1436618',14.7,3,'#e2bf7b','Дом Волконских',[
    [9,7,volkonsky],[7,6,blank],[6,4,volkonsky,true],[4,3,blank],[3,1,volkonsky]])
  register('r1028087',16.65,3,'#e3a58f','Строгановский дворец',[
    [1,0,stroganov,false],[4,1,stroganov,true]])
  register('r1268114',23.7,6,'#b7ae9b','Дом Мертенса',[[4,1,mertens]])
  register('r1268115',16.65,4,'#bbc3b1','Невский, 19',[[3,1,nevsky19]])
  register('r1268113',23.56,6,'#d59d79','Невский, 23',[[3,1,nevsky23]])
  register('w73269646',16.23,3,'#e1ddc8','Дом Голландской церкви',[
    [54,50,dutch,'river'],[50,37,dutch,'left'],[37,34,dutch,'portico'],[34,30,dutch,'right']])
  registerChicherin(register)
  registerSinger(register,scene)
  registerBank(register,byId)
  addNeva(register)
  addMoika(register,byId)
  addKotomin(register,byId)
  return {exclude:[],obstacles:[]}
}
