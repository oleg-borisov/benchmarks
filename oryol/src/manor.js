import * as T from 'three'
import { Faces, paint } from './batch.js'
import { random } from './land.js'

// Not residential: this is the river wing of the former Oryol Commercial Bank.
// Keep its two roof silhouettes independent of the building on Gostinaya.
const bank = 'w1212664645',
  neighbour = 'w1212659985'
export const manorIds = new Set([bank, neighbour])

// Atlas in pixels, top left origin. Original elevations, not cropped photos.
const crimson = [8, 8, 854, 472],
  ivory = [8, 498, 1520, 504]
const small = [886, 8, 640, 236],
  tiles = [886, 270, 250, 192]
const solid = [1360, 350, 4, 4]
function elevations() {
  if (typeof document === 'undefined') return null
  return paint(1536, 1024, (ctx) => {
    const rand = random(1900)
    function rect(x, y, w, h, c) {
      ctx.fillStyle = c
      ctx.fillRect(x, y, w, h)
    }
    function line(c, width, ...points) {
      ctx.strokeStyle = c
      ctx.lineWidth = width
      ctx.beginPath()
      for (const [x, y] of points) ctx.lineTo(x, y)
      ctx.stroke()
    }
    function panel([x, y, w, h], color, draw) {
      ctx.save()
      rect(x - 6, y - 6, w + 12, h + 12, color)
      ctx.beginPath()
      ctx.rect(x, y, w, h)
      ctx.clip()
      ctx.translate(x, y)
      ctx.scale(2, 2)
      draw(w / 2, h / 2)
      ctx.restore()
    }
    function windowBay(x, y, w, h, pale = false, arch = false) {
      const l = x - w / 2
      const border = pale ? '#eee8df' : '#8d3322',
        high = pale ? '#fff9e9' : '#f48b60'
      const shade = pale ? '#958479' : '#661f19'
      rect(l - 3, y - 3, w + 6, h + 9, pale ? '#ad9e92' : '#af3923')
      rect(l - 2, y - 2, w + 5, h + 4, high)
      rect(l - 1, y - 1, w + 3, h + 2, border)
      if (arch) {
        ctx.beginPath()
        ctx.arc(x, y, w * 0.55, Math.PI, 2 * Math.PI)
        ctx.fillStyle = '#414048'
        ctx.fill()
        ctx.strokeStyle = high
        ctx.lineWidth = 2
        ctx.stroke()
      }
      const sky = ctx.createLinearGradient(0, y, 0, y + h)
      sky.addColorStop(0, rand() > 0.5 ? '#738e99' : '#8a969d')
      sky.addColorStop(0.58, '#52616c')
      sky.addColorStop(1, '#2d3238')
      rect(l, y, w, h, sky)
      if (rand() < 0.43) rect(l + 1, y + 1, w * (0.25 + rand() * 0.45), h - 2, '#efe3c476')
      rect(l, y, w, 2, '#252128aa')
      rect(l, y, 1.3, h, shade)
      rect(l + 1.4, y + 1, 1.1, h - 1, '#faf6e9')
      rect(l + w - 1.6, y, 1.3, h, '#e5e3d8')
      rect(l + 1, y + h * 0.37, w - 1, 1.6, '#faf6ea')
      rect(x - 0.5, y + h * 0.37, 1.3, h * 0.63, '#ede7d7')
      rect(l - 3, y + h + 1, w + 7, 2.1, high)
      rect(l - 3, y + h + 3.1, w + 7, 1.5, shade)
    }
    function moulding(x, y, w, light, shadow) {
      rect(x, y + 2, w, 6, '#34252c37')
      rect(x, y + 1, w, 3, shadow)
      rect(x, y, w, 1.5, light)
    }
    function brick(w, h) {
      for (let y = 0; y < h; y += 1.75) {
        rect(0, y, w, 0.29, '#fad3af44')
        for (let x = y % 3.5 ? 0 : -2; x < w; x += 4.5) {
          if (rand() < 0.3) rect(x, y, 4.2, 1.65, rand() < 0.5 ? '#ffc79113' : '#46171417')
        }
      }
    }
    rect(0, 0, 1536, 1024, 'white')
    panel(crimson, '#d94e2e', (w, h) => {
      brick(w, h)
      // Independent masonry rhythm of the two ends: 3 + 5 + 2 upper windows.
      rect(0, 4, w, 14, '#902b1e')
      for (let x = 3; x < w; x += 8) {
        rect(x, 7, 5.6, 6, '#e9643c')
        rect(x, 8.5, 4.1, 4, '#a23722')
        rect(x, 19, 3.8, 5.5, '#782214')
      }
      for (const y of [2, 14, 24, 97, 103, 184, 222]) moulding(0, y, w, '#ef7446', '#852519')
      for (const x of [0, 99, 113, 152, 195, 239, 283, 318, 337, 391, 414]) {
        rect(x, 30, 10, 64, '#922b1e')
        rect(x, 29, 8, 63, '#db5831')
        for (let y = 36; y < 90; y += 14) {
          rect(x + 1.2, y, 6, 6, '#80291c')
          rect(x + 1.2, y, 4.7, 4.7, '#fda968')
          rect(x + 2.6, y + 1.2, 2.3, 2.5, '#ffe2a6')
        }
      }
      for (const x of [22, 49, 76, 135, 178, 222, 266, 310, 359, 375]) {
        const end = x < 90 || x > 340
        windowBay(x, end ? 44 : 42, end ? 12 : 19, end ? 32 : 40, false, end)
        if (!end) moulding(x - 14, 33, 28, '#fd9162', '#8a281d')
      }
      for (const x of [22, 49, 76, 135, 178, 222, 266, 310, 367]) {
        if (x !== 367) windowBay(x, 116, x < 90 ? 13 : 21, 42)
        windowBay(x, 195, x < 90 ? 13 : 20, 26)
      }
      for (const x of [0, 97, 321, 403]) {
        rect(x, 104, 4, 78, '#b53920')
        rect(x, 104, 1, 78, '#f69366')
      }
      rect(188, 37, 77, 6, '#49191c25')
      rect(186, 86, 74, 16, '#4e171895')
      // Blind ogee in the right-hand risalit.
      ctx.beginPath()
      ctx.moveTo(332, 181)
      ctx.lineTo(332, 159)
      ctx.bezierCurveTo(332, 126, 361, 132, 366, 110)
      ctx.bezierCurveTo(373, 132, 400, 126, 400, 159)
      ctx.lineTo(400, 181)
      ctx.strokeStyle = '#591819'
      ctx.lineWidth = 5
      ctx.stroke()
      ctx.strokeStyle = '#ea8b5a'
      ctx.lineWidth = 1.45
      ctx.stroke()
      const a = ctx.createLinearGradient(0, 115, 0, 174)
      a.addColorStop(0, '#481517')
      a.addColorStop(1, '#c64423')
      ctx.fillStyle = a
      ctx.fill()
    })
    panel(small, '#d24d29', (w, h) => {
      brick(w, h)
      for (const y of [5, 14, 36, 45, 104]) moulding(0, y, w, '#f68d5a', '#862e1a')
      for (let i = 0; i < 8; i++) {
        const x = 20 + 40 * i
        windowBay(x, 60, 17, 34)
        rect(x - 5, 21, 10, 9, '#902417')
        rect(x - 4, 23, 9, 7, '#d75a37')
      }
    })
    panel(ivory, '#eee4d3', (w, h) => {
      for (let i = 0; i < 15; i++) {
        const x = 25.33 + (i * w) / 15
        for (let j = 0; j < 3; j++)
          windowBay(x, 42 + 72 * j, j === 1 ? 22 : 19, j === 1 ? 46 : 37, true, j === 1)
        if (i % 3 === 0) {
          rect(x - 25, 18, 10, 212, '#cdbfaf')
          rect(x - 25, 18, 7.2, 212, '#fff9e9')
          rect(x - 25, 19, 10, 9, '#b6aea7')
        }
      }
      rect(0, 0, w, 14, '#c0b6a8')
      for (let x = 0; x < w; x += 5.5) rect(x, 8, 3, 7, '#fff8e6')
      for (const y of [6, 17, 94, 165, 170, 231]) moulding(0, y, w, '#fffaef', '#ad9f8c')
      for (let i = 0; i < 5600; i++) rect(rand() * w, rand() * h, rand() * 1.5, rand() * 4, '#8e735417')
    })
    panel(tiles, '#373640', (w, h) => {
      for (let y = 0; y < h + 3; y += 3)
        for (let x = y % 6 ? 0 : -2; x < w + 3; x += 4) {
          line('#15161dcc', 0.92, [x - 2, y], [x, y + 1.5], [x + 2, y])
          line(
            rand() < 0.5 ? '#b4aead94' : '#8989968a',
            0.6,
            [x - 2, y - 0.7],
            [x, y + 0.8],
            [x + 2, y - 0.7],
          )
        }
    })
  })
}

function atlasUV([x, y, w, h]) {
  const l = x / 1536,
    r = (x + w) / 1536,
    top = 1 - y / 1024,
    bottom = 1 - (y + h) / 1024
  return [l, bottom, r, bottom, r, top, l, top]
}

export function manor(scene, map, land, tex, view) {
  const red = map.buildings.find((o) => o.id === bank)
  const white = map.buildings.find((o) => o.id === neighbour)
  if (!red || !white) return
  const [x0, z0] = red.p[0],
    [xe, ze] = red.p[12]
  const len = Math.hypot(xe - x0, ze - z0),
    ux = (xe - x0) / len,
    uz = (ze - z0) / len
  const front = (land.ground(x0, z0) + land.ground(xe, ze)) / 2 + 0.32
  // Local X goes to the right as seen from the river; local +Z faces the water.
  const pt = (x, y, z) => [x0 + ux * x - uz * z, y + front, z0 + uz * x + ux * z]
  const f = new Faces(),
    fine = new Faces()
  let out = f
  function panel(x, y, z, w, h, color, area = solid) {
    out.quad(pt(x, y, z), pt(x + w, y, z), pt(x + w, y + h, z), pt(x, y + h, z), atlasUV(area), color)
  }
  function block(x, y, z, w, h, d, color, area = solid) {
    panel(x, y, z, w, h, color, area)
    const flat = atlasUV(solid)
    for (const s of [-1, 1]) {
      const t = s < 0 ? x : x + w
      out.quad(pt(t, y, z), pt(t, y, z - d), pt(t, y + h, z - d), pt(t, y + h, z), flat, color)
    }
    out.quad(pt(x, y, z - d), pt(x, y + h, z - d), pt(x + w, y + h, z - d), pt(x + w, y, z - d), flat, color)
    out.quad(pt(x, y + h, z), pt(x + w, y + h, z), pt(x + w, y + h, z - d), pt(x, y + h, z - d), flat, color)
  }
  function cap(x, y, z, w, d, a, b, height, color, area = solid) {
    const corners = (W, D, H) =>
      [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ].map(([u, v]) => pt(x + (u * W) / 2, y + H, z + (v * D) / 2))
    const lower = corners(w, d, 0),
      upper = corners(a, b, height)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      const uv = atlasUV(area),
        ratio = i % 2 ? b / d : a / w
      const cut = ((uv[2] - uv[0]) * (1 - ratio)) / 2
      uv[4] -= cut
      uv[6] += cut
      out.quad(lower[i], lower[j], upper[j], upper[i], uv, color)
    }
    out.quad(...upper, atlasUV(solid), color)
  }
  // Polygon fill for the low connecting wings. Leave the courtyard voids open.
  function shell(ring, top, color) {
    const y = front + top
    for (let k = 0; k < ring.length; k++) {
      const [x, z] = ring[k],
        [a, b] = ring[(k + 1) % ring.length]
      f.quad([x, front - 3, z], [a, front - 3, b], [a, y, b], [x, y, z], atlasUV(solid), color)
    }
    const p = ring.map(([x, z]) => new T.Vector2(x, z))
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(p, []))
      f.tri(
        [p[a].x, y, p[a].y],
        [p[c].x, y, p[c].y],
        [p[b].x, y, p[b].y],
        atlasUV(solid).slice(0, 6),
        0x6d6767,
      )
  }
  const clay = 0xcf492a,
    rim = 0xe3673e,
    dark = 0x8e291c,
    ink = 0x28252c
  const pewter = 0x797e88,
    chalk = 0xf0e7d4
  shell(red.p, 0, dark)
  shell(white.p, 0, 0x94897c)
  function side(x, z, w, h, area, shade = 0xffffff) {
    f.quad(pt(x, 0, z), pt(x, 0, z - w), pt(x, h, z - w), pt(x, h, z), atlasUV(area), shade)
  }
  const X = (x) => 8.45 + (x - 190) * 0.058,
    Y = (y) => (416 - y) * 0.058
  const L = X(190),
    R = X(617),
    H = Y(180)
  block(L, 0, 0, R - L, H, 17.4, clay)
  panel(L, 0, 0.03, R - L, H, 0xffffff, crimson)
  side(R + 0.035, -0.03, 17.35, H, [244, 8, 428, 472])
  side(L - 0.035, -3.15, 14.18, H, [250, 8, 386, 472], 0xcaa7a1)
  panel(L, 0, -17.44, R - L, H, 0xe5d9cd, crimson)
  cap((R + L) / 2, H, -8.7, R - L + 0.24, 17.72, 14.7, 3.8, 2.62, pewter)
  for (const [x, w] of [
    [L, 6.65],
    [R - 5.8, 5.8],
  ]) {
    block(x, 0, 0.29, w, H, 1.3, clay)
    panel(x, 0, 0.32, w, H, 0xffffff, [8 + (2 * (x - L)) / 0.058, 8, (2 * w) / 0.058, 472])
    block(x - 0.12, H - 0.36, 0.49, w + 0.24, 0.33, 1.4, rim)
    block(x - 0.18, H - 0.06, 0.56, w + 0.36, 0.13, 1.48, ink)
  }
  for (const [h, t, d] of [
    [2.88, 0.15, 0.46],
    [7.54, 0.2, 0.49],
    [7.84, 0.13, 0.43],
    [12.78, 0.19, 0.4],
  ]) {
    block(L - 0.03, h, d, R - L + 0.06, t, 0.72, h === 7.84 ? dark : rim)
  }
  function needle(x, y, z, h) {
    cap(x, y, z, 0.11, 0.11, 0.032, 0.032, h, ink)
    for (const dy of [0.2, 0.82]) cap(x, y + h * dy, z, 0.24, 0.24, 0.08, 0.08, 0.15, ink)
  }
  const a = X(268),
    b = X(562)
  cap(a, H, -3.49, 6.03, 6.97, 1.56, 2, 5.99, 0xf5f2e3, tiles)
  cap(b, H, -2.14, 4.35, 4.43, 0.16, 0.17, 7.23, 0xebe9db, tiles)
  block(a - 0.87, H + 5.9, -2.37, 1.74, 0.22, 2.24, ink)
  for (const s of [-1, 1]) needle(a + s * 0.65, H + 6.05, -3.35, 2.14)
  needle(b, H + 7.13, -2.14, 3.1)
  // Two pierced, white-edged ogee gables at right angles to one another.
  function gable(x, z, rot) {
    let delta = 0
    const p = (u, v) => (rot ? pt(x + delta, H + v, z - u) : pt(x + u, H + v, z + delta))
    const draw = (u, v, x1, y1, x2, y2, c) =>
      out.tri(p(u, v), p(x1, y1), p(x2, y2), atlasUV(solid).slice(0, 6), c)
    const arc = [
      [-1.88, 0],
      [-1.86, 0.8],
      [-1.68, 1.57],
      [-1.34, 2.03],
      [-0.65, 2.58],
      [0, 3.28],
      [0.65, 2.58],
      [1.34, 2.03],
      [1.68, 1.57],
      [1.86, 0.8],
      [1.88, 0],
    ]
    for (let i = 1; i < arc.length; i++) draw(0, 0.92, ...arc[i - 1], ...arc[i], chalk)
    draw(0, 0.92, 1.88, 0, -1.88, 0, chalk)
    delta = 0.03
    for (let i = 1; i < arc.length; i++) {
      const [x0, y0] = arc[i - 1],
        [x1, y1] = arc[i]
      const a = [x0 * 0.88, y0 * 0.89],
        b = [x1 * 0.88, y1 * 0.89]
      draw(...arc[i - 1], ...arc[i], ...a, clay)
      draw(...arc[i], ...b, ...a, clay)
    }
    for (const [r, t, c] of [
      [0.5, 0.04, ink],
      [0.68, 0.08, rim],
      [1, 0.09, 0xd18d66],
    ]) {
      const uv = (j, k) => [r * Math.cos((j * Math.PI) / 8) * k, 1.15 + r * Math.sin((j * Math.PI) / 8) * k]
      for (let j = 0; j < 16; j++) {
        const d = r === 0.5 ? 0 : 1 - t / r
        draw(...uv(j, d), ...uv(j, 1), ...uv(j + 1, 1), c)
        if (d > 0) draw(...uv(j, d), ...uv(j + 1, 1), ...uv(j + 1, d), c)
      }
    }
  }
  gable(b, 0.17, false)
  gable(b + 2.25, -2.08, true)
  for (const x of [a, X(376), X(472)]) {
    const z = x === a ? -0.2 : -1.17
    block(x - 0.54, H + 0.45, z, 1.08, 1.04, 1.98, clay)
    panel(x - 0.36, H + 0.6, z + 0.03, 0.72, 0.72, ink)
    cap(x, H + 1.49, z - 1, 1.28, 2.1, 0.1, 1.68, 0.56, clay)
  }
  for (const [x, z] of [
    [16.5, -7],
    [18.1, -7],
    [21.4, -9],
    [26.7, -10],
  ]) {
    block(x, 15, z, 0.81, 1.37, 0.78, x > 20 ? dark : 0x9a9290)
    block(x - 0.1, 16.33, z + 0.1, 1.01, 0.14, 0.98, ink)
  }
  // The recessed second street wing has its own truncated roof, behind the pair.
  block(31, 0, -17.94, 21, 13.28, 25.3, clay)
  panel(31, 1.73, -17.91, 21, 11.55, 0xfdf7f1, crimson)
  side(52.04, -17.94, 25.3, 13.28, crimson)
  panel(31, 0, -43.27, 21, 13.28, 0xffe6d9, crimson)
  cap(41.5, 13.28, -30, 21.5, 24.5, 14, 16, 2.12, pewter)
  cap(41.4, 15.4, -27, 6.7, 8, 3.14, 4, 3.36, 0xeeecdf, tiles)
  for (const s of [-1, 1]) needle(41.4 + s * 1.35, 18.75, -25.1, 1.1)
  block(0, 0, -17.44, 12.6, 10, 20.5, clay)
  panel(0, 0, -17.39, 8.1, 10, 0xc0ad9e, [10, 26, 191, 450])
  side(-0.04, -17.44, 20.5, 10, crimson)
  cap(6.3, 10, -27.5, 12.8, 20.4, 3, 11.2, 2.42, pewter)
  block(43.6, 0.02, 0.22, 11.85, 7.6, 17.9, clay)
  panel(43.6, 0.03, 0.24, 11.85, 7.6, 0xffffff, [887, 8, 386, 236])
  side(55.48, 0.2, 17.9, 7.6, small)
  side(43.57, 0.2, 17.9, 7.6, small)
  block(0, 0, 0.03, 8.45, 2.55, 0.61, clay)
  block(R, 0, 0.12, 43.6 - R, 2.55, 0.61, clay)
  for (const [x, w] of [
    [0, L],
    [R, 43.6 - R],
  ]) {
    block(x, 2.55, 0.18, w, 0.14, 0.8, dark)
    block(x, 1.63, 0.18, w, 0.09, 0.8, rim)
    for (let i = 0; i < w - 0.4; i += 0.57) panel(x + i, 1.91, 0.16, 0.29, 0.29, dark)
  }
  cap(49.5, 7.62, -8.34, 12.23, 18.13, 3.4, 9, 2, pewter)
  for (const x of [4.1, 38.44]) {
    block(x - 2.36, 0, 0.35, 4.72, 4.15, 2.6, clay)
    panel(x - 1.6, 0.05, 0.38, 3.2, 2.91, ink)
    for (let j = 0; j < 8; j++) {
      const arc = (k) =>
        pt(x + 1.6 * Math.cos((k * Math.PI) / 8), 2.95 + 0.76 * Math.sin((k * Math.PI) / 8), 0.38)
      f.tri(pt(x, 2.91, 0.38), arc(j), arc(j + 1), atlasUV(solid).slice(0, 6), ink)
    }
    block(x - 2.53, 4.02, 0.52, 5.06, 0.18, 2.92, dark)
    for (let j = 0; j < 5; j++) {
      const u = x - 2.26 + j * 0.93
      f.tri(
        pt(u, 4.17, 0.41),
        pt(u + 0.9, 4.17, 0.41),
        pt(u + 0.45, 4.91, 0.41),
        atlasUV(solid).slice(0, 6),
        clay,
      )
    }
    block(x - 2.21, 0, 0.55, 0.31, 3.98, 0.33, rim)
    block(x + 1.9, 0, 0.55, 0.31, 3.98, 0.33, rim)
    cap(x, 4.15, -0.94, 4.96, 2.86, 3.44, 0.46, 2.99, 0xf7f0e2, tiles)
  }
  // Adjoining pale wing: continuous cornice, railings, low zinc roof.
  block(-45.03, 0, -0.11, 45.03, 14.05, 15.25, chalk)
  panel(-45.03, 0, -0.08, 45.03, 14.05, 0xffffff, ivory)
  side(0.03, -0.11, 15.25, 14.05, [514, 498, 507, 504])
  side(-45.07, -0.11, 15.25, 14.05, [514, 498, 507, 504])
  panel(-45.03, 0, -15.39, 45.03, 14.05, 0xe6ded0, ivory)
  cap(-22.52, 14.05, -7.72, 45.37, 15.83, 33.2, 3.9, 2.37, 0x8b8e96)
  for (const y of [1.08, 8.73, 13.82]) block(-45.2, y, 0.16, 45.43, 0.21, 0.56, chalk)
  for (const x of [-39, -34, -23, -12, -6]) {
    block(x, 15.96, -6.5, 1.03, 1.32, 1.5, x === -6 ? dark : 0x807772)
    block(x - 0.13, 17.19, -6.37, 1.29, 0.21, 1.76, ink)
  }

  // Fine silhouette batch can leave the draw list independently of the shell.
  out = fine
  for (const x of [L + 0.2, L + 6.6, R - 5.77, R - 0.15]) {
    block(x - 0.057, 0, 0.54, 0.11, H, 0.12, 0x77382e)
    for (const y of [2.4, 6.45, 11.3]) block(x - 0.08, y, 0.58, 0.16, 0.07, 0.17, ink)
  }
  for (const x of [L + 6.85, R - 6.02]) block(x - 0.12, 0, 0.16, 0.24, H - 0.18, 0.23, rim)
  const balcony = X(410)
  block(balcony - 1.72, 7.88, 1.31, 3.44, 0.22, 1.38, dark)
  for (const y of [8.17, 8.7, 8.88]) panel(balcony - 1.71, y, 1.34, 3.42, 0.045, ink)
  for (let i = 0; i < 21; i++) panel(balcony - 1.71 + i * 0.17, 8.03, 1.34, 0.04, 0.86, ink)
  // Low garden railings are strips rather than thousands of little cylinders.
  for (let x = 0; x < 55; x += 2.76) {
    panel(x, 0.07, 1.85, 0.092, 2.38, ink)
    for (let i = 1; i < 13; i++) panel(x + i * 0.211, 0.05, 1.84, 0.034, 1.97, ink)
    for (const y of [0.34, 1.76, 1.88]) panel(x, y, 1.85, 2.74, 0.048, ink)
  }
  for (let j = 0; j < 20; j++) {
    const x = -44.74 + j * 2.19
    panel(x, 14.01, -0.02, 0.051, 0.77, 0x636260)
    panel(x, 14.71, -0.02, 2.2, 0.058, 0x636260)
  }
  // Standing seams of the metal roof run from lip to ridge.
  for (let i = 0; i < 50; i++) {
    const x = (i + 0.5) / 50 - 0.5,
      c = (L + R) / 2
    fine.quad(
      pt(c + x * 25, H + 0.016, 0.16),
      pt(c + x * 25 + 0.033, H + 0.016, 0.16),
      pt(c + x * 14.7 + 0.033, H + 2.64, -6.8),
      pt(c + x * 14.7, H + 2.64, -6.8),
      atlasUV(solid),
      0xadb3b9,
    )
  }
  const group = new T.Group()
  group.name = 'Орловский коммерческий банк · корпус у Орлика'
  const material = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.74,
    map: elevations(),
  })
  const volume = f.put(group, material, false, true)
  const detail = fine.put(group, material, false, true)
  view?.add(volume, [288, 398, 536], 40)
  view?.add(detail, [86, 145, 238], 23)
  scene.add(group)
  return group
}
