import { mountColumnStereo } from './column-stereo.js'
import { portico } from './palace-portico.js'
import { staffSolids } from './staff-solid.js'
import { entrancePlates, palaceCapital, palaceGate, palaceWindows, portalCeiling, palaceDetails, palaceVault, palaceBalcony } from './realism2.js'
// Palace Square — exterior reconstruction from OSM footprints and licensed elevation photographs.
// See LANDMARKS.md for survey anchors, photographic credits and intentional approximations.
// Distances in metres. The square's local U,V axes are rotated 36.04° from east/south.
const az = 36.04 * Math.PI / 180, C = Math.cos(az), S = Math.sin(az)
const local = ([x,z]) => [x*C-z*S,x*S+z*C]
const world = ([u,v]) => [u*C+v*S,-u*S+v*C]
const TAU = 2*Math.PI
const cream=0xf5ebd8, shade=0xb9ae9e, mint=0x75af9e, ochre=0xe6b66e, gold=0xc49743
const dark=0x262724, bronze=0x4c4940, stone=0x89847e, roof=0x667970
const plate = {...entrancePlates, winter:331.75, 'winter-river':344.5,
  'alexander-north':720,'alexander-south':720,'alexander-east':720,'alexander-west':720}
const PI = Math.PI
const architecturalIds = ['r69424','r1453436','r1453435','w309796655','w100016301','w102048766','r2000648','w827660977']

// The shape library emits directly into per-surface batches, not thousands of mesh objects.
// Positions are in square space until submitted. Front of a local facade is +Z.
function workshop(T, scene) {
  const mats = new Map(), primitives = new Map(), palette = new Map(), batches = new Map()
  const origin = new T.Group()
  origin.rotation.y = az
  origin.name = 'Дворцовая площадь / Palace Square'
  scene.add(origin)
  const textureLoader = new T.TextureLoader()
  function material(type) {
    if (mats.has(type)) return mats.get(type)
    const photo=!!plate[type]
    const opts={vertexColors:true,roughness:type==='metal'?.48:.89,metalness:type==='metal'?.32:0}
    if (photo) {
      // Only architectural rectangles in these complete photographs are sampled.
      const tex=textureLoader.load('./assets/materials/'+type+'.webp')
      tex.colorSpace=T.SRGBColorSpace; tex.anisotropy=8
      opts.map=tex
      // Picture luminance only gives shallow tool marks, not measured 3D geometry.
      if (!entrancePlates[type]) opts.bumpMap=tex
      opts.bumpScale=type.startsWith('alexander-')?.021:.045
    }
    if(type==='masonry') {
      const relief=textureLoader.load('./assets/materials/plaster-normal.webp')
      relief.wrapS=relief.wrapT=T.RepeatWrapping
      opts.normalMap=relief
      opts.normalScale=new T.Vector2(.29,.29)
    }
    if(type==='opal') {
      opts.emissive=new T.Color(0xfddca2)
      opts.emissiveIntensity=.20
    }
    if(type==='porphyry') {
      const tex=textureLoader.load('./assets/materials/granite.webp')
      tex.colorSpace=T.SRGBColorSpace
      tex.wrapS=tex.wrapT=T.RepeatWrapping
      opts.map=tex; opts.roughness=.54
      const relief=textureLoader.load('./assets/materials/granite-normal.webp')
      relief.wrapS=relief.wrapT=T.RepeatWrapping
      opts.normalMap=relief
      opts.normalScale=new T.Vector2(.17,.17)
    }
    const m=new T.MeshStandardMaterial(opts)
    m.name='Palace Square: '+type
    mats.set(type,m)
    return m
  }
  function batch(type) {
    if(!batches.has(type))batches.set(type,{p:[],n:[],c:[],t:[],i:[]})
    return batches.get(type)
  }
  function flush(name) {
    for(const [type,b] of batches) {
      if(!b.i.length)continue
      const g=new T.BufferGeometry()
      for(const [att,arr,sz] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.t,2]])
        if(arr.length)g.setAttribute(att,new T.Float32BufferAttribute(arr,sz))
      g.setIndex(b.i); g.computeBoundingSphere()
      const m=new T.Mesh(g,material(type))
      m.name=name+' / '+type
      m.castShadow=true; m.receiveShadow=true
      origin.add(m)
    }
    batches.clear()
  }
  function rgb(col) {
    if(!palette.has(col))palette.set(col,new T.Color(col))
    return palette.get(col)
  }
  const v=new T.Vector3(), n=new T.Vector3(), mat=new T.Matrix4(), normal=new T.Matrix3()
  const up=new T.Vector3(0,1,0), scale=new T.Vector3(), at=new T.Vector3(), rot=new T.Quaternion()
  const primitive = (key,fn) => {
    if (!primitives.has(key)) primitives.set(key,fn())
    return primitives.get(key)
  }
  function frame(cx=0,cz=0,angle=0) {
    const ca=Math.cos(angle), sa=Math.sin(angle)
    const p=(x,y,z)=>[cx+ca*x-sa*z,y,cz+sa*x+ca*z]
    const dir=(x,y,z)=>[ca*x-sa*z,y,sa*x+ca*z]
    const child=(x,z,a=0)=>frame(cx+ca*x-sa*z,cz+sa*x+ca*z,angle+a)
    function add(geo,x,y,z,w,h,d,col,type='masonry',q=null) {
      const b=batch(type), offset=b.p.length/3, a=geo.attributes, color=rgb(col)
      scale.set(w,h,d);at.set(x,y,z); if(!q)rot.identity()
      mat.compose(at,q||rot,scale); normal.getNormalMatrix(mat)
      for(let j=0;j<a.position.count;j++){
        v.fromBufferAttribute(a.position,j).applyMatrix4(mat)
        n.fromBufferAttribute(a.normal,j).applyNormalMatrix(normal)
        b.p.push(cx+ca*v.x-sa*v.z,v.y,cz+sa*v.x+ca*v.z)
        b.n.push(ca*n.x-sa*n.z,n.y,sa*n.x+ca*n.z)
        if(type==='porphyry'||type==='masonry') {
          const per=type==='porphyry'?.58:.34
          b.t.push(a.uv.getX(j)*w*per*(geo.type==='CylinderGeometry'?6.28:1),a.uv.getY(j)*h*per)
        }
        const ao=(.90+.10*(a.position.getY(j)+.5))*(n.y<-.4?.74:1)
        b.c.push(color.r*ao,color.g*ao,color.b*ao)
      }
      if(geo.index) for(const j of geo.index.array)b.i.push(offset+j)
      else for(let j=0;j<a.position.count;j++)b.i.push(offset+j)
    }
    function box(x,y,z,w,h,d,col,type) {
      add(primitive('b',()=>new T.BoxGeometry()),x,y,z,w,h,d,col,type)
    }
    function cyl(x,bottom,z,r,h,col,rt=r,segments=12,type,open=false) {
      const ratio=Math.round(rt/r*100)/100
      const g=primitive((open?'o':'c')+ratio+'/'+segments,()=>new T.CylinderGeometry(ratio,1,1,segments,1,open))
      add(g,x,bottom+h/2,z,r,h,r,col,type)
    }
    function ball(x,y,z,rx,ry,rz,col,type='metal',seg=7) {
      const g=primitive('e'+seg,()=>new T.SphereGeometry(.5,seg,Math.ceil(seg*.6)))
      add(g,x,y,z,rx*2,ry*2,rz*2,col,type)
    }
    function bar(a,b,r,col,type='metal',rt=r,sides=6) {
      const delta=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]), len=delta.length()
      if(len<.0001)return
      const q=rot.setFromUnitVectors(up,delta.normalize())
      const ratio=Math.round(rt/r*100)/100
      const g=primitive('c'+ratio+'/'+sides,()=>new T.CylinderGeometry(ratio,1,1,sides))
      add(g,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,col,type,q)
    }
    // A flat or sculpted quad, CCW from its visible face. Photo coordinates in 960px plates.
    function quad(vertices,col,type='masonry',texels,ao=1) {
      const b=batch(type), off=b.p.length/3, color=rgb(col)
      const [a,c,e]=vertices
      n.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]).cross(v.set(e[0]-a[0],e[1]-a[1],e[2]-a[2])).normalize()
      const nn=dir(n.x,n.y,n.z)
      vertices.forEach((point,j)=>{
        b.p.push(...p(...point));b.n.push(...nn)
        const f=Array.isArray(ao)?ao[j]:ao
        b.c.push(color.r*f,color.g*f,color.b*f)
        if(texels)b.t.push(texels[j][0]/960,1-texels[j][1]/plate[type])
        else if(type==='masonry') {
          if(Math.abs(n.y)>.78)b.t.push(point[0]*.37,point[2]*.37)
          else b.t.push((Math.abs(n.z)>.65?point[0]:point[2])*.34,point[1]*.34)
        }
      })
      b.i.push(off,off+1,off+2)
      if(vertices.length===4)b.i.push(off,off+2,off+3)
    }
    function panel(x0,x1,y0,y1,z,name,rect,ao=[.88,.88,1,1]) {
      const [u0,v0,u1,v1]=rect
      quad([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],0xffffff,name,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]],ao)
    }
    function columnRelief(name) {
      mountColumnStereo(T, origin, p, name, material('alexander-'+name).map)
    }
    return {p,child,box,cyl,ball,bar,quad,panel,columnRelief}
  }
  return {frame,flush,origin}
}

function face(frame,a,b) {
  const dx=b[0]-a[0],dz=b[1]-a[1]
  return [frame((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(dz,dx)),Math.hypot(dx,dz)]
}
function baseRoof(T,f,rings,y,color) {
  const contours=rings.map(r=>r.map(([x,z])=>new T.Vector2(x,z)))
  const triangles=T.ShapeUtils.triangulateShape(contours[0],contours.slice(1))
  const pts=contours.flat()
  for(const tri of triangles) {
    const p=tri.map(i=>[pts[i].x,y,pts[i].y])
    if((p[1][0]-p[0][0])*(p[2][2]-p[0][2])>(p[1][2]-p[0][2])*(p[2][0]-p[0][0]))p.reverse()
    f.quad(p,color)
  }
}
function lineArch(f,x,y,z,r,h,thickness,color,steps=20,depth=0) {
  for(let i=0;i<steps;i++){
    const a=PI*i/steps,b=PI*(i+1)/steps
    const xy=(t,m,d=0)=>[x+(r+m)*Math.cos(t),y+(h+m)*Math.sin(t),z-d]
    f.quad([xy(a,0),xy(a,thickness),xy(b,thickness),xy(b,0)],color)
    if(depth>0) {
      f.quad([xy(a,0),xy(b,0),xy(b,0,depth),xy(a,0,depth)],shade)
      f.quad([xy(a,thickness),xy(a,thickness,depth),xy(b,thickness,depth),xy(b,thickness)],color)
    }
  }
}
function human(f,x,y,z,h,col,pose=0,method='metal') {
  const point=(u,t,v=0)=>[x+u*h,y+t*h,z+v*h]
  const limb=(from,to,r,r2)=>f.bar(point(...from),point(...to),r*h,col,method,r2*h)
  // Small figures are abstracted drapery and silhouettes, not scanned statues.
  limb([-.02,.02,0],[.025,.62,0],.16,.093)
  limb([.025,.56,0],[0,.79,0],.096,.146)
  limb([0,.76,0],[.018,.90,.021],.064,.047)
  f.ball(...point(.018,.919,.03),h*.068,h*.087,h*.07,col,method,6)
  for(const s of [-1,1]) {
    const raised=pose===1&&s===1 || pose===2&&s===-1
    const elbow=[s*(raised?.227:.16),raised?.83:.62,.033]
    limb([.116*s,.772,0],elbow,.048,.037)
    limb(elbow,raised?[s*.26,1.08,.05]:[s*.058,.516,.12],.039,.028)
  }
}
function flag(f,x,y,z,pole=12,size=4) {
  f.cyl(x,y,z,.082,pole,bronze,.058,8,'metal')
  f.ball(x,y+pole,z,.14,.15,.14,gold)
  for(let k=0;k<3;k++) {
    const sheet=(i,j)=>[x-i/10*size,y+pole-.4-(k+j)*size/4.5-.06*i+.09*Math.sin(i),z+size*.095*Math.sin(i*.72)]
    for(let i=0;i<10;i++) {
      const pts=[sheet(i,0),sheet(i+1,0),sheet(i+1,1),sheet(i,1)]
      const color=[0xfcf9f0,0x2353a7,0xb63434][k]
      f.quad(pts,color);f.quad(pts.reverse(),color)
    }
  }
}
function dome(f,x,y,z,r,h,col,metal=true) {
  const pt=(a,t)=>[x+Math.cos(a)*r*Math.cos(t),y+Math.sin(t)*h,z+Math.sin(a)*r*Math.cos(t)]
  for(let i=0;i<32;i++)for(let j=0;j<8;j++){
    const a=TAU*i/32, b=TAU*(i+1)/32, u=j*PI/16, v=(j+1)*PI/16
    const profile=j===7?[pt(a,u),pt(a,v),pt(b,u)]:[pt(a,u),pt(a,v),pt(b,v),pt(b,u)]
    f.quad(profile,i%4?col:0x626963,metal?'metal':'masonry')
    if(i%2===0)f.bar(pt(a,u),pt(a,v),.036,col,'metal',.035,4)
  }
}

function palacePier(f,x,d=.32,r=.51) {
  // Superimposed orders: ground story and piano nobile with gilt capitals.
  for(const [lo,hi] of [[.1,8.52],[9.2,20.52]]) {
    f.box(x,lo+.36,d,2.38*r,.72,2.23*r,cream)
    if(lo<1&&r>.52)f.box(x,lo+.07,d,2.51*r,.13,2.49*r,0xa29585)
    if(lo<1&&r>.52)f.box(x,lo+.69,d,2.46*r,.104,2.40*r,0xe3dace)
    // Every joint is closed by the adjoining profile; interior caps would
    // cost more triangles per pier than all of its visible gold relief.
    f.cyl(x,lo+.71,d,r*1.13,.105,shade,r*1.11,10,'masonry',true)
    f.cyl(x,lo+.815,d,r*1.11,.105,cream,r,10,'masonry',true)
    f.cyl(x,lo+.92,d,r,hi-lo-1.63,cream,r*.89,10,'masonry',true)
    f.cyl(x,hi-.71,d,r*.89,.21,shade,r*1.04,10,'masonry',true)
    palaceCapital(f,x,hi,d,r)
    f.box(x,hi-.01,d,2.7*r,.16,2.48*r,cream)
  }
}
function balustrade(f,w,front) {
  f.box(0,22.09,.21,w+.13,.19,1.05,roof)
  f.box(0,22.41,.03,w,.49,.5,mint)
  f.box(0,23.51,.03,w+.1,.16,.60,cream)
  f.box(0,23.63,.03,w+.13,.095,.69,roof)
  const count=Math.max(2,Math.round(w/(front?.54:.77)))
  for(let j=0;j<count;j++){
    const x=(j+.5)*w/count-w/2
    if(j%8===0)f.box(x,23,.02,.47,1.1,.56,cream)
    else f.cyl(x,22.63,.06,.134,.82,cream,.077,5,'masonry',true)
  }
}
function palacePortal(f,x,w,details) {
  const r=w/2, spring=6.28, h=2.28
  palaceVault(f,x,w)
  f.box(x,8.78,-1.26,w,.29,2.88,shade)
  for(const side of [-1,1]) {
    f.box(x+side*(r+.18),3.18,-1.23,.42,6.36,2.98,shade)
    f.box(x+side*(r+.13),3.23,.27,.25,6.46,.42,cream)
    f.box(x+side*(r+.10),6.30,.23,.53,.27,.62,gold,'metal')
  }
  for(let i=0;i<18;i++) {
    const a=PI*i/18,b=PI*(i+1)/18
    const px=x+r*Math.cos(a),qx=x+r*Math.cos(b),py=spring+h*Math.sin(a),qy=spring+h*Math.sin(b)
    f.quad([[px,py,.03],[px,8.78,.03],[qx,8.78,.03],[qx,qy,.03]],mint)
    portalCeiling(f,x,r,spring,h,a,b)
  }
  lineArch(f,x,spring,.36,r,h,.36,cream,24,.34)
  lineArch(f,x,spring,.40,r+.29,h+.29,.095,shade,24,.17)
  palaceGate(f,x,w,details,palaceCapital)
}
function winterPalace(T,work,building,obstacles) {
  const {frame,flush}=work, root=frame(), rings=building.rings.map(r=>r.map(local))
  const wallRings=[rings[0].filter((_,i)=>!(i>=25&&i<=30||i>=42&&i<=47)),...rings.slice(1)]
  baseRoof(T,root,wallRings,22.08,roof)
  const details=palaceDetails(work)
  // Y registration: sill/plinth, intermediate cornice, upper cornice.
  function bay(f,x0,x1,u0,u1,top=134,river=false,exposed=true) {
    const name=river?'winter-river':'winter'
    // Avoid pedestrians, vehicles and pavement below the basement windows.
    if(exposed)palaceWindows(f,x0,x1,u0,u1,top,false,river,details,palacePier)
    else f.panel(x0,x1,1.56,22.05,.001,name,[u0,top,u1,236],[.75,.75,.98,.98])
    if(river)f.box((x0+x1)/2,.83,-.065,x1-x0,1.62,.31,0x93806a)
    else if(u1-u0>20) {
      // Continue each sill down the same axis before the basement; avoid
      // the lowest part of the photograph containing visitors and vehicles.
      f.panel(x0,x1,.16,1.56,.005,name,[u0,236,u1,243.2],[.55,.55,.75,.75])
      f.box((x0+x1)/2,.716,.058,x1-x0,.078,.194,0xb6ac9c)
    } else {
      const n=Math.max(1,Math.round((x1-x0)/4.2))
      for(let j=0;j<n;j++)
        f.panel(x0+(x1-x0)*j/n,x0+(x1-x0)*(j+1)/n,.16,1.56,.005,name,[351,236,366.6,246.9])
    }
  }
  function cornice(f,w,isFront) {
    f.box(0,.17,.06,w,.36,.25,0x867367)
    f.box(0,1.63,.08,w,.13,.28,cream)
    f.box(0,8.93,.11,w,.16,.43,shade)
    f.box(0,9.12,.16,w+.10,.20,.63,cream)
    f.box(0,21.14,.18,w+.16,.32,.59,shade)
    f.box(0,21.64,.27,w+.23,.30,.87,cream)
    f.box(0,21.90,.32,w+.31,.19,.95,cream)
    if(isFront)balustrade(f,w,true)
    else f.box(0,22.32,0,w,.46,.54,mint)
  }
  function row(f,w,front=false,river=false,exposed=true) {
    if(w<2.8) {
      f.box(0,11,-.05,w,22,.1,mint)
    } else {
      const n=Math.max(1,Math.round(w/(river?5:3.88)))
      for(let j=0;j<n;j++){
        const a=j*w/n-w/2,b=(j+1)*w/n-w/2
        if(river){
          const u=351+(j%3)*15.9
          bay(f,a,b,u,u+15.9,127,true)
        } else {
          const u=[349.2,364.8,382.4][j%3]
          bay(f,a,b,u,u+[15.6,17.6,15][j%3],134,false,exposed)
        }
      }
      if(front) {
        const c=Math.max(1,Math.round(w/(river?5:11.5)))
        for(let j=0;j<c;j++)palacePier(f,(j+.04)*w/c-w/2,.27,river?.39:.43)
      }
    }
    cornice(f,w,front)
  }
  // Raster reference: south facade seen straight on. Split at every real risalit
  // so light and parallax follow the plan rather than a single flat billboard.
  const ranges = [
    [-106.53,-91.35,27.7,66.9,144],[-91.35,-75.61,67,118,138],
    [-75.59,-68.11,122,158,138],[-68.12,-52.07,187,233,138],
    [-52.07,-38.78,248,283,145],[-38.76,-27.65,284,346,134],
    [-27.65,-15.58,347,399,134],[-15.58,13.43,400,522,134],
    [13.43,25.9,525,578,134],[25.9,37.85,579,638,134],
    [37.83,49.77,641,677,145],[49.79,66.67,698,739,138],
    [66.71,73.44,764,805,138],[73.39,89.25,809,850,138],[89.23,109.79,852,918,144]
  ]
  // The return edges of each canopy are not solid room walls: the
  // survey includes the balcony over the porch in the building outline.
  // Project the nine window axes to the wall *behind* its four supports.
  function run(f,lo,hi,n){
    const step=(hi-lo)/n
    for(let i=0;i<n;i++)bay(f,lo+i*step,lo+(i+1)*step,309.5,325.5)
  }
  for(const [left,right,start,end] of [[48,41,45,44],[31,24,28,27]]){
    const ring=rings[0],[f,w]=face(frame,ring[left],ring[right])
    const [a,z]=ring[start],[b,v]=ring[end]
    const mid=(a+b)/2,depth=(z+v-ring[left][1]-ring[right][1])/2
    const centre=mid-(ring[left][0]+ring[right][0])/2
    run(f,-w/2,centre-2.015,4)
    run(f,centre+2.015,w/2,4)
    palaceWindows(f,centre-2.015,centre+2.015,451.5,472.5,134,true,false,details)
    for(const x of [-w/2+.39,centre-6.57,centre-2.215,centre+2.215,centre+6.57,w/2-.39]){
      const lo=9.2,hi=20.52
      f.box(x,lo+.36,.34,1.14,.72,1.085,cream)
      f.cyl(x,lo+.71,.34,.49,hi-lo-1.19,cream,.434,16,'masonry',true)
      palaceCapital(f,x,hi,.34,.425)
      f.box(x,hi,.34,1.28,.179,1.17,cream)
    }
    for(const [y,h,d,c] of [[8.9,.26,.88,shade],[9.13,.20,1.31,cream],[21.21,.38,1.06,shade],[21.65,.32,1.27,cream],[21.91,.17,1.56,cream]])
      f.box(0,y,.31,w,h,d,c)
    balustrade(f,w,true)
    const port=frame(mid,(z+v)/2)
    details.add('Крыльцо '+left,315,()=>portico(port,b-a,depth,palaceCapital))
    const half=(b-a)/2+8.7
    obstacles.push([[-half,-depth+.25],[half,-depth+.25],[half,-.39],[-half,-.39]]
      .map(([u,d])=>world([mid+u,(z+v)/2+d])))
  }
  for(const [index,ring] of rings.entries())for(let j=0;j<ring.length;j++){
    const a=ring[(j+1)%ring.length],b=ring[j], [f,w]=face(frame,a,b)
    if(w<.025)continue
    if(!index&&((j>=24&&j<=30)||(j>=41&&j<=47)))continue
    const outer=!index,south=outer&&a[1]>-112&&b[1]>-112&&b[0]-a[0]>2.5
    // The rear springing opens onto the Grand Courtyard. Trim only the
    // south edge of this inner ring, leaving the other five courts intact.
    if(!outer&&Math.abs(a[1]+125.72)<.11&&Math.abs(b[1]+125.72)<.11&&a[0]>b[0]){
      const left=Math.max(b[0],13.53),right=Math.min(a[0],-15.64)
      if(a[0]>left)row(frame((a[0]+left)/2,-125.72,PI),a[0]-left,false,false,false)
      if(right>b[0])row(frame((right+b[0])/2,-125.72,PI),right-b[0],false,false,false)
      continue
    }
    if(south) {
      if(a[0]>-38.9&&b[0]<38.01)continue
      const rect=ranges.find(([lo,hi])=>Math.abs(a[0]-lo)<.2&&Math.abs(b[0]-hi)<.2)
      if(!rect){row(f,w,true);continue}
      run(f,-w/2,w/2,a[0]>89?5:4)
      palacePier(f,-w/2+.38,.35,.45);palacePier(f,w/2-.38,.35,.45)
      cornice(f,w,true)
    } else {
      const river=outer&&a[1]<-272&&b[1]<-272&&a[0]-b[0]>6
      if(river) {
        const map=u=>55+(109.5-u)*3.816
        bay(f,-w/2,w/2,map(a[0]),map(b[0]),127,true)
        cornice(f,w,true)
      } else row(f,w,outer&&w>5.5,false,outer)
    }
  }
  const front=frame(0,-101.48)
  for(const [lo,hi,u0,u1,top] of ranges.slice(5,10)){
    if(lo===-15.58){
      palaceWindows(front,lo,hi,u0,u1,top,true,false,details)
      const rear=frame(0,-125.73,PI)
      rear.panel(-13.53,15.64,8.84,22.05,0,'winter',[u0,top,u1,201.65])
      for(const [l,r] of [[-15.64,-14.01],[-8.13,-5.46],[3.26,5.94],[11.82,13.53]])
        front.box((l+r)/2,4.46,-12.1,r-l,8.95,24.27,mint)
    }else bay(front,lo,hi,u0,u1,top)
  }
  for(const x of [-11.07,8.88])palacePortal(front,x,5.76,details)
  palacePortal(front,-1.1,8.6,details)
  palaceBalcony(front,details)
  for(const x of [-38.3,-33.5,-28.3,-27.3,-16.2,-14.63,-7.59,-6.02,3.92,5.5,12.41,13.95,25.58,26.6,31.5,37.36])
    palacePier(front,x,.52,.535)
  const central=front.child(-.455,0)
  for(const [y,h,d,c] of [[8.9,.26,.88,shade],[9.13,.20,1.31,cream],[21.21,.38,1.06,shade],[21.65,.32,1.27,cream],[21.91,.17,1.56,cream]])
    central.box(0,y,.31,76.8,h,d,c)
  balustrade(central,76.8,true)
  const clock=front.child(-1.1,.74)
  clock.box(0,22.72,0,14.4,1.59,1.10,mint)
  clock.panel(-7.3,7.3,22.02,23.65,.565,'winter',[429,120,495,132.4])
  clock.quad([[-7.36,23.55,.55],[7.36,23.55,.55],[0,26.77,.55]],0xffffff,'winter',[[429,120],[495,120],[461.5,104]])
  for(const sign of [-1,1]){
    clock.bar([0,26.72,.60],[sign*7.58,23.48,.60],.195,cream,'masonry',.195,7)
    clock.bar([0,26.92,.62],[sign*7.58,23.68,.62],.125,roof,'metal',.125,6)
  }
  clock.cyl(0,26.74,0,.54,.42,gold,.75,12,'metal')
  clock.ball(0,27.30,0,.59,.65,.56,gold)
  flag(clock,0,26.97,-.98,9.81,4.20)
  // Chimneys, vases and statues set the irregular silhouette above the balustrade.
  function sculptureRow(cx,river,len,n) {
    for(let j=0;j<n;j++){
      const x=cx-len/2+(j+.50)*len/n
      // The stepped risalits are metres apart in depth. Project each
      // pedestal down onto the actual balustrade rather than a mean line.
      const depths=[]
      for(let k=0;k<wallRings[0].length;k++){
        const [u,v]=wallRings[0][k],[a,b]=wallRings[0][(k+1)%wallRings[0].length]
        if(x>=Math.min(u,a)&&x<Math.max(u,a))depths.push(v+(x-u)*(b-v)/(a-u))
      }
      const z=river?Math.min(...depths):Math.max(...depths)
      const f=frame(0,z)
      f.box(x,23.43,0,.95,.77,.94,cream)
      f.box(x,23.87,0,1.10,.14,1.06,roof)
      if(j%3===0)human(f,x,23.95,0,2.80,0xa49d88,0,'masonry')
      else {
        f.cyl(x,23.92,0,.29,.51,stone,.27,7)
        f.cyl(x,24.38,0,.27,.81,stone,.66,9)
        f.cyl(x,25.19,0,.66,.47,stone,.29,9)
        f.cyl(x,25.66,0,.29,.15,stone,.41,9)
        f.ball(x,26,0,.21,.33,.21,stone,'masonry',5)
      }
    }
  }
  for(const [x,z,len,n] of [[-71,-104.3,67,12],[71,-105.4,68,12],[-24,-101.48,30,6],[24,-101.48,30,6],[-80,-280.24,54,10],[79,-279.84,58,11],[0,-274.1,94,15]])
    sculptureRow(x,z<-190,len,n)
  for(const x of [-92,-83,-78,-66,-44,-32,-21,-17,-9,10,14,25,46,54,61,72,77,91])for(const z of [-115.6,-268]){
    root.box(x,23.3,z,1.41,3.23,1.56,mint)
    root.box(x,24.83,z,1.75,.34,1.92,roof)
    root.box(x,25.06,z,1.5,.20,1.70,dark)
  }
  // Grand Church and western bell cupolas; silhouettes modelled from the river elevation.
  for(const [x,z,r,gilded] of [[91,-153,3.32,true],[-79.7,-266,3.23,false]]){
    const c=gilded?gold:roof
    root.cyl(x,22,z,r,5.93,mint,r*.96,24)
    for(let j=0;j<12;j++){
      const a=j*TAU/12
      root.cyl(x+r*Math.cos(a),22,z+r*Math.sin(a),.17,5.5,cream,.13,7)
    }
    root.cyl(x,27.3,z,r+.33,.42,cream,r+.34,24)
    root.cyl(x,27.72,z,r+.31,.72,c,r*.82,24,'metal')
    dome(root,x,28.44,z,r*.84,2.76,c)
    root.cyl(x,31.08,z,.67,1.42,c,.35,12,'metal')
    root.ball(x,32.62,z,.59,.73,.61,gold)
    root.bar([x,33.2,z],[x,35.22,z],.085,gold)
    root.bar([x-.63,34.59,z],[x+.63,34.59,z],.085,gold)
  }
  flush('Зимний дворец')
  details.flush()
}

export function addPalaceSquare(THREE, scene, project, buildings) {
  const work=workshop(THREE,scene)
  const footprint=id=>buildings.find(b=>b.id===id)
  const obstacles=[]
  const palace=footprint('r69424')
  if(palace) { winterPalace(THREE,work,palace,obstacles); obstacles.push(palace.rings[0]) }
  // Other surveyed landmarks are registered separately for frustum culling.
  const blocks=[footprint("r1453436"),footprint("w309796655"),footprint("r1453435")].filter(Boolean)
  generalStaff(THREE,work,blocks)
  obstacles.push(...blocks.map(b=>b.rings[0]))
  alexanderColumn(work)
  squareLights(work,obstacles)
  obstacles.push([[-12.49,-12.29],[-12.2,11.87],[12.63,11.61],[12.34,-12.55]].map(world))
  // The cut-stone pedestals stand proud of the wall, below the bronze.
  for(const s of [-1,1]) {
    const x=1.09-s*10.85, z=130.23-s*10.85*.0114
    obstacles.push([[x-1.46,z-1.13],[x+1.46,z-1.13],[x+1.46,z+.06],[x-1.46,z+.06]].map(world))
  }
  // Projecting arch jambs do not occupy the clear passage.
  for(const [x0,x1,z0,z1] of [[-11.8,-7.41,129.6,140.38],[9.61,14.4,129.8,140.19],[-9,-6.8,161.57,172.5],[10.23,12.6,161.6,177.95]])
    obstacles.push([[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(world))
  return {obstacles,exclude:architecturalIds}
}

function staffColumn(f,x,z=.45,r=.46) {
  f.box(x,10.359,z,r*2.48,.502,r*2.48,shade)
  f.cyl(x,10.61,z,r*1.17,.23,cream,r*1.12,12)
  f.cyl(x,10.83,z,r,9.24,cream,r*.83,12)
  f.cyl(x,19.84,z,r*.87,.24,shade,r*1.02,12)
  f.cyl(x,20.06,z,r*1.03,.68,cream,r*1.39,10)
  f.box(x,20.79,z,2.88*r,.17,2.87*r,cream)
}
function staffCornice(f,w,front,passage) {
  for(const [y,h,depth,c] of [[.20,.42,.18,0x897566],[3.17,.22,.35,cream],[9.53,.20,.49,shade],[9.84,.33,.62,cream],[10.23,.20,.32,cream],[20.86,.24,.49,cream],[22.75,.41,.72,shade],[23.15,.28,1.10,cream],[23.52,.23,1.21,roof]])
    if(!passage||y>3.2)f.box(0,y,depth*.34,w+.095,h,depth,c)
  if(front) {
    for(let i=0;i<Math.floor(w/.60);i++)f.box(-w/2+.24+i*.60,22.55,.47,.21,.23,.49,cream)
  }
}
function staffFootprint(T,work,building,solids) {
  const {frame,flush}=work, root=frame(), rings=building.rings.map(r=>r.map(local))
  baseRoof(T,root,rings,23.54,0x727978)
  // Two survey stations on each passage wall represent one straight run
  // of five bays, not six. Do not duplicate the bay at the join.
  rings[0]=rings[0].filter(([x,z])=>!(Math.abs(x)<13&&z>149&&z<152))
  for(const [inner,ring] of rings.entries())for(let j=0;j<ring.length;j++){
    const a=ring[(j+1)%ring.length],b=ring[j]
    const front=!inner&&((building.id==='r1453436'&&a[1]<=131&&b[1]<=131&&a[0]>-90&&a[0]>b[0]) ||
      (building.id==='w309796655'&&a[0]>b[0]&&a[1]<131&&b[1]<131) ||
      (building.id==='r1453435'&&a[1]<74&&b[1]<74))
    // At the two tangencies clip bays to the outer columns. Continuing the
    // OSM wing underneath a projecting pier would slice through the casting.
    const trim=p=>front&&Math.abs(p[0])<13&&p[1]>126?
      [1.09+Math.sign(p[0])*13.179,130.23+Math.sign(p[0])*.15]:p
    const [f,w]=face(frame,trim(a),trim(b))
    if(w<.025)continue
    const colonnade=front&&Math.max(a[1],b[1])>116.1
    const passage=!inner&&w>20&&Math.max(Math.abs(a[0]),Math.abs(b[0]))<13&&Math.min(a[1],b[1])>=140&&Math.max(a[1],b[1])<162
    const covered=!inner&&Math.max(Math.abs(a[0]),Math.abs(b[0]))<13&&Math.min(a[1],b[1])>=130&&Math.max(a[1],b[1])<187&&!passage
    if(w<2.10||covered) {
      f.box(0,11.76,-.123,w,23.52,.20,ochre)
      continue
    }
    const n=passage?5:Math.max(1,Math.round(w/(colonnade?3.23:3.98)))
    const style=passage?'passage':colonnade?'arched':front?'street':'court'
    for(let i=0;i<n;i++){
      const l=-w/2+i*w/n
      solids.bay(f,l+w/(2*n),w/n,passage&&i===2?'door':style)
      if(colonnade&&Math.abs(f.p(l,0,0)[0])>14.5)staffColumn(f,l,.31,.43)
    }
    staffCornice(f,w,front,passage)
  }
  flush(building.id==='w309796655'?'Восточное крыло':'Главный штаб')
}

// The opening is cut out of the ochre field up to the spring line. All
// metalwork casts its own shadow, with no second image on the wall behind.
function archEnd(f,r,top,primary,solids) {
  const h=9.76, width=primary?13.18:r+2.10
  for(let j=0;j<42;j++){
    const a=j*PI/42,b=(j+1)*PI/42
    const x=r*Math.cos(a),y=h+r*Math.sin(a),xx=r*Math.cos(b),yy=h+r*Math.sin(b)
    f.quad([[xx,yy,.02],[x,y,.02],[x,top,.02],[xx,top,.02]],ochre)
  }
  for(const side of [-1,1]){
    solids.pier(f,r,width,side,top,primary)
    if(primary)for(const x of [r+.55,width-.50])staffColumn(f,side*x,.34,.44)
  }
  lineArch(f,0,h,.53,r,r,.26,cream,40,.52)
  lineArch(f,0,h,.61,r+.26,r+.26,.12,shade,40,.43)
  lineArch(f,0,h,.49,r+.38,r+.38,.19,cream,40,.41)
  f.box(0,h+r+.30,.56,.67,.91,.39,cream)
  for(const [y,d,c] of [[20.98,.60,cream],[22.62,.66,shade],[23.02,.97,cream],[23.50,1.13,roof]])f.box(0,y,.27,width*2+.16,.23,d,c)
  for(let i=-Math.floor(width/.58);i<=Math.floor(width/.58);i++)
    f.box(i*.58,22.378,.338,.228,.273,.438,cream)
  if(primary) {
    f.box(0,25.15,-.06,2*width-.84,3.271,.316,ochre)
    // Twelve separately modelled festoons and a dentilled attic course.
    for(let i=0;i<12;i++){
      const x=(i-5.5)*1.579
      const pt=t=>[x+t*.784,25.692-.813*(1-t*t),.223]
      for(let j=-4;j<4;j++)f.bar(pt(j/4),pt((j+1)/4),.117,bronze,'metal',.117,6)
      f.ball(x,25.417,.181,.227,.232,.13,bronze)
      f.ball(x-.788,25.652,.192,.208,.229,.116,bronze)
    }
    for(const y of [24.497,25.978])f.box(0,y,.128,19.715,.146,.338,cream)
    f.box(0,26.72,.22,26.84,.48,1.13,cream)
    f.box(0,27.03,.25,26.87,.18,1.25,roof)
  }
}
function staffVault(work,front,back,r1,r2,primary,solids) {
  const common=work.frame()
  const transform=(f,x,y,z=0)=>f.p(x,y,z)
  const span=(a,b,c,d,col,ao=1)=>common.quad([a,b,c,d],col,'masonry',undefined,ao)
  archEnd(front,r1,23.54,primary,solids)
  archEnd(back,r2,23.54,false,solids)
  const interp=(x,y,t)=>{
    const a=transform(front,x*r1,y,0),b=transform(back,-x*r2,y,0)
    return a.map((q,i)=>q+(b[i]-q)*t)
  }
  // 3D ashlar imposts and alternating recessed bands in the barrel.
  for(const side of [-1,1]){
    const width=primary?4.7:2.1
    const edge=(f,r,x,y)=>transform(f,x,y)
    const outer=side*(r1+width),bouter=-side*(r2+2.08)
    const a=edge(front,r1,outer,0),b=edge(back,r2,bouter,0)
    const c=edge(back,r2,bouter,23.5),d=edge(front,r1,outer,23.5)
    span(...(side>0?[a,b,c,d]:[b,a,d,c]),ochre)
    const wall=(t,y,depth=0)=>{
      const x=side*(1-depth/(r1+(r2-r1)*t))
      return interp(x,y,t)
    }
    function lining(a,b,y0,y1,d0,d1,color,ao=.90) {
      const corners=[wall(a,y0,d0),wall(b,y0,d0),wall(b,y1,d1),wall(a,y1,d1)]
      if(side>0)corners.reverse()
      common.quad(corners,color,'masonry',undefined,ao)
    }
    // Continuous granite dado, white belt and raised ochre rustication. A niche
    // on either side interrupts the field underneath the stucco meander.
    const base=wall(0,0), end=wall(1,0)
    const [liningFrame,ln]=face(work.frame,...(side<0?
      [[base[0],base[2]],[end[0],end[2]]]:[[end[0],end[2]],[base[0],base[2]]]))
    const nicheHalf=1.04/ln
    liningFrame.box(0,1.35,-.13,ln+.055,2.77,.40,0xd7b5a0,'porphyry')
    liningFrame.box(0,2.91,.039,ln,.38,.16,cream)
    liningFrame.box(0,8.94,.04,ln,.14,.27,cream)
    liningFrame.box(0,9.21,.02,ln,.48,.21,shade)
    liningFrame.box(0,9.52,.083,ln,.16,.28,cream)
    liningFrame.box(0,9.69,.13,ln,.18,.43,cream)
    for(let j=0;j<13;j++){
      const lo=3.10+j*.446, hi=lo+.446
      const intervals=j<10?[[0,.50-nicheHalf],[.50+nicheHalf,1]]:[[0,1]]
      for(const [a,b] of intervals){
        lining(a,b,lo,lo+.025,.02,.058,cream)
        lining(a,b,lo+.025,hi-.028,.058,.058,ochre)
        lining(a,b,hi-.028,hi,.058,.02,0xcca267)
      }
    }
    lining(.5-nicheHalf,.5+nicheHalf,3.10,7.56,-.39,-.39,0x80613f,.64)
    liningFrame.box(0,3.30,-.10,2.09,.43,.69,stone)
    liningFrame.box(0,7.50,-.13,2.1,.15,.66,shade)
    for(const s of [-1,1])liningFrame.box(s*1.05,5.34,-.16,.09,4.52,.49,0xaf8450)
    solids.niche(liningFrame)
    for(let i=0;i<Math.floor(ln/.63);i++){
      const x=-ln*.5+i*.63+.32
      for(const [dx,dy,w,h] of [[-.26,.01,.055,.4],[-.015,.19,.54,.055],[.23,.035,.055,.30],[.10,-.1,.26,.055],[-.03,-.039,.055,.17]])
        liningFrame.box(x+dx,9.20+dy,.155,w,h,.067,cream)
    }
  }
  cofferedBarrel(common,front,back,r1,r2,primary)
  // Cap the span; the longer second arcade bends towards Bolshaya Morskaya.
  const a=front.p(-r1-(primary?4.7:2.08),23.55,0),b=front.p(r1+(primary?4.7:2.08),23.55,0)
  const c=back.p(-r2-2.08,23.55,0),d=back.p(r2+2.08,23.55,0)
  span(a,b,c,d,roof)
}
function coronation(f) {
  const patina=0x424736
  // Six horses, a chariot, Victory and the pedestrian figures. Not a quadriga.
  f.box(0,25.16,-4.75,25.9,3.20,9.54,ochre)
  f.box(0,26.96,-4.54,26.95,.36,9.75,cream)
  f.box(0,27.34,-4.52,17.95,.62,9.35,ochre)
  f.box(0,27.85,-4.42,16.35,.46,9.16,stone)
  for(let i=0;i<6;i++) {
    const x=(i-2.5)*2.11
    const h=f.child(x,-2.62-Math.abs(x)*.20,Math.sign(x)*-.052*Math.abs(x))
    const y=30
    h.ball(0,y,0,.65,.79,1.47,patina)
    h.ball(0,y+.04,-1.07,.66,.85,.67,patina)
    h.bar([0,y+.08,.79],[0,y+1.93,1.23],.63,patina,'metal',.34,8)
    h.bar([0,y+1.89,1.24],[0,y+1.50,2.05],.36,patina,'metal',.26,9)
    h.ball(0,y+1.9,1.25,.36,.43,.45,patina)
    for(const s of [-1,1]) {
      h.bar([s*.19,y+2.11,1.20],[s*.26,y+2.49,1.12],.11,patina,'metal',.03)
      for(const leg of [-1,1]){
        const bend=leg===1 && (i%2===0?s===1:s===-1)
        const knee=[s*.36,y-(bend?.75:1.04),leg*(bend?1.57:1.00)]
        h.bar([s*.32,y-.25,leg*.93],knee,.24,patina,'metal',.129)
        h.bar(knee,[s*.38,y-(bend?1.34:1.93),leg*(bend?1.24:1.25)],.133,patina,'metal',.115)
      }
    }
    h.bar([0,y+.38,-1.54],[.1,y-1.42,-1.87],.17,patina,'metal',.075)
    f.bar([x,30.50,-1.9-Math.abs(x)*.2],[Math.sign(x)*.59,32.28,-7.3],.043,patina)
  }
  for(const s of [-1,1]){
    human(f,6.97*s,28.09,-2.02,4.05,patina,s===1?1:2)
    f.bar([7.38*s,28.13,-2],[7.92*s,33.02,-1.94],.071,patina)
    f.ball(1.46*s,29.28,-6.59,.18,1.16,1.26,patina)
  }
  f.cyl(0,29.21,-6.7,1.51,2.40,patina,1.76,13,'metal')
  human(f,0,31.29,-6.69,4.26,patina,1)
  f.bar([1.13,35.22,-6.66],[1.35,37.28,-6.62],.082,patina)
  lineArch(f,1.31,36.89,-6.56,.46,.54,.11,patina,12,.06)
  f.ball(1.34,37.68,-6.55,.17,.28,.16,patina)
  for(const s of [-1,1])f.bar([1.34,37.69,-6.54],[1.34+.63*s,37.95,-6.58],.115,patina,'metal',.038)
}
function generalStaff(T,work,buildings) {
  const {frame,flush}=work
  const start=work.origin.children.length
  const solids=staffSolids(T,work,workshop(T,new T.Group()))
  for(const b of buildings)staffFootprint(T,work,b,solids)
  solids.flush()
  // Two OSM overhead footprints: first faces the square, second turns towards the street.
  const entry=frame(1.09,130.23,PI+.0114)
  staffVault(work,entry,frame(1.46,140.27,-.011),8.52,8.52,true,solids)
  staffVault(work,frame(1.72,161.69,PI-.003),frame(-.84,180.88,.653),8.51,8.21,false,solids)
  coronation(entry)
  const top=frame(-43.69,142.84)
  top.cyl(0,22.75,0,8.65,1.82,roof,8.61,36)
  dome(top,0,24.51,0,8.57,6.87,0x677275)
  top.cyl(0,31.20,0,.89,.54,stone,.80,16)
  flag(top,0,31.67,0,4.59,2.52)
  flush('Арки Главного штаба')
  // Match the plaster on the piers and cornices to the infill between them.
  for(const m of work.origin.children.slice(start)){
    if(m.material.name==='Palace Square: masonry')m.material=solids.finish
  }
}

function candelabrum(f,scale=1) {
  const patina=0x474137
  for(const [a,b,r,t] of [[0,.22,.46,.44],[.22,.47,.39,.33],[.47,.76,.32,.25],[.76,1.3,.24,.21],[1.3,1.47,.27,.25],[1.47,4.76,.145,.096],[4.76,4.95,.19,.155],[4.95,6.72,.088,.071]])
    f.cyl(0,a*scale,0,r*scale,(b-a)*scale,patina,t*scale,12,'metal')
  for(const [base,count,distance,height] of [[4.46,4,.78,5.08],[4.95,4,1.32,5.76],[6.06,1,0,6.68]])for(let k=0;k<count;k++){
    const t=k*TAU/count+(count===4&&distance<1?PI/4:0)
    const x=Math.cos(t)*distance*scale,z=Math.sin(t)*distance*scale
    if(distance){
      f.bar([0,base*scale,0],[x,(height-.15)*scale,z],.05*scale,patina)
      f.bar([x,(height-.15)*scale,z],[x,height*scale,z],.061*scale,patina)
      f.bar([x*.13,(base+.34)*scale,z*.13],[x*.86,(height-.14)*scale,z*.86],.037*scale,patina)
    }
    const y=height*scale
    f.cyl(x,y-.07*scale,z,.143*scale,.14*scale,bronze,.194*scale,6,'metal')
    f.cyl(x,y+.07*scale,z,.16*scale,.46*scale,0xe6d7b6,.268*scale,6,'opal')
    f.cyl(x,y+.53*scale,z,.308*scale,.22*scale,patina,.056*scale,6,'metal')
    f.cyl(x,y+.73*scale,z,.062*scale,.21*scale,gold,.002*scale,6,'metal')
    for(let i=0;i<6;i++) {
      const t=i*TAU/6,dx=Math.sin(t)*scale,dz=Math.cos(t)*scale
      f.bar([x+dx*.168,y+.05*scale,z+dz*.168],[x+dx*.28,y+.54*scale,z+dz*.28],.017*scale,bronze,'metal',.016*scale,4)
    }
  }
}
function alexanderColumn(work) {
  const {frame,flush}=work, f=frame(0,0,-.011)
  const red=0xf5ae99, gray=0x99938c, patina=0x514b44
  // The grey steps, red monolith and cast-bronze mouldings have distinct roughness.
  for(const [lo,hi,w,col,type] of [
    [0,.24,10.38,gray,'masonry'],[.24,.5,10.11,0x645d56,'masonry'],
    [.50,.78,9.12,gray,'masonry'],[.78,1.00,9.03,0x736962,'masonry'],
    [1,1.5,8.11,0xd18d75,'porphyry'],[1.50,3.45,6.30,red,'porphyry'],
    [3.45,4.57,6.18,0xcd8c70,'porphyry'],[4.57,4.69,6.24,patina,'metal'],
    [4.69,4.80,6.36,bronze,'metal'],[4.80,7.88,5.31,0x484338,'metal'],
    [7.88,8.05,6.30,0x302d28,'metal'],[8.05,8.28,6.17,patina,'metal'],
    [8.28,8.98,5.78,patina,'metal'],[8.98,9.63,5.11,patina,'metal'],
    [9.63,9.82,5.28,bronze,'metal']]) f.box(0,(lo+hi)/2,0,w,hi-lo,w,col,type)
  // 25.6 m uninterrupted tapered granite, 3.50/3.15 m at base/capital.
  f.cyl(0,9.79,0,2.38,.29,bronze,2.23,64,'metal')
  f.cyl(0,10.07,0,2.19,.25,patina,1.86,64,'metal')
  f.cyl(0,10.31,0,1.75,25.60,red,1.575,72,'porphyry')
  for(const [base,r,t,h] of [[35.72,1.66,1.69,.13],[35.85,1.72,1.87,.18],[36.02,1.86,2.20,.43],[36.45,2.24,2.44,.15]])
    f.cyl(0,base,0,r,h,patina,t,48,'metal')
  for(let i=0;i<44;i++){
    const a=TAU*i/44,x=Math.cos(a),z=Math.sin(a)
    f.ball(2.07*x,36.24,2.07*z,.165,.29,.165,0x625746,'metal',5)
    f.bar([x*2.15,9.92,z*2.15],[x*2.04,10.21,z*2.04],.107,bronze,'metal',.085)
  }
  f.box(0,36.92,0,4.94,.68,4.94,patina,'metal')
  f.cyl(0,37.25,0,1.56,1.82,patina,1.53,36,'metal')
  f.cyl(0,38.97,0,1.78,.26,patina,1.72,36,'metal')
  dome(f,0,39.23,0,1.52,1.73,patina)
  const angel=f.child(.41,-.09,PI)
  human(angel,0,40.90,0,4.26,0x574e46,1)
  for(const s of [-1,1])for(let i=0;i<8;i++){
    const a=i/7
    angel.bar([.29*s,43.53,-.18],[s*(1.32-.66*a),43.34+a*1.95,-.64],.18,patina,'metal',.081,7)
    angel.bar([s*(1.32-.66*a),43.34+a*1.95,-.64],[s*(1.51-.67*a),42.25+a*2.84,-.91],.122,patina,'metal',.021,6)
  }
  f.box(-.38,44.22,-.13,.207,6.56,.21,patina,'metal')
  f.box(-.38,46.105,-.13,2.43,.284,.22,patina,'metal')
  for(let side=0;side<4;side++) {
    const g=f.child(0,0,side*PI/2)
    // Bronze relief and laurel festoon, bronze mounts on separate planes.
    for(const y of [4.80,7.88])g.box(0,y,2.74,5.38,.13,.16,0x70624c,'metal')
    for(const x of [-2.62,2.62])g.box(x,6.345,2.75,.13,3.10,.16,bronze,'metal')
    pedestalRelief(g,side)
    for(let j=0;j<18;j++){
      const pt=t=>[t*2.50,8.51+.74*t*t,2.985-.09*t*t]
      g.bar(pt(j/9-1),pt((j+1)/9-1),.124,bronze,'metal',.145,6)
    }
    // A second, finer inner fence stands inside an outer chain boundary.
    const fence=g.child(0,7.96)
    fence.box(0,.15,0,16.22,.30,.40,0x87726b)
    for(const y of [.40,1.28,1.46])fence.box(0,y,0,16.16,.061,.071,bronze,'metal')
    for(let i=0;i<69;i++){
      const x=-7.96+i*15.92/69
      fence.cyl(x,.31,0,.026,1.22,bronze,.024,5,'metal')
      if(i%3===0){
        fence.cyl(x,1.50,0,.083,.237,patina,.009,5,'metal')
        fence.bar([x,.4,0],[x+.34,1.24,0],.024,patina,'metal',.020,4)
        fence.bar([x,.4,0],[x-.34,1.24,0],.024,patina,'metal',.020,4)
      }
    }
    for(let i=0;i<8;i++){
      const x=-7.96+i*1.99
      fence.box(x,.97,0,.118,1.50,.144,bronze,'metal')
      fence.ball(x,1.78,0,.104,.158,.104,0x756147,'metal',6)
    }
    const chain=g.child(0,12.12)
    for(let i=0;i<10;i++){
      const x=-12.12+i*2.424
      chain.cyl(x,.04,0,.061,.77,bronze,.053,7,'metal')
      chain.ball(x,.84,0,.092,.10,.092,0x63513c,'metal',6)
      const point=t=>[x+t*2.424,.71-.245*Math.sin(PI*t),0]
      for(let j=0;j<5;j++)chain.bar(point(j/5),point((j+1)/5),.016,patina,'metal',.016,4)
    }
  }
  for(const [x,z] of [[-10.83,-10.81],[11.07,-10.98],[11.13,10.12],[-10.58,10.0]]) candelabrum(frame(x,z))
  flush('Александровская колонна')
}

// Local +Z points south. Each bronze face uses its own stereo solution.
function pedestalRelief(f,side) {
  const [name,top]=[['south',280],['west',287],['north',262],['east',261]][side]
  f.columnRelief(name)
  // Individually modelled frame, leaf band and counter-curved festoon.
  const key='alexander-'+name
  f.panel(-2.66,2.66,7.87,8.17,2.877,key,[146,top-38,807,top-3])
  f.panel(-2.55,2.55,8.29,9.23,2.941,key,[187,top-174,765,top-91])
  for(const s of [-1,1]){
    f.ball(2.42*s,9.14,2.49,.34,.51,.28,bronze,'metal',9)
    f.ball(2.48*s,9.60,2.54,.137,.157,.18,0x685942,'metal',9)
    for(let j=0;j<7;j++)f.bar([s*2.35,9.20,2.48],[s*(1.79+.071*j),9.68-.078*j,2.75],.096,bronze,'metal',.05)
  }
}
function squareLights(work,obstacles) {
  // OSM street_lamp n11126126049 through n11126126073; keep the lamp axes
  // separate from the photographic sources since they need parallax.
  const pts=[[30.13,113.79],[61.06,106.11],[83.81,89.47],[99.97,61.21],
    [102.85,24.91],[102.85,-13.52],[158.18,-71.38],[136.48,-54.88],
    [115.11,-38.63],[170.29,-130.53],[138.95,-108.01],[108.85,-85.86],
    [83.77,-91.95],[63.72,-119.32],[46.29,-142.97],[-85.32,-50.69],
    [-65.53,-65.35],[-45.03,-80.21],[-25.91,-94.13],[-11.66,-104.39],
    [16.38,-124.52],[30.21,-137.39],[-98.07,-41.66],[-125.84,-21.31],[-137.54,-13.00]]
  const iron=0x323532
  for(const [x,z] of pts) {
    const f=work.frame(...local([x,z]))
    for(const [lo,hi,r,t] of [[0,.16,.29,.26],[.16,.52,.24,.18],[.52,.70,.19,.15],[.70,1.68,.14,.12],[1.68,1.83,.18,.17],[1.83,6.64,.101,.071],[6.63,6.95,.104,.116],[6.95,7.64,.077,.068]])
      f.cyl(0,lo,0,r,hi-lo,iron,t,10,'metal')
    for(let j=0;j<5;j++){
      const a=j*PI/2+.63,xx=j?Math.sin(a):0,zz=j?Math.cos(a):0,high=j?7.55:7.90
      if(j) {
        f.bar([0,6.61,0],[xx,7.02,zz],.054,iron)
        f.bar([xx,7.02,zz],[xx,7.34,zz],.042,iron)
        f.bar([0,6.97,0],[.74*xx,6.92,.74*zz],.033,iron)
      }
      f.cyl(xx,high-.36,zz,.07,.17,iron,.172,9,'metal')
      f.ball(xx,high,zz,.253,.276,.253,0xf2e5bc,'opal',10)
    }
    obstacles.push([[x-.22,z-.22],[x+.22,z-.22],[x+.22,z+.22],[x-.22,z+.22]])
  }
  work.flush('Исторические фонари Дворцовой площади')
}

// On the square-facing arch the central barrel is white with three rows of
// gilded recessed coffers between two darker sculpted friezes. The other end
// turns: interpolate the ends of the passage rather than extruding blindly.
function cofferedBarrel(common,front,back,r1,r2,primary) {
  function pt(a,t,inset) {
    const rp=r1-inset, rq=r2-inset
    const f=front.p(Math.cos(a)*rp,9.76+Math.sin(a)*rp,0)
    const b=back.p(-Math.cos(a)*rq,9.76+Math.sin(a)*rq,0)
    return f.map((v,k)=>v*(1-t)+b[k]*t)
  }
  const span=(v,c,ao=1,material='masonry')=>common.quad(v,c,material,undefined,ao)
  const n=25, rows=primary?3:6
  for(let i=0;i<n;i++) {
    const a=PI*i/n,b=PI*(i+1)/n, da=b-a
    for(const [lo,hi,d0,d1,c] of [
      [0,.042,.005,.044,cream],[.042,.057,.044,.136,shade],[.057,.162,.136,.136,0x634f38],
      [.162,.18,.136,.072,cream],[.18,.204,.072,.044,cream],
      [.796,.82,.044,.072,cream],[.82,.838,.072,.136,cream],[.838,.943,.136,.136,0x634f38],
      [.943,.958,.136,.044,shade],[.958,1,.044,.005,cream]
    ])span([pt(a,lo,d0),pt(b,lo,d0),pt(b,hi,d1),pt(a,hi,d1)],c,.86)
    for(const t of [.109,.891]){
      const mid=(a+b)*.5
      const inner=pt(mid,t,.17)
      const sides=8
      for(let k=0;k<sides;k++) {
        const radial=v=>pt(mid+.052*Math.cos(v),t+.048*Math.sin(v),.17)
        const u=TAU*k/sides
        const tip=pt(mid+.031*Math.cos(u+.39),t+.037*Math.sin(u+.39),.325)
        const leaf=radial(u)
        const next=radial(u+TAU/sides)
        span([inner,leaf,tip],0x725e43,.90,'metal')
        span([inner,tip,next],0x997d51,.88,'metal')
      }
    }
    for(let row=0;row<rows;row++){
      const dt=.592/rows, t0=.204+row*dt
      const cell=(x,y,d)=>pt(a+x*da,t0+y*dt,d)
      const rect=(q,d)=>[cell(q,q,d),cell(1-q,q,d),cell(1-q,1-q,d),cell(q,1-q,d)]
      let rim=rect(0,.044)
      for(const [step,depth,c,ao] of [[.135,.044,cream,1],[.154,.019,shade,.85],[.194,-.071,gold,.94],[.238,-.083,0xcba65d,.78],[.244,-.10,0x715631,.85]]){
        const inner=rect(step,depth)
        for(let k=0;k<4;k++)span([rim[k],rim[(k+1)%4],inner[(k+1)%4],inner[k]],c,ao)
        rim=inner
      }
      span(rim,0x827257,.85)
      const center=cell(.5,.5,.006)
      for(let k=0;k<12;k++) {
        const petal=(v,w,d)=>cell(.50+Math.cos(v)*w,.5+Math.sin(v)*w*.73,d)
        const u=k*PI/6
        span([center,petal(u,.165,-.085),petal(u+.26,.216,-.04),petal(u+PI/6,.165,-.085)],0xa68b54,.97,'metal')
      }
    }
  }
}
