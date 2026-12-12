// Rebuild the public evidence manifest from exactly the same source packs and
// source map as the app. No browser, network or second inventory of addresses.
import { readFileSync, writeFileSync } from 'node:fs'
import { itinerary } from '../src/walk.js'
import { sightLines } from './visibility.mjs'
import { Group, Texture } from 'three'
import { assemble } from '../src/capture/index.js'
import { CORE, createLand, bounds } from '../src/land.js'
import map from '../data/map.json' with { type: 'json' }
import dem from '../data/dem.json' with { type: 'json' }
const read = (file) => readFileSync(new URL('../public/cathedral-capture/' + file, import.meta.url))
const load = async () => [
  JSON.parse(read('control.json')),
  Uint8Array.from(read('sky.bin')).buffer,
  Uint8Array.from(read('relief.bin')).buffer,
  new Texture(),
]
const land = createLand(map, dem, true),
  visibility = sightLines(map, land)
const world = await assemble(new Group(), { map, land, quality: 'low', textures: {}, load }, true)
const records = world.records
const surveyed = new Map(records.map((row) => [row.id, row]))
const all = [...map.buildings, ...map.ways, ...map.areas, ...map.points]
const items = []
const seen = new Set()
function register(o, key = o.id) {
  if (seen.has(key)) return
  const item = surveyed.get(key)
  const bbox = bounds(Array.isArray(o.p[0]) ? o.p : [o.p])
  const [x0, z0, x1, z1] = bbox
  const footprint = key === o.id && map.buildings.includes(o)
  const inCore = x0 <= CORE[2] && z0 <= CORE[3] && x1 >= CORE[0] && z1 >= CORE[1]
  const status = item
    ? 'partial'
    : o.id === 'w96769923'
      ? 'skyline'
      : o.t.building === 'roof'
        ? 'not-modeled'
        : 'footprint'
  const sites = {
    w120309894: 'Одноэтажная пристройка у Почтового переулка',
    w1446219252: 'Общественный туалет у Богоявленского собора',
  }
  const address = [o.t['addr:street'], o.t['addr:housenumber']].filter(Boolean).join(', ')
  const label = [o.t.name, address].filter(Boolean).join(' · ') || sites[o.id] || 'Контур ' + o.id
  const osm =
    'https://www.openstreetmap.org/' + { w: 'way', n: 'node', r: 'relation' }[o.id[0]] + '/' + o.id.slice(1)
  const view = footprint && inCore ? visibility(o) : null
  items.push({
    id: o.id,
    name: item?.name || label,
    status,
    inCore,
    footprint,
    bbox,
    osm,
    ...(view ? { view } : {}),
    ...item,
  })
  seen.add(key)
}
for (const o of map.buildings) register(o)
for (const item of records)
  if (!seen.has(item.id)) {
    const feature = all.find((f) => f.id === item.id.split(':')[0])
    if (!feature) throw Error('Missing georeference ' + item.id)
    register(feature, item.id)
  }
function counts(list) {
  const b = list.filter((i) => i.footprint)
  return {
    footprints: b.length,
    photoSupported: b.filter((i) => i.status === 'partial').length,
    background: b.filter((i) => i.status === 'footprint').length,
    removed: b.filter((i) => i.status === 'removed').length,
    skyline: b.filter((i) => i.status === 'skyline').length,
    absent: b.filter((i) => i.status === 'not-modeled').length,
    otherSurveys: list.length - b.length,
  }
}
function canonical(s) {
  return decodeURI(s.url).replaceAll(' ', '_')
}
const commons = (role) =>
  new Set(
    records.flatMap((r) =>
      r.sources
        .filter((s) => s.url.startsWith('https://commons.wikimedia.org/') && (!role || s.role === role))
        .map(canonical),
    ),
  )
const result = {
  schema: 1,
  coordinates: {
    ...map.meta,
    bounds: undefined,
    extent: map.meta.bounds,
    walkBounds: CORE,
    method: 'core if feature bbox intersects walkBounds; metres east/south, see data/map.json',
  },
  counts: {
    all: counts(items),
    walk: counts(items.filter((x) => x.inCore)),
    references: commons().size,
    textureReferences: commons('texture').size,
  },
  zones: Object.keys(world.packs),
  route: itinerary(map, land).map((p) => p.map((x) => Math.round(x * 100) / 100)),
  meaning: {
    removed:
      'Снос подтверждён документально: объём и преграда исключены. Исходный контур сохранён только в реестре.',
    partial:
      'Есть локальные данные. Не означает, что весь объём покрыт съёмкой. См. observed, inferred, missing.',
    footprint:
      'Форма по карте; этажность по тегу либо оценке. Цвет, оконные ряды и кровля условные. Фотоматериала объекта нет.',
    skyline: 'Силуэт дальней церкви вручную по снимкам, не фотоскан.',
    'not-modeled': 'Есть на карте, нет собственной геометрии.',
  },
  mapLicense: {
    author: '© OpenStreetMap contributors',
    license: 'ODbL 1.0',
    url: 'https://www.openstreetmap.org/copyright',
  },
  items,
}
console.log(result.counts)
const output = new URL('../data/coverage.json', import.meta.url)
const json = JSON.stringify(result, null, 2) + '\n'
if (process.argv.includes('--check')) {
  if (readFileSync(output, 'utf8') !== json) throw Error('Refresh data/coverage.json: npm run coverage')
} else writeFileSync(output, json)

const inventory = items
  .filter((i) => i.view)
  .sort(
    (a, b) =>
      a.view.priority.localeCompare(b.view.priority) ||
      (a.view.direct ?? a.view.distance) - (b.view.direct ?? b.view.distance),
  )
function line(cells) {
  return cells
    .map(
      (c) =>
        '"' +
        String(c)
          .replaceAll('"', '""')
          .replace(/^[=+@-]/, (v) => "'" + v) +
        '"',
    )
    .join(';')
}
const rows = inventory.map((i) =>
  line([
    i.id,
    i.name,
    i.view.priority,
    i.view.distance,
    i.view.direct ?? '',
    i.view.from?.[2] ?? '',
    i.status,
    (i.sources || [])
      .filter((s) => !s.url.startsWith('https://www.openstreetmap.org/'))
      .map((s) => s.url)
      .join(' ') || 'Нет проверенной привязки фото в сборке',
    i.osm,
  ]),
)
const csv =
  '\uFEFF' +
  [
    line([
      'OSM',
      'Название / адрес',
      'Приоритет',
      'От маршрута, м',
      'Ближайший прямой вид, м до стены',
      'От начала маршрута, м',
      'Модель',
      'Снимки и источники для сверки',
      'Карта',
    ]),
    ...rows,
  ].join('\n') +
  '\n'
const dest = new URL('../data/coverage.csv', import.meta.url)
if (process.argv.includes('--check')) {
  if (readFileSync(dest, 'utf8') !== csv) throw Error('Refresh data/coverage.csv: npm run coverage')
} else writeFileSync(dest, csv)
for (const pr of ['P1', 'P2', 'P3', 'P4'])
  console.log(
    pr,
    'all',
    inventory.filter((x) => x.view.priority === pr).length,
    'missing',
    inventory.filter((x) => x.status === 'footprint' && x.view.priority === pr).length,
  )
