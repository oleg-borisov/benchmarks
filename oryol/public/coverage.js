// The map, the registry and the street-level view share the same OSM ids.
const $ = (q) => document.querySelector(q),
  map = $('#map'),
  details = $('#details'),
  list = $('#list')
function add(parent, tag, value) {
  const child = document.createElement(tag)
  if (value !== undefined) child.textContent = value
  parent.append(child)
  return child
}
function link(parent, title, url) {
  if (!/^(https:\/\/|\.\/)/.test(url)) return
  const a = add(parent, 'a', title)
  a.href = url
  a.rel = 'noopener'
  a.target = '_blank'
}
function svg(tag, attrs) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value)
  map.append(el)
  return el
}
const load = async (path) => {
  const r = await fetch('./data/' + path + '.json')
  if (!r.ok) throw Error(path)
  return r.json()
}
const simplify = (v) => v.toLowerCase().replaceAll('ё', 'е')
const polygon = (points) => 'M' + points.map((p) => p.join(',')).join('L')
async function start() {
  const [db, geo] = await Promise.all([load('coverage'), load('map')])
  const { walk, all } = db.counts
  $('#summary').textContent =
    'В зоне прогулки: ' +
    walk.footprints +
    ' контуров зданий. Из них ' +
    walk.photoSupported +
    ' частично восстановлены по снимкам, ' +
    walk.background +
    ' показаны по плану' +
    (walk.removed ? ', ' + walk.removed + ' исключено после сноса' : '') +
    '. Мосты, берега, детали и ограды учтены отдельно.'
  const byId = new Map([...geo.buildings, ...geo.ways, ...geo.areas].map((o) => [o.id, o]))
  const order = (o) => (o.status === 'partial' ? 0 : o.status === 'removed' ? 1 : 2)
  const rows = [...db.items].sort(
    (a, b) =>
      order(a) - order(b) ||
      (a.view?.direct ?? 9999) - (b.view?.direct ?? 9999) ||
      a.name.localeCompare(b.name, 'ru'),
  )
  let selected = location.hash.slice(1) || 'w1212664645'
  if (rows.some((r) => r.id === selected && !r.inCore)) $('#area').value = 'all'
  const shapes = new Map(),
    buttons = new Map()
  function select(row) {
    details.replaceChildren()
    shapes.get(selected)?.classList.remove('selection')
    buttons.get(selected)?.removeAttribute('aria-current')
    if (!row) {
      add(details, 'p', 'Нет совпадений. Попробуйте другой адрес.')
      return
    }
    selected = row.id
    history.replaceState(null, '', '#' + selected)
    shapes.get(selected)?.classList.add('selection')
    buttons.get(selected)?.setAttribute('aria-current', 'true')
    add(details, 'h2', row.name)
    const byline = add(details, 'small')
    link(byline, row.id, row.osm)
    if (row.view)
      byline.append(
        ' · ' +
          row.view.priority +
          ' · ' +
          (row.view.direct !== null ? 'до стены ' + row.view.direct + ' м' : 'нет прямой линии в плане'),
      )
    add(details, 'p', db.meaning[row.status])
    for (const [key, label] of [
      ['observed', 'Видно на снимках и плане'],
      ['inferred', 'Реконструкция по косвенным данным'],
      ['missing', 'Нет данных'],
    ]) {
      if (!row[key]?.length) continue
      const p = add(details, 'p')
      add(p, 'strong', label + ': ')
      p.append(row[key].join('; ') + '.')
    }
    if (row.sources?.length) {
      const d = add(details, 'details')
      add(d, 'summary', 'Источники: ' + row.sources.length)
      const ul = add(d, 'ul')
      for (const s of row.sources) {
        const li = add(ul, 'li')
        link(li, s.author, s.url)
        li.append(
          ' · ' +
            s.license +
            ' · ' +
            ({ texture: 'материал', geometry: 'форма', validation: 'сверка' }[s.role] ?? s.role),
        )
      }
      link(d, 'Подробности и обработка', './sources.html#' + row.zone + '-capture')
    }
  }
  function filter() {
    const near = $('#area').value === 'near',
      kind = $('#filter').value,
      q = simplify($('#search').value.trim())
    const hits = rows.filter(
      (o) =>
        (!near || o.inCore) &&
        (!kind ||
          (kind === 'gaps' ? o.status === 'footprint' && o.view?.priority === 'P1' : o.status === kind)) &&
        simplify(o.name + ' ' + o.id).includes(q),
    )
    $('#found').textContent = 'В списке: ' + hits.length + ' · с учётом отдельных элементов'
    buttons.clear()
    list.replaceChildren()
    for (const row of hits) {
      const button = add(list, 'button')
      add(button, 'span', row.status === 'partial' ? '●' : row.status === 'removed' ? '×' : '○')
      button.append(row.name)
      button.onclick = () => select(row)
      buttons.set(row.id, button)
    }
    select(hits.find((x) => x.id === selected) || hits[0])
  }
  function redraw() {
    const { walkBounds, extent } = db.coordinates
    const near = $('#area').value === 'near'
    const [x, z, u, v] = near ? walkBounds : extent
    const width = u - x,
      height = v - z
    map.replaceChildren()
    shapes.clear()
    map.setAttribute('viewBox', [x - 9, z - 9, width + 18, height + 18].join(' '))
    for (const f of geo.areas.filter((o) => o.t.natural === 'water'))
      svg('path', { d: polygon(f.p) + 'Z', fill: '#355867' })
    for (const r of geo.ways.filter((o) => o.t.highway))
      svg('path', {
        d: polygon(r.p),
        fill: 'none',
        stroke: '#435049',
        'stroke-width': /^(footway|path)$/.test(r.t.highway) ? 1.8 : 4,
      })
    for (const row of [...rows].reverse()) {
      if ((near && !row.inCore) || row.id.includes(':')) continue
      const shape = byId.get(row.id)
      if (!shape) continue
      const fill = row.status === 'partial' ? '#84ccaf' : row.status === 'removed' ? '#bc6b6b' : '#9a9d8b'
      const el = svg('path', {
        'data-id': row.id,
        d: polygon(shape.p) + (row.footprint ? 'Z' : ''),
        fill: row.footprint ? fill : 'none',
        stroke: row.footprint ? '#252d29' : fill,
        'stroke-width': row.footprint ? 0.85 : 5,
      })
      shapes.set(row.id, el)
      el.onclick = () => {
        for (const key of ['#filter', '#search']) $(key).value = ''
        selected = row.id
        filter()
        buttons.get(selected)?.scrollIntoView({ block: 'nearest' })
        if (innerWidth < 740) details.scrollIntoView({ block: 'start' })
      }
    }
    svg('rect', {
      x: walkBounds[0],
      y: walkBounds[1],
      width: walkBounds[2] - walkBounds[0],
      height: walkBounds[3] - walkBounds[1],
      fill: 'none',
      stroke: '#bbd0b5',
      'stroke-dasharray': '7 7',
      'stroke-width': 1.4,
      'pointer-events': 'none',
    })
    svg('path', {
      d: polygon(db.route),
      fill: 'none',
      stroke: '#ffcc82',
      'stroke-width': near ? 4 : 8,
      'pointer-events': 'none',
    })
    filter()
  }
  $('#search').oninput = filter
  $('#filter').onchange = filter
  $('#area').onchange = redraw
  redraw()
}
start().catch((e) => {
  $('#summary').textContent = 'Не удалось прочитать карту. Откройте реестр CSV.'
  console.error(e)
})
