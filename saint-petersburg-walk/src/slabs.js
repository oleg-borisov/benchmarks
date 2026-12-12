import * as T from 'three'

// Millimetre coordinates in a small dictionary of clipped top faces and
// chamfers. Positions are local to the same grid as the UVs in ground.js.
export function readSlabs(words){
  const [signature,pitch,shapeCount,slabCount]=words
  if(signature!==0x4731||pitch<=0||shapeCount<1||slabCount<1)throw Error('Invalid granite header')
  const shapes=new Uint32Array(shapeCount),rows=new Map()
  let at=4
  for(let i=0;i<shapeCount;i++){
    const n=words[at]
    if(!(n>0)||n%3!==0)throw Error('Invalid granite shape')
    shapes[i]=at
    at+=1+n*2
  }
  if(words.length!==at+slabCount*4)throw Error('Truncated granite mesh')
  for(;at<words.length;at+=4){
    const row=words[at+1]
    if(words[at+2]<0||words[at+2]>2||words[at+3]<0||words[at+3]>=shapeCount)throw Error('Invalid granite placement')
    if(!rows.has(row))rows.set(row,[])
    rows.get(row).push(at)
  }
  return {words,shapes,rows,step:pitch/1000}
}

// One draw for the nearby inlays. Only repack on a change of paving unit;
// leave everything beyond this ring to the precisely aligned base mesh.
export function slabField(group,words,bearing,granite,tints){
  const {shapes,rows,step}=readSlabs(words)
  const c=Math.cos(bearing),s=Math.sin(bearing)
  const g=new T.BufferGeometry(),cap=49152
  const mesh=new T.Mesh(g,granite)
  mesh.rotation.y=-bearing;mesh.receiveShadow=true;mesh.frustumCulled=false
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;mesh.visible=false
  mesh.name='Дворцовая / плиты гранита'
  group.add(mesh)
  function stream(name,size){
    const attr=new T.BufferAttribute(new Float32Array(size*cap),size)
    attr.setUsage(T.DynamicDrawUsage);g.setAttribute(name,attr)
    return attr
  }
  const pos=stream('position',3),normal=stream('normal',3),uv=stream('uv',2),rgb=stream('color',3)
  const p=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
  let prevI,prevJ,profile
  return function update({x,z},quality){
    const i=Math.round((x*c+z*s)/step),j=Math.round((z*c-x*s)/step)
    if(i===prevI&&j===prevJ&&profile===quality)return
    prevI=i;prevJ=j;profile=quality
    const radius=({low:5,balanced:9,high:12,ultra:15})[quality]??9
    let count=0
    for(let row=j-radius;row<=j+radius;row++){
      const entries=rows.get(row)
      if(!entries)continue
      for(const at of entries){
        const column=words[at]
        const fraction=((column-i)**2+(row-j)**2)/radius**2
        if(fraction>1)continue
        const fade=Math.min(1,Math.max(0,(.89-fraction)*1.59))
        const base=shapes[words[at+3]],n=words[base]
        if(count+n>cap)throw Error('Granite mesh capacity exceeded')
        const tint=tints[words[at+2]],pitch=words[at+2]===0?2*step:step
        for(let vertex=0;vertex<n;vertex++){
          const index=base+1+2*vertex,dx=words[index]
          const u=column*step+(dx>>1)*.001,v=row*step+words[index+1]*.001
          const top=dx&1,shade=top?1:1-.26*fade
          pos.setXYZ(count,u,top?.0043:-.0002,v)
          uv.setXY(count,u/(3*pitch)+1/6,.25-v/(2*pitch))
          rgb.setXYZ(count,tint.r*shade,tint.g*shade,tint.b*shade)
          if(vertex%3===2){
            p.fromBufferAttribute(pos,count-2)
            a.fromBufferAttribute(pos,count-1).sub(p)
            b.fromBufferAttribute(pos,count).sub(p)
            a.cross(b).normalize()
            a.x*=fade;a.z*=fade;a.y=1+(a.y-1)*fade
            a.normalize()
            for(let k=count-2;k<=count;k++)normal.setXYZ(k,a.x,a.y,a.z)
          }
          count++
        }
      }
    }
    mesh.visible=count>0
    g.setDrawRange(0,count)
    if(!count)return
    for(const attr of [pos,normal,uv,rgb]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,count*attr.itemSize);attr.needsUpdate=true
    }
  }
}
