import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { governor, softwareRenderer } from '../src/adaptive.js'
import { visibility } from '../src/visibility.js'
import { travelLight, travelTextures } from '../src/travel.js'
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
  const glass = new T.Mesh(g, new T.MeshStandardMaterial({ metalness: 0.65, transparent: true }))
  scene.add(mesh, glass)
  const draw = travelLight(scene)
  assert.throws(
    () =>
      draw({ dusk: true }, () => {
        assert.ok(mesh.material.isMeshBasicMaterial)
        assert.ok(glass.material.isMeshStandardMaterial)
        throw Error('simulation')
      }),
    /simulation/,
  )
  assert.equal(mesh.material, src)
})

test('Auto does not oscillate from the direct pass back to a second pipeline, and holds through late input', () => {
  for (const software of [true, false]) {
    const g = governor(software, false)
    let t = 100
    for (let i = 0; i < 330; i++) {
      const dt = i < 265 ? 16 : 116
      const x = g.frame('auto', (t += dt), dt, true)
      assert.equal(x.quality, 'low')
      if (i === 328) assert.ok(x.scale < 0.5)
    }
    assert.ok(g.frame('auto', (t += 270), 270, false).moving)
    assert.equal(g.frame('auto', (t += 1200), 1200, false).scale, 1)
    assert.equal(g.frame('native', (t += 5), 5, true).scale, 1)
  }
})
test('Travel mip chains do not change documented full-quality filters or original texture data', () => {
  const img = { width: 8, height: 8 }
  const source = new T.Texture(img)
  source.anisotropy = 8
  const soft = travelTextures(true)
  const reduced = soft(source)
  assert.equal(soft(source), reduced)
  assert.notEqual(source, reduced)
  assert.equal(source.anisotropy, 8)
  assert.equal(source.minFilter, T.LinearMipmapLinearFilter)
  assert.equal(reduced.minFilter, T.LinearMipmapNearestFilter)
  assert.equal(reduced.anisotropy, 1)
  assert.equal(source.image, img)
  assert.equal(travelTextures(false)(source), source)
})
test('Cut a long facade by camera in model space without losing intersections or mutating the high index', () => {
  const scene = new T.Scene(),
    geom = new T.BufferGeometry(),
    v = [],
    idx = []
  for (let i = 0; i < 1050; i++) {
    const x = i < 350 ? -95 : i < 700 ? 0 : 95
    const base = 3 * i
    v.push(x, 0, 0, x + 1, 0, 0, x, 1, 0)
    idx.push(base, base + 1, base + 2)
  }
  geom.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  geom.setIndex(idx)
  const full = geom.index
  const m = new T.Mesh(geom, new T.MeshBasicMaterial())
  m.position.set(1, 0, -12)
  m.rotation.y = 0.13
  scene.add(m)
  const camera = new T.PerspectiveCamera(60, 1, 0.05, 480)
  const draw = travelLight(scene)
  for (const [x, first] of [
    [0, 350],
    [-95, 0],
    [95, 700],
    [0, 350],
  ]) {
    camera.position.set(x, 0, 20)
    camera.updateMatrixWorld()
    const active = () => {
      assert.equal(geom.drawRange.count, 350 * 3)
      assert.equal(geom.index.getX(0), first * 3)
      assert.equal(geom.index.getX(349 * 3 + 2), (first + 350) * 3 - 1)
    }
    draw({}, active, camera)
    assert.equal(geom.index, full)
    assert.equal(geom.drawRange.count, Infinity)
    assert.deepEqual(Array.from(geom.index.array), idx)
  }
  assert.throws(
    () =>
      draw(
        {},
        () => {
          throw Error('abort')
        },
        camera,
      ),
    /abort/,
  )
  assert.equal(geom.index, full)
  assert.equal(geom.drawRange.count, Infinity)
  // Moving the sky dome to the eye happens inside the draw callback;
  // clipping it against the previous frame would leave black sky on jumps.
  m.material = new T.ShaderMaterial()
  draw({}, () => assert.equal(geom.index, full), camera)
  m.material = new T.MeshBasicMaterial()
  const second = m.clone()
  scene.add(second)
  travelLight(scene)({}, () => assert.equal(geom.index, full), camera)
})
