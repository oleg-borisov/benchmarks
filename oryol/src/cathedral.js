// Богоявленская площадь, Орёл. Dimensions in metres. See docs/cathedral.md.
// The city caller translates the group once; all architectural frames below
// have already been turned from the altar axis to map north.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const CATHEDRAL_ORIGIN = Object.freeze([-87.4763, 4.21555])
const AXIS = 0.367877
const { sin, cos, PI, hypot, abs, atan2, ceil, round, max, min, sqrt } = Math
const TAU = 2 * PI,
  R8 = 1 / cos(PI / 8)

// One repeatable, tileable field for limewash, cut stone and weathered zinc.
// Generated locally. No image, font, shader extension or DOM dependency.
function grain() {
  let seed = 919673
  const noise = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const n = 256,
    data = new Uint8Array(n * n * 4)
  const fields = [4, 16, 64].map((k) => {
    const grid = Float32Array.from({ length: k * k }, () => noise() - 0.5)
    function at(x, y) {
      return grid[(x % k) + (y % k) * k]
    }
    return (u, v) => {
      const x = (u * k) / n,
        y = (v * k) / n,
        a = x | 0,
        b = y | 0,
        p = x - a,
        q = y - b
      return (
        (at(a, b) * (1 - p) + at(a + 1, b) * p) * (1 - q) +
        (at(a, b + 1) * (1 - p) + at(a + 1, b + 1) * p) * q
      )
    }
  })
  for (let v = 0, i = 0; v < n; v++)
    for (let u = 0; u < n; u++) {
      const m = min(
        255,
        round(244 + 14 * fields[0](u, v) + 9 * fields[1](u, v) + 12 * fields[2](u, v) + 16 * (noise() - 0.5)),
      )
      data[i++] = m
      data[i++] = m
      data[i++] = m
      // The alpha plane contains a wider-band field for runoff and weathering.
      const delta =
        0.421 * fields[0](u, v) + 0.385 * fields[1](u, v) + 0.24 * fields[2](u, v) + 0.143 * (noise() - 0.5)
      data[i++] = max(0, min(255, round(128 + delta * 348)))
    }
  const tex = new THREE.DataTexture(data, n, n)
  tex.name = 'Известь • мелкая фактура'
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.magFilter = THREE.LinearFilter
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

export function buildCathedral(textures = {}, ground = () => 0) {
  return buildTemple(textures, ground, false)
}

// Separate world-space building, not a second copy of the playable cathedral.
// Its rotunda and bell tower form the distant skyline up the Orlik.
export function buildSkyline(land) {
  return buildTemple({}, land.ground, true)
}

function buildTemple(textures, ground, distant) {
  const group = new THREE.Group()
  group.name = 'Богоявленский собор · Орёл'
  const solids = (group.userData.solids = [])
  const surface = grain()
  const floodLevel = { value: 0 }
  // The actual evening photographs show white light up the bell tower and
  // a narrow blue-violet wash immediately below the southern portico.
  // Bake the falloff analytically in local metres rather than submitting
  // dozens of point lights, shadow maps and small transparent geometry.
  function nightFacade(shader) {
    shader.uniforms.cathedralDusk = floodLevel
    shader.vertexShader =
      'varying vec3 vCourt;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCourt=position;')
    shader.fragmentShader = 'varying vec3 vCourt; uniform float cathedralDusk;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      #include <emissivemap_fragment>
      if(cathedralDusk>.05){
        vec2 p=mat2(.93309,.35964,-.35964,.93309)*vCourt.xz;
        float h=vCourt.y;
        float above=smoothstep(.35,3.8,h);
        float walls=(1.-smoothstep(14.98,15.4,abs(p.y)))*(1.-smoothstep(23.95,24.6,abs(p.x)));
        float bell=1.-smoothstep(4.6,8.74,abs(p.x+12.222));
        float nave=1.-smoothstep(4.31,7.77,abs(p.x-8.409));
        float tower=smoothstep(7.5,12.,h)*(.76+.22*cos(h*.716));
        float nearSill=1.-smoothstep(.2,3.8,abs(h-6.341));
        float fixture=smoothstep(.72,.99,cos((p.x+4.57)*1.824))*nearSill;
        float spill=1.-smoothstep(.42,.98,abs(sin((p.x-.32)*.92)));
        float lamps=.055+.114*above+spill*.116+fixture*.189;
        float blue=smoothstep(1.7,4.2,h)*(1.-smoothstep(6.6,10.8,h))*nave*spill;
        vec3 gel=vec3(.77,.834,1.)*lamps + vec3(.081,.035,.68)*blue;
        gel+=max(bell,nave)*tower*vec3(.61,.696,.95);
        totalEmissiveRadiance+=diffuseColor.rgb*gel*walls*above*cathedralDusk;
      }
    `,
    )
  }
  const paint = (name, roughness, metalness, opts = {}) =>
    new THREE.MeshStandardMaterial({
      name,
      roughness,
      metalness,
      vertexColors: true,
      ...opts,
    })
  const lime = paint(
    'Собор • побелка',
    0.922,
    0,
    textures.wall
      ? {
          // Whiten the tan plaster albedo, preserving its microvariation.
          color: new THREE.Color().setRGB(1.91, 2.14, 2.55),
          map: textures.wall,
          normalMap: textures.wallNormal,
          roughnessMap: textures.wallRough,
          normalScale: new THREE.Vector2(0.74, 0.74),
        }
      : { map: surface, bumpMap: surface, bumpScale: 0.023 },
  )
  // Contact darkening, irregular rain lines and fine defects continue across
  // masonry courses but stay faint on recently repainted upper storeys.
  lime.onBeforeCompile = (shader) => {
    if (!distant) nightFacade(shader)
    shader.uniforms.limeAge = { value: surface }
    shader.vertexShader =
      'varying vec3 vLime;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLime=position;')
    shader.fragmentShader = 'varying vec3 vLime; uniform sampler2D limeAge;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      vec2 uvL = vMapUv;
      float elevation = vLime.y;
      float macro = texture2D(limeAge, uvL * .342 + vec2(.37,.21)).a;
      float flaws = texture2D(limeAge, uvL * 1.77 + vec2(.11,.72)).a;
      float stripe = texture2D(limeAge, uvL * vec2(3.14,.238)).a;
      float chalk = texture2D(limeAge, uvL * 4.276).a;
      float runoff = smoothstep(.55,.831,.63*stripe+.24*macro+.13*flaws);
      float dirt = 1.0 - smoothstep(-.046,.34+macro*.56,elevation);
      float masonry = 1.0 - smoothstep(.68,1.18,elevation);
      float damage = smoothstep(.39,.75,.53*flaws+.32*macro+.15*chalk);
      float band = smoothstep(7.34,8.12,elevation)*(1.-smoothstep(8.12,8.96,elevation));
      float upper = smoothstep(.71,7.88,elevation);
      float value = .931 + .145*(flaws-.5) + .154*(macro-.5) + .102*(chalk-.5);
      float stain = smoothstep(.64,.86,macro+.16*(flaws-.5));
      float damp = 1.-smoothstep(.24,1.4+stain,elevation);
      value *= 1.-.103*stain*damp-.073*runoff*smoothstep(.22,.91,stripe);
      value *= 1.-.23*dirt-.221*damage*masonry-.076*band;
      value *= 1.-.084*runoff*(1.+dirt+band)-.059*upper*flaws;
      diffuseColor.rgb *= mix(vec3(1.),vec3(.829,.894,.791),damp*stain*.61);
      diffuseColor.rgb *= value * mix(vec3(1.), vec3(.86,.785,.65), dirt*damage);
    `,
    )
  }
  const sheet = paint('Собор • фальцевая кровля', 0.46, 0.38, { map: surface })
  const metal = paint('Собор • чугун и бронза', 0.59, 0.48, { map: surface })
  const gild = paint('Собор • сусальное золото', 0.148, 0.855, { envMapIntensity: 1.61, emissive: 0x341808 })
  const panes = paint('Собор • стекло', 0.114, 0.43, { envMapIntensity: 1.08 })
  const color = (rgb, material = lime) => [material, ...new THREE.Color(rgb).toArray()]
  const W = color(0xf1efe8),
    L = color(0xfaf8f1),
    E = color(0xd8d5cb),
    Q = color(0xc3bfb6),
    S = color(0x98948a),
    T = color(0xb4a292),
    SILL = color(0xb69b87),
    PL = color(0x642f32),
    B = color(0x4c3b35),
    BLACK = color(0x1f1b1b),
    PANEL = color(0x624437),
    DEEP = color(0x393133),
    ZINC = color(0x9ca5aa, sheet),
    SEAM = color(0x78838b, sheet),
    GREY = color(0x45434a, sheet),
    WINE = color(0x644446, sheet),
    BRICK = color(0x834649, sheet),
    DARK = color(0x292a30, metal),
    IRON = color(0x413839, metal),
    PATINA = color(0x49382d, metal),
    BRONZE = color(0x77563a, metal),
    G = color(0xffc440, gild),
    G2 = color(0xffcf5a, gild),
    G3 = color(0xf2a727, gild),
    GLASS = color(0x40545e, panes),
    SKY = color(0x546a76, panes)
  const tints = [GLASS, color(0x354347, panes), color(0x52636c, panes), SKY, color(0x46474c, panes)]
  const [originX, originZ] = CATHEDRAL_ORIGIN
  let ox = 0,
    oz = 0,
    oy = 0,
    angle = 0,
    c = 1,
    s = 0
  function place(x, y, z, a, construct) {
    const before = [ox, oy, oz, angle, c, s]
    ox += c * x + s * z
    oy += y
    oz += c * z - s * x
    angle += a
    c = cos(angle)
    s = sin(angle)
    construct()
    ;[ox, oy, oz, angle, c, s] = before
  }
  function site(x, z, a, construct) {
    place(x - originX, 0, z - originZ, a, construct)
  }
  const at = (x, y, z) => [ox + c * x + s * z, oy + y, oz + c * z - s * x]
  const radial = (r, y, a) => [r * sin(a), y, r * cos(a)]
  function facets(n, ap, task, offset = 0) {
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n + offset
      place(ap * sin(a), 0, ap * cos(a), a, () => task(i, a))
    }
  }

  // Build indexed faces in material batches, not thousands of Object3Ds.
  // Chunk before the 16-bit index limit and combine per architectural zone.
  let substitute = null
  const chunks = new Map(),
    buckets = new Map()
  function commit(mat, b) {
    if (!b || !b.p.length) return
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.k, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2))
    g.setIndex(b.i)
    if (!chunks.has(mat)) chunks.set(mat, [])
    chunks.get(mat).push(g)
  }
  function flush(zone) {
    for (const [m, b] of buckets) commit(m, b)
    buckets.clear()
    for (const [m, list] of chunks) {
      const geo = list.length > 1 ? mergeGeometries(list) : list[0]
      if (list.length > 1) for (const g of list) g.dispose()
      geo.computeBoundingBox()
      geo.computeBoundingSphere()
      const mesh = new THREE.Mesh(geo, m)
      mesh.name = zone + ' • ' + m.name
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
    }
    chunks.clear()
  }
  function face(col, A, B, C, D, card = false) {
    const mat = substitute?.get(col[0]) || col[0],
      dx = B[0] - A[0],
      dy = B[1] - A[1],
      dz = B[2] - A[2],
      xx = C[0] - A[0],
      yy = C[1] - A[1],
      zz = C[2] - A[2]
    let nx = dy * zz - dz * yy,
      ny = dz * xx - dx * zz,
      nz = dx * yy - dy * xx
    const length = hypot(nx, ny, nz)
    if (length < 1e-10) return
    nx /= length
    ny /= length
    nz /= length
    let b = buckets.get(mat)
    if (!b || b.p.length > 196000) {
      commit(mat, b)
      b = { p: [], n: [], k: [], u: [], i: [] }
      buckets.set(mat, b)
    }
    const idx = b.p.length / 3,
      horizontal = abs(ny) > 0.66,
      across = abs(nx) > abs(nz)
    const N = c * nx + s * nz,
      M = c * nz - s * nx
    for (let i = 0; i < (D ? 4 : 3); i++) {
      const [x, y, z] = i === 0 ? A : i === 1 ? B : i === 2 ? C : D
      b.p.push(ox + c * x + s * z, oy + y, oz + c * z - s * x)
      b.n.push(N, ny, M)
      const ao = mat === lime ? (ny < -0.47 ? 0.59 : 1) * (0.78 + 0.22 * min(1, max(0, (oy + y) * 1.48))) : 1
      b.k.push(col[1] * ao, col[2] * ao, col[3] * ao)
      if (card) b.u.push(i === 1 || i === 2 ? Number(card) : 0, i > 1 ? 1 : 0)
      else b.u.push((!horizontal && across ? z : x) * 0.49, (horizontal ? z : y) * 0.49)
    }
    b.i.push(idx, idx + 1, idx + 2)
    if (D) b.i.push(idx, idx + 2, idx + 3)
  }
  // y is the BOTTOM, not the midpoint.
  function box(col, x, y, z, w, h, d, noCaps = false) {
    const a = x - w / 2,
      b = x + w / 2,
      l = z - d / 2,
      r = z + d / 2,
      t = y + h
    const p = [a, y, r],
      q = [b, y, r],
      u = [b, y, l],
      v = [a, y, l],
      P = [a, t, r],
      Q = [b, t, r],
      U = [b, t, l],
      V = [a, t, l]
    face(col, p, q, Q, P)
    face(col, q, u, U, Q)
    face(col, u, v, V, U)
    face(col, v, p, P, V)
    if (!noCaps) {
      face(col, P, Q, U, V)
      face(col, v, u, q, p)
    }
  }
  function beam(col, A, B, w, d = w) {
    // Rectangular rail in a vertical plane; d = depth perpendicular to that plane.
    const dx = B[0] - A[0],
      dy = B[1] - A[1],
      dz = B[2] - A[2],
      H = hypot(dx, dz),
      len = hypot(H, dy)
    if (len < 0.0001) return
    const u = H ? dx / H : 1,
      v = H ? dz / H : 0
    const pt = (P, f, g) => [
      P[0] - ((u * dy) / len) * f * w - v * g * d,
      P[1] + (H / len) * f * w,
      P[2] - ((v * dy) / len) * f * w + u * g * d,
    ]
    const a = pt(A, -0.5, 0.5),
      b = pt(B, -0.5, 0.5),
      e = pt(B, 0.5, 0.5),
      f = pt(A, 0.5, 0.5),
      j = pt(A, -0.5, -0.5),
      k = pt(B, -0.5, -0.5),
      m = pt(B, 0.5, -0.5),
      n = pt(A, 0.5, -0.5)
    face(col, a, b, e, f)
    face(col, f, e, m, n)
    face(col, n, m, k, j)
    face(col, j, k, b, a)
  }
  function loft(col, profile, n = 8, offset = -PI / n, caps = true) {
    // coordinates [elevation, circumradius]; optional colour per course.
    for (let i = 0; i < n; i++) {
      const a = offset + (i * TAU) / n,
        b = offset + ((i + 1) * TAU) / n
      for (let j = 1; j < profile.length; j++) {
        const [h, r] = profile[j - 1],
          [t, u, shade] = profile[j]
        const A = radial(r, h, a),
          B = radial(r, h, b),
          C = radial(u, t, b),
          D = radial(u, t, a)
        face(shade || col, A, B, C, D)
      }
      if (caps) {
        const [h, r] = profile[0],
          [t, u] = profile.at(-1)
        face(col, [0, h, 0], radial(r, h, b), radial(r, h, a))
        face(col, [0, t, 0], radial(u, t, a), radial(u, t, b))
      }
    }
  }
  function drum(col, y, h, r, n = 8, top = r, caps = true) {
    loft(
      col,
      [
        [y, r],
        [y + h, top],
      ],
      n,
      -PI / n,
      caps,
    )
  }
  function step8(col, y, h, ap, top = ap) {
    drum(col, y, h, ap * R8, 8, top * R8)
  }
  function orb(col, x, y, z, r, ry = r, rz = r, n = 8) {
    const steps = max(4, round(n / 2))
    function v(i, j) {
      const a = (i * TAU) / n,
        b = (j * PI) / steps - PI / 2
      return [x + r * sin(a) * cos(b), y + ry * sin(b), z + rz * cos(a) * cos(b)]
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < steps; j++) {
        const a = v(i, j),
          b = v(i + 1, j),
          d = v(i, j + 1),
          e = v(i + 1, j + 1)
        if (j === 0) face(col, a, e, d)
        else if (j === steps - 1) face(col, a, b, e)
        else face(col, a, b, e, d)
      }
  }
  // Sector of a raised archivolt, including its intrados.
  function arc(col, x, y, z, r, w, d, a0 = 0, a1 = PI, n = 12, lift = 1) {
    const p = (a, R, f) => [x + R * cos(a), y + (R - r * (1 - lift)) * sin(a), z + f]
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n,
        b = a0 + ((a1 - a0) * (i + 1)) / n
      const A = p(a, r, d),
        B = p(a, r + w, d),
        C = p(b, r + w, d),
        D = p(b, r, d),
        E = p(a, r, 0),
        F = p(a, r + w, 0),
        H = p(b, r + w, 0),
        J = p(b, r, 0)
      face(col, A, B, C, D)
      face(col, F, H, C, B)
      face(col, A, D, J, E)
      face(col, E, J, H, F)
    }
  }
  function fan(col, x, y, z, r, n = 12) {
    for (let i = 0; i < n; i++) {
      const a = (i * PI) / n,
        b = ((i + 1) * PI) / n
      face(col, [x, y, z], [x + r * cos(a), y + r * sin(a), z], [x + r * cos(b), y + r * sin(b), z])
    }
  }
  function bead(col, x, y, z, r, n = 8) {
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n,
        b = ((i + 1) * TAU) / n
      face(col, [x, y, z + 0.04], [x + r * cos(a), y + r * sin(a), z], [x + r * cos(b), y + r * sin(b), z])
    }
  }
  function rosette(x, y, z, r) {
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2
      bead(E, x + r * 0.63 * cos(a), y + r * 0.6 * sin(a), z + 0.025, r * 0.4)
      bead(L, x + r * 0.6 * cos(a), y + r * 0.58 * sin(a) + 0.025, z + 0.054, r * 0.33)
    }
    bead(L, x, y, z + 0.105, r * 0.38)
  }
  // AABB slices for the caller's point-vs-expanded-rectangle controller.
  function solid(x, y, w, d) {
    const corners = [
      at(x - w / 2, 0, y - d / 2),
      at(x + w / 2, 0, y - d / 2),
      at(x + w / 2, 0, y + d / 2),
      at(x - w / 2, 0, y + d / 2),
    ]
    const X = corners.map((v) => v[0]),
      Z = corners.map((v) => v[2])
    solids.push([min(...X), min(...Z), max(...X), max(...Z)])
  }
  function block(x, z, w, d) {
    if (abs(c * s) < 0.03) {
      solid(x, z, w, d)
      return
    }
    // Discretize the actual rotated rectangle along N/S, not its bounding box.
    const corners = [
      at(x - w / 2, 0, z - d / 2),
      at(x + w / 2, 0, z - d / 2),
      at(x + w / 2, 0, z + d / 2),
      at(x - w / 2, 0, z + d / 2),
    ]
    const Z = corners.map((v) => v[2]),
      low = min(...Z),
      high = max(...Z)
    const count = ceil((high - low) / 0.57),
      dz = (high - low) / count
    for (let k = 0; k < count; k++) {
      const lo = low + dz * k,
        hi = lo + dz,
        xx = []
      for (let i = 0; i < 4; i++) {
        const [x0, , z0] = corners[i],
          [x1, , z1] = corners[(i + 1) % 4]
        if (z0 >= lo && z0 <= hi) xx.push(x0)
        for (const z of [lo, hi])
          if ((z - z0) * (z - z1) <= 0 && z0 !== z1) xx.push(x0 + ((x1 - x0) * (z - z0)) / (z1 - z0))
      }
      if (xx.length > 1 && max(...xx) > min(...xx)) solids.push([min(...xx), lo, max(...xx), hi])
    }
  }

  function cross(y, h, ornate = true, turn = PI / 2) {
    place(0, y, 0, turn, () => {
      const k = h * 0.042
      orb(G2, 0, 0.03 * h, 0, k * 1.86, k * 2, k * 1.86, 10)
      box(G, 0, 0, 0, k, h, k)
      box(G, 0, h * 0.685, 0, h * 0.575, k, k * 1.13)
      box(G, 0, h * 0.86, 0, h * 0.3, k * 0.8, k * 0.88)
      beam(G, [-h * 0.146, h * 0.42, 0], [h * 0.146, h * 0.31, 0], k * 0.88, k * 0.97)
      if (ornate) {
        for (const [x, v] of [
          [-0.29, 0.7],
          [0.29, 0.7],
          [0, 1],
        ]) {
          orb(G2, h * x, h * v, 0, k * 1.22, k * 1.22, k)
          box(G2, h * x, h * v - k * 0.48, 0, k * 2.9, k * 0.92, k)
          box(G2, h * x, h * v - k * 1.45, 0, k * 0.92, k * 2.9, k)
        }
        arc(G, 0, h * 0.315, -k * 0.32, h * 0.135, k * 0.55, k * 0.6, PI * 1.11, PI * 1.89, 8)
      }
    })
  }
  function cupola(base, r, h, crossHeight, spire = false) {
    // Staggering each next course builds real diamond-cut plates, not a
    // mirrored sphere. The bell-tower crown has a distinct drop profile.
    const curve = spire
      ? [
          [0, 0.49],
          [0.04, 0.74],
          [0.095, 0.94],
          [0.17, 1],
          [0.25, 0.95],
          [0.34, 0.83],
          [0.44, 0.68],
          [0.57, 0.51],
          [0.72, 0.34],
          [0.86, 0.19],
          [1, 0.09],
        ]
      : [
          [0, 0.68],
          [0.042, 0.79],
          [0.095, 0.89],
          [0.16, 0.957],
          [0.23, 1],
          [0.3, 0.998],
          [0.37, 0.96],
          [0.44, 0.89],
          [0.51, 0.78],
          [0.575, 0.65],
          [0.64, 0.52],
          [0.7, 0.404],
          [0.76, 0.306],
          [0.82, 0.22],
          [0.88, 0.159],
          [0.94, 0.109],
          [1, 0.074],
        ]
    const count = r > 1.3 ? 20 : 16,
      half = PI / count
    function pt(i, a) {
      return radial(curve[i][1] * r, base + curve[i][0] * h, a)
    }
    for (let i = 0; i < curve.length; i++)
      for (let j = 0; j < count; j++) {
        const a = j * 2 * half + (i % 2) * half,
          shade = [G, G2, G, G, G3, G, G, G2][(i * 3 + j * 5) % 8]
        const R = pt(i, a + half * 2),
          D = pt(i, a)
        if (i === 0) face(G, D, R, pt(1, a + half))
        if (i === curve.length - 1) face(G, D, pt(i - 1, a + half), R)
        if (i < curve.length - 2) {
          const A = pt(i + 1, a + half),
            B = pt(i + 2, a),
            C = pt(i + 1, a - half)
          face(shade, D, A, B)
          face(shade, D, B, C)
        }
      }
    drum(G, base - 0.12, 0.15, r * 0.66, 16, r * 0.72)
    cross(base + h - 0.02, crossHeight, !spire)
    if (crossHeight > 1.6) {
      for (const az of [0.02, PI + 0.02, PI / 2, 1.5 * PI])
        beam(
          BRONZE,
          radial(0.04, base + h + 0.16 * crossHeight, az),
          radial(r * 1.02, base - 0.12, az),
          0.012,
        )
    }
  }
  // A cut-out outer course. The glass sits on the deeper wall behind it,
  // letting the returns catch oblique light and shade the edges of the sash.
  function reveals(left, right, low, high, depth, holes) {
    const shell = [
      [left, low],
      [right, low],
      [right, high],
      [left, high],
    ]
    const rings = holes.map(([x, y, w, h, arch]) => {
      const r = w * 0.5,
        t = y + h,
        points = [
          [x - r, y],
          [x + r, y],
          [x + r, t],
        ]
      if (arch)
        for (let j = 1; j < 12; j++) points.push([x + r * cos((PI * j) / 12), t + r * sin((PI * j) / 12)])
      points.push([x - r, t])
      return points
    })
    const v = (p) => p.map(([x, y]) => new THREE.Vector2(x, y))
    const triangles = THREE.ShapeUtils.triangulateShape(v(shell), rings.map(v))
    const front = [...shell, ...rings.flat()].map((p) => [...p, depth])
    for (const [a, b, c] of triangles) face(W, front[a], front[b], front[c])
    for (const loop of [shell, ...rings]) {
      for (let j = 0; j < loop.length; j++) {
        const a = loop[j],
          b = loop[(j + 1) % loop.length]
        const shade = loop === shell ? W : b[0] < a[0] ? Q : E
        if (loop === shell) face(shade, [...b, depth], [...a, depth], [...a, -0.004], [...b, -0.004])
        else face(shade, [...a, depth], [...b, depth], [...b, -0.004], [...a, -0.004])
      }
    }
  }
  function windowPane(x, y, w, h, top = false, rows = 3, columns = 3, blind = false) {
    // Local wall face z=0. Sill projects beyond the sash, hood above the reveal.
    const t = y + h,
      r = w / 2,
      f = min(0.077, w / 15)
    box(S, x, y - 0.06, 0.017, w + 0.14, h + 0.1, 0.036)
    box(blind ? E : GLASS, x, y, 0.051, w, h, 0.032)
    for (const dir of [-1, 1]) {
      const side = x + dir * (r + f * 0.79)
      box(E, side, y - 0.018, 0.065, f * 1.42, h + 0.032, 0.125)
      box(L, side - dir * 0.026, y, 0.128, f, h, 0.037)
    }
    box(L, x, y - 0.1, 0.109, w + 0.34, 0.105, 0.27)
    box(Q, x, y - 0.161, 0.092, w + 0.23, 0.057, 0.21)
    if (!blind) {
      if (y < 8 && w > 0.85) {
        const pw = w / columns,
          ph = h / rows
        for (let i = 0; i < rows; i++)
          for (let j = 0; j < columns; j++) {
            const a = x - r + j * pw,
              b = a + pw,
              low = y + ph * i,
              u = low + ph
            const seed = round(abs(ox * 7.61 + oz * 3.23 + x * 3.411)) + i * 3 + j
            const tint = tints[[0, 2, 1, 0, 2, 1, 4, 0, 3, 2, 1, 0, 1, 1, 0][seed % 15]]
            // Independent glazing planes with millimetres of misalignment.
            const z = 0.072 + sin(seed) * 0.0031
            face(tint, [a, low, z], [b, low, 0.074], [b, u, 0.072], [a, u, 0.076])
            face(Q, [a, low, 0.081], [a + f * 0.42, low, 0.081], [a + f * 0.42, u, 0.081], [a, u, 0.081])
            face(S, [a, u - f * 0.51, 0.081], [b, u - f * 0.51, 0.081], [b, u, 0.081], [a, u, 0.081])
          }
        for (const k of [-1, 1]) {
          box(Q, x + k * (r - 0.023), y, 0.101, 0.054, h, 0.051)
          box(E, x + k * (r - 0.049), y, 0.105, 0.019, h, 0.022)
        }
        for (const level of [y + 0.125, t - 0.199])
          box(IRON, x - r + 0.031, level, 0.131, 0.021, 0.081, 0.017)
        if (h > 1.8 && columns === 3) {
          const a = x - w / 6 - 0.003
          box(BRONZE, a, y + 0.957, 0.133, 0.029, 0.116, 0.018)
          beam(IRON, [a, y + 0.997, 0.137], [a + 0.09, y + 1.021, 0.17], 0.026)
        }
      }
      for (let j = 1; j < columns; j++) box(W, x - r + (j * w) / columns, y, 0.097, f * 0.88, h, 0.055)
      for (let j = 1; j < rows; j++) box(W, x, y + (j * h) / rows, 0.098, w, f * 0.85, 0.056)
      for (const u of [y, t]) box(E, x, u - f * 0.42, 0.09, w + 0.04, f * 0.89, 0.08)
    }
    if (top) {
      fan(blind ? E : GLASS, x, t, 0.075, r)
      arc(E, x, t, 0.03, r, 0.16, 0.12)
      arc(L, x, t, 0.143, r + 0.04, 0.08, 0.056)
      for (const dir of [-1, 1]) {
        box(W, x + dir * (r + 0.09), t - 0.062, 0.105, 0.29, 0.12, 0.25)
        if (!blind) beam(W, [x, t, 0.102], [x + dir * r * 0.645, t + r * 0.755, 0.102], f * 0.78)
      }
    } else box(E, x, t, 0.052, w + 0.21, 0.106, 0.1)
  }
  function opening(r, bottom, spring, cap, halfWidth, depth, details = true) {
    // True traversing apertures. The bell and sky are visible through both tiers.
    const n = 10,
      h = cap - bottom
    for (const sign of [-1, 1]) {
      const m = (halfWidth + r) / 2
      box(W, m * sign, bottom, -depth / 2, halfWidth - r + 0.005, h, depth)
      if (details) {
        box(L, sign * (halfWidth - 0.094), bottom, 0.029, 0.13, h, 0.12)
        box(L, m * sign, spring - 0.08, 0.068, halfWidth - r + 0.082, 0.14, 0.21)
        box(E, m * sign, spring - 0.19, 0.021, halfWidth - r + 0.03, 0.09, 0.16)
      }
    }
    for (let i = 0; i < n; i++) {
      const a = (i * PI) / n,
        b = ((i + 1) * PI) / n
      const x0 = r * cos(a),
        x1 = r * cos(b),
        y0 = spring + r * sin(a),
        y1 = spring + r * sin(b)
      face(W, [x1, y1, 0], [x0, y0, 0], [x0, cap, 0], [x1, cap, 0])
      face(E, [x0, y0, -depth], [x1, y1, -depth], [x1, cap, -depth], [x0, cap, -depth])
      face(E, [x0, y0, 0], [x1, y1, 0], [x1, y1, -depth], [x0, y0, -depth])
      face(W, [x0, cap, 0], [x0, cap, -depth], [x1, cap, -depth], [x1, cap, 0])
    }
    if (details) {
      arc(E, 0, spring, 0, r, 0.217, 0.078, 0, PI, n)
      arc(L, 0, spring, 0.077, r + 0.134, 0.128, 0.103, 0, PI, n)
    }
  }
  function bell(x, y, z, r) {
    place(x, y, z, 0, () => {
      loft(
        PATINA,
        [
          [0, r],
          [0.08 * r, r * 1.03, BRONZE],
          [0.15 * r, r],
          [0.28 * r, r * 0.85],
          [r * 0.75, 0.67 * r],
          [1.08 * r, r * 0.6],
          [1.14 * r, 0.62 * r, BRONZE],
          [1.25 * r, r * 0.59],
          [1.42 * r, r * 0.18],
        ],
        14,
      )
      drum(DARK, -r * 0.32, r * 0.44, r * 0.061, 6)
      orb(BRONZE, 0, -r * 0.33, 0, r * 0.12)
      drum(IRON, r * 1.32, 0.68, r * 0.102, 6)
    })
  }
  function tower() {
    // Lower square and shallow blind trios above the refectory.
    box(W, 0, 7.15, 0, 8.52, 6.86, 8.52)
    for (const [y, w, h, col] of [
      [12.72, 8.68, 0.17, E],
      [12.9, 8.87, 0.11, L],
      [13.74, 8.76, 0.22, W],
      [13.96, 9.0, 0.22, L],
    ])
      box(col, 0, y, 0, w, h, w)
    facets(4, 4.27, () => {
      for (const v of [-1, 1]) {
        box(L, v * 3.47, 9.4, 0.043, 0.32, 3.35, 0.17)
        box(E, v * 3.98, 9.4, 0.038, 0.19, 3.33, 0.16)
      }
      for (const i of [-1, 0, 1]) {
        const x = 1.38 * i,
          y = i ? 11.74 : 12.22,
          r = i ? 0.396 : 0.55
        box(E, x, 10.73, 0.14, r * 2, y - 10.73, 0.035)
        fan(E, x, y, 0.17, r, 8)
        arc(L, x, y, 0.15, r, 0.113, 0.148, 0, PI, 8)
        for (const v of [-1, 1]) box(W, x + v * (r + 0.065), 10.73, 0.21, 0.128, y - 10.73, 0.16)
      }
      fan(W, 0, 13.13, 0.263, 1.67)
      arc(E, 0, 13.13, 0.2, 1.58, 0.22, 0.123)
      arc(L, 0, 13.13, 0.306, 1.75, 0.119, 0.052)
      arc(W, 0, 12.25, 0.233, 0.88, 0.188, 0.072)
    })
    loft(
      WINE,
      [
        [14.15, 4.57 * sqrt(2)],
        [14.93, 3.44 * sqrt(2)],
      ],
      4,
    )
    // Two open octagonal galleries. Their profile lines line up with the
    // reconstructed 2015 belfry rather than the older separate over-gate tower.
    const ap = 3.56,
      half = ap * Math.tan(PI / 8)
    step8(W, 14.61, 0.39, ap)
    facets(8, ap, () => {
      opening(0.61, 16.58, 19.28, 21.08, half, 0.82, false)
      box(W, 0, 14.75, -0.41, half * 2, 1.83, 0.82)
      box(E, 0, 15.88, 0.012, 1.32, 0.34, 0.037)
      box(L, 0, 15.91, 0.039, 1.21, 0.253, 0.034)
      box(S, 0, 16.51, -0.14, 1.34, 0.075, 0.48)
      for (const k of [-1, 1]) box(L, k * (half - 0.085), 14.9, 0, 0.14, 6.19, 0.12)
      opening(0.818, 21.63, 25.39, 27.68, half, 0.74)
      box(IRON, 0, 22.58, 0.012, 1.82, 0.066, 0.081)
      for (let j = -3; j <= 3; j++) box(DARK, j * 0.217, 21.63, 0, 0.045, 0.95, 0.044, true)
      for (let i = -2; i <= 2; i++) box(L, i * 0.455, 27.17, 0.04, 0.17, 0.36, 0.15)
    })
    for (const [y, r, h, col] of [
      [21.04, 3.65, 0.16, E],
      [21.19, 3.77, 0.16, L],
      [21.35, 3.68, 0.28, W],
      [27.67, 3.63, 0.18, E],
      [27.83, 3.79, 0.16, L],
      [27.99, 3.84, 0.086, GREY],
    ])
      step8(col, y, h, r)
    box(DARK, 0, 25.27, 0, 5.92, 0.26, 0.23)
    box(IRON, 0, 25.26, 0, 0.23, 0.26, 5.93)
    bell(0, 23.28, 0, 1.01)
    facets(4, 2.52, () => {
      bell(0, 24.09, 0, 0.52)
    })
    facets(
      4,
      2.46,
      () => {
        bell(0, 24.31, 0, 0.27)
      },
      PI / 4,
    )
    loft(WINE, [
      [28.04, 3.84 * R8],
      [28.68, 3.53 * R8],
      [29.21, 3.11 * R8],
      [29.76, 2.22 * R8],
    ])
    facets(
      4,
      3.51,
      () => {
        fan(L, 0, 28.015, 0.15, 1.02)
        arc(W, 0, 28, 0, 0.765, 0.3, 0.2)
        arc(L, 0, 28, 0.19, 0.901, 0.18, 0.064)
        arc(GREY, 0, 28, -0.45, 1.078, 0.06, 0.696)
        bead(DEEP, 0, 28.03, 0.244, 0.627, 16)
        arc(E, 0, 28.03, 0.269, 0.61, 0.082, 0.062, 0, TAU, 16)
        box(L, 0, 27.1, 0.139, 0.24, 0.31, 0.25)
      },
      PI / 4,
    )
    const top = 2.22
    facets(8, top, () => {
      opening(0.28, 30.34, 32.13, 33.73, 0.923, 0.41, false)
      box(W, 0, 29.52, -0.205, 1.86, 0.82, 0.41)
      for (const dir of [-1, 1]) box(L, dir * 0.844, 29.68, 0.02, 0.128, 3.96, 0.144)
    })
    step8(GREY, 29.51, 0.13, 2.31)
    step8(E, 33.61, 0.19, 2.27)
    step8(W, 33.8, 0.51, 2.22)
    step8(L, 34.31, 0.13, 2.37)
    loft(WINE, [
      [34.44, 2.4 * R8],
      [34.91, 2.02 * R8],
      [35.22, 1.55 * R8],
      [35.34, 0.97 * R8],
    ])
    facets(
      8,
      2.31,
      () => {
        box(L, 0, 34.18, 0, 0.34, 0.44, 0.343)
        drum(GREY, 34.62, 0.224, 0.233, 4, 0.081)
        orb(IRON, 0, 34.934, 0, 0.093, 0.162, 0.093, 6)
      },
      PI / 8,
    )
    step8(W, 35.27, 3.03, 0.878)
    facets(8, 0.875, () => {
      box(E, 0, 35.57, 0.008, 0.23, 1.8, 0.04)
      fan(Q, 0, 37.37, 0.031, 0.116, 6)
      box(L, 0.31, 35.4, 0.03, 0.107, 2.79, 0.086)
    })
    step8(E, 38.17, 0.16, 0.943)
    step8(L, 38.33, 0.16, 1.002)
    loft(
      G,
      [
        [38.49, 1.16],
        [38.78, 0.82],
        [39.18, 0.48],
        [39.47, 0.266],
      ],
      8,
    )
    drum(G, 39.46, 0.86, 0.237, 12)
    orb(G2, 0, 40.172, 0, 0.33, 0.31, 0.33, 12)
    cupola(40.349, 0.725, 3.78, 2.47, true)
  }

  function nave() {
    const a = 4.615
    step8(W, 9.47, 9.39, a)
    facets(8, a, (i) => {
      const x = a * Math.tan(PI / 8)
      for (const dir of [-1, 1]) box(W, dir * (x - 0.16), 10.41, 0.054, 0.21, 8.09, 0.127)
      windowPane(0, 13.07, 1.34, 3.42, true, 5, 2, i === 2)
      arc(L, 0, 16.49, 0.08, 0.96, 0.095, 0.135, 0.39, PI - 0.39, 10)
      for (const d of [-1, 1]) {
        bead(L, d * 0.773, 17.42, 0.09, 0.22)
        bead(E, d * 0.97, 17.25, 0.064, 0.148)
        beam(W, [d * 0.39, 17.55, 0.14], [d * 1.162, 17.06, 0.14], 0.13, 0.159)
      }
      box(L, 0, 17.39, 0.116, 0.42, 0.42, 0.145)
      for (let k = -3; k <= 3; k++) {
        box(L, k * 0.544, 18.534, 0.113, 0.239, 0.36, 0.245)
        box(W, k * 0.544, 18.785, 0.177, 0.29, 0.144, 0.269)
      }
    })
    for (const [h, r, t, col] of [
      [18.34, 4.72, 0.174, E],
      [18.9, 4.82, 0.169, L],
      [19.07, 4.98, 0.17, E],
      [19.24, 5.056, 0.142, W],
      [19.38, 5.15, 0.095, GREY],
    ])
      step8(col, h, t, r)
    // Eight folded facets and raised hips, crowned by pierced corner scrolls.
    const hood = [
      [19.46, 5.16],
      [20.15, 4.93],
      [21.01, 4.44],
      [21.84, 3.79],
      [22.51, 2.96],
      [22.95, 2.03],
      [23.06, 1.38],
    ]
    loft(
      GREY,
      hood.map(([y, r]) => [y, r * R8]),
    )
    facets(
      8,
      0,
      () => {
        for (let j = 1; j < hood.length; j++) {
          const [u, r] = hood[j - 1],
            [v, t] = hood[j]
          beam(DARK, [0, u, r * R8], [0, v, t * R8], 0.088, 0.118)
        }
        place(0, 19.47, 5.381, 0, () => {
          for (const k of [-1, 1]) arc(L, k * 0.342, 0.219, 0, 0.201, 0.137, 0.2, -0.26, PI + 0.26, 8)
          bead(W, 0, 0.65, 0.085, 0.282)
          bead(E, 0, 0.66, 0.109, 0.138)
          box(W, 0, 0.006, 0.094, 1.31, 0.126, 0.19)
        })
      },
      PI / 8,
    )
    step8(L, 22.95, 4.56, 1.45)
    facets(8, 1.45, () => {
      windowPane(0, 23.69, 0.342, 1.929, false, 4, 1)
      box(W, -0.545, 23.09, 0.02, 0.12, 4.2, 0.117)
      rosette(0, 26.063, 0.036, 0.219)
    })
    step8(E, 26.78, 0.17, 1.521)
    step8(W, 27.39, 0.15, 1.58)
    step8(GREY, 27.54, 0.12, 1.682)
    loft(
      G,
      [
        [27.65, 1.78],
        [28.075, 1.477],
        [28.405, 0.865],
      ],
      8,
    )
    facets(8, 1.65, () => orb(G2, 0, 27.84, 0, 0.13, 0.206, 0.13, 6), PI / 8)
    step8(W, 28.41, 2.38, 0.829)
    facets(
      8,
      0.815,
      () => {
        box(L, 0, 28.56, 0.024, 0.185, 2.046, 0.151)
        for (const y of [28.58, 29.326, 30.38]) box(E, 0, y, 0.045, 0.316, 0.172, 0.18)
      },
      PI / 8,
    )
    step8(L, 30.695, 0.178, 0.942)
    step8(G, 30.873, 0.38, 1.045, 0.834)
    cupola(31.202, 1.355, 4.412, 2.92)
  }

  function gable(y, w, rise, run, roof = ZINC, detail = true, overhang = 0.23) {
    // Gable is drawn on the near (positive z) end of a pitched roof.
    const r = w / 2,
      R = r + overhang,
      peak = y + rise,
      drip = y - (overhang * rise) / r
    face(W, [-r, y, 0], [r, y, 0], [0, peak, 0])
    face(E, [r, y, -run], [-r, y, -run], [0, peak, -run])
    for (const dir of [-1, 1]) {
      const a = [dir * R, drip, 0.28],
        b = [0, peak, 0.28],
        d = [dir * R, drip, -run],
        e = [0, peak, -run]
      if (dir < 0) face(roof, a, b, e, d)
      else face(roof, b, a, d, e)
      if (dir < 0) face(roof, b, a, d, e)
      else face(roof, a, b, e, d)
      beam(roof, a, b, 0.124, 0.115)
      beam(roof, a, d, 0.139, 0.161)
      const n = ceil(run / (roof === ZINC ? 0.82 : 0.48))
      for (let j = 1; j < n; j++) {
        const z = (-run * j) / n
        beam(roof === ZINC ? SEAM : GREY, [dir * R, drip + 0.011, z], [0, peak + 0.011, z], 0.029, 0.03)
      }
      if (detail) {
        beam(E, [dir * (r - 0.04), y - 0.07, 0.095], [0, peak - 0.06, 0.095], 0.166, 0.212)
        beam(L, [dir * (r - 0.14), y - 0.18, 0.12], [0, peak - 0.192, 0.12], 0.072, 0.157)
        for (let x = 0.57; x < r - 0.26; x += 0.78)
          box(L, x * dir, peak - (rise * x) / r - 0.402, 0.092, 0.259, 0.166, 0.212)
      }
    }
    if (detail) {
      box(L, 0, y - 0.206, 0.06, w + 0.25, 0.219, 0.383)
      box(Q, 0, y - 0.301, 0.062, w + 0.114, 0.085, 0.293)
      for (let x = -r + 0.27; x < r; x += 0.738) box(W, x, y - 0.482, 0.112, 0.267, 0.193, 0.26)
    }
  }
  function base(x, z, w, d, h = 8.53) {
    box(PL, x, -0.106, z, w + 0.096, 0.526, d + 0.096)
    box(W, x, 0.42, z, w, h - 0.42, d)
    box(Q, x, 0.382, z, w + 0.071, 0.091, d + 0.071)
    for (const [delta, span, thick, col] of [
      [1.117, 0.106, 0.08, E],
      [0.46, 0.125, 0.187, E],
      [0.31, 0.155, 0.31, L],
      [0.13, 0.124, 0.471, Q],
    ])
      box(col, x, h - delta, z, w + span, thick, d + span)
    block(x, z, w, d)
  }
  function standingFigure(x, y, z, h, painted = false) {
    // Small original, low relief figures for the arched panels. The surviving
    // sculptures and mosaics are not textures pasted from photographs.
    const cloak = painted ? color(0x653d40) : W,
      lining = painted ? color(0x405363) : L,
      skin = painted ? color(0xc69a68) : W,
      edge = painted ? G2 : E
    place(x, y, z, 0, () => {
      const f = (u, v, t) => [h * u, h * v, t]
      const border = painted ? color(0x4d3023) : E
      const hem = [
        [0.025, 0.165, -0.008],
        [0.21, 0.147, 0.002],
        [0.454, 0.128, 0.004],
        [0.676, 0.153, 0],
        [0.74, 0.116, 0.002],
        [0.794, 0.054, -0.007],
      ]
      function drape(i, j) {
        const [v, w, u] = hem[j],
          q = i / 6 - 1
        const a = 0.016 + 0.083 * (1 - q * q) + 0.028 * sin(i * 2.761 + v * 1.94)
        return f(u + q * w, v + 0.013 * abs(q) + 0.012 * sin(i * 1.741 + j * 0.42), a + 0.021)
      }
      for (let j = 0; j < hem.length - 1; j++)
        for (let i = 0; i < 12; i++) {
          face(
            i > 3 && i < 8 ? lining : cloak,
            drape(i, j),
            drape(i + 1, j),
            drape(i + 1, j + 1),
            drape(i, j + 1),
          )
        }
      for (const k of [-1, 1]) {
        for (let i = 0; i < 3; i++)
          beam(
            cloak,
            f(0.13 * k, 0.697 - i * 0.023, 0.08),
            f(0.151 * k, 0.508 - i * 0.016, 0.094 + 0.011 * i),
            0.046 * h,
            0.073,
          )
        beam(lining, f(0.15 * k, 0.476, 0.106), f(0.042 * k, 0.59 + k * 0.058, 0.151), 0.067 * h, 0.071)
        orb(skin, 0.034 * h * k, h * (0.587 + k * 0.063), 0.179, 0.029 * h, 0.038 * h, 0.039, 6)
        for (let j = 0; j < 3; j++) {
          const v = 0.034 * j
          beam(edge, f((0.097 - v) * k, 0.428, 0.109), f((0.14 - v) * k, 0.054, 0.096), 0.007 * h, 0.033)
        }
      }
      bead(edge, 0, h * 0.863, 0.006, h * 0.126, 16)
      arc(painted ? G3 : L, 0, h * 0.863, 0.043, h * 0.118, h * 0.01, 0.013, -0.67, PI + 0.68, 13)
      orb(border, -0.004 * h, h * 0.854, 0.071, h * 0.081, h * 0.095, 0.058, 8)
      orb(skin, 0, h * 0.85, 0.115, h * 0.063, h * 0.078, 0.061, 10)
      for (const k of [-1, 1]) {
        beam(border, f(k * 0.012, 0.858, 0.174), f(k * 0.052, 0.863, 0.157), 0.006 * h, 0.013)
        beam(border, f(k * 0.014, 0.836, 0.175), f(k * 0.031, 0.817, 0.168), 0.013 * h, 0.013)
        for (let j = 0; j < 2; j++) {
          const u = 0.017 + j * 0.023
          face(
            painted ? color(0xaba18f) : L,
            f(0, 0.733 + j * 0.011, 0.17),
            f(k * u, 0.783, 0.147),
            f(0.043 * k, 0.817, 0.174),
          )
        }
      }
      face(skin, f(-0.013, 0.84, 0.17), f(0.009, 0.834, 0.196), f(0, 0.872, 0.171))
      face(skin, f(0.009, 0.834, 0.196), f(0.017, 0.84, 0.169), f(0, 0.872, 0.171))
      box(edge, 0.073 * h, h * 0.47, 0.176, 0.107 * h, 0.135 * h, 0.034)
      box(lining, 0.073 * h, h * 0.479, 0.197, 0.09 * h, 0.116 * h, 0.016)
      box(edge, 0.073 * h, h * 0.498, 0.209, 0.008 * h, 0.071 * h, 0.011)
      box(edge, 0.073 * h, h * 0.542, 0.209, 0.04 * h, 0.007 * h, 0.012)
    })
  }
  function panel(x, y, w, h, top = true) {
    const t = y + h,
      r = w / 2
    box(E, x, y, 0.026, w, h, 0.067)
    box(W, x, y + 0.09, 0.069, w - 0.161, h - 0.109, 0.032)
    for (const dir of [-1, 1]) box(L, x + dir * (r + 0.05), y, 0.055, 0.103, h, 0.14)
    box(E, x, y - 0.067, 0.076, w + 0.18, 0.077, 0.153)
    if (top) {
      fan(E, x, t, 0.063, r)
      arc(L, x, t, 0.051, r, 0.111, 0.087)
    } else box(E, x, t, 0.069, w + 0.181, 0.11, 0.159)
  }
  function door(w, h, arched, light = false) {
    // w includes both leaves and h is at the springing line.
    const y = 0.42,
      t = h + y,
      r = w / 2,
      door = light ? Q : PANEL,
      edge = light ? E : B
    box(BLACK, 0, y, 0.034, w + 0.237, h + 0.134, 0.084)
    if (arched) {
      fan(BLACK, 0, t, 0.084, r + 0.1)
      arc(E, 0, t, 0.014, r + 0.076, 0.117, 0.144, 0, PI, 16)
      arc(L, 0, t, 0.141, r + 0.172, 0.103, 0.114, 0, PI, 16)
      for (let i = 1; i < 12; i++) {
        const a = (i * PI) / 12
        beam(IRON, [0, t, 0.127], [cos(a) * r, t + sin(a) * r, 0.127], 0.033)
      }
      arc(IRON, 0, t, 0.102, r * 0.52, 0.034, 0.048)
    } else {
      box(E, 0, t, 0.076, w + 0.54, 0.171, 0.19)
      box(L, 0, t + 0.17, 0.084, w + 0.73, 0.081, 0.224)
    }
    for (const k of [-1, 1]) {
      box(E, k * (r + 0.173), y, 0.09, 0.171, h, 0.197)
      box(W, k * (r + 0.246), y, 0.074, 0.127, h + 0.079, 0.229)
      box(door, k * r * 0.49, y + 0.04, 0.099, r * 0.965, h - 0.097, 0.097)
      for (let j = 0; j < 3; j++) {
        box(
          edge,
          k * r * 0.49,
          y + 0.133 + (j * (h - 0.174)) / 3,
          0.159,
          r * 0.774,
          (h - 0.174) / 3 - 0.086,
          0.034,
        )
        box(
          door,
          k * r * 0.49,
          y + 0.187 + (j * (h - 0.174)) / 3,
          0.189,
          r * 0.667,
          (h - 0.174) / 3 - 0.194,
          0.043,
        )
      }
      for (const v of [0.34, h - 0.34]) box(IRON, k * r * 0.803, y + v, 0.224, 0.368, 0.065, 0.044)
      box(BRONZE, k * 0.128, y + 0.932, 0.212, 0.074, 0.224, 0.063)
      orb(G3, k * 0.128, y + 1.052, 0.273, 0.056, 0.062, 0.059)
    }
    box(IRON, 0, 0.4, 0.165, w + 0.164, 0.052, 0.351)
  }
  function steps(r, count = 3) {
    for (let i = 0; i < count; i++) {
      place(0, 0, 0.09, 0, () => drum(i % 2 ? T : SILL, 0.14 * i, 0.14, r - i * 0.237, 28))
    }
  }
  function flankColumn() {
    const profile = [
      [0.619, 0.625],
      [0.703, 0.625],
      [0.76, 0.574, E],
      [0.88, 0.553],
      [0.94, 0.595],
      [1.013, 0.562],
      [1.052, 0.526],
      [6.71, 0.471],
      [6.764, 0.513],
      [6.841, 0.485, E],
      [6.91, 0.533],
      [7.23, 0.672],
      [7.28, 0.689, E],
      [7.378, 0.689],
    ]
    box(E, 0, 0.4, 0, 1.336, 0.224, 1.336)
    loft(W, profile, 26)
    facets(12, 0.563, () => {
      face(L, [-0.097, 7.237, 0.109], [0, 6.927, -0.015], [0.097, 7.237, 0.109])
    })
    box(W, 0, 7.358, 0, 1.393, 0.148, 1.393)
    box(L, 0, 7.501, 0, 1.48, 0.125, 1.48)
  }
  function portico(w, depth) {
    const r = w / 2
    box(PL, 0, -0.07, -depth / 2, w, 0.471, depth)
    box(E, 0, 0.363, -depth / 2, w + 0.15, 0.085, depth + 0.104)
    steps(3.19)
    block(0, -depth * 0.47, w, depth * 0.96)
    for (const j of [-3, -1, 1, 3]) {
      const x = (j * (r - 0.956)) / 3
      place(x, 0, -0.855, 0, flankColumn)
    }
    place(0, 0, -depth + 0.021, 0, () => {
      for (const k of [-1, 1]) {
        windowPane(k * 3.407, 1.568, 1.54, 3.319)
        panel(k * 3.407, 5.59, 1.57, 0.82, false)
        box(W, k * (r - 0.464), 0.418, 0.029, 0.712, 7.32, 0.154)
      }

      door(2.013, 3.709, false, true)
      panel(0, 4.824, 2.127, 1.002, false)
      rosette(0, 5.314, 0.09, 0.363)
      for (const i of [-1, 1]) rosette(i * 3.419, 5.913, 0.085, 0.334)
    })
    box(W, 0, 7.606, -depth * 0.57, w + 0.063, 0.986, depth * 1.14)
    box(E, 0, 7.684, -depth * 0.498, w + 0.174, 0.103, depth + 0.081)
    box(L, 0, 7.942, -depth * 0.475, w + 0.186, 0.134, depth + 0.164)
    gable(8.591, w + 0.154, 2.45, 12.41)
    rosette(0, 9.424, 0.062, 0.544)
    for (const dir of [-1, 1]) beam(E, [0.61 * dir, 9.429, 0.088], [1.207 * dir, 8.906, 0.096], 0.173, 0.128)
  }
  function side(reverse) {
    // Each side is drawn looking toward the façade. The northern portico
    // is slightly offset in the mapped footprint.
    const k = reverse ? -1 : 1,
      px = reverse ? 7.177 : 8.424
    place(k * px, 0, 14.838, 0, () => portico(reverse ? 11.846 : 12.164, 1.995))
    place(-12.613 * k, 0, 12.995, 0, () => {
      const d = 0.282
      box(W, 0, 0.415, -d / 2, 9.455, 8.193, d)
      box(PL, 0, 0, -d / 2 + 0.065, 9.528, 0.409, d + 0.203)
      reveals(-4.726, 4.726, 0.398, 7.519, 0.198, [[0, 1.421, 1.781, 3.568, false]])
      windowPane(0, 1.449, 1.628, 3.48)
      box(L, 0, 1.338, 0.186, 2.005, 0.117, 0.316)
      place(0, 0, 0.186, 0, () => {
        for (const sign of [-1, 1]) {
          panel(sign * 2.186, 1.405, 1.198, 3.573, false)
          standingFigure(sign * 2.186, 1.49, 0.109, 3.17)
          box(W, sign * 4.286, 0.41, 0.057, 0.687, 7.217, 0.189)
          for (const [h, w] of [
            [7.294, 0.815],
            [7.428, 0.946],
            [7.541, 1.034],
          ])
            box(L, sign * 4.286, h, 0.064, w, 0.138, 0.26)
        }
        panel(0, 5.56, 5.119, 1.379, false)
        if (!reverse) for (let j = -4; j <= 4; j++) rosette(j * 0.53, 6.043, 0.096, 0.264)
        box(E, 0, 7.502, -0.029, 9.486, 0.135, 0.258)
      })
      box(E, 0, 8.02, 0.024, 9.583, 0.212, 0.156)
      gable(8.621, 9.482, 1.818, 9.851, ZINC, false)
      rosette(0, 9.394, 0.074, 0.4)
    })
    place(0, 0, 12.845, 0, () => {
      const starts = reverse ? [-1.171, 7.87] : [-7.87, 2.284]
      const centers = reverse ? [6.285, 3.126, -0.033] : [-6.285, -2.839, 0.607]
      const holes = centers.map((x) => [x, 1.516, 1.624, 3.417, true])
      reveals(...starts, 0.332, 7.522, 0.244, holes)
      const mid = (starts[0] + starts[1]) / 2,
        span = starts[1] - starts[0]
      box(PL, mid, -0.041, 0.165, span, 0.392, 0.193)
      box(Q, mid, 0.324, 0.153, span, 0.063, 0.214)
      box(E, mid, 7.378, 0.144, span, 0.169, 0.261)
      for (let i = 0; i < 3; i++) {
        const x = centers[i]
        windowPane(x, 1.544, 1.501, 3.305)
        fan(E, x, 4.933, 0.151, 0.842, 12)
        arc(L, x, 4.933, 0.172, 0.811, 0.144, 0.143)
        box(L, x, 1.431, 0.194, 1.948, 0.117, 0.382)
        box(E, x, 1.376, 0.123, 1.781, 0.077, 0.321)
        box(Q, x, 4.828, 0.14, 1.67, 0.105, 0.123)
        box(L, x, 4.903, 0.173, 1.824, 0.066, 0.148)
        for (const side of [-1, 1]) box(E, x + side * 0.86, 4.884, 0.264, 0.198, 0.092, 0.121)
        if (i < 2) {
          const a = (centers[i] + centers[i + 1]) * 0.5
          rosette(a, 5.946, 0.255, 0.293)
          box(E, a, 4.898, 0.248, abs(centers[i + 1] - x) - 1.682, 0.072, 0.089)
          box(SEAM, a, 6.311, 0.272, 0.016, 0.953, 0.022)
          box(IRON, a, 6.366, 0.299, 0.052, 0.082, 0.081)
        }
      }
      for (const x of [-7.769 * k, (px - 6.206) * k]) {
        place(x, 0, 0.352, 0, () => {
          drum(ZINC, 0.453, 7.537, 0.082, 8)
          for (const y of [0.617, 3.359, 6.712]) box(SEAM, 0, y, 0, 0.22, 0.07, 0.211)
          beam(ZINC, [0, 7.919, 0], [0, 8.471, 0.282], 0.158)
          beam(SEAM, [0, 0.443, 0], [0, 0.203, 0.241], 0.14)
        })
      }
    })
  }
  function apse() {
    const radius = 3.707
    drum(PL, -0.113, 0.532, radius + 0.051, 32)
    drum(W, 0.419, 8.115, radius, 32)
    for (const [y, h, r, col] of [
      [0.408, 0.076, radius + 0.061, Q],
      [7.481, 0.097, radius + 0.061, E],
      [8.143, 0.176, radius + 0.163, W],
      [8.32, 0.119, radius + 0.286, L],
      [8.434, 0.133, radius + 0.361, E],
    ])
      drum(col, y, h, r, 32)
    solid(0, 0, 5.018, 5.018)
    for (const a of [-PI / 2, -PI / 4, 0, PI / 4, PI / 2]) {
      place(radius * sin(a), 0, radius * cos(a), a, () => {
        if (abs(a) === PI / 2) windowPane(0, 1.565, 1.375, 3.29)
        else {
          panel(0, 1.322, 1.409, 3.211)
          if (a === 0) for (const k of [-1, 1]) standingFigure(0.337 * k, 1.475, 0.092, 2.776)
        }
        rosette(0, 5.899, 0.014, 0.253)
        for (const k of [-1, 1])
          for (let i = 0; i < 6; i++) {
            const u = k * 0.826,
              v = k * 1.492,
              h = 2.152 + 0.476 * i
            beam(E, [u, h, -0.072], [v, h, -0.302], 0.035, 0.059)
          }
      })
    }
    const p = [
      [8.54, 4.201],
      [8.661, 3.88],
      [8.974, 3.536],
      [9.637, 3.235],
      [10.136, 2.892],
      [10.474, 2.472],
      [10.749, 1.91],
      [10.923, 1.067],
    ]
    loft(ZINC, p, 32)
    facets(
      16,
      0,
      () => {
        for (let j = 1; j < p.length; j++)
          beam(SEAM, [0, p[j - 1][0], p[j - 1][1] + 0.014], [0, p[j][0], p[j][1] + 0.014], 0.037, 0.044)
      },
      PI / 32,
    )
    step8(W, 10.823, 0.989, 1.096)
    step8(E, 11.798, 0.178, 1.184)
    step8(G, 11.967, 0.337, 1.252, 0.761)
    facets(8, 1.198, () => bead(G2, 0, 12.176, 0.016, 0.096), PI / 8)
    step8(W, 12.281, 1.813, 0.719)
    facets(8, 0.718, () => windowPane(0, 12.631, 0.247, 1.049, false, 3, 1))
    step8(L, 14.074, 0.167, 0.802)
    step8(G, 14.236, 0.167, 0.83, 0.663)
    cupola(14.381, 1.127, 3.127, 2.443)
  }
  function altar() {
    place(0, 0, 0, 0, () => {
      base(0, -4.991, 13.07, 9.982, 8.606)
      gable(8.606, 13.174, 2.431, 12.008)
      box(E, 0, 1.283, 0.072, 13.146, 0.116, 0.156)
      panel(0, 2.16, 3.786, 2.432)
      rosette(0, 6.964, 0.112, 0.401)
      standingFigure(0, 2.665, 0.116, 3.286)
      for (const k of [-1, 1]) {
        standingFigure(k * 1.2, 2.194, 0.126, 1.831)
        place(k * 6.535, 0, -2.032, (k * PI) / 2, () => windowPane(0, 1.582, 1.196, 3.265))
      }
    })
  }
  function narthex() {
    reveals(-5.87, 5.87, 0.423, 7.219, 0.143, [
      [0, 0.432, 2.262, 2.513, true],
      [0, 5.04, 1.356, 1.467, false],
      ...[-3.716, 3.716].flatMap((x) => [
        [x, 5.04, 1.356, 1.467, false],
        [x, 1.176, 1.766, 2.189, false],
      ]),
    ])
    windowPane(0, 5.067, 1.217, 1.361, false, 2, 2)
    box(E, 0, 7.138, 0.102, 11.741, 0.117, 0.205)
    for (const sign of [-1, 1]) {
      const u = 3.716 * sign
      windowPane(u, 5.067, 1.204, 1.361, false, 2, 2)
      windowPane(u, 1.213, 1.628, 2.026)
      box(E, u, 3.385, 0.127, 2.021, 0.151, 0.262)
      for (const x of [sign * 1.916, sign * 5.421]) {
        box(W, x, 0.451, 0.084, 0.627, 7.442, 0.213)
        box(L, x, 0.403, 0.148, 0.757, 0.211, 0.183)
        for (const y of [6.555, 6.826, 7.636]) box(E, x, y, 0.136, 0.767, 0.137, 0.239)
      }
      box(E, 1.347 * sign, 0.402, 0.163, 0.294, 3.926, 0.213)
      box(L, 1.347 * sign, 4.32, 0.169, 0.418, 0.165, 0.26)
      box(E, sign * 3.693, 4.168, 0.057, 4.31, 0.063, 0.133)
    }
    steps(2.241)
    door(2.07, 2.512, true)
    rosette(0, 4.548, 0.152, 0.221)
    gable(8.289, 12.137, 2.037, 7.204, ZINC, false, 0.301)
    windowPane(0, 8.543, 0.506, 0.817, false, 2, 2)
    for (const sign of [-1, 1])
      place(sign * 5.914, 0, -3.324, (sign * PI) / 2, () => {
        if (sign === 1) {
          panel(0, 1.04, 3.007, 2.838)
          for (let k = -2; k <= 2; k++) rosette(k * 0.438, 2.83 + 0.285 * cos(k), 0.111, 0.226)
          box(E, 0, 1.683, 0.103, 2.109, 0.143, 0.174)
          box(W, 0, 1.313, 0.103, 2.271, 0.314, 0.204)
        } else {
          windowPane(0, 5.051, 1.271, 1.361, false, 2, 2)
          panel(0, 1.396, 1.553, 2.174, false)
        }
      })
  }
  function church() {
    base(-1.59, 0, 31.406, 25.69)
    base(-20.534, 0, 6.532, 11.828, 8.251)
    place(-23.8, 0, 0, -PI / 2, narthex)
    place(-17.293, 0, 0, -PI / 2, () => {
      for (const k of [-1, 1]) windowPane(k * 9.137, 1.593, 1.57, 3.199)
      gable(8.581, 26.077, 2.786, 31.62, ZINC, false, 0.364)
    })
    // West chimney with zinc cap and drip edge.
    box(SEAM, -19.47, 8.62, -3.701, 0.906, 1.461, 0.751)
    box(GREY, -19.47, 10.043, -3.701, 1.013, 0.147, 0.896)
    side(false)
    place(0, 0, 0, PI, () => side(true))
    place(23.8, 0, 0, PI / 2, altar)
    for (const j of [-1, 1]) place(16.775, 0, 9.1 * j, PI / 2, apse)
    place(-12.222, 0, 0, 0, tower)
    place(8.409, 0, 0, 0, nave)
  }
  // Успенский (Михаило-Архангельский) собор, w96769923. Plan origin
  // is the midpoint of the two opposite corners of the broad main block.
  // Two materials suffice at this distance; coloured recesses stand for
  // windows, but the four arched faces of the belfry are actually open.
  if (distant) {
    const x = -509.32,
      z = 460.575
    group.position.set(x, ground(x, z), z)
    group.name = 'Собор Михаила Архангела · дальний план'
    group.userData.osm = 'w96769923'
    gild.metalness = 0.54
    gild.emissive.set(0x684617)
    const slate = color(0x687075),
      glass = color(0x40484e),
      shade = color(0x6a6862),
      ash = color(0xbfb8a7)
    function slit(w, y, h, col = glass) {
      const r = w * 0.5,
        spring = y + h - r
      face(col, [-r, y, 0.036], [r, y, 0.036], [r, spring, 0.036], [-r, spring, 0.036])
      fan(col, 0, spring, 0.036, r, 6)
      box(Q, 0, y - 0.109, 0.063, w + 0.31, 0.126, 0.22)
    }
    function crown(y, r, h) {
      loft(
        G2,
        [
          [y, 0.74 * r],
          [y + h * 0.19, r],
          [y + h * 0.36, r * 0.941],
          [y + h * 0.73, r * 0.369],
          [y + h, r * 0.114],
        ],
        12,
      )
      cross(y + h - 0.069, 4.274, false)
    }
    function pediment(w, y, rise, extent) {
      const r = 0.5 * w
      face(W, [-r, y, 0.066], [r, y, 0.066], [0, y + rise, 0.066])
      for (const k of [-1, 1]) {
        beam(E, [r * k, y, 0.09], [0, y + rise, 0.09], 0.319, 0.358)
        const a = [k * (r + 0.18), y, 0.313],
          b = [0, y + rise + 0.149, 0.313]
        const e = [0, y + rise + 0.149, -extent],
          d = [k * (r + 0.18), y, -extent]
        if (k === 1) face(slate, b, a, d, e)
        else face(slate, a, b, e, d)
      }
      box(L, 0, y - 0.559, 0.13, w + 0.28, 0.62, 0.48)
    }
    function porticoFront() {
      box(E, 0, -1.4, -1.173, 17.607, 2.528, 2.529)
      box(E, 0, 12.222, -1.145, 17.593, 1.63, 2.622)
      for (const j of [-3, -1, 1, 3]) {
        const center = j * 2.39
        for (const k of [-1, 1]) {
          const u = center + k * 0.676
          box(W, u, 1.11, -0.81, 0.886, 10.987, 0.951)
          box(L, u, 11.922, -0.81, 1.231, 0.488, 1.21)
          box(E, u, 1.11, -0.81, 1.091, 0.491, 1.11)
        }
      }
      for (const u of [-4.78, 0, 4.78])
        place(u, 0, -1.233, 0, () => {
          slit(2.07, 2.165, 7.23)
          box(E, 0, 5.183, 0.074, 2.073, 0.111, 0.151)
          box(E, 0, 2.178, 0.075, 0.123, 7.213, 0.154)
          bead(glass, 0, 10.813, 0.049, 0.991, 10)
        })
      pediment(17.59, 13.787, 3.54, 8.084)
    }
    function rotunda() {
      // Broad lantern and low golden dome over a double-pilaster rotunda.
      const r = 10.711
      drum(W, 13.673, 11.92, r, 32)
      facets(
        16,
        r * cos(PI / 32),
        () => {
          slit(1.769, 17.638, 6.392)
          box(E, 0, 21.476, 0.081, 1.776, 0.124, 0.144)
          box(E, 0, 17.639, 0.087, 0.108, 6.227, 0.153)
          for (const k of [-1, 1]) {
            box(L, k * 1.643, 16.383, 0.015, 0.466, 8.346, 0.374)
            box(E, k * 1.643, 24.598, 0.054, 0.662, 0.346, 0.581)
          }
        },
        PI / 32,
      )
      for (const [h, a, rad, top, col] of [
        [16.12, 0.364, 10.927, 10.911, Q],
        [24.969, 0.478, 10.936, 11.132, E],
        [25.409, 0.42, 11.181, 11.413, L],
        [25.806, 2.116, 10.464, 10.464, W],
        [27.893, 0.243, 10.814, 11.014, Q],
        [28.116, 0.414, 11.126, 11.392, L],
        [28.494, 0.154, 11.398, 11.387, slate],
      ]) {
        drum(col, h, a, rad, 32, top)
      }
      facets(
        16,
        10.448,
        () => {
          bead(ash, 0, 26.813, 0.066, 0.813, 10)
          bead(glass, 0, 26.813, 0.11, 0.603, 10)
        },
        PI / 32,
      )
      const dome = [
        [28.619, 10.829],
        [28.911, 10.762],
        [30.467, 9.926],
        [31.854, 8.846],
        [33.078, 7.493],
        [34.231, 5.673],
        [35.024, 3.624],
        [35.314, 2.421],
      ]
      loft(G2, dome, 32)
      facets(
        16,
        0,
        () => {
          for (let i = 1; i < dome.length; i++) {
            const [a, r0] = dome[i - 1],
              [b, r1] = dome[i]
            beam(G, [0, a, r0 + 0.019], [0, b, r1 + 0.019], 0.078, 0.12)
          }
        },
        PI / 32,
      )
      drum(E, 35.27, 0.484, 2.629, 16, 2.46)
      drum(L, 35.75, 4.272, 2.044, 16)
      facets(8, 2.029, () => {
        slit(0.686, 36.16, 3.191)
        box(W, -0.875, 35.844, -0.073, 0.289, 3.829, 0.302)
      })
      drum(L, 39.85, 0.524, 2.218, 16, 2.57)
      loft(
        G,
        [
          [40.347, 2.471],
          [40.914, 2.119],
          [41.481, 1.487],
          [41.83, 0.727],
        ],
        16,
      )
      drum(G, 41.76, 0.741, 0.591, 10)
      crown(42.47, 0.913, 2.184)
    }
    function campanile() {
      drum(W, -2.101, 16.345, 5.085, 8)
      drum(L, 13.769, 1.031, 5.303, 8, 5.454)
      for (const k of [-1, 1])
        for (const l of [-1, 1]) {
          box(W, k * 3.129, 14.671, 3.129 * l, 2.57, 10.273, 2.57)
          box(L, k * 3.129, 24.624, 3.129 * l, 2.71, 0.454, 2.71)
        }
      facets(4, 4.221, () => {
        opening(1.948, 14.763, 21.657, 25.322, 4.377, 1.254, false)
        for (const k of [-1, 1]) {
          box(W, 3.092 * k, 14.748, 0.211, 1.156, 10.772, 0.518)
          box(E, 3.092 * k, 24.723, 0.299, 1.312, 0.494, 0.682)
        }
        arc(L, 0, 21.657, 0.034, 1.964, 0.274, 0.25, 0, PI, 9)
        box(L, 0, 25.237, 0.121, 9.147, 0.442, 0.687)
      })
      loft(
        shade,
        [
          [17.213, 1.314],
          [17.582, 1.264],
          [18.401, 0.841],
          [19.464, 0.726],
          [19.847, 0.127],
        ],
        10,
      )
      box(shade, 0, 19.67, 0, 0.137, 5.842, 0.137)
      box(W, 0, 25.542, 0, 8.932, 1.114, 8.932)
      box(E, 0, 26.51, 0, 9.583, 0.547, 9.583)
      drum(ash, 26.986, 0.942, 4.88, 8, 3.627)
      drum(W, 27.851, 5.347, 3.207, 16)
      facets(8, 3.146, () => {
        slit(0.967, 28.517, 3.989, shade)
        box(L, 1.271, 28.059, -0.106, 0.394, 4.981, 0.411)
      })
      drum(E, 33.094, 0.766, 3.399, 16, 3.86)
      loft(
        G2,
        [
          [33.801, 3.635],
          [34.39, 3.526],
          [35.137, 2.938],
          [35.786, 2.142],
          [36.612, 1.328],
          [37.703, 0.844],
          [38.471, 0.688],
        ],
        16,
      )
      crown(38.4, 0.986, 2.424)
    }
    place(0, 0, 0, 0.279622495, () => {
      box(ash, 0, -2.52, 0, 42.664, 3.551, 30.159)
      box(W, 0, 0.961, 0, 42.531, 12.813, 29.925)
      box(L, 0, 13.447, 0, 43.249, 0.577, 30.529)
      box(slate, 0, 13.983, 0, 42.781, 0.216, 30.109)
      box(W, 24.976, -2.081, -1.069, 7.621, 15.71, 19.55)
      for (const sign of [-1, 1]) {
        place(25.015, 0, -1.069 + sign * 9.784, sign < 0 ? PI : 0, () => {
          for (const j of [-1, 1])
            place(j * 1.611, 0, 0, 0, () => {
              slit(1.407, 2.519, 6.182)
              bead(glass, 0, 10.715, 0.103, 0.694, 10)
            })
          box(L, 0, 13.125, 0.065, 7.738, 0.568, 0.446)
        })
      }
      place(30.034, 0, -1.069, PI / 2, porticoFront)
      for (const k of [-1, 1]) {
        place(8.06, 0, k * 16.215, k < 0 ? PI : 0, porticoFront)
        for (let j = 0; j < 4; j++)
          place(-18.511 + j * 4.348, 0, k * 14.971, k < 0 ? PI : 0, () => {
            slit(1.934, 2.217, 7.163)
            bead(glass, 0, 11.45, 0.113, 0.834, 10)
            box(L, 1.812, 1.024, 0.049, 0.52, 11.716, 0.301)
          })
      }
      place(7.902, 0, -0.637, 0, rotunda)
      place(-21.206, 0, -0.478, 0, campanile)
    })
    flush('Михаило-Архангельский собор')
    return group
  }
  place(0, 0, 0, AXIS, church)
  flush('Собор')

  // The kiosk over the well is a separate, octagonal chapel in the fence.
  function chapel() {
    const a = 2.025
    block(0, 0, 3.669, 3.669)
    step8(B, -0.45, 0.91, 2.214)
    step8(T, 0.45, 0.177, 2.206)
    step8(E, 0.613, 0.142, 2.197, 2.145)
    step8(W, 0.737, 3.94, a)
    step8(E, 4.223, 0.116, 2.068)
    step8(W, 4.338, 0.263, 2.109)
    step8(L, 4.601, 0.123, 2.187, 2.252)
    step8(E, 4.722, 0.186, 2.25, 2.323)
    step8(GREY, 4.905, 0.066, 2.475)
    facets(8, a, (i) => {
      for (const sign of [-1, 1]) {
        box(L, sign * 0.77, 0.712, 0.018, 0.146, 3.59, 0.094)
        box(E, sign * 0.759, 0.679, 0.035, 0.231, 0.18, 0.146)
      }
      for (let j = -3; j <= 3; j++) {
        arc(L, j * 0.219, 4.449, 0.061, 0.071, 0.036, 0.051, -1.7, 3.98, 7)
      }
      if (!i) {
        place(0, 0.162, 0.026, 0, () => door(1.295, 1.968, true))
        for (let j = 0; j < 4; j++)
          place(0, 0, 0.146, 0, () => drum(B, 0.146 * j, 0.146, 1.449 - 0.126 * j, 32))
        for (const k of [-1, 1]) {
          beam(IRON, [0.994 * k, 0.89, 1.272], [0.994 * k, 1.523, 0.032], 0.045)
          beam(IRON, [0.994 * k, 0.227, 1.272], [0.994 * k, 0.918, 1.272], 0.043)
          beam(IRON, [0.867 * k, 2.418, 0.062], [0.867 * k, 3.094, 0.822], 0.054)
          arc(IRON, 0.867 * k, 2.247, 0.116, 0.16, 0.037, 0.056, 0, TAU, 12)
        }
        arc(PATINA, 0, 3.048, 0.025, 0.907, 0.042, 1.096, 0, PI, 24)
        arc(IRON, 0, 3.049, 1.091, 0.845, 0.135, 0.071, 0, PI, 24)
        for (let j = 1; j < 12; j++) {
          const a = (j * PI) / 12
          bead(BRONZE, 0.893 * cos(a), 3.051 + 0.893 * sin(a), 1.171, 0.065, 8)
        }
      } else if (i === 2 || i === 6) {
        windowPane(0, 1.629, 0.932, 1.615, true, 2, 2)
        for (let j = -3; j <= 3; j++) box(DARK, j * 0.137, 1.489, 0.186, 0.027, 1.819, 0.03)
        for (const y of [1.737, 2.108, 2.886, 3.174]) box(IRON, 0, y, 0.19, 1.121, 0.03, 0.044)
        for (let j = 1; j < 10; j++)
          beam(
            IRON,
            [0, 3.244, 0.177],
            [0.49 * cos((j * PI) / 10), 3.244 + 0.49 * sin((j * PI) / 10), 0.178],
            0.024,
          )
        arc(IRON, 0, 3.244, 0.133, 0.441, 0.036, 0.125)
      } else {
        panel(0, 1.769, 0.741, 1.391)
        box(T, 0, 1.827, 0.093, 0.642, 1.357, 0.034)
        fan(T, 0, 3.181, 0.123, 0.316)
        arc(G3, 0, 3.18, 0.122, 0.307, 0.022, 0.021)
        standingFigure(0, 1.869, 0.139, 1.536, true)
        rosette(0, 3.881, 0.048, 0.214)
        place(0, 0.689, 0.269, 0, () => {
          loft(
            L,
            [
              [0, 0.208],
              [0.063, 0.215],
              [0.124, 0.126],
              [0.167, 0.137],
              [0.22, 0.216],
              [0.287, 0.271],
              [0.408, 0.299],
              [0.441, 0.278],
              [0.467, 0.323],
              [0.511, 0.306],
            ],
            18,
          )
          drum(E, 0.511, 0.054, 0.261, 18, 0.197)
        })
      }
    })
    const roof = [
      [4.963, 2.1],
      [5.131, 2.052],
      [5.423, 1.939],
      [5.756, 1.743],
      [6.033, 1.511],
      [6.255, 1.203],
      [6.448, 0.792],
      [6.495, 0.49],
    ]
    loft(BRICK, roof, 32)
    facets(
      16,
      0,
      () => {
        for (let j = 1; j < roof.length; j++)
          beam(WINE, [0, roof[j - 1][0], roof[j - 1][1] + 0.013], [0, roof[j][0], roof[j][1] + 0.013], 0.027)
      },
      PI / 32,
    )
    step8(L, 6.482, 0.327, 0.564, 0.488)
    facets(8, 0.479, (i) => {
      if (i % 2) box(W, 0, 6.809, -0.093, 0.393, 0.945, 0.198)
      else opening(0.158, 6.809, 7.357, 7.753, 0.211, 0.203, false)
    })
    bell(0, 7.075, 0, 0.178)
    step8(W, 7.735, 0.156, 0.512, 0.607)
    step8(E, 7.89, 0.121, 0.618, 0.688)
    step8(G, 8.01, 0.111, 0.707, 0.499)
    cupola(8.108, 0.684, 1.59, 1.207)
  }
  site(-121.92, 49.36, (7 * PI) / 8, chapel)
  flush('Часовня Всех Святых')

  function pavilion() {
    // Open-sided water kiosk with a shallow second roof, wrought spandrels,
    // faceted finial and independent post collisions; passage under the eaves.
    drum(IRON, -0.052, 0.128, 3.409, 32)
    drum(T, 0.073, 0.043, 3.287, 32)
    drum(E, 0.113, 0.144, 1.146, 8)
    step8(W, 0.249, 1.493, 0.921)
    step8(L, 1.692, 0.121, 0.989)
    step8(Q, 1.813, 0.146, 0.968, 0.22)
    step8(DARK, 1.953, 0.044, 0.226)
    solid(0, 0, 1.882, 1.882)
    const radius = 2.659
    facets(
      8,
      radius,
      () => {
        solid(0, 0, 0.164, 0.164)
        box(Q, 0, 0.083, 0, 0.24, 0.221, 0.24)
        box(L, 0, 0.296, 0, 0.144, 2.953, 0.144)
        box(E, 0, 0.299, 0, 0.197, 0.167, 0.197)
        box(L, 0, 2.317, 0, 0.211, 0.214, 0.211)
        orb(W, 0, 2.429, 0, 0.149, 0.124, 0.144, 8)
        box(W, 0, 3.152, 0, 0.287, 0.181, 0.272)
      },
      PI / 8,
    )
    facets(8, radius * cos(PI / 8), () => {
      arc(L, 0, 2.138, -0.036, 0.994, 0.066, 0.074, 0, PI, 16)
      arc(E, 0, 2.002, 0.048, 0.999, 0.032, 0.046, 0, PI, 14)
      arc(W, 0, 2.856, 0.107, 0.194, 0.044, 0.041, 0, TAU, 13)
      bead(BRONZE, 0, 2.856, 0.153, 0.17, 12)
      bead(G2, 0, 2.856, 0.183, 0.105, 8)
      for (const k of [-1, 1]) {
        beam(E, [0.08 * k, 2.709, 0.112], [0.498 * k, 2.943, 0.112], 0.044)
        arc(W, 0.611 * k, 2.799, 0.023, 0.163, 0.032, 0.041, 0.19, PI - 0.19, 8)
      }
      box(E, 0, 3.159, 0, 2.149, 0.128, 0.145)
      place(0, 0, -1.527, 0, () => {
        panel(0, 0.407, 0.551, 0.739, false)
        box(BRONZE, 0, 0.927, 0.132, 0.122, 0.19, 0.057)
        beam(BRONZE, [0, 1.027, 0.158], [0, 1.027, 0.308], 0.042)
        beam(BRONZE, [0, 1.027, 0.31], [0, 0.973, 0.31], 0.044)
        box(T, 0, 0.621, 0.211, 0.515, 0.105, 0.27)
        box(DARK, 0, 0.723, 0.267, 0.372, 0.012, 0.098)
      })
    })
    const roof = [
      [3.277, 3.188],
      [3.382, 3.193],
      [3.621, 2.758],
      [3.785, 2.113],
      [3.834, 1.759],
    ]
    loft(GREY, roof, 36)
    drum(WINE, 3.771, 0.528, 1.939, 36)
    const cap = [
      [4.216, 2.271],
      [4.319, 2.261],
      [4.682, 1.969],
      [4.98, 1.648],
      [5.222, 1.19],
      [5.357, 0.638],
    ]
    loft(GREY, cap, 36)
    facets(
      18,
      0,
      () => {
        for (const p of [roof, cap])
          for (let i = 1; i < p.length; i++)
            beam(IRON, [0, p[i - 1][0] + 0.012, p[i - 1][1]], [0, p[i][0] + 0.012, p[i][1]], 0.03)
      },
      PI / 36,
    )
    loft(
      G,
      [
        [5.333, 0.669],
        [5.449, 0.669],
        [5.51, 0.457],
        [5.59, 0.321],
        [5.734, 0.293],
        [5.831, 0.116],
        [6.52, 0.066],
      ],
      16,
    )
    cross(6.48, 0.821, false)
  }
  site(-114.01, 35.86, AXIS, pavilion)
  flush('Сень')

  function shopLetters() {
    // Single-stroke lettering drawn here; no typeface data to download.
    const C = [
      [0.95, 0.85],
      [0.77, 1],
      [0.22, 1],
      [0.04, 0.83],
      [0.04, 0.16],
      [0.24, 0],
      [0.78, 0],
      [0.96, 0.144],
    ]
    const O = [
      [0.22, 1],
      [0.04, 0.829],
      [0.04, 0.167],
      [0.23, 0],
      [0.776, 0],
      [0.96, 0.165],
      [0.96, 0.834],
      [0.775, 1],
      [0.21, 1],
    ]
    const P = [
      [0.05, 0],
      [0.05, 1],
      [0.715, 1],
      [0.94, 0.855],
      [0.94, 0.641],
      [0.706, 0.505],
      [0.05, 0.505],
    ]
    const A = [
        [0.04, 0],
        [0.493, 1],
        [0.973, 0],
      ],
      B = [
        [0.05, 0.506],
        [0.738, 0.506],
        [0.961, 0.37],
        [0.961, 0.134],
        [0.728, 0],
        [0.05, 0],
      ]
    const pen = {
      С: [C],
      О: [O],
      Б: [
        [
          [0.904, 1],
          [0.05, 1],
          [0.05, 0.5],
          [0.05, 0],
        ],
        B,
      ],
      Р: [P],
      Н: [
        [
          [0, 0],
          [0, 1],
        ],
        [
          [0, 0.503],
          [0.972, 0.503],
        ],
        [
          [0.972, 0],
          [0.972, 1],
        ],
      ],
      А: [
        A,
        [
          [0.2, 0.362],
          [0.806, 0.362],
        ],
      ],
      Я: [
        P.map(([x, v]) => [1 - x, v]),
        [
          [0.045, 0],
          [0.524, 0.502],
        ],
      ],
      Л: [
        [
          [0.015, 0],
          [0.149, 0.093],
          [0.229, 1],
          [0.91, 1],
          [0.91, 0],
        ],
      ],
      В: [P, B],
      К: [
        [
          [0.05, 0],
          [0.05, 1],
        ],
        [
          [0.986, 1],
          [0.079, 0.485],
          [0.983, 0],
        ],
      ],
    }
    const words = 'СОБОРНАЯ ЛАВКА'
    for (let i = 0; i < words.length; i++) {
      const pt = ([x, y]) => [(i - (words.length - 1) / 2) * 0.214 + (x - 0.5) * 0.136, (y - 0.5) * 0.192, 0]
      for (const path of pen[words[i]] || [])
        for (let j = 1; j < path.length; j++) beam(G2, pt(path[j - 1]), pt(path[j]), 0.017, 0.009)
    }
    for (const k of [-1, 1]) box(G3, 0, k * 0.148, 0, 3.187, 0.012, 0.014)
  }
  function shop() {
    base(0, 0, 6.411, 6.397, 2.878)
    place(0, 0, 3.1985, 0, () => gable(2.957, 6.69, 1.91, 6.723, GREY, false, 0.246))
    place(0, 0, -3.1985, PI, () => {
      windowPane(-1.36, 0.891, 1.032, 1.334, false, 2, 2)
      place(1.059, -0.301, 0, 0, () => door(1.077, 2.102, false))
    })
    for (const dir of [-1, 1])
      place(3.21 * dir, 0, 0, (dir * PI) / 2, () => {
        if (dir === 1) {
          windowPane(-1.594, 0.893, 1.594, 1.404, false, 2, 2)
          windowPane(0.048, 0.895, 1.389, 1.408, false, 2, 2)
          place(1.882, -0.299, 0, 0, () => door(1.095, 2.116, false))
          box(PANEL, -0.794, 2.474, 0.167, 3.245, 0.36, 0.175)
          place(-0.794, 2.653, 0.264, 0, shopLetters)
        }
        box(GREY, 0, 2.767, 0.225, 6.941, 0.091, 0.128)
        place(-2.828, 0, 0.16, 0, () => drum(SEAM, 0.174, 2.671, 0.053, 8))
      })
    for (const dir of [-1, 1])
      for (let j = 1; j <= 10; j++) {
        const u = j / 10
        beam(
          DARK,
          [dir * u * 3.411, 4.881 - u * 1.956, 3.455],
          [dir * u * 3.411, 4.881 - u * 1.956, -3.422],
          0.041,
        )
      }
  }
  site(-124.189, -1.624, 0.1058, shop)
  flush('Соборная лавка')

  function memorial() {
    // A compact independently modelled bronze silhouette on an irregular
    // granite erratic. Local +Z looks towards the cathedral.
    solid(0, 0, 2.127, 1.596)
    const granite = paint('Собор • валун', 0.962, 0, { map: surface, bumpMap: surface, bumpScale: 0.056 })
    granite.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        #include <map_fragment>
        float m1 = texture2D(map,vMapUv*1.63).a;
        float m2 = texture2D(map,vMapUv*6.37).a;
        float m3 = texture2D(map,vMapUv*22.2).a;
        vec3 veins = vec3(.51,.45,.34)*smoothstep(.634,.82,m2*.42+m1*.35+m3*.23);
        diffuseColor.rgb *= (.139 + .53*m1 + .68*m2 + .507*m3);
        diffuseColor.rgb += veins*.44;
      `,
      )
    }
    const rock = [0x9b7967, 0x927969, 0x937361, 0x977762].map((k) => color(k, granite))
    const stone = (i, j) => {
      const a = (i * TAU) / 26,
        r =
          [1.253, 1.33, 1.346, 1.241, 1.168, 1.084, 0.916, 0.71][j] *
          (1 + 0.085 * sin(3 * a + 0.12 * j) + 0.046 * cos(7 * a) + 0.019 * sin(11 * a + j * 2))
      return [
        r * sin(a) + 0.032 * j,
        [-0.11, 0.156, 0.329, 0.461, 0.607, 0.701, 0.785, 0.847][j] +
          sin(a * 4 + 0.67) * 0.049 +
          sin(11 * a + 0.57 * j) * 0.021,
        r * 0.694 * cos(a),
      ]
    }
    for (let i = 0; i < 26; i++) {
      for (let j = 0; j < 7; j++) {
        const a = stone(i, j),
          b = stone(i + 1, j),
          d = stone(i, j + 1),
          e = stone(i + 1, j + 1)
        face(rock[(i + j) % 4], a, b, d)
        face(rock[(i + 2 * j) % 4], d, b, e)
      }
      face(rock[(i + 2) % 4], [0.101, 0.944, 0], stone(i, 7), stone(i + 1, 7))
    }
    const cape = color(0x403531, metal),
      fold = color(0x594536, metal),
      light = color(0x69503b, metal)
    place(0.108, 0.812, 0, 0, () => {
      for (const k of [-1, 1]) orb(cape, 0.154 * k, 0.088, 0.086, 0.129, 0.082, 0.251, 12)
      const cloth = [
        [0.122, 0.461, 0.371, -0.04],
        [0.23, 0.457, 0.364, -0.036],
        [0.71, 0.387, 0.327, -0.02],
        [1.113, 0.331, 0.277, 0.024],
        [1.327, 0.377, 0.292, 0.057],
        [1.51, 0.366, 0.269, 0.093],
        [1.635, 0.248, 0.194, 0.166],
        [1.704, 0.146, 0.135, 0.219],
      ]
      function robe(i, j) {
        const a = (i * TAU) / 42,
          [h, w, d, offset] = cloth[j],
          v = 1 + 0.101 * sin(a * 11 + sin(j * 0.8)) + 0.019 * cos(a * 8)
        return [sin(a) * w * v, h + sin(a * 6) * 0.012, offset + cos(a) * d * v]
      }
      for (let i = 0; i < 42; i++)
        for (let j = 0; j < cloth.length - 1; j++) {
          face(
            (i + 2) % 4 === 1 ? fold : cape,
            robe(i, j),
            robe(i + 1, j),
            robe(i + 1, j + 1),
            robe(i, j + 1),
          )
        }
      for (const k of [-1, 1]) {
        orb(cape, k * 0.313, 1.355, 0.12, 0.126, 0.25, 0.124, 12)
        beam(fold, [k * 0.305, 1.21, 0.13], [k * 0.09, 1.415 + 0.049 * k, 0.404], 0.184, 0.196)
        orb(fold, k * 0.312, 1.211, 0.148, 0.113, 0.126, 0.133, 10)
        orb(light, k * 0.062, 1.421 + 0.045 * k, 0.408, 0.138, 0.059, 0.052, 10)
        beam(light, [k * 0.207, 1.605, 0.296], [k * 0.153, 0.537, 0.332], 0.105, 0.029)
        beam(BRONZE, [k * 0.252, 1.566, 0.313], [k * 0.214, 0.516, 0.341], 0.017, 0.026)
      }
      orb(fold, 0, 1.758, 0.268, 0.173, 0.213, 0.157, 16)
      orb(cape, 0, 1.781, 0.212, 0.188, 0.207, 0.177, 14)
      for (let i = 1; i <= 12; i++) {
        const a = (TAU * i) / 14
        orb(
          i % 2 ? fold : cape,
          0.159 * sin(a),
          1.746 + 0.021 * sin(a * 4),
          0.183 + 0.146 * cos(a),
          0.061,
          0.177,
          0.063,
          8,
        )
      }
      for (let j = -4; j <= 4; j++) {
        const d = abs(j) / 4
        orb(
          j % 2 ? fold : light,
          j * 0.028,
          1.572 + 0.064 * d,
          0.425 - 0.051 * d,
          0.036,
          0.145 - 0.035 * d,
          0.042,
          8,
        )
      }
      for (const k of [-1, 1]) {
        orb(cape, k * 0.057, 1.773, 0.412, 0.038, 0.019, 0.016, 8)
        beam(fold, [k * 0.022, 1.804, 0.426], [k * 0.114, 1.781, 0.381], 0.026)
      }
      orb(light, 0, 1.738, 0.424, 0.024, 0.049, 0.043, 8)
      box(BRONZE, 0, 0.974, 0.389, 0.036, 0.216, 0.031)
      box(BRONZE, 0, 1.095, 0.394, 0.156, 0.037, 0.029)
    })
  }
  place(-107.27 - originX, ground(-107.27, 47.87) - 0.019, 47.87 - originZ, 2.714, memorial)
  flush('Сквер')

  // Open gates and narrow iron pickets along the mapped polyline. The arch
  // spans are left out of the collision rectangles.
  const entrances = [],
    spans = []
  // The main arch is segmental, the two wickets are semicircular. A lower
  // rise matches the southern street photograph better than a 1:1 arc.
  const mainRise = 0.582
  function wicket(large = false) {
    entrances.push([ox, oy, oz, angle, large])
    const lift = large ? mainRise : 1
    const R = large ? 2.104 : 0.637,
      depth = large ? 0.604 : 0.37,
      t = large ? 2.194 : 1.858,
      p = large ? 0.526 : 0.346
    for (const k of [-1, 1]) {
      const x = k * (R + 0.5 * p)
      solid(x, 0, p, depth)
      box(W, x, -0.575, 0, p, t + 0.596, depth)
      box(E, x, 0.053, 0, p + 0.163, 0.186, depth + 0.135)
      box(L, x, t - 0.163, 0.002, p + 0.098, 0.164, depth + 0.124)
      for (const y of [0.39, t - 0.387]) box(IRON, k * (R + 0.004), y, 0, 0.106, 0.067, depth * 0.665)
      // The public approach stays open. Leaves fold inward on each side.
      place(R * k, 0, -0.045, PI / 2 + k * 0.101, () => {
        const reach = R * 0.942
        for (const y of [0.145, 0.348, 1.426, t - 0.018]) box(IRON, reach / 2, y, 0, reach, 0.039, 0.037)
        const count = large ? 11 : 5
        for (let i = 0; i <= count; i++) {
          const x = (reach * i) / count
          const h = t + R * (0.04 + sin((i / count) * PI * 0.486) * 0.158)
          box(DARK, x, 0.07, 0, 0.028, h, 0.028)
          if (i < count)
            arc(
              IRON,
              x + (reach / count) * 0.5,
              1.578,
              -0.019,
              (reach / count) * 0.456,
              0.019,
              0.035,
              0,
              TAU,
              9,
            )
        }
        solid(reach * 0.5, 0, reach, 0.079)
      })
    }
    arc(W, 0, t, -depth / 2, R, p, depth, 0, PI, large ? 32 : 16, lift)
    for (const k of [-1, 1]) {
      const z = depth * 0.5 * k - (0.08 * (1 - k)) / 2
      arc(E, 0, t, z, R + 0.033, p * 0.23, 0.078, 0, PI, 16, lift)
      arc(L, 0, t, z, R + p * 0.678, p * 0.27, 0.078, 0, PI, 16, lift)
      box(L, 0, t + R * lift - 0.021, z, 0.245, p + 0.143, 0.136)
    }
    const y = t + R * lift + p
    if (large) {
      box(L, 0, y - 0.103, 0, 0.571, 0.214, 0.62)
      loft(
        G,
        [
          [y + 0.109, 0.247],
          [y + 0.257, 0.208],
          [y + 0.431, 0.092],
        ],
        12,
      )
      cross(y + 0.399, 0.947, true, 0)
    } else cross(y, 0.484, false, 0)
  }
  function entry() {
    wicket(true)
    for (const k of [-1, 1]) place(k * 3.395, 0, 0, 0, () => wicket())
  }
  function pier(x) {
    box(W, x, 0.413, 0, 0.361, 1.541, 0.364)
    box(E, x, 1.886, 0, 0.447, 0.116, 0.445)
    box(L, x, 1.998, 0, 0.501, 0.068, 0.502)
    place(x, 2.066, 0, 0, () => drum(W, 0, 0.103, 0.341, 4, 0.146))
    for (const k of [-1, 1]) box(L, x, 1.823, 0.205 * k, 0.154, 0.144, 0.065)
  }
  function fence(A, B, skipFirst = false) {
    spans.push([A, B, skipFirst])
    const [x0, z0] = A,
      [x1, z1] = B,
      dx = x1 - x0,
      dz = z1 - z0,
      len = hypot(dx, dz)
    const n = max(1, round(len / 3.745)),
      pitch = len / n
    site(x0, z0, atan2(-dz, dx), () => {
      box(W, len / 2, -1.03, 0, len, 1.547, 0.293)
      box(E, len / 2, 0.511, 0, len, 0.059, 0.309)
      for (const y of [0.685, 1.523, 1.696]) box(IRON, len / 2, y, 0, len, 0.029, 0.035)
      if (!skipFirst) pier(0)
      for (let i = 0; i < n; i++) {
        const N = round((pitch - 0.37) / 0.203)
        for (let j = 1; j < N; j++) {
          const x = pitch * i + 0.184 + ((pitch - 0.368) * j) / N
          box(DARK, x, 0.565, 0, 0.027, 1.235, 0.028, true)
          // Square-cut pickets flare just below the point.
          const head = [
            [x - 0.034, 1.799, -0.034],
            [x - 0.034, 1.799, 0.034],
            [x + 0.034, 1.799, 0.034],
            [x + 0.034, 1.799, -0.034],
          ]
          for (let k = 0; k < 4; k++) face(IRON, head[k], head[(k + 1) % 4], [x, 1.931, 0])
        }
        pier((i + 1) * pitch)
      }
      const slices = ceil((2 * abs(c * s) * len) / 0.68) + 1
      for (let i = 0; i < slices; i++) solid((len * (i + 0.5)) / slices, 0, len / slices, 0.322)
    })
  }
  function along([x, z], [a, b], offset) {
    const len = hypot(a - x, b - z)
    return [x + ((a - x) * offset) / len, z + ((b - z) * offset) / len]
  }
  function chapelGate(A, B) {
    const [x, z] = along(A, B, 1.046)
    site(x, z, atan2(A[1] - B[1], B[0] - A[0]), () => wicket())
    fence(along(A, B, 2.096), B, true)
  }
  // OSM w181023086, cf. documentation and data/map.json.
  const gate = [-91.82, 48.07],
    corner = [-104.9, 58.73],
    east = [-54.8, 12.51]
  const turn = atan2(gate[1] - east[1], east[0] - gate[0])
  site(...gate, turn, entry)
  const reach = 4.415
  const left = [gate[0] - cos(turn) * reach, gate[1] + sin(turn) * reach]
  const right = [gate[0] + cos(turn) * reach, gate[1] - sin(turn) * reach]
  fence(left, corner, true)
  chapelGate([-119.87, 50.37], corner)
  const west = [-129.34, 45.49]
  chapelGate([-123.95, 48.42], west)
  const path = [west, [-129.09, -33], [-72.47, -58.65], [-40.33, -40.29], [-38.73, -4.15]]
  for (let i = 1; i < path.length; i++) fence(path[i - 1], path[i], true)
  // A second, modest service entrance on the eastern return.
  fence(path.at(-1), along(east, path.at(-1), 1.595), true)
  fence(right, along(east, right, 1.595), true)
  flush('Ограда')

  // The mapped religious parcel is larger than the paved forecourt. These
  // planting beds follow the openings and apron seen in the aerial views.
  let sharedTwigMaterial
  function gardens(coarse = 0) {
    const grass = paint('Собор • газон', 0.946, 0, { map: textures.grass || surface, side: THREE.DoubleSide })
    const leaves = paint('Собор • клумбы', 0.884, 0, { map: surface, side: THREE.DoubleSide })
    const meadow = color(textures.grass ? 0x99d275 : 0x668443, grass)
    const shaded = color(textures.grass ? 0x70834a : 0x304021, grass)
    const greens = [0x4c692d, 0x354623, 0x778437, 0x778e44, 0x506736, 0x364929].map((k) => color(k, leaves))
    const blooms = [0xce3f27, 0xe3871c, 0xfcc830, 0xc45d6a, 0xd9474c, 0xe48e94, 0xefd65f].map((k) =>
      color(k, leaves),
    )
    let state = 17650535
    function rand() {
      state ^= state << 13
      state ^= state >>> 17
      state ^= state << 5
      return (state >>> 0) / 4294967296
    }
    const g = (x, z) => {
      const [u, , v] = at(x, 0, z)
      return ground(u + originX, v + originZ)
    }
    const pos = (p, h = 0.047) => [p[0], g(...p) + h, p[1]]
    const gap = (a, b) => hypot(a[0] - b[0], a[1] - b[1])
    const interp = (a, b, f) => [a[0] * (1 - f) + b[0] * f, a[1] * (1 - f) + b[1] * f]
    function patch(A, B, C) {
      const x = gap(A, B),
        y = gap(B, C),
        z = gap(C, A)
      if (max(x, y, z) < (coarse === 2 ? 39 : coarse === 1 ? 12 : 4.2)) {
        face(meadow, pos(A), pos(C), pos(B))
        return
      }
      if (y > x && y >= z) {
        ;[A, B, C] = [B, C, A]
      } else if (z > x && z > y) {
        ;[A, B, C] = [C, A, B]
      }
      const mid = interp(A, B, 0.5)
      patch(A, mid, C)
      patch(mid, B, C)
    }
    function lawn(points, lim = 0.86) {
      const perimeter = []
      for (let i = 0; i < points.length; i++) {
        const a = points[(i + points.length - 1) % points.length],
          b = points[i],
          d = points[(i + 1) % points.length]
        const from = interp(b, a, min(0.29, lim / gap(a, b))),
          to = interp(b, d, min(0.29, lim / gap(d, b)))
        perimeter.push(from, interp(interp(from, b, 0.5), interp(b, to, 0.5), 0.5), to)
      }
      const indices = THREE.ShapeUtils.triangulateShape(
        perimeter.map((p) => new THREE.Vector2(...p)),
        [],
      )
      for (const [i, j, k] of indices) patch(perimeter[i], perimeter[j], perimeter[k])
      if (coarse === 2) return
      for (let i = 0; i < perimeter.length; i++) {
        const a = perimeter[i],
          b = perimeter[(i + 1) % perimeter.length]
        if (coarse) {
          beam(Q, pos(a, 0.023), pos(b, 0.023), 0.147, 0.082)
          continue
        }
        const count = ceil(gap(a, b) / 1.32)
        for (let j = 0; j < count; j++) {
          const p = interp(a, b, j / count),
            q = interp(a, b, (j + 0.99) / count)
          beam(j % 7 ? Q : T, pos(p, 0.024), pos(q, 0.024), 0.171, 0.091)
        }
      }
    }
    // Cutout branchlets with elliptical, veined leaves. An opaque, darker
    // core sits inside the sprays to keep the hedge dense from all angles.
    function branchlets() {
      const n = 128,
        pixels = new Uint8Array(4 * n * n)
      function leaf(x, y, angle, a, b, luma) {
        const c = cos(angle),
          s = sin(angle)
        for (let i = max(0, Math.floor(x - b)); i < min(n, x + b); i++) {
          for (let j = max(0, Math.floor(y - b)); j < min(n, y + b); j++) {
            const u = ((i - x) * c - (j - y) * s) / a,
              v = ((j - y) * c + (i - x) * s) / b
            if (u * u + v * v + 0.155 * abs(u * v) > 1) continue
            const l = min(255, luma + v * 17 + (abs(u) < 0.081 ? 34 : 0) + 19 * u),
              idx = (j * n + i) * 4
            pixels[idx] = pixels[idx + 1] = pixels[idx + 2] = l
            pixels[idx + 3] = 255
          }
        }
      }
      for (let k = -2; k <= 2; k++) {
        const a = k * 0.368 + 0.096 * sin(k),
          span = 93 - abs(k) * 15
        leaf(64 + span * sin(a) * 0.5, 16 + span * cos(a) * 0.5, a, 1.3, span * 0.504, 83)
        for (let j = 1; j <= 6; j++)
          for (const d of [-1, 1]) {
            const u = (span * j) / 6,
              ang = a + d * (0.69 + 0.14 * sin(k * 2 + j * 4))
            leaf(
              64 + u * sin(a) + 7 * sin(ang),
              16 + u * cos(a) + 7 * cos(ang),
              ang,
              4.12 + 1.12 * cos(k + 2 * j),
              9.13 + 1.713 * sin(k * 4 + j),
              140 + j * 12 + 28 * sin(6 * k + 4 * j),
            )
          }
      }
      const map = new THREE.DataTexture(pixels, n, n)
      map.generateMipmaps = true
      map.magFilter = THREE.LinearFilter
      map.minFilter = THREE.LinearMipmapLinearFilter
      map.needsUpdate = true
      return paint('Собор • ветви', 0.894, 0, { map, alphaTest: 0.357, side: THREE.DoubleSide })
    }
    const twigs = coarse === 2 ? leaves : (sharedTwigMaterial ||= branchlets())
    const sprays = [0x658842, 0x829c47, 0x4b6532, 0x698543, 0x819d57].map((h) => color(h, twigs))
    function bush(x, z, r, h) {
      const y = g(x, z)
      if (coarse === 2) return
      const n = coarse === 1 ? 6 : 10
      const p = (j, i) => {
        const a = (j * TAU) / n
        const radius = r * [0.71, 0.868, 0.634, 0.29][i] * (1 + 0.093 * sin(a * 22 + i * 0.799))
        return [x + radius * sin(a), y + 0.037 + h * [0.05, 0.41, 0.767, 0.918][i], z + radius * cos(a)]
      }
      for (let j = 0; j < n; j++) {
        face(
          shaded,
          [x, y + 0.063, z],
          [x + r * 1.081 * sin((j * TAU) / n), y + 0.066, z + r * 1.081 * cos((j * TAU) / n)],
          [x + r * 1.081 * sin(((j + 1) * TAU) / n), y + 0.066, z + r * 1.081 * cos(((j + 1) * TAU) / n)],
        )
        for (let i = 0; i < 3; i++) face(greens[1], p(j, i), p(j + 1, i), p(j + 1, i + 1), p(j, i + 1))
        face(greens[0], [x, y + h * 0.926, z], p(j, 3), p(j + 1, 3))
      }
      for (let i = 0; i < (coarse ? 24 : 147); i++) {
        const a = rand() * TAU,
          b = rand() * 2.141 - 0.641,
          w = r * (coarse ? 0.312 + rand() * 0.178 : 0.151 + rand() * 0.159)
        const d = r * cos(b) * (0.827 + 0.191 * rand())
        const u = x + d * sin(a),
          v = z + d * cos(a),
          t = y + h * (0.397 + 0.418 * sin(b))
        const rot = a + rand() * 1.53 - 0.76,
          tilt = 0.181 + 0.644 * rand()
        const pt = (k, j) => [
          u + w * (k * cos(rot) + j * tilt * sin(a)),
          t + w * j * 0.716,
          v + w * (j * tilt * cos(a) - k * sin(rot)),
        ]
        face(sprays[round(rand() * 4)], pt(-1, -0.28), pt(1, -0.28), pt(1, 1.336), pt(-1, 1.336), true)
      }
    }
    function border(a, b, base = 0, density = 11) {
      if (coarse === 2) return
      if (coarse === 1) {
        const m = ceil(gap(a, b) * 3.1)
        for (let i = 0; i < m; i++) {
          const [u, v] = interp(a, b, i / m),
            x = u + 0.143 * (rand() - 0.5),
            z = v + 0.242 * (rand() - 0.5)
          const y = g(x, z) + rand() * 0.067
          face(
            greens[i % 5],
            [x - 0.193, y + 0.031, z - 0.078],
            [x + 0.152, y + 0.041, z - 0.094],
            [x + 0.012, y + 0.198, z + 0.078],
          )
          face(
            blooms[base + (i % 3)],
            [x - 0.081, y + 0.197, z - 0.047],
            [x + 0.081, y + 0.193, z + 0.029],
            [x + 0.034, y + 0.268, z + 0.039],
          )
        }
        return
      }
      const n = ceil(gap(a, b) * density)
      for (let i = 0; i < n; i++) {
        const [u, v] = interp(a, b, i / n),
          x = u + (rand() - 0.5) * 0.49,
          z = v + (rand() - 0.5) * 0.49
        const y = g(x, z) + 0.041,
          h = 0.13 + rand() * 0.133,
          r = 0.035 + rand() * 0.043,
          hue = blooms[base + round(rand() * 2)]
        const X = x + (rand() - 0.5) * 0.104,
          Z = z + (rand() - 0.5) * 0.104
        for (let j = 0; j < 3; j++) {
          const t = j * 2.091 + i * 0.418,
            w = 0.057
          face(
            greens[(i + 2 * j) % 5],
            [x - w * cos(t), y, z + w * sin(t)],
            [x + w * cos(t), y, z - w * sin(t)],
            [X + 0.094 * sin(t), y + h * 0.831, Z + 0.094 * cos(t)],
          )
        }
        for (let j = 0; j < 5; j++) {
          const a = (j * TAU) / 5 + i * 0.145
          face(
            hue,
            [X, y + h * 0.803, Z],
            [X + r * sin(a), y + h, Z + r * cos(a)],
            [X + r * sin(a + 1.267), y + h + r * 0.362, Z + r * cos(a + 1.267)],
          )
        }
      }
    }
    lawn(
      [
        [-33, -23],
        [-24.7, -48.95],
        [35.8, -52.27],
        [58.97, -24.39],
        [47.68, 9.21],
        [29.21, 17.58],
        [26.88, 14.4],
        [26.29, 5.86],
        [26.31, -8.07],
        [23.69, -13.21],
        [17.71, -16.287],
        [11.52, -17.1],
        [10.977, -44.191],
        [8.741, -44.213],
        [9.26, -17.38],
        [-12.117, -16.846],
        [-25.93, -19.02],
      ],
      0.42,
    )
    lawn(
      [
        [-15.744, 36.768],
        [-16.517, 23.315],
        [-14.53, 20.125],
        [-8.37, 18.75],
        [6.81, 19.5],
        [10.86, 19.082],
        [15.2, 17.284],
        [20.331, 15.803],
        [23.63, 13.763],
        [25.18, 14.02],
        [25.21, 19.61],
      ],
      0.83,
    )
    lawn(
      [
        [-35.744, 43.745],
        [-44.572, 32.848],
        [-43.331, 30.734],
        [-40.788, 29.095],
        [-30.769, 28.887],
        [-33.075, 31.865],
        [-34.34, 32.835],
        [-33.131, 34.065],
        [-29.244, 28.827],
        [-25.51, 30.261],
        [-23.964, 33.395],
        [-23.012, 39.58],
      ],
      0.811,
    )
    lawn(
      [
        [-16.66, 13.373],
        [-8.909, 13.408],
        [-8.742, 14.409],
        [-11.857, 14.92],
        [-15.24, 14.862],
      ],
      0.324,
    )
    for (const [x, z, r, h] of [
      [-39.82, 30.31, 0.731, 0.719],
      [-38.367, 30.12, 0.336, 0.318],
      [-35.73, 34.461, 0.489, 0.464],
      [-37.509, 34.75, 0.315, 0.342],
      [-28.176, 32.21, 0.438, 0.461],
      [-26.482, 35.067, 0.49, 0.617],
      [-34.383, 38.104, 0.263, 0.362],
      [-30.31, 37.091, 0.39, 0.45],
      [-35.658, 40.431, 0.536, 0.643],
      [-13.48, 21.922, 0.676, 0.843],
      [-12.346, 22.367, 0.403, 0.576],
      [-7.188, 20.78, 0.613, 0.692],
      [4.57, 21.431, 0.781, 0.849],
      [12.776, 19.926, 0.666, 0.812],
      [20.384, 18.692, 0.339, 0.534],
      [29.341, 13.099, 0.973, 1.197],
      [30.671, 13.794, 0.637, 0.817],
      [36.17, 9.846, 1.194, 1.071],
      [25.75, -17.333, 1.281, 1.347],
    ])
      bush(x, z, r, h)
    border([-16.196, 13.839], [-9.325, 13.951], 3, 17)
    border([-43.191, 31.018], [-31.964, 29.412], 0)
    border([-28.788, 29.509], [-25.951, 30.573], 0)
    border([-25.951, 30.573], [-23.752, 38.706], 0)
    border([-34.008, 35.612], [-38.416, 32.773], 3, 13)
    border([-33.176, 35.548], [-29.003, 34.161], 3, 12)
    border([-15.516, 35.321], [-16.099, 23.079], 0)
    border([-15.593, 22.234], [-11.467, 20.166], 0)
  }
  place(0, 0, 0, AXIS, gardens)
  flush('Соборный сад')
  // Two independent meshes for inexpensive walking and distant silhouettes.
  // They use the full model's plan, arch axes, lawn edges and ground sampler.
  // No allocations, mesh synthesis or change to collisions in update().
  const detailed = group.children.slice()
  const wash = paint('Двор • известь', 0.91, 0, { map: textures.wall || surface, color: lime.color })
  wash.color.multiplyScalar(0.871)
  wash.onBeforeCompile = (shader) => {
    nightFacade(shader)
    shader.uniforms.patina = { value: surface }
    shader.fragmentShader = 'uniform sampler2D patina;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      float shade=texture2D(patina,vMapUv*vec2(1.217,.798)).a;
      float splash=1.-smoothstep(.1,.601+shade*.621,vCourt.y);
      float eave=1.-smoothstep(0.,1.21,abs(vCourt.y-8.166));
      diffuseColor.rgb *= (1.0+.241*(shade-.5)-splash*(.149+.24*shade)-.083*eave);
    `,
    )
  }
  const simple = paint('Двор • тени и металл', 0.63, 0.19)
  const wood = color(0x5d3925, simple),
    shade = color(0x433e37, simple)
  const n = 128,
    railTexels = new Uint8Array(n * n * 4)
  // One cutout per span. The three rails remain visible even after the
  // vertical bars become thinner than a pixel.
  for (let v = 0; v < n; v++)
    for (let u = 0; u < n; u++) {
      const i = 4 * (u + n * v),
        x = abs((u % 16) - 8) * 8,
        rail = abs(v - 11) < 2 || abs(v - 89) < 2 || abs(v - 105) < 2
      const cap = v > 112 && x < (128 - v) * 1.95
      railTexels[i] = railTexels[i + 1] = railTexels[i + 2] = rail ? 191 : 127
      railTexels[i + 3] = rail || (x < 10 && v < 117) || cap ? 255 : 0
    }
  const lattice = new THREE.DataTexture(railTexels, n, n)
  lattice.wrapS = THREE.RepeatWrapping
  lattice.generateMipmaps = true
  lattice.minFilter = THREE.LinearMipmapLinearFilter
  lattice.magFilter = THREE.LinearFilter
  lattice.needsUpdate = true
  const screen = paint('Двор • решётки', 0.77, 0.27, {
    map: lattice,
    side: THREE.DoubleSide,
    alphaTest: 0.249,
  })
  const darkBars = color(0x3f3936, screen)

  function proxy(far) {
    const first = group.children.length
    // Avoid the close plaster shader and detail normal maps at these scales.
    substitute = new Map([
      [lime, wash],
      [sheet, simple],
      [panes, simple],
      [metal, simple],
    ])
    const ring = (col, h, t, r, n = 8, r2 = r) => drum(col, h, t, r, n, r2, false)
    const plane = (col, x, y, z, w, h, uv = false) => {
      const a = x - w / 2,
        b = x + w / 2
      face(col, [a, y, z], [b, y, z], [b, y + h, z], [a, y + h, z], uv)
    }
    function crossed(y, h) {
      const t = max(0.058, h * (far ? 0.074 : 0.052))
      box(G, 0, y, 0, t, h, t, true)
      box(G, 0, y + 0.668 * h, 0, t, t, 0.614 * h)
      if (!far) {
        box(G2, 0, y + 0.844 * h, 0, t, t * 0.77, 0.32 * h)
        beam(G, [0, y + 0.28 * h, -0.16 * h], [0, y + 0.41 * h, 0.16 * h], t * 0.81)
      }
    }
    function onion(y, r, h, crossSize, needle = false) {
      const bands = needle
        ? [
            [0, 0.5],
            [0.17, 1],
            [0.36, 0.78],
            [0.71, 0.34],
            [1, 0.071],
          ]
        : far
          ? [
              [0, 0.65],
              [0.24, 1],
              [0.52, 0.796],
              [0.82, 0.217],
              [1, 0.075],
            ]
          : [
              [0, 0.683],
              [0.12, 0.91],
              [0.24, 1],
              [0.36, 0.962],
              [0.52, 0.78],
              [0.703, 0.399],
              [0.882, 0.152],
              [1, 0.075],
            ]
      loft(
        G,
        bands.map(([v, u], i) => [y + v * h, r * u, i % 2 ? G : G2]),
        far ? 7 : 12,
      )
      crossed(y + h - 0.027, crossSize)
    }
    function pane(x, y, w, h, arch = false, z = 0.042, blank = false) {
      const c = blank ? E : GLASS,
        top = y + h
      plane(c, x, y, z, w, h)
      if (arch) fan(c, x, top, z, w * 0.5, far ? 4 : 8)
      if (far) return
      if (!blank) {
        const cols = w > 1.41 ? 3 : 2,
          rows = h > 2.6 ? 3 : 2
        for (let i = 1; i < cols; i++) plane(E, x + w * (i / cols - 0.5), y, z + 0.027, 0.067, h)
        for (let i = 1; i < rows; i++) plane(W, x, y + (h * i) / rows, z + 0.031, w, 0.064)
        if (arch) plane(E, x, top - 0.054, z + 0.028, w, 0.073)
      }
      box(E, x, y - 0.103, z + 0.048, w + 0.248, 0.102, 0.205)
      for (const k of [-1, 1]) plane(Q, x + k * (w + 0.067) * 0.5, y, z + 0.01, 0.066, h)
    }
    function pediment(y, w, h, d) {
      const r = w * 0.5,
        peak = [0, y + h, 0.14],
        rear = [0, y + h, -d]
      face(W, [-r, y, 0], [r, y, 0], [0, y + h, 0])
      face(E, [r, y, -d], [-r, y, -d], rear)
      face(ZINC, [-r - 0.18, y, 0.14], peak, rear, [-r - 0.18, y, -d])
      face(ZINC, peak, [r + 0.18, y, 0.14], [r + 0.18, y, -d], rear)
      if (!far) {
        box(E, 0, y - 0.211, 0.094, w + 0.18, 0.196, 0.231)
        for (const k of [-1, 1]) beam(ZINC, peak, [k * (r + 0.18), y - 0.021, 0.14], 0.114, 0.176)
      }
    }
    function volume(x, z, w, d, h) {
      box(W, x, -0.116, z, w, h + 0.116, d)
      if (!far) {
        box(PL, x, -0.149, z, w + 0.117, 0.552, d + 0.097, true)
        box(E, x, h - 0.231, z, w + 0.329, 0.217, d + 0.34)
      }
    }
    function portal(w, h, arched = false) {
      plane(arched ? wood : Q, 0, 0.4, 0.037, w, h)
      if (arched) fan(BLACK, 0, 0.4 + h, 0.044, w * 0.5, 8)
      if (far) return
      for (const k of [-1, 1]) {
        box(E, k * (w * 0.5 + 0.132), 0.379, 0.115, 0.196, h + 0.018, 0.239)
        for (let j = 0; j < 3; j++) {
          plane(arched ? BLACK : T, k * w * 0.241, 0.548 + (j * h) / 3, 0.061, w * 0.421, h / 3 - 0.16)
          plane(arched ? wood : Q, k * w * 0.241, 0.598 + (j * h) / 3, 0.091, w * 0.351, h / 3 - 0.256)
        }
        box(BRONZE, k * 0.128, 1.317, 0.123, 0.064, 0.125, 0.095)
      }
      if (arched) arc(L, 0, h + 0.4, 0.018, w * 0.506, 0.186, 0.198, 0, PI, 9)
      else box(L, 0, 0.4 + h, 0.101, w + 0.553, 0.181, 0.207)
    }
    function porch(w) {
      box(E, 0, -0.116, -0.98, w, 0.538, 2.079)
      box(W, 0, 7.53, -1.053, w, 1.08, 2.124)
      pediment(8.61, w + 0.16, 2.45, 12.41)
      for (const i of [-3, -1, 1, 3]) {
        place((i * (w / 2 - 0.956)) / 3, 0, -0.855, 0, () => {
          if (far) ring(W, 0.4, 7.167, 0.552, 6, 0.49)
          else {
            box(E, 0, 0.401, 0, 1.321, 0.369, 1.321)
            loft(
              W,
              [
                [0.742, 0.617],
                [1.013, 0.537],
                [6.818, 0.471],
                [7.26, 0.692],
                [7.386, 0.694],
              ],
              10,
              0,
              false,
            )
            box(L, 0, 7.358, 0, 1.401, 0.211, 1.401)
          }
        })
      }
      place(0, 0, -1.941, 0, () => {
        portal(2.013, 3.709)
        for (const k of [-1, 1]) pane(k * 3.407, 1.571, 1.54, 3.319)
      })
      if (!far) for (let i = 0; i < 3; i++) drum(T, 0.136 * i, 0.138, 3.19 - 0.24 * i, 14)
    }
    // Silhouettes survive the walking tier without rebuilding the folds
    // and rows of curved ornament found on the full-resolution panels.
    function relief(x, y, h) {
      const X = h * 0.148
      bead(E, x, y + h * 0.835, 0.08, h * 0.132, 9)
      bead(W, x, y + h * 0.843, 0.121, h * 0.088, 8)
      face(
        W,
        [x - X, y, 0.119],
        [x + X, y, 0.115],
        [x + X * 0.866, y + h * 0.749, 0.117],
        [x - X * 0.866, y + h * 0.749, 0.121],
      )
      for (const sign of [-1, 1]) {
        const u = x + sign * X,
          t = y + h * 0.672
        face(L, [x, y + 0.07, 0.175], [u, y, 0.113], [u - sign * 0.038, t, 0.154])
        beam(E, [u, t, 0.167], [x + sign * 0.057, y + h * 0.506, 0.206], 0.071 * h, 0.061)
      }
    }
    function flank(k) {
      const px = k > 0 ? 8.424 : 7.177
      place(k * px, 0, 14.838, 0, () => porch(k > 0 ? 12.164 : 11.846))
      place(-12.613 * k, 0, 13.159, 0, () => {
        volume(0, -0.271, 9.455, 0.542, 8.621)
        pediment(8.62, 9.482, 1.818, 9.851)
        pane(0, 1.449, 1.628, 3.48)
        if (!far) {
          for (const j of [-1, 1]) {
            pane(j * 2.186, 1.417, 1.17, 3.532, false, 0.029, true)
            relief(j * 2.186, 1.486, 3.161)
            box(W, j * 4.283, 0.419, 0.065, 0.69, 7.139, 0.182)
          }
          box(E, 0, 5.522, 0.054, 5.11, 1.422, 0.079)
          plane(L, 0, 5.654, 0.108, 4.93, 1.152)
          for (let j = -4; j <= 4; j++) bead(E, j * 0.511, 6.143, 0.127, 0.237, 7)
        }
      })
      place(0, 0, 12.845, 0, () => {
        const centers = k > 0 ? [-6.285, -2.839, 0.607] : [6.285, 3.126, -0.033]
        for (const x of centers) {
          pane(x, 1.544, 1.501, 3.305)
          if (!far) {
            fan(E, x, 4.904, 0.06, 0.881, 8)
            arc(L, x, 4.904, 0.042, 0.869, 0.134, 0.106, 0, PI, 8)
          }
        }
        if (!far)
          for (const x of [-7.769 * k, (px - 6.206) * k]) {
            box(ZINC, x, 0.37, 0.163, 0.157, 7.72, 0.158)
            beam(SEAM, [x, 0.42, 0.16], [x, 0.183, 0.447], 0.16)
          }
      })
    }
    function endChapel() {
      drum(W, -0.119, 8.677, 3.707, far ? 8 : 16)
      if (!far) {
        ring(PL, -0.128, 0.557, 3.754, 16)
        for (const a of [-PI / 2, -PI / 4, 0, PI / 4, PI / 2]) {
          place(3.684 * sin(a), 0, 3.684 * cos(a), a, () =>
            pane(0, 1.563, 1.375, 3.29, false, 0.058, abs(a) < PI / 2),
          )
        }
      }
      loft(
        ZINC,
        [
          [8.54, 4.201],
          [9.67, 3.215],
          [10.61, 2.168],
          [10.923, 1.067],
        ],
        far ? 8 : 16,
      )
      loft(
        W,
        [
          [10.88, 1.163],
          [11.855, 1.164],
          [12.291, 0.786, G],
          [14.38, 0.777],
        ],
        8,
      )
      if (!far) facets(8, 0.72, () => plane(GLASS, 0, 12.675, 0.03, 0.247, 1.049))
      onion(14.381, 1.127, 3.127, 2.443)
    }
    function gallery(r, y, spring, cap, ap) {
      const half = ap * Math.tan(PI / 8)
      if (far) step8(W, y, cap - y, ap)
      facets(8, ap, () => {
        if (far) {
          plane(shade, 0, y + 0.063, 0.042, 2 * r, spring - y)
          fan(shade, 0, spring, 0.042, r, 4)
        } else {
          for (const k of [-1, 1]) box(W, (k * (half + r)) / 2, y, -0.342, half - r, cap - y, 0.686)
          for (let i = 0; i < 6; i++) {
            const a = (i * PI) / 6,
              b = ((i + 1) * PI) / 6
            const l = [r * cos(b), spring + r * sin(b), 0],
              u = [r * cos(a), spring + r * sin(a), 0]
            face(W, l, u, [u[0], cap, 0], [l[0], cap, 0])
            face(E, u, l, [l[0], l[1], -0.684], [u[0], u[1], -0.684])
          }
          if (ap > 3.1 && y > 20) {
            plane(IRON, 0, y + 0.918, 0.063, 2 * r + 0.13, 0.093)
            for (let j = -3; j <= 3; j++) plane(DARK, j * 0.215, y, 0.043, 0.041, 0.952)
          }
        }
      })
    }
    function belfry() {
      box(W, 0, 8.421, 0, 8.52, 5.697, 8.52)
      loft(
        WINE,
        [
          [14.117, 6.446],
          [14.921, 4.768],
        ],
        4,
      )
      step8(W, 14.64, 1.974, 3.56)
      gallery(0.61, 16.58, 19.28, 21.08, 3.56)
      step8(L, 21.054, 0.592, 3.757)
      gallery(0.818, 21.623, 25.39, 27.68, 3.56)
      if (!far) {
        box(DARK, 0, 25.217, 0, 5.948, 0.237, 0.231)
        facets(4, 2.437, () =>
          loft(
            BRONZE,
            [
              [23.761, 0.619],
              [24.169, 0.445],
              [25.301, 0.316],
            ],
            7,
          ),
        )
        facets(4, 4.315, () => {
          fan(W, 0, 13.209, 0.057, 1.712, 7)
          arc(E, 0, 13.209, 0.025, 1.559, 0.21, 0.106, 0, PI, 7)
        })
      }
      step8(E, 27.666, 0.402, 3.841)
      loft(WINE, [
        [28.04, 3.84 * R8],
        [28.763, 3.465 * R8],
        [29.76, 2.22 * R8],
      ])
      if (!far)
        facets(
          4,
          3.57,
          () => {
            fan(L, 0, 28.024, 0.166, 1.043, 7)
            bead(DEEP, 0, 28.024, 0.205, 0.604, 9)
          },
          PI / 4,
        )
      step8(W, 29.52, 4.897, 2.22)
      facets(8, 2.22, () => plane(shade, 0, 30.34, 0.04, 0.536, 2.123))
      loft(WINE, [
        [34.408, 2.4 * R8],
        [35.341, 0.979 * R8],
      ])
      loft(W, [
        [35.27, 0.973],
        [38.467, 0.996],
        [39.451, 0.264, G],
        [40.429, 0.269, G],
      ])
      onion(40.349, 0.725, 3.78, 2.47, true)
    }
    function drumChurch() {
      step8(W, 9.47, 9.427, 4.615)
      facets(8, 4.615, (i) => {
        pane(0, 13.07, 1.34, 3.42, true, 0.047, i === 2)
        if (!far) for (const k of [-1, 1]) box(L, k * 1.677, 11, 0.049, 0.218, 7.771, 0.126)
      })
      step8(L, 18.897, 0.594, 5.06)
      loft(GREY, [
        [19.46, 5.16 * R8],
        [21.01, 4.44 * R8],
        [22.51, 2.96 * R8],
        [23.06, 1.38 * R8],
      ])
      if (!far)
        facets(
          8,
          5.417,
          () => {
            fan(W, 0, 19.44, 0.073, 0.51, 7)
            bead(L, 0, 20.023, 0.074, 0.243, 8)
          },
          PI / 8,
        )
      loft(W, [
        [22.95, 1.57],
        [27.524, 1.62],
        [28.409, 0.9, G],
        [30.753, 0.93],
        [31.25, 0.871, G],
      ])
      facets(8, 1.475, () => plane(GLASS, 0, 23.69, 0.048, 0.342, 1.929))
      onion(31.202, 1.355, 4.412, 2.92)
    }
    place(0, 0, 0, AXIS, () => {
      volume(-1.59, 0, 31.406, 25.69, 8.58)
      volume(-20.534, 0, 6.532, 11.828, 8.251)
      place(-17.293, 0, 0, -PI / 2, () => {
        pediment(8.581, 26.077, 2.786, 31.62)
        for (const k of [-1, 1]) pane(k * 9.137, 1.593, 1.57, 3.199)
      })
      place(-23.8, 0, 0, -PI / 2, () => {
        pediment(8.25, 12.137, 2.037, 7.21)
        portal(2.065, 2.512, true)
        for (const x of [-3.716, 0, 3.716]) pane(x, 5.067, 1.214, 1.361)
        for (const k of [-1, 1]) pane(k * 3.716, 1.213, 1.628, 2.026)
        if (!far) {
          for (const x of [-5.421, -1.916, 1.916, 5.421]) box(W, x, 0.413, 0.09, 0.624, 7.222, 0.205)
          for (let i = 0; i < 3; i++) drum(SILL, i * 0.137, 0.139, 2.242 - 0.226 * i, 14)
        }
      })
      flank(1)
      place(0, 0, 0, PI, () => flank(-1))
      place(23.8, 0, 0, PI / 2, () => {
        volume(0, -4.991, 13.07, 9.982, 8.606)
        pediment(8.606, 13.174, 2.431, 12.008)
        pane(0, 2.16, 3.786, 2.432, true, 0.045, true)
        if (!far) {
          relief(0, 2.704, 3.114)
          for (const k of [-1, 1]) relief(k * 1.1, 2.451, 1.575)
        }
      })
      for (const k of [-1, 1]) place(16.775, 0, 9.1 * k, PI / 2, endChapel)
      place(-12.222, 0, 0, 0, belfry)
      place(8.409, 0, 0, 0, drumChurch)
    })

    site(-121.92, 49.36, (7 * PI) / 8, () => {
      step8(W, -0.399, 5.291, 2.025)
      loft(
        BRICK,
        [
          [4.893, 2.352],
          [5.756, 1.743],
          [6.497, 0.502],
        ],
        far ? 8 : 16,
      )
      step8(E, 6.486, 1.534, 0.493)
      if (!far) {
        facets(8, 2.025, (i) => {
          if (i === 0) portal(1.235, 2.182, true)
          else pane(0, 1.678, 0.816, 1.529, true, 0.048, i !== 2 && i !== 6)
        })
        step8(E, 4.573, 0.311, 2.187, 2.295)
        step8(T, -0.17, 0.837, 2.113)
      }
      onion(8.013, 0.684, 1.664, 1.207)
    })
    site(-114.01, 35.86, AXIS, () => {
      loft(
        GREY,
        [
          [3.266, 3.187],
          [3.82, 1.894],
          [4.228, 1.897, WINE],
          [4.334, 2.253],
          [5.37, 0.617],
        ],
        far ? 8 : 16,
      )
      facets(
        8,
        2.659,
        () => {
          box(L, 0, 0, 0, 0.172, 3.283, 0.172, true)
        },
        PI / 8,
      )
      if (!far) {
        facets(8, 2.455, () => arc(L, 0, 2.142, -0.037, 0.984, 0.089, 0.092, 0, PI, 6))
        drum(E, -0.041, 0.149, 3.278, 16)
        step8(W, 0.092, 1.862, 0.92)
        drum(G, 5.31, 1.19, 0.47, 8, 0.117)
      }
      crossed(far ? 5.366 : 6.464, 0.807)
    })
    site(-124.189, -1.624, 0.1058, () => {
      volume(0, 0, 6.411, 6.396, 2.92)
      place(0, 0, 3.198, 0, () => pediment(2.92, 6.543, 1.941, 6.534))
      if (!far)
        place(3.21, 0, 0, PI / 2, () => {
          pane(-1.594, 0.893, 1.594, 1.404)
          pane(0.048, 0.895, 1.389, 1.408)
          place(1.882, -0.299, 0, 0, () => portal(1.095, 2.116))
          box(PANEL, -0.794, 2.474, 0.167, 3.245, 0.36, 0.175)
        })
    })
    if (!far)
      site(-107.27, 47.87, 2.714, () => {
        const y = ground(-107.27, 47.87)
        orb(T, 0, y + 0.397, 0, 1.189, 0.561, 0.831, 9)
        place(0.108, y + 0.832, 0, 0, () => {
          loft(
            PATINA,
            [
              [0.031, 0.446],
              [1.146, 0.336],
              [1.526, 0.394],
              [1.673, 0.164],
            ],
            9,
          )
          orb(BRONZE, 0, 1.725, 0.217, 0.177, 0.234, 0.207, 8)
          for (const k of [-1, 1]) beam(BRONZE, [k * 0.349, 1.386, 0.079], [0, 1.402, 0.389], 0.158)
        })
      })
    for (const [x, y, z, turn, large] of entrances)
      place(x, y, z, turn, () => {
        const r = large ? 2.104 : 0.637,
          p = large ? 0.526 : 0.346,
          t = large ? 2.194 : 1.858,
          depth = large ? 0.604 : 0.37
        const lift = large ? mainRise : 1
        for (const k of [-1, 1]) {
          box(W, k * (r + p * 0.5), -0.575, 0, p, t + 0.591, depth)
          if (!far) {
            box(E, k * (r + p * 0.5), t - 0.171, 0, p + 0.11, 0.188, depth + 0.154)
            place(r * k, 0, -0.045, PI / 2 + k * 0.101, () => {
              plane(darkBars, r * 0.471, 0.113, 0, r * 0.942, t, round(r / 0.18) / 8)
            })
          }
        }
        arc(W, 0, t, -depth / 2, r, p, depth, 0, PI, far ? 4 : large ? 16 : 9, lift)
        if (!far) {
          for (const side of [-1, 1]) {
            arc(
              L,
              0,
              t,
              depth * 0.5 * side - (side < 0 ? 0.069 : 0),
              r + 0.028,
              p * 0.236,
              0.076,
              0,
              PI,
              large ? 12 : 6,
              lift,
            )
          }
        }
        const top = t + r * lift + p
        if (large || !far) place(0, top, 0, PI / 2, () => crossed(0, large ? 1.251 : 0.491))
      })
    for (const [A, B, skip] of spans) {
      const dx = B[0] - A[0],
        dz = B[1] - A[1],
        len = hypot(dx, dz)
      const count = max(1, round(len / 3.745)),
        pitch = len / count
      site(...A, atan2(-dz, dx), () => {
        box(W, len / 2, -1.031, 0, len, 1.603, 0.318)
        plane(darkBars, len / 2, 0.546, 0, len, 1.388, round(len / 0.203) / 8)
        for (const y of [0.681, 1.523, 1.692]) {
          plane(DARK, len / 2, y, 0.015, len, 0.036)
          face(DARK, [len, y, -0.015], [0, y, -0.015], [0, y + 0.036, -0.015], [len, y + 0.036, -0.015])
        }
        if (far) {
          for (let i = skip ? 1 : 0; i <= count; i++) box(E, i * pitch, 0.517, 0, 0.363, 1.588, 0.355, true)
        } else {
          for (let i = skip ? 1 : 0; i <= count; i++) {
            box(W, i * pitch, 0.459, 0, 0.361, 1.539, 0.364, true)
            box(L, i * pitch, 1.947, 0, 0.494, 0.179, 0.482)
          }
          box(E, len / 2, 0.507, 0, len, 0.059, 0.327)
        }
      })
    }
    place(0, 0, 0, AXIS, () => gardens(far ? 2 : 1))
    flush(far ? 'Собор · горизонт' : 'Собор · прогулка')
    substitute = null
    const list = group.children.slice(first)
    for (const o of list) {
      o.visible = false
      o.castShadow = !far && o.material !== screen
      o.receiveShadow = !far
    }
    return list
  }
  const sets = [detailed, proxy(false), proxy(true)]
  let active = 0,
    evening = false
  group.userData.update = ([x, z], quality = 'balanced', moving = false, dusk = false) => {
    if (evening !== dusk) {
      evening = dusk
      floodLevel.value = dusk ? 1.27 : 0
      gild.emissive.setHex(dusk ? 0x773c09 : 0x341808)
    }
    const d2 = x * x + z * z
    const fine =
      quality === 'ultra' ? 147 : quality === 'native' ? 109 : quality === 'balanced' && !moving ? 75 : 0
    const horizon =
      quality === 'ultra' ? 294 : quality === 'native' ? 236 : quality === 'balanced' ? 173 : moving ? 78 : 126
    // Keep a small dead band to stop repeated tier changes near a boundary.
    const near = fine === 0 ? 0 : fine + (active === 0 ? 5 : -5)
    const limit = horizon + (active === 2 ? -9 : 9)
    const desired = d2 < near * near ? 0 : d2 < limit * limit ? 1 : 2
    if (desired === active) return
    for (const o of sets[active]) o.visible = false
    for (const o of sets[desired]) o.visible = true
    active = desired
  }

  return group
}
