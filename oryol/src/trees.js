import * as THREE from 'three'

// The meshes, birch bark and twigs are generated here. Brown bark uses local
// CC0 PBR maps by Rob Tuytel (Poly Haven); see docs/trees.md for provenance.
const TAU = Math.PI * 2
const up = new THREE.Vector3(0, 1, 0)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const lerp = (a, b, t) => a + (b - a) * t
const direction = (angle) => new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle))

function randomSource(seed) {
  let state = (seed ^ 0x7d186925) >>> 0
  return (a = 0, b = 1) => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return lerp(a, b, (state >>> 0) / 4294967296)
  }
}

function texture(name, bytes, size, wrap = THREE.ClampToEdgeWrapping) {
  const map = new THREE.DataTexture(bytes, size, size)
  map.name = name
  map.wrapS = map.wrapT = wrap
  map.colorSpace = THREE.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.anisotropy = 2
  map.needsUpdate = true
  return map
}

// Periodic, domain-warped noise. Narrow cracks follow the length of the
// trunk; the lighter bark has transverse lenticels instead.
function bark(pale) {
  const size = 256
  const bytes = new Uint8Array(size * size * 4)
  const rand = randomSource(8237)
  const grid = Float32Array.from({ length: 256 * 256 }, () => rand(-1, 1))
  const sample = (x, y) => grid[(x & 255) + ((y & 255) << 8)]
  const noise = (x, y, w, h) => {
    x = (x + 1) * w
    y = (y + 1) * h
    const i = Math.floor(x),
      j = Math.floor(y)
    const tx = x - i,
      ty = y - j
    const a = i % w,
      b = j % h,
      c = (i + 1) % w,
      d = (j + 1) % h
    return lerp(lerp(sample(a, b), sample(c, b), tx), lerp(sample(a, d), sample(c, d), tx), ty)
  }
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i += 4) {
      const u = x / size,
        v = y / size
      const cloud = noise(u, v, 7, 9)
      const grain = rand(-1, 1)
      const warp = u + 0.027 * noise(u, v, 8, 4) + 0.008 * noise(u, v, 31, 13) + 0.003 * grain
      const furrow = noise(warp, v, 40, 8)
      const ridges = noise(warp, v, 114, 28)
      const value = pale
        ? 186 +
          25 * cloud +
          9 * ridges +
          10 * grain -
          133 * clamp(6 * (noise(u, v + 0.005 * cloud, 11, 120) - 0.51)) -
          68 * clamp(8 * (furrow - 0.67))
        : 103 +
          15 * cloud +
          17 * furrow +
          31 * ridges +
          17 * grain -
          36 * clamp(7 * (0.18 - Math.abs(furrow + 0.24 * ridges)))
      bytes[i] = clamp(value + 9, 14, 242)
      bytes[i + 1] = clamp(value + 3 * cloud + 1, 12, 240)
      bytes[i + 2] = clamp(value - 9, 10, 236)
      bytes[i + 3] = 255
    }
  }
  return texture(pale ? 'Birch bark' : 'Fissured bark', bytes, size, THREE.RepeatWrapping)
}

// Draw a tapered twig or a folded, pointed oval straight into the atlas.
// The two planes of a leaf have different values; its central vein catches light.
function foliage() {
  const tile = 512,
    size = 2 * tile
  const bytes = new Uint8Array(size * size * 4)
  const rand = randomSource(3289)
  // Give empty pixels a foliage colour to avoid black borders when mipmapped.
  for (let i = 0; i < bytes.length; i += 4) {
    bytes[i] = 70
    bytes[i + 1] = 97
    bytes[i + 2] = 52
  }
  for (let k = 0; k < 4; k++) {
    const ox = (k % 2) * tile,
      oy = (k >> 1) * tile
    function paint(x0, y0, x1, y1, width, brightness, isLeaf) {
      const dx = x1 - x0,
        dy = y1 - y0
      const length = Math.hypot(dx, dy)
      if (length < 0.5) return
      const nx = dx / length,
        ny = dy / length
      const left = Math.max(2, Math.floor(Math.min(x0, x1) - width - 1))
      const right = Math.min(tile - 2, Math.ceil(Math.max(x0, x1) + width + 1))
      const bottom = Math.max(2, Math.floor(Math.min(y0, y1) - width - 1))
      const top = Math.min(tile - 2, Math.ceil(Math.max(y0, y1) + width + 1))
      const yellow = rand(-9, 12)
      for (let y = bottom; y < top; y++) {
        for (let x = left; x < right; x++) {
          const t = ((x - x0) * nx + (y - y0) * ny) / length
          if (t <= 0 || t >= 1) continue
          const d = (x - x0) * ny - (y - y0) * nx
          const radius = width * (isLeaf ? 4 * t * (1 - t) : 1 - 0.63 * t)
          const coverage = clamp(radius + 0.5 - Math.abs(d))
          if (!coverage) continue
          const f =
            brightness * (isLeaf ? (d > 0 ? 1.09 : 0.86) + 0.13 * t + 0.18 * clamp(1 - 2 * Math.abs(d)) : 1)
          const i = ((y + oy) * size + x + ox) * 4
          bytes[i] = lerp(bytes[i], f * (isLeaf ? 76 + yellow : 88), coverage)
          bytes[i + 1] = lerp(bytes[i + 1], f * (isLeaf ? 107 : 75), coverage)
          bytes[i + 2] = lerp(bytes[i + 2], f * (isLeaf ? 54 - 0.5 * yellow : 53), coverage)
          bytes[i + 3] += (255 - bytes[i + 3]) * coverage
        }
      }
    }
    const stalk = (t) => 256 + (12 + k * 5) * Math.sin(t * (6 + k))
    const blades = []
    for (let n = 0; n < 16; n++) {
      const t = n / 16
      const x = stalk(t),
        y = 8 + 398 * t
      paint(x, y, stalk(t + 0.0625), y + 26, 3.8 - 3 * t, 1, false)
      const side = n % 2 ? 1 : -1
      const tipX = 256 + side * rand(132, 194) * Math.sqrt(1 - t * t)
      const tipY = y + rand(58, 124) * (1 - 0.52 * t)
      paint(x, y, tipX, tipY, 2.2 - t, rand(0.78, 1.18), false)
      for (let j = 0; j < 5; j++) {
        const q = 0.09 + 0.165 * j
        const u = lerp(x, tipX, q),
          v = lerp(y, tipY, q)
        const endX = clamp(u + side * rand(13, 61), 50, 462)
        const endY = clamp(v + (j % 2 ? -1 : 1) * rand(12, 63), 51, 462)
        paint(u, v, endX, endY, 1.25, 1.12, false)
        const light = rand(0.72, 1.28) + 0.18 * (t - 0.5)
        for (let b = 0; b < 15; b++) {
          const s = rand(0.08, 1.09)
          const bx = lerp(u, endX, s),
            by = lerp(v, endY, s)
          const angle = rand(-2.2, 2.2)
          const length = rand(12, 30)
          blades.push([
            bx,
            by,
            bx + length * Math.sin(angle),
            by + length * Math.cos(angle),
            length * rand(0.13, 0.33),
            light * rand(0.72, 1.32),
            true,
          ])
        }
      }
    }
    for (const leaf of blades) paint(...leaf)
  }
  return texture('Summer twigs, 2×2 atlas', bytes, size)
}

function surface() {
  const pos = [],
    norm = [],
    uv = [],
    rgb = [],
    index = []
  return {
    index,
    vertex(p, n, u, v, shade) {
      pos.push(p.x, p.y, p.z)
      norm.push(n.x, n.y, n.z)
      uv.push(u, v)
      if (typeof shade === 'number') rgb.push(shade, shade, shade)
      else rgb.push(shade.r, shade.g, shade.b)
      return pos.length / 3 - 1
    },
    geometry() {
      const g = new THREE.BufferGeometry()
      const attr = (data, n = 3) => new THREE.Float32BufferAttribute(data, n)
      g.setAttribute('position', attr(pos))
      g.setAttribute('normal', attr(norm))
      g.setAttribute('uv', attr(uv, 2))
      g.setAttribute('color', attr(rgb))
      g.setIndex(index)
      return g
    },
  }
}

// A continuous tapered sweep with transported frames (no seams at bends).
function stem(mesh, path, radii, sides, rand, root = false) {
  let right = direction(rand(0, TAU))
  let distance = rand(0, 1)
  const ribs = Array.from({ length: sides }, () => rand(-1, 1))
  const repeat = 1 / (TAU * radii[root ? 2 : 0])
  path.forEach((p, i) => {
    const prev = Math.max(0, i - 1),
      next = Math.min(path.length - 1, i + 1)
    const axis = path[next].clone().sub(path[prev])
    const slope = (radii[prev] - radii[next]) / axis.length()
    axis.normalize()
    right.addScaledVector(axis, -right.dot(axis)).normalize()
    const across = axis.clone().cross(right)
    distance += p.distanceTo(path[prev]) * repeat
    for (let j = 0; j <= sides; j++) {
      const a = (TAU * j) / sides
      const outward = right.clone().multiplyScalar(Math.cos(a)).addScaledVector(across, Math.sin(a))
      const rib = ribs[j % sides]
      const radius = radii[i] * (1 + rib * (root && i < 2 ? 0.26 : 0.068))
      const point = p.clone().addScaledVector(outward, radius)
      const normal = outward.addScaledVector(axis, slope).normalize()
      const ao = clamp(0.68 + 7 * p.y, 0.52, 1) * (1 - 0.32 * clamp(3 * (p.y - 0.22)))
      const b = mesh.vertex(point, normal, j / sides, distance, ao * (1 + 0.14 * rib))
      if (i && j) {
        const a = b - sides - 1
        mesh.index.push(a - 1, a, b - 1, a, b, b - 1)
      }
    }
  })
}

// Width of scaffold, first fork, stem radius, branch lift, leaf width.
const forms = [
  [0.185, 0.224, 0.018, 0.15, 0.235],
  [0.153, 0.255, 0.015, 0.18, 0.221],
  [0.206, 0.205, 0.021, 0.16, 0.251],
  [0.156, 0.238, 0.013, 0.15, 0.204], // birch
  [0.095, 0.198, 0.015, 0.21, 0.166], // poplar-like
  [0.118, 0.376, 0.012, 0.14, 0.195], // young
  [0.204, 0.382, 0.022, 0.13, 0.246], // raised, pollarded street lindens
  [0.182, 0.399, 0.021, 0.15, 0.234],
  [0.164, 0.341, 0.017, 0.179, 0.218],
  [0.218, 0.354, 0.025, 0.125, 0.235],
  [0.162, 0.408, 0.018, 0.147, 0.212],
]

function specimen(kind) {
  const [radius, clear, girth, lift, spread] = forms[kind]
  const rand = randomSource(61713 + 8843 * kind)
  const trunk = surface(),
    crown = surface(),
    shoots = []
  const detail = randomSource(91 + kind * 127)
  const isStreet = kind >= 6
  const top = isStreet ? 0.805 : 0.824
  const centerY = (clear + 1) * 0.5
  const bend = direction(rand(0, TAU)).multiplyScalar(rand(0.025, 0.097))
  const levels = [
    -0.013,
    0.016,
    0.072,
    clear,
    ...[0.18, 0.35, 0.54, 0.71, 0.86, 1].map((t) => lerp(clear, top, t)),
  ]
  const path = levels.map((y) => {
    const p = bend.clone().multiplyScalar(y * y)
    p.addScaledVector(direction(rand(0, TAU)), clamp(y * 4) * 0.011)
    p.y = y
    return p
  })
  stem(
    trunk,
    path,
    [1.58, 1.19, 1, 0.9, 0.76, 0.64, 0.48, 0.33, 0.18, 0.045].map((s) => girth * s),
    14,
    detail,
    true,
  )
  // Buttresses start inside the bole, disappearing into the soil before the
  // narrow tips. Each has a different angle and spread.
  for (let i = 0; i < 4; i++) {
    const r = direction((i * TAU) / 4 + detail(-0.5, 0.5)).multiplyScalar(girth)
    const a = r.clone().multiplyScalar(0.45).setY(0.056)
    const b = r.clone().multiplyScalar(1.34).setY(0.009)
    const c = r.clone().multiplyScalar(detail(2.2, 3.2)).setY(-0.016)
    stem(trunk, [a, b, c], [girth * 0.49, girth * 0.52, 0.0007], 5, detail)
  }

  function spray(base, angle, elevation, scale = 1) {
    const axis = direction(angle).addScaledVector(up, elevation).normalize()
    const right = direction(angle + Math.PI / 2).applyAxisAngle(axis, rand(-1.5, 1.5))
    const warp = axis.clone().cross(right)
    const w = spread * rand(0.84, 1.23) * scale
    const h = (kind === 4 ? 0.224 : spread) * rand(0.82, 1.13) * scale
    const tile = Math.floor(rand(0, 4))
    const flip = rand() < 0.5
    const tint = rand(0.76, 1.24)
    const twist = rand(-1, 1)
    const curve = Math.sign(twist) * 0.17 + twist * 0.13
    function point(u, v, depth) {
      const p = base
        .clone()
        .addScaledVector(axis, v * h)
        .addScaledVector(right, (u - 0.5) * w)
        .addScaledVector(warp, depth * w)
      const n = p
        .clone()
        .addScaledVector(up, -centerY)
        .normalize()
        .addScaledVector(axis, 0.34)
        .addScaledVector(up, 0.38)
        .normalize()
      const ao = clamp(0.57 + 0.39 * v + 0.48 * (p.y - centerY), 0.35, 1.16)
      return crown.vertex(p, n, ((tile % 2) + (flip ? 1 - u : u)) / 2, ((tile >> 1) + v) / 2, tint * ao)
    }
    const a = point(0, 0, 0),
      b = point(1, 0, 0)
    const c = point(1, 1, 0.2),
      d = point(0, 1, -0.2)
    const e = point(0.5, 0.5, curve)
    crown.index.push(a, b, e, b, c, e, c, d, e, d, a, e)
  }

  // Each scaffold has a leader, two side shoots and nine bent twig sprays.
  for (let i = 0; i < 9; i++) {
    const t = i / 8
    const angle = i * 2.39996 + rand(-0.24, 0.24)
    const baseY = lerp(clear, 0.691, t)
    const j = levels.findIndex((y) => y >= baseY)
    const base = path[j - 1].clone().lerp(path[j], (baseY - levels[j - 1]) / (levels[j] - levels[j - 1]))
    const out = direction(angle),
      across = direction(angle + Math.PI / 2)
    const reach = radius * rand(0.88, 1.1) * (1 - 0.36 * t ** 3)
    const rise = lerp(lift, 0.125, t) * rand(0.89, 1.1)
    const thick = girth * lerp(0.62, 0.28, t)
    const joint = (x, y, z) =>
      base
        .clone()
        .addScaledVector(out, x * reach)
        .addScaledVector(up, y * rise)
        .addScaledVector(across, z * reach)
    const low = joint(0.29, 0.45, rand(-0.17, 0.17))
    const high = joint(0.64, 0.69, rand(-0.22, 0.22))
    const tip = joint(1, 1, rand(-0.23, 0.23))
    stem(trunk, [base, low, high, tip], [thick, 0.73 * thick, 0.41 * thick, 0.001], 6, detail)
    for (let side = -1; side <= 1; side++) {
      let end = tip
      if (side) {
        end = joint(rand(0.53, 0.88), rand(0.83, 1.29), side * rand(0.43, 0.73))
        stem(trunk, [side < 0 ? low : high, end], [0.41 * thick, 0.0008], 5, detail)
      }
      const azimuth = angle + side * 0.97
      const axis = direction(azimuth).addScaledVector(up, detail(-0.42, 1.5)).normalize()
      const across = axis.clone().cross(up).normalize().applyAxisAngle(axis, detail(-1, 1))
      const shoot = new THREE.Matrix4().makeBasis(across, axis, across.clone().cross(axis))
      shoot.scale(new THREE.Vector3(spread, spread, spread).multiplyScalar(detail(0.71, 1.09)))
      shoots.push(shoot.setPosition(end))
      const upright = kind === 4 || kind === 5
      spray(end, azimuth + rand(-0.6, 0.6), rand(1.38, 4.4))
      spray(end, azimuth + rand(-0.84, 0.84), rand(-0.24, 0.93) + (upright ? 1.18 : 0), 0.93)
      const droop = kind === 3 ? -0.84 : upright ? 0.58 : -0.32
      spray(end, azimuth + rand(1.57, 4.71), rand(droop, 0.83), 0.96)
    }
    if (i < 4) spray(high, angle + rand(-1.8, 1.8), rand(0.5, 2.8))
  }
  for (let i = 0; i < 5; i++) spray(path.at(-1), (i * TAU) / 5, rand(0.69, 3.9), 0.91)
  const wood = trunk.geometry(),
    leaves = crown.geometry()
  leaves.computeBoundingBox()
  const heightScale = 1.015 / leaves.boundingBox.max.y
  wood.scale(1, heightScale, 1)
  leaves.scale(1, heightScale, 1)
  for (const shoot of shoots) shoot.elements[13] *= heightScale
  return { wood, leaves, shoots }
}

function woodMaterial(map, whitewash) {
  const mat = new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.011, vertexColors: true })
  mat.name = whitewash ? 'Whitewashed street trunks' : map.name
  if (whitewash) mat.defines.ORYOL_LIME = 1
  // Shift every bark channel together: knots and crevices vary by tree but
  // stay registered with the normal, roughness and occlusion maps.
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec4 vStem;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
       vec2 barkPhase = fract(mat2(.37471, .98233, .23789, .64391) * instanceMatrix[3].xz);
       vMapUv += barkPhase;
       #ifdef USE_BUMPMAP
         vBumpMapUv += barkPhase;
       #endif
       #ifdef USE_NORMALMAP
         vNormalMapUv += barkPhase;
       #endif
       #ifdef USE_AOMAP
         vAoMapUv += barkPhase;
       #endif
       #ifdef USE_ROUGHNESSMAP
         vRoughnessMapUv += barkPhase;
       #endif
       float height = (instanceMatrix * vec4(position, 0.)).y;
       float edge = 1.0 + .42 * barkPhase.x + .042 * sin(vMapUv.x * 12.56637);
       vStem = vec4(height, edge, barkPhase.xy);`,
      )
    shader.fragmentShader =
      'varying vec4 vStem;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
       diffuseColor.rgb *= .82 + .34 * vStem.w;
       if (vStem.x < 1.65) {
         float grain = diffuseColor.r;
         float stain = texture2D(map, vMapUv * vec2(2.2, 1.37) + vStem.zw).r;
         float soil = smoothstep(.0, .33 + .14 * vStem.w, vStem.x + .42 * stain);
         diffuseColor.rgb *= mix(vec3(.47,.46,.39), vec3(1.), soil);
         #ifdef ORYOL_LIME
           float brush = .016 * sin(97. * vMapUv.x + 5.2 * vMapUv.y);
           float cut = vStem.x - vStem.y + brush + .083 * (stain - grain);
           float paint = 1. - smoothstep(-.007,.03,cut);
           float fresh = smoothstep(.03,.16,grain + .22 * stain + .085 * vStem.w);
           float weather = (.51 + .49 * soil) * (.56 + .44 * vStem.w);
           vec3 lime = mix(vec3(.72,.64,.50),vec3(.99,.97,.94),fresh);
           lime *= (.41 + grain + .21 * stain) * weather;
           diffuseColor.rgb = mix(diffuseColor.rgb, lime, paint * (.46 + .54 * fresh));
         #endif
       }`,
      )
  }
  return mat
}

// Keep the procedural texture visible while loading or if a local image is
// missing. Replace all three maps at once, never with an incomplete material.
async function loadBark(materials) {
  if (!materials.length || typeof document === 'undefined') return false
  const loader = new THREE.TextureLoader()
  const maps = await Promise.allSettled(
    ['diff', 'nor_gl', 'arm'].map((channel) =>
      loader.loadAsync('./trees/bark_brown_01_' + channel + '_1k.jpg'),
    ),
  )
  if (maps.some((m) => m.status === 'rejected')) {
    for (const m of maps) m.value?.dispose()
    return false
  }
  const [albedo, normal, arm] = maps.map((m) => m.value)
  for (const tex of [albedo, normal, arm]) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.anisotropy = 4
  }
  albedo.colorSpace = THREE.SRGBColorSpace
  const original = materials[0].map
  for (const mat of materials) {
    mat.map = albedo
    mat.bumpMap = null
    mat.normalMap = normal
    mat.normalScale.set(0.78, 0.78)
    mat.roughnessMap = mat.aoMap = arm
    mat.aoMapIntensity = 0.74
    mat.color.setRGB(0.5, 0.67, 1.08)
    mat.needsUpdate = true
  }
  original.dispose()
  return true
}

// One detailed shoot repeated only on nearby trees. Its raised central ribs,
// folded blades and tapering petioles break up the edges of the alpha sprays.
function fineShoot() {
  const geo = surface()
  const rand = randomSource(6843)
  const wood = new THREE.Color(0x655235)
  function twig(a, b, radius) {
    const axis = b.clone().sub(a).normalize()
    const side = axis
      .clone()
      .cross(new THREE.Vector3(1, 0.16, 0))
      .normalize()
    const n = side.clone().cross(axis)
    for (let k = 0; k < 4; k++) {
      const d = side
        .clone()
        .multiplyScalar(Math.cos((k * TAU) / 3))
        .addScaledVector(n, Math.sin((k * TAU) / 3))
      const start = geo.vertex(a.clone().addScaledVector(d, radius), d, 0, 0, wood)
      geo.vertex(b.clone().addScaledVector(d, radius * 0.32), d, 0, 0, wood)
      if (k) geo.index.push(start - 2, start, start + 1, start - 2, start + 1, start - 1)
    }
  }
  const top = new THREE.Vector3(0.025, 0.86, -0.079)
  twig(new THREE.Vector3(), top, 0.006)
  for (let i = 0; i < 9; i++) {
    const az = 2.4 * i
    const root = top.clone().multiplyScalar(0.08 + 0.105 * i)
    const end = root.clone().addScaledVector(direction(az), rand(0.21, 0.46) * (1 - 0.038 * i))
    end.y += rand(0.07, 0.27)
    twig(root, end, 0.0028)
    for (let k = 0; k < 7; k++) {
      const base = root.clone().lerp(end, 0.13 + 0.145 * k)
      const angle = az + (k % 2 ? -1 : 1) * rand(0.32, 1.46)
      const axis = direction(angle).addScaledVector(up, rand(-0.8, 0.88)).normalize()
      const edge = direction(angle + Math.PI / 2).applyAxisAngle(axis, rand(-1.07, 1.07))
      const normal = edge.clone().cross(axis)
      const size = rand(0.028, 0.077)
      const tint = new THREE.Color(0x5c7738).multiplyScalar(rand(0.51, 1.34))
      const middle = base.clone().addScaledVector(axis, size * 0.5)
      const a = geo.vertex(base, normal, 0, 0, tint)
      geo.vertex(
        middle.clone().addScaledVector(edge, -size * 0.31),
        normal.clone().addScaledVector(edge, -0.52).normalize(),
        0,
        0,
        tint,
      )
      geo.vertex(
        middle.clone().addScaledVector(normal, size * 0.107),
        normal,
        0,
        0,
        tint.clone().multiplyScalar(1.24),
      )
      geo.vertex(
        middle.clone().addScaledVector(edge, size * 0.31),
        normal.clone().addScaledVector(edge, 0.52).normalize(),
        0,
        0,
        tint,
      )
      geo.vertex(
        base
          .clone()
          .addScaledVector(axis, size)
          .addScaledVector(up, -size * 0.15),
        normal,
        0,
        0,
        tint,
      )
      geo.index.push(a, a + 2, a + 1, a, a + 3, a + 2, a + 1, a + 2, a + 4, a + 2, a + 3, a + 4)
    }
  }
  return geo.geometry()
}

function attachCulling(group, records, meshes) {
  const limit = 10
  const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, vertexColors: true, roughness: 0.77 })
  const fine = new THREE.InstancedMesh(fineShoot(), mat, 27 * limit)
  fine.name = 'Close foliage'
  fine.visible = false
  fine.count = 0
  fine.receiveShadow = true
  fine.setColorAt(0, new THREE.Color())
  group.add(fine)
  const dynamic = [...meshes, fine]
  for (const mesh of dynamic) {
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.instanceColor?.setUsage(THREE.DynamicDrawUsage)
  }
  let lastX = Infinity,
    lastZ = Infinity,
    lastQuality
  const temp = new THREE.Matrix4(),
    scale = new THREE.Vector3()
  group.userData.update = ({ x, z }, quality) => {
    const budget = quality === 'low' ? 140 : 300
    if (lastQuality === quality && (x - lastX) ** 2 + (z - lastZ) ** 2 < 1) return
    lastQuality = quality
    lastX = x
    lastZ = z
    const candidates = []
    for (const item of records) {
      item.distance = (x - item.x) ** 2 + (z - item.z) ** 2
      if (item.distance < 240 * 240) candidates.push(item)
    }
    candidates.sort((a, b) => a.distance - b.distance)
    for (const mesh of meshes) mesh.count = 0
    fine.count = 0
    for (let i = 0; i < Math.min(candidates.length, budget); i++) {
      const { stemBatch, leafBatch, matrix, tint, distance, shoots } = candidates[i]
      stemBatch.setMatrixAt(stemBatch.count++, matrix)
      leafBatch.setColorAt(leafBatch.count, tint)
      leafBatch.setMatrixAt(leafBatch.count++, matrix)
      if (i >= limit || distance >= 23 * 23 || quality === 'low') continue
      scale.setScalar(clamp((23 - Math.sqrt(distance)) / 9, 0.01, 1))
      for (const shoot of shoots) {
        fine.setMatrixAt(fine.count, temp.multiplyMatrices(matrix, shoot).scale(scale))
        fine.setColorAt(fine.count++, tint)
      }
    }
    for (const mesh of dynamic) {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) continue
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.computeBoundingSphere()
    }
  }
}

function leafMaterial() {
  const mat = new THREE.MeshLambertMaterial({
    map: foliage(),
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    vertexColors: true,
  })
  mat.name = 'Summer foliage'
  // Normals describe the volume of the crown rather than card faces. The
  // back of a twig must retain the same shading when the camera crosses it.
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;',
    )
  }
  return mat
}

/** Placements are [east, ground, south, height, seed, optional 'linden'], in metres. */
export function buildTrees(positions) {
  const group = new THREE.Group()
  group.name = 'Oryol · summer trees'
  if (!positions.length) {
    group.userData.update = () => {}
    group.userData.ready = Promise.resolve(false)
    return group
  }
  const records = []
  const batches = forms.map(() => [])
  for (const [x, y, z, height, seed, species] of positions) {
    const rand = randomSource(Math.imul(seed | 0, 0x9e3779b1))
    const kind =
      species === 'linden' ? Math.floor(rand(6, forms.length)) : height < 7.6 ? 5 : Math.floor(rand(0, 5))
    const width = height * rand(0.89, 1.09)
    const matrix = new THREE.Matrix4().makeRotationFromEuler(
      new THREE.Euler(rand(-0.047, 0.047), rand(0, TAU), rand(-0.043, 0.043), 'YXZ'),
    )
    matrix.scale(new THREE.Vector3(width, height, width * rand(0.85, 1.09)))
    matrix.setPosition(x, y, z)
    const tint = new THREE.Color(rand(0.81, 1.14), rand(0.85, 1.1), rand(0.8, 1.2))
    if (kind === 3) tint.multiplyScalar(1.17)
    batches[kind].push({ matrix, tint, x, z })
  }
  const leaf = leafMaterial()
  const materials = new Map()
  let dark
  batches.forEach((entries, kind) => {
    if (!entries.length) return
    const key = kind === 3 ? 'birch' : kind >= 6 ? 'linden' : 'dark'
    if (!materials.has(key)) {
      const map = kind === 3 ? bark(true) : (dark ??= bark(false))
      materials.set(key, woodMaterial(map, kind >= 6))
    }
    const { wood, leaves, shoots } = specimen(kind)
    const stemBatch = new THREE.InstancedMesh(wood, materials.get(key), entries.length)
    const leafBatch = new THREE.InstancedMesh(leaves, leaf, entries.length)
    entries.forEach(({ matrix, tint, x, z }, i) => {
      records.push({ matrix, tint, x, z, stemBatch, leafBatch, shoots })
      stemBatch.setMatrixAt(i, matrix)
      leafBatch.setMatrixAt(i, matrix)
      leafBatch.setColorAt(i, tint)
    })
    for (const mesh of [stemBatch, leafBatch]) {
      mesh.name = mesh.material.name + ' · ' + kind
      mesh.castShadow = mesh.receiveShadow = true
      mesh.computeBoundingSphere()
      group.add(mesh)
    }
  })
  group.userData.ready = loadBark([materials.get('dark'), materials.get('linden')].filter(Boolean))
  attachCulling(group, records, group.children.slice())
  return group
}
