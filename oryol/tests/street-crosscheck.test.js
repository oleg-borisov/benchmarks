import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Raycaster, Group } from 'three'
import { createLand } from '../src/land.js'
import { build as lenina } from '../src/capture/lenina.js'
import { build as quarter } from '../src/capture/quarter.js'
import { build as gostinaya } from '../src/capture/gostinaya.js'
import map from '../data/map.json' with { type: 'json' }
import dem from '../data/dem.json' with { type: 'json' }

const land = createLand(map, dem, true)
const [l, q, g] = await Promise.all(
  [lenina, quarter, gostinaya].map((mod) => mod({ map, land, quality: 'low' })),
)
const root = new Group()
root.add(...[l, q, g].map((o) => o.group))
root.updateMatrixWorld(true)
const far = new Vector3(-447, 0, -227)
const axis = ([x, z], [u, v]) => {
  const begin = new Vector3(x, land.ground(x, z) + 1.66, z)
  const end = new Vector3(u, begin.y, v)
  const dir = end.clone().sub(begin).normalize()
  return { begin, end, dir, side: new Vector3(dir.z, 0, -dir.x) }
}
const hit = (group, o, dir, dist) => new Raycaster(o, dir, 0, dist).intersectObject(group, true)[0]
const up = new Vector3(0, 1, 0)

test('Ленина 24/26: ось OSM сквозная с двух сторон, но есть простенки и криволинейный свод по всей длине', () => {
  const way = map.ways.find((o) => o.id === 'w1137582693')
  assert.equal(way.t.tunnel, 'building_passage')
  const { begin, end, dir, side } = axis(...way.p)
  for (const [a, d] of [
    [begin, dir],
    [end, dir.clone().negate()],
  ]) {
    for (const t of [-1.34, 0, 1.34]) {
      const eye = a.clone().addScaledVector(side, t).addScaledVector(d, -1)
      assert.equal(hit(root, eye, d, 16.79), undefined)
    }
    for (const t of [-2.5, 2.5]) {
      const wall = a.clone().addScaledVector(side, t).addScaledVector(d, -1)
      assert.ok(hit(root, wall, d, 1.6))
    }
  }
  for (const t of [0.03, 0.25, 0.5, 0.75, 0.97]) {
    const eye = begin.clone().lerp(end, t)
    const crown = hit(root, eye, up, 4).distance
    assert.ok(crown > 2.45 && crown < 2.77)
    for (const k of [-1, 1]) {
      const lateral = hit(root, eye, side.clone().multiplyScalar(k), 3)
      assert.ok(Math.abs(lateral.distance - 2.03) < 0.03)
      const haunch = hit(root, eye.clone().addScaledVector(side, k * 1.73), up, 4)
      assert.ok(crown - haunch.distance > 0.35 && crown - haunch.distance < 0.62)
    }
  }
})
test('Гостиная: вдали в движении остаются обе стены под сводом Почтового переулка', () => {
  const p = map.buildings.find((o) => o.id === 'w181023085').p
  const { begin, end, side, dir } = axis(p[5], p[1])
  const eye = begin.clone().lerp(end, 0.5)
  const core = g.group.children[0]
  for (const moving of [false, true, false]) {
    g.group.userData.update(far, 'low', moving, false)
    assert.equal(core.geometry.index, moving ? core.geometry.userData.core : core.geometry.userData.full)
    for (const k of [-1, 1]) {
      const lateral = hit(core, eye, side.clone().multiplyScalar(k), 4)
      assert.ok(lateral && Math.abs(lateral.distance - 2.14) < 0.03)
    }
    assert.equal(hit(g.group, begin.clone().addScaledVector(dir, -1), dir, 18.3), undefined)
  }
})
test('День, сумерки и обратно: на двух частях 24/26 и Гостиной нет самосветящихся дневных фото', () => {
  for (const { group } of [l, q, g]) {
    const photos = []
    group.traverse((o) => {
      if (o.material?.isMeshBasicMaterial && o.material.map)
        photos.push([o.material, o.material.color.clone()])
    })
    assert.ok(photos.length)
    for (const dusk of [true, true, false]) {
      group.userData.update(far, 'low', false, dusk)
      for (const [m, c] of photos) assert.ok(m.color.equals(c.clone().multiplyScalar(dusk ? 0.23 : 1)))
    }
  }
})

test('Ленина: пояс над арками №28 и №24/26 на одной отметке по обе стороны стыка', () => {
  const p = map.buildings.find((o) => o.id === 'w115951072').p
  const { begin, end, dir, side } = axis(p[3], p[1])
  const seam = begin.clone().lerp(end, 0.36)
  const top = 13 + (land.ground(...p[3]) + land.ground(...p[1])) / 2
  for (const sign of [-1, 1]) {
    const at = (drop) => {
      const from = seam
        .clone()
        .addScaledVector(dir, 0.21 * sign)
        .addScaledVector(side, -2)
      from.y = top - drop
      return hit(root, from, side, 3).distance
    }
    for (const drop of [7.785, 8.16]) assert.ok(at(drop) - at(7.931) > 0.128)
  }
})
