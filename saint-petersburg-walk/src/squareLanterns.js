import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// OSM nodes on the three sides of the actual plaza, not the lights down the
// side streets. Model-space +X follows each row, not the world grid.
const staff=[[-41.58,97.07],[-4.5,106.72],[30.13,113.79],[61.06,106.11],
  [83.81,89.47],[99.97,61.21],[102.85,24.91],[102.85,-13.52]]
const guard=[[83.77,-91.95],[63.72,-119.32],[46.29,-142.97]]
const winter=[[-85.32,-50.69],[-65.53,-65.35],[-45.03,-80.21],[-25.91,-94.13],
  [-11.66,-104.39],[16.38,-124.52],[30.21,-137.39],[-98.07,-41.66],[-125.84,-21.31],[-137.54,-13.00]]
function stations(row,first,yaw) {
  return row.map(([x,z],i)=>{
    const a=row[Math.max(0,i-1)], b=row[Math.min(i+1,row.length-1)]
    return {id:'n'+(first+i),x,z,yaw:yaw??Math.atan2(a[1]-b[1],b[0]-a[0])}
  })
}
export const plazaPosts=[...stations(staff,11126126047),...stations(guard,11126126061,-.94),
  ...stations(winter,11126126064,36.04*Math.PI/180)]

// Traced in a vertical crop of the 2026 General Staff elevation. Keeping the
// original ordinates makes the lamp's profile and the arm curvature auditable.
// 594 px between cap and foot. Absolute height is a photo estimate, not a scan.
const scale=10.2/594
const Y=v=>(666-v)*scale

export function squareLamp(detailed) {
  const metal=[],glass=[]
  const n=detailed?20:8
  function turn(parts,x,profile,segments=n) {
    parts.push(new T.LatheGeometry(profile.map(([r,v])=>new T.Vector2(r*scale,Y(v))),segments)
      .translate(x*scale,0,0))
  }
  function scroll(points,r,steps) {
    const path=new T.CatmullRomCurve3(points.map(([x,y,z=0])=>new T.Vector3(x*scale,Y(y),z*scale)))
    metal.push(new T.TubeGeometry(path,steps,r*scale,detailed?7:4,false))
  }
  turn(metal,0,detailed?[
    [20,667],[20,664],[21.5,663],[21.5,661],[20,660],[18.7,659],[17.6,655],[16,650],
    [14.9,642],[14.5,628],[15,621],[16,617],[18,614],[19,614],[19,612],[17.5,611],
    [12,610],[10,608],[8,606],[8,604],[10,601],[14,598],[15.4,595],[15.4,592],
    [13,590],[10,588],[8,585],[6.4,578],[6,570],[9,569],[9,566],[7,565],[6.2,563],
    [7.6,561],[8,559],[6.5,556],[6,551],[7,549],[8.5,548],[8.5,546],[7,544],[6,537],
    [5.1,503],[4.3,353],[5,349],[7.5,345],[9,342],[9,339],[7.2,338],[5.3,337],
    [4.1,334],[3.6,316],[4.6,315],[4.6,312],[3.6,311],[3.2,292],[4.4,291],[4.4,288],
    [3.2,287],[3.4,283],[5.8,280],[5.8,278],[4.4,276],[3.15,275],[2.65,167],
    [3.3,164],[5,162],[5,159],[3.1,157],[3.1,146],[5,143],[8.2,141],[8.2,137],
    [5.9,135],[4.2,134],[3.8,129],[4.7,128],[4.7,126],[3.1,124],[2.2,121],
    [2.2,103],[6.5,102],[8,99],[8,96],[4,95]
  ]:[[21,667],[21,661],[15,647],[15,621],[19,612],[8,605],[15,594],[7,584],
    [5,520],[4.5,350],[8,341],[3.5,335],[2.8,146],[7,140],[2.4,133],[2.3,102],[7,98]])

  const segments=detailed?16:7
  glass.push(new T.SphereGeometry(13*scale,segments,detailed?12:5).translate(0,Y(85),0))
  for(const s of [-1,1]) {
    const x=54*s
    scroll([[0,140],[13*s,138],[22*s,128],[29*s,124],[39*s,108],[47*s,100],[56*s,100],
      [58*s,107],[55*s,112],[50*s,109],[53*s,108]],1.45,detailed?25:10)
    if(detailed){
      scroll([[0,136],[9*s,137],[16*s,134],[20*s,128],[26*s,126],[31*s,127]],1.2,10)
      scroll([[48*s,100],[55*s,99],[60*s,98],[61*s,96]],1.15,6)
      scroll([[0,314],[6*s,312],[10*s,305],[12*s,304]],.94,5)
    }
    turn(metal,x,detailed?[
      [12,150],[16,149],[17,147],[16,146],[14,146],[12,143],[8,141],[5,138],
      [4,136],[3.5,130],[5.5,129],[5.5,127],[3,126],[2.8,124],[1.2,122],
      [1.15,116],[3.5,114],[3,112],[1,109],[.9,107]
    ]:[[15.8,150],[16,146],[4.5,138],[3,129],[1.3,121],[1.3,108]],segments)
    turn(glass,x,detailed?[[0,164],[5,163],[9,161],[12.5,157],[13.7,153],[14,148]]:
      [[0,164],[11,160],[14,148]],segments)
  }
  if(detailed){
    // Raised ribs on the cast bell, not a shading map.
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8, c=Math.cos(a), s=Math.sin(a)
      scroll([[12*c,590,12*s],[9*c,587,9*s],[6.4*c,580,6.4*s],[5.7*c,573,5.7*s]],.74,4)
    }
  }
  return {metal:mergeGeometries(metal),glass:mergeGeometries(glass)}
}

export function addSquareLanterns(scene,obstacles) {
  const detail=squareLamp(true), distant=squareLamp(false)
  const materials={
    metal:new T.MeshStandardMaterial({name:'Литой чугун',color:0x36393b,metalness:.48,roughness:.36}),
    glass:new T.MeshStandardMaterial({name:'Palace Square: opal',color:0xf5f2e7,
      emissive:0xffe6be,emissiveIntensity:.2,roughness:.27}),
  }
  // One pair of batches per contiguous arc. Do not select full detail for
  // every lantern just because the camera is inside the square's bounds.
  for(const [a,b] of [[0,4],[4,8],[8,11],[11,18],[18,21]]) {
    for(const key of ['metal','glass']){
      const mesh=new T.InstancedMesh(detail[key],materials[key],b-a)
      mesh.name='Дворцовая площадь / трёхрожковые фонари / '+key
      mesh.userData.lod={at:26,far:distant[key]}
      mesh.castShadow=key==='metal'
      mesh.receiveShadow=true
      for(let i=a;i<b;i++){
        const {x,z,yaw}=plazaPosts[i]
        mesh.setMatrixAt(i-a,new T.Matrix4().makeRotationY(yaw).setPosition(x,0,z))
      }
      scene.add(mesh)
    }
  }
  for(const {x,z} of plazaPosts)obstacles.push(Array.from({length:12},(_,i)=>
    [x+.38*Math.cos(i*Math.PI/6),z+.38*Math.sin(i*Math.PI/6)]))
}
