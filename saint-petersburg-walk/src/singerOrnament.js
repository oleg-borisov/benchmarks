import { each, both, deep, pale, copper, gold, dark, bronze, iron, warm, base, end } from './singerForms.js'
import { C } from './cityMasonry.js'

// Small raised block lettering. The sign follows the bend, including the serifs.
// No font download, no photo or alpha-tested sign rectangle.
const strokes={
  К:'0009 0450 0459', О:'104051584919080110', М:'0900255059', П:'09005059', А:'09203059 1545',
  Н:'0009 5059 0454', І:'2029 0040 0949', Я:'59501001041454 2409', З:'001040515344245558491909',
  И:'00095059', Г:'090050', Е:'50000959 0444', Р:'09004051534404', Ъ:'00202949585424',
  Д:'09075759 07105057', В:'090030414324043454585909', Ь:'00094958554404',
}
function lettering(f,x,y,d,w,h,text,color){
  const pitch=w/text.length
  Array.from(text).forEach((ch,j)=>{
    for(const segment of (strokes[ch]||'').split(' ')){
      const pt=i=>[x-w/2+pitch*(j+.144+Number(segment[i])*.134),y+h*(1-Number(segment[i+1])/9)]
      for(let i=2;i<segment.length;i+=2)
        f.beam(f.metal,...pt(i-2),...pt(i),h*.134,d,d+.022,color)
    }
  })
}

export function nameplate(f,a,b,d){
  const {box,solid}=f,x=(a+b)/2,y=8.396
  for(const [w,h,depth,c] of [[.06,.782,.029,bronze],[0,.67,.055,gold]])
    box(solid,a-w,b+w,y-.041-w,y+h-.041-w,d,d+depth,c)
  lettering(f,x,y+.095,d+.055,b-a-.144,.376,'КОМПАНІЯ ЗИНГЕРЪ',C('#8d3926'))
}

// Two symmetrical coils and a folded centre fan, after fig. 499, p. 81.
// Only close-range filigree; distant rails keep the main mouldings and posts.
export function railing(f,l,r,y,d,projected=false){
  const {solid:b,metal:t,box,beam,blade}=f
  const x=(l+r)/2,w=(r-l)/2
  for(const h of [.043,.723,.829])box(b,l,r,y+h,y+h+.051,d-.057,d,iron)
  for(const u of [l,x-w*.57,x,x+w*.57,r])box(b,u-.023,u+.023,y,y+.851,d-.061,d,bronze)
  if(projected){
    for(const u of [l,r])box(b,u-.026,u+.026,y+.772,y+.86,-.15,d,iron)
    box(b,l-.01,r+.01,y-.151,y,d-1.42,d+.059,iron)
  }
  both(s=>{
    const coil=(i)=>{
      const r=.481-.019*i,a=i*.414
      return [x+s*w*(.64+r*Math.cos(a)),y+.417+.72*r*Math.sin(a)]
    }
    each(16,i=>beam(t,...coil(i),...coil(i+1),.033,d-.021,d+.014,bronze))
    beam(t,x,y+.69,x+s*w*.691,y+.119,.038,d,d+.03,bronze)
    each(4,j=>blade(t,x,y+.69,d,x+s*w*(.029+j*.118),y+.113+j*.05,d+.058,.035,gold))
    blade(t,x+s*w*.61,y+.39,d,x+s*w*.836,y+.524,d+.023,.055,gold)
  })
}

// Winged figures over projecting brackets. Small asymmetric profiles replace
// missing side views: no texture sheets hung in front of this balcony.
export function figure(f,x,d,s) {
  const {solid:b,metal:t,loft,oval,blade}=f
  const y=16.92
  loft(b,x,y,d,[[.024,.027,.039,.036*s],[.458,.22,.33,.111*s],
    [1.32,.37,.428,.076*s],[1.97,.41,.453,.024*s],[2.25,.331,.35,.045*s],
    [2.41,.247,.28,.09*s],[2.84,.388,.387,.093*s],[3.231,.335,.288,.128*s],
    [3.443,.145,.146,.204*s]],copper,14,6)
  oval(b,x+.216*s,y+3.578,d+.129,.234,.329,.28,pale,10)
  oval(t,x+.236*s,y+3.706,d+.031,.292,.293,.311,deep,10)
  for(let j=0;j<7;j++){
    const u=x+(.052*j-.135)*s
    blade(t,u,y+1.978+j*.065,d+.31,u-s*(.23-.04*j),y+.421+j*.123,d+.401,.084,j%2?pale:copper)
  }
  both(sign=>{
    const dir=sign*s
    each(6,j=>{
      const w=j*.072
      blade(b,x+dir*.057,y+2.335,d-.214,x+dir*(.412+.227*Math.sin(j/2)),y+3.7+w*1.98,d-.13,.15,j%2?deep:copper)
    })
    loft(t,x,y,d,[[3,.116,.103,dir*.283,.078],[3.4,.13,.115,dir*.486,.24],
      [3.771,.09,.098,dir*.471,.327],[4.241,.106,.114,dir*.317,.399]],pale,8)
    blade(t,x+dir*.286,y+4.064,d+.41,x+dir*.253,y+4.55,d+.391,.119,copper)
    blade(t,x+dir*.019,y+.439,d+.157,x+dir*.246,y+1.735,d+.576,.155,pale)
  })
}

// Scrolls from the bookshop's gilded iron doors and brackets. The bracket
// bends into the street; globe and stem have different x/y/z cross sections.
export function sconce(f,x,d) {
  const {solid:b,metal:t,bulb,loft,box,oval,blade}=f,PI=Math.PI
  box(b,x-.343,x+.343,2.117,5.301,d-.06,d+.029,end)
  loft(t,x,0,d+.163,[[2.146,.025],[2.255,.147],[2.321,.187],[2.469,.129],[2.557,.133],[2.674,.071],
    [2.786,.067],[3.992,.053],[4.415,.069],[4.521,.133],[4.868,.123],[4.997,.191],[5.061,.152],[5.156,.027]],gold,16)
  for(const [h,r] of [[2.669,.094],[3.826,.071],[4.459,.099],[4.726,.155]])
    loft(t,x,h,d+.163,[[-.036,r*.67],[-.016,r],[.019,r],[.037,r*.67]],bronze,12)
  // Two raised scrolls meet at the backplate instead of hanging in the air.
  for(const s of [-1,1])for(const [h,r] of [[2.46,.092],[4.916,.129]]){
    const p=i=>{
      const a=i*.482,R=r*(1-i*.048)
      return [x+s*(r*.989+R*Math.cos(a)),h+R*Math.sin(a)]
    }
    each(13,i=>f.beam(t,...p(i),...p(i+1),.027,d+.252,d+.326,gold))
  }
  both(s=>{
    each(4,j=>{
      blade(t,x,2.298,d+.154,x+s*(.069+.052*j),2.535+j*.079,d+.24,.052,gold)
      blade(t,x,4.788,d+.158,x+s*(.174+.03*j),5.31-j*.17,d+.238,.076,gold)
    })
  })
  const hook=Array.from({length:15},(_,j)=>{
    const a=PI*j/14
    return [4.654+.462*Math.sin(a),.059,.063,0,.512-.335*Math.cos(a)]
  })
  loft(t,x,0,d,hook,gold,12)
  loft(t,x,0,d+.848,[[4.227,.129],[4.286,.103],[4.355,.068],[4.42,.059],[4.514,.089],
    [4.553,.071],[4.63,.036],[4.69,.049]],gold,12)
  oval(bulb,x,4.105,d+.848,.176,.208,.176,warm,16)
  oval(t,x,3.892,d+.848,.062,.047,.061,gold)
}

export function bookshop(f,x,w,d){
  const {solid:b,trim:t,metal:m,box,oval,blade,beam}=f
  for(const sign of [-1,1]){
    const p=x+w*.236*sign
    box(b,p-w*.218,p+w*.218,0,3.44,d-.036,d+.016,dark)
    f.panel(f.pane,p-w*.187,p+w*.187,.394,3.284,d+.036,iron)
    for(const k of [-1,1])box(t,p+k*w*.192-.025,p+k*w*.192+.025,.188,3.434,d+.026,d+.089,gold)
    box(m,x+.11*sign-.025,x+.11*sign+.025,1.04,1.69,d+.063,d+.221,gold)
    for(let i=0;i<6;i++)blade(m,x+sign*w*.41,.371,d+.067,x+sign*w*(.383-i*.059),.58+i*.179,d+.12,.057,gold)
    const p0=x+sign*w*.448
    each(10,j=>{
      const y=.283+j*.521
      blade(m,p0,y,d+.07,p0-.137*sign,y+.293,d+.143,.044,gold)
      blade(m,p0,y,d+.089,p0+.059*sign,y+.313,d+.16,.033,bronze)
    })
  }
  const r=w*.362
  box(b,x-r,x+r,3.582,4.376,d+.029,d+.103,deep)
  for(const s of [-1,1]){
    const path=i=>[x+r*s*(i/10),4.212+.109*Math.cos(.595*i)]
    each(10,i=>beam(m,...path(i),...path(i+1),.042,d+.11,d+.243,gold))
    blade(m,x+s*.065,4.32,d+.121,x+s*.493,4.589,d+.233,.091,gold)
  }
  oval(m,x,4.376,d+.223,.156,.198,.143,gold,10)
  lettering(f,x,3.769,d+.146,r*1.41,.148,'ДОМ КНИГИ',gold)
}
