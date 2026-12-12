// Orthogonal, metre-preserving frame shared by topography and the camera rig.
// Local X runs from the north-east to the south-west, +Z points into Orlik.
export const anchor = [-283.92, 225.02]
const dx = -39.25,
  dz = 39.15,
  length = Math.hypot(dx, dz)
export const co = dx / length,
  si = dz / length
export const toRiver = (x, z) => [anchor[0] + co * x - si * z, anchor[1] + si * x + co * z]
export const fromRiver = (x, z) => [
  co * (x - anchor[0]) + si * (z - anchor[1]),
  -si * (x - anchor[0]) + co * (z - anchor[1]),
]
const clamp = (x) => Math.min(1, Math.max(0, x))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const length2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const lerp = (a, b, t) => a + (b - a) * t

// Appendix 1 of Oryol region decree No. 469 (16 Aug 2022), MSK-57,
// [north, east]. These are *protection zones*, NOT wall dimensions.
// Match the shoreline of the ZOL to the one straight segment of the OSM
// river polygon facing the site. Co-register centres and directions without
// scale distortion. This local fit does not claim an EPSG transformation.
const zol = [
  [357948.53, 1289269.82],
  [357954.98, 1289263.2],
  [358023.59, 1289332.0],
  [358016.01, 1289339.33],
]
const oz2 = [[357943.57, 1289274.91], zol[0], zol[3], [358010.92, 1289344.27]]
const a = fromRiver(-289.94, 196.48),
  b = fromRiver(-360.04, 264.56)
const s = length2(a, b),
  L = length2(zol[1], zol[2]),
  bias = (s - L) / 2
const toLocal = ([n, e]) => {
  const nx = (zol[1][0] - zol[2][0]) / L,
    ex = (zol[1][1] - zol[2][1]) / L
  const p = (n - zol[2][0]) * nx + (e - zol[2][1]) * ex + bias
  const q = (e - zol[2][1]) * nx - (n - zol[2][0]) * ex
  return [
    a[0] + (p * (b[0] - a[0]) - q * (b[1] - a[1])) / s,
    a[1] + (p * (b[1] - a[1]) + q * (b[0] - a[0])) / s,
  ]
}
export const registration = {
  zol,
  oz2,
  zolLocal: zol.map(toLocal),
  oz2Local: oz2.map(toLocal),
  surveyLength: L,
  osmLength: s,
  endpointResidual: bias,
}
const line = ([x, z], [X, Z], t) => lerp(z, Z, (t - x) / (X - x))
export const bankEdge = (x) => line(a, b, x)
export const roadEdge = (x) => line(registration.zolLocal[3], registration.zolLocal[0], x)
// OSM w640329169 fronting the bank, 3 m between paver edges. The
// stone cap and the turf break are distinct from the OSM shoreline.
export const bankWalk = (x) => (x < 63.2 ? 22.29 + 0.00694 * (x + 75.17) : 23.25 + 0.06345 * (x - 63.2))
export const parkEdge = (x) =>
  x < -11.5097
    ? 51.4426 - 0.00763 * (x + 11.5097)
    : x < 42.049
      ? 51.4426 + 0.03569 * (x + 11.5097)
      : 53.3542 + 0.12285 * (x - 42.049)
export const parkCrest = (x) => 63.7 + 0.0016 * (x + 27)
export const parkWalk = (x) => (x < 41.4 ? 55.994 + 0.0138 * (x - 41.4) : 55.994 + 0.113 * (x - 41.4))

export function surveyY(x, z, bare) {
  const [u, v] = fromRiver(x, z)
  if (u < -99 || u > 93 || v < -51 || v > 87) return bare
  const shoreline = bankEdge(u),
    high = roadEdge(u),
    bottom = parkEdge(u)
  if (v < 39) {
    // Right bank: street crown, upper walk, photographed turf break and
    // concrete toe. Widths are horizontal distances, heights are approximate.
    const blend = smooth((u + 99) / 31) * smooth((93 - u) / 22) * smooth((v + 51) / 34) * smooth((38 - v) / 9)
    // Continue the path height across the entire paved width; preserve a
    // sloped bed under the steps rather than pushing grass through the treads.
    const top = high + 1.35
    const toe = Math.min(shoreline - 0.5, bankWalk(u) - 1.48)
    const stair = smooth((3.73 - Math.abs(u - 63.1)) / 1.34)
    const foot = lerp(toe, 23.25, stair)
    const y =
      v < high
        ? -4.1 - 0.007 * Math.max(0, v)
        : v < top
          ? -4.1 - 0.007 * high
          : v < foot
            ? lerp(-4.1 - 0.007 * high, -5.75, clamp((v - top) / (foot - top)))
            : -5.75
    return lerp(bare, y, blend)
  }
  // Left bank: lower, unrailed path in front of the steep planted face.
  const weight = smooth((u + 97) / 30) * smooth((74 - u) / 29) * smooth((v - 40) / 8) * smooth((83 - v) / 14)
  const crest = parkCrest(u),
    edge = parkWalk(u) + 1.62
  const y =
    v < edge
      ? -5.79 + 0.006 * Math.max(0, v - bottom)
      : v < crest - 1.08
        ? lerp(-5.76, -4.31, clamp((v - edge) / (crest - 1.08 - edge)))
        : -4.31 + 0.007 * Math.max(0, v - crest)
  const stair = smooth((3.8 - Math.abs(u - 41.1)) / 1.48)
  const bedding = lerp(-5.77, -4.31, clamp((v - 56.05) / (63.76 - 56.05)))
  return lerp(bare, lerp(y, bedding, stair), weight)
}
// Each marked 4 m terrain cell receives a conforming 4×4 subdivision.
// Unrefined neighbours share linearly interpolated edge elevations.
export function refine({ nx, nz, ox, oz, grid, raw }) {
  const cells = new Map(),
    d = 4
  const x0 = Math.floor((-455 - ox) / d),
    x1 = Math.ceil((-190 - ox) / d)
  const z0 = Math.floor((96 - oz) / d),
    z1 = Math.ceil((334 - oz) / d)
  for (let j = z0; j < z1; j++)
    for (let i = x0; i < x1; i++) {
      const [u, v] = fromRiver(ox + d * i + 2, oz + d * j + 2)
      if (u < -91 || u > 88 || i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) continue
      if ((v > -1 && v < 33) || (v > 45 && v < 75)) cells.set(j * nx + i, new Float32Array(25))
    }
  for (const [k, h] of cells) {
    const x0 = ox + (k % nx) * d,
      z0 = oz + Math.floor(k / nx) * d
    for (let b = 0; b <= d; b++)
      for (let a = 0; a <= d; a++) {
        const x = x0 + a,
          z = z0 + b
        let y
        if (!a && !cells.has(k - 1)) y = lerp(grid[k], grid[k + nx], b / d)
        else if (a === d && !cells.has(k + 1)) y = lerp(grid[k + 1], grid[k + 1 + nx], b / d)
        else if (!b && !cells.has(k - nx)) y = lerp(grid[k], grid[k + 1], a / d)
        else if (b === d && !cells.has(k + nx)) y = lerp(grid[k + nx], grid[k + 1 + nx], a / d)
        else y = raw(x, z)
        h[b * 5 + a] = y
      }
  }
  return cells
}
export function localHeight(h, u, v) {
  const x = u * 4,
    z = v * 4,
    i = Math.min(3, Math.floor(x)),
    j = Math.min(3, Math.floor(z)),
    k = j * 5 + i
  const a = x - i,
    b = z - j,
    l = h[k],
    r = h[k + 1],
    d = h[k + 5],
    s = h[k + 6]
  return a + b <= 1 ? l + (r - l) * a + (d - l) * b : s + (r - s) * (1 - b) + (d - s) * (1 - a)
}
