import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { monumentLighting } from '../src/illumination.js'

test('Monument lighting follows daylight without adding lights, textures or changing ordinary materials', () => {
  const scene=new T.Scene()
  const add=(name,settings={})=>{
    const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({name,...settings}))
    scene.add(mesh)
    return mesh.material
  }
  const wall=add('Palace Square: masonry')
  const lamp=add('Palace Square: opal',{emissive:0xfddca2,emissiveIntensity:.2})
  const ordinary=add('street')
  const photo=add('Palace Square: night photo',{emissiveMap:new T.Texture()})
  const shader={fragmentShader:T.ShaderLib.standard.fragmentShader}
  const time=monumentLighting(scene)
  wall.onBeforeCompile(shader)
  assert.match(shader.fragmentShader,/totalEmissiveRadiance \*= diffuseColor\.rgb/)
  assert.equal(scene.children.length,4)
  assert.equal(wall.emissiveMap,null)
  time(0)
  assert(lamp.emissiveIntensity>1)
  assert.equal(wall.emissiveIntensity,1)
  assert.equal(ordinary.emissive.getHex(),0)
  assert.equal(photo.emissive.getHex(),0)
  time(.5)
  assert.equal(wall.emissiveIntensity,.5)
  time(1)
  assert.equal(wall.emissiveIntensity,0)
  assert.equal(lamp.emissiveIntensity,.2)
})
