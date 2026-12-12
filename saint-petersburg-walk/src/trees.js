import * as T from 'three'
import { canvas, texture, Instances, Batch } from './geometry.js'
import { random } from './geography.js'

// A woody skeleton with parted, irregular crowns. The clustered sprays are cut
// out at the leaf level, not clipped to a sphere or drawn as full-tree sprites.
function sprayMap() {
  const c=canvas(256,256),rng=random(82913)
  function twig(x,y,angle,n,len) {
    const a=angle+(rng()-.5)*.49
    const u=x+Math.sin(a)*len,v=y-Math.cos(a)*len
    c.lineWidth=.6+n*.48;c.strokeStyle='#483725'
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
    if(n===0){
      for(let j=0;j<20;j++){
        const d=Math.sqrt(rng())*19, phi=rng()*Math.PI*2
        const tx=u+d*Math.cos(phi),ty=v+d*Math.sin(phi)
        if(tx<6||tx>250||ty<6||ty>248)continue
        const light=29+17*(1-ty/256)+20*rng()
        c.fillStyle='hsl('+(64+30*rng())+' 35% '+light+'%)'
        c.beginPath();c.ellipse(tx,ty,2.1+rng()*3.5,1.3+rng()*2.2,a+phi,0,Math.PI*2);c.fill()
      }
    }else{
      for(let j=-1;j<2;j++)twig(u,v,a+j*(.45+rng()*.42),n-1,len*(.46+.47*rng()))
    }
  }
  for(let i=0;i<6;i++)twig(127,223,(i-2.5)*.39,4,50+rng()*15)
  return texture(c.canvas)
}

function skeleton(seed,leaf,wood){
  const rand=random(seed), twigs=new Batch(), leaves=new Batch()
  const trunks=new Batch(),sprays=new Batch()
  const tone=new T.Color('#74604a'), a=new T.Vector3(),b=new T.Vector3()
  function limb(x,y,z,u,v,w,r0,r1,batch=twigs){
    const dir=new T.Vector3(u-x,v-y,w-z).normalize()
    a.crossVectors(dir,new T.Vector3(1,0,0)).normalize()
    b.crossVectors(dir,a)
    const n=batch===trunks?4:r0>.075?8:4
    function point(k,top){
      const theta=k*Math.PI*2/n
      const axis=top?[u,v,w]:[x,y,z]
      const radius=top?r1:r0
      return axis.map((c,i)=>c+radius*(a.getComponent(i)*Math.cos(theta)+b.getComponent(i)*Math.sin(theta)))
    }
    for(let i=0;i<n;i++)batch.quad(point(i,false),point(i+1,false),point(i+1,true),point(i,true),tone)
  }
  function tuft(x,y,z,size,yaw,up,color,batch=leaves) {
    const right=[Math.cos(yaw),0,Math.sin(yaw)]
    const rise=[-Math.sin(yaw)*Math.sin(up),Math.cos(up),Math.cos(yaw)*Math.sin(up)]
    function corner(i,j){
      return [x,y,z].map((c,k)=>c+size*(i*right[k]*.5+j*rise[k]*.55))
    }
    batch.quad(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),color)
  }
  limb(0,0,0,.06,3.8,.07,.22,.141)
  limb(.06,3.8,.07,-.15,7.9,.12,.15,.035)
  limb(0,0,0,-.15,7.9,.12,.22,.035,trunks)
  for(let i=0;i<18;i++){
    const t=i/18,phi=i*2.39+rand()*.45,h=2.3+t*4.85
    const spread=(1.03+rand()*1.66)*(.8+.3*Math.sin(t*5))
    const x=spread*Math.cos(phi),z=spread*Math.sin(phi),y=h+.76+rand()*1.15
    limb(0,h,0,x*.52,y-.59,z*.52,.085,.044)
    limb(x*.52,y-.59,z*.52,x,y,z,.051,.018)
    // At distance keep the same branch endpoints and hues; collapse each
    // nine-spray tuft to two crossed, broader sprays and one primary stem.
    if(i%3===0)limb(0,h,0,x,y,z,.095,.026,trunks)
    for(let j=0;j<4;j++){
      const d=rand()*.98,dir=phi+(rand()-.5)*4.2
      const u=x+d*Math.cos(dir),v=y-.26+rand()*1.22,w=z+d*Math.sin(dir)
      const sz=1.61+rand()*1.65
      const hue=new T.Color().setRGB(.49+rand()*.21,.50+rand()*.24,.32+rand()*.25)
        .multiplyScalar(.60+.54*t)
      const a=dir+rand()*2.7
      tuft(u,v,w,sz,a,rand()*.94-.46,hue)
      tuft(u,v,w,sz*.92,a+1.49,rand()*1.83-.75,hue)
      if(j===0){
        tuft(u,v,w,sz,a+.31,1.29,hue)
        tuft(x,y+.28,z,sz*1.35,a,.24,hue,sprays)
        tuft(x,y+.28,z,sz*1.32,a+1.49,-.38,hue,sprays)
      }
    }
  }
  const collector=new T.Group()
  return {
    farStem:trunks.mesh(collector,wood).geometry,farCrown:sprays.mesh(collector,leaf).geometry,
    stem:new Instances(twigs.mesh(collector,wood).geometry,wood),
    crown:new Instances(leaves.mesh(collector,leaf).geometry,leaf),
  }
}

export function treeNursery(){
  const leaf=new T.MeshLambertMaterial({map:sprayMap(),alphaTest:.485,side:T.DoubleSide,vertexColors:true})
  const wood=new T.MeshStandardMaterial({roughness:.88,vertexColors:true,side:T.DoubleSide})
  const trees=[skeleton(7313,leaf,wood),skeleton(24391,leaf,wood),skeleton(401,leaf,wood)]
  function add(x,z,height,width,angle,seed,rand){
    const tree=trees[seed%trees.length],tone=new T.Color().setRGB(.76+rand()*.3,.8+rand()*.33,.7+rand()*.34)
    for(const obj of [tree.stem,tree.crown])obj.add(x,0,z,width/7.9,height/11.2,width/7.9,tone,angle)
  }
  function finish(scene){
    for(const tree of trees){
      for(const m of tree.stem.build(scene,true,true,92,293))m.userData.lod={at:104,far:tree.farStem}
      for(const m of tree.crown.build(scene,true,false,92,345))m.userData.lod={at:104,far:tree.farCrown}
    }
  }
  return {add,finish}
}
