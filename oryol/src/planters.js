import { random } from './land.js'

// Breaks in the two rows frame cross streets, the cinema approach and
// w1137582693. Locations on the measured centreline interpolate between
// the photographed groups, not individual surveyed street-furniture points.
export const planters = [
  [-408, 2.44],
  [-401.1, 2.44],
  [-394.2, 2.46],
  [-386.3, 5.51],
  [-378, 2.67],
  [-371.1, 2.67],
  [-364.4, 2.55],
  [-357.6, 2.66],
  [-350.9, 2.66],
  [-343.8, 2.7],
  [-334.3, 2.58],
  [-326.1, 2.54],
  [-319.1, 2.65],
  [-312.3, 2.65],
  [-304.8, 2.45],
  [-290.8, 5.46],
  [-282.3, 2.52],
  [-272.9, 5.43],
  [-262.9, 2.64],
  [-253.3, 5.62],
  [-243.3, 2.61],
  [-234.1, 5.47],
  [-224.2, 2.68],
  [-216.2, 2.59],
  [-207.9, 5.42],
  [-195.5, 2.61],
  [-188.3, 2.6],
  [-179.7, 5.45],
  [-169.2, 2.54],
  [-161.2, 5.54],
  [-151.8, 2.6],
  [-143.7, 5.5],
  [-134.5, 5.66],
  [-125.5, 2.71],
]

export function gardenRows(land, solids, group, shade, detail) {
  const rand = random(35717)
  const quad = (a, b, c, d, colour) => group.quad(a, b, c, d, undefined, colour)
  for (const [index, [z, len]] of planters.entries())
    for (const side of [-1, 1]) {
      // Sight line from the foot of the cinema steps. No gate through a planter.
      if (side === 1 && z > -159 && z < -141) continue
      const l = len / 2,
        half = len > 4 ? 0.866 : 1.03,
        stride = side * 5.27
      const x = land.center(z) + stride
      const at = (u, v) => [land.center(z + v) + stride + u, z + v]
      const pt = (u, v, h) => {
        const [x, t] = at(u, v)
        return [x, land.ground(x, t) + h, t]
      }
      const corners = (w, d) => [
        [-w, -d],
        [-w, d],
        [w, d],
        [w, -d],
      ]
      solids.poly(corners(half, l).map(([u, v]) => at(u, v)))
      // Pale stone cheeks with expansion joints. Narrow, dark slats meet
      // them at the mitres; the ground follows the inclination of the street.
      const ring = (w, d, h) => corners(w, d).map(([u, v]) => pt(u, v, h))
      const sides = (a, b, col) => {
        for (let j = 0; j < 4; j++) {
          const k = (j + 1) % 4
          quad(a[j], a[k], b[k], b[j], col)
        }
      }
      const seat = index % 4 !== 1 || z > -260,
        top = seat ? 0.503 : 0.443
      sides(ring(half + 0.2, l + 0.2, 0.059), ring(half, l, 0.059), 0x935e52)
      sides(ring(half - 0.054, l - 0.052, 0.009), ring(half - 0.054, l - 0.052, 0.137), 0x6a5241)
      sides(
        ring(half - 0.036, l - 0.033, 0.111),
        ring(half - 0.036, l - 0.033, 0.427),
        index % 2 ? 0xcaa983 : 0xb99d82,
      )
      sides(ring(half, l, 0.402), ring(half, l, top), seat ? 0x412c22 : 0xcab194)
      const outer = ring(half, l, top),
        inner = ring(half - 0.312, l - 0.312, top)
      sides(outer, inner, seat ? 0x3c3028 : 0xe9d2b7)
      if (seat)
        for (let k = 0; k < 4; k++) {
          const d = k * 0.077
          sides(
            ring(half - d, l - d, top + 0.011),
            ring(half - d - 0.067, l - d - 0.067, top + 0.011),
            k % 2 ? 0x75513b : 0x63432d,
          )
        }
      const dirt = ring(half - 0.312, l - 0.312, 0.395)
      sides(inner, dirt, 0x6a4b36)
      quad(...dirt, 0x473b2d)
      // Leafy pyramids are trimmed in uneven rings, not billboards. Use the
      // existing batched street-plant material; no extra per-planter draw.
      function bush(v, h, r) {
        const base = pt(0, v, 0.39)
        let last
        for (const [t, f] of [
          [0, 0.54],
          [0.22, 0.93],
          [0.44, 1],
          [0.73, 0.62],
          [1, 0.09],
        ]) {
          const path = Array.from({ length: 7 }, (_, i) => {
            const a = (Math.PI * 2 * (i + t * 0.46)) / 7,
              rr = f * r * (0.84 + rand() * 0.32)
            return [
              base[0] + rr * Math.cos(a),
              base[1] + h * (t + 0.081 * rand()),
              base[2] + rr * Math.sin(a),
            ]
          })
          if (last)
            for (let j = 0; j < 7; j++) {
              const k = (j + 1) % 7
              quad(last[j], path[j], path[k], last[k], rand() > 0.42 ? 0x3d552b : 0x293f25)
            }
          last = path
        }
        // Individual outer shoots are visible only in the close foliage batch.
        // Keep coarse silhouette, projected width and nearby collision unchanged.
        const tips = random(21137 + index * 1387 + Math.round(100 * v) + side)
        const scale = h > 1 ? 1 : 0.58
        for (let j = 0; j < Math.ceil(205 * scale); ++j) {
          const a = tips() * Math.PI * 2,
            t = 0.085 + tips() * 0.86
          const reach = r * (0.53 + 0.46 * Math.sin(t * 4.77 - 0.22)) * (0.84 + 0.24 * tips())
          const x = base[0] + reach * Math.cos(a),
            y = base[1] + h * t,
            z = base[2] + reach * Math.sin(a)
          const v = scale * (0.065 + 0.055 * tips()),
            d = scale * (0.045 + 0.135 * tips())
          const lx = v * Math.sin(a),
            lz = v * Math.cos(a)
          const tint = t > 0.6 && tips() > 0.56 ? 0x798342 : tips() < 0.46 ? 0x4f662f : 0x334726
          detail.tri(
            [x - lx, y, z + lz],
            [x + lx, y, z - lz],
            [x + d * Math.cos(a), y + d * (0.5 + tips()), z + d * Math.sin(a)],
            [0, 0, 1, 0, 0.5, 1],
            tint,
          )
        }
      }
      const flowering = index % 5 === 1
      if (!flowering) bush(0, 1.22 + rand() * 0.62, 0.42 + rand() * 0.08)
      if (l > 2) for (const v of [-1.52, 1.52]) bush(v, 0.43, 0.365)
      for (let i = 0; i < Math.round(13 * len); i++) {
        const a = rand() * 6.28,
          u = (rand() - 0.5) * (2 * half - 0.78),
          v = (rand() - 0.5) * (len - 0.86)
        const du = 0.121 * Math.cos(a),
          dv = 0.121 * Math.sin(a)
        group.tri(
          pt(u - du, v - dv, 0.39),
          pt(u + du, v + dv, 0.39),
          pt(u - dv, v + du, 0.54 + 0.134 * rand()),
          [0, 0, 1, 0, 0.5, 1],
          flowering && i % 3 === 0 ? 0xf6c84f : i % 2 ? 0x77944b : 0x829370,
        )
      }
      shade(x, z, half + 1.23, 0.061, 0.66)
    }
}
