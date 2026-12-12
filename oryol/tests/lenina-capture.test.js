import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { Vector3, Raycaster, SRGBColorSpace } from 'three'
import { createLand } from '../src/land.js'
import { build, planeMap } from '../src/capture/lenina.js'

const asset = (file) => new URL('../' + file, import.meta.url)
const data = (file) => JSON.parse(readFileSync(asset('data/' + file + '.json'), 'utf8'))
const map = data('map'),
  land = createLand(map, data('dem'), true)
const { group, coverage, replaces } = await build({ map, land })
const site = (id) => map.buildings.find((o) => o.id === id)
const model = (id) => group.children[replaces.indexOf(id)]
group.updateMatrixWorld(true)

const hashes = {
  'rd00.webp': 'c2bff4a83bd317a39bec4f65d77154ddb3568561debb06adba65ec3676c06f3f',
  'rd02.webp': '339acf259f3933677d451f8c6cce6b24d2702be2a9dacb77176b32a7f97437c5',
  'rd03.webp': '4df9ca3a58366eaae0bcac5c726c9edfe77c2b5154fc036ad0338ee655ebbdcc',
  'rd05.webp': '45e96ea69be3c048b7f56763d7825f5ba870ec57e53ec93a451928278daae26f',
  'street1.webp': 'c585681857201d804cee642c8623b0aa0671b52fac6b5489d50532dd2bd762a6',
  '6.webp': 'd241bd53199c5fecb4301e567b28a1df67f3c4e95616405862d9fc79c924590f',
  '8.webp': 'd8c46ff7040669e74f2d01aa7ba53e0d99250e18cb389834b589c1a2fe5b2a71',
  '9.webp': '11e134c5dbad6fa15c8709a1a5479440333f2111478cba50c1805936c81ca55d',
  '10.webp': '381547b064edfe564f9424a23959bf5cffcfa9529c24198aef9b001b891cda1b',
  '13.webp': '10274599c08980192845671edb42c5b918e4ce867150e631e15fef6da33c5e37',
  '15.webp': 'b63733e705d060dbd05511afcae75669f497177812eda36ac0a732110500147d',
  '16-20.webp': '2130d577f48b5fb3fa5b4c81e18a4f8d2d521caee90d9b31e49ca64f63dc458d',
  '17.webp': '149e02205634c6bf24b8b43eec4127a41e948849d5b0506f5aac408ba73839c3',
  '21.webp': '1da6c1389354ac48397ddc8a4711136d411fecbaee6b3a155aff5d90a239b5f3',
  '22.webp': '7c5fc0975a47f5eea11eb927735c300545efddeeb1289a171ff3f95ae9b556ff',
  '24-26.webp': 'bcb065af484be53b7839cb5f0dc82b487dc035c45dd228e487cac91ace558884',
  '25.webp': '9302e7d01bc4f112b9674cdd70c5716993ec91aff15debb60f31dbfe526896e0',
  '30.webp': '20ddc7a1f60efab8a6b2be59235a3b53badb2e6b0850d631e4ac18095ad428e4',
  '32-34.webp': '3be80db4f311901e2cd155af43d3bfd92d27e2ceec1218bea65ff52a626d0ebf',
  'ex05.webp': '847771c649888e5bf139dc1a7a71e2b2ced976f907f201b67e08b2e24222675f',
  'ex07.webp': '2cc064dbfb988fa9f627d57b4f6c79212a6f068e830ea3504387e0649a65899b',
  'ex08.webp': '95bcda8d48783f7791708edfa7b0056a938cb0302a5dc5ff07a4a7210fa2f125',
  'ex11.webp': 'b57ea3abff09c8a57721e70a1ab8d611c1977baf244adab98cd1d84933a67946',
  'ex12.webp': '509e74a563aed802d02468be492fce03dd5c8c9772288f1d22c4f5a64cfabef9',
  'ex13.webp': 'ac2d5db692e4762cac2b424e09fc4f9787ad3ca83c008e77307bc2fd883f9c53',
  'ex15.webp': '0d4c8da5dd4c172ffa643d4955015d05f5709917aba7df956799655cc633a270',
  'phil.webp': '80082242f6f26bcebc8efab8614bdf48f150ced7c8fbb59e165e78406029c658',
  'rd12.webp': 'ddc71a965e6efc47286b5628839ba433226cd65267d738b4d62f086e4099e3ce',
  'rd14.webp': 'e5e68854183bb9afe36aa90996c5c24a73d07a04b80ffcd4b72f22a82982db23',
}

test('Ленина: all local texture inputs resolve to credited, licensed derivatives', () => {
  const keys = Object.keys(hashes).sort()
  assert.deepEqual(readdirSync(asset('public/lenina-capture')).sort(), keys)
  const used = new Set()
  assert.equal(coverage.length, 21)
  assert.equal(group.children.length, coverage.length)
  assert.deepEqual(
    replaces,
    coverage.map((o) => o.id),
  )
  assert.equal(replaces.length, new Set(replaces).size)
  for (const item of coverage) {
    assert.ok(site(item.id))
    assert.ok(item.observed.length && item.inferred.length && item.missing.length)
    assert.ok(
      item.sources.some(
        (s) => s.role === 'geometry' && s.url === 'https://www.openstreetmap.org/way/' + item.id.slice(1),
      ),
    )
    const named = item.sources.filter((s) => s.role === 'texture')
    for (const entry of named) {
      assert.match(entry.url, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
      assert.match(entry.license, /^CC BY(?:-SA)? [34]\.0$/)
      assert.ok(entry.author)
      assert.ok(hashes[entry.asset])
      used.add(entry.asset)
    }
    for (const mesh of model(item.id).children.filter((o) => o.material.map)) {
      const t = mesh.material.map
      assert.equal(t.colorSpace, SRGBColorSpace)
      assert.ok(named.some((s) => t.name === './lenina-capture/' + s.asset))
      assert.equal(mesh.material.toneMapped, false)
    }
  }
  assert.deepEqual([...used].sort(), keys)
  for (const k of keys)
    assert.equal(
      createHash('sha256')
        .update(readFileSync(asset('public/lenina-capture/' + k)))
        .digest('hex'),
      hashes[k],
    )
  for (const excluded of ['w115951083', 'w115951041']) assert.ok(!replaces.includes(excluded))
})

test('Ленина: solve all four corner constraints even when street heights differ', () => {
  const q = [176, 244, 532, 43, 564, 372, 170, 331],
    hl = 12.03,
    hr = 16.97
  const mapH = planeMap(q, hl, hr)
  const checks = [
    [0, 0],
    [1, 0],
    [1, hr],
    [0, hl],
  ]
  for (const [i, [s, y]] of checks.entries()) {
    const [u, v, w] = mapH(s, y)
    assert.ok(Math.abs(u / w - q[2 * i]) < 1e-8)
    assert.ok(Math.abs(v / w - q[2 * i + 1]) < 1e-8)
  }
  const [a, b, c] = mapH(0.5, 0)
  assert.ok(Math.abs(a / c - (q[0] + q[2]) * 0.5) > 30, 'a four-corner affine stretch would be incorrect')
  assert.ok(Number.isFinite(b))
  assert.throws(() => planeMap(new Array(8).fill(0), 4, 5), /Degenerate/)
})

test('Ленина: complete foundations, finite UVQ and non-degenerate triangles', () => {
  let faces = 0,
    count = 0
  const v = (p, i) => new Vector3().fromBufferAttribute(p, i)
  for (const building of group.children)
    for (const m of building.children) {
      const g = m.geometry
      const p = g.attributes.position
      assert.ok(g.attributes.color.count === p.count)
      if (m.material.map) {
        faces++
        const q = g.attributes.survey
        assert.equal(q.count, p.count)
        for (let i = 0; i < q.count; i++) {
          const u = v(q, i)
          assert.ok(Number.isFinite(u.x + u.y + u.z) && u.z > 1e-5)
        }
      }
      const indices = g.index.array
      count += indices.length / 3
      for (let i = 0; i < indices.length; i += 3) {
        const a = v(p, indices[i]),
          b = v(p, indices[i + 1]),
          c = v(p, indices[i + 2])
        assert.ok(a.sub(b).cross(c.sub(b)).length() > 1e-8, m.name)
      }
    }
  assert.equal(faces, 45)
  assert.ok(count < 80000, 'coplanar windows must be coalesced')
})

// Signed distance of the first surface from the mapped OSM edge. An image
// on a flat billboard would report the same value at all three locations.
function probe(id, left, right, s, h, fall) {
  const [a, b] = [left, right].map((i) => site(id).p[i])
  const y = (land.ground(...a) + land.ground(...b)) * 0.5 + h - fall
  const center = new Vector3(a[0] + (b[0] - a[0]) * s, y, a[1] + (b[1] - a[1]) * s)
  const normal = new Vector3(a[1] - b[1], 0, b[0] - a[0]).normalize()
  const origin = center.addScaledVector(normal, 8)
  const ray = new Raycaster(origin, normal.clone().negate(), 0.01, 12)
  const hit = ray.intersectObject(model(id), true)[0]
  assert.ok(hit && hit.object.material.map, id)
  return 8 - hit.distance
}

test('Ленина: true window reveals, balconies, portico shafts, entry recess and stair', () => {
  const recess = probe('w1137582717', 4, 3, 0.127, 10.8, 1.81)
  const flat = probe('w1137582717', 4, 3, 0.178, 10.8, 1.81)
  assert.ok(recess < -0.15 && Math.abs(flat) < 0.001)
  const balcony = probe('w116713952', 2, 1, 0.161, 10.34, 3.43)
  assert.ok(balcony > 0.79)
  const cinema = (x, y) => probe('w115951078', 0, 2, x, 9, y)
  const column = cinema(0.291, 6.1),
    door = cinema(0.568, 6.1),
    steps = cinema(0.568, 8.5)
  assert.ok(column > 1.17 && door < -1.15 && steps > 2.3)
  // With 3 m lateral baseline and a 24 m viewing distance, the two
  // physically different planes produce a measurable change in projection.
  const disparity = 3 * 900 * (1 / (24 - column) - 1 / (24 - door))
  assert.ok(disparity > 10)
})

test('Ленина: a partial extraction never suppresses unmapped volumes; dusk is reversible', async () => {
  const sample = await build({ map: { buildings: [site('w116713952')] }, land })
  assert.deepEqual(sample.replaces, ['w116713952'])
  const mesh = sample.group.children[0].children.find((o) => o.material.map)
  const colour = mesh.material.color.clone()
  const update = (dusk) => sample.group.userData.update(new Vector3(-396, 0.3, 48), 'native', false, dusk)
  update(true)
  assert.ok(mesh.material.color.r < colour.r * 0.3)
  update(false)
  assert.ok(mesh.material.color.equals(colour))
})

test('Ленина: horizontal registration on a separate view of the bridge (Oryol 054)', () => {
  // The check image is not in the texture set. Calibration uses outer corner
  // marks and the bridge axis; no apex is used to fit this camera. This tests
  // relative horizontal alignment, not an absolute survey or a height fit.
  const eye = [-380.98768571, 216.69381087],
    yaw = 0.149133941,
    f = (1600 * 35) / 36
  const xAt = ([x, z]) => {
    const dx = x - eye[0],
      dz = eye[1] - z,
      c = Math.cos(yaw),
      s = Math.sin(yaw)
    return 800 + (f * (dx * c + dz * s)) / (-dx * s + dz * c)
  }
  const apex = (id, vertices, name) => {
    const m = model(id).children.find((o) => o.name.startsWith(name))
    const p = m.geometry.attributes.position
    const [a, b] = vertices.map((i) => site(id).p[i])
    const dx = b[0] - a[0],
      dz = b[1] - a[1]
    const entries = []
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i)
      const t = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)
      // Remove the inferred projecting lip before comparing the plan axes.
      entries.push({ t, y: p.getY(i), point: [a[0] + dx * t, a[1] + dz * t] })
    }
    return (l, r) => xAt(entries.filter((o) => o.t > l && o.t < r).sort((a, b) => b.y - a.y)[0].point)
  }
  const nine = apex('w1137582717', [5, 4], 'Торец от')
  const four = apex('w116713958', [0, 5], 'Дом у моста')
  const projected = [
    xAt(site('w115951090').p[10]),
    nine(0.4, 0.6),
    four(0.018, 0.138),
    four(0.21, 0.355),
    four(0.431, 0.59),
  ]
  const marks = [481, 619, 1166, 1370, 1576]
  const errors = projected.map((x, i) => Math.abs(x - marks[i])).sort((a, b) => a - b)
  assert.ok(errors[2] < 9 && errors[4] < 29, JSON.stringify(errors))
})

test('Ленина: both passage openings stay free, with colliders on their piers only', () => {
  const circles = group.userData.circles
  assert.ok(circles.length === 12 && circles.flat().every(Number.isFinite))
  for (const [a, b, t] of [
    [site('w116713955').p[1], site('w116713951').p[2], 0.235],
    [site('w116713951').p[1], site('w116713949').p[5], 0.09],
  ]) {
    const at = (u) => a.map((v, i) => v + (b[i] - v) * u)
    const normal = new Vector3(a[1] - b[1], 0, b[0] - a[0]).normalize()
    const blocked = (u) => {
      const [x, z] = at(u)
      const origin = new Vector3(x, land.ground(x, z) + 1.62, z).addScaledVector(normal, 2)
      const ray = new Raycaster(origin, normal.clone().negate(), 0.01, 3)
      return ray.intersectObject(model('w116713951'), true).length > 0
    }
    const contact = (u) => {
      const [a, b] = at(u)
      return circles.some(([x, z, r]) => Math.hypot(x - a, z - b) < r + 0.32)
    }
    assert.ok(!blocked(0.5) && !contact(0.5))
    assert.ok(blocked(t) && contact(t))
  }
})

test('Ленина: the street photograph of 21 is never reused on the rear apartments', () => {
  const front = coverage.find((entry) => entry.id === 'w115951095')
  assert.ok(front.sources.some((entry) => entry.role === 'texture' && entry.author === 'Sviraman'))
  assert.ok(!replaces.includes('w587244905'))
})

test('Ленина: no. 10 front corners project into the second camera independently', () => {
  const facade = model('w116713951').children.find((o) => o.name.startsWith('Жёлтый фасад'))
  const { survey, otherEdge } = facade.geometry.attributes
  assert.ok(otherEdge && otherEdge.count === survey.count)
  const left = [],
    right = []
  for (let i = 0; i < survey.count; i++) {
    const q = otherEdge.getZ(i)
    assert.ok(Number.isFinite(q) && q >= 0)
    if (q === 0) continue // deliberately unphotographed foundation
    const u = otherEdge.getX(i) / q
    if (otherEdge.getW(i) === 0) left.push(u)
    if (otherEdge.getW(i) === 1) right.push(u)
  }
  assert.ok(left.length && right.length)
  assert.ok(Math.max(...left) < 0.37 && Math.min(...right) > 0.8)
})

test('Ленина: 25a north and southwest views see distinct courtyard wings', () => {
  const key = 'w115951059'
  const ps = site(key).p
  const top = (land.ground(...ps[2]) + land.ground(...ps[1])) / 2 + 6.93
  const wings = model(key).children.filter((o) => o.name.startsWith('№25а'))
  const edges = [
    [17, 16],
    [15, 14],
    [13, 12],
    [12, 11],
    [11, 10],
    [10, 9],
    [8, 7],
    [7, 6],
  ]
  assert.equal(wings.length, edges.length)
  assert.ok(wings.slice(0, 2).every((mesh) => !mesh.material.map))
  assert.ok(wings.slice(2).every((mesh) => !!mesh.material.map))
  for (const [x, z, visible] of [
    [-486.84, -262.11, [19, 19, 15, 19, 19, 0, 0, 0]],
    [-514.75, -192.71, [0, 0, 0, 0, 0, 19, 19, 19]],
  ]) {
    const origin = new Vector3(x, land.ground(x, z) + 1.66, z)
    const totals = edges.map(([i, j], k) => {
      const a = ps[i],
        b = ps[j]
      let count = 0
      for (let n = 1; n < 20; n++) {
        const point = new Vector3(a[0] + ((b[0] - a[0]) * n) / 20, top - 3, a[1] + ((b[1] - a[1]) * n) / 20)
        const ray = new Raycaster(origin, point.sub(origin).normalize(), 0.01, 100)
        if (ray.intersectObject(group, true)[0]?.object === wings[k]) count++
      }
      return count
    })
    assert.deepEqual(totals, visible)
  }
})
