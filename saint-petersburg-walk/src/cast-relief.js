// Coordinates in each source photo are calibrated once in tools/cast_profiles.py.
// The cast exists as geometry (including backs and returns) without a texture,
// a displacement shader, a CPU image readback or a per-frame tessellation pass.
import { castProfiles } from './cast-profiles.js'

// Corners: bottom left, bottom right, top left in the viewer's frame. For a
// tympanum the last point is its apex. Works with either facade orientation.
export function castGeometry(T, name, [origin, right, top], step = 1, inscription) {
  const { w, h, depth, back, uv, bytes } =
    typeof name === 'string' ? castProfiles[name] : name
  const sample = atob(bytes), triangular = uv.length === 3
  const p = new T.Vector3(...origin)
  const x = new T.Vector3(...right).sub(p)
  const y = new T.Vector3(...top).sub(p)
  if (triangular) y.addScaledVector(x, -.5)
  const front = new T.Vector3().crossVectors(x, y).normalize()
  const xyz = [], tex = [], faces = [], edges = new Map(), rear = []
  function add(u,v,d) {
    xyz.push(
      p.x+x.x*u+y.x*v+front.x*d,
      p.y+x.y*u+y.y*v+front.y*d,
      p.z+x.z*u+y.z*v+front.z*d,
    )
    for (let k=0;k<2;k++) {
      const a=uv[0][k], b=uv[1][k], c=uv[2][k]
      tex.push(triangular ? a*(1-u-v/2)+b*(u-v/2)+c*v :
        (a*(1-u)+b*u)*(1-v)+(uv[3][k]*(1-u)+c*u)*v)
    }
    return xyz.length/3-1
  }
  // With < 65536 front vertices, a pair of indices fits exactly in a JS number.
  // Remove interior half-edges; only exposed contours need vertical returns.
  function edge(a,b) {
    if (!edges.delete(b*65536+a)) edges.set(a*65536+b, true)
  }
  function face(a,b,c) {
    if (a<0 || b<0 || c<0) return
    faces.push(a,b,c)
    edge(a,b); edge(b,c); edge(c,a)
  }
  const clipped = name === 'admiralty-victory'
  let prev
  for (let j=0;j<=h;j+=step) {
    const inset=triangular ? w*j/(2*h) : 0
    const row=[]
    for (let i=inset;i<=w-inset;i+=step) {
      const s=sample.charCodeAt(j*(w+1)+i)
      if (!s) { row.push(-1); continue }
      const id=add(i/w,j/h,(s-1)*depth/254)
      row.push(id)
      if (clipped) rear[id]=add(i/w,j/h,-back)
    }
    if (prev) {
      if (!triangular) {
        for (let i=1;i<row.length;i++) {
          const a=prev[i-1],b=prev[i],c=row[i],d=row[i-1]
          if (a<0 || c<0) { face(a,b,d); face(b,c,d) }
          else { face(a,b,c); face(a,c,d) }
        }
      } else {
        // Each narrower row meets the exact rake; no staircase on the gable.
        const lower=prev.length-1, upper=row.length-1
        let a=0, b=0
        while (a<lower || b<upper) {
          if (b===upper || (a<lower && a+.5 <= b+.5+(lower-upper)/2)) {
            face(prev[a],prev[a+1],row[b]); a++
          } else {
            face(prev[a],row[b+1],row[b]); b++
          }
        }
      }
    }
    prev=row
  }
  // One fan closes convex casts. The outline of the two winged figures is
  // concave and perforated, so use the precise front triangulation in reverse.
  const centre = clipped ? -1 : add(.5, triangular ? 1/3 : .5,-back)
  if (clipped) {
    const count=faces.length
    for (let i=0;i<count;i+=3) faces.push(rear[faces[i]],rear[faces[i+2]],rear[faces[i+1]])
  }
  function copy(id, offset) {
    const i=3*id
    xyz.push(xyz[i]+offset*front.x,xyz[i+1]+offset*front.y,xyz[i+2]+offset*front.z)
    tex.push(tex[id*2],tex[id*2+1])
    return xyz.length/3-1
  }
  function base(id) {
    if (rear[id] !== undefined) return rear[id]
    const i=id*3
    const height=front.x*(xyz[i]-p.x)+front.y*(xyz[i+1]-p.y)+front.z*(xyz[i+2]-p.z)
    return rear[id]=copy(id,-back-height)
  }
  for (const key of edges.keys()) {
    const a=Math.floor(key/65536), b=key%65536
    const c=base(a), d=base(b)
    if (!clipped) faces.push(centre,d,c)
    // Split normals at the cast's lip, where the edge meets the face.
    const aa=copy(a,0), bb=copy(b,0), cc=copy(c,0), dd=copy(d,0)
    faces.push(aa,cc,dd,aa,dd,bb)
  }
  // Gilded lettering is a finish on the horizontal architrave, not a second
  // print of the sculpture. Reuse its map and draw in the same submission.
  if (inscription) {
    const k=xyz.length/3
    xyz.push(...inscription.xyz.flat())
    tex.push(...inscription.uv.flat())
    faces.push(k,k+1,k+2,k,k+2,k+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.setIndex(faces)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

export function mountCast(T, parent, name, corners, path, gain, inscription) {
  const material = new T.MeshStandardMaterial({
    roughness: name==='gate' || name==='isaac-doors' ? .64 : .87,
    color: new T.Color().setRGB(gain,gain*.985,gain*.963),
  })
  const mesh = new T.Mesh(castGeometry(T,name,corners,1,inscription), material)
  // Register before the asynchronous texture load: makeVisibility snapshots
  // the scene once. The second LOD is still a closed relief, never a billboard.
  mesh.userData.lod = {
    at: castProfiles[name].distance,
    far: castGeometry(T,name,corners, name==='isaac-doors' ? 3 : 4,inscription),
  }
  mesh.name = name
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  new T.TextureLoader().load(path, map => {
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    material.map = map
    material.needsUpdate = true
  })
  return mesh
}
