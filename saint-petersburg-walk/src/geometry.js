import * as T from 'three'

export class Batch {
  constructor() { this.xyz=[]; this.rgb=[]; this.uv=[]; this.indices=[] }
  vertex(x, y, z, s, t, color) {
    this.xyz.push(x,y,z)
    this.uv.push(s,t)
    this.rgb.push(color.r, color.g, color.b)
  }
  quad(a,b,c,d,color,s0=0,t0=0,s1=1,t1=1) {
    const n=this.xyz.length/3
    this.vertex(...a,s0,t0,color); this.vertex(...b,s1,t0,color)
    this.vertex(...c,s1,t1,color); this.vertex(...d,s0,t1,color)
    this.indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  // All rings in ground plane; positive Y normals. Preserve interior courtyards.
  floor(rings,y,color,scale=1,angle=0) {
    const toVectors = ring => ring.map(([x,z])=>new T.Vector2(x,z))
    const outline = toVectors(rings[0]), holes = rings.slice(1).map(toVectors)
    const faces = T.ShapeUtils.triangulateShape(outline, holes)
    const n=this.xyz.length/3, a=Math.cos(angle)/scale,b=Math.sin(angle)/scale
    for (const ring of [outline,...holes]) {
      for (const {x,y:z} of ring) this.vertex(x,y,z,a*x+b*z,b*x-a*z,color)
    }
    for (const [i,j,k] of faces) this.indices.push(n+i,n+k,n+j)
  }
  strip(x,z,u,v,width,y,color,scale=1,pad=0) {
    const len=Math.hypot(u-x,v-z)
    if (len < .005) return null
    const a=(u-x)/len,b=(v-z)/len,rx=b*width/2,rz=-a*width/2
    x-=a*pad; z-=b*pad; u+=a*pad; v+=b*pad
    this.quad([x-rx,y,z-rz],[u-rx,y,v-rz],[u+rx,y,v+rz],[x+rx,y,z+rz],color,0,0,(len+2*pad)/scale,width/scale)
    return [[x-rx,z-rz],[u-rx,v-rz],[u+rx,v+rz],[x+rx,z+rz]]
  }
  mesh(scene,material,cast=true,receive=true) {
    if (!this.indices.length) return null
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    const m=new T.Mesh(g,material)
    m.castShadow=cast; m.receiveShadow=receive
    m.matrixAutoUpdate=false; scene.add(m)
    this.xyz=this.rgb=this.uv=this.indices=null
    return m
  }
}
export function texture(canvas) {
  const t=new T.CanvasTexture(canvas)
  t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=8
  return t
}
export function canvas(w,h) {
  const c=document.createElement('canvas')
  c.width=w; c.height=h
  return c.getContext('2d',{willReadFrequently:true})
}
export class Instances {
  constructor(geometry,material) { this.geometry=geometry; this.material=material; this.items=[] }
  add(x,y,z,sx,sy,sz,color,angle=0,lean=0) {
    this.items.push({x,y,z,sx,sy,sz,color,angle,lean})
  }
  build(scene,cast=true,receive=true,tileSize=220,maxDistance=Infinity) {
    const tmp=new T.Object3D(), tiles=new Map(), rendered=[]
    for (const e of this.items) {
      const key=Math.floor(e.x/tileSize)+','+Math.floor(e.z/tileSize)
      if(!tiles.has(key))tiles.set(key,[])
      tiles.get(key).push(e)
    }
    for(const list of tiles.values()){
      const mesh=new T.InstancedMesh(this.geometry,this.material,list.length)
      for(let i=0;i<list.length;i++){
        const {x,y,z,sx,sy,sz,color,angle,lean}=list[i]
        tmp.position.set(x,y,z); tmp.scale.set(sx,sy,sz)
        tmp.rotation.set(lean,angle,0,'YXZ');tmp.updateMatrix()
        mesh.setMatrixAt(i,tmp.matrix)
        if(color)mesh.setColorAt(i,color)
      }
      mesh.castShadow=cast;mesh.receiveShadow=receive
      mesh.computeBoundingSphere()
      mesh.userData.range=maxDistance
      mesh.matrixAutoUpdate=false;scene.add(mesh);rendered.push(mesh)
    }
    this.items.length=0
    return rendered
  }
}
