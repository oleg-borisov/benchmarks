// Winter Palace, south entrance. Registration is in each original photo's
// 960-wide coordinate space; positions on the model are approximate metres.
// Source photographs and CC BY 2.0 attribution: MATERIALS.md and credits.html.
// The same samples follow the geometry at all times of day and from any angle.
export const entrancePlates = {'winter-gate': 633.5, 'winter-iron': 1438}
import {capitalLeaves,shell,apron,soffitRelief} from './palace-relief.js'
import {windowCrown} from './palace-solid.js'
const gilt='winter-gate',ivory=0xeee7d9
export const southReturn=-117.5
export { palaceGate, palaceVault, palaceDetails, palaceBalcony } from './palace-solid.js'
const quad=(f,vertices,uv,light=1,type=gilt)=>f.quad(vertices,0xffffff,type,uv,light)

// The flared, voluted capital is a curved surface, not a flat ornament.
// The raised rings remain separate geometry for a correctly lit silhouette.
export function palaceCapital(f,x,y,z,r,details) {
  if(details){
    const u=f.p(x,0,z)[0]
    f.cyl(x,y-.52,z,r*1.04,.47,0xad7e3a,r*1.32,16,'masonry',true)
    const tile='Площадь '+Math.max(-1,Math.min(1,Math.round(u/63)))
    details.bay(tile,'капитель',f,x,2*r,unit=>capitalLeaves(unit,0,0,0,.5),y,z,2*r)
    return
  }
  const y0=y-.52,y1=y-.05
  for(let i=0;i<16;i++){
    const a=-Math.PI+i*Math.PI/8, b=a+Math.PI/8
    const p=(a,top)=>{
      const rad=r*(top?1.32:1.04)
      return [x+rad*Math.sin(a),top?y1:y0,z+rad*Math.cos(a)]
    }
    const uv=(a,top)=>[164+Math.sin(a)*(top?45:33),top?155:220]
    quad(f,[p(a,0),p(b,0),p(b,1),p(a,1)],[uv(a,0),uv(b,0),uv(b,1),uv(a,1)],1.26)
  }
}

// Plaster and actual stepped ribs. No projection of a photographed
// rosette or vault across the opening.
export function portalCeiling(f,x,r,spring,h,a,b,details) {
  const p=(angle,z)=>[x+r*Math.cos(angle),spring+h*Math.sin(angle),z]
  f.quad([p(a,.03),p(b,.03),p(b,-2.6),p(a,-2.6)],0xd6c9b4,'masonry',undefined,[.92,.92,.57,.57])
  if(a===0)details.add('Площадь 0',56,()=>soffitRelief(f,x,r,spring,h))
}

// Axis marks read at 1920 pixels width on Fedorov's two panoramas.
// Do not force the wider central bays onto a uniform window grid.
const arcSteps=8
const south=[77,108,165,193,221,261,301,345,386,415,444,512,539,
  597,635,673,713,748,781,838,888,924,961,1009,1064,1099,1133,1175,
  1214,1254,1290,1312,1337,1386,1412,1438,1493,1536,1579,1625,1655,
  1684,1737,1766,1793,1835]
const north=[169,208,248,286,326,376,424,464,505,545,596,636,676,716,758,
  800,841,883,927,972,1020,1066,1106,1147,1188,1229,1272,1313,1358,1406,
  1446,1486,1526,1575,1625,1665,1704,1743]

// The southern elevation has no photo skin, even in the distance. The
// coordinate marks are used only to position actual wall and glass.
export function palaceWindows(f,x0,x1,u0,u1,top,upperOnly,river,details,pier) {
  const name=river?'winter-river':'winter'
  const bottom=upperOnly?201.65:river?211.8:236
  const lx=u=>x0+(x1-x0)*(u-u0)/(u1-u0)
  const ly=v=>22.05-(22.05-(upperOnly?8.84:1.56))*(v-top)/(bottom-top)
  const ao=v=>.98-.23*(v-top)/(bottom-top)
  const [cx,,cz]=f.p((x0+x1)/2,0,0)
  const zone=cz>southReturn?'Площадь':cz<-271?'Нева':cx>0?'Восток':'Запад'
  const square=zone==='Площадь'
  const tile=zone+' '+(square?Math.max(-1,Math.min(1,Math.round(cx/63))):Math.round((zone==='Нева'?cx:cz)/63))
  const near=draw=>details.add(tile,56,draw)
  const paint=river?0x78a99d:0x84b6a8
  if(!upperOnly)near(()=>{
    const x=(x0+x1)/2,w=x1-x0
    f.box(x,.97,.056,w,1.31,.119,river?0x998876:0x849e8d)
    f.box(x,.716,.11,w,.082,.141,0xc7bba7)
    f.box(x,1.58,.11,w,.11,.187,0xd1c6b7)
  })
  const piece=(a,b,t,v,z=0)=>{
    if(v-t<.0001||b-a<.0001)return
    const light=[ao(v),ao(v),ao(t),ao(t)]
    if(!square)f.panel(lx(a),lx(b),ly(v),ly(t),z,name,[a,t,b,v],light)
    // Other elevations retain their legacy panorama at long range.
    const corners=d=>[[lx(a),ly(v),d],[lx(b),ly(v),d],[lx(b),ly(t),d],[lx(a),ly(t),d]]
    if(z===0){
      if(square)f.quad(corners(0),paint,'masonry',undefined,light)
      else near(()=>f.quad(corners(.014),paint,'masonry',undefined,light))
    }
    else near(()=>{
      const panes=[0x4c575c,0x444a4c,0x615e59,0x39464a,0x484c4e,0x596566]
      const tint=panes[Math.round(Math.abs(a*3+v))%panes.length]
      f.quad(corners(z+.009),tint,'glass',undefined,[.62,.65,1.08,1.13])
    })
  }
  const axes=river?north:south,middle=top<138
  // Top, bottom and rise of the arch in downwards plate coordinates.
  const ranges=river?[[136.8,149,3],[161.5,179,5],[193.8,211.45,5.2]]:
    upperOnly?[[148.8,161.65,3.8],[172.9,195.15,5.5]]:
    middle?[[149,161.65,3.3],[178,195.15,0],[217.9,235.6,4.7]]:
    [[153,166.5,3],[178.7,198,0],[218.2,235.6,4.7]]
  let last=u0,prevAxis
  for(const px of axes) {
    const u=px/2
    if(u<=u0||u>=u1)continue
    const radius=Math.min(u-u0-.25,u1-u-.25,river?4.7:upperOnly?5.25:middle?4.1:top>140?3.48:3.72)
    if(radius<2.1)continue
    const a=u-radius,b=u+radius
    if(river){
      if(prevAxis===undefined)pier(f,x0+.39,.34,.40)
      else if(lx(a)-lx(last)>1.03)pier(f,lx((prevAxis+u)/2),.34,.40)
      prevAxis=u
    }
    piece(last,a,top,bottom)
    const nominal=lx(b)-lx(u),profile=square?1:nominal<.77?.65:nominal>1.15?1.35:1
    const key=[top,upperOnly?'портал':river?'река':square?'главный':'фасад',profile].join('-')
    details.bay(tile,key,f,lx(u),nominal/profile,unit=>{
      for(const [i,[t,v,arch]] of ranges.entries()){
        windowTrim(unit,0,profile,ly(v),ly(t),ly(t+arch),i===2?-.298:-.255,i===2,square)
        if(i===2&&!river)basementGrille(unit,0,profile)
        if(square){
          if(i===2)apron(unit,0,ly(t)+.367,.245,profile*.838,.687,1)
          else shell(unit,0,ly(t)+.265,.23,profile*(i===0?.621:.74),i===0?.49:.634)
          if(i!==1)apron(unit,0,ly(v)-.274,.101,profile*.626,.336,-1)
        }
      }
    },0,0,1,square?unit=>{
      for(const [i,[t,v,arch]] of ranges.entries())
        distantMoulding(unit,ly(v),ly(t),ly(t+arch),i===2?-.264:-.221)
    }:null)
    let prev=top
    for(const [i,[t,v,arch]] of ranges.entries()) {
      piece(a,b,prev,t)
      const depth=i===2?-.298:-.255
      const x=lx(u),y0=ly(v),y1=ly(t),yc=ly(t+arch),r=lx(b)-x
      const haze=0xccbeaa
      for(const s of [-1,1]){
        const left=[x+s*r,y0,0],right=[x+s*r,yc,0]
        const jamb=[left,right,[right[0],yc,depth],[left[0],y0,depth]]
        if(s<0)jamb.reverse()
        f.quad(jamb,haze,'masonry',undefined,s<0?[.6,.6,1,1]:[1,1,.6,.6])
      }
      f.quad([[x-r,y0,0],[x+r,y0,0],[x+r,y0,depth],[x-r,y0,depth]],0xc8beac)
      if(!arch)f.quad([[x-r,y1,depth],[x+r,y1,depth],[x+r,y1,0],[x-r,y1,0]],0xb5ab9b)
      else {
        const point=k=>[u+radius*Math.cos(k*Math.PI/arcSteps),t+arch-arch*Math.sin(k*Math.PI/arcSteps)]
        for(let j=0;j<arcSteps;j++) {
          const A=point(j),B=point(j+1)
          const profile=[[lx(A[0]),ly(A[1]),0],[lx(B[0]),ly(B[1]),0]]
          f.quad([profile[0],profile[1],[profile[1][0],profile[1][1],depth],
            [profile[0][0],profile[0][1],depth]],0xb7aa95,'masonry',undefined,[.93,.93,.58,.58])
          const left=[B[0],t],right=[A[0],t]
          const corner=j===arcSteps/2-1?[B,A,right]:j===arcSteps/2?[B,A,left]:[B,A,right,left]
          const plaster=()=>f.quad(corner.map(([q,v])=>[lx(q),ly(v),square?0:.014]),paint,'masonry',undefined,ao(t))
          if(square)plaster()
          else {
            quad(f,corner.map(([q,v])=>[lx(q),ly(v),0]),corner,ao(t),name)
            near(plaster)
          }
        }
      }
      // The rectangular pane overlaps the spandrels on the *inside*.
      // No coplanar surface remains on the outside of its aperture.
      piece(a,b,t,v,depth)
      prev=v
    }
    piece(a,b,prev,bottom)
    last=b
  }
  piece(last,u1,top,bottom)
}

function windowTrim(f,x,r,y0,y1,yc,depth,ground,square) {
  const cream=0xe6dccc,stone=0xc4b5a2
  // Three visible sides of a frame rail. Its back is mortised into the
  // wall or pane, and its ends meet another rail, head or sill.
  function rail(x0,y0,z0,w,h,d,c){
    if(!square){f.box(x0,y0,z0,w,h,d,c);return}
    const l=x0-w/2,r=x0+w/2,b=y0-h/2,t=y0+h/2,a=z0-d/2,z=z0+d/2
    f.quad([[l,b,z],[r,b,z],[r,t,z],[l,t,z]],c)
    if(w<h){
      f.quad([[l,b,a],[l,b,z],[l,t,z],[l,t,a]],c)
      f.quad([[r,b,z],[r,b,a],[r,t,a],[r,t,z]],c)
    }else{
      f.quad([[l,b,a],[r,b,a],[r,b,z],[l,b,z]],c)
      f.quad([[l,t,z],[r,t,z],[r,t,a],[l,t,a]],c)
    }
  }
  // The outer moulding rises from the wall, not from the glass.
  for(const s of [-1,1]){
    rail(x+s*(r+.077),(yc+y0)/2,.057,.154,yc-y0,.154,cream)
    rail(x+s*(r+.169),(yc+y0)/2,.028,.042,yc-y0,.105,stone)
  }
  if(y1===yc)f.box(x,y1+.075,.065,r*2+.37,.15,.166,cream)
  else {
    for(let j=0;j<arcSteps;j++){
      const p=(k,d,z)=>{
        const angle=k*Math.PI/arcSteps
        return [x+(r+d)*Math.cos(angle),yc+(y1-yc+d)*Math.sin(angle),z]
      }
      const a=j,b=j+1
      f.quad([p(a,0,.136),p(a,.16,.136),p(b,.16,.136),p(b,0,.136)],cream)
      f.quad([p(a,0,.136),p(b,0,.136),p(b,0,0),p(a,0,0)],stone)
      f.quad([p(a,.16,0),p(b,.16,0),p(b,.16,.136),p(a,.16,.136)],ivory)
    }
    f.box(x,y1+.085,.114,.223,.275,.238,0xe4cfaa)
  }
  windowCrown(f,x,r,y1,ground,y1!==yc,square)
  if(ground){
    for(const s of [-1,1]){
      const u=x+s*(r+.256)
      f.box(u,(y1+y0)/2,.041,.19,y1-y0,.117,cream)
      f.box(u,y0+.11,.123,.241,.179,.231,stone)
      f.box(u,yc-.06,.127,.258,.139,.236,cream)
      f.box(u,y1-.076,.106,.256,.242,.183,0xd9c7a6)
    }
  }
  f.box(x,y0-.084,.063,r*2+.44,.15,.315,stone)
  f.box(x,y0-.016,.108,r*2+.50,.071,.382,cream)
  // The pane is .009 in front of its photographic far fallback.
  // Glazing bars are mortised between the inner jambs of the frame.
  const white=0xc8c0b2,z=depth+.034
  rail(x,(y0+y1)/2,z,.061,y1-y0,.079,white)
  const transom=y1===yc?y1-(y1-y0)*.28:yc
  rail(x,transom,z,r*2,.062,.083,white)
  if(y1!==yc) {
    for(const k of [1,3,5,7]){
      const angle=k*Math.PI/arcSteps
      f.bar([x,yc,z],[x+r*Math.cos(angle),yc+(y1-yc)*Math.sin(angle),z],.024,white,'masonry',.023,4)
    }
  }
  if(ground){
    for(const s of [-1,1])rail(x+s*r*.56,(yc+y0)/2,z,.032,yc-y0,.053,white)
    for(const a of [.33,.66])rail(x,y0+(yc-y0)*a,z,r*2,.035,.057,white)
  }
}


// Shallow basement lights below the first-storey sills. They are barred,
// unlike the large timber fanlights over them.
function basementGrille(f,x,r){
  const half=Math.min(.57,r*.74),z=.153
  const p=(j,d)=>[x+(half+d)*Math.cos(j*Math.PI/6),.83+(.474+d)*Math.sin(j*Math.PI/6),z]
  for(let i=0;i<6;i++) {
    const a=p(i,0),b=p(i+1,0)
    f.quad([[x,.83,.126],a,b],0x383735)
    f.quad([a,p(i,.094),p(i+1,.094),b],0xd0c3ac)
  }
  for(const s of [-.56,0,.56]){
    const h=.456*Math.sqrt(1-s*s)
    f.box(x+s*half,.82+h*.5,z+.015,.033,h,.035,0x766e5d)
  }
}

// From across the square the aperture and glass are unchanged. Only the
// number of moulding profiles drops: turned edge, arch, sill, projecting
// keystone and cross-bars replace individual volutes, never a photo.
function distantMoulding(f,y0,y1,yc,z){
  const stone=0xe6dccc
  for(const s of [-1,1])f.box(s*1.092,(yc+y0)*.5,.071,.184,yc-y0,.16,stone)
  const n=yc===y1?1:8
  const p=(j,r,d)=>[r*Math.cos(j*Math.PI/n),yc+(y1-yc+(r-1))*Math.sin(j*Math.PI/n),d]
  if(n===1)f.box(0,y1+.085,.078,2.38,.171,.172,stone)
  else for(let j=0;j<n;j++){
    f.quad([p(j,1,.15),p(j,1.19,.15),p(j+1,1.19,.15),p(j+1,1,.15)],stone)
    f.quad([p(j,1,.15),p(j+1,1,.15),p(j+1,1,.01),p(j,1,.01)],0xbaa993)
  }
  f.box(0,y0-.081,.127,2.47,.163,.285,stone)
  f.box(0,y1+.211,.155,.437,.287,.29,0xc09348)
  f.box(0,(y0+y1)/2,z,.074,y1-y0,.077,0xc8c0b2)
  f.box(0,y1===yc?y1-(y1-y0)*.28:yc,z,2,.073,.079,0xc8c0b2)
}
