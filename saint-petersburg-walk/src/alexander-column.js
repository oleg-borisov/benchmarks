import * as T from 'three'
import { random } from './geography.js'
import { at, casting } from './column-foundry.js'
import { angel } from './column-angel.js'
import { railings, standards } from './column-enclosure.js'

const bronze=0x665f55, shade=0x514f49, highlight=0x877761, oxide=0x69736a
const tau=2*Math.PI

// Procedural rapakivi. The large ovate grains have pale rims; the mica and
// quartz between them are finer. A jointed paving tile must not repeat up
// the monolithic shaft. No photographic panel or remote file is required.
function rapakivi(){
  const n=512, pixels=new Uint8ClampedArray(n*n*4), rand=random(1834)
  for(let i=0;i<pixels.length;i+=4){
    const t=rand(), key=t<.24?.24:t<.43?.58:1
    const light=key*(.91+.26*rand())
    pixels[i]=203*light;pixels[i+1]=162*light;pixels[i+2]=149*light;pixels[i+3]=255
  }
  for(let k=0;k<2690;k++){
    const x=Math.floor(rand()*n), y=Math.floor(rand()*n)
    const w=2+rand()*5, h=w*(.65+.74*rand()), r=Math.ceil(w), s=Math.ceil(h)
    const red=rand(),tone=.75+.34*rand()
    for(let i=-s;i<=s;i++)for(let j=-r;j<=r;j++){
      const d=(j/w)**2+(i/h)**2
      if(d>1.06-.18*rand())continue
      const rim=d>.68
      const q=tone*(.76+.45*rand())*(rand()<.083?.38:1)
      const idx=4*(((y+i+n)%n)*n+(x+j+n)%n)
      pixels[idx]=q*(rim?202:161+51*red)
      pixels[idx+1]=q*(rim?179:125+36*red)
      pixels[idx+2]=q*(rim?171:119+23*red)
    }
  }
  const tex=new T.DataTexture(new Uint8Array(pixels.buffer),n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.colorSpace=T.SRGBColorSpace
  tex.generateMipmaps=true
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.anisotropy=4
  tex.needsUpdate=true
  return tex
}

function granite(origin){
  const map=rapakivi()
  const finish=new T.MeshStandardMaterial({map,roughness:.31,metalness:.038})
  // 25.50 m from +10.00 to +35.50, diameters 3.66 / 3.19 m.
  const body=new T.CylinderGeometry(1.595,1.83,25.5,88,1,true)
  const uv=body.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*8,uv.getY(i)*19)
  const shaft=new T.Mesh(body,finish)
  shaft.position.y=22.75
  shaft.name='Александровская колонна / монолит'
  shaft.castShadow=shaft.receiveShadow=true
  origin.add(shaft)

  const base=new T.BoxGeometry(6.65,1.934,6.65)
  const attr=base.attributes.uv
  for(let i=0;i<attr.count;i++){
    attr.setXY(i,attr.getX(i)*5,attr.getY(i)*(Math.abs(base.attributes.normal.getY(i))>.9?5:1.41))
  }
  const plinth=new T.Mesh(base,finish)
  plinth.name='Александровская колонна / гранит постамента'
  plinth.position.y=2.483
  plinth.castShadow=plinth.receiveShadow=true
  origin.add(plinth)
}

function capital(origin,frame){
  frame.box(0,36.963,0,4.965,.664,4.965,bronze,'metal')
  casting(origin,'капитель и полусфера',(f,fine)=>{
    const n=fine?72:32
    f.turned(0,0,[[35.494,1.592],[35.54,1.638],[35.606,1.646],[35.635,1.707],
      [35.682,1.721],[35.732,1.72],[35.818,1.817],[36.06,1.995],
      [36.345,2.139],[36.553,2.182],[36.636,2.212]],shade,n)
    f.turned(0,0,[[37.266,1.44],[37.315,1.444],[39.474,1.446],[39.509,1.515],
      [39.572,1.52],[39.641,1.669],[39.712,1.672],[39.76,1.605]],bronze,n)
    const cap=[]
    for(let j=0;j<=12;j++){
      const u=j/12*1.564
      cap.push([39.739+1.361*Math.sin(u),1.498*Math.cos(u)])
    }
    f.turned(0,0,cap,oxide,n)
    if(!fine)return
    for(let j=0;j<24;j++){
      const a=j*tau/24
      const pt=(d,y,b=0,...r)=>[Math.sin(a+b)*d,y,Math.cos(a+b)*d,...r]
      f.oval(...pt(2.027,36.243),.252,.38,.252,bronze,10,7)
      const U=[]
      for(let k=-5;k<=5;k++){
        const s=k/5
        U.push(pt(1.849+.431*s*s,35.849+.723*s*s,.127*s))
      }
      f.tube(U,.044,highlight,6)
      // Each row of leaves lies tangentially on the bronze half-sphere.
      for(let j=0;j<4;j++) {
        const d=.23*j, b=j%2?.13:0
        const tip=(v,offset)=>pt(1.514*Math.cos(d+v),39.739+1.373*Math.sin(d+v),b+offset)
        const leaf=Array.from({length:7},(_,i)=>tip(.019+.264*(i/6)**1.5,.117*(1-i/6)))
        for(let i=1;i<=6;i++)leaf.push(tip(.019+.264*(1-i/6)**1.5,-.117*i/6))
        f.tube(leaf,.018,shade,4)
      }
    }
    for(let j=0;j<108;j++){
      const a=j*tau/108
      f.oval(1.701*Math.sin(a),35.704,1.701*Math.cos(a),.053,.055,.053,highlight,5,3)
    }
  },null,102,612)
}

function cornerBird(f,fine){
  f.turned(0,0,[[0,.169],[.09,.197],[.26,.162,.204],[.419,.202,.191],
    [.593,.269,.211],[.791,.159,.138]],oxide,fine?12:6)
  for(const s of [-1,1]){
    f.tube([[.068*s,.629,.028,.118],[.146*s,.866,.02,.088],
      [.217*s,1.015,.071,.096],[.326*s,1.008,.124,.049],[.332*s,.945,.15,.014]],0,oxide,8)
    f.tube([[.095*s,.45,0,.148],[.322*s,.687,-.175,.195],
      [.655*s,.846,-.297,.213],[.883*s,.848,-.461,.086]],0,bronze,fine?11:6)
    f.tube([[.089*s,.307,.14,.079],[.153*s,.145,.213,.042],[.205*s,.131,.264,.023]],0,highlight,6)
    if(!fine)continue
    for(let j=0;j<11;j++){
      const u=j/10
      f.tube([[(.139+.666*u)*s,.617+.271*u,-.146-.244*u,.09,.069],
        [(.243+.66*u)*s,.359+.19*u,-.114-.294*u,.092,.058],
        [(.366+.68*u)*s,.064+.113*u,-.072-.548*u,.018,.02]],0,j%2?oxide:bronze,6)
    }
    f.oval(.207*s,1.037,.148,.019,.018,.019,shade,6,3)
    for(let j=0;j<4;j++)f.tube([[.026*s,.31+j*.09,.2],[.14*s,.437+j*.09,.165]],.027,highlight,5)
  }
}

function garland(f,fine){
  const arc=(t,y=0,z=0)=>[t*2.7,8.532+.37*t*t+y,2.802-.096*t*t+z]
  f.tube(Array.from({length:29},(_,j)=>arc(j/14-1)),.127,bronze,8)
  for(let s of [-1,1]){
    f.tube([arc(s,0,.02),arc(s*.96,.058,.068),arc(s*.944,.068,.12),arc(s*.959,.007,.187),
      arc(s*.925,-.121,.19)],.048,highlight,6)
  }
  if(!fine)return
  for(let j=-15;j<=15;j++){
    const t=j/16
    for(const s of [-1,1]){
      const a=t-.045,b=t+.054
      f.tube([[...arc(a,.035*s,.066),.025],[...arc(t,.096*s,.115),.086,.034],
        [...arc(b,.125*s,.072),.008]],0,(j+s)%3?oxide:highlight,6)
    }
    f.oval(...arc(t,0,.149),.057,.06,.045,bronze,6,4)
  }
}

function footing(origin,frame){
  // Separate grey stairs, dressed red stone, dark bronze socle, panel and cornice.
  for(const [lo,hi,w,col,type='metal'] of [
    [-.04,.207,10.22,0xafa097,'masonry'],[.207,.229,10.24,0x93867a,'masonry'],
    [.229,.526,9.37,0xaaa19b,'masonry'],[.526,.558,9.4,0xc0ada1,'masonry'],
    [.558,.849,8.579,0xae9a8d,'masonry'],[.849,.882,8.628,0xc0a799,'masonry'],
    [.882,1.189,7.805,0x987e6d,'masonry'],[1.189,1.221,7.848,0xb19889,'masonry'],
    [1.221,1.516,7.108,0xaa8879,'masonry'],
    [3.45,4.136,6.328,0x705f5d],[4.136,4.394,6.224,0x655b57],
    [4.394,4.466,6.387,bronze],[4.466,4.514,6.31,shade],[4.514,4.642,6.08,oxide],
    [4.642,4.733,5.792,bronze],[4.733,4.823,5.614,shade],
    [4.803,7.889,5.317,shade],[7.876,7.968,5.519,bronze],[7.968,8.128,5.754,oxide],
    [8.128,8.207,5.962,shade],[8.207,8.298,6.21,bronze],[8.298,8.342,6.37,highlight],
    [8.342,8.386,6.414,shade],[8.386,8.958,5.477,bronze],[8.958,9.461,5.258,0x675e57]
  ])frame.box(0,(lo+hi)/2,0,w,hi-lo,w,col,type)
  const birds=[],arcs=[]
  for(let i=0;i<4;i++){
    const angle=i*tau/4
    arcs.push(at(0,0,0,angle))
    const corner=angle+tau/8
    birds.push(at(-3.676*Math.sin(corner),8.888,3.676*Math.cos(corner),corner))
    const side=frame.child(0,0,angle)
    for(const y of [4.796,7.879])side.box(0,y,2.741,5.405,.122,.167,bronze,'metal')
    for(const x of [-2.633,2.633])side.box(x,6.339,2.712,.122,3.107,.145,bronze,'metal')
    side.columnRelief(['south','west','north','east'][i])
  }
  // Embossed horizontal mouldings cast along the edges of the podium.
  // Leave the central panels and all four curved surfaces of the bronze
  // reliefs unobstructed. Small repeats do not merit a separate far mesh.
  const grooves=[]
  for(const arc of arcs)for(let k=0;k<32;k++){
    grooves.push(arc.clone().multiply(at((k-15.5)*.177,0,0)))
  }
  casting(origin,'пояс пьедестала',f=>{
    f.tube([[0,4.505,3.125,.009],[0,4.552,3.122,.076,.044],
      [0,4.619,3.049,.071,.036],[0,4.667,2.902,.013]],0,oxide,5)
    f.tube([[0,4.528,3.151],[0,4.569,3.144],[0,4.635,3.076]],.009,highlight,4)
    f.tube([[0,8.007,2.868,.051],[0,8.091,2.893,.07],[0,8.133,2.917,.02]],0,bronze,5)
  },grooves,0,30)
  casting(origin,'угловые орлы',cornerBird,birds,45,330)
  casting(origin,'гирлянды',garland,arcs,42,270)
  casting(origin,'лавровый валик и северный венок',(f,fine)=>{
    f.turned(0,0,[[9.449,2.382],[9.511,2.412],[9.65,2.367],[9.777,2.249],
      [9.904,2.032],[9.987,1.917],[10.025,1.829]],oxide,fine?68:32)
    const pos=(u,h=0)=>[.453*Math.cos(u),8.984+.386*Math.sin(u),-2.674-h]
    f.tube(Array.from({length:33},(_,i)=>pos(tau*i/32)),.067,highlight,7)
    if(!fine)return
    for(let j=0;j<32;j++){
      const u=tau*j/32
      f.oval(...pos(u,.049),.052,.049,.043,j%2?oxide:bronze,6,3)
    }
    for(let j=0;j<54;j++){
      const a=tau*j/54
      const p=(u,y,r,...dims)=>[Math.sin(a+u)*r,y,Math.cos(a+u)*r,...dims]
      for(let row=0;row<2;row++){
        const v=row*.049, y=9.486+row*.226, r=2.426-row*.153
        f.tube([p(v,y,r,.019),p(v+.039,y+.102,r-.015,.097,.083),
          p(v+.092,y+.261,r-.142,.016)],0,j%2?bronze:oxide,6)
      }
    }
  },null,51,410)
}

export function alexanderColumn(work) {
  const centre=new T.Group()
  centre.name='Александровская колонна / литьё'
  centre.rotation.y=.011
  work.origin.add(centre)
  const frame=work.frame(0,0,-.011)
  granite(centre)
  footing(centre,frame)
  capital(centre,frame)
  angel(centre)
  railings(centre,work.frame)
  standards(centre,work.frame)
  work.flush('Александровская колонна')
}
