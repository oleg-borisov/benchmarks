import * as T from 'three'
import { Faces, Parts, paint } from './batch.js'
import { SKIP, bounds, clamp, distance2, random } from './land.js'
import * as heritage from './heritage.js'

// For unphotographed courtyard walls and the surrounding urban fabric only.
// A small atlas avoids making every background window a separate mesh.
function windows() {
  const rand = random(7214)
  return paint(1536, 768, (ctx) => {
    ctx.fillStyle = '#f9f8f2'
    ctx.fillRect(0, 0, 1536, 768)
    for (let i = 0; i < 62000; i++) {
      ctx.fillStyle = 'rgba(102,88,67,' + (0.03 + rand() * 0.16) + ')'
      ctx.fillRect(rand() * 1536, rand() * 768, 0.7 + rand() * 2, 0.8 + rand() * 6)
    }
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 3; j++) {
        ctx.save()
        ctx.translate(i * 192, j * 256)
        const y = 40 + Math.floor(rand() * 4),
          w = 94 + Math.floor(rand() * 13),
          h = 141,
          x = (192 - w) * 0.5
        const shade = ctx.createLinearGradient(0, y + h, 0, 256)
        shade.addColorStop(0, 'rgba(49,43,33,.47)')
        shade.addColorStop(0.24, 'rgba(49,43,33,.09)')
        shade.addColorStop(1, 'rgba(49,43,33,0)')
        ctx.fillStyle = shade
        ctx.fillRect(x - 4, y + h, w + 9, 75)
        ctx.fillStyle = '#7d7a75'
        ctx.fillRect(x - 4, y - 3, w + 8, h + 8)
        ctx.fillStyle = '#686b72'
        ctx.fillRect(x, y, w, h)
        const gl = ctx.createLinearGradient(0, y, 0, y + h)
        gl.addColorStop(0, ['#708798', '#939c9e', '#677d86', '#526773'][Math.floor(rand() * 4)])
        gl.addColorStop(0.5, '#57656c')
        gl.addColorStop(1, rand() > 0.5 ? '#302e2a' : '#253036')
        ctx.fillStyle = gl
        ctx.fillRect(x + 6, y + 7, w - 12, h - 14)
        ctx.save()
        ctx.beginPath()
        ctx.rect(x + 6, y + 7, w - 12, h - 14)
        ctx.clip()
        // Variable aperture, internal roller blind, reflections of treetops.
        if (rand() < 0.43) {
          const h = 7 + rand() * 73
          ctx.fillStyle = rand() > 0.42 ? 'rgba(212,208,190,.78)' : 'rgba(142,144,135,.81)'
          ctx.fillRect(x + 4, y + 1, w - 8, h)
          ctx.fillStyle = 'rgba(57,49,38,.44)'
          ctx.fillRect(x + 4, y + h, w - 8, 3)
        }
        if (rand() < 0.74) {
          ctx.fillStyle = 'rgba(229,219,207,' + (0.19 + rand() * 0.42) + ')'
          for (let k = 0; k < 8; k++)
            ctx.fillRect(x + 7 + rand() * 12 + k * 4, y + 4, rand() * 6, 0.65 * h + rand() * 60)
        }
        for (let k = 0; k < 22; k++) {
          ctx.fillStyle = 'rgba(30,40,47,' + (0.16 + rand() * 0.37) + ')'
          ctx.fillRect(x + rand() * w, y + rand() * 0.45 * h + h * 0.54, rand() * 17, 120)
        }
        ctx.restore()
        ctx.lineWidth = 5
        ctx.strokeStyle = rand() < 0.86 ? '#e1e4e6' : '#937966'
        ctx.strokeRect(x + 4, y + 4, w - 8, h - 8)
        ctx.beginPath()
        const division = [0.46, 0.51, 0.63, 0.36][Math.floor(rand() * 4)]
        ctx.moveTo(x + w * division, y)
        ctx.lineTo(x + w * division, y + h)
        if (rand() > 0.22) {
          ctx.moveTo(x, y + 42)
          ctx.lineTo(x + w, y + 42)
        }
        ctx.stroke()
        ctx.fillStyle = '#f0eee2'
        ctx.fillRect(x - 6, y + h, w + 12, 5)
        ctx.fillStyle = '#6d6c6d'
        ctx.fillRect(x - 6, y + h + 5, w + 12, 3)
        ctx.restore()
      }
  })
}
function addSoviets(p, base, h, group, details, glazing) {
  const a = p[15],
    b = p[14],
    dx = b[0] - a[0],
    dz = b[1] - a[1]
  const w = Math.hypot(dx, dz),
    yaw = Math.atan2(-dz, dx),
    cx = (a[0] + b[0]) / 2,
    cz = (a[1] + b[1]) / 2
  // The colonnade is on the long SE front. The round assembly hall lies behind.
  const pt = (x, z) => [cx + (x * dx) / w - (z * dz) / w, cz + (x * dz) / w + (z * dx) / w]
  const box = (x, y, z, s, b, t, c, mat = details) => {
    const [u, v] = pt(x, z)
    mat.box(u, base + y, v, s, b, t, c, yaw)
  }
  const cream = 0xcbb992,
    ledge = 0xefe1c9,
    trim = 0xa79070,
    granite = 0x605851
  box(0, 3.98, 0.15, w, 7.96, 0.5, granite)
  const n = 25,
    stride = w / n
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * stride
    for (let f = 0; f < 5; f++) {
      const windowY = 2.3 + f * 3.94,
        width = i === 12 && f < 2 ? 2.36 : 1.55
      const depth = f < 2 ? 0.53 : 0.15
      box(x, windowY, depth, width + 0.2, 2.52, 0.23, 0x453e39)
      box(x, windowY, depth + 0.13, width, 2.37, 0.1, 0x465b68, glazing)
      for (const q of [-1, 0, 1]) box(x + width * 0.5 * q, windowY, depth + 0.21, 0.062, 2.45, 0.08, ledge)
      for (const q of [-1, 0.32, 1])
        box(x, windowY + q * 1.17, depth + 0.21, width + 0.05, 0.073, 0.085, ledge)
      box(x, windowY - 1.28, depth + 0.21, width + 0.5, 0.14, 0.4, f < 2 ? 0xa9a397 : cream)
    }
    if (i > 2 && i < n - 2) {
      const c = x - stride / 2
      box(c, 13.97, 0.2, 0.91, 11.44, 0.52, cream)
      box(c, 8.35, 0.27, 1.3, 0.52, 0.78, trim)
      box(c, 19.41, 0.4, 1.34, 0.4, 0.73, ledge)
      box(c, 19.12, 0.33, 1.05, 0.24, 0.71, trim)
    }
  }
  for (const [y, d] of [
    [0.45, 1.1],
    [7.95, 1.5],
    [8.32, 1.15],
    [19.9, 1.26],
    [20.35, 1.64],
    [20.61, 1.7],
    [21.5, 1.5],
  ])
    box(0, y, 0.07, w + 0.61, 0.26, d, y < 7 ? granite : y === 19.9 ? trim : ledge)
  box(0, 21, 0.08, w, 0.88, 0.95, cream)
  box(0, 21.95, 0.36, 16, 2.9, 1.14, cream)
  box(0, 23.46, 0.36, 16.56, 0.21, 1.51, ledge)
  box(0, 22.17, 0.98, 9.3, 1.59, 0.18, 0x4c4941)
  for (let i = -4; i <= 4; i++) box(i * 0.94, 22.11, 1.1, 0.16, 1.22, 0.16, 0xbeac7a)
  const [x, z] = pt(0, 0.1)
  details.round(x, base + 26, z, 0.056, 6.6, 0x99978c)
  for (let i = 0; i < 3; i++)
    box(1.43, 29.03 - i * 0.51, 0.08, 2.86, 0.52, 0.045, [0xe4e5e2, 0x20447c, 0xa53830][i])
  for (let j = 0; j < 5; j++)
    box(0, 0.15 + j * 0.15, 3.55 - j * 0.53, 12 - j * 0.52, 0.31, (5 - j) * 0.91, 0x968675)
  // Block stonework on the lower storeys.
  for (let i = 0; i < 21; i++) box(0, 0.4 + i * 0.35, 0.41, w, 0.015, 0.025, 0x312d2a)
}

// Neighbouring fabric is interpreted, not a reconstruction of each address.
// Do not overlap an atlas decal with the 3D glass: the latter has real reveals,
// transoms and projecting steel sills. Batch by block so they cull separately.
function infill() {
  const tiles = new Map()
  const glassTones = [
    0x495960, 0x26373e, 0x3e555f, 0x677577, 0x595856, 0x25343c, 0x40525e, 0x464952, 0x2d3539,
  ]
  const trimTones = [0xe9e6d9, 0xcfcabe, 0xeeece5, 0xb4a998, 0xdbd6c6]
  function elevate({ x, z, dx, dz, dir, nx, nz, len, yy, top, t, rows, rng, bay, frame, tint, isRiver }) {
    const key = Math.floor((x + dx / 2) / 29) + 10000 * Math.floor((z + dz / 2) / 29)
    if (!tiles.has(key)) tiles.set(key, [new Parts(), new Parts(), new Faces(), []])
    const [painted, glass, flat, edges] = tiles.get(key)
    edges.push([[x, z], [x + dx, z + dz], isRiver])
    // Use the same dimensions, tint and storey count on the distant facade.
    // The thin offset prevents a coplanar fight with the structural shell.
    const u = (Math.abs(Math.floor(x + z)) % 8) / 8,
      max = u + Math.max(1, Math.round(len / bay)) / 8
    const ox = x + 0.062 * nx,
      oz = z + 0.062 * nz,
      v = rows / 3
    flat.quad(
      [ox, yy, oz],
      [ox + dx, yy, oz + dz],
      [ox + dx, top, oz + dz],
      [ox, top, oz],
      [u, 0, max, 0, max, v, u, v],
      tint,
    )
    const n = Math.max(Math.round(len / bay), 1),
      pitch = len / n,
      storey = (top - yy) / rows
    const width = Math.min(pitch * (isRiver ? 0.61 : 0.52), 1.96)
    const height = Math.min(storey * 0.56, 2.4)
    const panel = (d, y, depth, w, h, gap, color, mat = painted) => {
      mat.box(x + dx * d + nx * depth, y, z + dz * d + nz * depth, w, h, gap, color, dir)
    }
    const ledge = trimTones[Math.floor(rng() * trimTones.length)]
    const living = isRiver || t.building === 'apartments'
    const industrial = t.building === 'industrial'
    const rhythm = 3 + Math.floor(rng() * 3)
    const sillColor = isRiver ? 0xc2c5bd : rng() > 0.5 ? 0x989383 : 0xbeb9a7
    if (len > 6.2) panel(0.5, yy + storey + 0.08, 0.075, len, 0.165, 0.29, ledge)
    for (let i = 0; i < n; i++) {
      const along = (i + 0.5) / n
      const stairwell = living && n >= 5 && i % rhythm === 1
      const balcony = living && n >= 4 && !stairwell && (i % 4 === 0 || i === n - 1)
      if (stairwell) panel(along, (top + yy) / 2, 0.022, pitch * 0.89, top - yy, 0.108, tint)
      for (let j = 0; j < rows; j++) {
        const s = yy + j * storey
        const door = stairwell && j === 0
        const w = stairwell ? width * 0.78 : industrial ? width * 1.22 : width
        const h = door ? Math.min(2.42, storey * 0.84) : stairwell ? height * 0.85 : height
        const y = door ? s + h * 0.5 - 0.24 : s + storey * (stairwell ? 0.39 : 0.55)
        const edge = door ? 0x574939 : rng() > 0.93 ? 0x917563 : frame
        const shade = glassTones[Math.floor(rng() * glassTones.length)]
        panel(along, y, 0.092, w + 0.15, h + 0.16, 0.103, 0x443f39)
        panel(along, y, 0.161, w, h, 0.067, door ? 0x443a33 : shade, glass)
        for (const a of [-1, 1]) {
          panel(along + (a * w) / (2 * len), y, 0.202, 0.085, h + 0.131, 0.146, edge)
          panel(along, y + a * h * 0.5, 0.204, w + 0.18, 0.077, 0.155, edge)
        }
        panel(along + (industrial ? 0 : 0.077 * w) / len, y, 0.211, 0.065, h, 0.075, edge)
        if (industrial || !living) panel(along, y + h * 0.179, 0.214, w, 0.054, 0.072, edge)
        if (!door) panel(along, y - h * 0.5 - 0.072, 0.18, w + 0.34, 0.085, 0.48, sillColor)
        if (door) {
          panel(along, y + h * 0.5 + 0.186, 0.57, w + 0.89, 0.16, 1.15, 0x746e63)
          panel(along, y - h * 0.5 - 0.084, 0.38, w + 0.41, 0.18, 1, sillColor)
        }
        if (balcony && j > 0) {
          const width = Math.min(pitch - 0.28, w + 0.95)
          panel(along, s + 0.09, 0.63, width, 0.19, 1.35, sillColor)
          panel(along, s + 0.55, 1.19, width, 0.84, 0.127, j % 3 === 0 ? 0xaca295 : 0xbac0bd)
          for (const a of [-1, 1])
            panel(along + (a * (width / 2 - 0.06)) / len, s + 0.58, 0.625, 0.12, 0.87, 1.16, 0xa9aea8)
          panel(along, s + 1, 1.21, width + 0.09, 0.06, 0.215, 0x545453)
          // Some loggias have improvised glazing in the bridge photographs.
          if (isRiver && rng() > 0.57) {
            panel(along, s + 0.56 * storey, 1.18, width, storey - 1.08, 0.06, 0x55646b, glass)
            for (let l = 0; l <= 4; l++)
              panel(
                along + ((l / 4 - 0.5) * width) / len,
                s + 0.56 * storey,
                1.245,
                0.067,
                storey - 1.04,
                0.075,
                edge,
              )
          }
        }
      }
    }
  }
  function put(scene, atlas) {
    const matte = new T.MeshStandardMaterial({ roughness: 0.71 })
    const clear = new T.MeshStandardMaterial({ roughness: 0.18, metalness: 0.49, envMapIntensity: 1.04 })
    const proxies = [],
      flat = new Faces()
    // One static fallback mesh, with an index range for each close cluster.
    // Swapping clusters does not alter the independent solids used by nav.
    for (const [a, b, c, edges] of tiles.values()) {
      const group = new T.Group()
      group.name = 'Соседние корпуса · рельеф'
      a.put(group, matte)
      b.put(group, clear, false)
      scene.add(group)
      const off = flat.xyz.length / 3,
        start = flat.idx.length
      flat.xyz.push(...c.xyz)
      flat.uv.push(...c.uv)
      flat.rgb.push(...c.rgb)
      for (const i of c.idx) flat.idx.push(i + off)
      proxies.push({ group, edges, start, end: flat.idx.length })
    }
    const object = flat.put(scene, atlas, false)
    const g = object.geometry,
      src = g.index.array.slice()
    g.index.setUsage(T.DynamicDrawUsage)
    let first = true
    return (x, z, quality, moving) => {
      const reach =
        quality === 'low'
          ? moving
            ? 12
            : 21
          : quality === 'balanced'
            ? moving
              ? 32
              : 50
            : quality === 'native'
              ? 92
              : 152
      let changed = first
      first = false
      for (const { group, edges } of proxies) {
        const near = edges.some(([a, b, river]) => {
          const range =
            (river && quality !== 'low' ? Math.max(reach, quality === 'balanced' ? 102 : 246) : reach) +
            (group.visible ? 4 : 0)
          return distance2(x, z, a, b) < range * range
        })
        if (near !== group.visible) {
          changed = true
          group.visible = near
        }
      }
      if (!changed) return
      let n = 0
      for (const { group, start, end } of proxies)
        if (!group.visible) {
          g.index.array.set(src.subarray(start, end), n)
          n += end - start
        }
      g.setDrawRange(0, n)
      g.index.needsUpdate = true
    }
  }
  return { elevate, put }
}

export function buildBlocks(scene, map, land, tex, view, custom = new Set()) {
  const realFaces = []
  const infills = infill()
  const walls = new Faces(),
    brick = new Faces(),
    plain = new Faces(),
    base = new Faces(),
    roofs = new Faces()
  const details = new Parts(),
    glazing = new Parts()
  const windowTex = windows(),
    palette = [
      '#ddd5c3',
      '#c1bbb3',
      '#cdbca8',
      '#d6c7b0',
      '#c7b497',
      '#c8c0ad',
      '#b6977f',
      '#d5d0c8',
      '#c0bdb3',
      '#dcc8b5',
    ]
  let count = 0,
    fronts = 0
  for (const o of map.buildings) {
    if (custom.has(o.id) || SKIP.has(o.id) || o.id === 'w96769923' || o.t.building === 'roof') continue
    const { p, t } = o
    const [x0, z0, x1, z1] = bounds(p)
    const mx = (x0 + x1) / 2,
      mz = (z0 + z1) / 2
    const randomFn = random(Number(o.id.slice(1)) || 1221)
    const soviets = o.id === 'r1393157',
      real = heritage.heritageWays[o.id]
    const controls = heritage.heritageEdges[o.id] || []
    const size = Math.max(x1 - x0, z1 - z0),
      small = size < 13
    const floors = clamp(
      parseInt(t['building:levels']) || (small ? 1 : t.building === 'apartments' ? 5 : size > 42 ? 3 : 2),
      1,
      18,
    )
    const isRiver = o.id === 'w116713958'
    const bay = isRiver ? 3.48 : t.building === 'industrial' ? 4.12 : 2.66 + randomFn() * 1.34
    const frame = [0xc9c5b5, 0xe9e6dd, 0xbebaac, 0xe0ded8, 0xd7d3c8][Math.floor(randomFn() * 5)]
    const defaults = [
      isRiver ? '#bebeb5' : palette[Math.floor(randomFn() * palette.length)],
      parseFloat(t.height) || floors * 3.15 + 0.64,
    ]
    const [tint, h] = soviets ? ['#c8af8e', 21.52] : heritage.heritagePalette[real] || defaults
    const alt = p.map(([x, z]) => land.ground(x, z))
    const y = isRiver ? -0.21 : real ? (alt[controls[0][1]] + alt[controls[0][2]]) / 2 : land.ground(mx, mz)
    const top = y + h,
      bottom = Math.min(...alt) - 3.4
    const onMain = Math.abs(land.center(mz) - mx) < 80 && mz < 150 && mz > -475
    const near =
      isRiver ||
      onMain ||
      soviets ||
      Math.hypot(mx + 131, mz - 7) < 118 ||
      Math.hypot(mx + 468, mz + 519) < 158 ||
      Math.hypot(mx + 394, mz - 210) < 157
    // OSM addresses refer to entire structures. Dress only indexed, researched
    // elevations and leave other elevations as inferred contemporary fabric.
    const clad = new Set()
    if (soviets) {
      clad.add(14)
      addSoviets(p, y, h, scene, details, glazing)
    }
    if (real)
      for (const [id, i, j] of controls) {
        const [x, z] = p[i],
          [xx, zz] = p[j]
        const dx = xx - x,
          dz = zz - z,
          width = Math.hypot(dx, dz)
        const f = heritage.buildHeritage?.(id, width, h, tex, [alt[i] - y, alt[j] - y])
        if (!f) continue
        const dir = -Math.atan2(dz, dx),
          px = (x + xx) / 2,
          pz = (z + zz) / 2
        f.rotation.y = dir
        f.position.set(px - (0.085 * dz) / width, y, pz + (0.085 * dx) / width)
        f.name = 'ул. Ленина · ' + id
        scene.add(f)
        realFaces.push([f, p[i], p[j]])
        const curve = (j - i + p.length) % p.length <= p.length / 2
        let k = curve ? i : j
        while (k !== (curve ? j : i)) {
          clad.add(k)
          k = (k + 1) % p.length
        }
        fronts++
      }
    const red = t['building:material'] === 'brick' || (small && randomFn() > 0.72)
    const roof = t['roof:colour']?.match(/^#[a-fA-F0-9]{6}$/)
      ? t['roof:colour']
      : randomFn() > 0.4
        ? 0x727473
        : 0x5d6260
    roofs.shape(p, o.holes || [], top, roof)
    for (const ring of [p, ...(o.holes || [])]) {
      const area = ring.reduce((s, [x, z], i) => {
        const [u, v] = ring[(i + 1) % ring.length]
        return s + x * v - z * u
      }, 0)
      for (let k = 0; k < ring.length; k++) {
        const [x, z] = ring[k],
          [xx, zz] = ring[(k + 1) % ring.length]
        const dx = xx - x,
          dz = zz - z,
          len = Math.hypot(dx, dz)
        if (len < 0.04) continue
        const norm = area < 0 ? 1 : -1
        const nx = (-dz / len) * norm,
          nz = (dx / len) * norm,
          dir = -Math.atan2(dz, dx)
        const isFront = ring === p && clad.has(k)
        const relief = near && !isFront && len > 2.54 && !small && ring === p && h > 3.1
        const tiled = isFront || len < 2.1 || small || relief
        const face = tiled ? (red ? brick : plain) : walls
        const w = tiled ? len / 2 : Math.round(len / bay) / 8
        const rows = Math.max(1, real ? Math.round(h / 3.55) : floors)
        const f = tiled ? h / 2 : rows / 3
        const u = Math.floor(randomFn() * 8) / 8
        const yy = y + 0.36
        const nx0 = isFront ? -0.065 * nx : 0,
          nz0 = isFront ? -0.065 * nz : 0
        face.quad(
          [x + nx0, yy, z + nz0],
          [xx + nx0, yy, zz + nz0],
          [xx + nx0, top, zz + nz0],
          [x + nx0, top, z + nz0],
          [u, 0, u + w, 0, u + w, f, u, f],
          tiled && red ? 0xe0c6b7 : tint,
        )
        base.quad(
          [x, bottom, z],
          [xx, bottom, zz],
          [xx, yy + 0.005, zz],
          [x, yy + 0.005, z],
          [0, 0, len / 2, 0, len / 2, 2, 0, 2],
          soviets ? 0x5b5751 : isRiver ? 0xaa9e92 : 0x867a6d,
        )
        if (!near || isFront || len < 1.6) continue
        const box = (d, h, zoff, w, dy, dz, c) => {
          details.box(x + dx * d + nx * zoff, h, z + (zz - z) * d + nz * zoff, w, dy, dz, c, dir)
        }
        box(0.5, top - 0.24, 0.04, len + 0.24, 0.29, 0.45, 0xf1dfbf)
        box(0.5, top + 0.035, 0.08, len + 0.31, 0.12, 0.59, 0x787371)
        box(0.5, yy, 0.06, len, 0.135, 0.21, 0xc0ad99)
        if (len > 5.5)
          details.round(
            x + dx * 0.06 + nx * 0.107,
            y + h * 0.51,
            z + dz * 0.06 + nz * 0.107,
            0.055,
            h * 0.973,
            0x83796b,
          )
        if (relief)
          infills.elevate({
            x,
            z,
            dx,
            dz,
            dir,
            nx,
            nz,
            len,
            yy,
            top,
            t,
            rows,
            rng: randomFn,
            bay,
            frame,
            tint,
            isRiver,
          })
      }
    }
    if (near && size > 17) {
      details.box(p[0][0] * 0.8 + mx * 0.2, top + 0.46, p[0][1] * 0.8 + mz * 0.2, 0.75, 0.93, 0.84, 0x968474)
      details.box(p[0][0] * 0.8 + mx * 0.2, top + 0.95, p[0][1] * 0.8 + mz * 0.2, 0.93, 0.08, 0.92, 0x5a5554)
    }
    count++
  }
  const standard = (opts) =>
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.89, ...opts })
  const updateClusters = infills.put(scene, standard({ map: windowTex }))
  const shells = new T.Group()
  shells.name = 'Фоновая застройка'
  scene.add(shells)
  walls.put(shells, standard({ map: windowTex }))
  brick.put(shells, standard({ map: tex.brick, normalMap: tex.brickNormal, roughnessMap: tex.brickRough }))
  const plaster = standard({
    map: tex.wall,
    normalMap: tex.wallNormal,
    roughnessMap: tex.wallRough,
    normalScale: new T.Vector2(0.29, 0.29),
    color: new T.Color(1.88, 2.06, 2.28),
  })
  plain.put(shells, plaster)
  base.put(
    shells,
    standard({ map: tex.wall, normalMap: tex.wallNormal, normalScale: new T.Vector2(0.62, 0.62) }),
  )
  roofs.put(shells, standard({ roughness: 0.68, metalness: 0.18 }))
  view?.within(shells, [345, 418, 494], 46)
  const trim = new T.Group()
  trim.name = 'Цоколи, отливы и водостоки'
  scene.add(trim)
  details.put(trim, new T.MeshStandardMaterial({ roughness: 0.81 }))
  glazing.put(trim, new T.MeshStandardMaterial({ roughness: 0.21, metalness: 0.43 }))
  view?.within(trim, [72, 129, 213], 32)
  function update(x, z, quality, moving) {
    updateClusters(x, z, quality, moving)
    for (const [f, a, b] of realFaces) {
      const d = Math.sqrt(distance2(x, z, a, b))
      f.visible = d < 445
      if (f.visible) f.userData.update?.(d, quality, moving)
    }
  }
  return { count, fronts, update, ready: Promise.all(realFaces.map(([f]) => f.userData.ready)) }
}
