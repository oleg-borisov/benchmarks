import { C } from './cityMasonry.js'

// One continuous block: Nevsky 15 / Bolshaya Morskaya 14 / Moika 59.
// CHICHERIN.md separates the surviving survey datums from the visual estimates.
// Coordinates in the survey are NOT metres above the street: subtract the sill datum.
const pavement=3.32
export const chicherinLevels=Object.freeze({
  crown:21.57-pavement,attic:23.41-pavement,balcony:10.83-pavement,
  lowerCap:9.76-pavement,upperCap:19.34-pavement,
})
const {crown:H,attic,balcony,lowerCap,upperCap}=chicherinLevels
const chalk=C('#f1e8d6'),shade=C('#c9beab'),clay=C('#e69779'),sand=C('#ecc184')
const limestone=C('#ddd1b9'),sash=C('#523e30'),iron=C('#373633'),gold=C('#bb8e46')
const stone=C('#8e7968'),patina=C('#5b7766'),bronze=C('#805b3d'),smoke=C('#4a5550')
const repeat=(n,fn)=>{for(let i=0;i<n;i++)fn(i)}
const centres=(a,b,n,fn)=>repeat(n,i=>{
  const w=(b-a)/n
  fn(a+w*i,a+w*(i+1),a+w*(i+.5),i)
})

// Side axes from the plotted elevation. End bays are wider than the central pair.
// An equal pitch here would misalign the five pilasters with the datums.
const plotted=[352,424,506,579,671].map(px=>(px-296)/(746-296))
function wings(f,a,b,reverse=false){
  const axes=reverse?plotted.map(r=>1-r).reverse():plotted
  for(let i=0;i<axes.length;i++){
    const x=a+(b-a)*axes[i]
    const half=(b-a)*.078
    const l=x-half,r=x+half
    const last=i? a+(b-a)*axes[i-1]+half:a
    f.panel(f.body,last,l,-.11,H,0,f.wall)
    if(i===4)f.panel(f.body,r,b,-.11,H,0,f.wall)
    pinkBay(f,l,r,i)
  }
  f.band(7.21,.102,.135,chalk,a,b)
  f.band(16.42,.155,.18,chalk,a,b)
  f.cornice(H,1.1,a,b)
  f.band(H,.95,.012,patina,a,b)
  f.band(H+.95,.09,.19,patina,a,b)
  for(const x of [a+.54,b-.54]){
    f.block(f.detail,x-.055,x+.055,.27,H-.6,.06,.192,f.wall)
    for(const y of [.5,3.2,6.6,9.7,13.2,16.3])f.band(y,.047,.223,stone,x-.09,x+.09)
  }
}

function pinkBay(f,l,r,i){
  const x=(l+r)/2
  f.opening(l,r,-.12,3.29,{bottom:.23,top:2.44,width:1.55,
    door:i===1||i===3,recess:.43,sash,rows:1})
  f.opening(l,r,3.29,7.37,{bottom:3.86,top:6.4,width:1.56,head:'cap',sash})
  f.band(6.76,.116,.195,chalk,x-1.08,x+1.08)
  f.block(f.detail,x-.57,x+.57,6.55,6.73,.03,.13,clay)
  f.opening(l,r,7.37,13.24,{bottom:8.86,top:11.72,width:1.56,head:'cap',sash})
  f.band(12.12,.123,.23,chalk,x-1.13,x+1.13)
  f.band(8.43,.31,.053,shade,x-.91,x+.91)
  repeat(7,k=>{
    const p=x+(k-3)*.255
    f.block(f.detail,p-.087,p+.087,8.48,8.716,.04,.109,chalk)
  })
  f.opening(l,r,13.24,H,{bottom:14.24,top:15.9,width:1.27,rows:2,sash})
  f.rosette(x,14.06,.22,.122,chalk,11)
  for(const dir of [-1,1])f.block(f.detail,x+dir*.68-.084,x+dir*.68+.084,
    13.93,14.15,.016,.138,chalk)
}

// Manually divided courses follow both corner splines. A single rectangle here
// would cut through the wall and leave the centre columns hanging in space.
function course(f,a,b,y,h,d,col,back=-.04){
  const n=Math.ceil((b-a)/.45)
  for(let i=0;i<n;i++){
    const l=a+(b-a)*i/n,r=a+(b-a)*(i+1)/n
    f.panel(f.finish,l,r,y,y+h,d,col)
    f.quad(f.finish,[l,y,back],[r,y,back],[r,y,d],[l,y,d],col)
    f.quad(f.finish,[l,y+h,d],[r,y+h,d],[r,y+h,back],[l,y+h,back],col)
  }
  for(const x of [a,b])f.quad(f.finish,[x,y,back],[x,y,d],[x,y+h,d],[x,y+h,back],col)
}

function balustrade(f,a,b,y,d){
  const n=Math.max(2,Math.round((b-a)/.34))
  for(const h of [.07,.85])course(f,a,b,y+h,.053,d,iron,d-.11)
  centres(a,b,n,(l,r,x,i)=>{
    f.block(f.detail,x-.017,x+.017,y+.04,y+.89,d-.08,d-.02,iron)
    if(i%2===0){
      const o=(r-l)*.81
      for(const sign of [-1,1]){
        f.beam(f.detail,x,y+.095,x+sign*o,y+.47,.033,d-.062,d-.022,iron)
        f.beam(f.detail,x,y+.84,x+sign*o,y+.47,.033,d-.062,d-.022,iron)
      }
      f.rosette(x,y+.47,.081,d-.019,gold,6)
    }
  })
}

function bullseye(f,x,y,r){
  const point=(i,r,d)=>[x+r*Math.cos(i*Math.PI/12),y+.86*r*Math.sin(i*Math.PI/12),d]
  repeat(24,i=>{
    f.quad(f.lights,point(i,.001,.012),point(i,r,.012),point(i+1,r,.012),point(i+1,.001,.012),smoke)
    f.quad(f.finish,point(i,r,.012),point(i,r,.16),point(i+1,r,.16),point(i+1,r,.012),shade)
    f.quad(f.finish,point(i,r,.16),point(i,r+.116,.185),point(i+1,r+.116,.185),point(i+1,r,.16),chalk)
  })
  f.block(f.detail,x-.027,x+.027,y-.83*r,y+.83*r,.014,.078,sash)
}

// Gilded iron fittings, glazing and profiled archivolt of the former cinema.
// No baked lettering, tenant logos or photograph of the doorway.
function gateway(f,x){
  for(const sign of [-1,1]){
    const p=x+sign*.538
    f.block(f.finish,p-.517,p+.517,.078,3.713,-.54,-.48,sash)
    f.panel(f.lights,p-.398,p+.398,1.002,3.571,-.465,smoke)
    f.block(f.detail,p-.392,p+.392,.13,.866,-.488,-.444,bronze)
    f.block(f.detail,p-.341,p+.341,.18,.807,-.454,-.427,sash)
    const s=x+sign*.159
    f.block(f.detail,s-.022,s+.022,1.007,1.397,-.47,-.362,gold)
    const a=x+sign*1.19
    f.block(f.finish,a-.123,a+.123,.08,3.748,-.033,.118,chalk)
    for(const [y,h,w] of [[.06,.22,.186],[3.56,.116,.16],[3.68,.083,.192],[3.76,.051,.219]]){
      f.block(f.finish,a-w,a+w,y,y+h,-.007,.215,shade)
    }
  }
  const point=(i,r,d)=>[x+r*Math.cos(i*Math.PI/20),3.74+r*Math.sin(i*Math.PI/20),d]
  for(const [r,s,d,col] of [[1.14,1.218,.182,chalk],[1.21,1.256,.161,shade],[1.25,1.319,.144,chalk]]){
    repeat(20,i=>{
      f.quad(f.finish,point(i,r,d),point(i,s,d),point(i+1,s,d),point(i+1,r,d),col)
      f.quad(f.detail,point(i,r,.073),point(i,r,d),point(i+1,r,d),point(i+1,r,.073),shade)
    })
  }
  f.quad(f.finish,[x-1.42,5.017,.01],[x+1.42,5.017,.01],[x+1.42,4.862,.787],[x-1.42,4.862,.787],bronze)
  for(const sign of [-1,1]){
    const p=x+sign*.812
    f.block(f.detail,p-.017,p+.017,4.933,5.23,.008,.076,iron)
    f.quad(f.detail,[p-.016,5.23,.07],[p+.016,5.23,.07],[p+.016,4.892,.679],[p-.016,4.892,.679],iron)
  }
}

// Spiral volutes join the two sides of the Ionic abacus. Upper corner capitals
// also have an outer crown of individual, folded leaves, not a texture band.
function volutes(f,x,y,d,composite){
  for(const s of [-1,1]){
    const point=(i,w)=>{
      const r=.195-.009*i+w,t=i*.601
      return [x+s*(.391-r*Math.sin(t)),y-.277+r*Math.cos(t),d+.542+i*.003]
    }
    repeat(18,i=>{
      f.quad(f.detail,point(i,-.021),point(i,.021),point(i+1,.021),point(i+1,-.021),i%4?chalk:shade)
    })
  }
  if(composite)repeat(14,i=>{
    const point=(j,r,h)=>[x+r*Math.cos(Math.PI*j/7),y-h,d+r*Math.sin(Math.PI*j/7)]
    const lower=point(i,.423,.614),mid=point(i,.511,.458),top=point(i,.576,.314)
    for(const s of [-1,1])f.quad(f.detail,lower,point(i+s*.389,.475,.435),top,mid,s>0?shade:chalk)
  })
}

// Three bays on either rounded corner. The old cinema's main entrance faces
// Bolshaya Morskaya, not the river. The centre of Nevsky has five straight bays.
function order(f,a,b,style){
  const rounded=style!=='centre',n=rounded?3:5,w=(b-a)/n
  const support=rounded?[.115,.846,1.154,1.846,2.154,2.885]:[0,1,2,3,4,5]
  centres(a,b,n,(l,r,x,i)=>{
    const cinema=style==='cinema'&&i===1
    if(cinema){
      f.opening(l,r,-.11,7.42,{door:true,top:4.83,arch:1.09,width:2.19,recess:.65,sash})
      bullseye(f,x,5.72,.56)
      gateway(f,x)
    }else{
      f.opening(l,r,-.11,3.33,{bottom:.16,top:2.51,width:1.47,door:i===1||(!rounded&&i===2),sash})
      f.opening(l,r,3.33,7.42,{bottom:3.86,top:6.36,width:1.59,rows:2,sash})
    }
    f.opening(l,r,7.42,13.46,{bottom:8.35,top:12.08,width:1.54,arch:.81,sash,rows:2})
    f.band(12.74,.19,.207,chalk,x-.92,x+.92)
    f.rosette(x,12.51,.293,.165,shade,9)
    if(rounded){
      f.opening(l,r,13.46,H,{bottom:14.26,top:15.96,width:1.39,rows:2,sash})
      f.rosette(x,14.02,.224,.128,chalk)
    }else{
      f.panel(f.body,l,r,13.46,H,0,f.wall)
      bullseye(f,x,15.07,.693)
    }
  })
  const edge=rounded?0:.79
  course(f,a-edge,b+edge,lowerCap,balcony-lowerCap,1.27,chalk)
  course(f,a-edge,b+edge,lowerCap+.096,.103,1.36,shade)
  course(f,a-edge,b+edge,balcony-.14,.14,1.41,chalk)
  centres(a-edge,b+edge,Math.round((b-a)/.67),(l,r,x)=>{
    f.block(f.detail,l+.06,r-.06,lowerCap+.28,balcony-.23,1.238,1.313,clay)
    f.block(f.detail,x-.178,x+.178,lowerCap+.384,balcony-.321,1.28,1.321,clay)
  })
  balustrade(f,a,b,balcony,1.31)
  for(const i of support){
    const x=a+w*i
    if(rounded)f.column(x,.09,lowerCap,.478,.65,chalk,'tuscan')
    else{
      // The centre uses panelled square piers below, not a second row of shafts.
      f.block(f.finish,x-.555,x+.555,-.04,lowerCap,-.08,1.03,clay)
      f.post(x,.61,.654)
      for(const y of [0,4.27,5.48,6.11])f.band(y,.156,1.16,chalk,x-.624,x+.624)
      for(const s of [-1,1]){
        const p=x+s*.406
        f.block(f.detail,p-.044,p+.044,.35,4.08,1.024,1.08,chalk)
      }
      for(const y of [.34,4.01])f.block(f.detail,x-.44,x+.44,y,y+.074,1.024,1.08,chalk)
      f.block(f.detail,x-.35,x+.35,4.61,5.3,1.02,1.07,chalk)
      f.block(f.detail,x-.28,x+.28,4.69,5.22,1.052,1.101,clay)
    }
    f.block(f.finish,x-.559,x+.559,balcony,balcony+.884,.093,1.258,chalk)
    f.block(f.detail,x-.371,x+.371,balcony+.213,balcony+.699,1.249,1.314,clay)
    f.column(x,balcony+.88,upperCap,.429,.65,chalk,'composite')
    volutes(f,x,upperCap,.65,true)
  }
  course(f,a-edge,b+edge,upperCap,H-upperCap,1.16,clay,-.19)
  for(const [y,h,d] of [[upperCap,.22,1.28],[upperCap+.265,.13,1.34],[H-.87,.16,1.29],
    [H-.45,.22,1.54],[H-.23,.24,1.65]])course(f,a-edge,b+edge,y,h,d,chalk,1.135)
  centres(a-edge,b+edge,Math.round((b-a)/.44),(l,r)=>{
    f.block(f.detail,l+.075,r-.075,H-.729,H-.449,1.147,1.427,shade)
  })
  course(f,a-edge,b+edge,H,attic-H,1.04,clay,-.44)
  course(f,a-edge,b+edge,attic-.12,.15,1.216,shade,.99)
  course(f,a-edge,b+edge,H+.07,.11,1.102,chalk,1.006)
  for(const i of support){
    const x=a+w*i
    f.block(f.finish,x-.082,x+.082,H+.1,attic-.09,.995,1.112,chalk)
  }
}

function corner(f,style){
  f.followContour()
  order(f,0,f.L,style)
}

function avenue(f){
  const a=f.L*.31,b=f.L*.69
  wings(f,0,a,true)
  wings(f,b,f.L)
  order(f,a,b,'centre')
}

function morskaya(f){
  // The change from coral to ochre is 450 pixels from the left-hand pair of columns.
  const a=17.45
  wings(f,0,a)
  f.wall.copy(sand)
  const shoulder=(f.L-a)*.157,c=a+shoulder,d=f.L-shoulder
  for(const [l,r,n] of [[a,c,3],[c,d,13],[d,f.L,3]]){
    const centre=n===13
    centres(l,r,n,(x0,x1,x,i)=>{
      const entry=!centre&&i===1
      f.opening(x0,x1,-.12,4.31,{bottom:.87,top:entry?3.53:3.13,
        width:entry?2.91:1.67,door:entry||i%4===2,arch:entry?.26:0,sash,recess:entry?.67:.36,rows:1})
      f.opening(x0,x1,4.31,8.43,{bottom:4.92,top:7.39,width:1.36,arch:centre?.163:0,trim:sand,sash})
      const peak=centre||i===1
      f.opening(x0,x1,8.43,13.12,{bottom:9.37,top:12.19,width:1.45,head:peak?'peak':false,sash})
      f.opening(x0,x1,13.12,H,{bottom:13.69,top:16.05,width:1.34,rows:2,sash})
      for(const y of [.69,1.33,1.92,2.54,3.18,3.82,4.42,5.03,5.64,6.25,6.86,7.47]){
        const r=(y>3.65&&y<4.83)?0:y<4.2?(entry?1.54:.93):.802
        for(const [l,h] of [[x0,x-r],[x+r,x1]])
          f.block(f.detail,l,h,y,y+.033,.002,.025,stone)
      }
      f.quad(f.finish,[x-.201,7.57,.156],[x+.201,7.57,.156],[x+.32,8.211,.156],[x-.32,8.211,.156],chalk)
      for(const y of [8.64,9.253])f.band(y,.085,.244,chalk,x-.97,x+.97)
      repeat(5,j=>{
        const p=x+(j-2)*.302
        f.block(f.detail,p-.054,p+.054,8.704,9.284,.037,.181,shade)
        f.block(f.detail,p-.095,p+.095,8.83,9.045,.058,.214,chalk)
      })
      if(centre&&i){
        f.column(x0,8.505,16.337,.443,.361,chalk,'ionic')
        volutes(f,x0,16.337,.361,false)
      }
    })
  }
  f.band(4.21,.148,.154,shade,a,f.L)
  f.band(8.204,.231,.48,chalk,a,f.L)
  f.band(8.42,.12,.87,shade,c,d)
  f.band(16.312,.185,.954,chalk,c,d)
  f.cornice(H,1.03,a,f.L)
}

// The extensive cast-iron marquee and brass collars are present on the contractor's
// photographs. The shop fit-out and lettering were deliberately not modelled.
function marquee(f,x,w){
  const a=x-w/2,b=x+w/2,h=3.63,d=2.28,r=w*.181
  f.block(f.finish,a,b,h,h+.127,-.04,d,iron)
  f.block(f.finish,a,b,h+.115,h+.173,2.218,d+.046,shade)
  for(const p of [a+.158,x-r,x+r,b-.158]){
    f.post(p,d-.194,.179)
    f.block(f.finish,p-.054,p+.054,.12,h,d-.25,d-.143,iron)
    f.block(f.finish,p-.137,p+.137,0,.29,d-.337,d-.058,stone)
    for(const y of [.29,1.58,h-.23,h-.124])f.block(f.detail,p-.092,p+.092,y,y+.092,d-.287,d-.108,gold)
    for(const v of [-1,1])f.beam(f.detail,p,h-.414,p+v*.439,h,.041,d-.227,d-.176,iron)
  }
  const point=(i,off)=>[x-r*Math.cos(i*Math.PI/16),h+(r*.693)*Math.sin(i*Math.PI/16),off]
  repeat(16,i=>{
    const p=point(i,d),q=point(i+1,d)
    f.quad(f.finish,point(i,-.03),point(i+1,-.03),q,p,iron)
    f.beam(f.finish,p[0],p[1],q[0],q[1],.094,d-.11,d+.071,iron)
    f.beam(f.detail,p[0],p[1],q[0],q[1],.022,d+.063,d+.076,gold)
  })
  centres(a,b,39,(l,c,s)=>{
    if(Math.abs(s-x)>r+.02)f.rosette(s,h+.245,.109,d,iron,6)
  })
}

function river(f){
  f.wall.copy(limestone)
  const w=f.L/21
  centres(0,f.L,21,(a,b,x,i)=>{
    const main=i>=18
    f.opening(a,b,-.12,3.98,{bottom:.45,top:3.26,width:main?2.59:2.13,
      door:main||i===4||i===13,rows:1,sash,recess:main?.47:.33})
    f.opening(a,b,3.98,7.9,{bottom:4.59,top:6.98,width:1.591,sash,trim:shade,rows:2})
    f.opening(a,b,7.9,12.97,{bottom:8.716,top:11.77,width:1.61,sash,head:'cap'})
    f.opening(a,b,12.97,H,{bottom:13.507,top:15.998,width:1.483,sash,trim:shade,rows:2})
    const y=12.221
    repeat(8,j=>{
      const x0=x-1.11+j*(2.22/8),x1=x0+2.22/8
      const h=t=>y+.28*(1-((t-x)/1.11)**2)
      f.beam(f.finish,x0,h(x0),x1,h(x1),.115,.005,.178,chalk)
    })
    f.rosette(x,12.228,.147,.194,shade,8)
    if(i===5||i===14)f.balcony(x,8.7,2.86)
    if(i){
      f.block(f.finish,a-.123,a+.123,7.78,H-.56,.014,.134,shade)
      f.block(f.detail,a-.069,a+.069,8.13,16.37,.121,.158,chalk)
      for(const y of [8.04,12.55,16.43])f.band(y,.109,.233,chalk,a-.219,a+.219)
    }
  })
  for(const y of [3.77,7.724,12.817,16.662])f.band(y,.152,.211,chalk)
  f.cornice(H,1.29)
  marquee(f,f.L-w*1.5,2.31*w)
  // Low standing-seam copper roof visible above the water-side cornice.
  f.quad(f.finish,[0,H,.0],[f.L,H,.0],[f.L,H+2.85,-4.24],[0,H+2.85,-4.24],patina)
  centres(0,f.L,82,(a,b,x)=>{
    f.quad(f.detail,[x-.02,H,.034],[x+.02,H,.034],[x+.02,H+2.88,-4.24],[x-.02,H+2.88,-4.24],iron)
  })
}

export function registerChicherin(register){
  register('r7087428',H,4,'#e69779','Дом Чичерина / Невский, 15',[
    [0,21,river],[21,18,f=>wings(f,0,f.L,true)],[18,14,corner,'river'],
    [14,10,avenue],[10,4,corner,'cinema'],[4,1,morskaya],
  ],'#5b7766')
}
