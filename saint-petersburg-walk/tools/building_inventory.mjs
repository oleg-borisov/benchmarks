// Offline authoring tool. The renderer does not import the evidence register.
import * as T from 'three'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { segmentDistance2 } from '../src/geography.js'
import { columnProfiles } from '../src/column-stereo-data.js'
import { places } from './inventory_stops.mjs'
import { addFrontages } from '../src/frontages.js'

const file = path => new URL('../' + path, import.meta.url)
const json = path => JSON.parse(readFileSync(file(path)))
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')

// These are the dedicated volumes that actually intersect data/buildings.json.
// Multiple polygons form a single ensemble; none is a complete measured scan.
const dedicated = {
  r69424: 'WINTER-PALACE.md',
  r2000648: 'LANDMARKS.md',
  r1453435: 'STAFF-SOLID.md', r1453436: 'STAFF-SOLID.md', w309796655: 'STAFF-SOLID.md',
  w100016301: 'STAFF-SOLID.md', w102048766: 'STAFF-SOLID.md',
  r2612859: 'ADMIRALTY.md', r3229838: 'ADMIRALTY.md', r11763697: 'KAZAN.md',
}

const frontageDocs = {
  w41289421: 'GUARDS.md',
  w102305449: 'SINGER.md',
  r1027340: 'NEVSKY-1.md', w102157005: 'KOTOMIN.md',
  r969622: 'NEVA-R4.md', r17343294: 'NEVA-R4.md',
  w100550185: 'MOIKA-R4.md', w100613291: 'MOIKA-R4.md',
  w100613660: 'MOIKA-R4.md', w100616697: 'MOIKA-R4.md',
  r7087428: 'CHICHERIN.md',
}

function nearestStop(ring) {
  let nearest = Infinity, stop
  for (const { x, z, name } of places) {
    for (let i = 0; i < ring.length; i++) {
      const d = segmentDistance2(x, z, ring[i], ring[(i + 1) % ring.length])
      if (d < nearest) {
        nearest = d
        stop = name
      }
    }
  }
  return { stop, distanceM: Math.round(Math.sqrt(nearest)) }
}

export function buildInventory() {
  const raw = readFileSync(file('data/buildings.json'))
  const buildings = JSON.parse(raw)
  const sources = json('data/building-sources.json')
  const scene = new T.Scene()
  const models = structuredClone(buildings)
  addFrontages(T, scene, null, models)
  const counts = new Map()
  const contours = buildings.map((b, index) => {
    const { id } = b
    const part = (counts.get(id) || 0) + 1
    counts.set(id, part)
    const used = models[index].cityFacadeEdges
    if (used && dedicated[id]) throw Error('Two paths claim contour ' + id)
    const evidence = sources.objects[id]?.files || []
    const row = {
      id, part, osm: 'https://www.openstreetmap.org/' + (id[0] === 'w' ? 'way/' : 'relation/') + id.slice(1),
      ...(b.name ? { name: b.name } : {}),
      ...(b.street ? { address: [b.street, b.number].filter(Boolean).join(', ') } : {}),
      model: dedicated[id] ? 'landmark' : used?.size ? 'individual-frontage' : 'footprint',
      mapped: ['height', 'levels', 'material', 'color', 'roof'].filter(key => b[key] != null),
      fileCandidates: evidence.length,
      ...nearestStop(b.rings[0]),
    }
    if (dedicated[id]) row.study = dedicated[id]
    if (used?.size) {
      row.study = frontageDocs[id] || 'CITY-MODELS.md'
      row.outerEdges = [...used].sort((a, b) => a - b)
    }
    return row
  })
  // Prioritize data collection, not a fictional confidence score. Do not equate
  // two photos with a stereo pair. Near viewing stops are grouped first, then
  // multiple candidate files beat one, which beats an empty source record.
  const queue = contours.filter(c => c.model === 'footprint')
  queue.sort((a, b) =>
    Math.floor(a.distanceM / 150) - Math.floor(b.distanceM / 150) ||
    Math.min(2, b.fileCandidates) - Math.min(2, a.fileCandidates) ||
    a.distanceM - b.distanceM)
  queue.forEach((c, i) => { c.researchRank = i + 1 })
  const column = 'src/column-stereo-data.js'
  const mesh = 'public/assets/arch/inner-relief.glb'
  return {
    version: 1,
    attribution: '© OpenStreetMap contributors, ODbL 1.0; see GEODATA.md',
    footprintsSha256: sha256(raw),
    sources: 'data/building-sources.json',
    summary: {
      contours: contours.length, distinctOsmIds: counts.size,
      footprint: queue.length,
      individualFrontage: contours.filter(c => c.model === 'individual-frontage').length,
      individualSpans: scene.userData.frontageStats.elevations,
      landmark: contours.filter(c => c.model === 'landmark').length,
      withFileCandidates: contours.filter(c => c.fileCandidates > 0).length,
      multipleFileCandidates: contours.filter(c => c.fileCandidates > 1).length,
      uniqueFiles: new Set(Object.values(sources.objects).flatMap(o => (o.files || []).map(f => f.sha1))).size,
    },
    // Record a physical component once, not as the survey of its parent or its mirror.
    components: [{
      host: 'w100016301', scope: 'left relief', method: 'multi-view-surface',
      asset: mesh, sha256: sha256(readFileSync(file(mesh))), study: 'ARCH-RELIEF.md',
    }, {
      host: 'r2000648', scope: Object.keys(columnProfiles), method: 'multi-view-reliefs',
      asset: column, sha256: sha256(readFileSync(file(column))), study: 'COLUMN-STEREO.md',
    }],
    contours,
  }
}

export function serialize({ contours, ...header }) {
  // One line per polygon, in the same order as buildings.json, for compact diffs.
  return JSON.stringify(header, null, 2).slice(0, -2) +
    ',\n  "contours": [\n    ' + contours.map(c => JSON.stringify(c)).join(',\n    ') + '\n  ]\n}\n'
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const data = buildInventory()
  writeFileSync(file('data/building-inventory.json'), serialize(data))
  console.log(data.summary)
  console.table(data.contours.filter(c => c.researchRank <= 12)
    .sort((a, b) => a.researchRank - b.researchRank)
    .map(({ researchRank, id, address, name, distanceM, fileCandidates }) =>
      ({ researchRank, id, name, address, distanceM, fileCandidates })))
}
