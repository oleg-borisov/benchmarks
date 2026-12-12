import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { build } from '../src/capture/bank.js'

// Use the same metre frame as the calibration. Hit the visible surface in
// each direction; checking a vertex alone misses double images and occlusion.
const { group } = await build()
group.position.set(0, 0, 0)
group.rotation.set(0, 0, 0)
group.updateMatrixWorld()
const cast = (x, y) =>
  new Raycaster(new Vector3(x, y, 4), new Vector3(0, 0, -1)).intersectObjects(group.children)
const enters = (hit, key, w, h, l, t, r, b) => {
  assert.equal(hit.object.userData.survey, key)
  const x = hit.uv.x * w,
    y = (1 - hit.uv.y) * h
  assert.ok(x >= l && x <= r && y >= t && y <= b, key + ' crop: ' + [x, y])
}
test('Bank: No. 26 has two independently occluding gables, not a crop of No. 2', () => {
  for (const x of [-33.41, -10.47]) {
    const [eye, slope] = cast(x, 13.25)
    enters(eye, 'bc19', 1030, 1040, 257, 274, 287, 312)
    assert.ok(eye.point.z > 0.4 && eye.point.z - slope.point.z > 3)
    const [bay] = cast(x, 10.15)
    assert.ok(bay.point.z > 0.24 && bay.point.z < 0.28)
  }
  for (const x of [-43, -1.3]) enters(cast(x, 9.5)[0], 'bc19', 1030, 1040, 345, 340, 568, 462)
  enters(cast(-24, 9)[0], 'rr-look', 3020, 1580, 1290, 300, 1545, 455)
  assert.ok(cast(-24, 13.25)[0].point.z < -2)
})
test('Bank: both gate roofs and inset doors exclude the lawn and the background facade', () => {
  for (const x of [5.11, 41.02]) {
    const [door] = cast(x, 2),
      [pier] = cast(x - 2.2, 2)
    assert.ok(pier.point.z - door.point.z > 0.3)
    enters(door, 'bc10', 757, 423, 519, 294, 562, 325)
    enters(cast(x, 5.7)[0], 'bc14', 1200, 800, 80, 422, 154, 467)
  }
})
test('Bank: the two red dormers sit clear of the shared roof sheet in both index modes', () => {
  for (const moving of [false, true]) {
    group.userData.update({ x: -300, z: 250 }, 'low', moving, false)
    for (const [x, centre] of [
      [20.14, 398],
      [25.9, 505],
    ]) {
      const [face, roof] = cast(x, 14.4)
      enters(face, 'bc14', 1200, 800, centre - 8, 269, centre + 8, 302)
      enters(roof, 'bc14', 1200, 800, 420, 252, 495, 312)
      assert.ok(face.point.z - roof.point.z > 1)
    }
  }
})
