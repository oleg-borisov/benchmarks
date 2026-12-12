// Historic waterfront, metres, y up. See ADMIRALTY.md for measured vs. inferred details.
// Outline anchors and bearings from © OpenStreetMap contributors (ODbL).
import { visibleAdmiralty } from './squarePortico.js'
import { mountCast } from './cast-relief.js'
const PI = Math.PI
const TAU = 2 * PI
const { sin, cos, atan2, hypot } = Math
const lead = 0x536061, slate = 0x485455, shadow = 0x46423c
const bronze = 0x504b40, brass = 0xa1844d, gold = 0xffc753, paleGold = 0xffdf83
const yellow = 0xe9b864, cream = 0xfff0cf, stone = 0xd7cbb2, buff = 0xaf9671
const marble = 0xb5afa5, pale = 0xdad7ca, slab = 0x938a7f, pink = 0x856157
const granite = 0x87635b, glass = 0x344351, dark = 0x252a29
const polished = new Set([bronze, brass, gold, paleGold, glass, lead, 0x455b52, 0x46584e, 0x4b594e, 0x4c5c53])
const masonry = new Set([slab, pink])
function finishIndex(color) {
  return polished.has(color) ? 1 : masonry.has(color) ? 2 : color === granite ? 3 : 0
}

// A repeatable, small aggregate map; no network textures or per-frame CPU work.
function aggregate(T,porphyry = false) {
  let state = 48271
  const rand = () => (state = (state * 16807) % 2147483647) / 2147483647
  const size = porphyry ? 512 : 256
  const pixels = new Uint8Array(size * size * 4)
  const grids = [4, 16, 64].map(n => Array.from({ length: n * n }, rand))
  function stratum(grid, u, v) {
    const n = Math.sqrt(grid.length)
    const i = Math.floor(u * n), j = Math.floor(v * n)
    const tx = u * n - i, ty = v * n - j
    const a = i + j * n, b = (i + 1) % n + j * n
    return (grid[a] * (1 - tx) + grid[b] * tx) * (1 - ty) +
      (grid[(a + n) % grid.length] * (1 - tx) + grid[(b + n) % grid.length] * tx) * ty
  }
  for (let i = 0; i < size * size; i++) {
    const u = (i % size) / size, v = Math.floor(i / size) / size
    const c = 219 + stratum(grids[0], u, v) * 12 + stratum(grids[1], u, v) * 11 +
      stratum(grids[2], u, v) * 5 + rand() * 8 - (rand() > .96 ? 14 : 0)
    if (porphyry) {
      // Small quartz grains and dark flecks on the polished rapakivi shafts.
      const speck = rand(), fleck = stratum(grids[2],u,v)
      const g = 151+47*rand()+51*stratum(grids[1],u,v) + 60*(fleck-.5)
      const t = speck < .044 ? 46+g*.21 : speck > .87 ? 241 : g
      pixels.set([Math.min(255,t+6),Math.min(255,t),Math.min(255,t+3),255], i*4)
    } else pixels.set([c,c,c,255],i*4)
  }
  const map = new T.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}

// Tile in metres. Diffuse maps here are used as *modulation* about their measured
// means, not as the paint colour. Retain the yellow render and rose-toned granite.
function finishes(T) {
  const grit = aggregate(T)
  function local(name, repeat) {
    if (typeof document === 'undefined') return grit
    const t = new T.TextureLoader().load('./assets/materials/'+name+'.webp')
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.repeat.set(repeat,repeat)
    t.anisotropy = 4
    return t
  }
  function mineral(asset, scale, normal, tint, roughness) {
    const settings = { vertexColors:true, map:local(asset,scale), roughness }
    if (typeof document !== 'undefined') {
      settings.normalMap = local(asset+'-normal',scale)
      settings.normalScale = new T.Vector2(normal,normal)
      settings.color = new T.Color(...tint)
    }
    return new T.MeshStandardMaterial(settings)
  }
  return [
    mineral('plaster', 3.8, .45, [1.73,1.79,1.96], .86),
    new T.MeshStandardMaterial({vertexColors:true,map:grit,metalness:.39,roughness:.31}),
    mineral('granite', 2.11, .65, [2.41,2.60,2.94], .65),
    new T.MeshStandardMaterial({vertexColors:true,map:aggregate(T,true),metalness:.06,
      color:new T.Color(1.16,1.18,1.16),roughness:.30}),
  ]
}

// Batch masses, mouldings, glazing and sculpture by surface type.
// Faces are authored in elevation coordinates: front +z, right +x, up +y.
function atelier(T, scene, materials, name, [ox, oz], rotation, obstacles) {
  const group = new T.Group()
  group.name = name
  group.position.set(ox, 0, oz)
  group.rotation.y = rotation
  const batches = materials.map(() => ({ xyz: [], rgb: [], uv: [], index: [], seams: [], trim: [] }))
  const colors = new Map(), panels = new Map()
  function vertex(batch, x, y, z, color, ao, u, v) {
    let c = colors.get(color)
    if (!c) { c = new T.Color(color); colors.set(color, c) }
    batch.xyz.push(x, y, z)
    batch.rgb.push(c.r * ao, c.g * ao, c.b * ao)
    batch.uv.push(u / 3.8, v / 3.8)
  }
  function frame(dx = 0, dz = 0, turn = 0) {
    const ca = cos(turn), sa = sin(turn)
    function move(x, z, yaw = 0) {
      return frame(dx + ca * x + sa * z, dz - sa * x + ca * z, turn + yaw)
    }
    function block(x, z, w, d) {
      const corners = [[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]
      obstacles.push(corners.map(([a,b]) => {
        const {origin: [u, v]} = move(a, b)
        return [ox + u * cos(rotation) + v * sin(rotation), oz - u * sin(rotation) + v * cos(rotation)]
      }))
    }
    function face(color, points, ao = 1) {
      const batch = batches[finishIndex(color)]
      const start = batch.xyz.length / 3
      const [x0, y0, z0] = points[0]
      const [x1, y1, z1] = points[1]
      const [x2, y2, z2] = points[2]
      const nx = Math.abs((y1-y0)*(z2-z0) - (z1-z0)*(y2-y0))
      const ny = Math.abs((z1-z0)*(x2-x0) - (x1-x0)*(z2-z0))
      const nz = Math.abs((x1-x0)*(y2-y0) - (y1-y0)*(x2-x0))
      const top = ny > Math.max(nx, nz)
      points.forEach(([x, y, z], i) => {
        vertex(batch, dx + ca*x + sa*z, y, dz - sa*x + ca*z, color, ao[i] ?? ao,
          !top && nx > nz ? z : x, top ? z : y)
      })
      for (let j = 1; j < points.length - 1; j++) batch.index.push(start, start + j, start + j + 1)
    }
    function rect(color, x, bottom, z, w, h, shade = 1) {
      const l = x-w/2, r = x+w/2, top = bottom+h
      face(color, [[l,bottom,z],[r,bottom,z],[r,top,z],[l,top,z]], shade)
    }
    // A solid extends from bottom to bottom+h, centred in plan at x,z.
    function box(color, x, bottom, z, w, h, depth, shade = 1) {
      const a = x-w/2, b = x+w/2, c = z-depth/2, d = z+depth/2, t = bottom+h
      const tone = [shade*.79,shade*.79,shade,shade]
      face(color, [[a,bottom,d],[b,bottom,d],[b,t,d],[a,t,d]], tone)
      face(color, [[b,bottom,c],[a,bottom,c],[a,t,c],[b,t,c]], tone)
      face(color, [[b,bottom,d],[b,bottom,c],[b,t,c],[b,t,d]], tone)
      face(color, [[a,bottom,c],[a,bottom,d],[a,t,d],[a,t,c]], tone)
      face(color, [[a,t,d],[b,t,d],[b,t,c],[a,t,c]], shade)
      face(color, [[a,bottom,c],[b,bottom,c],[b,bottom,d],[a,bottom,d]], shade*.71)
    }
    // A close sash has four returns and a back. Outside the detail radius
    // keep the facing course in the main batch; tile the invisible returns.
    function joinery(color, ...args) {
      const b = batches[finishIndex(color)], start = b.index.length
      box(color,...args)
      b.trim.push([start+6,b.index.length])
    }
    // Sub-pixel details share the same 32 m cells as the window returns.
    // Avoid a global extra mesh or a draw call per baluster.
    function near(draw) {
      const starts=batches.map(b=>[b.index.length,b.trim.length])
      draw()
      batches.forEach((b,j)=>{
        const [start,count]=starts[j]
        if(b.index.length>start){
          b.trim.length=count
          b.trim.push([start,b.index.length])
        }
      })
    }
    function strip(color, x0, y0, x1, y1, z, width) {
      const f = width*.5 / (hypot(x1-x0,y1-y0) || 1)
      const u = (y1-y0)*f, v = (x0-x1)*f
      face(color, [[x0+u,y0+v,z],[x1+u,y1+v,z],[x1-u,y1-v,z],[x0-u,y0-v,z]])
    }
    // Turn a profile. Separate strips retain hard edges at cornices and soft shafts.
    // profile = [[y,radius,shade], ...], positive winding from bottom to top.
    function lathe(color, x, z, profile, n = 12, phase = 0) {
      const batch = batches[finishIndex(color)]
      const start = batch.xyz.length / 3
      const cx = dx + ca*x + sa*z, cz = dz - sa*x + ca*z
      const span = TAU * Math.max(...profile.map(r => r[1]))
      for (let j=0; j<profile.length; j++) {
        const [y, radius, ao=1] = profile[j]
        const row = start + j*(n+1)
        batch.seams.push([row,row+n])
        for (let k=0; k<=n; k++) {
          const a = k * TAU / n + phase + turn
          vertex(batch,cx+sin(a)*radius,y,cz+cos(a)*radius,color,ao,span*k/n,y)
          if (j === 0 || !k) continue
          const a0 = row-n-2+k, b0 = a0+1
          if(profile[j-1][1] > .00001) batch.index.push(a0,b0,row+k)
          if(radius > .00001) batch.index.push(a0,row+k,row+k-1)
        }
      }
    }
    // A non-circular ruled surface. Shared normals keep the pleats rounded.
    function drape(color, height, segments, shape) {
      const b=batches[finishIndex(color)]
      for(let j=0;j<height;j++) {
        const row=b.xyz.length/3
        b.seams.push([row,row+segments])
        for(let i=0;i<=segments;i++) {
          const [x,y,z,shade]=shape(j,i*TAU/segments)
          vertex(b,dx+ca*x+sa*z,y,dz-sa*x+ca*z,color,shade,i*2.35/segments,y)
          if (i===0 || j===0) continue
          const a=row+i-segments-2
          b.index.push(a,a+1,row+i,row+i,row+i-1,a)
        }
      }
    }
    // Caps are separate: the underside of an entablature must hide the sky
    // and a cut stone edge should not borrow the barrel's curved normals.
    function drum(color, x, y, z, radius, h, sides = 16) {
      lathe(color, x, z, [[y,radius,.82],[y+h,radius]], sides)
      const ring = Array.from({length:sides},(_,i) => [x+radius*sin(i*TAU/sides),y+h,z+radius*cos(i*TAU/sides)])
      face(color,ring)
      face(color,ring.reverse().map(([a,,b]) => [a,y,b]),.72)
    }
    function orb(color, x, y, z, rx, ry = rx, sides = 10) {
      lathe(color, x, z, [[y-ry,0],[y-ry*.68,rx*.74,.79],[y,rx],[y+ry*.68,rx*.74],[y+ry,0]], sides)
    }
    function arch(color, x, spring, z, r, wall, count = 18) {
      for (let i = 0; i < count; i++) {
        const a = i*PI/count, b = (i+1)*PI/count
        const point = (angle, radius) => [x+cos(angle)*radius, spring+sin(angle)*radius, z]
        face(color, [point(a,r),point(a,r+wall),point(b,r+wall),point(b,r)], [.8,1,1,.8])
      }
    }
    function dial(color, x, y, z, radius, n = 24) {
      const pts = Array.from({length:n}, (_,i) => [x+cos(i*TAU/n)*radius,y+sin(i*TAU/n)*radius,z])
      face(color, pts)
    }
    function cast(asset, vertices, lettering) {
      if (typeof document === 'undefined') return
      const transform = points => points.map(([x,y,z]) => [dx+ca*x+sa*z,y,dz-sa*x+ca*z])
      const inscription = lettering && { xyz:transform(lettering.xyz), uv:lettering.uv }
      mountCast(T,group,asset,transform(vertices),'./assets/materials/'+asset+'.webp',
        asset.startsWith('isaac-') ? 1.48 : 1.14,inscription)
    }
    // The four faces of the clock share their circular dial material.
    function reliefMap(asset, vertices, uvs, indices) {
      if (typeof document === 'undefined') return
      if(!panels.has(asset)) panels.set(asset,{xyz:[],uv:[],idx:[]})
      const {xyz,uv,idx}=panels.get(asset)
      const offset=xyz.length/3
      for(const [x,y,z] of vertices) xyz.push(dx+ca*x+sa*z,y,dz-sa*x+ca*z)
      uv.push(...uvs.flat())
      idx.push(...indices.map(i=>offset+i))
    }
    // A tapered solid between two arbitrary points for arms and carved branches.
    function limb(color, a, b, r0, r1, n=5) {
      const t = new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize()
      const i = new T.Vector3(Math.abs(t.z)>.91?1:0,0,Math.abs(t.z)>.91?0:1).cross(t).normalize()
      const j = new T.Vector3().crossVectors(t,i)
      function v(p,r,k) {
        const angle=k*TAU/n
        const u=r*cos(angle), w=r*sin(angle)
        return [p[0]+u*i.x+w*j.x,p[1]+u*i.y+w*j.y,p[2]+u*i.z+w*j.z]
      }
      for(let k=0;k<n;k++) face(color,[v(a,r0,k),v(a,r0,k+1),v(b,r1,k+1),v(b,r1,k)],[.8,.8,1,1])
    }
    function pediment(color, x, bottom, z, w, h, depth, rim, relief, roof=lead) {
      const l=x-w/2, r=x+w/2, peak=bottom+h, back=z-depth
      face(color, [[l,bottom,z],[r,bottom,z],[x,peak,z]], [.64,.64,.92])
      face(roof, [[l,bottom,z],[x,peak,z],[x,peak,back],[l,bottom,back]])
      face(roof, [[x,peak,z],[r,bottom,z],[r,bottom,back],[x,peak,back]])
      face(color, [[r,bottom,back],[l,bottom,back],[x,peak,back]])
      strip(rim,l,bottom,x,peak,z+.09,.38)
      strip(rim,x,peak,r,bottom,z+.09,.38)
      if (relief) {
        for (let i = -10; i <= 10; i++) {
          const height = (.68-Math.abs(i)*.061)*h
          const xx = x+i*w*.041, lean = (i%2?.13:-.13)*height
          face(relief, [[xx-w*.021,bottom,z+.09],[xx+w*.021,bottom,z+.09],
            [xx+lean+.24,bottom+height*.74,z+.18],[xx+lean-.24,bottom+height*.82,z+.18]], [.65,.8,1,.87])
          orb(relief,xx+lean,bottom+height*.88,z+.12,Math.min(height*.16,.28),height*.14,5)
        }
      }
    }
    return { origin: [dx, dz], move, block, face, box, rect, joinery, near, strip, lathe, drape, drum, orb, arch, dial, pediment, reliefMap, cast, limb }
  }
  function finish() {
    batches.forEach((b, i) => {
      if (!b.index.length) return
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(b.xyz, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(b.rgb, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2))
      g.setIndex(b.index)
      g.computeVertexNormals()
      g.computeBoundingSphere()
      // Match normals across the deliberate UV seam on each revolved profile.
      const n = g.getAttribute('normal')
      for (const [a,q] of b.seams) {
        const x = n.getX(a)+n.getX(q), y=n.getY(a)+n.getY(q), z=n.getZ(a)+n.getZ(q)
        const scale = 1/(hypot(x,y,z)||1)
        n.setXYZ(a,x*scale,y*scale,z*scale)
        n.setXYZ(q,x*scale,y*scale,z*scale)
      }
      const mesh = new T.Mesh(g, materials[i])
      if (b.trim.length) {
        // A world AABB around all 400 m of the Admiralty covers most of the
        // park. Use local cells so approaching one window does not turn on the
        // returns on every other wing. Vertex buffers and materials are shared.
        const cells = new Map(), main = [], p = new T.Vector3()
        const point = k => p.fromBufferAttribute(g.attributes.position,b.index[k])
        let cursor=0
        for (const [from,to] of b.trim) {
          while(cursor<from) main.push(b.index[cursor++])
          const {x,z}=point(from)
          const key=Math.floor((x+16)/32)+':'+Math.floor((z+16)/32)
          if (!cells.has(key)) cells.set(key,{indices:[],box:new T.Box3()})
          const cell=cells.get(key)
          while(cursor<to) {
            cell.box.expandByPoint(point(cursor))
            cell.indices.push(b.index[cursor++])
          }
        }
        while(cursor<b.index.length) main.push(b.index[cursor++])
        g.setIndex(main)
        for (const [key,{indices,box}] of cells) {
          const close=new T.BufferGeometry()
          for (const [k,v] of Object.entries(g.attributes)) close.setAttribute(k,v)
          close.setIndex(indices)
          close.boundingBox=box
          close.boundingSphere=box.getBoundingSphere(new T.Sphere())
          // A zero-index LOD still submits a WebGL draw. The range test
          // instead culls complete batches of sub-pixel jamb returns.
          const detail=new T.Mesh(close,materials[i])
          detail.userData.range=48
          detail.name=name+': откосы '+key
          detail.castShadow=detail.receiveShadow=true
          group.add(detail)
        }
      }
      mesh.name = name + ': ' + ['камень и штукатурка','металл и стекло','блоки цоколя','рапакиви'][i]
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
    })
    // Batch all sides of one architectural motif into one photo draw call.
    for(const [asset,{xyz,uv,idx}] of panels) {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geometry.setIndex(idx)
      geometry.computeVertexNormals()
      new T.TextureLoader().load('./assets/materials/' + asset + '.webp', image => {
        image.colorSpace = T.SRGBColorSpace
        image.anisotropy = 4
        const material = new T.MeshStandardMaterial({ map:image, roughness:.92,
          emissiveMap:image, emissive:0xffffff, emissiveIntensity:.21 })
        const mesh = new T.Mesh(geometry,material)
        mesh.name = asset
        mesh.receiveShadow = true
        group.add(mesh)
      }, undefined, () => geometry.dispose())
    }
    scene.add(group)
  }
  return { f: frame(), finish }
}

function statue(f, x, y, z, h, color, winged = false) {
  // Contrapposto, folded robes and irregularly raised arms. These are silhouettes,
  // not scans of the originals. The entrance groups have a separate model.
  const bias = sin(x*1.7+z*2.7+y), q = 6
  const drape = .031
  const at = (u,v,d) => [x+h*u,y+h*v,z+h*d]
  const tilt = .045*bias
  const limb = (a,b,ra,rb) => f.limb(color,a,b,ra*h,rb*h,4)
  f.lathe(color,x,z,[[y,.133*h,.64],[y+h*.064,h*.138],[y+h*.334,h*.101,.83],
    [y+h*.51,h*.115,.94],[y+h*.63,h*.076,.69],[y+h*.745,h*.105],
    [y+h*.816,h*.066],[y+h*.845,h*.035]],q)
  for(let k=0;k<7;k++) {
    const a=TAU*k/7, u=sin(a), v=cos(a)
    const b=at(u*.133,.045,v*.133), t=at(u*.102+tilt*.23,.47,v*.109)
    const mid=at(.109*sin(a+.24),.296,.116*cos(a+.24))
    f.face(color,[[b[0]+drape*h*v,b[1],b[2]-drape*h*u],t,mid],[.86,.52,1])
    f.face(color,[b,mid,t],[.52,.88,.84])
  }
  limb(at(0,.801,0),at(tilt,.913,.015),.044,.037)
  f.orb(color,x+h*tilt,y+.91*h,z+h*.012,.065*h,.086*h,q)
  f.orb(color,x+h*tilt,y+.944*h,z-.013*h,.075*h,.063*h,q)
  for(const s of [-1,1]) {
    const a = at(s*.085,.786,0)
    const pose = s*bias
    const elbow = at(s*(.139+.045*pose),.64+.1*pose,.057)
    const hand = pose>.64 ? at(.23*s,.879,.085) : at((.059+.048*pose)*s,.692+.19*pose,.112)
    limb(a,elbow,.046,.032)
    limb(elbow,hand,.034,.022)
    f.orb(color,...hand,.024*h,.034*h,5)
    if (winged) for(let feather=0;feather<5;feather++) {
      const j=feather/4
      const blade = [at(.028*s,.471+.22*j,-.031),at((.304-.059*j)*s,.716+.18*j,-.12),
        at((.399-.11*j)*s,.928+.239*j,-.139),at(.125*s,.81+.059*j,-.107)]
      f.face(color,blade,[.4,.74,1,.87])
      f.face(color,blade.reverse(),.75)
    }
  }
}

// The two groups in Fedorov's left/right photos each have a long hanging
// shawl and an arm reaching across the sphere, not three identical pillars.
function bearer(f, pose) {
  const skew = pose===0 ? -.14 : .082
  const mantle = pose===0 ? -1 : 1
  const profile=[
    // height, width-radius, depth-radius, displacement from plinth axis
    [0,.381,.302,.959],[.13,.418,.319,.96],[.51,.360,.285,.934],
    [.96,.32,.275,.966],[1.37,.337,.326,1.016],[1.68,.388,.312,.986],
    [1.777,.43,.341,.986],[1.843,.438,.364,.99],[1.962,.39,.336,1],
    [2.28,.302,.249,1.02],[2.358,.348,.296,1.02],[2.437,.323,.269,1.024],
    [2.716,.433,.28,1.035],[2.885,.348,.203,1.06],[2.968,.159,.138,1.09],
  ]
  function fold(i,a) {
    const [y,rx,rz,z]=profile[i]
    const radius=1+.088*sin(9*a+3*y)+.034*sin(4*a-4*y)
    const sag=(y<2.1 ? .069 : .034)*cos(a+.86)*sin(y*2)
    return [sin(a)*rx*radius+skew*sin(y*1.89),4.05+y+sag,z+cos(a)*rz*radius,.88+.13*sin(9*a+3*y)]
  }
  f.drape(cream,profile.length,48,fold)
  const link=(a,b,ra,rb)=>f.limb(cream,a,b,ra,rb,8)
  const head=-skew
  link([head,6.937,1.088],[head,7.209,1.148],.135,.121)
  f.orb(cream,head,7.215,1.161,.175,.239,12)
  f.orb(stone,head,7.325,1.125,.202,.171,10)
  for(let k=0;k<12;k++) {
    const a=TAU*k/12
    f.orb(cream,head+.156*sin(a),7.321+.033*cos(a),1.135+.159*cos(a),.067,.076,6)
  }
  link([head,7.253,1.299],[head,7.159,1.354],.021,.028)
  for(const s of [-1,1]) {
    link([head+.022*s,7.251,1.327],[head+.111*s,7.25,1.287],.017,.015)
    const shoulder=[head+.318*s,6.811,1.049]
    const elbow=[s*(s===mantle?.698:.632),s===mantle?7.317:7.09,1.24]
    const dx=s*(s===mantle?.665:.395), dy=s===mantle?-.249:-.476
    const dz=Math.sqrt(1.31**2-dx**2-dy**2)
    const palm=[dx,8.52+dy,dz+.025]
    f.orb(cream,...shoulder,.151,.157,8)
    link(shoulder,elbow,.151,.107)
    f.orb(cream,...elbow,.108,.107,8)
    link(elbow,palm,.111,.066)
    f.orb(cream,...palm,.088,.106,8)
    for (let n=-2;n<=2;n++) {
      const px=dx+.041*n, py=dy+.196-.021*Math.abs(n)
      const pz=Math.sqrt(1.31**2-px**2-py**2)
      link([dx+.03*n,8.553+dy,dz+.045],[px,8.52+py,pz+.014],.019,.014)
    }
  }
  for (let i=0;i<5;i++) {
    const x=mantle*(.20+.048*i)
    link([head+x,6.875,1.223],[x,5.616,1.352],.061,.077)
    link([x,5.616,1.352],[x+.033*i,4.089,1.229],.073,.099)
  }
}

function globe(f,x,y,z,r,side) {
  const profile=[]
  for(let j=0;j<=24;j++) {
    const t=-PI*.5+j*PI/24
    profile.push([y+r*sin(t),r*cos(t),1+.2*sin(t)])
  }
  f.lathe(stone,x,z,profile,36)
  const tilt=.54*side
  function point(a,b) {
    const u=(r+.008)*cos(b)*sin(a),v=(r+.008)*sin(b)
    return [x+cos(tilt)*u-sin(tilt)*v,y+sin(tilt)*u+cos(tilt)*v,z+(r+.008)*cos(b)*cos(a)]
  }
  for(const t of [-.118,.218,.314]) for(let i=0;i<36;i++) {
    const a=TAU*i/36,b=TAU*(i+1)/36
    f.face(buff,[point(a,t),point(b,t),point(b,t+.016),point(a,t+.016)])
  }
}

function column(f, x, z, y, h, r, col, trim, n=10) {
  f.box(trim,x,y,z,2.77*r,h*.034,2.77*r)
  f.lathe(trim,x,z,[[y+h*.032,r*1.34,.66],[y+h*.05,r*1.27],[y+h*.059,r*1.06],[y+h*.061,r*.94]],n)
  f.lathe(col,x,z,[[y+h*.056,r,.66],[y+h*.25,r,1],[y+h*.82,r*.87,1],[y+h*.9,r*.835,.65]],n)
  f.lathe(trim,x,z,[[y+h*.892,r*.84],[y+h*.903,r*1.02],[y+h*.923,r*.94,.63],[y+h*.967,r*1.25]],n)
  f.box(trim,x,y+h*.964,z,2.64*r,h*.036,2.64*r)
  if (col===granite && h>19) {
    // Layered bronze acanthus capitals, visible obliquely as well as straight on.
    f.lathe(trim,x,z,[[y+.054*h,r*1.17],[y+.062*h,r*1.08],[y+.067*h,r*.99]],n)
    for(let k=0;k<12;k++) {
      const a=f.move(x,z,TAU*k/12)
      const b=y+h*.909, t=y+h*(k%2?.954:.965)
      a.face(trim,[[-.124,b,r],[.132,b,r],[.244,t-.27,r*1.22],[.033,t,r*1.39]], [.56,.89,.98,1.3])
      a.face(trim,[[-.124,b,r],[.033,t,r*1.39],[-.26,t-.19,r*1.18]],[.68,1.3,.8])
      if(k%3===0) a.dial(brass,0,t-.11,r*1.37,.11,8)
    }
  }
}

function clock(f, z, y, r) {
  f.dial(bronze,0,y,z,r*1.13,32)
  f.dial(gold,0,y,z+.04,r*1.05,32)
  f.dial(cream,0,y,z+.08,r,32)
  const vertices=[[0,y,z+.11]], uvs=[[.505,.462]], indices=[]
  for (let i=0;i<32;i++) {
    const a=i*TAU/32
    vertices.push([sin(a)*r*1.033,y+cos(a)*r*1.033,z+.11])
    uvs.push([.505+sin(a)*.368,.462+cos(a)*.335])
    indices.push(0,(i+1)%32+1,i+1)
  }
  f.reliefMap('admiralty-clock',vertices,uvs,indices)
  // Brass moulding, raised hands and axle. Hand angles follow Fedorov's dial.
  for(let i=0;i<32;i++) {
    const a=TAU*i/32,b=TAU*(i+1)/32
    const at=(t,s,d)=>[r*s*cos(t),y+r*s*sin(t),z+d]
    f.face(brass,[at(a,1.025,.115),at(a,1.102,.045),at(b,1.102,.045),at(b,1.025,.115)])
    f.face(bronze,[at(a,1.102,.045),at(a,1.102,-.15),at(b,1.102,-.15),at(b,1.102,.045)])
  }
  f.limb(dark,[0,y,z+.175],[r*.609,y+r*.37,z+.175],.045,.019,6)
  f.limb(dark,[0,y,z+.196],[r*.632,y+r*.663,z+.196],.042,.016,6)
  f.orb(brass,0,y,z+.202,.078,.078,8)
}

// A single bay used across the three tiers of the Admiralty.
function sash(f, x, y, z, w, h, floor, index) {
  const panel = floor === 1
  const shade = .86 + .12 * sin(index * 9.6 + y * 4.31)
  if (panel) {
    f.rect(buff,x+.09,y-.21,z+.035,w+.64,h+.49,.84)
    f.rect(cream,x,y-.12,z+.075,w+.48,h+.4)
    f.box(cream,x,y+h+.2,z+.19,w+.75,.20,.43)
  }
  f.rect(shadow,x,y-.08,z+.11,w+.19,h+.17)
  f.rect(glass,x,y,z+.145,w,h,[.4*shade,.54*shade,shade,1.31*shade])
  for (const side of [-1,1]) f.joinery(cream,x+side*(w/2+.065),y-.044,z+.144,.135,h+.102,.255)
  f.joinery(stone,x,y,z+.173,.063,h,.114)
  f.joinery(stone,x,y+h*.63,z+.166,w,.066,.094)
  if (floor !== 2) f.joinery(stone,x,y+h*.31,z+.166,w,.047,.094)
  if (floor === 1) f.box(cream,x,y-.20,z+.21,w+.68,.21,.53)
  else f.joinery(cream,x,y-.16,z+.142,w+.32,.114,.331)
}

// The mass has its main façade facing +z. Flanking façades use the same local frame.
function wing(f, x, z, w, depth, bays, h = 16.25) {
  f.box(yellow,x,0,z-depth/2,w,h-.34,depth)
  f.box(slab,x,0,z-depth/2,w+.31,.87,depth+.31)
  f.block(x,z-depth/2,w+.15,depth+.15)
  f.box(cream,x,h-.47,z-depth/2,w+.84,.56,depth+.84)
  f.box(stone,x,h-.79,z-depth/2,w+.47,.34,depth+.47)
  const l = x-w/2, r = x+w/2, mid = z-depth/2, y = h+.1, ridge = h+Math.min(3,depth*.15)
  f.face(lead,[[l,y,z+.34],[r,y,z+.34],[r,ridge,mid],[l,ridge,mid]])
  f.face(slate,[[r,y,z-depth-.34],[l,y,z-depth-.34],[l,ridge,mid],[r,ridge,mid]])
  f.face(slate,[[l,y,z-depth-.34],[l,y,z+.34],[l,ridge,mid]])
  f.face(slate,[[r,y,z+.34],[r,y,z-depth-.34],[r,ridge,mid]])
  const inyard = f.move(x,z-depth,PI)
  for (let i=0; i<bays; i++) {
    const xx = l+(i+.5)*w/bays
    for (const [j, bottom, hw] of [[0,1.68,2.44],[1,6.12,3.8],[2,11.93,2.06]]) {
      sash(f,xx,bottom,z,1.63,hw,j,i)
      inyard.rect(glass,x-xx,bottom,.035,1.52,hw,[.43,.5,.75,.9])
      inyard.joinery(cream,x-xx,bottom,.067,.076,hw,.113)
    }
    if ((i+1)%5===0) {
      f.box(cream,xx,ridge-.57,mid,1.31,1.68,.78)
      f.box(slate,xx,ridge+.93,mid,1.53,.21,.98)
    }
  }
  for (let i=0;i<8;i++) f.rect(buff,x,1.02+i*.51,z+.021,w,.044,.85)
  for (const [level,thickness] of [[.85,.21],[5.08,.32],[10.98,.14],[14.79,.16]]) {
    f.box(cream,x,level,z+.079,w,thickness,.34)
  }
}

function admiraltyPortico(f, x, z, w, d, n, gable) {
  const front = z+d
  f.block(x,z+.5*d,w,d+.4)
  f.box(slab,x,0,z+d*.52,w+.36,.66,d+.59)
  f.box(slab,x,0,front+.42,w+.58,.32,.49)
  f.box(stone,x,.62,z+d*.5,w+.34,.15,d+.44)
  for (let i=0;i<n;i++) {
    column(f,x-w/2+1.33+i*(w-2.66)/(n-1),front-.95,.77,12.41,.647,cream,stone,10)
  }
  f.box(stone,x,13.18,z+d/2,w,.58,d+.02)
  f.box(cream,x,13.72,z+d/2,w+.21,1.64,d+.34)
  f.box(cream,x,15.3,z+d/2,w+.82,.86,d+.82)
  for (let i=0; i<2*n-1; i++) {
    f.rect(stone,x-w/2+1.20+i*(w-2.40)/(2*n-2),13.88,front+.20,.42,1.31)
  }
  if (gable) f.pediment(yellow,x,16.15,front+.36,w+.81,4.55,d+5,cream,stone)
  else f.box(lead,x,16.16,z+d/2,w+.68,.17,d+.32)
}

function admiraltyGate(f, half, depth, top, r, spring, central=false) {
  // Deep, gated recess with actual archivolt/soffit geometry rather than a painted opening.
  const face = depth/2
  for (const sign of [-1,1]) {
    const center = sign*(half+r)/2
    f.box(yellow,center,0,0,half-r,top,depth)
    f.box(slab,center,0,.03,half-r,.91,depth+.22)
    for (let i=0; i<Math.floor(((central ? spring : top)-1.12)/.51); i++) {
      f.rect(buff,center,1.03+i*.51,face+.026,half-r,.047,.9)
    }
    f.rect(cream,sign*(r+.18),0,face+.069,.36,spring)
    f.box(cream,sign*(r+.5),spring-.14,face+.085,1.19,.25,.44)
  }
  f.box(yellow,0,spring+r,0,2*r,top-r-spring,depth)
  const n=20
  for (let i=0;i<n;i++) {
    const a=PI*i/n,b=PI*(i+1)/n
    const l=cos(b)*r, h=cos(a)*r, yl=spring+sin(b)*r, yh=spring+sin(a)*r
    f.face(yellow,[[l,yl,face],[h,yh,face],[h,spring+r,face],[l,spring+r,face]])
    f.face(stone,[[l,yl,face],[l,yl,central?-face:face-2.08],[h,yh,central?-face:face-2.08],[h,yh,face]], [1,.38,.38,1])
  }
  f.arch(cream,0,spring,face+.063,r,.39,n)
  if (!central) f.box(dark,0,0,-.96,r*2,spring+r,depth-2)
  f.block(0,0,half*2,depth)
  for (let i=-12;i<=12;i++) {
    const x=i*r/12
    const h=central ? 1.75+1.01*(x/r)**2 : spring+Math.sqrt(Math.max(0,r*r-x*x))-.08
    f.box(bronze,x,.06,face-1.84,.069,h,.09)
    if(i%3===0) f.box(brass,x,.66,face-1.78,.086,h-.68,.074)
    if(central && i>-12) {
      const t=(i-1)*r/12
      f.limb(bronze,[t,1.79+1.01*(t/r)**2,face-1.84],[x,h+.04,face-1.84],.046,.046,6)
    }
  }
  for (const y of central ? [.37,.65,1.52] : [1.01,spring-.61,spring-.31]) f.box(brass,0,y,face-1.75,r*2,.087,.134)
  f.box(cream,0,top-.89,0,half*2+.57,.38,depth+.72)
  f.box(cream,0,top-.55,0,half*2+1.12,.62,depth+1.23)
}

function pavilion(f, x, z, depth) {
  const a=f.move(x,z,PI)
  admiraltyGate(a,12.32,depth,16.4,4.28,5.08)
  a.box(yellow,0,16.44,0,23.4,2.15,depth-.5)
  a.box(cream,0,18.55,0,24.3,.53,depth+.37)
  a.drum(yellow,0,19.05,0,9.12,1.77,28)
  a.drum(stone,0,20.78,0,9.4,.48,28)
  a.lathe(slate,0,0,[[21.21,9.4],[22.96,8.35],[24.4,5.68],[25.13,2.82],[25.28,0]],28)
  a.box(brass,0,25.24,0,.096,5,.096)
  for (const i of [-1,1]) {
    a.box(pink,i*9.24,0,depth/2+.92,2.81,1.72,2.17)
    a.block(i*9.24,depth/2+.92,2.81,2.17)
    a.orb(stone,i*9.24,2.75,depth/2+.92,1.13)
  }
}

// Fedorov, Admiralty SPB.jpg: the two wreath panels sit over the two
// foundations, not directly above the opening. The outer archivolt is about
// twice the radius of the actual passage. The attic has eighteen metopes.
function towerOrder(f) {
  const centre=3.92
  const point=(a,r,z)=>[r*cos(a),centre+r*sin(a),z]
  function course(a,b,r,R,z,material) {
    const l=point(a,r,z),u=point(a,R,z),v=point(b,R,z),m=point(b,r,z)
    f.face(material,[l,u,v,m],[.81,1,1,.81])
    f.face(material,[l,m,point(b,r,11.89),point(a,r,11.89)],.69)
    f.face(material,[u,point(a,R,11.89),point(b,R,11.89),v],.85)
    f.face(material,[l,point(a,r,11.89),point(a,R,11.89),u],.78)
    f.face(material,[m,v,point(b,R,11.89),point(b,r,11.89)],.78)
  }
  for (let i=0;i<35;i++) {
    const a=PI*i/35,b=PI*(i+1)/35
    course(a,b,3.14,3.53,12.065,cream)
    course(a,b,3.53,4.82,11.986,stone)
    course(a,b,4.82,5.08,12.145,buff)
    course(a+.004,b-.004,5.08,6.64,12.083,i===17 ? cream : yellow)
    course(a,b,6.64,6.74,12.162,stone)
    const t=(a+b)/2
    // Bunches around the recessed inner ring run tangentially to the arch.
    for(const sign of [-1,1]) {
      const lo=point(a,4.1,12.053), tip=point(b,4.11+sign*.44,12.084)
      f.limb(cream,lo,tip,.129,.054,5)
    }
    f.orb(stone,...point(t,4.12,12.083),.142,.158,6)
  }
  for(const s of [-1,1]) {
    const x=s*9.74
    f.box(stone,x,11.31,11.976,3.97,1.38,.22)
    f.box(cream,x,11.24,12.003,4.09,.12,.32)
    for (let i=-1;i<=1;i++) {
      const ox=x+1.26*i
      const ring=a=>[ox+.493*cos(a),11.97+.423*sin(a),12.165]
      for(let j=0;j<14;j++) {
        const a=TAU*j/14, b=TAU*(j+1)/14
        f.limb(cream,ring(a),ring(b),.105,.074,5)
      }
      f.box(cream,ox,12.34,12.159,.154,.397,.133)
    }
    for (let i=0;i<5;i++) {
      const y=.96+i*.51
      for(let j=0;j<10;j++) f.box(cream,s*(3.25+j*1.17+.58*(i%2)),y,11.931,.033,.51,.069)
    }
  }
  f.box(cream,0,13.86,11.972,30.48,.139,.32)
  f.box(cream,0,15.10,12.025,30.59,.195,.46)
  for(let i=0;i<=18;i++) {
    const x=(i-9)*1.648
    f.box(cream,x,13.98,12.01,.636,1.14,.258)
    for(const j of [-1,0,1]) f.joinery(stone,x+j*.165,14.01,12.158,.085,1.06,.092)
    f.box(cream,x,15.31,12.07,.75,.235,.54)
    if(i===18) continue
    const u=x+.824
    f.box(buff,u,14.024,11.945,.983,1.052,.09)
    const ring=a=>[u+.302*cos(a),14.54+.293*sin(a),12.082]
    for(let j=0;j<10;j++) f.limb(stone,ring(TAU*j/10),ring(TAU*(j+1)/10),.063,.063,5)
    if(i%3!==1) f.limb(cream,[u-.363,14.20,12.067],[u+.363,14.89,12.067],.058,.041,6)
    if(i%3!==2) f.limb(cream,[u+.363,14.20,12.065],[u-.363,14.89,12.065],.056,.042,6)
    f.orb(cream,u,14.54,12.09,.155,.187,6)
  }
}

function admiralsTower(f) {
  admiraltyGate(f,15.18,23.82,16.44,3.14,3.92,true)
  towerOrder(f)
  f.box(yellow,0,16.45,0,30.05,3.39,23.4)
  f.box(cream,0,19.76,0,30.84,.47,24.16)
  // The cast runs back into the masonry. Do not retain the old second row
  // of proxy figures or the coloured rectangular backdrop around the wings.
  f.box(stone,0,16.88,11.76,24.9,2.52,.20)
  f.box(cream,0,16.97,11.84,24.34,2.29,.13)
  f.cast('admiralty-frieze',
    [[-12.14,16.98,11.937],[12.14,16.98,11.937],[-12.14,19.24,11.937]])
  for (const y of [16.87,19.23]) f.box(cream,0,y,11.89,24.95,.13,.43)
  f.cast('admiralty-victory',
    [[-4.94,10.025,11.962],[4.94,10.025,11.962],[-4.94,13.581,11.962]])
  // Paired groups of nymphs holding celestial spheres at the gate.
  for (const s of [-1,1]) {
    const x=s*9.74
    f.box(pink,x,0,13.13,3.34,3.69,2.72)
    for(const y of [.53,1.28,2.035,2.788,3.54]) f.box(slab,x,y,13.13,3.39,.044,2.775)
    f.box(slab,x,3.63,13.13,3.57,.28,2.89)
    f.box(stone,x,3.88,13.13,3.12,.17,2.64)
    f.block(x,13.13,3.57,2.89)
    for(let i=0;i<3;i++) {
      const a=(i-.5)*TAU/3
      bearer(f.move(x,13.13,a),i)
    }
    globe(f,x,8.52,13.13,1.31,s)
    for(const t of [-1,1]) {
      f.box(cream,s*13.97,20.14,t*10.54,1.69,.69,1.65)
      statue(f,s*13.97,20.81,t*10.54,3.51,cream)
    }
  }
  f.box(stone,0,20.21,0,19.15,.85,19.15)
  f.box(yellow,0,21,0,13.9,9.41,13.9)
  for(let i=0;i<4;i++) {
    const side=f.move(0,0,i*PI/2)
    // 8 axes to a side, corners shared = 28 columns.
    for(let k=0;k<7;k++) {
      const x=-8.47+k*16.94/7
      column(side,x,8.47,21.02,9.35,.479,cream,stone)
      side.box(stone,x,32.76,8.47,1.03,.61,1.03)
      statue(side,x,33.36,8.47,2.65,cream)
      side.rect(glass,x+1.21,22.01,6.98,1.09,5.18,[.31,.41,.81,.74])
    }
  }
  f.box(cream,0,30.37,0,18.55,1.51,18.55)
  f.box(cream,0,31.89,0,19.46,.92,19.46)
  f.box(yellow,0,32.8,0,11.6,5.43,11.6)
  for(let i=0;i<4;i++) {
    const side = f.move(0,0,i*PI/2)
    clock(side,5.91,35.63,1.74)
    for (const s of [-1,1]) column(side,4.93*s,5.88,32.87,5.27,.41,cream,stone)
  }
  f.box(cream,0,38.17,0,12.67,.66,12.67)
  f.drum(gold,0,38.76,0,6.03,.68,24)
  f.lathe(gold,0,0,[[39.38,6.03],[40.58,5.83],[41.81,5.01],[43.10,3.32],[43.77,1.88],[43.97,1.33]],32)
  f.lathe(paleGold,0,0,[[43.85,1.58],[44.21,1.77],[44.66,1.39],[45.02,.92],[45.39,.94]],24)
  f.lathe(gold,0,0,[[45.33,.93],[48.34,.71],[68.91,.123],[69.53,.109]],12)
  f.orb(paleGold,0,69.22,0,.47,.47,12)
  f.drum(brass,0,69.48,0,.061,2.18,8)
  const ship=f.move(0,0,-.45)
  for (let i=0;i<2;i++) {
    const s = i ? ship.move(0,0,PI) : ship
    s.face(gold,[[-.81,70.31,.025],[.79,70.31,.025],[1.24,70.75,.025],[-1.28,70.75,.025]])
    for (let j=-1;j<=1;j++) {
      const x=j*.63,y=72.47-Math.abs(j)*.41
      s.rect(brass,x,70.65,.029,.093,y-70.65)
      s.face(paleGold,[[x-.35,70.98,.035],[x+.25,70.88,.035],[x+.21,y-.18,.035],[x-.14,y-.29,.035]])
    }
  }
}

function admiralsYard(f) {
  // Rise and offsets pick up the projections in the mapped outer court.
  for (const s of [-1,1]) {
    if(s>0){
      wing(f,72.635,7.77,114.93,17.69,30)
      visibleAdmiralty(f)
    }else wing(f,s*108.94,7.77,187.54,17.69,49)
    admiraltyPortico(f,s*102.1,7.78,18.03,2.49,6,false)
    if(s<0){
      admiraltyPortico(f,s*149.1,7.78,37.88,7.32,12,true)
      admiraltyPortico(f,s*194.03,7.78,17.88,2.33,6,false)
      const lateral = f.move(s*201.49,-73.23,s*PI/2)
      wing(lateral,0,0,127.13,16.35,32)
      admiraltyPortico(lateral,0,.01,37.94,5.95,12,true)
    }
    const offset=s>0?1.52:-1.64
    pavilion(f,s*177.34,-145.39+offset,22.71)
    const end=f.move(s*177.34,-144.44+offset,PI)
    wing(end,-20.01*s,9.97,15.59,20.15,4)
    wing(end,21.02*s,9.97,17.6,20.15,4)
    const flank=f.move(s*205.22,-144.44+offset,s*PI/2)
    for (let j=-2;j<=2;j++) {
      sash(flank,j*3.67,1.67,.02,1.61,2.4,0,j)
      sash(flank,j*3.67,6.12,.02,1.61,3.8,1,j)
      sash(flank,j*3.67,11.93,.02,1.61,2.06,2,j)
    }
    wing(f.move(s*167.56,-91.3,s*PI/2),0,0,86.37,18.39,22,12.71)
    wing(f,s*98.01,-25.03,138.9,23.85,35,12.71)
  }
  wing(f,0,-24.99,57.16,24.08,14,12.69)
  wing(f,0,-12.02,9.01,13.71,2,12.74)
  admiralsTower(f)
}

// The four bronze tympana are not interchangeable. UVs follow the different
// viewing angles of the public-domain originals, including their inscriptions.
const pediments = [
  ['south', [[.282,.067],[.782,.029],[.782,.101],[.282,.136]]],
  ['east',  [[.256,.089],[.774,.032],[.774,.102],[.256,.161]]],
  ['north', [[.318,.067],[.742,.066],[.742,.134],[.318,.132]]],
  ['west',  [[.337,.065],[.683,.026],[.683,.091],[.337,.128]]],
]

function templeWindow(f, x, y, z, width, body, margin = .4, bars = 3, open = false) {
  const r = width/2, spring = y+body
  f.arch(slab,x,spring,z+.047,r+.04,margin+.17,16)
  f.arch(pale,x,spring,z+.12,r,margin,16)
  f.dial(open?dark:glass,x,spring,z+.105,r,24)
  f.rect(open?dark:glass,x,y,z+.12,width,body,[.35,.46,.88,.88])
  for (const sign of [-1,1]) {
    f.box(marble,x+sign*(r+margin*.5),y,z+.10,margin,body,.23)
    f.box(pale,x+sign*(r+margin*.5),spring-.18,z+.20,margin+.48,.24,.52)
  }
  f.box(pale,x,y-.25,z+.15,width+margin*2+.38,.25,.5)
  f.box(marble,x,spring+r-.18,z+.20,width*.22,margin+.37,.54)
  if (open) return
  for (let k=1;k<=bars;k++) {
    const barOffset = width*(k/(bars+1)-.5)
    f.joinery(bronze,x+barOffset,y,z+.163,.077,body+Math.sqrt(r*r-barOffset*barOffset),.135)
  }
  const lines = Math.max(3, Math.floor(body/1.53))
  for (let k=1;k<=lines;k++) f.joinery(bronze,x,y+k*body/lines,z+.155,width,.083,.101)
}

function oakDoor(f, z, north) {
  f.rect(bronze,0,2.52,z+.05,7.63,8.39,.59)
  f.rect(dark,0,2.61,z+.096,6.18,7.41)
  for(const s of [-1,1]) {
    f.box(slab,s*3.58,2.56,z+.32,.62,8.34,.73)
    if(north) continue // Unique sculptural leaves rather than two stacked doors.
    f.box(bronze,s*1.52,2.67,z+.14,2.95,6.85,.16)
    for (let k=0;k<4;k++) {
      f.box(shadow,s*1.52,2.81+k*1.67,z+.213,2.57,1.39,.046)
      f.box(bronze,s*1.52,2.94+k*1.67,z+.235,2.35,1.21,.045,.69)
      f.dial(brass,s*1.52,3.54+k*1.67,z+.26,.33,12)
    }
    f.box(brass,s*.27,3.64,z+.31,.19,.74,.38)
  }
  f.box(marble,0,10.48,z+.28,8.16,.65,.83)
  templeWindow(f,0,11.44,z,5.63,5.52,.68)
}

function isaacPortico(f, side) {
  const main = side % 2 === 0
  const wall = main ? 25.55 : 39.06, front = main ? 40.55 : 47.15
  const half = main ? 19.35 : 22.12, depth=front-wall
  const stairLength = main ? 48.8-front : 55.6-front
  const style = 2.63, height = 20.37, beam = style + height
  f.block(0,(front+wall+stairLength)/2,half*2+1.49,front+stairLength-wall)
  f.box(pink,0,0,(wall+front)/2,half*2+.77,style,depth+.57)
  for (let k=0;k<14;k++) {
    const run = stairLength/14
    f.box(k%2===0 ? granite : pink,0,0,front+run*(k+.5),half*2+.51,style*(14-k)/14,run+.009)
  }
  const spacing=(half*2-4.1)/7
  for(let i=0;i<8;i++) {
    const x=(i-3.5)*spacing
    // A richly modelled capital and base wrap the museum's 17 m shafts.
    column(f,x,front-1.63,style,height,1.01,granite,bronze,16)
    if(main && i>0 && i<7) column(f,x,front-6.82,style,height,1.01,granite,bronze,14)
    if(main && (i===3 || i===4)) column(f,x,front-11.79,style,height,1.01,granite,bronze,14)
    for (let j=-2;j<=2;j++) {
      f.orb(bronze,x+j*.44,beam-1.17,front-.61,.215,.52,6)
    }
  }
  f.box(slab,0,beam,front-depth/2,half*2+.12,.71,depth+.1)
  f.box(marble,0,beam+.66,front-depth/2,half*2+.86,1.74,depth+.39)
  f.box(pale,0,beam+2.35,front-depth/2,half*2+1.26,.53,depth+.86)
  f.box(slab,0,beam+2.87,front-depth/2,half*2+1.07,.42,depth+.95)
  f.box(pale,0,beam+3.26,front-depth/2,half*2+1.59,.48,depth+1.35)
  for(let i=-19;i<=19;i++) f.box(pale,i*half/19,beam+2.79,front+.51,.45,.53,.74)
  const base = beam+3.72, peak = base+half*.333, z = front+.73
  f.pediment(marble,0,base,z,half*2+1.56,peak-base,depth+1.27,pale,null)
  for(const sign of [-1,1]) {
    f.strip(slab,sign*(half+.52),base-.08,0,peak-.27,z+.083,.35)
    f.box(marble,sign*(half-.36),base,front-.18,1.72,.92,1.71)
    statue(f,sign*(half-.36),base+.92,front-.18,3.74,0x4c5c53)
    for (let i=0; i<18; i++) {
      const t=(i+.5)/18
      f.box(pale,sign*t*half,peak-(peak-base)*t-.59,z+.12,.49,.39,.45)
    }
  }
  const [aspect, textUV] = pediments[side]
  const lineLeft = [-.545,-.607,-.566,-.431][side] * half
  const lineRight = -lineLeft
  const tx = z+.132, ty = beam+.91, tz=front+.26
  f.cast('isaac-'+aspect,
    [[-half*.877,base+.14,tx],[half*.877,base+.14,tx],[0,peak-.87,tx]], {
      xyz: [[lineLeft,ty,tz],[lineRight,ty,tz],[lineRight,ty+1.11,tz],[lineLeft,ty+1.11,tz]],
      uv: textUV,
    })
  f.box(pale,0,peak-.22,front-.52,2.75,.97,2.74)
  statue(f,0,peak+.74,front-.52,3.87,0x4b594e,true)
  if(side!==1) oakDoor(f,wall+.02,side===2)
  else templeWindow(f,0,6.3,wall+.06,5.75,10.47,.85)
  if(side===2) {
    const z=wall+.268
    f.cast('isaac-doors',[[-2.955,2.7,z],[2.955,2.7,z],[-2.955,10.49,z]])
  }
  for(const s of [-1,1]) {
    templeWindow(f,s*10.15,6.31,wall+.06,4.63,10.61,.71)
    if(!main) templeWindow(f,s*18.37,6.31,wall+.06,4.32,10.61,.65)
  }
}

// Ribbed gilded shell; the diagonal highlights are baked in the individual seams.
// The incoming radii are exterior radii and deliberately not the interior diameter.
function cupola(f, bottom, r, h, count, large) {
  const steps=large?13:7, n=count*(large?3:2)
  const ring=[[bottom-.33,r*.95,.67],[bottom,r,.86]]
  for (let k=1;k<=steps;k++) {
    const t=k*PI*.5/steps
    ring.push([bottom+h*sin(t),r*cos(t),1+.15*sin(t)])
  }
  f.lathe(gold,0,0,ring,n)
  f.drum(paleGold,0,bottom-.29,0,r+.056,.38,n)
  for(let j=0;j<count;j++) {
    const side=f.move(0,0,j*TAU/count)
    for(let k=1;k<ring.length-1;k++) {
      const [y0,r0]=ring[k], [y1,r1]=ring[k+1]
      const w = large?.144:.064
      side.face(paleGold,[[-w,y0+.061,r0+.068],[w,y0+.061,r0+.068],
        [w,y1+.061,r1+.068],[-w,y1+.061,r1+.068]])
      side.face(brass,[[w,y0+.061,r0+.068],[w+.076,y0+.041,r0+.041],
        [w+.076,y1+.041,r1+.041],[w,y1+.061,r1+.068]])
    }
  }
}

function cross(f,y,h) {
  f.orb(gold,0,y+h*.09,0,h*.108,h*.12,12)
  f.box(paleGold,0,y,0,.043*h,h,.05*h)
  f.box(paleGold,0,y+.61*h,0,.57*h,.048*h,.05*h)
  f.box(paleGold,0,y+.80*h,0,.32*h,.04*h,.05*h)
}

function bellTower(f) {
  f.box(marble,0,0,0,12.41,40.31,14.54)
  f.block(0,0,12.55,14.73)
  f.box(pink,0,0,0,12.66,2.62,14.96)
  f.box(pale,0,2.53,0,12.9,.61,15.03)
  f.box(pale,0,22.94,0,12.89,1.09,15.13)
  f.box(slab,0,24.07,0,13.23,1.37,15.24)
  f.box(pale,0,25.39,0,13.68,.7,15.63)
  f.box(pale,0,37.48,0,12.87,.55,14.9)
  f.box(pale,0,39.6,0,13.54,.87,15.72)
  f.box(lead,0,40.47,0,13.61,.22,15.76)
  for (let j=0; j<4; j++) {
    const s=f.move(0,0,j*PI/2)
    if (j===0) {
      templeWindow(s,0,6.12,7.28,5.2,10.78,.76)
      for (const sign of [-1,1]) {
        s.box(marble,sign*5.25,3,7.55,1.31,19.96,.79)
        s.box(pale,sign*5.25,21.82,7.54,1.79,1.11,1.12)
        s.box(pale,sign*5.25,3.09,7.54,1.7,.74,1.01)
      }
      for(let k=0;k<8;k++) s.rect(slab,0,26.91+k*1.31,7.29,12.39,.071,.86)
      s.box(slab,0,28.37,7.34,8.74,7.33,.18)
      s.rect(marble,0,28.62,7.47,8.19,6.84)
      s.box(slab,0,40.45,5.99,2.16,.61,2.2)
      statue(s,0,41.05,6.07,3.64,0x455b52,true)
    }
    // Corner piers flank an open bell bay on all four sides.
    s.box(marble,4.12,40.67,4.12,1.65,8.98,1.65)
    s.drum(lead,4.12,40.71,4.12,.96,.46)
    column(s,2.79,4.61,40.66,8.96,.47,granite,bronze,10)
    column(s,-2.79,4.61,40.66,8.96,.47,granite,bronze,10)
    s.arch(marble,0,46.32,4.29,2.27,.83,12)
    s.rect(slab,0,48.52,4.21,6.87,1.09)
    for(let k=-6;k<=6;k++) s.rect(bronze,k*.33,40.67,4.14,.085,2.16)
    s.box(bronze,0,42.69,4.14,4.37,.13,.26)
  }
  f.lathe(bronze,0,0,[[42.12,2.53],[42.62,2.06],[44.91,1.29],[45.91,.73],[46.19,0]],15)
  f.drum(bronze,0,46.02,0,.21,3.88)
  f.box(pale,0,49.57,0,10.87,.98,10.87)
  f.drum(marble,0,50.46,0,4.71,.89,24)
  f.drum(brass,0,51.25,0,4.82,.47,24)
  cupola(f,51.68,4.67,4.23,12,false)
  f.drum(gold,0,55.78,0,.73,.75)
  cross(f,56.31,3.26)
}

function mainDome(f) {
  f.drum(marble,0,39.76,0,19.71,3.17,48)
  f.drum(pale,0,42.74,0,19.96,.67,48)
  f.drum(marble,0,43.32,0,15.37,16.79,48)
  for(let i=0;i<24;i++) {
    const col=f.move(0,0,(i+.5)*TAU/24)
    column(col,0,17.92,43.32,16.33,.85,granite,bronze,12)
    const s=f.move(0,0,i*TAU/24)
    templeWindow(s,0,44.08,15.36,2.74,10.52,.39,2)
    for(let j=-4;j<=4;j++) s.rect(bronze,j*.52,43.36,19.51,.059,1.24)
    s.box(bronze,0,44.57,19.51,5.18,.071,.19)
    s.box(marble,0,62.59,17.76,1.25,1.31,1.37)
    statue(s,0,63.84,17.76,3.91,0x46584e)
  }
  f.drum(bronze,0,59.62,0,19.13,.7,48)
  f.drum(slab,0,60.27,0,19.44,1.44,48)
  f.drum(pale,0,61.66,0,19.79,1.02,48)
  f.drum(marble,0,62.63,0,16.93,4.77,48)
  f.drum(brass,0,67.26,0,17.27,.62,48)
  f.drum(lead,0,67.79,0,17.12,.44,48)
  cupola(f,68.14,16.94,18.43,24,true)
  f.drum(brass,0,85.87,0,3.5,.51,24)
  f.drum(gold,0,86.22,0,3.22,.71,16)
  f.drum(dark,0,86.81,0,2.42,5.02,8)
  for (let i=0;i<8;i++) {
    const s=f.move(0,0,i*PI/4)
    column(s,0,2.51,86.82,4.91,.28,gold,brass,8)
  }
  f.drum(paleGold,0,91.7,0,3.03,.72,8)
  cupola(f,92.31,2.84,2.86,8,false)
  cross(f,94.82,6.68)
}

function cathedral(f) {
  f.block(0,0,78.19,51.23)
  f.box(marble,0,0,0,78.12,39.87,51.1)
  f.box(pink,0,0,0,78.41,2.74,51.42)
  for(const [y,h,lip,col] of [[2.69,.55,.72,pale],[22.96,.81,.82,pale],[23.74,1.37,.92,slab],
    [25.08,.91,1.12,pale],[33.07,.44,.74,slab],[37.45,.64,1.01,pale],[39.35,.77,1.36,pale],[40.07,.32,1.5,lead]]) {
    f.box(col,0,y,0,78.12+lip,h,51.1+lip)
  }
  for(let i=0;i<4;i++) {
    const side=f.move(0,0,i*PI/2)
    const w=i%2 ? 51.1 : 78.12, z=i%2 ? 39.06 : 25.55
    for(let j=0;j<26;j++) {
      const y=3.63+j*1.38
      side.rect(slab,0,y,z+.017,w,.053,.89)
    }
    for (const s of [-1,1]) {
      side.box(marble,s*(w/2-1.16),2.98,z+.19,1.83,19.98,.59)
      side.box(pale,s*(w/2-1.16),21.69,z+.38,2.23,1.24,.81)
      side.box(pale,s*(w/2-1.16),3.2,z+.32,2.16,.69,.78)
      if(i%2===0) templeWindow(side,s*34.74,6.31,z+.042,3.21,10.78,.49)
    }
    isaacPortico(side,i)
  }
  for (const s of [-1,1]) for(const t of [-1,1]) {
    bellTower(f.move(s*25.71,t*25.54,t>0 ? 0 : PI))
  }
  mainDome(f)
}

export function addAdmiralty(THREE, scene, project) {
  const obstacles = []
  const materials = finishes(THREE)
  const admiralty = atelier(THREE,scene,materials,'Главное Адмиралтейство',
    project(30.30858754,59.93748869),atan2(249.07,321.90),obstacles)
  admiralsYard(admiralty.f)
  admiralty.finish()
  const isaac = atelier(THREE,scene,materials,'Исаакиевский собор',
    project(30.30614908,59.93408117),atan2(41.17,55.80),obstacles)
  cathedral(isaac.f)
  isaac.finish()
  return { obstacles, exclude: ['r2612859','r3229838'] }
}
