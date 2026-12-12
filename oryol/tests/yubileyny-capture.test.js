import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { Raycaster, Vector3, SRGBColorSpace } from 'three'
import { createLand, JUBILEE as j } from '../src/land.js'
import {
  build,
  picketProjection,
  spanProjection,
  theatreColumn,
  theatreView,
} from '../src/capture/yubileyny.js'

const data = file => readFileSync(new URL('../' + file, import.meta.url))
const map = JSON.parse(data('data/map.json'))
const land = createLand(map, JSON.parse(data('data/dem.json')), true)
const { group, coverage, replaces } = await build({ land })
const [rail, supports, deck] = group.children
group.updateMatrixWorld(true)
const world = (u, y, v) => {
  const [x, z] = j.from(u, v)
  return new Vector3(x, y + j.y + 0.04, z)
}
const select = (distance, quality = 'balanced', moving = false, dusk = false) => {
  group.userData.update(world(distance, 1.58, 0), quality, moving, dusk)
  return group.children.map(m => m.geometry)
}

test('Юбилейный: оригинальные снимки, права и границы замены', () => {
  const photos = [
    [
      'iron-2023.jpg',
      'cc82c9d8e2be76ef6d9af9eeebe148ca4e079858155266798b6e30e9e3537ffe',
      'Достовалова Дарья',
      'CC BY-SA 4.0',
    ],
    [
      'abutment-2012.jpg',
      '98c204ee1eae1801def67994a8b1f31f5528fe346c45ec59067e8f1209604e41',
      'Vadim Zhivotovsky',
      'CC BY 3.0',
    ],
  ]
  const sources = coverage[0].sources.filter(s => s.role === 'texture')
  for (const [i, [name, hash, author, license]] of photos.entries()) {
    assert.equal(
      createHash('sha256')
        .update(data('public/yubileyny-capture/' + name))
        .digest('hex'),
      hash,
    )
    assert.equal(sources[i].author, author)
    assert.equal(sources[i].license, license)
    assert.ok(group.children[i].material.map.name.endsWith(name))
  }
  assert.equal(coverage.length, 1)
  assert.ok(coverage[0].observed.length && coverage[0].inferred.length && coverage[0].missing.length)
  assert.deepEqual(replaces, ['w33918330'])
  assert.deepEqual(
    replaces,
    coverage.map(item => item.id),
  )
  const way = map.ways.find(w => w.id === replaces[0])
  assert.equal(way.t['bridge:structure'], 'suspension')
  for (const [i, v] of [1, -1].entries()) {
    const [x, z] = way.p[i],
      pt = world(0, 0, (v * j.length) / 2)
    assert.ok(Math.hypot(pt.x - x, pt.z - z) < 0.001)
  }
  const contour = map.areas.find(a => a.id === 'w1133543599')
  assert.ok(contour.p.every(([x, z]) => Math.abs(Math.abs(j.to(x, z)[0]) - j.width / 2) < 0.1))
})

test('Юбилейный: точки привязки 2012 года и отложенные проекции 2023 года', () => {
  const errors = []
  for (const [x, y, z, px, py] of [
    [-1.95, 7, -18.95, 203, 97],
    [1.95, 7, -18.95, 248, 102],
    [-1.95, 0, -18.95, 207, 222],
    [1.95, 0, -18.95, 251, 219],
    ...[
      [255, 219],
      [305, 219],
      [359, 219],
      [421, 220],
      [487, 221],
      [562, 223],
      [643, 225],
      [737, 229],
      [845, 232],
    ].map(([u, v], k) => [-1.96, 0, 1.05 + 4 * (k - 4), u, v]),
  ]) {
    const [u, v] = spanProjection(x, y, z)
    errors.push(px - u, py - v)
  }
  for (const [i, py] of [197, 197, 197, 198, 199, 200, 202, 204].entries())
    errors.push(py - spanProjection(-1.6, (1.12 * 7) / 6.52, 1.05 + (i - 3) * 4)[1])
  assert.equal(errors.length, 34)
  assert.ok(Math.sqrt(errors.reduce((sum, e) => sum + e ** 2, 0) / errors.length) < 2.07)
  const holdout = [
    [3, 317],
    [7, 559.5],
    [11, 757],
    [15, 917],
  ]
  const err = holdout.map(([i, x]) => Math.abs(x - picketProjection(i)))
  assert.ok(err.reduce((a, b) => a + b) / 4 < 1.5)
  assert.ok(Math.max(...err) < 2.85)
})

test('Юбилейный: уровни, входы, непрерывный проход и просвет под щитами', () => {
  const ray = new Raycaster()
  const down = new Vector3(0, -1, 0)
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3()
  let probes = 0
  for (const [distance, q, budget] of [
    [0, 'native', 47000],
    [0, 'low', 18000],
    [120, 'balanced', 6500],
  ]) {
    const shapes = select(distance, q)
    assert.equal(shapes.length, 3)
    const tri = shapes.reduce((sum, g) => sum + g.index.count / 3, 0)
    assert.ok(tri < budget, tri + ' > ' + budget)
    for (const obj of group.children) {
      const { geometry: g, material: m } = obj
      const { position, uv } = g.attributes
      assert.equal(m.transparent, false)
      assert.equal(m.map.colorSpace, SRGBColorSpace)
      assert.equal(m.toneMapped, false)
      for (const attr of Object.values(g.attributes)) {
        assert.equal(attr.count, position.count)
        assert.ok(attr.array.every(Number.isFinite), obj.name)
      }
      if (obj !== deck)
        assert.ok(
          uv.array.every(v => v >= 0 && v <= 1),
          obj.name,
        )
      assert.ok(g.index.array.every(v => v < position.count))
      for (let i = 0; i < g.index.count; i += 3) {
        a.fromBufferAttribute(position, g.index.getX(i))
        b.fromBufferAttribute(position, g.index.getX(i + 1))
        c.fromBufferAttribute(position, g.index.getX(i + 2))
        assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-16, obj.name)
      }
    }
    for (const u of [-1.33, 0, 1.33])
      for (let i = 0; i <= 112; i++) {
        const v = (i / 112 - 0.5) * (j.length - 0.08)
        ray.set(world(u, 2.4, v), down)
        const hit = ray.intersectObjects([deck, supports], false)[0]
        assert.equal(hit?.object.name, deck.name, 'deck obstruction at ' + u + ',' + v)
        assert.ok(Math.abs(hit.distance - 2.4) < 0.001)
        probes++
      }
    for (const s of [-1, 1]) {
      const origin = world(0, 1.165, 1.88)
      ray.set(origin, world(s, 1.165, 1.88).sub(origin).normalize())
      const hit = ray.intersectObject(rail, false)[0]
      assert.ok(hit && Math.abs(hit.distance - 1.563) < 0.012)
      ray.set(world(0, 1.58, 1.05 + 20 * s), new Vector3(0, 1, 0))
      const sign = ray.intersectObject(supports, false)[0]
      assert.ok(sign && sign.distance > 2.25)
    }
  }
  assert.equal(probes, 1017)
})

test('Юбилейный: на границе уровней геометрия не мигает, освещение не меняет настил', () => {
  const near = select(0),
    medium = select(29),
    far = select(95)
  assert.notEqual(far[0], medium[0])
  assert.notEqual(near[0], medium[0])
  const ao = deck.material.aoMap
  assert.equal(ao.channel, 1)
  assert.ok(ao.image.data.some(x => x < 150) && ao.image.data.some(x => x === 255))
  const check = (d, expected, night) => {
    const actual = select(d, 'balanced', false, night)
    actual.forEach((g, i) => assert.equal(g, expected[i]))
    assert.equal(deck.material.aoMap, ao)
    assert.equal(deck.material.aoMapIntensity < 1, night)
  }
  check(62, far, true)
  check(50, medium, true)
  check(21, medium, false)
  check(16, near, true)
  check(23, near, false)
  for (const s of [-1, 1]) {
    group.userData.update(world(0, 1.6, s * (j.length / 2 + 1)), 'balanced', true, false)
    assert.equal(rail.geometry, near[0])
  }
})

test('Юбилейный: откосы не пересекаются с треугольниками травы на обоих берегах', () => {
  const ray = new Raycaster(),
    down = new Vector3(0, -1, 0)
  for (const distance of [0, 36, 125]) {
    select(distance)
    for (const s of [-1, 1])
      for (const dir of [-1, 1])
        for (let i = 0; i < 20; i++)
          for (let k = 0; k < 8; k++) {
            const u = dir * (3 + i * 0.46),
              v = s * ((s > 0 ? 16.67 : 14.45) + 0.65 * k)
            const origin = world(u, 3, v)
            ray.set(origin, down)
            const hit = ray.intersectObject(supports, false)[0]
            const gap = hit?.point.y - land.ground(origin.x, origin.z)
            assert.ok(gap > 0.045 && gap < 0.09, 'slope at ' + [u, v] + ' clearance ' + gap)
          }
  }
})

test('Магистрат: 42 проекции колонн на трёх датированных фотографиях', () => {
  // Coordinates on 960-pixel-wide working copies; one outer column is
  // hidden on each view and is not included in the numerical fit.
  const targets = [
    [
      439.5,
      [354.61, 374.82, 414.18, 465.6, 527.66, 571.28, 599.65],
      [
        [360.99, 309.01],
        [379.43, 301.21],
        [417.73, 296.6],
        [464.54, 293.05],
        [525.53, 294.47],
        [566.67, 299.79],
        [591.84, 307.23],
      ],
    ],
    [
      611.81,
      [513.61, 555.85, 615.54, 683.03, 753.28, 794.14, 815.72],
      [
        [514.53, 439.18],
        [557.69, 437.34],
        [614.16, 433.67],
        [678.44, 432.29],
        [748.23, 436.42],
        [789.55, 440.56],
        [808.37, 447.44],
      ],
    ],
    [
      628.45,
      [263.09, 288, 336.54, 413.44, 480.45, 531.14, 559.92],
      [
        [270.82, 458.78],
        [297.02, 452.76],
        [342.13, 445.89],
        [416.01, 443.74],
        [479.16, 445.89],
        [528.56, 450.18],
        [557.77, 459.21],
      ],
    ],
  ]
  let sum = 0,
    n = 0
  for (const [i, [base, lower, upper]] of targets.entries()) {
    for (let k = 0; k < 7; k++) {
      const [x, z] = theatreColumn(i === 2 ? k + 1 : k)
      for (const [y, u, v] of [
        [1.398, lower[k], base],
        [9.406, ...upper[k]],
      ]) {
        const [px, py] = theatreView(i, x, y, z)
        sum += (px - u) ** 2 + (py - v) ** 2
        n += 2
      }
    }
  }
  assert.equal(n, 84)
  assert.ok(Math.sqrt(sum / n) < 1.22)
})

test('Магистрат: два отдельных узла, 8 колонн, незакрытый двор и лицензии', async () => {
  const result = await build({ map, land, quality: 'low' })
  const [bridge, house] = result.group.children
  assert.deepEqual(result.replaces, ['w33918330', 'r1454632'])
  assert.deepEqual(
    result.coverage.map(c => c.id),
    result.replaces,
  )
  assert.equal(result.group.children.length, 2)
  assert.equal(house.children.length, 2)
  assert.equal(bridge.children.length, 3)
  assert.ok(bridge.position.distanceTo(house.position) > 270)
  assert.ok(result.coverage[1].inferred.length && result.coverage[1].missing.length)
  const textureSources = result.coverage[1].sources.filter(s => s.role === 'texture')
  for (const [i, [file, author, hash]] of [
    [
      'magistrate-2021.jpg',
      'Sergey Sebelev',
      '8e1a567aa597caacbb70df609cc2973526ac3871a45e95e48264c5d104a28d73',
    ],
    ['wing-2023.jpg', 'Sviraman', '3448de407b1e43d351572f598970037a6ff1da9eec3e3e29b750bd7467b80ccb'],
  ].entries()) {
    assert.equal(textureSources[i].author, author)
    assert.equal(textureSources[i].license, 'CC BY-SA 4.0')
    assert.ok(house.children[i].material.map.name.endsWith(file))
    assert.equal(
      createHash('sha256')
        .update(data('public/yubileyny-capture/' + file))
        .digest('hex'),
      hash,
    )
  }
  result.group.updateMatrixWorld(true)
  const ray = new Raycaster()
  for (const q of ['native', 'low']) {
    result.group.userData.update(house.position, q, false, false)
    const tri = house.children.reduce((sum, c) => sum + c.geometry.index.count / 3, 0)
    assert.ok(tri < (q === 'native' ? 19000 : 10500))
    for (const m of house.children) {
      const g = m.geometry
      assert.equal(m.material.map.colorSpace, SRGBColorSpace)
      assert.ok(g.attributes.uv.array.every(v => v >= 0 && v <= 1))
      assert.ok(g.attributes.position.array.every(Number.isFinite))
      assert.ok(g.index.array.every(v => v < g.attributes.position.count))
    }
    const inWorld = (x, y, z) => house.localToWorld(new Vector3(x, y, z))
    for (let i = 0; i < 8; i++) {
      const [x, z] = theatreColumn(i)
      const origin = inWorld(x, 4, z + 1.6)
      ray.set(origin, inWorld(x, 4, z).sub(origin).normalize())
      const hit = ray.intersectObject(house.children[0], false)[0]
      assert.ok(hit && Math.abs(hit.distance - 1.11) < 0.06, 'Column ' + i)
    }
    ray.set(inWorld(0, 40, -60), new Vector3(0, -1, 0))
    assert.equal(ray.intersectObject(house, true).length, 0)
    ray.set(inWorld(18, 40, -60), new Vector3(0, -1, 0))
    assert.ok(ray.intersectObject(house, true).length)
  }
  result.group.userData.dispose()
})

test('Магистрат: 16 независимых отметок осей на четвёртом снимке', () => {
  // The fourth camera uses the corners of the wings, top and foot of the
  // spire and the entrance. These 16 points did not set its pose.
  const lower = [354.25, 374.42, 411.7, 459.24, 519.08, 563.88, 592.95, 606.97]
  const upper = [
    [355.27, 364.16],
    [376.13, 360.4],
    [413.07, 357.33],
    [459.58, 355.96],
    [519.08, 358.35],
    [563.2, 359.72],
    [591.24, 363.14],
    [604.92, 364.85],
  ]
  let square = 0,
    worst = 0
  for (let i = 0; i < 8; i++) {
    const [x, z] = theatreColumn(i)
    for (const [h, u, v] of [
      [1.398, lower[i], 495.49],
      [9.406, ...upper[i]],
    ]) {
      const [a, b] = theatreView(3, x, h, z)
      square += (a - u) ** 2 + (b - v) ** 2
      worst = Math.max(worst, Math.hypot(a - u, b - v))
    }
  }
  assert.ok(Math.sqrt(square / 32) < 1.12)
  assert.ok(worst < 3.41)
})

test('Юбилейный: два встречных щита, торцы ограды и стыки настила с берегами', () => {
  const ray = new Raycaster()
  const down = new Vector3(0, -1, 0)
  for (const distance of [0, 34, 120]) {
    select(distance)
    for (const end of [-1, 1]) {
      // Both signs are seen walking from the cathedral (+Z), not mirror images.
      const v = 1.05 + end * 20
      const origin = world(0, 4.86, v + 3)
      ray.set(origin, world(0, 4.86, v).sub(origin).normalize())
      const sign = ray.intersectObject(supports, false)[0]
      assert.ok(sign && Math.abs(sign.distance - 2.966) < 0.003)
      const tint = supports.geometry.attributes.color
      for (const i of [sign.face.a, sign.face.b, sign.face.c]) {
        assert.ok(tint.getZ(i) > tint.getY(i) && tint.getY(i) > 2 * tint.getX(i))
      }
      for (const side of [-1, 1]) {
        ray.set(world(side * 1.89, 2, end * (j.length / 2 - 0.3)), down)
        const cap = ray.intersectObject(rail, false)[0]
        assert.ok(cap && cap.distance > 0.8 && cap.distance < 1.05)
      }
      // Continue each track past the final asphalt vertex onto the apron.
      for (const u of [-1.32, 0, 1.32]) {
        let last = j.y + 0.04
        for (let i = 0; i < 34; i++) {
          const start = world(u, 2, end * (j.length / 2 + i * 0.05))
          ray.set(start, down)
          const hit = ray.intersectObjects([supports, deck], false)[0]
          assert.ok(hit && Math.abs(hit.point.y - last) < 0.01)
          const rise = hit.point.y - land.ground(start.x, start.z)
          assert.ok(rise > 0 && rise < 0.06)
          last = hit.point.y
        }
      }
    }
  }
})
