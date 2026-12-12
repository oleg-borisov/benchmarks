import * as T from 'three'
import { Batch, Instances } from './geometry.js'
import { inside } from './geography.js'

export function addIronwork(scene, areas, collider, roadPolygons){
  const iron=new T.MeshStandardMaterial({roughness:.48,metalness:.27})
  const rails=new Instances(new T.BoxGeometry(),iron)
  const castings=new Instances(new T.CylinderGeometry(.42,.48,1,7),iron)
  const rings=new Instances(new T.TorusGeometry(.24,.027,4,12),iron)
  const globes=new Instances(new T.SphereGeometry(.5,10,7),new T.MeshStandardMaterial({roughness:.4,emissive:0xffe6c6,emissiveIntensity:.42}))
  const polished=new T.Color('#455048'),cast=new T.Color('#35403f'),ornament=new T.Color('#536059')
  const highlights=new T.Color('#a38f5b')
  function post(x,z,angle,lamp){
    castings.add(x,.58,z,.118,1.16,.118,cast)
    castings.add(x,.15,z,.17,.29,.17,cast)
    castings.add(x,1.12,z,.17,.072,.17,polished)
    if(!lamp)return
    collider.post(x,z,.22)
    castings.add(x,.58,z,.47,1.16,.47,cast)
    castings.add(x,3.05,z,.187,4.2,.187,cast)
    castings.add(x,1.04,z,.53,.13,.53,polished)
    for(const [h,w] of [[.26,.60],[.49,.52],[1.33,.36],[4.65,.31],[4.94,.39],[5.16,.61]]){
      castings.add(x,h,z,w,.135,w,polished)
    }
    for(let s=-1;s<2;s++){
      const a=x+s*.73*Math.cos(angle),b=z-s*.73*Math.sin(angle)
      const height=s===0?6.19:5.72
      if(s!==0){
        rails.add((x+a)/2,5.05,(z+b)/2,.89,.103,.106,cast,angle)
        rings.add((x+a)/2,4.75,(z+b)/2,1.32,1.32,1.32,ornament,angle)
      }
      castings.add(a,(height+4.66)*.5,b,.13,height-5+.23,.13,cast)
      castings.add(a,height-.28,b,.42,.13,.42,highlights)
      globes.add(a,height,b,.59,.65,.59,new T.Color('#f5edda'))
    }
  }
  for(const a of areas){
    if(a.type!=='bridge'||a.pier)continue
    const palace=a.id==='r3283437'
    const loop=a.rings[0]
    for(let i=0,j=loop.length-1;i<loop.length;j=i++){
      const [x,z]=loop[j], [u,v]=loop[i],len=Math.hypot(u-x,v-z)
      if(len<.15)continue
      const dx=(u-x)/len,dz=(v-z)/len, mx=(x+u)/2,mz=(z+v)/2
      if(!collider.water.near(mx+dz*1.3,mz-dx*1.3).some(r=>inside(mx+dz*1.3,mz-dx*1.3,r[0])))continue
      const angle=Math.atan2(-dz,dx)
      const intervals=Math.ceil(len/2.5)
      for(const h of [.185,.86,1.055]){
        rails.add(mx,h,mz,len+.053,h===1.055?.086:.052,.087,polished,angle)
      }
      for(let k=0;k<intervals;k++){
        const dis=k*len/intervals
        post(x+dx*dis,z+dz*dis,angle,palace&&len>21&&k===Math.floor(intervals/2))
        if(len<.8)continue
        for(let l=1;l<10;l++){
          const d=dis+l*len/intervals/10
          const a=x+d*dx,b=z+d*dz
          rails.add(a,.54,b,.036,.69,.038,cast,angle)
          if(palace&&l%2===1){
            rings.add(a,.57,b,.86,1.07,.86,ornament,angle)
            castings.add(a,.59,b,.08,.096,.08,highlights)
          }
        }
      }
    }
  }
  rails.build(scene,true,true,120,176);castings.build(scene,true,true,120,155)
  rings.build(scene,true,true,120,96);globes.build(scene,true,true,140,266)
  const kerbs=new Batch(),color=new T.Color('#98938a')
  for(const polygon of roadPolygons)for(const ring of polygon){
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [x,z]=ring[j],[u,v]=ring[i],len=Math.hypot(u-x,v-z)
      // Skip tile seams; non-feature edges coincide exactly with the tiling grid.
      if(len<.38||(Math.abs(x-u)<.005&&Math.abs(x/260-Math.round(x/260))<.0001)||
          (Math.abs(z-v)<.005&&Math.abs(z/260-Math.round(z/260))<.0001))continue
      kerbs.strip(x,z,u,v,.176,.085,color,1,.028)
      kerbs.quad([x,0,z],[u,0,v],[u,.084,v],[x,.084,z],color)
    }
  }
  kerbs.mesh(scene,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.7}),false,true)
}
