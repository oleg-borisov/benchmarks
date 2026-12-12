// Plan axes and vertical anchors, not surveyed point coordinates. See SINGER.md.
// Pixel marks on the two different, independently scaled elevations of 1904.
// Use the actual wall length at runtime rather than assuming a common raster scale.
export const singerPlan = Object.freeze({
  nevsky: { left: 15, right: 12, start: 405, end: 870, axes: [456, 541, 637, 731, 818] },
  canal: { left: 8, right: 6, start: 210, end: 1143, axes: [259, 347, 448, 550, 636, 726, 815, 909, 966, 1040, 1106] },
  corner: { left: 12, right: 8, start: 0, end: 1, axes: [.5] },
  belt: 8.08, attic: 20.25, eave: 23.28, mansard: 27.86,
  lantern: 27.52, globeCentre: 40.94, globeDiameter: 2.8,
})

export function singerAxes(face, length) {
  const {start, end, axes} = singerPlan[face]
  return axes.map(px => length * (px - start) / (end - start))
}

// The short OSM chords 12-11-10-9-8 trace an arc. Join both wings tangentially
// rather than cutting across the corner, and use concentric offsets for its reveal.
export function roundCorner(chord) {
  const half = .8068
  const radius = chord / (2 * Math.sin(half))
  const length = 2 * radius * half
  const bend = ([s,y,d]) => {
    const theta = s/radius - half
    return [chord/2 + (radius+d)*Math.sin(theta), y, (radius+d)*Math.cos(theta)-radius*Math.cos(half)]
  }
  return {length, radius, bend}
}
