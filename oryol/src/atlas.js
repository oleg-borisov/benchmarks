import { stops, itinerary } from './walk.js'
import { CORE } from './land.js'

export function atlas(canvas, container, map, land, visit) {
  const stroll = itinerary(map, land)
  const c = canvas.getContext('2d')
  const [x0, z0, x1, z1] = CORE
  const toMap = ([x, z]) => [(x - (x0 + x1) / 2) * 0.547 + 320, (z - (z0 + z1) / 2) * 0.53 + 323]
  const line = (p, fill, stroke, width) => {
    c.beginPath()
    for (const point of p) c.lineTo(...toMap(point))
    if (fill) {
      c.closePath()
      c.fillStyle = fill
      c.fill()
    }
    if (stroke) {
      c.lineWidth = width
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  const dot = (x, y, r, fill) => {
    c.fillStyle = fill
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  const marks = stops.map((stop, i) => {
    const button = document.createElement('button')
    const index = document.createElement('b')
    index.textContent = String(i + 1).padStart(2, '0')
    button.append(index, stop.title)
    button.onclick = () => visit(stop)
    container.append(button)
    return toMap(stop.at)
  })
  canvas.onclick = (e) => {
    const rect = canvas.getBoundingClientRect()
    const x = ((e.clientX - rect.x) * canvas.width) / rect.width,
      y = ((e.clientY - rect.y) * canvas.height) / rect.height
    const distances = marks.map(([u, v]) => Math.hypot(u - x, v - y))
    const nearest = Math.min(...distances)
    if (nearest < 41) visit(stops[distances.indexOf(nearest)])
  }
  return (player) => {
    c.fillStyle = '#353632'
    c.fillRect(0, 0, 640, 646)
    for (const { p, t } of map.areas) {
      if (t.water === 'river') line(p, '#597b83')
      else if (t.leisure === 'park' || t.landuse === 'grass') line(p, '#3e5040')
    }
    for (const { p, t } of map.ways)
      if (t.highway)
        line(p, null, t.highway === 'footway' ? '#565852' : '#7a766a', t.highway === 'footway' ? 1.1 : 3.1)
    for (const { p } of map.buildings) line(p, '#888276')
    line(stroll, null, '#f3bd72', 4.15)
    const [xa, za] = toMap([x0, z0]),
      [xb, zb] = toMap([x1, z1])
    c.strokeStyle = '#eee2bb62'
    c.lineWidth = 1.5
    c.setLineDash([6, 8])
    c.strokeRect(xa, za, xb - xa, zb - za)
    c.setLineDash([])
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#efeee7'
    c.font = 'italic 22px Georgia'
    c.fillText('Ока', 508, 232)
    c.fillText('Орлик', 254, 446)
    c.font = '600 21px Arial'
    marks.forEach(([u, v], i) => {
      dot(u, v, 20, '#2c2927')
      dot(u, v, 17, '#e5bf7d')
      c.fillStyle = '#33271a'
      c.fillText(i + 1, u, v + 1)
    })
    const [x, y] = toMap([player.x, player.z])
    c.save()
    c.translate(x, y)
    c.rotate(-player.yaw)
    c.beginPath()
    c.moveTo(0, -26)
    c.lineTo(7, -13)
    c.lineTo(-7, -13)
    c.fillStyle = 'white'
    c.fill()
    dot(0, 0, 11, 'white')
    dot(0, 0, 7, '#d05a3c')
    c.restore()
    c.font = '20px Arial'
    c.fillStyle = 'white'
    c.fillText('С ↑', 42, 38)
    c.fillRect(25, 615, 55, 3)
    c.fillText('100 м', 53, 599)
    c.font = '18px Arial'
    c.fillText('© OpenStreetMap', 551, 622)
  }
}
