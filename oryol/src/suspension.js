// Юбилейный мост (Орёл), before the 2026 works. Model coordinates in metres:
// deck at y=0, centre at origin, +Z from Детский парк to Богоявленская площадь.
// Reference views and limits of the reconstruction: docs/suspension.md.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const sides = [-1, 1]
const up = new T.Vector3(0, 1, 0)
const vector = (x, y, z) => new T.Vector3(x, y, z)
const tau = Math.PI * 2

function seeded(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

// One indexed mesh per material, with the original vertex normals retained at
// bevels. Project in metres so a long girder and a bolt share the same grain.
class Batch {
  constructor(name, material, repeat = 1, level = 3) {
    this.name = name
    this.material = material
    this.repeat = repeat
    this.level = level
    this.p = []
    this.n = []
    this.tex = []
    this.rgb = []
    this.idx = []
    this.boxShape = new T.BoxGeometry()
    this.rodShapes = new Map()
    this.rounded = new Map()
    this.ball = level === 3 ? new T.SphereGeometry(1, 10, 7) : new T.OctahedronGeometry()
  }

  append(g, pos, sx, sy, sz, color, q, planar) {
    const { position, normal, uv } = g.attributes
    const base = this.p.length / 3
    const v = vector(),
      n = vector()
    const c = new T.Color(color)
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i)
      v.set(v.x * sx, v.y * sy, v.z * sz)
      n.fromBufferAttribute(normal, i)
      n.set(n.x / sx, n.y / sy, n.z / sz).normalize()
      if (q) {
        v.applyQuaternion(q)
        n.applyQuaternion(q)
      }
      v.add(pos)
      this.p.push(v.x, v.y, v.z)
      this.n.push(n.x, n.y, n.z)
      this.rgb.push(c.r, c.g, c.b)
      if (planar) {
        const axis =
          planar === 'grid'
            ? Math.abs(n.x) > 0.7
              ? 0
              : Math.abs(n.y) > 0.7
                ? 1
                : 2
            : Math.floor((i * 3) / position.count)
        this.tex.push((axis === 0 ? v.z : v.x) / this.repeat, (axis === 1 ? -v.z : v.y) / this.repeat)
      } else {
        this.tex.push(
          (uv.getX(i) * tau * sx + pos.x + uv.getY(i) * sy * 0.131) / this.repeat,
          (uv.getY(i) * sy + pos.z) / this.repeat,
        )
      }
    }
    const idx = g.index?.array
    if (idx) for (let i = 0; i < idx.length; i++) {
      // Omit the two completely buried Y caps on rectangular balusters.
      if (planar === 'embedded' && i >= 12 && i < 24) continue
      this.idx.push(base + idx[i])
    }
    else for (let i = 0; i < position.count; i++) this.idx.push(base + i)
  }

  box(x, y, z, w, h, d, color, bevel = 0) {
    const p = vector(x, y, z)
    if (!bevel || this.level < 3) return this.append(this.boxShape, p, w, h, d, color, null, true)
    const key = [w, h, d, bevel].join('/')
    if (!this.rounded.has(key)) this.rounded.set(key, new RoundedBoxGeometry(w, h, d, 1, bevel))
    this.append(this.rounded.get(key), p, 1, 1, 1, color, null, true)
  }

  rod(a, b, r, color, steps = 10) {
    const dir = b.clone().sub(a)
    const length = dir.length()
    const q = new T.Quaternion().setFromUnitVectors(up, dir.normalize())
    if (this.level < 3) steps = Math.min(steps, r >= 0.05 ? [4,8,12][this.level] : [3,3,6][this.level])
    const open = this.level < 3 && (length > .09 || r <= .014)
    const key = open ? -steps : steps
    if (!this.rodShapes.has(key)) this.rodShapes.set(key, new T.CylinderGeometry(1, 1, 1, steps, 1, open))
    this.append(this.rodShapes.get(key), a.clone().lerp(b, 0.5), r, length, r, color, q, false)
  }

  // Sun bleaching and rubbing follow the upper arc. Keep the narrow darker
  // stripe under the grip; it is sheltered both from sun and from hands.
  handrail(x, length, color) {
    const steps = [4,8,12,20][this.level], sections = [1,4,26,26][this.level]
    const sleeve = new T.CylinderGeometry(1,1,1,steps,sections)
    const q = new T.Quaternion().setFromUnitVectors(up,vector(0,0,1))
    const first = this.p.length
    this.append(sleeve,vector(x,1.091,0),.052,length,.052,color,q,false)
    const paint = new T.Color(color), washed = new T.Color(0xd8a09d)
    const tone = new T.Color()
    for (let k=first;k<this.p.length;k+=3) {
      const top = Math.max(0,this.n[k+1])
      const z = this.p[k+2]
      const wear = .28 + .11*Math.sin(1.37*z+x) + .09*Math.cos(3.43*z-x)
      tone.copy(paint).lerp(washed,wear*top).multiplyScalar(.92+.17*this.n[k+1])
      this.rgb[k]=tone.r
      this.rgb[k+1]=tone.g
      this.rgb[k+2]=tone.b
    }
  }

  globe(x, y, z, r, color) {
    this.append(this.ball, vector(x, y, z), r, r * 1.17, r, color, null, false)
  }

  // The tips sit inside the horizontal rails. No end caps are needed.
  // Three planes keep the profile visible even looking along the bridge.
  picket(x, z, color) {
    const n = this.level >= 2 ? 4 : 3
    const first = this.p.length / 3
    for (let k = 0; k < n; k++) {
      const a = (k + .5) * tau / n
      const nx = Math.cos(a), nz = Math.sin(a)
      const r = n === 3 ? .019 : .01965
      for (const y of [.154,.994]) {
        this.p.push(x + r * nx, y, z + r * nz)
        this.n.push(nx,0,nz)
        this.tex.push((z+.033*k)/this.repeat, y/this.repeat)
        const tint = y > .5 ? 1.05 : .713
        this.rgb.push(color.r*tint,color.g*tint,color.b*tint)
      }
      const i = first + k*2, j = first + ((k+1)%n)*2
      this.idx.push(i,i+1,j,j,i+1,j+1)
    }
  }

  // Two continuous strips raised above the cable. Unlike chains of short
  // cylinders, their vertices are shared and there are no hidden end caps.
  strand(a, b) {
    const axis = b.clone().sub(a),
      radial = vector(1, 0, 0)
    const cross = axis.clone().normalize().cross(radial)
    const steps = 8 * Math.ceil(axis.length() / (this.level === 3 ? 0.286 : 0.66))
    const c = new T.Color(0x73655e)
    for (let i = 0; i <= steps; ++i) {
      const base = this.p.length / 3,
        center = a.clone().addScaledVector(axis, i / steps)
      for (let j = -1; j <= 1; ++j) {
        const angle = (i * tau) / 8 + j * 0.14,
          r = j ? 0.0367 : 0.042
        const v = center
          .clone()
          .addScaledVector(radial, r * Math.cos(angle))
          .addScaledVector(cross, r * Math.sin(angle))
        const n = radial
          .clone()
          .multiplyScalar(Math.cos(angle + j * 0.54))
          .addScaledVector(cross, Math.sin(angle + j * 0.54))
        this.p.push(v.x, v.y, v.z)
        this.n.push(n.x, n.y, n.z)
        this.tex.push(j * 0.008, i * 0.035)
        this.rgb.push(c.r, c.g, c.b)
      }
      if (i) for (let k = base - 3; k < base - 1; ++k) this.idx.push(k, k + 1, k + 3, k + 3, k + 1, k + 4)
    }
  }

  finish(group, shadows = true) {
    const g = new T.BufferGeometry()
    for (const [k, data, size] of [
      ['position', this.p, 3],
      ['normal', this.n, 3],
      ['color', this.rgb, 3],
      ['uv', this.tex, 2],
    ]) {
      g.setAttribute(k, new T.Float32BufferAttribute(data, size))
    }
    g.setIndex(this.idx)
    g.computeBoundingSphere()
    const mesh = new T.Mesh(g, this.material)
    mesh.name = this.name
    mesh.castShadow = shadows
    mesh.receiveShadow = shadows
    group.add(mesh)
  }
}

// Unevenly faded paint and runoff. These colours live on the masonry, not
// in the tiling grain, so that each contact print occurs just once, directly
// below a fastening. Closely-spaced samples also round the four exposed arrises.
function portalSkin(batch, x, y, z, w, h, d, colour, beam, seed) {
  if (!batch.level) return batch.box(x,y,z,w,h,d,colour)
  const rand = seeded(seed),
    pitch = [0,.49,.147,.039][batch.level]
  const steps = v => Math.max(2,Math.ceil(v/pitch))
  const g = new T.BoxGeometry(w, h, d, steps(w), steps(h), steps(d))
  const start = batch.rgb.length
  const pos = g.attributes.position,
    nor = g.attributes.normal
  const face = vector(), point = vector(),
    n = vector(),
    core = vector(w / 2 - 0.021, h / 2 - 0.021, d / 2 - 0.021)
  const low = core.clone().negate(),
    c = new T.Color(colour)
  const tones = []
  const grey = new T.Color(0x736b65),
    fade = new T.Color(0xe4d8c6)
  const stain = new T.Color(0x895032),
    dust = new T.Color(0xb7ab9e)
  const wave = rand() * tau,
    p = rand() * tau
  const mask = (u, v) => Math.exp(-u * u - v * v)
  for (let i = 0; i < pos.count; i++) {
    point.fromBufferAttribute(pos, i)
    n.copy(point).clamp(low, core)
    point.sub(n).normalize()
    // At coarse resolutions a rounded edge must not shade the entire pillar
    // like a cylinder. Preserve its planar normal and original UV direction.
    face.fromBufferAttribute(nor,i).lerp(point,[0,.05,.22,1][batch.level]).normalize()
    nor.setXYZ(i, face.x,face.y,face.z)
    point.multiplyScalar(0.021).add(n)
    pos.setXYZ(i, point.x, point.y, point.z)
    const dx = Math.abs(point.x),
      dz = Math.abs(point.z),
      dy = point.y + y
    const t = point.x + point.z * 0.81
    const noise = rand(),
      drips = 0.5 + 0.23 * Math.sin(t * 46 + p) + 0.26 * Math.sin(t * 133 + wave)
    const mottled = 0.45 + 0.21 * Math.sin(t * 12 + dy * 5 + wave) + 0.23 * Math.cos(t * 18 - dy * 7.4 + p)
    const base = beam ? 0 : Math.exp(-Math.max(0, dy) * 2.6)
    const top = Math.max(0, h / 2 - point.y)
    const runoff = Math.exp(-top / (0.039 + 0.21 * drips)) * (0.36 + drips * 0.6)
    let occlusion = 0,
      rust = 0
    if (beam) {
      const joint = Math.abs(dx - 0.63)
      occlusion =
        0.55 * Math.exp(-joint * 13) +
        0.52 * Math.exp(-(w / 2 - dx) * 11) +
        0.36 * Math.exp(-(h / 2 + point.y) * 33)
      rust = 0.58 * mask(joint / 0.076, (dy - 6.12) / 0.29)
    } else {
      const outer = dz > 0.27
      const bracket = mask(dx / 0.142, (dy - 4.64) / 0.173)
      const plate = mask(point.z / 0.163, (dy - 1.11) / 0.155)
      const lintel = mask((dx - 0.18) / 0.12, (dy - 6.06) / 0.32)
      const band = Math.min(
        Math.abs(0.77 - dy),
        Math.abs(4.28 - dy),
        Math.abs(5.51 - dy),
        Math.abs(6.035 - dy),
      )
      const inner = point.x * x < 0 && dx > 0.155
      occlusion =
        (outer ? bracket * 0.78 : 0) +
        (inner ? 0.66 * plate + 0.61 * lintel : 0) +
        0.28 * Math.exp(-band * 30) +
        0.22 * base
      rust = inner
        ? 0.79 * mask(point.z / 0.13, (dy - 0.98) / 0.25)
        : 0.56 * mask((dx - 0.088) / 0.043, (dy - 4.42) / 0.24)
    }
    const edge = w / 2 - dx + d / 2 - dz
    const worn = mottled * 0.5 + noise * 0.42 + base * 0.34 + Math.exp(-edge * 39) * 0.28
    const tone = c
      .clone()
      .lerp(fade, mottled * 0.58)
      .lerp(dust, Math.min(0.94, base * 0.71))
    if (worn > 0.78) tone.lerp(grey, Math.min(0.82, (worn - 0.78) * 3.1))
    tone.lerp(stain, Math.min(0.84, rust * (0.43 + 0.64 * noise)))
    tone.multiplyScalar(
      (0.89 + 0.18 * noise + 0.08 * Math.sin(13 * t + dy * 1.72 + p)) *
        (1 - 0.64 * runoff) *
        Math.max(0.32, 1 - occlusion),
    )
    tones.push(tone.r, tone.g, tone.b)
  }
  batch.append(g, vector(x, y, z), 1, 1, 1, colour, null, 'grid')
  for (let i = 0; i < tones.length; i++) batch.rgb[start + i] = tones[i]
}

// Six-sided chips around old tape marks and a few fine, forked lines in the
// coat. The fragments have no text or image from the reference photographs.
function scuffs(batch, x, z, face, seed) {
  const rand = seeded(seed)
  function fleck(u, y, w, h, angle, colour) {
    const k = batch.p.length / 3,
      c = new T.Color(colour)
    const a = Math.cos(angle),
      b = Math.sin(angle)
    for (let i = 0; i < 6; i++) {
      const t = (face * i * tau) / 6,
        r = 0.57 + 0.44 * rand()
      const ox = Math.cos(t) * r * w,
        oy = Math.sin(t) * r * h
      const px = x + u + ox * a - oy * b,
        py = y + ox * b + oy * a
      batch.p.push(px, py, z + face * (0.3092 + 0.00034 * rand()))
      batch.n.push(0, 0, face)
      batch.tex.push(px, py)
      batch.rgb.push(c.r, c.g, c.b)
    }
    for (let i = 1; i < 5; i++) batch.idx.push(k, k + i, k + i + 1)
  }
  const chips = [0,5,44,80][batch.level]
  for (let i = 0; i < chips; i++) {
    const u = rand() * 0.332 - 0.166,
      y = rand() < 0.52 ? 1 + rand() * 1.14 : 0.024 + rand() * 5.93
    const r = 0.002 + rand() ** 3 * 0.021
    fleck(u, y, r, r * (0.5 + rand()), rand() * tau, [0x948677, 0x806446, 0xe6d6c6, 0xc0ad8e][i % 4])
  }
  const ox = (rand() - 0.5) * 0.177,
    oy = 1.48 + rand() * 0.34
  const scraps = [0,5,13,19][batch.level]
  for (let i = 0; i < scraps; ++i) {
    const u = ox + rand() * 0.083 - 0.041,
      y = oy + rand() * 0.12 - 0.06
    fleck(
      u,
      y,
      0.009 + rand() * 0.029,
      0.008 + rand() * 0.022,
      rand() * tau,
      i % 4 === 0 ? 0xa58460 : i % 5 ? 0xe9e5d9 : 0x79675a,
    )
  }
  for (let line = 0; batch.level >= 2 && line < 3; line++) {
    let u = -0.182,
      y = [0.85, 2.1, 5.23][line] + 0.46 * rand()
    for (let i = 0; i < 11; ++i) {
      const v = 0.029 * rand(),
        lift = (rand() - 0.48) * 0.024
      fleck(u + v / 2, y + lift / 2, 0.83 * Math.hypot(v, lift), 0.0026, Math.atan2(lift, v), 0x6a5646)
      u += v
      y += lift
    }
  }
}

// Paint chips and powdery zinc spots on the steel. Height, albedo and
// roughness share a seamless random field; no reference photograph is used.
function enamel(masonry = false) {
  const size = 256,
    rand = seeded(181023082)
  const height = new Float32Array(size * size)
  const color = new Uint8ClampedArray(size * size * 4)
  const normal = new Uint8ClampedArray(size * size * 4)
  const rough = new Uint8ClampedArray(size * size * 4)
  const grids = [6, 32, 96].map((n) => {
    const values = Float32Array.from({ length: n * n }, rand)
    return (u, v) => {
      const x = (u * n) / size,
        y = (v * n) / size
      const i = x | 0,
        j = y | 0,
        a = x - i,
        b = y - j
      const get = (s, t) => values[(s % n) + n * (t % n)]
      return (
        (get(i, j) * (1 - a) + get(i + 1, j) * a) * (1 - b) +
        (get(i, j + 1) * (1 - a) + get(i + 1, j + 1) * a) * b
      )
    }
  })
  for (let j = 0; j < size; ++j)
    for (let i = 0; i < size; ++i) {
      const k = j * size + i,
        cloud = grids[0](i, j),
        spot = grids[1](i, j),
        pit = grids[2](i, j)
      const grain = rand() - 0.5
      const wear = spot * 0.5 + pit * 0.34 + cloud * 0.16 + grain * 0.14
      const bare = wear > .756
      const rubbed = !masonry && !bare && (wear > .727 || pit < .195 && cloud > .75)
      const light = masonry
        ? 182 + 33 * cloud + 26 * spot + 17 * pit + grain * 45
        : 198 + 24 * cloud + 19 * spot + 15 * pit + grain * 22
      color.set(
        bare
          ? masonry
            ? [158, 150, 138, 255]
            : [155 + grain * 35, 108 + grain * 32, 78 + grain * 28, 255]
          : rubbed ? [244,244,238,255] : [light, light + 1, light + 3, 255],
        k * 4,
      )
      height[k] = grain * (masonry ? 0.18 : 0.085) + pit * 0.115 + spot * 0.11 - (bare ? 0.33 : rubbed ? .085 : 0)
      rough.set([255, masonry || bare ? 238 : rubbed ? 99 : 134 + cloud * 51 + 28 * grain, 255, 255], k * 4)
    }
  const at = (u, v) => height[((u + size) % size) + size * ((v + size) % size)]
  for (let j = 0; j < size; ++j)
    for (let i = 0; i < size; ++i) {
      const n = vector(at(i - 1, j) - at(i + 1, j), at(i, j - 1) - at(i, j + 1), 1).normalize()
      normal.set([128 + 127 * n.x, 128 + 127 * n.y, 128 + 127 * n.z, 255], (i + j * size) * 4)
    }
  function map(data, srgb = false) {
    const tx = new T.DataTexture(new Uint8Array(data.buffer), size, size)
    tx.wrapS = tx.wrapT = T.RepeatWrapping
    tx.anisotropy = 4
    tx.generateMipmaps = true
    tx.minFilter = T.LinearMipmapLinearFilter
    tx.magFilter = T.LinearFilter
    if (srgb) tx.colorSpace = T.SRGBColorSpace
    tx.needsUpdate = true
    return tx
  }
  return new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: masonry ? 0.01 : 0.36,
    roughness: 0.92,
    map: map(color, true),
    normalMap: map(normal),
    roughnessMap: map(rough),
  })
}

// Low-frequency irradiance from the two strings and the lamps over the
// approaches. A second UV set keeps light fixed in deck space rather than
// repeating with asphalt seams, without point lights affecting the whole town.
function deckLight(length, tower, offset) {
  const width = 48,
    height = 256,
    data = new Uint8ClampedArray(width * height * 4)
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const z = ((j + 0.5) / height - 0.5) * (length + 6) - offset
      const x = (2 * (i + 0.5)) / width - 1
      const arch = Math.exp(-((Math.abs(z) - tower - 1.6) ** 2) / 14)
      const spill = 1 / (1 + (Math.abs(z) / tower) ** 12)
      const value = (0.07 + 0.37 * spill + 0.55 * arch) * (1 - 0.53 * x * x)
      data.set([245 * value, 175 * value, 103 * value, 255], 4 * (j * width + i))
    }
  const tx = new T.DataTexture(new Uint8Array(data.buffer), width, height)
  tx.channel = 1
  tx.minFilter = tx.magFilter = T.LinearFilter
  tx.needsUpdate = true
  return tx
}

// Original screen-printed views: the two frames are real, the artwork is new.
function poster(east) {
  const w = 768,
    h = 512
  const canvas =
    typeof document !== 'undefined'
      ? document.createElement('canvas')
      : typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(w, h)
        : null
  if (!canvas) return null
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')
  if (!c) return null
  const rnd = seeded(east ? 53 : 36)
  const sky = c.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, east ? '#40516a' : '#22496b')
  sky.addColorStop(0.64, east ? '#edba85' : '#95bec9')
  sky.addColorStop(1, '#b3c2a8')
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffeca9'
  c.beginPath()
  c.arc(east ? 145 : 534, 215, 58, 0, tau)
  c.fill()
  c.fillStyle = '#f6f1dd'
  c.textAlign = 'left'
  c.font = '600 62px Georgia, serif'
  c.fillText('ОРЁЛ', 38, 83)
  c.font = '24px Georgia, serif'
  c.fillText('1566', 41, 120)
  for (let i = 0; i < 70; ++i) {
    const x = i * 12,
      bh = 20 + 55 * rnd()
    c.fillStyle = ['#7b907d', '#72847f', '#899e91'][i % 3]
    c.fillRect(x, 355 - bh, 24, bh)
  }
  function dome(x, y, r) {
    c.fillStyle = '#614738'
    c.fillRect(x - 1, y - 2.5 * r, 2, 2 * r)
    c.fillRect(x - 0.23 * r, y - 2.2 * r, r * 0.46, 2)
    c.fillStyle = '#c39847'
    c.beginPath()
    c.moveTo(x - r * 0.69, y)
    c.bezierCurveTo(x - r * 1.54, y - r, x - 0.28 * r, y - r, x, y - 1.85 * r)
    c.bezierCurveTo(x + 0.28 * r, y - r, x + r * 1.54, y - r, x + r * 0.69, y)
    c.closePath()
    c.fill()
    c.fillStyle = '#ffe2a1'
    c.beginPath()
    c.ellipse(x - r * 0.41, y - r * 0.61, r * 0.12, r * 0.37, 0.42, 0, tau)
    c.fill()
  }
  const tx = east ? 480 : 205
  for (const [ox, bw, bh] of [
    [27, 192, 60],
    [109, 61, 97],
    [0, 59, 96],
    [5, 49, 139],
    [10, 39, 176],
  ]) {
    c.fillStyle = '#f7edce'
    c.fillRect(tx + ox, 346 - bh, bw, bh)
    c.fillStyle = '#b9b693'
    c.fillRect(tx + ox + bw * 0.74, 346 - bh, bw * 0.26, bh)
    c.fillStyle = '#435364'
    c.fillRect(tx + ox - 3, 346 - bh - 4, bw + 6, 5)
    for (let i = 8; i < bw - 6; i += 16) c.fillRect(tx + ox + i, 355 - bh, 7, 18)
  }
  dome(tx + 29, 166, 19)
  dome(tx + 139, 245, 30)
  c.fillStyle = '#365346'
  for (let i = 0; i < 135; i++) {
    const rad = 4 + rnd() * 27
    c.beginPath()
    c.arc(rnd() * w, 346 - rnd() * 12, rad, 0, tau)
    c.fill()
  }
  c.fillStyle = east ? '#6c7776' : '#42697b'
  c.fillRect(0, 358, w, h - 358)
  for (let i = 0; i < 700; ++i) {
    c.fillStyle = i % 4 ? '#f5e1b922' : '#1b415544'
    c.fillRect(rnd() * w, 358 + rnd() * 154, 3 + 55 * rnd(), 1 + 3 * rnd())
  }
  c.strokeStyle = '#e7e5d5'
  c.lineWidth = 2
  c.strokeRect(16, 16, w - 32, h - 32)
  for (let i = 0; i < 6400; i++) {
    c.fillStyle = i % 2 ? '#f5efc929' : '#17313526'
    c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 1.5)
  }
  for (let i = 0; i < 6; i++) {
    c.fillStyle = '#353632'
    c.fillRect(22 + 142 * i, 0, 9, 7)
    c.fillRect(22 + 142 * i, h - 7, 9, 7)
  }
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  return map
}

// Wall and slope slabs are dressed directly onto the walkable terrain. The
// two bank polylines are local coordinates from OSM w36907044, see docs/map.md.
// No geometry or height of the river surface is changed here.
function approaches(group, groundY, masonry, floor, half, rail, level) {
  const positions = [],
    colors = [],
    uv = [],
    indices = []
  const rand = seeded(36907044)
  function patch(nx, nz, at, base, face) {
    const origin = positions.length / 3,
      color = new T.Color(base)
    for (let j = 0; j <= nz; ++j)
      for (let i = 0; i <= nx; ++i) {
        const [x, y, z, shade = 1] = at(i / nx, j / nz)
        positions.push(x, y, z)
        uv.push(x / 1.76, face ? y / 1.76 : -z / 1.76)
        colors.push(color.r * shade, color.g * shade, color.b * shade)
        if (i && j) {
          const c = origin + j * (nx + 1) + i,
            b = c - nx - 1,
            d = c - 1,
            a = b - 1
          if (face === 1 || (!face && positions[c * 3 + 2] < positions[b * 3 + 2])) {
            indices.push(a, b, c, a, c, d)
          } else indices.push(a, d, c, a, c, b)
        }
      }
  }
  const xz = [
    [
      [-26.67, -15.12],
      [4.56, -12.9],
      [22.36, -14.78],
    ],
    [
      [-35.22, 9.45],
      [-15.6, 15.02],
      [4.24, 15.71],
      [7.79, 15.47],
      [14.53, 15.15],
      [24.66, 12.5],
    ],
  ]
  // Extra samples right at either edge keep panel reveals centimetres wide.
  const reveal = (u, n, t) =>
    u === 0 || u === 1
      ? u
      : Math.abs(u * n - 1) < 0.01
        ? t
        : Math.abs(u * n - n + 1) < 0.01
          ? 1 - t
          : (u * n - 1) / (n - 2)
  for (const end of sides) {
    const p = xz[end === 1 ? 1 : 0]
    const bank = (x) => {
      let k = 1
      while (k < p.length - 1 && p[k][0] < x) ++k
      const [a, b] = p[k - 1],
        [c, d] = p[k]
      return b + ((x - a) * (d - b)) / (c - a)
    }
    const lip = (x) => groundY(x, bank(x)) + 0.151
    // Vertical concrete blocks. The darker lower zone is the splash line.
    const stride = level ? 1 : 3
    for (let i = -15; i < 15; i+=stride) {
      const left = i * 1.4,
        width = 1.4*stride,
        tint = 0.85 + rand() * 0.16
      patch(
        [1,1,3,9][level],
        level === 3 ? 5 : 1,
        (a, v) => {
          const u = level >= 2 ? reveal(a,level === 3 ? 9 : 3, 0.013) : a
          const x = left + u * width
          return [
            x,
            lip(x) - v * 2.35,
            bank(x) - end * 0.427,
            tint * (level >= 2 && (u === 0 || u === 1) ? 0.7 : 1) * (1 - 0.68 * v),
          ]
        },
        0xa9a397,
        end,
      )
      patch(
        level === 3 ? 7 : 1,
        level === 3 ? 2 : 1,
        (u, v) => {
          const x = left + u * width
          return [x, lip(x), bank(x) + end * (v * 0.88 - 0.428), tint]
        },
        0xd2c7af,
      )
      const levels = [0.444, 2.1, 5.25, 8.2]
      for (let row = 0; row < 3; ++row) {
        const low = levels[row],
          span = levels[row + 1] - low
        const tone = 0.75 + 0.21 * rand(),
          steps = level === 3 ? Math.ceil(span / 0.21) + 2 : [1,2,5][level],
          columns = [1,1,3,9][level]
        const seamTint = rand() > 0.72 ? 0x7d8057 : 0x6d665e
        patch(
          columns,
          steps,
          (a, b) => {
            const u = level < 2 ? a : reveal(a, columns, 0.015),
              v = level < 2 ? b : reveal(b, steps, 0.018 / span)
            const x = left + u * width,
              z = bank(x) + end * (low + span * v)
            const joint = level >= 2 && (u === 0 || v === 0 || u === 1 || v === 1)
            let top = groundY(x, z) + (joint ? 0.041 : level < 2 ? .101 : .071)
            if (Math.abs(x) < rail + 0.11) top = Math.min(top, -0.12)
            const y = row === 0 && v === 0 ? lip(x) : top
            return [x, y, z, tone * (joint ? 0.32 : 1) * (0.955 + rand() * 0.09)]
          },
          row === 0 ? 0xb9b6ab : 0xb1aa9e,
        )
        // Sparse growth in the damp joints at the foot of the facing.
        if (level < 3 || row === 0 || Math.abs(left) < 2 || rand() < 0.42) continue
        for (let tuft = 0; tuft < 18; ++tuft) {
          const x = left + (rand() - 0.5) * 0.032,
            z = bank(x) + end * (low + span * rand())
          const y = groundY(x, z) + 0.043
          const h = 0.025 + rand() * 0.048,
            lean = (rand() - 0.5) * 0.08
          patch(
            1,
            1,
            (u, v) => [
              x + (u - 0.5) * 0.023 * (1 - v * 0.9) + lean * v,
              y + h * v,
              z + 0.012 * v,
              0.71 + v * 0.47,
            ],
            seamTint,
          )
        }
      }
    }
    // Fan out the asphalt landing to meet the narrower mapped footpath.
    for (let i = 0; i < 12; i++) {
      const z = half + (i + 0.5) * 0.24
      const width = 2 * rail + 0.12 - (1.11 * i) / 11
      const y = groundY(0, end * z) + 0.039
      floor.box(0, y - 0.056, end * z, width, 0.112, 0.245, 0xe0dcd2)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  const o = new T.Mesh(g, masonry)
  o.receiveShadow = true
  o.name = 'Облицовка откосов у моста'
  group.add(o)
}

function buildLevel(length, width, textures, groundY, level, shared) {
  const group = new T.Group()
  group.name = 'Юбилейный мост · Орлик'
  const rand = seeded(33918330)
  const half = length * 0.5,
    tower = length * 0.339,
    offset = length * 0.019,
    edge = width * 0.5,
    rail = edge - 0.59
  const pierX = edge - 0.31,
    cableX = edge - 0.23
  const pitch = (2 * tower) / 10,
    cap = 6.54
  const colors = {
    girder: 0x98505d,
    rail: 0xad6874,
    faded: 0xb37982,
    gold: 0xdec698,
    ochre: 0xcc9d5a,
    pillar: 0xc9ad90,
    steel: 0x454141,
    dark: 0x383132,
    plate: 0x7d424e,
    nut: 0x9b8380,
  }
  const full = level === 3, close = level >= 2
  const metal = new Batch('Окрашенная сталь • перила и подвески', shared.steel ??= enamel(), 0.81, level)
  const concrete = new Batch('Устои и порталы', shared.stone ??= enamel(true), 1.27, level)
  const floor = new Batch(
    'Покрытие',
    shared.asphalt ??= new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.91,
      map: textures.road || null,
      normalMap: textures.roadNormal || null,
      roughnessMap: textures.roadRough || null,
      lightMap: deckLight(length, tower, offset),
      lightMapIntensity: 0,
      normalScale: new T.Vector2(0.55, 0.55),
      polygonOffset: true,
      polygonOffsetFactor: -0.25,
      polygonOffsetUnits: -1,
    }),
    2.85,
  )
  const luminous = new Batch(
    'Гирлянды и плафоны',
    shared.bulbs ??= new T.MeshStandardMaterial({
      vertexColors: true,
      emissive: 0xffbd72,
      emissiveIntensity: 1.55,
      roughness: 0.23,
    }), 1, level,
  )
  const prints = [],
    bulbs = luminous.material,
    asphalt = floor.material
  group.userData.setDusk = (dusk) => {
    bulbs.emissiveIntensity = dusk ? 3.45 : 0.085
    asphalt.lightMapIntensity = dusk ? 1.48 : 0
    for (const print of prints) print.emissiveIntensity = dusk ? 0.21 : 0
  }
  function bolt(x, y, z, sign, r = 0.017) {
    if (!close) return
    if (!full) {
      metal.box(x+sign*.012,y,z,.025,r*2,r*2,colors.nut)
      return
    }
    metal.rod(vector(x, y, z), vector(x + sign * 0.012, y, z), r * 1.44, colors.steel, 10)
    metal.rod(vector(x + sign * 0.009, y, z), vector(x + sign * 0.026, y, z), r, colors.nut, 6)
  }

  // Deck and stiffening beams. A narrow grime strip darkens the quiet edges.
  const floorColor = textures.road ? 0xebe8e3 : 0x827d78
  floor.box(0, -0.076, 0, rail * 2 + 0.081, 0.152, length, floorColor)
  for (const s of sides) {
    const x = s * rail
    floor.box(x - s * 0.066, 0.001, 0, 0.13, 0.002, length, textures.road ? 0xbfb7ae : 0x716659)
    metal.box(x, -0.207, 0, 0.178, 0.372, length, colors.girder, 0.012)
    metal.box(x, -0.378, 0, 0.212, 0.048, length, colors.plate, 0.006)
    metal.box(x, 0.018, 0, 0.185, 0.054, length, colors.plate, 0.008)
    metal.box(x, 0.106, 0, 0.058, 0.103, length, colors.faded, 0.009)
    metal.handrail(x,length,colors.rail)
    metal.box(x, 1.014, 0, 0.072, 0.062, length, colors.faded, 0.01)
    const panelCount = 26
    for (let i = 0; i <= panelCount; ++i) {
      const z = length * (i / panelCount - 0.5)
      if (level || i%2===0)
        metal.append(metal.boxShape,vector(x,.541,z),.066,1.014,.058,colors.girder,null,'embedded')
      if (close) {
        metal.box(x, 0.126, z, 0.106, 0.183, 0.09, colors.plate)
        metal.box(x, 0.97, z, 0.091, 0.068, 0.083, colors.plate)
        bolt(x + s * 0.045, 0.125, z, s, 0.012)
      }
      if (level && i > 0 && i < panelCount && i % 3 === 0) {
        metal.rod(vector(x, 1.091, z - 0.014), vector(x, 1.091, z + 0.014), 0.056, colors.plate, 20)
        bolt(x - s * 0.043, 0.97, z, -s, 0.01)
      }
      if (i === panelCount) continue
      for (let j = 1; j < 15; ++j) {
        const u = z + ((length / panelCount) * j) / 15
        const tint = new T.Color(colors.gold).multiplyScalar(0.78 + 0.36 * rand())
        if (full) {
          metal.append(metal.boxShape,vector(x,.574,u),.028,.841,.026,tint,null,'embedded')
          metal.box(x, 0.176, u, 0.034, 0.046, 0.032, 0xb27a50)
        } else if (level || j===7) metal.picket(x,u,tint)
      }
    }
    for (let i = -5; close && i <= 5; ++i) {
      const z = i * pitch + offset,
        px = x + s * 0.105
      metal.box(px, -0.184, z, 0.026, 0.338, 0.295, colors.plate)
      for (const a of sides)
        for (const b of sides) bolt(px + s * 0.01, -0.19 + b * 0.116, z + a * 0.093, s, 0.014)
    }
    // The short ramps continue through the portals to the paths on the banks.
    for (const end of sides) {
      concrete.box(s * (rail + 0.145), 0.228, end * (half - 1.48), 0.247, 0.83, 2.96, 0xd3a59b, 0.032)
      concrete.box(s * (rail + 0.145), 0.641, end * (half - 1.48), 0.269, 0.107, 2.991, 0xe0b7ad, 0.026)
    }
  }
  for (const i of level ? [-5, 0, 5] : []) {
    const z = i * pitch + offset
    metal.box(0, 0.003, z, 2 * rail, 0.005, 0.046, 0x443c37)
    for (const a of sides) metal.box(0, 0.005, z + a * 0.031, 2 * rail, 0.006, 0.02, 0x82766c)
  }

  // Ochre abutments, slab joints, pedestal bearings and two portal frames.
  for (const end of sides) {
    const z = tower * end + offset
    concrete.box(0, -2.16, z, width + 0.39, 2.53, 1.53, 0xab8952, 0.017)
    for (let row = 0; row < 5; ++row) {
      const count = row % 2 ? 5 : 4
      const w = (width + 0.42) / count
      for (let j = 0; j < count; ++j) {
        const x = (j - (count - 1) * 0.5) * w
        const shade = new T.Color(colors.ochre).multiplyScalar(0.65 + 0.061 * row + 0.08 * rand())
        if (close) concrete.box(x, -3.17 + row * 0.504, z, w - 0.016, 0.494, 1.56, shade, 0.009)
      }
    }
    concrete.box(0, -0.861, z, width + 0.485, 0.12, 1.632, 0x9e7543, 0.018)
    concrete.box(0, -0.647, z, width + 0.57, 0.35, 1.75, colors.ochre, 0.021)
    concrete.box(0, -0.487, z, width + 0.6, 0.084, 1.77, 0xe8c380, 0.014)
    portalSkin(concrete, 0, cap - 0.465, z, 2 * pierX + 0.1, 0.398, 0.514, colors.pillar, true, 3392 + end)
    for (const s of sides) {
      const x = pierX * s
      metal.box(x, -0.371, z, 0.55, 0.13, 0.765, 0x6d5246, 0.011)
      portalSkin(concrete, x, 3.012, z, 0.423, 6.7, 0.615, colors.pillar, false, 1082 + 3 * s + 17 * end)
      if (level) for (const r of sides) scuffs(concrete, x, z, r, 1200 + 9 * s + 23 * end + r)
      for (const h of level ? [0.77, 4.28, 5.51, 6.035] : []) {
        concrete.box(x, h, z, 0.428, 0.012, 0.621, 0x918175)
      }
      metal.box(x, 6.357, z, 0.47, 0.128, 0.686, 0x8c7661, 0.01)
      metal.box(x, 6.451, z, 0.484, 0.086, 0.713, colors.plate, 0.012)
      if (close) for (const r of sides) {
        metal.box(s * cableX + r * 0.075, cap, z, 0.041, 0.18, 0.566, colors.steel, 0.011)
        metal.box(x, 4.64, z + r * 0.312, 0.214, 0.232, 0.021, 0xb1967d, 0.005)
        if (full) for (const a of sides)
          for (const b of sides) {
            const xx = x + a * 0.079,
              yy = 4.64 + b * 0.082
            metal.rod(vector(xx, yy, z + r * 0.321), vector(xx, yy, z + r * 0.336), 0.012, 0x6b594a, 6)
          }
      }
      if (level) metal.box(s * (pierX - 0.214), 1.118, z, 0.033, 0.242, 0.261, 0x88604b, 0.006)
      if (level) metal.box(s * (pierX - 0.245), 1.099, z, 0.073, 0.08, 0.173, colors.plate, 0.006)
      for (const b of sides)
        for (const d of sides) bolt(s * (pierX - 0.231), 1.119 + b * 0.082, z + d * 0.095, -s, 0.013)
      if (level) metal.rod(vector(s * cableX - 0.13, cap, z), vector(s * cableX + 0.13, cap, z), 0.072, colors.dark, 12)
      // Small supports and weatherproof heads above the framed panels.
      const lx = 0.63 * s
      metal.box(lx, 6.235, z, 0.116, 0.924, 0.59, 0x9f907c, 0.018)
      metal.box(lx, 6.676, z + end * 0.175, 0.128, 0.121, 0.46, colors.steel, 0.011)
      metal.box(lx, 6.665, z + end * 0.427, 0.29, 0.15, 0.23, colors.dark, 0.018)
      luminous.box(lx, 6.589, z + end * 0.427, 0.235, 0.011, 0.158, 0xffefdb)
      metal.box(s * 1.604, 4.73, z, 0.306, 0.075, 0.069, colors.steel)
      for (const r of sides) metal.box(lx, 5.685, z + r * 0.056, 0.056, 0.321, 0.048, colors.steel)
    }
    const bw = 2 * (pierX - 0.358),
      bh = 2.052
    metal.box(0, 4.58, z, bw + 0.13, bh + 0.13, 0.116, 0x4b514b, 0.017)
    metal.box(0, 4.58, z - end * 0.062, bw, bh, 0.018, 0xd9d8ca)
    for (const off of [-0.5, 0, 0.5]) metal.box(off * bw, 4.58, z - end * 0.083, 0.028, bh, 0.022, 0xa49d90)
    const art = shared[end] ??= poster(end > 0)
    const face = new T.Mesh(
      new T.PlaneGeometry(bw, bh),
      shared['print'+end] ??= new T.MeshStandardMaterial({
        map: art,
        roughness: 0.72,
        color: 0xefe9e1,
        emissiveMap: art,
        emissive: 0xffdfaf,
        emissiveIntensity: 0,
      }),
    )
    prints.push(face.material)
    face.name = 'Афиша • Орёл'
    face.position.set(0, 4.58, z + end * 0.062)
    face.rotation.y = end > 0 ? 0 : Math.PI
    face.receiveShadow = true
    group.add(face)
  }

  // A low centre cable with straight segments between the paired hangers.
  for (let i = -4; level && i <= 4; i++) {
    const z = i * pitch + offset
    metal.box(0, -0.217, z, 2 * cableX + 0.397, 0.161, 0.267, colors.girder, 0.013)
    if (close) for (const b of sides) metal.box(0, -0.213 + b * 0.087, z, 2 * cableX + 0.42, 0.022, 0.31, colors.plate)
  }
  for (const s of sides) {
    const cx = s * cableX
    let last = null
    for (let i = -5; i <= 5; i++) {
      const z = i * pitch + offset,
        y = 0.57 + (cap - 0.57) * (i / 5) ** 2
      const p = vector(cx, y, z)
      if (last) {
        metal.rod(last, p, 0.037, 0x443738, 16)
        // Stranded cable relief, visible where the curve dips beside the walk.
        if (full || (close && i >= -2 && i <= 3)) metal.strand(last, p)
      }
      last = p
      if (Math.abs(i) === 5) continue
      if (!close) {
        metal.rod(vector(cx, -.115,z),vector(cx,y,z),.021,colors.girder)
        if (level) metal.box(cx,y,z,.236,.101,.21,colors.plate)
        continue
      }
      for (const d of sides) {
        metal.box(cx, y + d * 0.052, z, 0.236, 0.043, 0.229, colors.plate, 0.008)
        const rx = cx + d * 0.075
        metal.rod(vector(rx, -0.115, z), vector(rx, y - 0.045, z), 0.012, colors.girder)
        metal.rod(vector(rx, y + 0.069, z), vector(rx, y + 0.103, z), 0.025, colors.nut, 6)
        metal.box(rx, y - 0.12, z, 0.051, 0.172, 0.074, colors.girder, 0.008)
        metal.box(rx, -0.026, z, 0.073, 0.245, 0.149, colors.girder, 0.009)
        bolt(rx + s * 0.03, -0.078, z, s, 0.022)
      }
    }
  }

  // Strings of real bulbs, not point lights: they also read as silhouettes in daylight.
  for (const s of sides) {
    const count = Math.ceil((2 * tower) / [2.4,.92,.46,.46][level])
    let last = null
    for (let i = 0; i <= count; ++i) {
      const f = (2 * i) / count - 1
      const z = tower * f + offset,
        x = s * (0.63 + 0.235 * (1 - f * f)),
        y = 5.04 + 1.57 * f * f + 0.037 * Math.sin(22 * f)
      const p = vector(x, y, z)
      if (last) metal.rod(last, p, 0.006, colors.steel, 6)
      last = p
      if (i === 0 || i === count) continue
      const h = 0.058 + 0.026 * rand()
      if (close) metal.rod(p, vector(x, y - h, z), 0.014, colors.dark, 7)
      luminous.globe(x, y - (close ? h : 0) - 0.023, z, 0.03, 0xffedd7)
    }
  }

  if (groundY) approaches(group, groundY, concrete.material, floor, half, rail, level)
  // Place the main joint near the railing, not as a repeated stripe down the walk.
  for (let i = 0; i < floor.tex.length; i += 2) {
    floor.tex[i] = floor.tex[i] * 0.593 + 0.47
    floor.tex[i + 1] *= 0.91
  }
  floor.finish(group)
  const floorUV = []
  for (let i = 0; i < floor.p.length; i += 3) {
    floorUV.push(0.5 + floor.p[i] / (2 * rail + 0.12), 0.5 + floor.p[i + 2] / (length + 6))
  }
  group.getObjectByName(floor.name).geometry.setAttribute('uv1', new T.Float32BufferAttribute(floorUV, 2))
  metal.finish(group)
  concrete.finish(group)
  luminous.finish(group, false)
  return group
}

// Work in bridge space, measuring to the whole deck rather than its centre:
// a visitor at either landing must retain close-up detail. The user-selected
// ceiling limits memory; no native buffers are built if starting on low.
export function buildSuspension(length = 55.21, width = 4.4, textures = {}, groundY, quality = 'native') {
  const shared = {}
  const make = level => buildLevel(length, width, textures, groundY, level, shared)
  const ceiling = q => q === 'low' ? 1 : q === 'balanced' ? 2 : 3
  let current = ceiling(quality)
  const group = make(current)
  const slots = group.children.filter(mesh => mesh.name !== 'Афиша • Орёл' && mesh.name !== 'Покрытие')
  const variants = []
  variants[current] = slots.map(mesh => mesh.geometry)
  function prepare(level) {
    if (variants[level]) return variants[level]
    const version = make(level)
    return variants[level] = slots.map(mesh => version.getObjectByName(mesh.name).geometry)
  }
  // Prepare the cheaper buffers before the walk starts, never when the
  // camera crosses a distance boundary for the first time.
  for (let i=0; i<current; ++i) prepare(i)
  group.userData.level = current
  group.userData.update = ([u,v], q=quality, moving=false) => {
    const cap = ceiling(q)
    const d = Math.hypot(Math.max(0, Math.abs(u)-width*.5), Math.max(0, Math.abs(v)-length*.5))
    const margin = moving ? 2 : 0
    const next = q === 'ultra' ? 3 :
      d > (current === 0 ? 50 : 63)-margin ? 0 :
      cap === 1 || d > (current <= 1 ? 18 : 26)-margin ? 1 :
      cap === 2 || d > (current <= 2 ? 8 : 15)-margin ? 2 : 3
    if (next === current) return
    const geometries = prepare(next)
    for (let i=0; i<slots.length; i++) slots[i].geometry = geometries[i]
    group.userData.level = current = next
  }
  return group
}
