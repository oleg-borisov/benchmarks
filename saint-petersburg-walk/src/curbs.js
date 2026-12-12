import * as T from 'three'
import { Batch } from './geometry.js'

export const carriagewayY=-.082
const tile=24
const key=(x,z)=>x*4096+z
const gridEdge=(a,b)=>Math.abs(a-b)<.005&&Math.abs(a/260-Math.round(a/260))<.0001

function pedestrianGrid(roads){
  const paths=new Map()
  for(const way of roads){
    if(way.tunnel||!['footway','path','pedestrian','steps'].includes(way.type))continue
    for(let i=1;i<way.path.length;i++){
      const [x,z]=way.path[i-1],[u,v]=way.path[i],length=Math.hypot(u-x,v-z)
      if(length<.1)continue
      const path={x,z,dx:(u-x)/length,dz:(v-z)/length,length,width:Math.min(5,way.width/2)}
      for(let a=Math.floor((Math.min(x,u)-2)/tile);a<=Math.floor((Math.max(x,u)+2)/tile);a++){
        for(let b=Math.floor((Math.min(z,v)-2)/tile);b<=Math.floor((Math.max(z,v)+2)/tile);b++){
          const index=key(a,b)
          if(!paths.has(index))paths.set(index,[])
          paths.get(index).push(path)
        }
      }
    }
  }
  return paths
}

// A sidewalk running along a road isn't a crossing. Only intersecting centre
// lines create a flush transition; these are estimates, not surveyed ramps.
function crossings(x,z,dx,dz,length,paths){
  const limits=[]
  for(const p of paths??[]){
    const det=dx*p.dz-dz*p.dx
    if(Math.abs(det)<.38)continue
    const a=p.x-x,b=p.z-z
    const s=(a*p.dz-b*p.dx)/det,t=(a*dz-b*dx)/det
    const half=p.width/Math.abs(det)
    if(t<-.5||t>p.length+.5||s< -half||s>length+half)continue
    limits.push([s-half,s+half])
  }
  return limits
}

// Standard 150 mm granite section, road on local +Z. Individual 5 mm joints,
// rounded-off top arrises and separate end faces survive a clay render.
export function edgeBlock(lowered){
  const g=new Batch(),lit=new T.Color(0xffffff),dark=new T.Color(0xc9c5c1)
  const bottom=carriagewayY-.002
  const section=lowered
    ?[[-.11,bottom],[-.11,.001],[0,.001],[.82,carriagewayY]]
    :[[-.122,bottom],[-.122,.002],[-.116,.007],[.011,.007],[.028,-.010],[.028,bottom]]
  const l=section.length
  const point=(i,side)=>{
    const [z,y]=section[i]
    return [side*(y>0?.494:.5),y,z]
  }
  for(let i=0;i<l;i++){
    const j=(i+1)%l
    const width=Math.hypot(section[j][0]-section[i][0],section[j][1]-section[i][1])
    g.quad(point(i,-1),point(j,-1),point(j,1),point(i,1),i===l-2?dark:lit,.077,.034,
      .077+width*.339,.458)
  }
  for(const side of [-1,1]){
    const k=g.xyz.length/3
    for(let i=0;i<l;i++)g.vertex(...point(i,side),.093+.01*i,.015,dark)
    for(let j=1;j<l-1;j++){
      if(side>0)g.indices.push(k,k+j,k+j+1)
      else g.indices.push(k,k+j+1,k+j)
    }
  }
  const geo=g.mesh(new T.Group(),undefined).geometry
  return geo
}

export function curbs(group,polygons,roads,granite){
  const backing=new Batch(),mortar=new T.Color('#726960')
  const paths=pedestrianGrid(roads),runs=new Map()
  for(const polygon of polygons)for(const ring of polygon){
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [x,z]=ring[j],[u,v]=ring[i],length=Math.hypot(u-x,v-z)
      if(length<.001||gridEdge(x,u)||gridEdge(z,v))continue
      backing.quad([x,carriagewayY,z],[u,carriagewayY,v],[u,0,v],[x,0,z],mortar)
      if(length<.24)continue
      const count=Math.max(1,Math.round(length/1.26)),step=length/count,dx=(u-x)/length,dz=(v-z)/length
      // Store runs of adjacent stones, not an Object3D per stone.
      for(let first=0;first<count;){
        const px=x+(first+.5)*step*dx,pz=z+(first+.5)*step*dz
        const index=key(Math.floor(px/tile),Math.floor(pz/tile))
        let end=first+1
        while(end<count){
          const qx=x+(end+.5)*step*dx,qz=z+(end+.5)*step*dz
          if(key(Math.floor(qx/tile),Math.floor(qz/tile))!==index)break
          end++
        }
        const openings=crossings(x,z,dx,dz,length,paths.get(index))
        if(!runs.has(index))runs.set(index,[])
        runs.get(index).push({x,z,dx,dz,step,first,end,openings})
        first=end
      }
    }
  }
  const wall=backing.mesh(group,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.8}),false,true)
  if(wall)wall.name='Борт / основание'
  const mat=new T.MeshStandardMaterial({map:granite.map,normalMap:granite.normalMap,
    normalScale:new T.Vector2(.47,.47),vertexColors:true,roughness:.68,side:T.DoubleSide})
  const blocks=[false,true].map(lowered=>{
    const mesh=new T.InstancedMesh(edgeBlock(lowered),mat,lowered?512:4096)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;mesh.frustumCulled=false
    mesh.name=lowered?'Борт / переход':'Борт / гранитные камни'
    group.add(mesh)
    mesh.count=0;mesh.visible=false
    return mesh
  })
  const matrix=new T.Matrix4(),tint=new T.Color()
  let prevX=Infinity,prevZ=Infinity,profile
  return function update(position,quality){
    const {x:cx,z:cz}=position
    if(profile===quality&&(cx-prevX)**2+(cz-prevZ)**2<2.25)return
    prevX=cx;prevZ=cz;profile=quality
    const range=({low:22,balanced:37,high:51,ultra:65})[quality]??37
    for(const mesh of blocks)mesh.count=0
    for(let a=Math.floor((cx-range)/tile);a<=Math.floor((cx+range)/tile);a++){
      for(let b=Math.floor((cz-range)/tile);b<=Math.floor((cz+range)/tile);b++){
        const lines=runs.get(key(a,b))
        if(!lines)continue
        for(const {x,z,dx,dz,step,first,end,openings} of lines){
          for(let i=first;i<end;i++){
            const along=(i+.5)*step,px=x+along*dx,pz=z+along*dz
            if((px-cx)**2+(pz-cz)**2>range**2)continue
            const lowered=openings.some(([lo,hi])=>along>=lo&&along<=hi)
            const m=blocks[+lowered],length=step-(lowered?0:.005)
            if(m.count>=m.instanceMatrix.count)continue
            matrix.set(dx*length,0,-dz,px, 0,1,0,0, dz*length,0,dx,pz, 0,0,0,1)
            const shade=.97+.14*Math.sin(px*63+pz*13)
            tint.setRGB(shade*1.14,shade*1.19,shade*1.25)
            m.setMatrixAt(m.count,matrix);m.setColorAt(m.count++,tint)
          }
        }
      }
    }
    for(const m of blocks){
      m.visible=m.count>0
      if(!m.visible)continue
      for(const attr of [m.instanceMatrix,m.instanceColor]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,attr.itemSize*m.count);attr.needsUpdate=true
      }
    }
  }
}
