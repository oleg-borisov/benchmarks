import * as T from 'three'
import { ALEX, JUBILEE, CATHEDRAL, createLand, span, clamp, mix } from './land.js'
import { Faces, Parts, materials } from './batch.js'
import { horizon } from './horizon.js'
import { assemble } from './capture/index.js'
import { buildBlocks } from './blocks.js'
import { buildSurface } from './surface.js'
import { buildPlaces } from './places.js'
import { manor, manorIds } from './manor.js'
import { traffic } from './traffic.js'
import { wear } from './wear.js'
import { buildLife } from './life.js'
import { buildCathedral, buildSkyline } from './cathedral.js'
import { buildSuspension } from './suspension.js'
import { buildBridge } from './bridge.js'
import { visibility } from './visibility.js'
import { travelLight } from './travel.js'
import { cameraRig } from './lens.js'
import { nav, Solids, stoops } from './walk.js'
import map from '../data/map.json'
import dem from '../data/dem.json'

function spans(scene, land, tex) {
  const links = [],
    shell = new Faces(),
    parts = new Parts()
  for (const [a, b, width] of [
    [[-168.52, -264.7], [-138.57, -256.4], 4.24],
    [[-554.79, 119], [-597.66, 427.36], 19.5],
    [[11.51, 49.94], [197.1, -73.72], 24.5],
  ]) {
    const f = span(a, b),
      y0 = land.ground(...a) + 0.06,
      y1 = land.ground(...b) + 0.06
    const level = (v) => mix(y0, y1, clamp(0.5 + v / f.length))
    const pt = (u, v, h = 0) => {
      const [x, z] = f.from(u, v)
      return [x, level(v) + h, z]
    }
    const len = f.length / 2,
      w = width / 2
    shell.quad(pt(-w, -len), pt(-w, len), pt(w, len), pt(w, -len), [
      0,
      0,
      0,
      len * 0.5,
      w * 0.5,
      len * 0.5,
      w * 0.5,
      0,
    ])
    for (const s of [-1, 1]) {
      shell.quad(
        pt(s * w, -len),
        pt(s * w, len),
        pt(s * w, len, -1),
        pt(s * w, -len, -1),
        [0, 0, len * 0.5, 0, len * 0.5, 0.4, 0, 0.4],
        0xe9e5d6,
      )
      const n = Math.ceil(f.length / 3)
      for (let i = 0; i < n; i++) {
        const d = f.length / n
        const v = -len + i * d,
          [x, z] = f.from(s * (w - 0.12), v)
        parts.round(x, level(v) + 0.55, z, 0.049, 1.1, 0x423e38)
        const [u, q] = f.from(s * (w - 0.12), v + d / 2)
        for (const y of [0.23, 0.71, 1.06])
          parts.box(u, level(v + d / 2) + y, q, 0.075, 0.062, d + 0.036, 0x514f48, f.angle)
        if (i % 8 === 4 && width > 5)
          parts.round(x - s * w * f.c * 0.55, level(v) - 6, z + s * w * f.s * 0.55, 0.85, 12, 0x948677)
      }
    }
    links.push({ ...f, width, level })
  }
  shell.put(
    scene,
    new T.MeshStandardMaterial({ map: tex.road, roughness: 0.79, vertexColors: true, side: T.DoubleSide }),
  )
  parts.put(scene, new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0.29 }))
  return links
}

export async function makeWorld(canvas, progress, captured = true) {
  const scene = new T.Scene()
  const step = async (msg, n) => {
    progress(msg, n)
    await new Promise((r) => requestAnimationFrame(r))
  }
  const tex = await materials((t) => progress('Камень, штукатурка и листва', 0.03 + t * 0.32))
  const rig = cameraRig(canvas, scene, tex)
  const { camera } = rig
  // Software rasterizers pay for every anisotropic tap. Retain trilinear
  // filtering and every source pixel; no quality cap on hardware GPUs.
  if (rig.software) {
    tex.software = true
    for (const t of Object.values(tex)) if (t?.isTexture) t.anisotropy = 1
  }
  const view = visibility()
  const lighting = travelLight(scene, rig.software)
  await step('Рельеф и берега Орлика', 0.37)
  const land = createLand(map, dem, captured),
    solids = new Solids()
  const river = buildSurface(scene, map, land, tex, view)
  const otherBridges = new T.Group()
  otherBridges.name = 'Мосты · окружение'
  scene.add(otherBridges)
  const links = spans(otherBridges, land, tex)
  view.within(otherBridges, [145, 270, 440], 36)
  await step('Фасады улицы Ленина', 0.49)
  const captures = await assemble(
    scene,
    { map, land, textures: tex, quality: rig.software ? 'low' : 'balanced' },
    captured,
  )
  const { packs, replaced, records } = captures
  if (!packs.bank) {
    manor(scene, map, land, tex, view)
    for (const id of manorIds) replaced.add(id)
  }
  const blocks = buildBlocks(scene, map, land, tex, view, replaced)
  await step('Собор и два пешеходных моста', 0.68)
  const cathedral = packs.cathedral || buildCathedral(tex, land.ground)
  if (!packs.cathedral) {
    cathedral.position.set(CATHEDRAL[0], 0.02, CATHEDRAL[1])
    scene.add(cathedral)
  }
  const skyline = buildSkyline(land)
  const updateSkyline = horizon(scene)
  scene.add(skyline)
  const bridge = buildBridge(
    ALEX.length,
    ALEX.width,
    tex,
    (u, v) => land.ground(...ALEX.from(u, v)),
    !!packs.rail,
  )
  bridge.position.set(ALEX.x, ALEX.y, ALEX.z)
  bridge.rotation.y = ALEX.angle
  scene.add(bridge)
  const suspension =
    packs.yubileyny ||
    buildSuspension(
      JUBILEE.length,
      JUBILEE.width,
      tex,
      (u, v) => land.ground(...JUBILEE.from(u, v)) - JUBILEE.y - 0.04,
      rig.software ? 'low' : 'balanced',
    )
  if (!packs.yubileyny) {
    suspension.position.set(JUBILEE.x, JUBILEE.y + 0.04, JUBILEE.z)
    suspension.rotation.y = JUBILEE.angle
    scene.add(suspension)
  }
  await step('Липовые аллеи и фонари', 0.83)
  const places = buildPlaces(map, land.ground)
  scene.add(places)
  for (const [x, z, r] of places.userData.obstacles) solids.circle(x, z, r)
  const life = buildLife(scene, map, land, solids, tex, view)
  traffic(scene, land, solids, view)
  wear(scene, land, view)
  await Promise.all([life.grove.userData.ready, blocks.ready])
  if (rig.software)
    scene.traverse((o) => {
      const t = o.material?.map
      if (t && t.anisotropy > 1) t.anisotropy = 1
    })
  await step('Свет и отражения', 0.94)
  stoops(map, solids, captured)
  for (const poly of packs.bank?.userData.barriers || []) solids.poly(poly)
  for (const pack of Object.values(packs))
    for (const [x, z, r] of pack.userData.circles || []) solids.circle(x, z, r)
  if (replaced.has('r1454632')) solids.circle(-232.64, 319.14, 9.85)
  const route = nav(land, solids, bridge, cathedral, links, map)
  const info = {
    count:
      1 + blocks.count + map.buildings.filter((b) => replaced.has(b.id) && b.id !== 'w1133013144').length,
    fronts: blocks.fronts,
    trees: life.treeCount,
    capture: records.length,
    packs: Object.keys(packs),
  }
  function riverVisible() {
    const { x, y, z } = camera.position
    if (land.shore(x, z) >= 43) return false
    const [u, v] = ALEX.to(x, z)
    // Looking along the deck the opaque walkway hides the river. Do not
    // double every batch for a planar mirror that cannot be seen in that view.
    if (
      y > 0.7 &&
      Math.abs(u) < 5.9 &&
      v > -70 &&
      v < 74 &&
      Math.abs(Math.cos(camera.rotation.y - ALEX.angle)) > 0.955 &&
      camera.rotation.x > -0.15
    )
      return false
    return true
  }
  function animated() {
    const { x, z } = camera.position
    return riverVisible() || Math.hypot(x + 260, z + 83) < 37 || Math.hypot(x + 172, z + 345) < 33
  }
  function render(opts, time, force = false, moving = false) {
    const { x, z } = camera.position
    const quality = opts.quality || rig.quality()
    camera.updateMatrixWorld()
    view.update(camera, quality, moving, force)
    blocks.update(x, z, quality, moving)
    river.update(camera, quality, moving)
    life.grove.userData.update(camera.position, quality, moving, camera)
    places.userData.update(camera.position, time, quality === 'low' && moving)
    bridge.userData.setDusk?.(opts.dusk)
    suspension.userData.setDusk?.(opts.dusk)
    captures.update(camera.position, quality, moving, opts.dusk, camera)
    bridge.visible = Math.hypot(x - ALEX.x, z - ALEX.z) < 350
    if (!packs.yubileyny) suspension.visible = Math.hypot(x - JUBILEE.x, z - JUBILEE.z) < 270
    updateSkyline(camera)
    skyline.visible = Math.hypot(x + 507, z - 460) < 440
    cathedral.visible = Math.hypot(x - CATHEDRAL[0], z - CATHEDRAL[1]) < 418
    if (bridge.visible) bridge.userData.update?.(ALEX.to(x, z), quality, moving)
    if (suspension.visible && !packs.yubileyny)
      suspension.userData.update?.(JUBILEE.to(x, z), quality, moving)
    if (cathedral.visible)
      cathedral.userData.update?.([x - CATHEDRAL[0], z - CATHEDRAL[1]], quality, moving, opts.dusk)
    life.light.emissiveIntensity = opts.dusk ? 2.45 : 0.15
    river(
      time,
      riverVisible(),
      quality !== 'low' && opts.reflections && (!moving || quality === 'native' || quality === 'ultra'),
      rig.dir,
      opts.dusk,
      quality === 'low' && moving,
    )
    if (quality === 'low') lighting(opts, () => rig.draw(opts, time, force, moving), camera)
    else rig.draw(opts, time, force, moving)
  }
  return { scene, rig, route, render, animated, info, land, map, dem, records }
}
