import * as T from 'three'
import { Faces, Parts } from './batch.js'

// The Smolensk church sits on the extended axis of Lenina, 1.18 km from the
// bridge and well beyond the near terrain and clipping plane. Keep its true
// angular position and size as the visitor moves, not a painted background.
export const smolensk = [-179.164, 21, 1377.894]
export function horizon(scene) {
  const group = new T.Group(),
    skin = new Faces(),
    trim = new Parts()
  group.name = 'Смоленская церковь · дальний силуэт'
  const brick = 0xa23e32,
    chalk = 0xffead1,
    gold = 0xf5bd40,
    roof = 0x594a44
  const p = (x, z, r, y, a) => [x + r * Math.cos(a), y, z + r * Math.sin(a)]
  function band(x, z, rows, color, n = 24) {
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n,
        b = ((i + 1) * 2 * Math.PI) / n
      for (let j = 1; j < rows.length; j++) {
        const [r, y] = rows[j - 1],
          [R, Y] = rows[j]
        skin.quad(p(x, z, r, y, a), p(x, z, r, y, b), p(x, z, R, Y, b), p(x, z, R, Y, a), undefined, color)
      }
    }
  }
  function tower(x, z, y, k) {
    const stack = (c, rows) =>
      band(
        x,
        z,
        rows.map(([r, h]) => [r * k, y + h * k]),
        c,
        16,
      )
    stack(brick, [
      [8.22, 0],
      [8.22, 11],
    ])
    stack(chalk, [
      [8.8, 0.33],
      [8.8, 1.31],
      [8.24, 1.48],
    ])
    stack(chalk, [
      [8.64, 10.1],
      [8.64, 11.02],
      [8.19, 11.18],
    ])
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5) * Math.PI) / 8
      const post = (offset, r, h, w, d, c) => {
        const [u, v, q] = p(x, z, r * k, y + h * k, a + offset)
        trim.box(u, v, q, w * k, d * k, 0.36 * k, c, Math.PI / 2 - a - offset)
      }
      post(0, 8.16, 5.63, 1.38, 6.12, 0x41322d)
      for (const s of [-1, 1]) post(s * 0.12, 8.26, 5.98, 0.42, 8.74, chalk)
    }
    stack(gold, [
      [8.15, 11.13],
      [8.9, 12.92],
      [9.1, 14.18],
      [8.56, 16.12],
      [6.36, 18.05],
      [2.65, 19.92],
      [0.58, 22.17],
      [0.15, 22.52],
    ])
    trim.box(x, y + 23.65 * k, z, 0.23 * k, 3.8 * k, 0.23 * k, gold)
    trim.box(x, y + 24 * k, z, 2.1 * k, 0.24 * k, 0.24 * k, gold)
  }
  trim.box(0, 9, 0, 33.2, 18.3, 34, brick)
  trim.box(0, 17.74, 0, 34.4, 1.21, 35.6, chalk)
  band(
    0,
    0,
    [
      [23, 18.4],
      [8.25, 22],
    ],
    roof,
    8,
  )
  for (const x of [-12.64, 12.64]) for (const z of [-12.64, 12.64]) tower(x, z, 17.9, 0.63)
  tower(0, 0, 20.45, 1)
  skin.put(
    group,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.45, metalness: 0.18 }),
    false,
    false,
  )
  trim.put(group, new T.MeshStandardMaterial({ roughness: 0.68 }), false)
  scene.add(group)
  const actual = new T.Vector3(...smolensk)
  return (camera) => {
    const distance = camera.position.distanceTo(actual)
    const k = 395 / distance
    group.position.copy(camera.position).lerp(actual, k)
    group.scale.setScalar(k)
  }
}
