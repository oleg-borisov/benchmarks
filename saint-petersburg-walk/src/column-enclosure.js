// The present restoration, including the removable green sections on the
// outside. See COLUMN-DETAIL.md for the 2026 views and estimated spacings.
import { at, casting } from './column-foundry.js'

const iron=0x465854, edge=0x54675f, dark=0x36403d, warmer=0x6e5d52, green=0x1e6656
const pi=Math.PI, turn=pi*2

// Winged crest; a silhouette is retained when the viewer walks away.
// The more detailed version is shared by the corner and gateway uprights.
export function eagle(f,fine) {
  f.oval(0,.27,0,.098,.152,.073,iron,fine?9:5,fine?6:3)
  for(const s of [-1,1]) {
    const n=fine?8:4
    f.tube([[.032*s,.347,0,.053],[.073*s,.47,.008,.043],[.099*s,.511,.014,.042],
      [.159*s,.489,.02,.009]],0,edge,n)
    f.tube([[.041*s,.286,0,.059,.038],[.168*s,.344,0,.095,.042],[.285*s,.49,-.034,.095,.035],
      [.377*s,.659,-.072,.009]],0,iron,n)
    f.tube([[s*.04,.186,0],[s*.121,.097,.012],[s*.164,.133,.016]],.024,iron,n)
    if(!fine)continue
    for(let j=0;j<7;j++){
      const u=j/6
      f.tube([[.068*s,.295+.08*u,.036,.012],
        [s*(.189+.061*u),.292+.2*u,.068,.035,.017],
        [s*(.311+.072*u),.377+.253*u,.004,.005]],0,j%2?edge:iron,5)
    }
    f.oval(.104*s,.52,.039,.013,.012,.008,dark,5,3)
    f.oval(.158*s,.129,.03,.046,.054,.041,iron,6,4)
  }
  f.turned(0,0,[[0,.049],[.045,.055],[.1,.032],[.191,.056]],iron,6)
  f.turned(0,0,[[.422,.022],[.525,.019],[.556,.056],[.591,.064],[.63,.012]],warmer,7)
  if(!fine)return
  f.turned(0,0,[[.616,.023],[.67,.008]],edge,6)
  f.box(0,.653,0,.045,.009,.009,edge)
  f.oval(0,.27,.071,.077,.089,.028,warmer,9)
  f.tube([[-.06,.31,.095],[-.045,.244,.093],[0,.208,.094],[.04,.244,.093],[.06,.31,.095]],.007,edge,5)
}

function shoulderPost(f,fine) {
  const shape=fine?[[.052,.128],[.087,.14],[.109,.141],[.119,.12],[.168,.113],[.38,.093],
    [.425,.094],[.434,.108],[.454,.108],[.462,.1],[.952,.107],[.966,.12],
    [.991,.12],[1.003,.111],[1.228,.114],[1.238,.124],[1.267,.124],[1.274,.116],
    [1.73,.124],[1.742,.142],[1.767,.144],[1.8,.076],[1.83,.061]]:
    [[.052,.131],[.4,.098],[1.74,.125],[1.83,.061]]
  f.turned(0,0,shape,warmer,fine?14:8)
  if(fine){
    for(const y of [.119,.451,.972,1.249,1.745]) {
      const r=(y>1.3?.143:y>1?.126:y>.6?.12:.115)+.006
      f.turned(0,0,[[y-.008,r-.002],[y,r],[y+.008,r-.002]],dark,14)
    }
    f.tube([[-.182,1.121,0],[.182,1.121,0]],.046,warmer,12)
  }
}

function openwork(f,fine) {
  // Shallow arched fans and two rows of circular scrolls on the 2.4 m panels.
  const length=2.424,r=length/2
  for(const x of [-r+.027,r-.027]){
    f.turned(x,0,[[.002,.021],[1.048,.021],[1.085,.014]],green,5)
    if(fine)f.oval(x,1.065,0,.031,.034,.031,green,5,3)
  }
  for(const y of [.044,.174,1.03])f.box(0,y,0,length-.058,.022,.021,green)
  if(!fine)return
  const fan=(t,x=0)=>[x+1.123*Math.cos(t),.176+.786*Math.sin(t),0]
  f.tube(Array.from({length:15},(_,j)=>fan(pi*j/14)),.011,green,4)
  for(let j=1;j<=9;j++){
    const a=pi*j/10
    f.tube([[.108*Math.cos(a),.18+.108*Math.sin(a),0],fan(a)],.009,green,4)
  }
  function ring(x,y,r,n) {
    const p=Array.from({length:n+1},(_,j)=>[x+r*Math.cos(turn*j/n),y+r*Math.sin(turn*j/n),0])
    f.tube(p,.009,green,3)
  }
  ring(0,.177,.109,10)
  for(let j=-7;j<=7;j++)ring(j*.155,.109,.068,6)
  f.oval(0,.933,0,.076,.079,.014,green,9,3)
}

function spacing(f,fine){
  f.turned(0,0,[[.081,.015],[fine?1.313:1.602,.015]],iron,fine?5:3)
  if(!fine)return
  f.turned(0,0,[[1.31,.029],[1.397,.017],[1.436,.032,.018],[1.669,.002]],edge,5)
  if(fine){
    for(const s of [-1,1]){
      const points=[]
      for(let k=0;k<6;k++){
        const a=k*.93
        points.push([s*(.086-.087*Math.cos(a)*(1-k*.095)),.217+.066*Math.sin(a)*(1-k*.095),0])
      }
      f.tube(points,.009,iron,3)
    }
  }
}

function smallCrest(f,fine) {
  // The repeated eagles on the bars fold their wings down, unlike the big
  // eagles over each gateway. Do not instance the large bird at half scale.
  if(!fine){
    f.turned(0,0,[[0,.026],[.34,.174,.046],[.594,.016]],iron,4)
    return
  }
  f.turned(0,0,[[0,.045],[.108,.033],[.222,.106,.066],[.372,.069],[.51,.017],[.55,.049],[.615,.006]],iron,5)
  for(const s of [-1,1]){
    f.tube([[.029*s,.326,.003,.035],[.116*s,.461,.003,.039],[.186*s,.445,.012,.007]],0,edge,4)
    f.tube([[.05*s,.223,0,.041],[.151*s,.328,.012,.091,.044],[.21*s,.31,0,.061,.041],
      [.249*s,.144,0,.024,.014]],0,iron,5)
    f.tube([[s*.038,.14,0],[s*.121,.095,.023],[s*.163,.146,.015]],.027,edge,3)
  }
}
export function railings(origin,frame) {
  const braces=[],posts=[],crowns=[],fans=[],rods=[],small=[]
  const R=9.18, H=1.2
  for(let side=0;side<4;side++){
    const a=side*pi/2
    const pose=(x,y,z,rotation=0,scale=1)=>at(0,0,0,a).multiply(at(x,y,z,rotation,scale))
    const g=frame(0,0,a-.011)
    g.box(0,.042,R,R*2+.24,.105,.254,0xc3a493,'porphyry')
    for(let k=0;k<10;k++) fans.push(pose(-12.12+(k+.5)*2.424,0,12.12))
    for(const x of [-R,-H,H]){
      posts.push(pose(x,0,R))
      crowns.push(pose(x,1.816,R,x===-R?pi/4:0))
    }
    const rail=(x1,x2,gate)=>{
      for(const y of [.148,1.305])g.box((x1+x2)/2,y,R,x2-x1,.034,.047,iron,'metal')
      if(gate)for(const x of [x1+.161,x2-.161]) {
        g.box(x,.737,R,.04,1.151,.048,dark,'metal')
        g.box(x,1.261,R,.106,.066,.042,iron,'metal')
      }
    }
    for(const [x1,x2,n] of [[-R,-H,18],[-H,H,5],[H,R,18]]) {
      const d=(x2-x1)/(n+1)
      if(n===5){
        rail(x1,0,true);rail(0,x2,true)
        g.box(0,.737,R,.055,1.19,.068,warmer,'metal')
        g.box(0,1.088,R+.047,.10,.111,.038,warmer,'metal')
      } else rail(x1,x2,false)
      for(let k=0;k<=n;k++){
        braces.push(pose(x1+(k+.5)*d,0,R))
        if(k===n)continue
        const x=x1+(k+1)*d
        rods.push(pose(x,0,R))
        small.push(pose(x,1.312,R,0,.457))
      }
    }
  }
  casting(origin,'внешние секции',openwork,fans,17,142)
  casting(origin,'стойки ворот',shoulderPost,posts,36,250)
  casting(origin,'орлы ворот',eagle,crowns,32,220)
  casting(origin,'прутья решётки',spacing,braces,23,155)
  casting(origin,'балясины',f=>f.turned(0,0,[[.087,.016],[1.323,.016]],iron,5),rods,0,155)
  casting(origin,'малые орлы',smallCrest,small,17,112)
}

function luminaire(f,fine){
  const n=6
  f.turned(0,0,[[0,.047],[.068,.084],[.104,.163],[.13,.14],[.173,.078],[.234,.091]],warmer,10)
  f.turned(0,0,[[.229,.128],[.759,.284]],0xb89470,n)
  f.turned(0,0,[[.746,.303],[.777,.306],[.794,.245],[.894,.13],[.912,.082],
    [.963,.085],[.976,.105],[.997,.081],[1.071,.035],[1.115,.005]],warmer,n)
  if(!fine)return
  for(let j=0;j<n;j++){
    const a=turn*j/n
    const p=(r,y)=>[r*Math.sin(a),y,r*Math.cos(a)]
    f.tube([p(.059,.137),p(.139,.246),p(.294,.761),p(.317,.831),p(.357,.843)],.014,dark,5)
    f.oval(...p(.357,.843),.021,.034,.021,warmer,5,3)
  }
}

// Four mapped standards. Each head is one taller lantern plus four side lights.
export function standards(origin,frame){
  const mapped=[[-10.83,-10.81],[11.07,-10.98],[11.13,10.12],[-10.58,10]]
  const lamps=[],poles=[]
  const c=Math.cos(.011), s=Math.sin(.011)
  for(const [x,z] of mapped) {
    const g=frame(x,z)
    for(const [y,w,h] of [[.102,1.036,.205],[.317,.922,.227],[.785,.692,.715],[1.18,.812,.126]]){
      g.box(0,y,0,w,h,w,0xb29083,'porphyry')
    }
    const pose=at(c*x-s*z,0,s*x+c*z,.011)
    poles.push(pose)
    lamps.push(pose.clone().multiply(at(0,5.956,0,0,1.16)))
    for(let j=0;j<4;j++) {
      const a=turn*j/4+.38
      lamps.push(pose.clone().multiply(at(1.09*Math.sin(a),4.946,1.09*Math.cos(a),-a)))
    }
  }
  casting(origin,'фонари',luminaire,lamps,45,300)
  casting(origin,'торшеры',(f,fine)=>{
    const shaft=[[1.221,.218],[1.318,.239],[1.355,.195],[1.432,.164],[1.689,.131],
      [1.811,.153],[1.892,.112],[4.168,.078],[4.269,.116],[4.313,.096],
      [4.464,.122],[4.537,.197],[4.582,.211],[4.643,.109],[4.76,.08],[5.961,.055]]
    f.turned(0,0,shaft,warmer,fine?16:8)
    if(fine)for(let k=0;k<12;k++) {
      const a=k*turn/12
      const p=r=>[r*Math.sin(a),r*Math.cos(a)]
      f.tube([[p(.115)[0],1.906,p(.115)[1]],[p(.082)[0],4.138,p(.082)[1]]],.009,warmer,5)
    }
    for(let j=0;j<4;j++){
      const a=turn*j/4+.38
      const p=(r,y)=>[r*Math.sin(a),y,r*Math.cos(a)]
      f.tube([p(0,4.76),p(.5,4.845),p(1.09,4.946),p(1.176,4.98)],.052,warmer,7)
      if(!fine)continue
      f.tube([p(.109,4.675),p(.223,4.588),p(.337,4.579),p(.428,4.613),p(.688,4.816),
        p(.823,4.842),p(.892,4.781),p(.848,4.74),p(.81,4.767)],.022,dark,6)
      f.tube([p(.087,4.718),p(.278,4.635),p(.417,4.7),p(.494,4.81)],.025,warmer,6)
      for(let k=0;k<6;k++)f.tube([p(.188+k*.128,4.78+.023*k),p(.31+k*.128,4.857+.023*k)],.017,warmer,4)
    }
  },poles,52,365)
}
