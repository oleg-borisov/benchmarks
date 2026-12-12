// Side streets by the hotel and cathedral, not the pedestrian route. References and
// limitations: docs/traffic.md. No imported vehicle meshes or photographs.
import * as T from 'three'
import { span } from './land.js'
import { Parts } from './batch.js'

const street = span([-442.19, -454.43], [-377, -399.51]) // OSM w33918334
// Across / along this section of Пролетарская Гора, direction, slight yaw,
// paint, longitudinal scale, width scale, roof height, wheel design.
const parking = [
  [-7.355, -17.0, -1, 0.014, 0xe7e5df, 0.984, 1, 1.409, 6],
  [-7.292, -14.16, 1, -0.034, 0x9b4726, 0.939, 0.974, 1.453, 5],
  [7.55, -9.0, -1, 0.035, 0xa6b1b8, 1.036, 1.017, 1.396, 7],
  [7.35, -6.21, -1, -0.057, 0x204063, 0.974, 0.99, 1.432, 5],
]
// The 2024 south elevation shows parked cars and two curved street lights
// along the fence. Leave access to the side gate and the footway behind.
const court = span([-83.6, 47.1], [-54.18, 19.1])
const churchParking = [
  [-0.06, -16.9, -1, 0.064, 0x41494e, 0.949, 0.978, 1.43, 5],
  [0.27, -14.1, 1, -0.019, 0x6a2121, 0.989, 0.94, 1.38, 6],
  [0.14, -8.7, -1, 0.014, 0x1e2630, 1.042, 1, 1.48, 7],
  [0.05, -5.75, -1, -0.065, 0xe2e1d8, 0.957, 0.961, 1.45, 5],
  [0.03, 0.04, 1, -0.024, 0x999fa3, 0.95, 0.94, 1.37, 5],
  [-0.24, 7.26, -1, -0.04, 0x21314a, 1.03, 1.011, 1.43, 7],
  [0.06, 10, 1, 0.014, 0x494848, 1, 0.95, 1.4, 6],
  [-0.03, 15.48, -1, 0.058, 0xcacdd0, 0.981, 0.981, 1.47, 5],
]

function streetLights(group, land, solids) {
  const b = new Parts()
  const at = (u, v) => court.from(u, v)
  const base = (u, v, h) => {
    const [x, z] = at(u, v)
    return [x, land.ground(x, z) + h, z]
  }
  const poleU = 3.41
  const ends = [-9.5, 15.9]
  const steel = 0x5a554c,
    resin = 0x3c3937
  for (const v of ends) {
    const [x, y, z] = base(poleU, v, 0)
    solids.circle(x, z, 0.178)
    if (!group) continue
    b.round(x, y + 3.99, z, 0.123, 7.98, 0x837868)
    b.round(x, y + 0.51, z, 0.174, 1.02, 0x53504a)
    for (const h of [1.01, 4.87, 5.32, 6.31, 7.04, 7.46, 7.81]) b.round(x, y + h, z, 0.152, 0.073, steel)
    for (const [u, h, w, d, rz] of [
      [-0.27, 8.15, 0.84, 0.081, -0.71],
      [-0.856, 8.432, 0.636, 0.075, -0.041],
      [-1.42, 8.411, 0.728, 0.159, 0.079],
    ]) {
      const [a, c] = at(poleU + u, v)
      b.box(a, y + h, c, w, d, d * 1.6, steel, court.angle, 0, rz)
    }
    const [a, c] = at(poleU - 1.42, v)
    b.box(a, y + 8.321, c, 0.613, 0.064, 0.209, 0xc7c8b7, court.angle)
    b.box(x, y + 6.641, z, 0.8, 0.092, 0.116, steel, court.angle)
    for (const j of [-0.32, 0.32]) {
      const [i, k] = at(poleU + j, v)
      b.round(i, y + 6.733, k, 0.081, 0.16, resin)
    }
  }
  if (!group) return
  for (const [u, h, sag] of [
    [-0.32, 6.791, 1.195],
    [0.32, 6.79, 0.925],
  ]) {
    const count = 21,
      dv = (ends[1] - ends[0]) / count
    const sample = (t) => base(poleU + u, ends[0] + t * dv, h - (4 * sag * t * (count - t)) / count ** 2)
    for (let i = 0; i < count; i++) {
      const [x, y, z] = sample(i),
        [a, c, d] = sample(i + 1)
      b.box(
        (x + a) / 2,
        (y + c) / 2,
        (z + d) / 2,
        0.031,
        0.031,
        Math.hypot(dv, c - y) + 0.003,
        resin,
        court.angle,
        -Math.atan2(c - y, dv),
      )
    }
  }
  b.put(group, new T.MeshStandardMaterial({ roughness: 0.7, metalness: 0.27 }))
}

const sides = [-1, 1]
const lerp = (a, b, u) => a + (b - a) * u
const tau = Math.PI * 2

// One indexed world-coordinate buffer per finish. A strip shares normals
// across neighbouring samples but not across a panel seam or wheel lip.
class Finish {
  constructor(name, material) {
    this.name = name
    this.material = material
    this.xyz = []
    this.rgb = []
    this.idx = []
  }
  grid(n, m, paint, sample) {
    const color = new T.Color(paint)
    const start = this.xyz.length / 3
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const [x, y, z, shade = 1] = sample(i / n, j / m, i, j)
        this.xyz.push(...this.world(x, y, z))
        this.rgb.push(color.r * shade, color.g * shade, color.b * shade)
        if (!i || !j) continue
        const d = start + j * (n + 1) + i,
          b = d - n - 1
        this.idx.push(b - 1, b, d, b - 1, d, d - 1)
      }
  }
  emit(group) {
    const g = new T.BufferGeometry()
    const { xyz, rgb, idx, material } = this
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    const mesh = new T.Mesh(g, material)
    mesh.name = this.name
    mesh.castShadow = this.name === 'Эмаль' || this.name === 'Резина и молдинги'
    // At square-scale cascade resolution subpixel metal can self-shadow in
    // broad bands. Let the body cast onto the pavement, not onto itself.
    mesh.receiveShadow = this.name === 'Резина и молдинги'
    group.add(mesh)
  }
}

function finish(name, roughness, metalness, envMapIntensity) {
  return new Finish(
    name,
    new T.MeshStandardMaterial({
      roughness,
      metalness,
      envMapIntensity,
      vertexColors: true,
      side: T.DoubleSide,
    }),
  )
}

function wheel(layers, s, center, spokes) {
  const { rubber, alloy } = layers
  const p = (a, r, x, k) => [s * x, 0.317 + r * Math.sin(a), center + r * Math.cos(a), k]
  const profile = [
    [0.66, 0.25],
    [0.695, 0.313],
    [0.839, 0.318],
    [0.883, 0.278],
    [0.88, 0.201],
  ]
  rubber.grid(20, profile.length - 1, 0x212123, (u, v, i, j) => {
    const [x, r] = profile[j]
    return p(u * tau, r, x, 0.58 + 0.43 * v)
  })
  // Turned lip, dark brake disc and small convex alloy cap.
  alloy.grid(20, 1, 0xb9bec1, (u, v) => p(u * tau, 0.181 + 0.025 * v, 0.883 - 0.004 * v))
  rubber.grid(20, 1, 0x383839, (u, v) => p(u * tau, 0.187 * v, 0.863))
  alloy.grid(10, 1, 0xa1a3a3, (u, v) => p(u * tau, 0.057 * v, 0.895 - 0.006 * v))
  for (let i = 0; i < spokes; i++) {
    const angle = (tau * i) / spokes
    alloy.grid(1, 2, 0xb9bec1, (u, v) =>
      p(
        angle + (u - 0.5) * lerp(0.54, 0.185, v) + v * 0.095,
        0.04 + v * 0.149,
        0.889 + 0.006 * Math.sin(v * Math.PI),
        0.68 + 0.37 * v,
      ),
    )
  }
}

function sedan(layers, paint, roof, spokes) {
  const { body, glass, alloy, rubber, lamps } = layers
  const endCurve = (z) => Math.max(0, (Math.abs(z) - 1.765) / 0.505) ** 2
  const belt = (z) => 0.953 - 0.042 * z - 0.011 * z * z - (z > 0 ? 0.059 : 0.034) * endCurve(z)
  const fender = (z) =>
    0.909 - 0.018 * Math.cos(2.2 * z) - 0.213 * Math.max(0, (Math.abs(z) - 1.795) / 0.475) ** 2
  const shoulder = (z) => fender(z) - 0.055
  const base = (z) => 0.19 + 0.079 * Math.max(0, (Math.abs(z) - 1.72) / 0.55)
  const lip = (z) => {
    const d = Math.min(Math.abs(z + 1.335), Math.abs(z - 1.355))
    return d > 0.361 ? base(z) : 0.322 + Math.sqrt(Math.max(0, 0.361 ** 2 - d * d))
  }
  const zs = [-2.27, -2.208, -2.106, -1.96]
  for (const z of [-1.335, 1.355]) {
    zs.push(z - 0.374)
    for (let j = 0; j <= 11; j++) zs.push(z - 0.361 * Math.cos((Math.PI * j) / 11))
    zs.push(z + 0.374)
    if (z < 0) zs.push(-0.71, -0.25, 0.42, 0.821)
  }
  zs.push(1.954, 2.1, 2.205, 2.27)
  const flank = (s, z, k, lift = 0) => {
    const y = lerp(lip(z), belt(z), k)
    const flare = 0.012 * Math.exp(-((y - 0.713) ** 2) / 0.027)
    const shift = -0.05 * (1 - k) ** 5 - 0.055 * k ** 6 + flare * (1 - k)
    return [s * (fender(z) + shift + lift), y, z, 0.69 + 0.36 * k]
  }
  const cap = (u, z) => [
    u * shoulder(z),
    belt(z) + 0.048 * (1 - u * u),
    z + Math.sign(z) * 0.074 * (1 - u * u) * endCurve(z),
    0.96 + 0.047 * (1 - u * u),
  ]
  const rear = spokes === 5 ? -1.667 : -1.52,
    front = spokes === 7 ? 0.976 : 1.049
  const crown = (z) => roof - 0.124 * (z + 0.28) ** 2
  const top = (u, z) => [u * (shoulder(z) - 0.14), crown(z) + 0.048 * (1 - u * u), z]
  const limit = (s, t) =>
    s > 0
      ? lerp(front, 0.218, t) + 0.066 * Math.sin(Math.PI * t)
      : lerp(rear, -0.902, t) - 0.082 * Math.sin(Math.PI * t)
  const side = (s, z, t, lift = 0) => [
    s * (shoulder(z) - 0.14 * t + 0.018 * Math.sin(Math.PI * t) + lift),
    lerp(belt(z), crown(z), t),
    z,
    0.62 + 0.51 * t,
  ]
  for (const s of sides) {
    // Smooth flank with open wheel arches, dark wheel wells and a folded sill.
    body.grid(zs.length - 1, 5, paint, (u, v, i, j) => flank(s, zs[i], [0, 0.16, 0.51, 0.79, 0.927, 1][j]))
    rubber.grid(zs.length - 1, 1, 0x181919, (u, v, i) => {
      const [x, y, z] = flank(s, zs[i], 0)
      return [lerp(x, s * 0.655, v), y + v * 0.018, z]
    })
    for (const z of [-1.335, 1.355]) {
      wheel(layers, s, z, spokes)
      body.grid(11, 1, paint, (u, v) =>
        flank(s, z - 0.361 * Math.cos(Math.PI * u), v * 0.096, 0.005 + 0.004 * v),
      )
      rubber.grid(12, 1, 0x17181a, (u, v) => [
        s * 0.661,
        lerp(0.217, 0.336 + 0.363 * Math.sin(Math.PI * u), v),
        z - 0.37 * Math.cos(Math.PI * u),
      ])
    }
    rubber.grid(1, 1, 0x1d1b19, (u, v) => [
      s * (0.854 + 0.009 * v),
      0.187 + v * 0.032,
      lerp(-0.951, 0.979, u),
    ])
    // Narrow stamped character line in the lower third of both doors.
    body.grid(6, 2, paint, (u, v) => {
      const p = flank(
        s,
        lerp(-0.941, 0.965, u),
        0.128 + 0.076 * v + 0.091 * (1 - u) ** 2,
        0.007 + 0.011 * Math.sin(v * Math.PI),
      )
      p[3] = 0.53 + 0.47 * v
      return p
    })
    for (const seam of [-0.941, -0.197, 0.965]) {
      rubber.grid(1, 5, 0x343032, (u, v, i, j) =>
        flank(s, seam + (u - 0.5) * 0.009, [0, 0.16, 0.51, 0.79, 0.927, 1][j], 0.003),
      )
    }
    // Side glazing follows the shoulder; the gap is the painted B-pillar.
    body.grid(10, 3, paint, (u, t) => side(s, lerp(limit(-1, t), limit(1, t), u), t))
    rubber.grid(1, 3, 0x181a1d, (u, v) => side(s, -0.242 + 0.088 * u, 0.054 + 0.882 * v, 0.011))
    for (const door of sides) {
      for (const inset of [false, true]) {
        const surface = inset ? glass : rubber
        surface.grid(5, 3, inset ? 0x455b68 : 0x171a20, (u, v) => {
          const t = lerp(inset ? 0.087 : 0.054, inset ? 0.904 : 0.936, v)
          const a = door === 1 ? -0.175 : limit(-1, t) + 0.139
          const b = door === 1 ? limit(1, t) - 0.094 : -0.224
          const z = lerp(a, b, u) + (inset ? 0.021 * (1 - 2 * u) : 0)
          const point = side(s, z, t, inset ? 0.014 : 0.008)
          if (inset) point[3] = 0.47 + 1.05 * t * t + 0.23 * u
          return point
        })
      }
      const z = door === 1 ? 0.036 : -0.864
      for (const inset of [false, true]) {
        const surface = inset ? alloy : rubber
        surface.grid(3, 1, inset ? 0xb5b6b5 : 0x343235, (u, v) =>
          flank(
            s,
            z + 0.171 * u,
            (inset ? 0.803 : 0.792) + v * (inset ? 0.035 : 0.051),
            inset ? 0.026 : 0.012,
          ),
        )
      }
    }
    alloy.grid(8, 1, 0xb0afac, (u, v) =>
      side(s, lerp(rear + 0.164, front - 0.116, u), 0.05 + 0.021 * v, 0.015),
    )
    // Mirror stalk, body-coloured cap and dark, rear-facing reflector.
    rubber.grid(1, 1, 0x191c20, (u, v) => [
      s * (0.802 + 0.176 * u),
      0.937 + 0.054 * v + 0.038 * u,
      0.756 - 0.067 * u,
    ])
    body.grid(9, 4, paint, (u, v) => {
      const a = u * tau,
        k = Math.sin(v * Math.PI)
      return [
        s * (0.971 + 0.124 * k * Math.cos(a)),
        1.015 + 0.063 * Math.cos(v * Math.PI),
        0.682 + 0.086 * k * Math.sin(a),
      ]
    })
    glass.grid(10, 1, 0x587081, (u, v) => [
      s * (0.971 + 0.101 * v * Math.cos(u * tau)),
      1.013 + 0.047 * v * Math.sin(u * tau),
      0.598 - 0.004 * v,
    ])
  }
  rubber.grid(1, 1, 0x161719, (u, v) => [(u - 0.5) * 1.57, 0.196, (v - 0.5) * 4.12])
  body.grid(10, 5, paint, (u, v) => top(2 * u - 1, lerp(-0.902, 0.218, v)))
  for (const end of sides) {
    // Decklid or hood; front and rear screens curve across the car.
    // Use the same shoulder samples as the wings, including the rounded
    // front corners. Independent spacing leaves cracks at glancing angles.
    const edge = [
      limit(end, 0),
      ...zs.filter((z) => end * z > end * limit(end, 0)).sort((a, b) => end * (a - b)),
    ]
    body.grid(10, edge.length - 1, paint, (u, v, i, j) => cap(2 * u - 1, edge[j]))
    const wind = (x, t, raise) => {
      const z = limit(end, t),
        [w, y] = side(1, z, t)
      return [x * w, y + 0.048 * (1 - x * x) + raise, z + end * raise, 0.42 + 0.91 * t]
    }
    for (const [layer, tint, margin, raise] of [
      [body, paint, 0, 0],
      [rubber, 0x181a1d, 0.043, 0.005],
      [glass, 0x425369, 0.073, 0.012],
    ]) {
      layer.grid(10, 4, tint, (u, v) => {
        return wind((u * 2 - 1) * (1 - margin), lerp(margin, 1 - margin, v), raise)
      })
    }
    if (end === 1)
      for (const offset of [-0.79, -0.08])
        rubber.grid(6, 1, 0x141819, (u, v) => wind(offset + 0.832 * u, 0.11 + 0.071 * u + 0.022 * v, 0.018))
    const z = 2.27 * end
    const bumper = (x, t, lift = 0) => {
      const [w, y] = flank(1, z, t)
      return [
        x * w,
        y + 0.048 * (1 - x * x) * t,
        z + end * ((0.074 + 0.028 * Math.sin(Math.PI * t * 2)) * (1 - x * x) + lift),
        0.68 + 0.34 * t,
      ]
    }
    body.grid(10, 5, paint, (u, v, i, j) => bumper(2 * u - 1, [0, 0.16, 0.51, 0.79, 0.927, 1][j]))
    rubber.grid(12, 1, 0x242426, (u, v) => bumper((u * 2 - 1) * 0.974, 0.025 + v * 0.092, 0.008))
    if (end === 1) {
      for (const [lo, hi, span] of [
        [0.155, 0.386, 0.587],
        [0.57, 0.823, 0.413],
      ]) {
        rubber.grid(8, 1, 0x11151a, (u, v) =>
          bumper((2 * u - 1) * (span - 0.035 * v), lerp(lo, hi, v), 0.011),
        )
        for (const t of [lo + 0.036, hi - 0.032])
          alloy.grid(8, 1, 0x878e95, (u, v) => bumper((2 * u - 1) * (span - 0.051), t + v * 0.018, 0.015))
      }
      for (const t of [0.223, 0.309, 0.704])
        alloy.grid(5, 1, 0x53575a, (u, v) =>
          bumper((2 * u - 1) * (t > 0.5 ? 0.388 : 0.536), t + 0.012 * v, 0.02),
        )
    } else {
      // Trunk shut-line and chrome pull, deliberately no number plate or badge.
      rubber.grid(7, 1, 0x35312f, (u, v) =>
        bumper((2 * u - 1) * 0.84, 0.422 + 0.064 * (2 * u - 1) ** 2 + v * 0.016, 0.007),
      )
      body.grid(6, 1, paint, (u, v) => {
        const p = bumper((u * 2 - 1) * (0.294 + 0.056 * v), 0.515 + 0.194 * v, 0.013)
        p[3] = 0.62 - 0.25 * v
        return p
      })
      alloy.grid(7, 1, 0xc0c3c0, (u, v) => bumper((2 * u - 1) * 0.436, 0.708 + v * 0.029, 0.024))
      lamps.grid(5, 1, 0xb8231d, (u, v) => wind((u * 2 - 1) * 0.223, 0.116 + 0.047 * v, 0.019))
    }
    for (const s of sides) {
      const low = end > 0 ? 0.595 : 0.538,
        high = end > 0 ? 0.879 : 0.864
      lamps.grid(5, 2, end > 0 ? 0x70818a : 0x841d19, (u, v) => {
        const p = bumper(
          s * lerp(0.43 - 0.028 * v, 0.999, u),
          lerp(low + 0.114 * u, high + 0.075 * u, v),
          0.014,
        )
        p[3] = 0.68 + v * 0.34 + 0.21 * Math.cos(u * 11)
        return p
      })
      lamps.grid(5, 1, end > 0 ? 0xeeeeea : 0xe05038, (u, v) =>
        bumper(s * lerp(0.435, 0.982, u), low + 0.034 + 0.11 * u + 0.047 * v, 0.019),
      )
      lamps.grid(3, 1, end > 0 ? 0xdee5e1 : 0xe0c4bd, (u, v) =>
        bumper(s * lerp(0.455, 0.697, u), low + 0.16 + 0.111 * u * 0.42 + 0.062 * v, 0.022),
      )
      lamps.grid(2, 1, end > 0 ? 0xd39b57 : 0xcd4b31, (u, v) =>
        bumper(s * (0.868 + 0.098 * u), low + 0.22 + v * 0.099, 0.024),
      )
      lamps.grid(4, 1, end > 0 ? 0x96a6ad : 0x9e191d, (u, v, i) =>
        flank(
          s,
          end * (2.27 - (0.22 + 0.16 * v) * u),
          lerp(low + 0.12 + 0.177 * u, high + 0.073 + 0.01 * u, v),
          0.009,
        ),
      )
      lamps.grid(4, 1, end > 0 ? 0xe1dfd1 : 0xd14731, (u, v) =>
        flank(s, end * (2.27 - 0.225 * u), low + 0.14 + 0.178 * u + 0.033 * v, 0.014),
      )
      lamps.grid(2, 1, end > 0 ? 0x606f74 : 0x721712, (u, v) =>
        bumper(s * (0.718 + u * 0.173), 0.219 + v * 0.074, 0.013),
      )
    }
  }
}

function contact(lifts) {
  // A soft contact patch underneath each car remains when shadows are off.
  const g = new T.BufferGeometry(),
    p = [],
    a = [],
    idx = []
  for (const world of lifts)
    for (const [x, z, r, d, o] of [
      [0, 0, 1.13, 2.65, 0.6],
      [-0.773, -1.335, 0.244, 0.347, 0.77],
      [0.773, -1.335, 0.244, 0.347, 0.77],
      [-0.773, 1.355, 0.244, 0.347, 0.77],
      [0.773, 1.355, 0.244, 0.347, 0.77],
    ]) {
      const n = p.length / 3
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) {
          const uv = [-1, -0.71, 0.71, 1]
          p.push(...world(x + r * uv[i], 0.016, z + d * uv[j]))
          a.push(0.038, 0.032, 0.029, i === 0 || i === 3 || j === 0 || j === 3 ? 0 : o)
          const k = n + j * 4 + i
          if (i && j) idx.push(k - 5, k - 1, k, k - 5, k, k - 4)
        }
    }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(a, 4))
  g.setIndex(idx)
  const mesh = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ transparent: true, vertexColors: true, depthWrite: false }),
  )
  mesh.name = 'Контактные тени'
  return mesh
}

export function traffic(scene, land, solids, view) {
  const layers = scene && {
    body: finish('Эмаль', 0.284, 0.39, 1.28),
    glass: finish('Тонированное стекло', 0.125, 0.36, 1.66),
    alloy: finish('Матовый хром', 0.29, 0.49, 1.6),
    rubber: finish('Резина и молдинги', 0.76, 0.035, 0.68),
    lamps: finish('Оптика', 0.18, 0.37, 1.44),
  }
  const lifts = []
  for (const [axis, lot] of [
    [street, parking],
    [court, churchParking],
  ])
    for (const [u, v, dir, angle, paint, sz, sx, roof, spokes] of lot) {
      const [x, z] = axis.from(u, v)
      const theta = axis.angle + Math.PI * 0.5 * dir + angle
      const c = Math.cos(theta),
        s = Math.sin(theta)
      const plan = (a, b) => [x + a * sx * c + b * sz * s, z - a * sx * s + b * sz * c]
      const outline = [
        [-0.69, -2.34],
        [0.69, -2.34],
        [0.94, -1.99],
        [0.94, 0.53],
        [1.1, 0.61],
        [1.1, 0.76],
        [0.94, 0.85],
        [0.94, 1.99],
        [0.69, 2.34],
        [-0.69, 2.34],
        [-0.94, 1.99],
        [-0.94, 0.85],
        [-1.1, 0.76],
        [-1.1, 0.61],
        [-0.94, 0.53],
        [-0.94, -1.99],
      ]
      solids.poly(outline.map(([a, b]) => plan(a, b)))
      if (!scene) continue
      const y = land.ground(x, z)
      const world = (a, h, b) => [x + a * sx * c + b * sz * s, y + h, z - a * sx * s + b * sz * c]
      lifts.push(world)
      for (const layer of Object.values(layers)) layer.world = world
      sedan(layers, paint, roof, spokes)
    }
  const group = scene && new T.Group()
  streetLights(group, land, solids)
  if (!scene) return
  group.name = 'Парковки у гостиницы и Богоявленского собора'
  for (const layer of Object.values(layers)) layer.emit(group)
  group.add(contact(lifts))
  scene.add(group)
  view?.within(group, [130, 190, 290], 24)
  return group
}
