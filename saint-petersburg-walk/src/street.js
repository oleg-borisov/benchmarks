import { monumentLighting } from './illumination.js'
import * as T from 'three'
import { random, colorHash, bounds, contains } from './geography.js'
import { Instances } from './geometry.js'
import { treeNursery } from './trees.js'

export function addStreet(scene,data,collider){
  const iron=new T.Color('#262c2f'),base=new T.Color('#565457'), pale=new T.Color('#e6d9bb')
  const solid=new T.MeshStandardMaterial({roughness:.72})
  const glass=new T.MeshStandardMaterial({color:0xe9ddc9,emissive:0xffaf50,emissiveIntensity:.11,roughness:.31})
  const lamps=new Instances(new T.CylinderGeometry(.42,.27,1,6),glass)
  const box=new Instances(new T.BoxGeometry(),solid)
  const cylinder=new Instances(new T.CylinderGeometry(.47,.52,1,8),solid)
  const cone=new Instances(new T.CylinderGeometry(.05,.5,1,8),solid)
  const trees=treeNursery()
  const all=[...data.props]
  // Wooded polygons are mapped; individual crowns inside them are representative.
  const seeded=random(612)
  for(const a of data.areas.filter(a=>a.type==='forest')){
    const [x,z,u,v]=bounds(a.rings[0])
    for(let i=0;i<Math.min(150,Math.floor((u-x)*(v-z)/72));i++){
      const tx=x+seeded()*(u-x),tz=z+seeded()*(v-z)
      if(contains(tx,tz,a.rings))all.push({id:a.id+'_'+i,type:'tree',x:tx,z:tz})
    }
  }
  for(const p of all){
    const {x,z,type}=p
    if(Math.hypot(x,z)<21)continue
    if(type==='street_lamp'&&+p.id.slice(1)>=11126126047&&+p.id.slice(1)<=11126126073)continue
    const seed=colorHash(p.id),rand=random(seed),angle=p.direction!==undefined?p.direction*Math.PI/180:(seed%4)*Math.PI*.5+.63
    const offset=(u,v)=>[x+Math.cos(angle)*u+Math.sin(angle)*v,z-Math.sin(angle)*u+Math.cos(angle)*v]
    if(type==='tree'){
      const h=p.height??(8.7+rand()*6.5), w=h*(.51+rand()*.32)
      trees.add(x,z,h,w,angle,seed,rand)
      collider.post(x,z,h*.018)
    }else if(type==='street_lamp'){
      const h=p.height||5.3
      cylinder.add(x,h*.49,z,.13,h,.13,iron)
      // Subgrade footings: some mapped furniture sits on the lower asphalt.
      cylinder.add(x,.465,z,.30,1.11,.30,iron)
      for(const [y,w] of [[.11,.48],[.94,.39],[1.08,.27],[h-.52,.25],[h-.12,.31]])cylinder.add(x,y,z,w,.135,w,iron)
      lamps.add(x,h+.23,z,.67,.68,.67)
      cone.add(x,h+.73,z,.89,.34,.89,iron)
      cylinder.add(x,h+.96,z,.072,.25,.072,iron)
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2+.785
        cylinder.add(x+Math.sin(a)*.22,h+.26,z+Math.cos(a)*.22,.024,.72,.024,iron)
      }
      collider.post(x,z,.17)
    }else if(type==='bench'){
      const timber=new T.Color('#835337')
      for(let j=-1;j<=1;j++){
        const [u,v]=offset(0,j*.171)
        box.add(u,.47,v,1.84,.066,.148,timber,angle)
      }
      const [u,v]=offset(0,-.253)
      box.add(u,.81,v,1.84,.255,.057,timber,angle,-.16)
      for(const side of [-.68,.68]){
        const [a,b]=offset(side,0),[m,n]=offset(side,-.21)
        box.add(a,.24,b,.08,.47,.41,iron,angle)
        box.add(m,.62,n,.053,.69,.077,iron,angle,-.16)
      }
      for(const s of [-.66,0,.66])collider.post(...offset(s,0),.25)
    }else if(type==='waste_basket'){
      cylinder.add(x,.32,z,.445,.82,.445,iron)
      cylinder.add(x,.73,z,.49,.09,.49,base)
    }else if(type==='bus_stop'){
      cylinder.add(x,1.655,z,.095,3.49,.095,base)
      box.add(x,2.88,z, .62,.62,.16,new T.Color('#416d90'),angle)
      const [u,v]=offset(0,.1)
      box.add(u,2.90,v,.46,.39,.01,pale,angle)
    }else if(type==='fountain'){
      cylinder.add(x,.36,z,3.9,.70,3.9,base)
      cylinder.add(x,.723,z,3.44,.05,3.44,new T.Color('#567785'))
      cylinder.add(x,1.03,z,.5,.73,.5,iron)
      collider.post(x,z,1.95)
    }
  }
  scene.userData.canopyDetail=trees.finish(scene)
  for(const obj of [lamps,cylinder,box,cone])obj.build(scene,true,true,180,170)
  const monuments=monumentLighting(scene)
  return day=>{glass.emissiveIntensity=.1+2.6*(1-day);monuments(day)}
}
