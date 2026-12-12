import * as T from 'three'
import { Faces } from '../batch.js'
import { random } from '../land.js'

// The mapped frontage is 33.28 m. In its local frame the plaza footway bends
// through D≈5.3, the stair axis runs D=9.8…18.9. OSM is a centreline, not a
// measured nosing. Place the flight inside that interval, not at the doorway.
export function cinemaCourt(map, land) {
  const building = map.buildings.find((o) => o.id === 'w115951078')
  if (!building) return null
  const { p } = building,
    [x, z] = p[0],
    dx = p[2][0] - x,
    dz = p[2][1] - z,
    w = Math.hypot(dx, dz),
    c = dx / w,
    s = dz / w
  const at = (u, d) => [x + c * u - s * d, z + s * u + c * d]
  const local = (X, Z) => [(X - x) * c + (Z - z) * s, (Z - z) * c - (X - x) * s]
  const top = (land.ground(...p[0]) + land.ground(...p[2])) * 0.5 + 1.22
  const axes = map.ways
    .find((o) => o.id === 'w1133013135')
    .p.map((v) => local(...v)[1])
    .sort((a, b) => a - b)
  const [toe, end] = axes,
    h = 0.334,
    N = 7,
    left = 8.2,
    right = w - left
  const lower = (u, d) => land.ground(...at(u, d)) + 0.163
  const low = (u) => lower(u, toe + N * h) + 0.036
  const last = toe + N * h
  const side = 2.22,
    start = 2.28,
    split = 6.57
  const sideBase = (a, d) => lower(a, d)
  const limits = [0.02, left, right, w - 0.02]
  function pointHeight(u, d) {
    if (d < start || d > end || u < -side || u > w + side) return null
    if (d < split) {
      if (u >= 0 && u <= w) return top
      const a = u < 0 ? -side : w + side
      const dist = u < 0 ? -u : u - w
      return top + ((sideBase(a, d) - top) * Math.ceil((dist * 8) / side)) / 8
    }
    if (u < left || u > right) return null
    if (d <= toe) return top
    if (d <= last) return top + ((low(u) - top) * Math.ceil((d - toe) / h)) / N
    const t = (d - last) / (end - last)
    return (1 - t) * low(u) + t * lower(u, end)
  }
  function height(X, Z) {
    if (X < -431 || X > -402 || Z < -175 || Z > -129) return null
    return pointHeight(...local(X, Z))
  }
  function construct(scene, solids, trees, tex, view) {
    const stone = new Faces(),
      turf = new Faces(),
      pavers = new Faces(),
      seed = random(468917)
    const pt = (u, d, y) => {
      const [a, b] = at(u, d)
      return [a, y, b]
    }
    const pos = (u, d, y) => pt(u, d, typeof y === 'function' ? y(u, d) : y)
    function flat(target, u, v, d, t, y, color = 0xffffff, repeat = 2.6) {
      target.quad(
        pos(u, d, y),
        pos(u, t, y),
        pos(v, t, y),
        pos(v, d, y),
        [u / repeat, d / repeat, u / repeat, t / repeat, v / repeat, t / repeat, v / repeat, d / repeat],
        color,
      )
    }
    function wall(u, v, d, t, floor, ceiling, color) {
      stone.quad(
        pos(u, d, floor),
        pos(v, t, floor),
        pos(v, t, ceiling),
        pos(u, d, ceiling),
        [0, 0, Math.hypot(v - u, t - d) / 2, 0, Math.hypot(v - u, t - d) / 2, 0.39, 0, 0.39],
        color,
      )
    }
    function obstacle(u, v, d, t) {
      solids.poly([at(u, d), at(v, d), at(v, t), at(u, t)])
    }
    const cap = top - 0.068,
      dirt = top - 0.17
    const front = 14.32
    for (const [a, b] of [
      [limits[0], left],
      [right, limits[3]],
    ]) {
      obstacle(a - 0.085, b + 0.085, split - 0.086, front + 0.086)
      flat(turf, a, b, split, front, dirt, 0xa9a184, 3.8)
      // Mottled masonry: individual split-face masonry pieces, not an image
      // of a whole retaining wall or the people in the reference recording.
      const corners = [
        [a, split],
        [b, split],
        [b, front],
        [a, front],
        [a, split],
      ]
      for (let i = 1; i < corners.length; i++) {
        const [u, d] = corners[i - 1],
          [v, t] = corners[i],
          l = Math.hypot(v - u, t - d)
        const du = (v - u) / l,
          dd = (t - d) / l
        const stonePt = (j, y, f) => pt(u + j * du + f * dd, d + j * dd - f * du, y)
        wall(u, v, d, t, top - 2.16, cap, 0x645048)
        if (!scene) continue
        const A = 0.142,
          rows = 9
        for (let row = 0; row < rows; row++) {
          const start = cap - row * A,
            end = start - A
          let j = 0
          for (let k = 0; k < 120 && j < l - 0.018; k++) {
            const next = Math.min(l, j + 0.123 + seed() * 0.23),
              m = (j + next) / 2
            if (next - j < 0.038) break
            const base = seed(),
              dx = 0.018 + 0.035 * seed()
            const corner = (x, y) => stonePt(x, y, dx)
            const pts = [
              corner(j + 0.006, start - 0.026),
              corner(j + 0.022, end + 0.018),
              corner(m, end + 0.002),
              corner(next - 0.005, end + 0.039),
              corner(next - 0.012, start - 0.019),
              corner(m, start - 0.006),
            ]
            const centre = stonePt(m, start - 0.062, dx + 0.017 + seed() * 0.02)
            const hue = new T.Color(0x9a8576).multiplyScalar(0.42 + 0.72 * base)
            for (let q = 0; q < 6; q++) {
              stone.tri(
                pts[q],
                pts[(q + 1) % 6],
                centre,
                [0, 0, 0.12, 0, 0.06, 0.05],
                hue.clone().multiplyScalar(q < 3 ? 0.84 : 1),
              )
            }
            j = next
          }
        }
        for (let j = 0; j < l - 0.001; j += 0.91) {
          const e = Math.min(l, j + 0.902)
          if (e - j < 0.005) break
          const e0 = stonePt(j, cap - 0.015, 0.091),
            e1 = stonePt(e, cap - 0.015, 0.091)
          const e2 = stonePt(e, top + 0.011, 0.091),
            e3 = stonePt(j, top + 0.011, 0.091)
          stone.quad(e0, e1, e2, e3, undefined, 0xb4927b)
          stone.quad(
            e3,
            e2,
            stonePt(e, top + 0.011, -0.21),
            stonePt(j, top + 0.011, -0.21),
            undefined,
            0xd1b7a3,
          )
          stone.quad(
            stonePt(j, dirt, -0.21),
            stonePt(e, dirt, -0.21),
            stonePt(e, top + 0.011, -0.21),
            stonePt(j, top + 0.011, -0.21),
            undefined,
            0x966d5c,
          )
        }
      }
    }
    for (const [u, d, H, id] of [
      [5.85, 8.48, 9.24, 53950],
      [1.92, 12.33, 10.46, 47281],
      [w - 5.62, 8.71, 10.73, 38424],
      [w - 1.97, 12.21, 9.18, 7452],
    ]) {
      const [X, Z] = at(u, d)
      trees.push([X, dirt - 0.043, Z, H, id, null])
      solids.circle(X, Z, 0.23)
    }
    // Short, closed side threshold visible on the return behind the drainpipe.
    // Leave the actual transverse footpath at U ≈ W+2.10 unobstructed.
    obstacle(w, w + 0.77, -4.95, -3.13)
    if (!scene) return
    // The return stairs leave the mapped transverse path accessible.
    flat(pavers, 0, w, start, split, top + 0.003, 0xe9ddd5)
    wall(0, w, start, start, top - 2, top, 0x807068)
    for (const sideSign of [-1, 1]) {
      const f = sideSign < 0 ? 0 : w,
        a = f + side * sideSign
      for (let i = 1; i <= 8; i++) {
        const x0 = f + (sideSign * (i - 1) * side) / 8,
          x1 = f + (sideSign * i * side) / 8
        const y = (_, d) => top + ((sideBase(a, d) - top) * i) / 8
        flat(stone, x0, x1, start, split, y, 0xe1d7c6)
        wall(x0, x0, start, split, y, (_, d) => y(_, d) + (top - sideBase(a, d)) / 8, 0x907869)
        if (i === 8) wall(x1, x1, start, split, top - 2.4, y, 0x897865)
        for (const d of [start, split]) wall(x0, x1, d, d, top - 2, y, 0x978275)
      }
    }
    flat(pavers, left, right, split, toe, top + 0.003, 0xe9ddd5)
    for (let k = 1; k <= N; k++) {
      const d = toe + (k - 1) * h,
        t = toe + k * h,
        level = (u) => top + ((low(u) - top) * k) / N
      // A continuous bed beneath the 3 mm joints, including the riser.
      flat(stone, left, right, d, t, (u) => level(u) - 0.009, 0x766761)
      wall(
        left,
        right,
        d - 0.003,
        d - 0.003,
        (u) => level(u) - 0.004,
        (u) => top + ((low(u) - top) * (k - 1)) / N,
        0x75655d,
      )
      for (let a = left; a < right - 0.001; a += 0.84) {
        const b = Math.min(right, a + 0.837)
        if (b - a < 0.004) break
        const color = new T.Color(0xdacabc).multiplyScalar(0.85 + seed() * 0.16)
        flat(stone, a, b, d, t, level, color)
        wall(a, b, d, d, level, (u) => top + ((low(u) - top) * (k - 1)) / N, 0x958477)
        flat(stone, a, b, t - 0.041, t + 0.01, (u) => level(u) + 0.003, 0xe0cfc2)
        wall(a, b, t + 0.009, t + 0.009, (u) => level(u) - 0.022, level, 0xc3ac98)
      }
    }
    const ground = (u, d) => pointHeight(u, d) ?? lower(u, d)
    const cnt = Math.ceil((end - last) / 0.8)
    for (let i = 0; i < cnt; i++) {
      const d = last + ((end - last) * i) / cnt,
        t = last + ((end - last) * (i + 1)) / cnt
      for (let j = 0; j < 10; j++)
        flat(
          pavers,
          left + ((right - left) * j) / 10,
          left + ((right - left) * (j + 1)) / 10,
          d,
          t,
          ground,
          j === 0 || j === 9 ? 0xcc9385 : 0xeddbce,
          2.52,
        )
    }
    for (const u of [left, right]) wall(u, u, front, end, top - 2, ground, 0x8e7c68)
    wall(left, right, end, end, top - 2, ground, 0x887168)
    // Correct the measured warm concrete / paving bias on these cooler slabs.
    // Albedo compensation only; directional lighting and shadows stay dynamic.
    for (const [target, channels] of [
      [stone, [1.98, 2.5, 3.54]],
      [turf, [0.74, 1.08, 0.96]],
      [pavers, [1.59, 1.88, 2.12]],
    ]) {
      for (let i = 0; i < target.rgb.length; i++) target.rgb[i] *= channels[i % 3]
    }
    const group = new T.Group()
    group.name = 'Кинотеатр · площадка, террасы и подпорные стенки'
    for (const [surface, map] of [
      [stone, tex.stone],
      [turf, tex.grass],
      [pavers, tex.path],
    ]) {
      surface.put(
        group,
        new T.MeshLambertMaterial({ map: map ?? null, vertexColors: true, side: T.DoubleSide }),
        true,
        true,
      )
    }
    view?.within(group, [92, 143, 225], 26)
    scene.add(group)
    return group
  }
  return { height, construct, at, local, top, toe, end, left, right }
}
