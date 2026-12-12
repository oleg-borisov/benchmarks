import * as T from 'three'
import { random, span } from './land.js'
import { Faces, paint } from './batch.js'

// Weathering is an interpretation, not a utility survey. All decals are UV
// mapped onto local terrain; no fragments of city photos are used here.
export function wear(scene, land, view) {
  const rand = random(46309)
  const fixtures = new Faces(),
    lines = new Faces()
  const at = (x, z, h) => [x, land.ground(x, z) + h, z]
  const iron = paint(768, 384, (c) => {
    // A cast-iron circular lid and one rectangular drainage grate.
    c.fillStyle = '#414341'
    c.beginPath()
    c.arc(192, 192, 185, 0, Math.PI * 2)
    c.fill()
    for (let i = 0; i < 6; i++) {
      const r = [177, 171, 153, 119, 81, 39][i]
      c.lineWidth = i < 3 ? 7 : 5
      for (const d of [-2, 1]) {
        c.strokeStyle = d > 0 ? '#837e73' : '#212728'
        c.beginPath()
        c.arc(192, 192 + d, r, 0, Math.PI * 2)
        c.stroke()
      }
    }
    for (let i = 0; i < 16; i++) {
      c.save()
      c.translate(192, 192)
      c.rotate((i * Math.PI) / 8)
      for (let j = 0; j < 3; j++) {
        c.fillStyle = '#777364'
        c.fillRect(40 + j * 38, -2, 31, 5)
        c.fillStyle = '#252823'
        c.fillRect(40 + j * 38, 3, 31, 4)
      }
      c.restore()
    }
    for (const s of [-1, 1]) {
      c.fillStyle = '#191e21'
      c.fillRect(177, 185 + s * 135, 31, 15)
    }
    c.fillStyle = '#393837'
    c.fillRect(386, 6, 378, 372)
    c.fillStyle = '#6d6354'
    c.fillRect(394, 14, 362, 356)
    c.fillStyle = '#4b4945'
    c.fillRect(409, 24, 332, 334)
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 2; j++) {
        c.fillStyle = '#998a71'
        c.fillRect(418 + i * 36, 40 + j * 160, 22, 148)
        c.fillStyle = '#14191a'
        c.fillRect(418 + i * 36, 44 + j * 160, 21, 148)
      }
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 37000; i++) {
      c.fillStyle = rand() < 0.52 ? 'rgba(181,131,85,.37)' : 'rgba(15,9,3,.32)'
      c.fillRect(768 * rand(), 384 * rand(), 1 + rand() * 2.2, 1 + rand() * 3.5)
    }
  })
  const box = (x, z, w, d, y, yaw, uv, tint = 0xffffff) => {
    const a = Math.sin(yaw),
      b = Math.cos(yaw)
    const p = (u, v) => at(x + u * b + v * a, z - u * a + v * b, y)
    fixtures.quad(p(-w, -d), p(-w, d), p(w, d), p(w, -d), uv, tint)
  }
  for (const z of [-409, -380, -342, -309, -286, -228, -201, -171, -126, -93, -58, -31, 9, 37, 71, 99]) {
    const x = land.center(z)
    for (const s of [-1, 1]) {
      const zz = z + rand() * 0.28
      box(x + s * 6.67, zz, 0.165, 0.31, 0.053, 0.149, [0.501, 0, 0.501, 1, 1, 1, 1, 0])
    }
    if (rand() > 0.46)
      box(x + 3.46 + rand() * 0.83, z + 1, 0.371, 0.371, 0.064, rand() * 4, [0, 0, 0, 1, 0.499, 1, 0.499, 0])
  }
  const cover = fixtures.put(
    scene,
    new T.MeshStandardMaterial({ map: iron, alphaTest: 0.49, metalness: 0.45, roughness: 0.72 }),
    false,
  )
  cover.name = 'Ленина · ливневые решётки'
  view.add(cover, [34, 52, 84], 18)
  // Two worn white guides visible on the archival square overview.
  const axis = span([-488.7, -459.88], [-414.4, -550.2])
  const width = 0.109
  for (const offset of [-9.73, 9.73]) {
    const p = (u, v) => at(...axis.from(u + offset, v), 0.018)
    for (let i = 0; i < 160; i++) {
      const start = axis.length * (i / 160 - 0.5),
        end = start + axis.length / 160
      lines.quad(p(-width, start), p(-width, end), p(width, end), p(width, start), [
        0,
        i * 0.8,
        0,
        (i + 1) * 0.8,
        1,
        (i + 1) * 0.8,
        1,
        i * 0.8,
      ])
    }
  }
  const chalk = paint(112, 512, (c) => {
    c.fillStyle = '#e3ded2'
    c.fillRect(0, 0, 112, 512)
    c.globalCompositeOperation = 'destination-out'
    for (let k = 0; k < 2000; k++) {
      c.fillStyle = 'rgba(0,0,0,' + (0.34 + rand() * 0.63) + ')'
      c.fillRect(rand() * 112, rand() * 512, 1 + rand() * 4, 1 + rand() * 11)
    }
  })
  const guides = lines.put(
    scene,
    new T.MeshLambertMaterial({ map: chalk, transparent: true, opacity: 0.66, depthWrite: false }),
    false,
  )
  guides.name = 'Площадь · разметка'
}
