// Indexed castings in metres. Rows run from the bottom up and start on +Z.
// Keep the repeated ironwork in instance buffers, not individual scene nodes.
import * as T from 'three'

const tau = Math.PI * 2
const colours = new Map()
const radial = (n, fn) => Array.from({length:n}, (_, i) => fn(i * tau / n, i))
const unit = a => a.divideScalar(a.length() || 1)

export class Foundry {
  constructor() {
    this.xyz = []
    this.indices = []
    this.rgb = []
  }
  vertex(p, colour, light = 1) {
    if (!colours.has(colour)) colours.set(colour, new T.Color(colour))
    const c = colours.get(colour)
    this.xyz.push(...p)
    this.rgb.push(c.r * light, c.g * light, c.b * light)
  }
  loft(rows, colour, caps = true) {
    const n = rows[0].length, start = this.xyz.length / 3
    for (let i=0; i<rows.length; i++) {
      const row = rows[i]
      for (let j=0; j<n; j++) {
        this.vertex(row[j], colour)
        if (!i) continue
        const base = start + (i-1)*n
        const a = base+j, b = base+(j+1)%n
        this.indices.push(a, b, b+n, a, b+n, a+n)
      }
    }
    if (!caps) return
    const end = start + n * (rows.length-1)
    for (let j=1; j<n-1; j++) this.indices.push(start,start+j+1,start+j,end,end+j,end+j+1)
  }
  turned(x,z,profile,colour,n=12) {
    this.loft(profile.map(([y,r,d=r])=>radial(n,a=>[x+r*Math.sin(a),y,z+d*Math.cos(a)])),colour)
  }
  oval(x,y,z,w,h,d,colour,n=8,k=5) {
    const rows=[]
    for(let i=0;i<k;i++) {
      const a = (i/(k-1)-.5)*3.04
      rows.push([y+h*Math.sin(a),w*Math.cos(a),d*Math.cos(a)])
    }
    this.turned(x,z,rows,colour,n)
  }
  box(x,y,z,w,h,d,colour) {
    const rows=[y-h/2,y+h/2].map(yy=>[
      [x-w/2,yy,z+d/2],[x+w/2,yy,z+d/2],[x+w/2,yy,z-d/2],[x-w/2,yy,z-d/2]
    ])
    // Keep a hard seam on every edge of a flat bar. Sharing the corners
    // of adjacent faces would make the cross and railings look cylindrical.
    const corners=rows.flat()
    for(const face of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[0,3,2,1],[4,5,6,7]]) {
      const o=this.xyz.length/3
      for(const i of face)this.vertex(corners[i],colour)
      this.indices.push(o,o+1,o+2,o,o+2,o+3)
    }
  }
  // Parallel transport keeps a flat, tapered feather from twisting unexpectedly.
  tube(points, radius, colour, n=6) {
    const path = points.map(p=>new T.Vector3(...p))
    let axis
    const rows = path.map((p,i)=>{
      const t=unit(new T.Vector3().subVectors(path[Math.min(i+1,path.length-1)], path[Math.max(0,i-1)]))
      if(!axis)axis=Math.abs(t.z)<.92?new T.Vector3(0,0,1):new T.Vector3(0,1,0)
      axis=unit(axis.addScaledVector(t,-axis.dot(t)))
      const across = unit(new T.Vector3().crossVectors(t,axis))
      const halfWidth=points[i][3]??radius, depth=points[i][4]??halfWidth
      return radial(n,a=>p.clone().addScaledVector(axis,Math.cos(a)*depth)
        .addScaledVector(across,Math.sin(a)*halfWidth).toArray())
    })
    this.loft(rows,colour)
  }
  geometry() {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
}

export function at(x=0,y=0,z=0,turn=0,scale=1) {
  return new T.Matrix4().makeRotationY(-turn).scale(new T.Vector3(scale,scale,scale)).setPosition(x,y,z)
}

export function casting(parent, name, build, poses = null, lodAt = 0, range = Infinity) {
  const manufacture = fine => {
    const forge = new Foundry()
    build(forge,fine)
    return forge.geometry()
  }
  const geo=manufacture(true)
  const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.21})
  const m=poses?new T.InstancedMesh(geo,metal,poses.length):new T.Mesh(geo,metal)
  if(poses)poses.forEach((pose,i)=>m.setMatrixAt(i,pose))
  m.name='Александровская колонна / '+name
  m.castShadow=m.receiveShadow=true
  if(lodAt)m.userData.lod={at:lodAt,far:manufacture(false)}
  if(Number.isFinite(range))m.userData.range=range
  parent.add(m)
  return m
}
