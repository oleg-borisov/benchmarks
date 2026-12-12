// Only the return and two public elevations seen across Palace Square.
// See SQUARE-SIGHTLINES.md and tools/square_portico.py for the controls.
const wall=0xecc268, coursed=0xe2b45e, cream=0xfef5e0, stone=0xd9cdae
const base=0x938a7f, cap=0x595753, glass=0x344351, wood=0x4c3a2f
const red=0x9a403b, darkRed=0x722e2a, shadow=0x615341, iron=0x37362e
const turn=Math.PI/2
// Width is the chord between vertices 6 and 7 of the footprint. Height
// datums use a common fit to both faces; the corner shaft is shared.
export const corner={x:202.84,z:9.73,width:16.19,depth:16.33,inset:.64,
  podium:4.26,shaft:5.21,capital:13.29,attic:17.26}

// Windows are at z=-.22, behind the actual four returns of the opening.
// Build masonry only outside the opening; no façade rectangle over the glass.
function bay(f,x,size,bottom,top,sill,w,h,floor,door=false){
  const l=x-w*.5,r=x+w*.5,t=sill+h,p=(size-w)*.5
  const body=floor===0?coursed:wall
  f.rect(body,l-p/2,bottom,0,p,top-bottom)
  f.rect(body,r+p/2,bottom,0,p,top-bottom)
  if(sill>bottom)f.rect(body,x,bottom,0,w,sill-bottom)
  f.rect(body,x,t,0,w,top-t)
  for(const z of [l,r]){
    f.face(body,[[z,sill,0],[z,t,0],[z,t,-.25],[z,sill,-.25]],[.89,.78,.41,.38])
  }
  for(const y of [sill,t]){
    f.face(body,[[l,y,0],[r,y,0],[r,y,-.25],[l,y,-.25]],[.78,.78,.48,.48])
  }
  f.rect(door?wood:glass,x,sill,-.22,w,h,[.66,.86,1.76,1.23])
  if(door){
    for(const dir of [-1,1])for(const y of [.29,1.08]){
      f.joinery(0x865735,x+dir*w*.223,y,-.18,w*.372,y<1 ? .61 : 1.04,.075)
    }
    f.box(wood,x,sill,-.162,.053,h,.091)
    for(let i=0;i<3;i++)f.box(base,x,0,i*.257+.06,w+.25,.223-.071*i,.272)
  }else{
    f.joinery(wood,x,sill,-.161,.058,h,.111)
    for(const k of floor===1?[.34,.67]:[.63])f.joinery(wood,x,sill+h*k,-.168,w,.058,.103)
    f.box(stone,x,sill-.115,.015,w+.265,.121,.511)
  }
  if(floor===1){
    f.box(cream,x,t+.321,.156,w+.79,.155,.368)
    f.box(stone,x,t+.105,.07,w+.505,.246,.21)
    f.box(cream,x,t-.18,.12,.311,.488,.26)
    for(const d of [-1,1])f.joinery(stone,x+d*(w+.085)/2,sill,0,.104,h+.18,.115)
  }
}

function balustrade(f,x,y,z,w,n){
  f.box(stone,x,y,z,w,.135,.26)
  f.box(cream,x,y+.735,z,w,.146,.27)
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5)
    const post=()=>f.lathe(cream,u,z,[[y+.11,.093],[y+.233,.072],[y+.421,.108],[y+.736,.047]],5)
    if(i===0||i===n-1||i%4===0)post()
    else f.near(post)
  }
}

function support(f,x,z,cornerShaft){
  const {shaft,capital}=corner
  const r=cornerShaft ? .574 : .598,n=cornerShaft?14:12
  f.box(base,x,4.35,z,1.62,.24,1.62)
  f.box(cap,x,4.59,z,1.47,.24,1.47)
  f.lathe(base,x,z,[[4.81,.735],[4.88,.749],[5.02,.66],[5.084,.729],[5.19,.67],[shaft,.56]],n)
  f.lathe(cream,x,z,[[shaft,r,.75],[6.62,r*1.003],[11.74,r*.917],[capital,r*.887,.7]],n)
  f.lathe(cream,x,z,[[capital-.09,r*.915],[capital,r*.984],[13.381,r*.94,.73],[13.52,r*1.255]],n)
  f.box(stone,x,13.50,z,1.515,.212,1.515)
  f.box(cream,x,13.71,z,1.65,.105,1.65)
}

function mouldings(f,w,front,depth,attic){
  const center=front-depth*.5
  const slab=(c,y,h,d)=>f.box(c,0,y,center,w+d,h,depth+d)
  slab(stone,13.79,.156,.06)
  slab(wall,13.935,1.58,0)
  slab(cream,14.092,.131,.224)
  slab(cream,15.355,.13,.286)
  slab(stone,15.485,.254,.79)
  slab(cream,15.739,.189,1.105)
  slab(red,15.927,.091,1.19)
  if(attic){
    slab(wall,16.0,1.2,-.555)
    slab(darkRed,17.177,.083,-.318)
  }
}

function frieze(f,w,count,attic=false){
  const s=(w-1.26)/count
  for(let i=0;i<=count;i++){
    const u=-w*.5+.63+i*s
    f.box(cream,u,14.216,.066,.46,1.141,.135)
    f.box(cream,u,15.241,.207,.582,.242,.487)
    if(i<count)f.near(()=>f.box(stone,u+s/2,15.25,.211,.441,.214,.421))
    if(attic&&i%2===0)f.box(darkRed,u,16.126,-.237,.415,.143,.16)
  }
}

// A stepped granite podium turns the street corner. Above it the glass
// recedes by more than two metres; views between shafts end on real walls.
function returnFace(f,w,hand){
  const east=hand<0, half=w/2,deep=2.53
  const back=f.move(0,-deep)
  const spacing=(w-2*corner.inset)/5
  for(let i=0;i<3;i++){
    const door=east&&i===1
    bay(f,(i-1)*3.01,3.01,0,4.08,door ? .222 : 1.414,1.07,door?3.137:1.945,0,door)
    if(door)f.block(0,.289,1.32,.81)
  }
  for(const side of [-1,1]){
    f.rect(coursed,side*(half+4.515)*.5,0,0,half-4.515,4.08)
    f.box(iron,side*6.823,2.38,.086,.173,.518,.211)
    f.box(cap,side*6.823,2.57,.14,.275,.167,.264)
    const end=half-(side===hand?deep:0)
    back.rect(wall,side*(end+4.68)*.5,4.33,0,end-4.68,9.52)
    const U=side*(side===hand?end-.804:5.97)
    back.box(stone,U,11.31,.066,1.559,1.60,.156,.74)
    back.box(cream,U,12.84,.113,1.631,.115,.244)
    const p=t=>[U+Math.cos(t)*.463,12.104+Math.sin(t)*.485,.187]
    for(let j=0;j<12;j++)back.limb(cream,p(j*Math.PI/6),p((j+1)*Math.PI/6),.12,.102,5)
    back.orb(stone,U,12.105,.247,.251,.248,7)
  }
  for(let j=-1;j<=1;j++){
    bay(back,j*3.12,3.12,4.31,10.03,5.08,1.303,3.744,1)
    bay(back,j*3.12,3.12,10.03,13.86,11.095,1.066,1.643,2)
  }
  back.box(stone,-hand*deep*.5,9.44,.082,w-deep,.163,.208)
  balustrade(back,0,4.379,.201,10.445,34)
  for(let i=0;i<6;i++){
    if(!east&&i===5)continue
    support(f,-half+corner.inset+i*spacing,-corner.inset,true)
  }
  frieze(f,w,10,true)
}

function cornerPortico(f){
  const {x,z,width:w,depth:d}=corner
  const g=f.move(x-w/2,z-d/2)
  g.block(0,0,w,d)
  const pad=(col,y,h,e)=>g.box(col,0,y,0,w+e,h,d+e)
  pad(coursed,0,4.241,-.58)
  // Break the projecting granite skirt at the east-facing doorway.
  g.box(base,-.159,0,0,w-.166,.897,d+.152)
  for(const s of [-1,1])g.box(base,w/2-.097,0,s*(d/4+.304),.346,.897,d/2-.456)
  pad(stone,3.996,.128,.21)
  pad(cap,4.124,.136,.48)
  pad(base,4.26,.096,.244)
  g.box(wall,-1.416,4.33,-1.416,w-2.833,9.485,d-2.833)
  returnFace(g.move(0,d/2),w,1)
  returnFace(g.move(w/2,0,turn),d,-1)
  mouldings(g,w,d/2,d,true)
  // Low hipped roof clearly visible in the September 2025 view.
  const a=w/2-.186,b=d/2-.186
  const points=[[-a,17.23,b],[a,17.23,b],[a,17.23,-b],[-a,17.23,-b]]
  for(let k=0;k<4;k++)g.face(k%2?red:darkRed,[points[k],points[(k+1)%4],[0,18.79,0]])
}

function gabledPorch(f,w,d){
  f.block(0,-d*.5,w,d)
  f.box(coursed,0,0,-d*.5-.146,w,4.152,d-.292)
  f.box(base,0,0,-d*.5,w+.08,.89,d+.08)
  f.box(cap,0,4.061,-d*.5,w+.421,.195,d+.421)
  f.box(stone,0,4.244,-d*.5,w+.229,.15,d+.229)
  for(let j=0;j<12;j++)support(f,(j-5.5)*(w-2.07)/11,-.914,false)
  for(const sign of [-1,1]){
    const end=w*.5, edge=end-2.051-2.5*3.107
    f.rect(coursed,sign*(end-.24875),.88,0,.4975,3.212)
    f.rect(coursed,sign*edge/2,.88,0,edge,3.212)
    for(let i=0;i<3;i++)bay(f,sign*(end-2.051-i*3.107),3.107,.88,4.092,1.41,1.146,1.9,0)
    f.box(wood,sign*2.559,.112,.032,1.89,3.415,.093)
    f.box(stone,sign*2.559,3.511,.135,2.43,.178,.491)
  }
  mouldings(f,w,0,d,false)
  frieze(f,w,22)
  f.pediment(wall,0,15.995,.474,w+1.052,4.465,d+6.32,cream,stone,red)
}

// Explicit lower rustication, punched upper openings, tall roof stacks and
// drainage heads on the nine exposed axes before the east pediment.
function facade(f,w,d,n,westEnd=0){
  const mid=w*.5,step=w/n
  f.block(mid,-d/2,w,d)
  f.box(wall,mid,0,-d/2-.143,w,14.446,d-.286)
  f.box(base,mid,0,-d/2,w+.11,.89,d+.12)
  for(let i=0;i<n;i++){
    const u=step*(i+.5)
    bay(f,u,step,.87,4.215,1.385,1.13,1.94,0)
    bay(f,u,step,4.215,10.05,4.858,1.44,3.94,1)
    bay(f,u,step,10.05,14.04,11.377,1.23,1.84,2)
    f.box(cream,u,13.205,.044,1.573,.126,.159)
    balustrade(f,u,4.631,.114,1.68,6)
    for(let j=0;j<6;j++){
      const y=1.09+j*.509
      for(const sign of [-1,1])f.rect(stone,u+sign*(step+1.134)/4,y,.013,(step-1.134)/2,.035,.87)
    }
    if(i%3===0){
      const U=u-.5*step+.04
      f.lathe(0x9e7447,U,.084,[[.39,.116],[13.32,.115],[13.91,.236]],6)
      f.limb(darkRed,[U,13.91,.095],[U,14.462,.513],.109,.117,6)
    }
    // Yard-facing openings carried over on the replaced stretch of wall.
    const back=f.move(u,-d,Math.PI)
    for(const [y,h] of [[1.38,1.95],[4.86,3.94],[11.38,1.84]])back.rect(glass,0,y,.024,1.38,h)
  }
  for(const [y,h,t] of [[4.13,.14,.27],[4.545,.112,.121],[9.67,.132,.178],[13.823,.172,.33],[14.12,.464,.74]]){
    f.box(cream,mid,y,-d/2,w+t*.3,h,d+t)
  }
  const ridge=d*.5
  for(const k of [-1,1]){
    const a=mid-k*mid,b=mid+k*mid,z=k<0?-d-.35:.35
    f.face(k>0?red:darkRed,[[a,14.56,z],[b,14.56,z],[b,16.893,-ridge],[a,16.893,-ridge]])
  }
  for(let i=0;i<n;i+=3){
    const u=step*(i+.52)
    if(u<westEnd)continue
    f.box(coursed,u,16.12,-ridge,1.389,1.72,.929)
    f.box(cream,u,17.49,-ridge,1.55,.206,1.09)
    f.box(darkRed,u,17.69,-ridge,1.49,.348,.99)
    f.box(cap,u,18.038,-ridge,1.583,.081,1.081)
  }
}

export function visibleAdmiralty(f){
  cornerPortico(f)
  const front=f.move(130.10,7.61)
  facade(front,56.55,17.2,15,37.9)
  gabledPorch(front.move(19.05,7.43),37.9,7.52)
  const east=f.move(202.66,-6.59,turn)
  facade(east,48.65,18.33,9)
  facade(east.move(48.65,0),37.15,18.33,11,37.15)
  facade(east.move(85.8,0),40.28,18.33,8)
  gabledPorch(east.move(67.225,6.11),37.15,6.27)
}
