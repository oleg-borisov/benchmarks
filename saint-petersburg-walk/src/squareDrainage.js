import * as T from 'three'
import { contains, random } from './geography.js'

// Picked bright/recessed pairs on the outer border, *not* a periodic fill.
// tools/plaza_survey.py reports each raw pick and its snap onto the model.
export const slotCenters=[
  [80.420,-6.678,1.571],[80.421,-37.543,1.571],[20.746,-50.290,-3.142],
  [-21.085,-50.289,-3.142],[-80.425,-3.749,-1.571],[-64.690,24.395,-.964],
  [-46.028,51.258,-.964],[-25.621,77.664,-.674],[27.511,76.021,.735],
  [47.398,49.284,.964],[65.900,22.649,.964],
]

function rounded(path,x,rx,ry,r) {
  path.moveTo(x-rx+r,-ry)
  path.lineTo(x+rx-r,-ry);path.quadraticCurveTo(x+rx,-ry,x+rx,-ry+r)
  path.lineTo(x+rx,ry-r);path.quadraticCurveTo(x+rx,ry,x+rx-r,ry)
  path.lineTo(x-rx+r,ry);path.quadraticCurveTo(x-rx,ry,x-rx,ry-r)
  path.lineTo(x-rx,-ry+r);path.quadraticCurveTo(x-rx,-ry,x-rx+r,-ry)
  return path
}

export function pairedOutlet() {
  const shape=rounded(new T.Shape(),0,.304,.272,.024)
  for(const s of [-1,1])shape.holes.push(rounded(new T.Path(),s*.129,.060,.216,.038))
  const plate=new T.ExtrudeGeometry(shape,{depth:.012,bevelSegments:1,curveSegments:3,
    bevelThickness:.002,bevelSize:.003}).rotateX(-Math.PI/2).translate(0,-.002,0)
  const {position,normal}=plate.attributes
  const patina=[],vary=random(317)
  for(let i=0;i<position.count;i++){
    const lift=position.getY(i)
    const abrasion=lift<0?.3:normal.getY(i)>.99?.8+.37*vary():1.46
    patina.push(abrasion,abrasion*(.89+.19*vary()),abrasion*(.88+.20*vary()))
  }
  plate.setAttribute('color',new T.Float32BufferAttribute(patina,3))
  return plate
}

export function addSquareOutlets(group,azimuth,stone) {
  const az=azimuth*Math.PI/180,c=Math.cos(az),s=Math.sin(az)
  const plates=new T.InstancedMesh(pairedOutlet(),new T.MeshStandardMaterial({
    vertexColors:true,roughness:.49,metalness:.49,normalMap:stone?.normalMap??null,
    normalScale:new T.Vector2(.29,.29)}),slotCenters.length)
  const recess=new T.InstancedMesh(new T.BoxGeometry(.535,.004,.499),
    new T.MeshStandardMaterial({color:0x100e0d,roughness:.97}),slotCenters.length)
  plates.name='Дворцовая / парные прорези в рамке мощения'
  recess.name='Дворцовая / углубления под прорезями'
  plates.receiveShadow=true;recess.receiveShadow=true
  const masks=[]
  slotCenters.forEach(([u,v,yaw],i)=>{
    const x=u*c+v*s,z=v*c-u*s
    const pose=new T.Matrix4().makeRotationY(az+yaw).setPosition(x,0,z)
    plates.setMatrixAt(i,pose)
    recess.setMatrixAt(i,pose.setPosition(x,-.001,z))
    const color=new T.Color(0x66544a).multiplyScalar(.94+.23*Math.cos(i*17))
    plates.setColorAt(i,color)
    const ring=[[-.301,-.269],[.301,-.269],[.301,.269],[-.301,.269]].map(([p,q])=>{
      const v=new T.Vector3(p,0,q).applyMatrix4(pose)
      return [v.x,v.z]
    })
    masks.push({x,z,ring})
  })
  group.add(plates,recess)
  return rings=>{
    if(rings.length===1)return rings
    return [...rings,...masks.filter(({x,z})=>contains(x,z,rings)).map(({ring})=>ring)]
  }
}
