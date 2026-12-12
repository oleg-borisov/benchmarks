import * as T from 'three'
import { bounds, inside } from './geography.js'
import { diabaseCourses } from './diabase.js'

// A polar course is not a Cartesian grid. Preserve the actual stagger, radius,
// wear and chisel widths from the material bake. +Z runs down the source map.
export function settTemplate(pitch) {
  const pos=[],uv=[],rgb=[],stones=[]
  const tau=Math.PI*2
  function vertex(x,y,z,tint){
    pos.push(x,y,z);uv.push(.5+x/pitch,.5-z/pitch);rgb.push(tint,tint,tint)
  }
  for(const {inner,outer,n,phase,stones:row} of diabaseCourses()){
    for(let i=0;i<n;i++){
      const stone=row[i]
      const a=n===1?0:(i-phase+stone.offset)*tau/n
      const b=n===1?tau:(i+1-phase+row[(i+1)%n].offset)*tau/n
      const arcSteps=n===1?12:Math.max(1,Math.ceil((b-a)*Math.sqrt(outer/.026)))
      const x=Math.cos((a+b)/2)*(inner+outer)*.5
      const z=Math.sin((a+b)/2)*(inner+outer)*.5
      if(Math.max(Math.abs(x),Math.abs(z))>pitch*.5)continue
      const first=pos.length/3, ring=[],indices=[]
      // Two radii and nonparallel radial cuts: the outer arris is longer.
      function contour(inset,top){
        for(const outerSide of n===1?[true]:[true,false]){
          const r=outerSide?outer-inset:inner+inset
          const delta=n===1?0:inset/r
          for(let k=0;k<=(n===1?arcSteps-1:arcSteps);k++){
            const t=outerSide?k/arcSteps:1-k/arcSteps
            const theta=a+delta+(b-a-2*delta)*t
            const u=r*Math.cos(theta),v=r*Math.sin(theta)
            const y=top?stone.depth+stone.tilt*((r-inner)/.103-.5):-.00025
            vertex(u,y,v,top?1:.64)
            if(!top)ring.push([u,v])
          }
        }
      }
      contour(.00135,false)
      contour(.003+stone.chip,true)
      const m=ring.length
      // Top vertices are separate from the bevel for sharp normal breaks.
      contour(.003+stone.chip,true)
      for(let j=0;j<m;j++){
        const low=first+j,next=first+(j+1)%m
        indices.push(low,low+m,next+m, low,next+m,next)
      }
      const top=first+2*m
      if(n===1){
        for(let j=1;j<m-1;j++)indices.push(top,top+j+1,top+j)
      }else{
        for(let j=0;j<arcSteps;j++){
          const p=top+j,q=top+m-1-j
          indices.push(p,q,p+1, p+1,q,q-1)
        }
      }
      stones.push({x,z,ring,indices})
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  const indices=stones.flatMap(s=>s.indices)
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere()
  const bins=new Map()
  for(const stone of stones){
    const ix=Math.floor(stone.x*2),iz=Math.floor(stone.z*2),key=ix*32+iz
    if(!bins.has(key))bins.set(key,{x:(ix+.5)*.5,z:(iz+.5)*.5,stones:[],indices:[]})
    const block=bins.get(key)
    block.stones.push(stone);block.indices.push(...stone.indices)
  }
  for(const block of bins.values()){
    block.indices=new Uint16Array(block.indices)
    const [l,t,r,d]=bounds(block.stones.flatMap(s=>s.ring))
    block.corners=[[l,t],[l,d],[r,d],[r,t]]
  }
  return {stones,g,blocks:[...bins.values()]}
}

// Both dark border courses are polygons with large holes, not individual bays.
// Clip in material coordinates before testing corners, including the holes.
function clip(ring,half){
  for(const axis of [0,1])for(const sign of [-1,1]){
    const next=[]
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const p=ring[j],q=ring[i],a=sign*p[axis]-half,b=sign*q[axis]-half
      if((a>0)!==(b>0)){
        const t=a/(a-b)
        next.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])
      }
      if(b<=0)next.push(q)
    }
    ring=next
  }
  return ring
}

function localBins(cell,blocks){
  const bins=[]
  const [l,t,r,d]=bounds(cell.boundary)
  function fits(corners){
    for(let i=0;i<corners.length;i++){
      const u=corners[i][0],v=corners[i][1]
      if(!inside(u,v,cell.boundary))return false
      for(const h of cell.holes)if(inside(u,v,h))return false
    }
    return true
  }
  for(const block of blocks){
    if(block.x+.36<l||block.z+.36<t||block.x-.36>r||block.z-.36>d)continue
    // Reuse entire interior blocks. Only cut bins need per-corner tests.
    if(!cell.holes.length&&fits(block.corners)){
      bins.push(block);continue
    }
    // Leave stones cut by granite to the fitted mortar bed; never extrude a
    // complete cobble through the inlay or over the kerb on a curved border.
    const indices=[]
    for(const stone of block.stones)if(fits(stone.ring))indices.push(...stone.indices)
    if(indices.length)bins.push({x:block.x,z:block.z,indices:new Uint16Array(indices)})
  }
  return bins
}

// One shared position/normal/UV buffer for the entire square. A small pool
// only streams indices for nearby half-metre bins, never rebuilds stone meshes.
export function settField(group,material,pitch){
  const cells=[],slots=[]
  const last=new T.Vector2(Infinity,Infinity)
  let previous,template
  // At grazing angles even a few millimetres can expose the LOD boundary.
  // Ease normals and tint into the same row of the baked surface before the
  // last geometry bin. Keep the actual joint depth and leave the base alone.
  const fade={value:3.85}
  material.onBeforeCompile=shader=>{
    shader.uniforms.settRange=fade
    shader.vertexShader='uniform float settRange;\n'+shader.vertexShader.replace(
      '#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        if(abs(position.y)>0.00001){
          vec3 here=(modelMatrix*vec4(position,1.)).xyz;
          float d=distance(here.xz,cameraPosition.xz);
          float detail=1.-smoothstep(.48*settRange,settRange-.8,d);
          objectNormal=mix(vec3(0.,1.,0.),objectNormal,detail);
          vColor.rgb=mix(vec3(1.),vColor.rgb,detail);
        }`)
  }
  function add(rings,rotation){
    const c=Math.cos(rotation),s=Math.sin(rotation)
    const projected=rings.map(ring=>ring.map(([x,z])=>[x*c+z*s,z*c-x*s]))
    const [x,z,u,v]=bounds(projected[0])
    for(let i=Math.floor(x/pitch);i<=Math.floor(u/pitch);i++){
      for(let j=Math.floor(z/pitch);j<=Math.floor(v/pitch);j++){
        const a=(i+.5)*pitch,b=(j+.5)*pitch
        const local=projected.map(ring=>clip(ring.map(([px,pz])=>[px-a,pz-b]),pitch*.5))
        const boundary=local[0],holes=local.slice(1).filter(h=>h.length>=3)
        if(boundary.length<3)continue
        const [l,t,r,d]=bounds(boundary)
        if(r-l<.07||d-t<.07)continue
        if(holes.some(h=>boundary.every(([x,z])=>inside(x*.99999,z*.99999,h))))continue
        cells.push({x:a*c-b*s,z:a*s+b*c,rotation,c,s,boundary,holes})
      }
    }
  }
  function slot(){
    const {g}=template
    const geometry=new T.BufferGeometry()
    for(const [key,attr] of Object.entries(g.attributes))geometry.setAttribute(key,attr)
    geometry.setIndex(new T.BufferAttribute(new Uint16Array(g.index.count),1).setUsage(T.DynamicDrawUsage))
    geometry.boundingSphere=g.boundingSphere
    const mesh=new T.Mesh(geometry,material)
    mesh.matrixAutoUpdate=false;mesh.receiveShadow=true;mesh.renderOrder=5
    mesh.name='Дворцовая / ряды брусчатки'
    group.add(mesh)
    return mesh
  }
  function update({x,z},quality){
    if(previous===quality&&(last.x-x)**2+(last.y-z)**2<.24)return
    previous=quality;last.set(x,z)
    const range=({low:2.5,balanced:3.85,high:5,ultra:6.5})[quality]??3.85
    fade.value=range
    let used=0
    for(const cell of cells){
      const dx=x-cell.x,dz=z-cell.z
      if(dx*dx+dz*dz>(range+pitch*.71)**2){cell.bins=null;continue}
      const u=dx*cell.c+dz*cell.s,v=dz*cell.c-dx*cell.s
      if(Math.max(Math.abs(u),Math.abs(v))>range+pitch*.5)continue
      template??=settTemplate(pitch)
      cell.bins??=localBins(cell,template.blocks)
      let count=0,target
      for(const block of cell.bins){
        if((u-block.x)**2+(v-block.z)**2>range**2)continue
        target??=slots[used]??(slots[used]=slot())
        target.geometry.index.array.set(block.indices,count)
        count+=block.indices.length
      }
      if(!count)continue
      const {geometry}=target
      geometry.setDrawRange(0,count)
      geometry.index.clearUpdateRanges()
      geometry.index.addUpdateRange(0,count)
      geometry.index.needsUpdate=true
      target.visible=true
      target.position.set(cell.x,0,cell.z)
      target.rotation.y=-cell.rotation;target.updateMatrix()
      used++
    }
    for(let i=used;i<slots.length;i++)slots[i].visible=false
  }
  return {add,update}
}
