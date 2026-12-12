import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { columnGeometry, mountColumnStereo } from '../src/column-stereo.js'
import { columnProfiles } from '../src/column-stereo-data.js'
import { makeVisibility } from '../src/performance.js'
import { addPalaceSquare } from '../src/landmarks.js'

const labels = ['north', 'east', 'south', 'west']

// Weld the coincident vertices split for hard side normals. Every half-edge
// should have a single reverse; a floating front sheet would fail here.
function closed(geometry) {
  const pos = geometry.attributes.position
  const byPosition = new Map(), ids = []
  for (let i=0; i<pos.count; i++) {
    const xyz = [pos.getX(i), pos.getY(i), pos.getZ(i)].join(',')
    if (!byPosition.has(xyz)) byPosition.set(xyz, byPosition.size)
    ids.push(byPosition.get(xyz))
  }
  const stride = byPosition.size
  const used = new Set(), indices = geometry.index.array
  for (let i=0; i<indices.length; i+=3) {
    for (let j=0; j<3; j++) {
      const a=ids[indices[i+j]], b=ids[indices[i+(j+1)%3]]
      assert.notEqual(a,b)
      assert.ok(!used.has(a*stride+b))
      used.add(a*stride+b)
    }
  }
  for (const k of used) assert.ok(used.has((k%stride)*stride+Math.floor(k/stride)))
}

test('Four stereo solutions: different depth data, watertight shells, small far meshes', () => {
  const corners = [[-2.575,0,0],[2.575,0,0],[-2.575,2.978,0]]
  assert.equal(new Set(labels.map(k => columnProfiles[k].bytes)).size,4)
  for (const k of labels) {
    for (const step of [1,8]) {
      const g = columnGeometry(T,k,corners,step)
      closed(g)
      g.computeBoundingBox()
      assert.ok(g.boundingBox.min.z<-.09 && g.boundingBox.max.z>.22,k)
      assert.ok(g.attributes.uv.array.every(v => v>=0 && v<=1),k)
      assert.ok(g.attributes.normal.array.every(Number.isFinite),k)
      const tris=g.index.count/3
      if(step===1)assert.ok(tris>42000 && tris<46000,k)
      else assert.ok(tris<990,k)
    }
  }
})

test('Untextured bronze has oblique parallax and steps down outside the approach', () => {
  const scene = new T.Scene()
  const mesh = mountColumnStereo(T,scene,(...v)=>v,'north',null)
  const near=mesh.geometry, update=makeVisibility(scene)
  update(new T.Vector3(0,1.7,80),'balanced')
  assert.equal(mesh.geometry,mesh.userData.lod.far)
  update(new T.Vector3(0,1.7,13),'balanced')
  assert.equal(mesh.geometry,near)
  assert.ok(mesh.castShadow && mesh.receiveShadow && !mesh.material.map)
  const ray = new T.Raycaster(new T.Vector3(4,6.34,2.87),new T.Vector3(-1,0,0))
  assert.ok(ray.intersectObject(mesh).length>0)
})

test('The four casts use the existing colour plates on the correct column faces', () => {
  const scene=new T.Scene()
  const three={...T,TextureLoader:class { load(path) {
    const tex=new T.Texture(); tex.name=path; return tex
  }}}
  const buildings=JSON.parse(readFileSync(new URL('../data/buildings.json',import.meta.url)))
  addPalaceSquare(three,scene,null,buildings)
  for (const [k,name] of labels.entries()) {
    const m=scene.getObjectByName('Александровская колонна / стереорельеф / '+name)
    assert.ok(m && m.material.map.name.endsWith('alexander-'+name+'.webp'))
    m.geometry.computeBoundingBox()
    const c=m.geometry.boundingBox.getCenter(new T.Vector3())
    const axis=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]][k]
    assert.ok(c.dot(new T.Vector3(...axis))>2.65)
  }
})

test('Visible sides retain their original mesh; only faces hidden behind stone are skipped',()=>{
  const pillar=new T.Group(), camera=new T.PerspectiveCamera()
  pillar.rotation.y=.64
  pillar.position.set(6,0,-13)
  const panel=mountColumnStereo(T,pillar,(...p)=>p,'north',null)
  pillar.updateMatrixWorld(true)
  const g=panel.geometry
  const p=new T.Vector3(), pos=g.attributes.position
  // Check every omitted index against the actual pedestal core, not only
  // triangle centres. The convex shadow of that block contains the entire
  // triangle whenever it contains all three vertices.
  const draws=[]
  for(const [x,y,z] of [[0,1.7,13],[13,1.7,0],[-13,1.7,0],[0,1.7,-13],[10,1.7,-10],[3,12,2]]) {
    camera.position.copy(pillar.localToWorld(new T.Vector3(x,y,z)))
    camera.updateMatrixWorld(true)
    panel.onBeforeRender(null,null,camera,g)
    const {start,count}=g.drawRange
    draws.push(Math.min(count,g.index.count)/3)
    const checked=new Set()
    for(let i=0;i<g.index.count;i++){
      if(i>=start&&i<start+count)continue
      const id=g.index.getX(i)
      if(checked.has(id))continue
      checked.add(id)
      p.fromBufferAttribute(pos,id)
      if(p.z>2.62){
        const t=(p.z-2.62)/(p.z-z)
        assert.ok(t>=0&&t<1)
        p.lerp(new T.Vector3(x,y,z),t)
      }
      assert.ok(Math.abs(p.x)<2.64&&Math.abs(p.z)<2.64&&p.y>1.54&&p.y<7.86)
    }
    panel.onAfterRender()
    assert.deepEqual(g.drawRange,{start:0,count:Infinity})
  }
  assert.deepEqual(draws,[44832,16436,16436,0,16436,44832])
  const far=panel.userData.lod.far
  panel.onBeforeRender(null,null,camera,far)
  assert.deepEqual(far.drawRange,{start:0,count:Infinity})
})
