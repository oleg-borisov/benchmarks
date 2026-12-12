import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { governor, softwareRenderer } from '../src/adaptive.js'
import { previewLighting, visibility } from '../src/visibility.js'
import { Parts, Faces } from '../src/batch.js'

test('Software rasterization is detected locally, missing extension is safe', () => {
  const gl = { getExtension: () => null, getParameter: () => 'ANGLE (SwiftShader Device)' }
  assert.equal(softwareRenderer(gl), true)
  gl.getParameter = () => 'WebGL 2.0'
  assert.equal(softwareRenderer(gl), false)
})
test('Motion reduces the software buffer, settling restores it, manual ultra stays selected', () => {
  const g = governor(true, false)
  assert.deepEqual(g.frame('auto', 0, 0, false), { quality: 'low', scale: 1, moving: false })
  assert.equal(g.frame('auto', 100, 16, true).scale, 0.5)
  assert.equal(g.frame('auto', 260, 160, false).moving, true)
  assert.equal(g.frame('auto', 345, 85, false).scale, 1)
  for (let i = 0; i < 60; i++)
    assert.deepEqual(g.frame('ultra', 450 + i * 90, 90, true), { quality: 'ultra', moving: true, scale: 1 })
})
test('Adaptive hysteresis ignores sporadic long frames, sustained pressure reduces load, fast recovery is delayed', () => {
  let t = 0
  const g = governor(false, false)
  const frame = (duration, active = true) => g.frame('auto', (t += duration), duration, active)
  const before = frame(600)
  for (let i = 0; i < 8; i++) {
    frame(80)
    frame(16)
  }
  assert.deepEqual(frame(24), before)
  for (let i = 0; i < 3; i++) frame(70)
  const down = frame(16)
  assert.ok(down.scale < before.scale)
  for (let i = 0; i < 35; i++) assert.equal(frame(16).scale, down.scale)
  for (let i = 0; i < 33; i++) frame(16)
  assert.deepEqual(frame(16), before)
  for (let i = 0; i < 12; i++) frame(55)
  assert.equal(frame(55).quality, 'low')
  assert.equal(frame(300, false).moving, false)
})
test('World batches cull distant pieces, preserve local geometry and colour, and restore on return', () => {
  const view = visibility(),
    scene = new T.Scene(),
    inst = new Parts(),
    face = new Faces()
  for (let x of [-500, 0, 500]) {
    inst.box(x, 0, -12, 1, 1, 1, x === 0 ? 0x00ff00 : 0xff0000)
    face.quad([x, 0, -5], [x + 2, 0, -5], [x + 2, 3, -5], [x, 3, -5])
  }
  inst.put(scene, new T.MeshLambertMaterial())
  const shell = face.put(scene, new T.MeshLambertMaterial())
  const cubes = scene.children[0]
  view.within(scene, [60, 90, 120], 20)
  const camera = new T.PerspectiveCamera(67, 1, 0.05, 480)
  for (const x of [0, 500, -500, 0]) {
    camera.position.x = x
    view.update(camera, 'low', true)
    assert.equal(cubes.count, 1)
    assert.equal(cubes.instanceMatrix.array[12], x)
    assert.equal(cubes.instanceColor.array[1], x === 0 ? 1 : 0)
    assert.equal(shell.geometry.drawRange.count, 6)
    assert.equal(shell.geometry.getAttribute('position').getX(shell.geometry.index.getX(0)), x)
  }
})
test('Temporary diffuse travel pass restores source materials even after a render failure', () => {
  const scene = new T.Scene(),
    g = new T.BoxGeometry()
  const src = new T.MeshStandardMaterial({ color: 0xbaa1a8 }),
    mesh = new T.Mesh(g, src)
  const glass = new T.Mesh(g, new T.MeshStandardMaterial({ metalness: 0.65 }))
  scene.add(mesh, glass)
  const draw = previewLighting(scene)
  assert.throws(
    () =>
      draw(true, () => {
        assert.ok(mesh.material.isMeshLambertMaterial)
        assert.ok(glass.material.isMeshStandardMaterial)
        throw Error('simulation')
      }),
    /simulation/,
  )
  assert.equal(mesh.material, src)
})
