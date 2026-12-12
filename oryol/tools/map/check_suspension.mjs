// Offline checks with the same OSM and surface model as the walk.
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import { createLand, JUBILEE } from '../../src/land.js'
import { buildSuspension } from '../../src/suspension.js'

const data = file => JSON.parse(readFileSync(new URL('../../data/'+file,import.meta.url), 'utf8'))
const land = createLand(data('map.json'), data('dem.json'))
const {length,width,from,y} = JUBILEE
const ground = (u,v) => land.ground(...from(u,v))-y-.04
const model = buildSuspension(length,width,{},ground,'low')
model.updateMatrixWorld(true)
const {update,setDusk} = model.userData
const {children} = model
const deck = model.getObjectByName('Покрытие')
const dressing = model.getObjectByName('Облицовка откосов у моста')
const bulbMaterial = model.getObjectByName('Гирлянды и плафоны').material
const printMaterial = model.getObjectByName('Афиша • Орёл').material
const deckGeometry = deck.geometry
const materials = children.map(o=>o.material)
const ray = new Raycaster()
assert.equal(children.length,7)
assert.equal(model.userData.level,1)
assert.ok(dressing && deckGeometry.attributes.uv1)
assert.equal(deck.material.lightMap.channel,1)

const levels = []
let probes = 0
function checkLevel(label,p,quality,expected,limit) {
  update(p,quality,true)
  assert.equal(model.userData.level,expected,label)
  assert.equal(deck.geometry,deckGeometry)
  let triangles=0,bytes=0
  for (const [i,mesh] of children.entries()) {
    assert.equal(mesh.material,materials[i])
    const g=mesh.geometry
    assert.ok(g.index && g.index.count>0 && g.index.count%3===0,mesh.name)
    triangles += g.index.count/3
    bytes += g.index.array.byteLength
    for (const [key,attr] of Object.entries(g.attributes)) {
      assert.ok(attr.array.every(Number.isFinite),mesh.name+' '+key)
      assert.equal(attr.count,g.attributes.position.count)
      bytes += attr.array.byteLength
    }
    assert.ok(g.index.array.every(v=>v<g.attributes.position.count),mesh.name)
    if(!g.boundingSphere) g.computeBoundingSphere()
    assert.ok(g.boundingSphere.radius>0,mesh.name)
  }
  assert.ok(triangles<=limit,label+' budget: '+triangles)
  levels[expected]=children.map(o=>o.geometry)
  // 3 x 113 deck samples, including both landings.
  for (const u of [-1.33,0,1.33]) for (let i=0; i<=112; ++i) {
    const v=(i/112-.5)*(length-.12)
    ray.set(new Vector3(u,1.55,v),new Vector3(0,-1,0))
    const hit=ray.intersectObjects([deck,dressing],false)[0]
    assert.ok(hit && hit.object===deck && Math.abs(hit.point.y)<.012,label+' intruding at '+[u,v])
    ++probes
  }
  // The posts, grip and deck occupy the same space at every resolution.
  for (const s of [-1,1]) {
    ray.set(new Vector3(0,1.091,1.88),new Vector3(s,0,0))
    const grip=ray.intersectObject(model.getObjectByName('Окрашенная сталь • перила и подвески'))[0]
    assert.ok(grip && Math.abs(grip.distance-(width*.5-.642))<.021,label+' grip')
    ray.set(new Vector3(s*(width*.5-.31),1.34,-length/2),new Vector3(0,0,1))
    const post=ray.intersectObject(model.getObjectByName('Устои и порталы'))[0]
    assert.ok(post && Math.abs(post.distance-(length*.18-.3075))<.03,label+' portal')
  }
  setDusk(true)
  const lit=bulbMaterial.emissiveIntensity
  assert.ok(lit>1 && printMaterial.emissiveIntensity>0 && deck.material.lightMapIntensity>0)
  setDusk(false)
  assert.ok(bulbMaterial.emissiveIntensity<lit && printMaterial.emissiveIntensity===0 && deck.material.lightMapIntensity===0)
  console.log('%s: %d triangles, %d active attribute/index bytes',label,triangles,bytes)
  return triangles
}
checkLevel('far',[80,0],'low',0,3000)
checkLevel('low',[0,0],'low',1,12000)
checkLevel('balanced',[0,length/2+1],'balanced',2,45000)
assert.ok(checkLevel('native',[0,-length/2-1],'native',3,265000)>250000)

// The four buffers are reused on a return trip. Oscillating around a
// boundary or stopping for a single frame must not cause LOD flicker.
function expect(p,quality,moving,level) {
  update(p,quality,moving)
  assert.equal(model.userData.level,level,[p,quality,moving].join(' '))
  for(const [i,mesh] of children.entries()) assert.equal(mesh.geometry,levels[level][i])
}
for(const [x,level] of [[11,3],[19,2],[13,2],[6,3],[33,1],[25,1],[17,2],[76,0],[60,0],[48,1]]) {
  for (const moving of [true,false,true,false]) expect([x,0],'native',moving,level)
}
expect([170,0],'ultra',false,3)
expect([0,0],'low',true,1)
expect([0,0],'balanced',false,2)
expect([0,0],'native',true,3)
const standalone=buildSuspension(length,width,{},null,'low')
assert.equal(standalone.children.length,6)
standalone.userData.update([80,0],'low',false)
assert.equal(standalone.userData.level,0)
console.log('OK: %d deck rays, 4 levels, 7 draw batches, transitions and day/night light',probes)
