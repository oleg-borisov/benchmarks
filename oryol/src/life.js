import { cinemaCourt } from './capture/cinema-court.js'
import { fromRiver, toRiver, roadEdge } from './riverFrame.js'
import * as T from 'three'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { Faces, Parts, paint } from './batch.js'
import { ALEX, JUBILEE, Index, random, inside, bounds, nearEdge, span, clamp } from './land.js'
import { gardenRows } from './planters.js'
import { roadWidth, medians, hasLawn } from './surface.js'
import { itinerary } from './walk.js'
import { buildTrees } from './trees.js'

const iron = 0x323532,
  steel = 0x4c514e,
  oak = 0x8c5734
const forbiddenZ = [
  [-436, -412],
  [-351, -335],
  [-309, -294],
  [-274, -259],
  [-205, -194],
  [-124, -108],
  [-30, -20],
  [44, 54],
  [93, 123],
]
export function buildLife(scene, map, land, solids, tex, view) {
  const rand = random(5561),
    props = new Parts(),
    glass = new Parts(),
    wires = [],
    fallen = new Faces()
  const trees = [],
    shadow = new Faces(),
    wells = new Faces()
  const shade = (x, z, r, offset = 0.032, opacity = 0.55) => {
    const at = (a, b) => [a, land.ground(a, b) + offset, b]
    shadow.quad(
      at(x - r, z - r),
      at(x - r, z + r),
      at(x + r, z + r),
      at(x + r, z - r),
      [0, 0, 0, 1, 1, 1, 1, 0],
      new T.Color(opacity, opacity, opacity),
    )
  }
  const lamp = (x, z, y, angle) => {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    props.round(x, y + 0.13, z, 0.176, 0.26, iron)
    props.round(x, y + 0.52, z, 0.093, 0.82, iron)
    props.round(x, y + 1.97, z, 0.048, 2.52, iron)
    props.round(x, y + 1, z, 0.118, 0.074, steel)
    props.round(x, y + 2.86, z, 0.095, 0.105, steel)
    for (const dir of [-1, 1]) {
      const arm = dir * 0.284
      const xx = x + c * arm,
        zz = z + s * arm
      props.box(
        x + (c * arm) / 2,
        y + 2.98,
        z + (s * arm) / 2,
        0.397,
        0.035,
        0.038,
        iron,
        -angle,
        0,
        dir * 0.8,
      )
      props.round(xx, y + 3.156, zz, 0.049, 0.17, iron)
      glass.add('globe', xx, y + 3.35, zz, 0.149, 0.209, 0.149, 0xfff0ce)
      props.round(xx, y + 3.526, zz, 0.158, 0.056, steel)
      props.round(xx, y + 3.565, zz, 0.072, 0.054, steel)
    }
    solids.circle(x, z, 0.162)
  }
  const bench = (x, z, y, yaw) => {
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const board = (u, v, h, w, d, l, tint, angle = 0) =>
      props.box(x + c * u + s * v, y + h, z - s * u + c * v, w, l, d, tint, yaw, angle)
    for (const a of [-0.68, 0.68]) {
      for (const b of [-0.172, 0.172]) board(a, b, 0.208, 0.078, 0.099, 0.395, iron)
      board(a, 0, 0.397, 0.075, 0.515, 0.077, iron)
      board(a, -0.21, 0.632, 0.075, 0.059, 0.565, iron, -0.098)
      board(a, 0.012, 0.635, 0.066, 0.473, 0.046, steel)
      board(a, 0.199, 0.515, 0.046, 0.054, 0.21, steel)
    }
    for (let i = 0; i < 5; i++) board(0, -0.196 + i * 0.095, 0.449, 1.816, 0.085, 0.045, oak)
    for (let i = 0; i < 3; i++)
      board(0, -0.18 - i * 0.013, 0.607 + i * 0.117, 1.816, 0.054, 0.093, i === 1 ? 0x764922 : oak, -0.09)
    for (const a of [-0.58, 0, 0.58]) solids.circle(x + c * a, z - s * a, 0.285)
  }
  const cable = (from, to, n, sag = 0.74) => {
    const at = (t) => {
      const [x, y, z] = from,
        [u, v, w] = to
      return [x + t * (u - x), y + t * (v - y) - Math.sin(t * Math.PI) * sag, z + t * (w - z)]
    }
    for (let i = 0; i < n; i++) {
      const a = at(i / n),
        b = at((i + 1) / n)
      wires.push(...a, ...b)
    }
  }
  const trail = itinerary(map, land)
  const tree = (x, z, h, kind) => {
    if (land.captured && !kind) {
      const [u, v] = fromRiver(x, z)
      // No random 18 m grove between the photographed bank and the Orlik.
      if ((u > -68 && u < 69 && v > -1 && v < 28) || nearEdge(x, z, trail, 1.3, false)) {
        rand()
        return
      }
    }
    const y = land.ground(x, z) + (kind ? 0.124 : -0.065)
    trees.push([x, y, z, h, Math.floor(rand() * 1e8), kind])
    solids.circle(x, z, h * 0.0193)
    shade(x, z, kind ? 1.39 : 2.16, kind ? 0.145 : 0.035)
  }
  for (const s of [-1, 1]) {
    let count = 0
    for (let z = -418 + s * 2.7; z < 104; z += 6.55 + rand() * 2.58) {
      if (s > 0 && z > -159 && z < -146) continue
      if (forbiddenZ.some(([a, b]) => z > a && z < b)) continue
      const x = land.center(z) + s * (7.88 + rand() * 0.23)
      if (land.inHouse(x, z, 1.6)) continue
      tree(x, z, 5.65 + rand() * 4.32, 'linden')
      const y = land.ground(x, z)
      const pit = (a, b) => [a, land.ground(a, b) + 0.141, b]
      wells.quad(
        pit(x - 0.65, z - 0.67),
        pit(x - 0.65, z + 0.67),
        pit(x + 0.65, z + 0.67),
        pit(x + 0.65, z - 0.67),
        undefined,
        0x483a2d,
      )
      for (const q of [-1, 1]) {
        props.box(x + q * 0.635, y + 0.143, z, 0.067, 0.046, 1.35, 0x83786c)
        props.box(x, land.ground(x, z + 0.635 * q) + 0.143, z + 0.635 * q, 1.27, 0.046, 0.067, 0x83786c)
      }
      if (count % 3 === 1) {
        const z1 = z + 3.42,
          x1 = land.center(z1) + s * 7.61
        lamp(x1, z1, land.ground(x1, z1) + 0.137, 1.42)
      } else if (count % 4 === 0) {
        const z1 = z + 3.43,
          x1 = land.center(z1) + s * 7.75
        bench(x1, z1, land.ground(x1, z1) + 0.155, (-s * Math.PI) / 2 + 0.15)
        props.round(x1 + 0.17, land.ground(x1, z1 + 1.33) + 0.484, z1 + 1.33, 0.183, 0.661, steel)
      }
      count++
    }
  }
  for (let z of [-401, -339, -294, -217, -174, -114, -30, 6, 56, 89]) {
    const x = land.center(z)
    cable(
      [x - 15, land.ground(x - 15, z) + 8, z],
      [x + 14, land.ground(x + 14, z) + 8.15, z + 0.41],
      10,
      1.19,
    )
  }
  for (let i = 0; i < 2860; i++) {
    const s = rand() > 0.5 ? 1 : -1,
      z = -420 + rand() * 530,
      x = land.center(z) + s * (5.2 + rand() * 1.685)
    const a = rand() * 6.28,
      dx = Math.cos(a) * 0.042,
      dz = Math.sin(a) * 0.042
    const y = land.ground(x, z) + 0.057
    fallen.quad(
      [x - dx, y, z - dz],
      [x + dz * 0.47, y + 0.008, z - dx * 0.47],
      [x + dx, y, z + dz],
      [x - dz * 0.43, y + 0.004, z + dx * 0.44],
      undefined,
      rand() > 0.48 ? 0x81633a : 0x544839,
    )
  }
  // Lots of blades only on the textured central beds. The base mesh is still
  // visible between the stems and determines the walkable grass level.
  for (const [a, b] of medians)
    for (let i = 0; i < (b - a) * 67; i++) {
      const z = a + rand() * (b - a),
        x = land.center(z) + (rand() - 0.5) * 3.81
      const y = land.ground(x, z) + 0.153
      const direction = rand() * 6.28,
        dx = 0.016 * Math.cos(direction),
        dz = 0.016 * Math.sin(direction)
      // Keep the remaining seeded park population identical.
      if (!hasLawn(land, z)) {
        rand()
        rand()
        continue
      }
      fallen.tri(
        [x - dx, y, z - dz],
        [x + dx, y, z + dz],
        [x + dx * 3, y + 0.047 + rand() * 0.081, z + dz * 2],
        [0, 0, 1, 0, 0.5, 1],
        rand() > 0.25 ? 0x667333 : 0x95954b,
      )
    }
  const streetIndex = new Index(31)
  for (const o of map.ways)
    if (o.t.highway) {
      const width = roadWidth(o.t) / 2 + 1.05
      streetIndex.add({ p: o.p, width }, bounds(o.p), width)
    }
  const areaIndex = new Index(46)
  for (const o of map.areas)
    if (['park', 'garden'].includes(o.t.leisure) || o.t.landuse === 'grass' || o.t.natural === 'wood')
      areaIndex.add(o, bounds(o.p))
  const forestGrid = new Index(10)
  const open = (x, z) =>
    !(Math.abs(JUBILEE.to(x, z)[0]) < 22 && Math.abs(JUBILEE.to(x, z)[1]) < 26) &&
    !land.inHouse(x, z, 3) &&
    !land.wet(x, z) &&
    land.shore(x, z) > 3.92 &&
    !streetIndex.get(x, z).some((o) => nearEdge(x, z, o.p, o.width, false)) &&
    !forestGrid.get(x, z).some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < 32)
  for (let i = 0; i < 19000 && trees.length < 1950; i++) {
    const x = rand() * 945 - 764,
      z = rand() * 1324 - 790
    if (Math.abs(x - land.center(z)) < 19 && z < 133 && z > -469) continue
    if (Math.abs(ALEX.to(x, z)[0]) < 21 && z > 92 && z < 351) continue
    if (x > -140 && x < -31 && z > -64 && z < 69) continue
    if (x > -530 && x < -357 && z > -621 && z < -457) continue
    const inPark = areaIndex.get(x, z).some((o) => inside(x, z, o.p))
    if (!inPark && land.shore(x, z) > 28 && rand() > 0.194) continue
    if (
      [
        [-474.96, -561.14, 10],
        [-101.55, -279.05, 9],
        [-93.01, -137.79, 7],
        [-294.91, -323.85, 7],
        [-261.74, -83.12, 9],
        [-171.5, -344.6, 11],
      ].some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)
    )
      continue
    if (!open(x, z)) continue
    forestGrid.add([x, z], [x, z, x, z], 6)
    tree(x, z, 7 + rand() * (inPark ? 11 : 7))
  }
  // Mapped public seating and bollards. No imagined private entrances.
  for (const o of map.points) {
    const [x, z] = o.p
    if (land.wet(x, z) || land.inHouse(x, z)) continue
    const y = land.ground(x, z)
    if (o.t.amenity === 'bench' && Math.abs(ALEX.to(x, z)[0]) > 16) bench(x, z, y + 0.029, 0)
    if (o.t.barrier === 'bollard' && o.id !== 'n388651554') {
      props.round(x, y + 0.39, z, 0.076, 0.78, steel)
      props.round(x, y + 0.614, z, 0.078, 0.089, 0xece7dd)
      solids.circle(x, z, 0.09)
    }
  }
  // Ground level landmarks: trees at the bridge, the embankment and the
  // northern treeline around the churchyard, guided by street views.
  for (const [a, b, n] of [
    [[-411, 77], [-433, 99], 7],
    [[-349, 191], [-210, 51], 20],
    [[-354, 298], [-194, 129], 22],
    [[-470, 286], [-408, 235], 12],
    [[-122, -56], [-48, -80], 17],
    [[-41, -40], [-23, 13], 11],
    [[-155, -87], [-151, 19], 18],
    [[-125, 93], [-61, 82], 12],
    [[-372, 343], [-301, 325], 10],
    [[-468, 326], [-427, 372], 10],
    [[-400, -450], [-432, -469], 8],
  ]) {
    const row = span(a, b)
    for (let i = 0; i < n; i++) {
      const [x, z] = row.from((rand() - 0.5) * 8, ((i + rand() * 0.65) / n - 0.5) * row.length)
      if (!open(x, z) || Math.abs(x - land.center(z)) < 9.5) continue
      forestGrid.add([x, z], [x, z, x, z], 5.5)
      tree(x, z, 7 + rand() * 8.5)
    }
  }
  for (let j = 0; j < 20; j++) {
    const f = span([-539.53, -504.1], [-429.7, -636.97]),
      [x, z] = f.from(-6, (j - 9.5) * 7.33)
    if (open(x, z)) tree(x, z, 7.7 + rand() * 2.7)
  }
  // Flagstaffs at the post office, low tubs and paired lamps on the
  // approaches to the square, rather than a fictitious row of new shops.
  for (let i = 0; i < 3; i++) {
    const x = -519.1 + i * 3.34,
      z = -470.6 + i * 2.7,
      y = land.ground(x, z)
    props.round(x, y + 0.27, z, 0.21, 0.53, 0x948e80)
    props.round(x, y + 5.23, z, 0.047, 10.43, 0xe3e1d8)
    props.ball(x, y + 10.55, z, 0.092, 0xb7a06c)
    solids.circle(x, z, 0.24)
  }
  const plants = new Faces()
  if (land.captured) gardenRows(land, solids, plants, shade, fallen)
  for (const [a, b, n] of [
    [[-516, -475], [-471, -437], 8],
    [[-460, -434], [-431, -469], 6],
    [[-451, -487], [-397, -551], 8],
    [[-538, -531], [-465, -623], 9],
  ]) {
    const row = span(a, b)
    for (let i = 0; i < n; i++) {
      const [x, z] = row.from(0, (i / (n - 1) - 0.5) * row.length)
      const y = land.ground(x, z)
      if (land.inHouse(x, z, 1.3) || Math.abs(x - land.center(z)) < 9) continue
      if (i % 3 === 0) lamp(x, z, y, row.angle)
      else {
        for (const [r, h, tone] of [
          [0.42, 0.09, 0x786959],
          [0.51, 0.21, 0x887c72],
          [0.58, 0.4, 0x9e9086],
          [0.62, 0.49, 0x78695e],
        ])
          props.round(x, y + h, z, r, 0.16, tone)
        for (let j = 0; j < 126; j++) {
          const a = rand() * 6.28,
            rad = Math.sqrt(rand()) * 0.59
          const u = x + rad * Math.sin(a),
            v = z + rad * Math.cos(a),
            e = y + 0.67 + (1 - rad) * rand() * 0.18,
            d = 0.046 + rand() * 0.046
          plants.tri(
            [u, y + 0.53, v],
            [u - d, e, v + d],
            [u + d, e + 0.035, v - d],
            [0, 0, 1, 0, 1, 1],
            j % 3 === 1 ? (i % 2 === 1 ? 0xae2544 : 0xf6ccd2) : 0x416126,
          )
        }
        shade(x, z, 1.4)
        solids.circle(x, z, 0.56)
      }
    }
  }
  // There are two dense green banks in the longitudinal bridge views. Keep
  // only terrestrial positions clear of the actual paths and stair landings.
  for (const [a, b, n] of [
    [[-391, 104], [-322, 95], 21],
    [[-418, 114], [-483, 151], 18],
    [[-348, 262], [-260, 172], 23],
    [[-362, 304], [-301, 246], 21],
    [[-382, 311], [-424, 299], 16],
    [[-338, 378], [-286, 380], 14],
    [[-458, 111], [-426, 63], 16],
  ]) {
    const row = span(a, b)
    for (let i = 0; i < n; i++) {
      const [x, z] = row.from((rand() - 0.5) * 12, ((i + rand()) / n - 0.5) * row.length)
      if (!open(x, z) || Math.abs(ALEX.to(x, z)[0]) < 13.8) continue
      forestGrid.add([x, z], [x, z, x, z], 5.9)
      tree(x, z, 10.5 + rand() * 8)
    }
  }
  // The old waterfront photographs show compact dark lamp standards at the
  // edge of the upper path. Sample thinned rows from mapped path w640329157.
  const path = map.ways.find((o) => o.id === 'w640329157')?.p
  if (path)
    for (let j = 1; j < path.length - 1; j++) {
      const section = span(path[j - 1], path[j])
      const n = Math.max(1, Math.round(section.length / 20.5))
      for (let i = 0; i < n; i++) {
        const [x, z] = section.from(2.4, section.length * ((i + 0.52) / n - 0.5))
        if (
          nearEdge(x, z, trail, 1.24, false) ||
          land.inHouse(x, z, 1.3) ||
          land.wet(x, z) ||
          land.shore(x, z) < 2.9 ||
          solids.blocked(x, z, 0.81)
        )
          continue
        const y = land.ground(x, z)
        props.round(x, y + 0.164, z, 0.169, 0.328, iron)
        props.round(x, y + 0.525, z, 0.095, 0.47, steel)
        props.round(x, y + 1.93, z, 0.047, 2.52, iron)
        props.round(x, y + 3.14, z, 0.112, 0.12, steel)
        glass.add('globe', x, y + 3.424, z, 0.191, 0.262, 0.191, 0xf6ebdf)
        props.round(x, y + 3.653, z, 0.13, 0.057, iron)
        props.round(x, y + 3.738, z, 0.038, 0.102, steel)
        shade(x, z, 0.56)
        solids.circle(x, z, 0.18)
      }
    }
  if (land.captured) {
    // Approximate crown stations read from bc21 and the independent oblique
    // river photograph; species, pruning and individual crowns are estimates.
    for (const [u, h] of [
      [-45, 5.7],
      [-34, 5.4],
      [-23, 4.8],
      [-14, 6.1],
      [4.5, 4.9],
      [19.9, 4.3],
      [25, 3.8],
      [36, 4.7],
      [42, 5.4],
      [49, 4.7],
      [55.2, 5.2],
      [62, 4.8],
    ]) {
      const [x, z] = toRiver(u, roadEdge(u) - 1.63)
      const y = land.ground(x, z)
      trees.push([x, y - 0.065, z, h, Math.floor(rand() * 1e8), null])
      solids.circle(x, z, 0.13)
      shade(x, z, 1.3, 0.09)
    }
  }
  if (land.captured) cinemaCourt(map, land)?.construct(scene, solids, trees, tex, view)
  // The headless route verifier needs the same deterministic placement and solids.
  if (!scene) return { treeCount: trees.length }
  const small = new T.Group()
  small.name = 'Уличная мебель'
  scene.add(small)
  plants.put(small, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }), false)
  const light = new T.MeshStandardMaterial({
    roughness: 0.43,
    metalness: 0.18,
    emissive: 0xffe6ad,
    emissiveIntensity: 0.23,
  })
  props.put(small, new T.MeshStandardMaterial({ roughness: 0.62, metalness: 0.15 }))
  glass.put(small, light, false)
  view?.within(small, [74, 126, 205], 26)
  const overhead = new LineSegmentsGeometry()
  overhead.setPositions(wires)
  const wireMaterial = new LineMaterial({
    color: 0x484441,
    linewidth: 0.85,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  })
  scene.add(new LineSegments2(overhead, wireMaterial))
  const leaves = fallen.put(
    scene,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    false,
  )
  view?.add(leaves, [19, 32, 55], 12)
  wells.put(
    scene,
    new T.MeshLambertMaterial({ map: tex.soil, vertexColors: true, side: T.DoubleSide }),
    false,
  )
  const ao = paint(64, 64, (c) => {
    const radial = c.createRadialGradient(32, 32, 1, 32, 32, 32)
    radial.addColorStop(0, 'rgba(9,7,5,.82)')
    radial.addColorStop(0.33, 'rgba(9,7,5,.5)')
    radial.addColorStop(1, 'rgba(9,7,5,0)')
    c.fillStyle = radial
    c.fillRect(0, 0, 64, 64)
  })
  shadow.put(
    scene,
    new T.MeshBasicMaterial({
      map: ao,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    }),
    false,
    false,
  )
  const grove = buildTrees(trees)
  scene.add(grove)
  return { grove, light, treeCount: trees.length }
}
