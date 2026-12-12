// Short-range local tangent plane supplied by the OSM data builder. +Z points south.
export const project = (lon, lat) => [(lon - 30.31581635) * 55902, (59.93904325 - lat) * 111411]
export const extent = [-1219, -876, 1231, 1100]
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export const direction = (x, z, targetX, targetZ) => Math.atan2(x - targetX, z - targetZ)
export const colorHash = id => [...String(id)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7)
export function random(seed = 7) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function bounds(points) {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
  for (const [x, z] of points) {
    left = Math.min(left, x); top = Math.min(top, z)
    right = Math.max(right, x); bottom = Math.max(bottom, z)
  }
  return [left, top, right, bottom]
}
export function inside(x, z, loop) {
  let hit = false
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [a, b] = loop[i], [c, d] = loop[j]
    if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) hit = !hit
  }
  return hit
}
export function contains(x, z, rings) {
  return inside(x, z, rings[0]) && !rings.slice(1).some(r => inside(x, z, r))
}
export function segmentDistance2(x, z, [a, b], [c, d]) {
  const u = c - a, v = d - b
  const t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v || 1), 0, 1)
  return (x - a - t * u) ** 2 + (z - b - t * v) ** 2
}
const key = (i, j) => i * 65536 + j
class Index {
  constructor() { this.cells = new Map() }
  add(item, [a, b, c, d], pad = 0.6) {
    for (let i = Math.floor((a - pad) / 28); i <= Math.floor((c + pad) / 28); i++) {
      for (let j = Math.floor((b - pad) / 28); j <= Math.floor((d + pad) / 28); j++) {
        const cell = key(i, j)
        if (!this.cells.has(cell)) this.cells.set(cell, [])
        this.cells.get(cell).push(item)
      }
    }
  }
  near(x, z) { return this.cells.get(key(Math.floor(x / 28), Math.floor(z / 28))) || [] }
}
export class Walkable {
  constructor(limit) {
    this.limit=limit
    this.walls = new Index()
    this.water = new Index()
    this.bridges = new Index()
    this.bollards = new Index()
  }
  obstacle(rings) {
    if (!rings?.[0]?.length) return
    this.walls.add(rings, bounds(rings[0]))
  }
  post(x, z, radius) {
    this.bollards.add({x,z,radius}, [x, z, x, z], radius + .6)
  }
  river(rings) { this.water.add(rings, bounds(rings[0])) }
  bridge(rings) { this.bridges.add(rings, bounds(rings[0])) }
  inWater(x,z) {
    return this.water.near(x,z).some(r => contains(x,z,r)) && !this.bridges.near(x,z).some(r => contains(x,z,r))
  }
  clear(x, z, radius = .34) {
    const [a,b,c,d] = extent
    if (!Number.isFinite(x)||!Number.isFinite(z)||x < a || z < b || x > c || z > d ||
      (this.limit&&!this.limit.contains(x,z,radius))||this.inWater(x,z)) return false
    for (const p of this.bollards.near(x,z)) {
      if ((x-p.x)**2 + (z-p.z)**2 < (p.radius+radius)**2) return false
    }
    for (const rings of this.walls.near(x,z)) {
      if (contains(x,z,rings)) return false
      for (const ring of rings) {
        for (let i=0, j=ring.length-1;i<ring.length;j=i++) {
          if (segmentDistance2(x,z,ring[i],ring[j]) < radius*radius) return false
        }
      }
    }
    return true
  }
  // Resolve short substeps, sliding along building walls instead of tunneling through them.
  move(p, dx, dz) {
    const n = Math.ceil(Math.hypot(dx,dz) / .22)
    if (!n) return
    dx /= n; dz /= n
    for (let step=0;step<n;step++) {
      if (this.clear(p.x+dx,p.z+dz)) {p.x+=dx; p.z+=dz; continue}
      if (this.clear(p.x+dx,p.z)) p.x+=dx
      if (this.clear(p.x,p.z+dz)) p.z+=dz
    }
  }
  nearest(x,z,maxDistance=40) {
    if (this.clear(x,z)) return [x,z]
    for (let r=.5;r<=maxDistance;r+=.5) {
      for (let i=0;i<32;i++) {
        const u=x+r*Math.cos(i*Math.PI/16),v=z+r*Math.sin(i*Math.PI/16)
        if (this.clear(u,v)) return [u,v]
      }
    }
    return null
  }
}
