import * as T from 'three'
import { glazing, renderFinish } from './citySurface.js'
import { Batch } from './geometry.js'

// A bay spans [-.5,.5] in X and one storey in Y. Only those two axes scale:
// reveals, plaster, stiles and drip edges use the same metre depths on a
// 2.8 m or 4.2 m bay. Front points toward -Z, as on the OSM outer rings.
const C = s => new T.Color(s)
const limestone=C('#ecdfc8'), trim=C('#ded7c9'), shadow=C('#786857')
const wood=C('#58382a'), oak=C('#372c25'), bronze=C('#b58d50')
const rect=(x,y,w,h,d)=>[[x,y,-d],[x,y+h,-d],[x+w,y+h,-d],[x+w,y,-d]]
const inset=(r,amount,depth)=>rect(r[0][0]+amount,r[0][1]+amount,
  r[2][0]-r[0][0]-amount*2,r[2][1]-r[0][1]-amount*2,depth)

function ring(batch,outer,inner,color) {
  for(let i=0;i<4;i++) {
    const j=(i+1)%4
    batch.quad(outer[i],outer[j],inner[j],inner[i],color)
  }
}
function rail(batch,x,y,w,h,base,d,color) {
  const front=rect(x,y,w,h,d)
  ring(batch,rect(x,y,w,h,base),front,color)
  batch.quad(...front,color)
}

export function bayGeometry(door,detailed,profile=0) {
  const plaster=new Batch(), joinery=new Batch()
  const w=door?.44:.404, sill=door?.015:.207, top=.8, h=top-sill
  const opening=rect(-w/2,sill,w,h,.143)
  const surround=inset(opening,-.043,.143)
  // Separate continuous spandrels and side piers; there is no wall at
  // the face of the opening. The only surface at the back is the glazing.
  ring(plaster,rect(-.5,0,1,1,.143),surround,C('#ffffff'))
  for(let i=0;i<plaster.xyz.length/3;i++){
    const ao=i%4>=2?.82:plaster.xyz[i*3+1]>.99?.89:1
    plaster.rgb[i*3]=plaster.rgb[i*3+1]=plaster.rgb[i*3+2]=ao
  }
  if(profile===2){
    // Chamfered courses beside the ground-floor opening, never across it.
    for(const [x,w] of [[-.5,.255],[.245,.255]])for(let i=0;i<6;i++){
      const y=.157+i*.114
      const inner=rect(x,y,w,.111,.144)
      const outer=rect(x,y+.006,w,.099,.156)
      ring(plaster,inner,outer,C('#ddd9d2'))
      plaster.quad(...outer,C('#fbf8f2'))
    }
  }
  if(profile===3){
    for(const x of [-.282,.282]){
      joinery.quad([x,.88,-.169],[0,.952,-.169],[0,.982,-.169],[x,.91,-.169],limestone)
      joinery.quad([x,.91,-.169],[0,.982,-.169],[0,.982,-.143],[x,.91,-.143],trim)
      joinery.quad([x,.88,-.143],[0,.952,-.143],[0,.952,-.169],[x,.88,-.169],shadow)
    }
  }
  const bevel=inset(opening,-.037,.181)
  const lip=inset(opening,0,.175)
  const frame=inset(opening,.008,.055)
  if(detailed){
    ring(joinery,surround,bevel,trim)
    ring(joinery,bevel,inset(opening,-.027,.192),limestone)
    ring(joinery,inset(opening,-.027,.192),lip,trim)
  } else ring(joinery,surround,lip,trim)
  ring(joinery,lip,frame,shadow)
  const sash=door?oak:trim
  if(detailed){
    ring(joinery,frame,inset(opening,.026,.057),sash)
    ring(joinery,inset(opening,.026,.057),inset(opening,.029,.035),shadow)
    rail(joinery,-.008,sill+.014,.016,h-.028,.027,.063,sash)
    rail(joinery,-w/2+.011,top-.179,w-.022,.022,.029,.065,sash)
  } else {
    joinery.quad(...rect(-.009,sill,.018,h,.063),sash)
    joinery.quad(...rect(-w/2,top-.18,w,.022,.066),sash)
  }
  if(door){
    joinery.quad(...rect(-w/2+.003,sill,w-.006,h-.17,.04),wood)
    if(detailed){
      for(const x of [-.182,.034])for(const y of [.055,.299]){
        const face=rect(x,y,.148,y<.1?.21:.283,.055)
        ring(joinery,face,inset(face,.013,.067),C('#81583c'))
        ring(joinery,inset(face,.013,.067),inset(face,.021,.051),oak)
        joinery.quad(...inset(face,.021,.051),C('#64432c'))
      }
      rail(joinery,-.034,.32,.014,.078,.055,.116,bronze)
      rail(joinery,-.247,.002,.494,.032,.024,.195,shadow)
    }
  } else {
    rail(joinery,-.274,.17,.548,.036,.14,.212,limestone)
    if(detailed){
      rail(joinery,-.25,.148,.50,.023,.14,.183,trim)
      rail(joinery,-.274,.831,.548,.034,.14,.219,limestone)
      rail(joinery,-.245,.865,.49,.012,.137,.2,trim)
      rail(joinery,-.255,.811,.51,.02,.14,.169,shadow)
    }
  }
  function geometry(batch) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(batch.xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(batch.rgb,3))
    if(batch===plaster){
      const uv=[]
      for(let i=0;i<batch.xyz.length;i+=3)uv.push(batch.xyz[i]+.5,batch.xyz[i+1])
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    }
    g.setIndex(batch.indices);g.computeVertexNormals()
    return g
  }
  return {plaster:geometry(plaster),joinery:geometry(joinery)}
}

// Far glazing is a structural layer behind the opening, not an image of a
// facade. A skyline gradient in the four vertices gives subdued colour shifts.
function paneGeometry() {
  const g=new T.PlaneGeometry(.422,.61).rotateY(Math.PI).translate(0,.503,-.026)
  g.setAttribute('color',new T.Float32BufferAttribute(
    [1,1,1, 1,1,1, .42,.38,.32, .48,.43,.4],3))
  return g
}
const key=(x,z)=>x*65536+z
const CELL=12, TILE=116
const qualityRadius={low:[17,60],balanced:[27,98],high:[37,115],ultra:[52,146]}

export function cityBays(scene,stats) {
  const shells=new Map(),cells=new Map()
  const pane=paneGeometry()
  const glass=glazing(scene)
  glass.side=T.FrontSide
  const farGlass=new T.MeshLambertMaterial({vertexColors:true,
    polygonOffset:true,polygonOffsetFactor:-.25,polygonOffsetUnits:-1})
  const plaster=renderFinish(scene).clone()
  const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.81,side:T.DoubleSide})
  const temp=new T.Matrix4(),color=new T.Color()
  // Cache one short record per vertical strip, rather than a separate object,
  // matrix and mesh for every window in the 2.45 x 1.98 km map.
  function add(x,z,dx,dz,bayWidth,base,dy,levels,tint,door,seed,accent) {
    const i=Math.floor(x/CELL),j=Math.floor(z/CELL),id=key(i,j)
    if(!cells.has(id))cells.set(id,{rows:[]})
    const cell=cells.get(id),row={x,z,dx,dz,bayWidth,base,dy,levels,tint,door,seed,accent}
    cell.rows.push(row)
    const block=key(Math.floor(x/TILE),Math.floor(z/TILE))
    if(!shells.has(block))shells.set(block,{rows:[],count:0})
    const tile=shells.get(block)
    tile.rows.push(row);tile.count+=levels
    stats.doors+=door?1:0
    stats.windows+=levels-(door?1:0)
  }
  function matrix({x,z,dx,dz,bayWidth,base,dy},level) {
    return temp.set(dx*bayWidth,0,-dz,x, 0,dy,0,base+dy*level,
      dz*bayWidth,0,dx,z, 0,0,0,1)
  }

  // Group by distance AND type. Six pairs of draw calls for the live
  // street, independently of building count. Never reduce physical depth on
  // low quality. Only the range and the number of moulding steps change.
  const pools=Array.from({length:6},(_,i)=>({
    geo:bayGeometry(i===1||i===5,i<4,i),capacity:0,index:0,
  }))
  function pick(row,i,tier) {
    if(tier)return i===0&&row.door?5:4
    if(i===0)return row.door?1:2
    return i===1&&row.accent?3:0
  }
  function reserve(pool,count,near) {
    pool.index=0
    if(pool.capacity>=count)return
    if(pool.capacity){
      if(pool.glass){scene.remove(pool.glass);pool.glass.dispose()}
      scene.remove(pool.face,pool.frame)
      pool.face.dispose();pool.frame.dispose()
    }
    pool.capacity=2**Math.ceil(Math.log2(Math.max(32,count)))
    pool.face=new T.InstancedMesh(pool.geo.plaster,plaster,pool.capacity)
    pool.frame=new T.InstancedMesh(pool.geo.joinery,finish,pool.capacity)
    pool.frame.instanceMatrix=pool.face.instanceMatrix
    if(near){
      pool.glass=new T.InstancedMesh(pane,glass,pool.capacity)
      pool.glass.instanceMatrix=pool.face.instanceMatrix
      pool.glass.matrixAutoUpdate=false;pool.glass.frustumCulled=false
      pool.glass.name='Кварталы / ближние стёкла'
      pool.glass.receiveShadow=true
      pool.glass.setColorAt(0,color)
      scene.add(pool.glass)
    }
    pool.face.instanceMatrix.setUsage(T.DynamicDrawUsage)
    pool.face.setColorAt(0,color)
    pool.face.instanceColor.setUsage(T.DynamicDrawUsage)
    for(const mesh of [pool.face,pool.frame]){
      mesh.name='Кварталы / '+(mesh===pool.face?'простенки':'наличники')
      // All instances in these pools already passed the radial cull.
      mesh.frustumCulled=false;mesh.matrixAutoUpdate=false
      mesh.receiveShadow=true;mesh.castShadow=near
      scene.add(mesh)
    }
  }
  let lastX=Infinity,lastZ=Infinity,lastQuality=''
  function update(position,quality='balanced') {
    const {x,z}=position
    if(lastQuality===quality&&(x-lastX)**2+(z-lastZ)**2<6.25)return
    lastX=x;lastZ=z;lastQuality=quality
    const [near,mid]=qualityRadius[quality]||qualityRadius.balanced
    const active=[[],[]],counts=[0,0,0,0,0,0]
    for(let i=Math.floor((x-mid)/CELL);i<=Math.floor((x+mid)/CELL);i++)
      for(let j=Math.floor((z-mid)/CELL);j<=Math.floor((z+mid)/CELL);j++){
        const cell=cells.get(key(i,j))
        if(!cell)continue
        const a=Math.max(i*CELL-x,0,x-(i+1)*CELL)
        const b=Math.max(j*CELL-z,0,z-(j+1)*CELL)
        if(a*a+b*b>mid*mid)continue
        const tier=a*a+b*b<near*near?0:1
        for(const row of cell.rows){
          // Back-facing façades are occluded by the shell. The 3 m margin
          // exceeds the update interval and moulding projection together.
          if((x-row.x)*row.dz-(z-row.z)*row.dx< -3)continue
          active[tier].push(row)
          for(let k=0;k<row.levels;k++)counts[pick(row,k,tier)]++
        }
      }
    pools.forEach((pool,i)=>reserve(pool,counts[i],i<4))
    for(const tier of [0,1])for(const row of active[tier]){
      for(let i=0;i<row.levels;i++){
        const pool=pools[pick(row,i,tier)]
        pool.face.setMatrixAt(pool.index,matrix(row,i))
        if(pool.glass)pool.glass.setColorAt(pool.index,paneTint(row,i))
        pool.face.setColorAt(pool.index++,row.tint)
      }
    }
    for(const pool of pools){
      if(!pool.capacity)continue
      pool.frame.visible=pool.face.visible=pool.index>0
      pool.frame.count=pool.face.count=pool.index
      if(pool.glass){
        pool.glass.visible=pool.index>0
        pool.glass.count=pool.index
        pool.glass.instanceColor.needsUpdate=true
      }
      if(!pool.index)continue
      for(const attr of [pool.face.instanceColor,pool.face.instanceMatrix]){
        attr.clearUpdateRanges()
        attr.addUpdateRange(0,pool.index*attr.itemSize)
        attr.needsUpdate=true
      }
    }
    stats.near=counts[0]+counts[1]+counts[2]+counts[3];stats.mid=counts[4]+counts[5]
  }
  function paneTint(row,i){
    const hash=Math.imul(row.seed+i*59,2654435761)>>>0
    return color.setHex([0x506170,0x596568,0x384750,0x6a726e,0x494943,0x526372][hash%6])
  }

  // Compact the static background layer once. On software WebGL, a separate
  // instanced draw of each two-triangle pane is more expensive than the entire
  // street. Keep the angular sky shader on the active near pools only.
  function finishAll() {
    for(const tile of shells.values()){
      const positions=new Float32Array(tile.count*12)
      const normals=new Int8Array(tile.count*12)
      const colors=new Uint8Array(tile.count*12)
      const indices=new (tile.count*4>65535?Uint32Array:Uint16Array)(tile.count*6)
      let n=0
      for(const row of tile.rows){
        const {x,z,dx,dz,bayWidth,base,dy}=row,w=bayWidth*.211
        for(let i=0;i<row.levels;i++,n++){
          const tint=paneTint(row,i)
          for(let k=0;k<4;k++){
            const along=k<2?-w:w,up=k===1||k===2,off=n*12+k*3
            positions[off]=x+dx*along+dz*.012
            positions[off+1]=base+(i+(up?.808:.198))*dy
            positions[off+2]=z+dz*along-dx*.012
            normals[off]=Math.round(127*dz);normals[off+2]=Math.round(-127*dx)
            const f=up?255:105
            colors[off]=Math.round(f*tint.r)
            colors[off+1]=Math.round(f*tint.g)
            colors[off+2]=Math.round(f*tint.b)
          }
          const q=4*n,k=n*6
          indices[k]=q;indices[k+1]=q+1;indices[k+2]=q+2
          indices[k+3]=q;indices[k+4]=q+2;indices[k+5]=q+3
        }
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.BufferAttribute(positions,3))
      g.setAttribute('normal',new T.BufferAttribute(normals,3,true))
      g.setAttribute('color',new T.BufferAttribute(colors,3,true))
      g.setIndex(new T.BufferAttribute(indices,1))
      const mesh=new T.Mesh(g,farGlass)
      mesh.name='Кварталы / стёкла'
      mesh.userData.range=465
      mesh.matrixAutoUpdate=false
      scene.add(mesh)
    }
    shells.clear()
    scene.userData.cityDetail=update
  }
  return {add,finish:finishAll}
}
