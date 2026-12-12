import { makeWorld } from './world.js'
import { stops } from './walk.js'
import { ALEX, JUBILEE } from './land.js'
const $ = (q) => document.querySelector(q)
const world = await makeWorld($('#city'), (t, x) => {
  $('#phase').textContent = t
  $('#done').value = x
})
const { rig, render, route } = world
const opts = {
  lens: 0.56,
  exposure: 0,
  motion: 0.52,
  sharpness: 0.55,
  shafts: true,
  bounce: true,
  sound: false,
  dusk: false,
  torch: false,
  reflections: true,
}
rig.resize('balanced')
$('#intro').hidden = true
function visit(i) {
  const shot = typeof i === 'number' ? stops[i] : i
  const { x, y, z, yaw, pitch } = route.start(shot)
  rig.camera.position.set(x, y + 1.66, z)
  rig.camera.rotation.set(pitch, yaw, 0, 'YXZ')
  render(opts, 0, true)
  console.log('VISIT', i, JSON.stringify(rig.renderer.info.render), JSON.stringify(world.info))
  $('#loading').hidden = true
}
window.visit = visit
window.debugWorld = world
window.stops = stops
window.opts = opts
window.ALEX = ALEX
window.JUBILEE = JUBILEE
visit(0)
