// Vertex skylight on actual solids, not UVs projected from a photograph.
// For each Fibonacci direction rasterise a depth field, then integrate the
// visible part of each vertex hemisphere. This runs offline, never in the app.
import * as T from 'three'
import { writeFileSync } from 'node:fs'
import { mountChariot } from '../src/staff-chariot.js'

function bake(g){
  const pos=g.attributes.position.array,norm=g.attributes.normal.array,idx=g.index.array
  const n=pos.length/3,lit=new Float32Array(n),weights=new Float32Array(n)
  const projected=new Float32Array(pos.length),axis=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3()
  g.computeBoundingSphere()
  const {center,radius}=g.boundingSphere
  const size=1200,scale=(size-4)/(radius*2)
  const depth=new Float32Array(size*size)
  const taps=96
  for(let i=0;i<taps;i++){
    const a=2.39996323*i,h=1-2*(i+.5)/taps,r=Math.sqrt(1-h*h)
    axis.set(r*Math.cos(a),h,r*Math.sin(a))
    right.set(axis.z,0,-axis.x).normalize()
    up.crossVectors(axis,right)
    for(let k=0;k<pos.length;k+=3){
      const x=pos[k]-center.x,y=pos[k+1]-center.y,z=pos[k+2]-center.z
      projected[k]=(x*right.x+z*right.z)*scale+size*.5
      projected[k+1]=(x*up.x+y*up.y+z*up.z)*scale+size*.5
      projected[k+2]=x*axis.x+y*axis.y+z*axis.z
    }
    depth.fill(-Infinity)
    for(let k=0;k<idx.length;k+=3){
      const a=3*idx[k],b=3*idx[k+1],c=3*idx[k+2]
      const x=projected[a],y=projected[a+1],z=projected[a+2]
      const x0=Math.ceil(Math.min(x,projected[b],projected[c]))
      const y0=Math.ceil(Math.min(y,projected[b+1],projected[c+1]))
      const x1=Math.floor(Math.max(x,projected[b],projected[c]))
      const y1=Math.floor(Math.max(y,projected[b+1],projected[c+1]))
      const ux=projected[b]-x,uy=projected[b+1]-y,uz=projected[b+2]-z
      const vx=projected[c]-x,vy=projected[c+1]-y,vz=projected[c+2]-z
      const det=ux*vy-uy*vx
      if(Math.abs(det)<.00001)continue
      for(let j=y0;j<=y1;j++)for(let l=x0;l<=x1;l++){
        const u=((l-x)*vy-(j-y)*vx)/det
        const v=((j-y)*ux-(l-x)*uy)/det
        if(u>=0&&v>=0&&u+v<=1)depth[j*size+l]=Math.max(depth[j*size+l],z+u*uz+v*vz)
      }
    }
    for(let j=0;j<n;j++){
      const k=3*j, w=axis.x*norm[k]+axis.y*norm[k+1]+axis.z*norm[k+2]
      if(w<=0)continue
      weights[j]+=w
      const p=Math.round(projected[k+1])*size+Math.round(projected[k])
      if(depth[p]-projected[k+2]<.013+.007/w)lit[j]+=w
    }
  }
  return Buffer.from(lit.map((d,i)=>Math.round(255*Math.max(0,Math.min(1,d/(weights[i]||1)))))).toString('base64')
}

const origin=new T.Group()
mountChariot(T,origin,{p:(...v)=>v})
const codes=origin.children.flatMap(m=>[m.geometry,m.userData.lod.far]).map(g=>bake(g))
writeFileSync(new URL('../src/staff-skylight.js',import.meta.url),
  '// Derived from the sculpted surfaces by tools/staff_brass_ao.mjs. CC BY-SA 4.0, STAFF-CHARIOT.md.\n'+
  'export const skyVisibility=[\n'+codes.map(s=>"  '"+s+"'").join(',\n')+'\n]\n')
