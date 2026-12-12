import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3, Raycaster, Texture } from 'three'
import { createLand } from '../src/land.js'
import { build } from '../src/capture/lenina.js'
import { swatches } from '../src/capture/cinema.js'

const data = (name) => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url)))
const source = data('map'),
  land = createLand(source, data('dem'), true)
const site = source.buildings.find((o) => o.id === 'w115951078'),
  map = { buildings: [site] }
const { group, coverage, replaces } = await build({ map, land })
const body = group.children[0].children[0]
const [a, , b] = site.p
const size = Math.hypot(b[0] - a[0], b[1] - a[1])
const X = new Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize()
const D = new Vector3(-X.z, 0, X.x)
const H = (land.ground(...a) + land.ground(...b)) * 0.5
const point = (x, y, d) => new Vector3(a[0], H + y, a[1]).addScaledVector(X, x).addScaledVector(D, d)
function depths(x, y) {
  return new Raycaster(point(x, y, 8), D.clone().negate(), 0.01, 13)
    .intersectObject(body)
    .map((h) => 8 - h.distance)
}

test('Победа: one complete, lit replacement; same Lenina registration, passage and material references', async () => {
  assert.deepEqual(replaces, [site.id])
  assert.equal(coverage[0].id, site.id)
  assert.equal(group.children[0].children.length, 1)
  assert.equal(group.userData.circles.length, 0)
  assert.ok(body.material.isMeshLambertMaterial && body.receiveShadow && body.castShadow)
  assert.equal(body.material.map.name, './lenina-capture/22.webp')
  const wall = new Texture(),
    wallNormal = new Texture()
  const scene = await build({ map, land, textures: { wall, wallNormal } })
  const mat = scene.group.children[0].children[0].material
  assert.equal(mat.normalMap, wallNormal)
  scene.group.userData.update(new Vector3(), 'native', false, true)
  assert.equal(mat.color.getHex(), 0xffffff, 'the scene light already dims this material at night')
  assert.ok(body.geometry.index.count / 3 < 12000)
})
test('Победа: every photograph triangle fits wholly within ONE accredited material chip', () => {
  // No triangle may interpolate across the unlicensed street graphics,
  // sky, tree or passers-by between two otherwise clean corners.
  assert.deepEqual(swatches, {
    plaster: [380, 616, 421, 653],
    shaft: [705, 818, 736, 1084],
    glass: [1034, 779, 1055, 798],
    dark: [1002, 986, 1032, 1063],
  })
  const geom = body.geometry,
    uv = geom.attributes.uv,
    idx = geom.index.array,
    used = new Set()
  for (let i = 0; i < idx.length; i += 3) {
    const tri = [idx[i], idx[i + 1], idx[i + 2]].map((n) => [1800 * uv.getX(n), 1350 * (1 - uv.getY(n))])
    if (tri.every(([u]) => u < 0)) continue
    const region = Object.entries(swatches).find(([, [x, y, X, Y]]) =>
      tri.every(([u, v]) => u >= x - 0.001 && u <= X + 0.001 && v >= y - 0.001 && v <= Y + 0.001),
    )
    assert.ok(region, 'outside a clean swatch: ' + JSON.stringify(tri))
    used.add(region[0])
  }
  assert.equal(used.size, Object.keys(swatches).length)
})
test('Победа: five freestanding column axes per wing and distinct rear corner supports', () => {
  for (const hand of [1, -1]) {
    const local = (x) => (hand === 1 ? x : size - x)
    for (let i = 0; i < 5; i++) {
      const x = 0.65 + i * 3.083
      const hits = depths(local(x), 3.7)
      assert.ok(hits[0] > 1.39 && hits[0] < 1.46)
      assert.ok(
        hits.some((v) => v > 0.45 && v < 0.55),
        'shaft has a back surface',
      )
      if (!i)
        assert.ok(
          hits.some((v) => v < -0.95 && v > -1.13),
          'corner return column',
        )
      if (i < 4) assert.ok(depths(local(x + 1.54), 3.7)[0] < -1.6)
    }
  }
})
test('Победа: vertical calibration, barrel recess, real doorway, dimensional lettering and stairs', () => {
  // The 2021 capital-to-landing span / inter-column pitch ≈ 67.5/43–45.
  const Y = body.geometry.attributes.position
  const ys = Array.from({ length: Y.count }, (_, i) => Y.getY(i) - H)
  const cap = ys.find((y) => Math.abs(y - 5.961) < 0.001)
  assert.ok(cap && Math.abs((cap - 1.22) / 3.083 - 1.54) < 0.04)
  assert.ok(Math.max(...ys) > 12.42 && Math.max(...ys) < 12.46)
  assert.ok(depths(size / 2 + 0.24, 3.0)[0] < -1.7)
  assert.ok(depths(size / 2, 9.7)[0] < -1.7)
  assert.ok(depths(size / 2, 10.14)[0] > 1.58)
  assert.ok(Math.abs(depths(size / 2, 0.45)[0] - 2.34) < 0.005, 'plinth at the walkable forecourt')
  const letters = ys.filter((y, i) => {
    if (y < 8.1) return false
    const v = new Vector3().fromBufferAttribute(Y, i).sub(point(0, 0, 0))
    return Math.abs(v.dot(D) - 1.712) < 0.002
  })
  assert.ok(letters.length > 480, 'individual cast relief faces')
})
test('Победа: four recessed windows in the actual curved rear footprint', () => {
  for (let i = 5; i <= 8; i++) {
    const [a, b] = site.p.slice(i, i + 2)
    const p = new Vector3(a[0] * 0.39 + b[0] * 0.61, H + 1, b[1] * 0.61 + a[1] * 0.39)
    const n = new Vector3(a[1] - b[1], 0, b[0] - a[0]).normalize()
    const ray = new Raycaster(p.addScaledVector(n, 2), n.negate(), 0.01, 4)
    const hit = ray.intersectObject(body)[0]
    assert.ok(hit && hit.distance > 2.12 && hit.distance < 2.15, JSON.stringify([i, hit?.distance]))
  }
})

test('Победа: untextured museum view — hold-out capitals, outer arch and ridge', (t) => {
  // 709×490, https://okmuseum.ru/wp-content/uploads/2018/05/pesh_12.jpg
  // Only collinear base marks set the rectified *similarity*. No height,
  // lens model, perspective correction or free vertical scale is fitted.
  const positions = body.geometry.getAttribute('position')
  const local = []
  for (let i = 0; i < positions.count; i++) {
    const v = new Vector3().fromBufferAttribute(positions, i).sub(point(0, 0, 0))
    local.push([v.dot(X), v.y, v.dot(D)])
  }
  function section(y, d) {
    const unique = [
      ...new Set(
        local
          .filter((p) => Math.abs(p[1] - y) < 0.001 && Math.abs(p[2] - d) < 0.001)
          .map((p) => Math.round(p[0] * 1000) / 1000),
      ),
    ].sort((a, b) => a - b)
    assert.equal(unique.length, 20, 'two front corners per axis: ' + unique.join())
    return Array.from({ length: 10 }, (_, i) => (unique[i * 2] + unique[i * 2 + 1]) / 2)
  }
  const axes = section(1.22, 1.579),
    capitals = section(5.961, 1.581)
  const base = [
    [128, 305],
    [178, 305],
    [228, 304],
    [281, 303],
    [402, 302],
    [455, 301],
    [507, 300],
  ]
  const avg = (arr) => arr.reduce((a, b) => a + b) / arr.length
  const samples = axes.slice(1, 8),
    cx = avg(samples)
  const fit = (k) => {
    const mean = avg(base.map((q) => q[k]))
    const gain =
      avg(samples.map((x, i) => (x - cx) * (base[i][k] - mean))) / avg(samples.map((x) => (x - cx) ** 2))
    return [mean, gain]
  }
  const [u, a] = fit(0),
    [v, b] = fit(1)
  const top = (d) =>
    local
      .filter(([x, y, z]) => Math.abs(x - size / 2) < 0.01 && (d == null || Math.abs(z - d) < 0.001))
      .reduce((a, b) => (a[1] > b[1] ? a : b))
  const holdout = [
    ...[
      [3, 229, 229],
      [4, 281, 227],
      [5, 400, 226],
    ].map(([i, x, y]) => [
      [capitals[i], 5.961],
      [x, y],
    ]),
    [top(1.597), [340, 156]],
    [top(), [339, 122]],
  ]
  const errors = holdout.map(([[x, y], [i, j]]) =>
    Math.hypot(u + a * (x - cx) + b * (y - 1.22) - i, v + b * (x - cx) - a * (y - 1.22) - j),
  )
  const rms = Math.sqrt(avg(errors.map((x) => x * x)))
  t.diagnostic(
    'museum 709×490; mesh triangles ' +
      body.geometry.index.count / 3 +
      '; holdout ' +
      errors.map((d) => d.toFixed(2)).join(', ') +
      ' px, planar RMS ' +
      rms.toFixed(3),
  )
  assert.ok(rms < 7 && Math.max(...errors) < 10)
})

test('Победа: both exposed halves of the front pediment bias directional shadows outward', () => {
  for (const x of [4.1, size - 4.1]) {
    const hit = new Raycaster(point(x, 7.98, 8), D.clone().negate(), 0.01, 13).intersectObject(body)[0]
    assert.ok(hit && Math.abs(hit.distance - 6.52) < 0.003, 'expected exposed plaster, not a letter')
    assert.ok(hit.face.normal.dot(D) > 0.999, 'front face must not self-shadow')
  }
})
