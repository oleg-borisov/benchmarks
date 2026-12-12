import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { Faces, Parts, paint } from './batch.js'
import { ALEX, JUBILEE, RIVER_TOP, RIVER_LOW, span, mix, waterAt } from './land.js'

export const medians = [
  [-414, -386],
  [-382, -347],
  [-331, -306],
  [-300, -267],
  [-260, -236],
  [-226, -205],
  [-192, -175],
  [-166, -148],
  [-142, -127],
  [-106, -79],
  [-74, -48],
  [-43, -31],
  [-21, 12],
  [18, 37],
  [54, 72],
  [77, 97],
]
// South of Georgievsky Lane the published June 2022 image at no. 15
// shows longitudinal turf. Further up, separate raised beds line the sides.
export const hasLawn = (land, z) => !land.captured || z > -115
export function roadWidth(t) {
  const widths = {
    primary: 13,
    primary_link: 6,
    secondary: 10,
    tertiary: 8,
    residential: 6.4,
    unclassified: 5.8,
    service: 3.85,
    pedestrian: 6,
    footway: 2.2,
    path: 1.55,
    steps: 2,
  }
  return parseFloat(t.width) || (t.lanes ? +t.lanes * 3.3 : widths[t.highway]) || 2.5
}

// A metrically georeferenced splat mask. Roads use the *same* mesh as the
// relief so that steep streets never disappear under it or fight for depth.
// Channels: grass, brick paving, contact shade; black cuts out the rivers.
function surfaceMask(map, land) {
  const size = 4096
  const tex = paint(
    size,
    size,
    (c) => {
      const draw = (p, fill, width, closed = false) => {
        c.beginPath()
        for (const [x, z] of p) c.lineTo(x, z)
        if (closed) c.closePath()
        if (width) {
          c.strokeStyle = fill
          c.lineWidth = width
          c.stroke()
        } else {
          c.fillStyle = fill
          c.fill('evenodd')
        }
      }
      c.fillStyle = '#be00ff'
      c.fillRect(0, 0, size, size)
      c.translate(size / 2, size / 2)
      c.scale(size / 1680, size / 1680)
      c.translate(264, 148)
      c.lineJoin = 'round'
      c.lineCap = 'round'
      const paved = '#0000ff',
        walk = '#00ffff',
        grass = '#ff00ff'
      for (const { t, p } of map.areas) {
        if (t.landuse === 'residential' || t.landuse === 'retail' || t.landuse === 'commercial')
          draw(p, '#4000ea')
        if (t.amenity === 'parking' || t.place === 'square' || t.highway) draw(p, paved)
        if (t.landuse === 'religious' || t.surface === 'paving_stones') draw(p, walk)
      }
      draw(
        [
          [-554, -480],
          [-487, -545],
          [-391, -480],
          [-363, -420],
          [-461, -365],
          [-546, -400],
        ],
        paved,
      )
      draw(
        [
          [-458, -176],
          [-408, -177],
          [-398, -135],
          [-442, -124],
        ],
        walk,
      )
      for (const { t, p } of map.areas)
        if (t.landuse === 'grass' || t.leisure === 'park' || t.leisure === 'garden' || t.natural === 'wood')
          draw(p, grass)
      // South forecourt: the churchyard fence and the two mapped service
      // roads bound the parking apron seen on the 2024 south elevation.
      // OSM has the outer ways, but no amenity=parking polygon here.
      draw(
        [
          [-91.82, 48.07],
          [-54.8, 12.51],
          [-53.46, 18.41],
          [-54.99, 48.56],
          [-56.66, 63.47],
          [-67.7, 74.37],
        ],
        paved,
      )
      draw(
        [
          [-91.82, 48.07],
          [-54.8, 12.51],
        ],
        walk,
        3.08,
      )
      for (const item of land.edges) draw(item, walk, 2.85)
      for (const { p, t } of map.ways) {
        if (!t.highway || t.bridge) continue
        const w = roadWidth(t)
        if (w > 5.7 && t.highway !== 'pedestrian') draw(p, walk, w + 3.45)
      }
      const lanes = map.ways
        .filter((v) => v.t.highway && !v.t.bridge)
        .sort((a, b) => roadWidth(a.t) - roadWidth(b.t))
      for (const { t, p, id } of lanes) {
        if (['w1137542464', 'w1137542465', 'w1132715210'].includes(id)) continue
        // The clipped opening at 24/26 is wider than a generic footway.
        // Do not leave strips of outdoor lawn inside the vault.
        const w = land.captured && id === 'w1137582693' ? 4.12 : roadWidth(t)
        draw(p, ['footway', 'steps', 'path', 'pedestrian'].includes(t.highway) ? walk : paved, w)
      }
      const street = map.ways.find((o) => o.id === 'w33918328').p
      draw(street, walk, 31.8)
      const site = map.areas.find((o) => o.id === 'r17650535')
      draw(site.p, walk)
      for (const { p, id } of map.buildings) {
        if (land.captured && id === 'w1133013144') continue
        draw(p, 'rgba(0,0,20,.14)', 4.7, true)
        draw(p, 'rgba(0,0,20,.29)', 2.35, true)
        draw(p, 'rgba(0,0,20,.53)', 0.65, true)
      }
      for (const { p } of land.rivers) draw(p, '#000')
    },
    true,
  )
  tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping
  tex.anisotropy = 4
  return tex
}

function baseTerrain(scene, map, land, tex) {
  const mask = surfaceMask(map, land)
  if (tex.software) mask.anisotropy = 1
  const mat = new T.MeshStandardMaterial({ map: tex.road, roughness: 0.89, metalness: 0 })
  mat.userData.terrain = true
  mat.onBeforeCompile = function (shader) {
    const samplers = { landMask: mask, grass: tex.grass, soil: tex.soil, pathMap: tex.path }
    for (const [key, value] of Object.entries(samplers)) shader.uniforms[key] = { value }
    shader.fragmentShader = 'uniform sampler2D landMask,grass,soil,pathMap;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec2 m = vMapUv;
      vec3 zone=texture2D(landMask,vec2(.5)+(m+vec2(264.,148.))*vec2(1.,-1.)/1680.).rgb;
      if(zone.b<.12) discard;
      #ifdef LAMBERT
      // Most ground pixels only use a single layer. Evaluate the correct
      // derivatives outside divergent branches and still blend all seams.
      vec2 mx=dFdx(m),my=dFdy(m);
      vec3 base=vec3(0.);
      if (zone.r < .999 && zone.g < .999)
        base=textureGrad(map,m/5.15,mx/5.15,my/5.15).rgb*.86;
      if (zone.r < .999 && zone.g > .001)
        base=mix(base,textureGrad(pathMap,m/3.,mx/3.,my/3.).rgb*vec3(.91,.99,1.045),zone.g);
      if (zone.r > .001) {
        vec3 turf=mix(textureGrad(grass,m/2.5,mx/2.5,my/2.5).rgb,
                      textureGrad(soil,m/8.,mx/8.,my/8.).rgb,.46)*vec3(.79,1.15,.59);
        base=mix(base,turf,zone.r);
      }
      diffuseColor.rgb*=base*.958*zone.b;
      #else
      vec3 aggregate=texture2D(map,m/5.15).rgb;
      vec3 other=texture2D(map,mat2(.71,.71,-.71,.71)*m/4.58+vec2(.17,.53)).rgb;
      aggregate=mix(aggregate,other,smoothstep(-.8,1.1,sin(m.x*.34+cos(m.y*.53))+.45*cos(m.y*.45)));
      vec3 paving=texture2D(pathMap,m/3.).rgb*vec3(.91,.99,1.045);
      // Paint aggregate wear at a different scale from the small paving unit.
      vec3 lesser=texture2D(map,mat2(.91,.414,-.414,.91)*m/15.57).rgb;
      aggregate=mix(aggregate,lesser,.22)*.86;
      vec3 turf=mix(texture2D(grass,m/2.5).rgb, texture2D(soil,m/8.).rgb,.46)*vec3(.79,1.15,.59);
      float patina=.87+.51*lesser.g+.047*sin(m.x*.38+cos(m.y*.53))+.052*cos(m.y*.75+m.x*.52);
      diffuseColor.rgb*=mix(mix(aggregate,paving,zone.g),turf,zone.r)*patina*zone.b;
      #endif
    `,
    )
  }
  const { step, nx, nz, ox, oz, grid } = land
  const n = 48,
    tiles = [],
    reduced = new Map()
  // Keep the full seam around each tile so neighbouring LODs can meet
  // without cracks. Interior cells are 4×4 for distant terrain only.
  function coarse(px, pz) {
    const key = px + pz * 100
    if (reduced.has(key)) return reduced.get(key)
    const idx = [],
      at = (x, z) => z * (px + 1) + x
    for (let i = 0; i < px; i += 4)
      for (let j = 0; j < pz; j += 4) {
        const x = Math.min(px, i + 4),
          z = Math.min(pz, j + 4)
        if (i && j && x < px && z < pz) {
          idx.push(at(i, j), at(i, z), at(x, j), at(i, z), at(x, z), at(x, j))
          continue
        }
        if (x - i < 2 || z - j < 2) {
          for (let a = i; a < x; a++)
            for (let b = j; b < z; b++)
              idx.push(at(a, b), at(a, b + 1), at(a + 1, b), at(a, b + 1), at(a + 1, b + 1), at(a + 1, b))
          continue
        }
        const c = at((i + x) >> 1, (j + z) >> 1)
        const side = (a, b, n, stride) => {
          if (n === 0) idx.push(c, a, b)
          else for (let j = 0; j < n; j++) idx.push(c, a + j * stride, a + (j + 1) * stride)
        }
        side(at(i, j), at(i, z), !i ? z - j : 0, px + 1)
        side(at(i, z), at(x, z), z === pz ? x - i : 0, 1)
        side(at(x, z), at(x, j), x === px ? z - j : 0, -px - 1)
        side(at(x, j), at(i, j), !j ? x - i : 0, -1)
      }
    const result = new T.Uint16BufferAttribute(idx, 1)
    reduced.set(key, result)
    return result
  }
  for (let j = 0; j < nz - 1; j += n)
    for (let i = 0; i < nx - 1; i += n) {
      const x0 = ox + i * step,
        z0 = oz + j * step
      if (x0 > 445 || x0 + n * step < -1070 || z0 > 830) continue
      const px = Math.min(nx - i - 1, n),
        pz = Math.min(nz - j - 1, n)
      const g = new T.PlaneGeometry(px * step, pz * step, px, pz)
      g.rotateX(-Math.PI / 2)
      const { position, uv } = g.attributes
      for (let b = 0; b <= pz; b++)
        for (let a = 0; a <= px; a++) {
          const index = b * (px + 1) + a
          position.setXYZ(index, x0 + a * step, grid[(b + j) * nx + a + i], z0 + b * step)
          uv.setXY(index, x0 + a * step, z0 + b * step)
        }
      if (land.inset && x0 < -187 && x0 + px * step > -459 && z0 < 338 && z0 + pz * step > 92) {
        // Use the very same metre-resolution cells and diagonals as land.ground.
        const xyz = Array.from(position.array),
          uvs = Array.from(uv.array),
          faces = [],
          middle = []
        function cell(t, stride) {
          faces.push(t, t + stride, t + 1, t + stride, t + stride + 1, t + 1)
        }
        for (let b = 0; b < pz; b++)
          for (let a = 0; a < px; a++) {
            const h = land.inset.get((b + j) * nx + a + i)
            if (!h) {
              const k = b * (px + 1) + a
              cell(k, px + 1)
              middle.push(k, k + px + 1, k + 1, k + px + 1, k + px + 2, k + 1)
              continue
            }
            const off = xyz.length / 3
            for (let rz = 0; rz <= 4; rz++)
              for (let rx = 0; rx <= 4; rx++) {
                const x = x0 + a * step + rx,
                  z = z0 + b * step + rz
                xyz.push(x, h[rz * 5 + rx], z)
                uvs.push(x, z)
                if (rz < 4 && rx < 4) cell(off + rz * 5 + rx, 5)
                if (rz < 4 && rx < 4 && !(rz % 2 || rx % 2)) {
                  const t = off + rz * 5 + rx
                  middle.push(t, t + 10, t + 2, t + 10, t + 12, t + 2)
                }
              }
          }
        g.setIndex(faces)
        g.deleteAttribute('normal')
        g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
        g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
        g.userData.graded = xyz.length > position.array.length
        if (g.userData.graded)
          g.userData.middle = new T.BufferAttribute(new g.index.array.constructor(middle), 1)
      }
      g.computeVertexNormals()
      const o = new T.Mesh(g, mat)
      o.receiveShadow = true
      o.renderOrder = 100
      o.name = 'Рельеф'
      tiles.push({ o, x0, z0, x1: x0 + px * step, z1: z0 + pz * step, full: g.index, coarse: coarse(px, pz) })
      scene.add(o)
    }
  return (camera, grade, moving = false) => {
    const { x, z } = camera.position
    const radius =
      grade === 'low' ? (moving ? 18 : 70) : grade === 'balanced' ? 100 : grade === 'native' ? 163 : 236
    for (const t of tiles) {
      const d = Math.hypot(Math.max(t.x0 - x, 0, x - t.x1), Math.max(t.z0 - z, 0, z - t.z1))
      const inset = t.o.geometry.userData
      // Only simplify render indices in flight. Navigation and the material
      // break lines still use the full one-metre terrain and exact stair rises.
      t.o.geometry.index =
        inset.graded && d < 160 && moving && grade === 'low'
          ? inset.middle
          : d < radius || (inset.graded && d < 160)
            ? t.full
            : t.coarse
      t.o.visible = d < (moving && grade === 'low' ? 236 : 480)
    }
  }
}

// A stepped profile of granite setts, gutters, edging, pavers and grass.
// Interpolate along the surveyed road instead of treating Lenina as straight.
function street(scene, land, tex) {
  const road = new Faces(),
    edge = new Faces(),
    sides = new Faces(),
    lawn = new Faces(),
    stripe = new Faces()
  const at = (u, z, h) => {
    const x = land.center(z) + u
    return [x, land.ground(x, z) + h, z]
  }
  function strip(buf, z0, z1, l, r, h1, h2, scale, color) {
    const n = Math.ceil((z1 - z0) / 1.3)
    for (let i = 0; i < n; i++) {
      const a = mix(z0, z1, i / n),
        b = mix(z0, z1, (i + 1) / n)
      const u1 = l / scale,
        u2 = (r + (l === r ? Math.abs(h1 - h2) : 0)) / scale
      buf.quad(
        at(l, a, h1),
        at(l, b, h1),
        at(r, b, h2),
        at(r, a, h2),
        [u1, a / scale, u1, b / scale, u2, b / scale, u2, a / scale],
        color,
      )
    }
  }
  for (const s of [-1, 1]) {
    const band = (b, l, r, h, h2, scale, color, a = -433.66, d = 123.1) =>
      s > 0 ? strip(b, a, d, l, r, h, h2, scale, color) : strip(b, a, d, -r, -l, h2, h, scale, color)
    band(road, 0, 6.48, 0.052, 0.045, 3.23, 0xf5f2eb)
    band(road, 6.48, 6.9, 0.046, 0.039, 3.23, 0xb6b8bf)
    band(edge, 6.9, 6.9, 0.041, 0.134, 1.2, 0xa9a29b)
    band(edge, 6.9, 7.06, 0.134, 0.134, 1.2, 0xe8e4de)
    band(sides, 7.06, 9.2, 0.128, 0.129, 2.1, 0xe1c7c0)
    band(sides, 9.2, 13.5, 0.129, 0.124, 2.1, 0xe6d9cd)
    band(edge, 13.5, 13.5, 0.124, -0.01, 1.2, 0xcac1b2)
    for (const [a, d] of medians) {
      if (!hasLawn(land, a)) continue
      band(lawn, 0, 1.94, 0.183, 0.16, 2.2, 0x91ce8b, a, d)
      band(edge, 1.94, 2.08, 0.188, 0.186, 1.2, 0xfff9ec, a, d)
      band(edge, 2.08, 2.08, 0.186, 0.045, 1.2, 0xc4bda9, a, d)
      for (const z of [a, d]) {
        edge.quad(
          at(-2.08, z, 0.045),
          at(2.08, z, 0.045),
          at(2.08, z, 0.186),
          at(-2.08, z, 0.186),
          undefined,
          0x9b9384,
        )
      }
    }
  }
  for (const z of [-114, -297, -331, -387, -209, -168, 49, 102])
    strip(stripe, z - 1.6, z + 1.6, -6.8, 6.8, 0.064, 0.064, 2.4, 0x9b6e62)
  const mat = (map, props) =>
    new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.94, vertexColors: true, ...props })
  const stone = mat(tex.stone, {})
  function worn(m) {
    // De-correlate the repeated albedo and soften the worn centres of stone.
    m.onBeforeCompile = (shader) => {
      shader.uniforms.patina = { value: tex.roadRough }
      shader.fragmentShader = 'uniform sampler2D patina;\n' + shader.fragmentShader
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec2 location=mat2(.308,.183,-.183,.308)*vMapUv;
      float abrasion=texture2D(patina,location).r;
      float base=texture2D(patina,location*.341).r;
      float agedStone=clamp(1.0+.62*(abrasion-.67)+.38*(base-.65),.62,1.35);
      diffuseColor.rgb*=agedStone*vec3(.94,1.01,1.07);
      `,
      )
    }
    return m
  }
  road.put(
    scene,
    worn(
      mat(tex.cobble, {
        normalMap: tex.normal,
        normalScale: new T.Vector2(0.68, 0.68),
        roughnessMap: tex.rough,
        roughness: 0.92,
      }),
    ),
    false,
  )
  edge.put(scene, stone, false)
  sides.put(scene, worn(mat(tex.path, {})), false)
  stripe.put(scene, stone, false)
  const grass = mat(tex.grass, {})
  grass.onBeforeCompile = (shader) => {
    shader.uniforms.bare = { value: tex.soil }
    shader.fragmentShader = 'uniform sampler2D bare;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec2 m=vMapUv;
      vec3 leaf=texture2D(map,m*.74).rgb;
      vec3 soil=texture2D(bare,m*.196).rgb;
      float edge=smoothstep(.64,.945,abs(m.x))*.44;
      float cluster=clamp(.15+.19*sin(m.x*8.+sin(m.y*6.))+edge+soil.r*.49,.04,.68);
      diffuseColor.rgb*=mix(leaf*vec3(.69,.86,.63),soil*vec3(.84,.87,.61),cluster);
    `,
    )
  }
  lawn.put(scene, grass, false)
}

const riverShader = {
  uniforms: {
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    color: { value: new T.Color() },
    elapsed: { value: 0 },
    day: { value: 1 },
    reflection: { value: 0 },
    quick: { value: 0 },
    sunDir: { value: new T.Vector3(-0.84, 0.43, 0.33) },
  },
  vertexShader: `
    varying vec4 projected;
    varying vec3 pos;
    uniform mat4 textureMatrix;
    void main() {
      projected=textureMatrix*vec4(position,1.);
      pos=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader: `
    varying vec4 projected;
    varying vec3 pos;
    uniform sampler2D tDiffuse;
    uniform float elapsed,reflection,day,quick;
    uniform vec3 sunDir;
    void main() {
      vec3 ray=normalize(cameraPosition-pos);
      vec2 p=pos.xz;
      float time=elapsed;
      if(quick>.5){
        float rip=.42*sin(dot(p,vec2(2.94,5.13))+time*.68+sin(p.y*.82))
                    +.21*sin(dot(p,vec2(-7.23,9.37))-time*.71);
        float bend=1.-clamp(ray.y-.015*rip,0.,1.);
        vec3 c=mix(vec3(.026,.073,.068),vec3(.36,.464,.546),.12+.79*bend*bend*bend);
        gl_FragColor=vec4((.91+.09*rip)*day*c,1.);
        #include <colorspace_fragment>
        return;
      }
      float ripple=sin(p.x*3.1+p.y*5.2+sin(p.y*1.15)+time*.65)*.45+
        .21*sin(dot(p,vec2(-7.3,17.))+time*1.18)+.15*sin(p.x*24.+p.y*8.-time*.81);
      vec2 wobble=vec2(ripple,cos(dot(p,vec2(5.5,35.))+time*2.)*.19+ripple*.64);
      vec3 normal=normalize(vec3(wobble.x*.065,1.,wobble.y*.095));
      float fresnel=.12+.79*pow(1.-clamp(dot(ray,normal),0.,1.),3.);
      vec3 reflectionColor=vec3(.37,.48,.56)*(.88+.10*ripple);
      if(reflection>.5) reflectionColor=texture2D(tDiffuse, clamp(projected.xy/projected.w+wobble*.009,.002,.998)).rgb;
      vec3 river=vec3(.024,.068,.064)*(.83+.17*ripple);
      vec3 spec=vec3(3.,1.9,.92)*pow(max(0.,dot(normal,normalize(ray+sunDir))),370.);
      vec3 c=mix(river*day,reflectionColor*mix(day,1.,reflection),fresnel)+spec*day;
      c=mix(c,vec3(.62,.67,.67)*day,smoothstep(80.,415.,distance(cameraPosition,pos)));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}
function water(scene, land, tex, view) {
  const facets = new Faces(),
    banks = new Faces(),
    waterfall = new Faces()
  for (const o of land.rivers) {
    if (o.id === 'w36907044') {
      // vertices 20 and 31 are the surveyed spillway endpoints.
      facets.shape(o.p.slice(20, 32), [], 0)
      facets.shape([...o.p.slice(0, 21), ...o.p.slice(31)], [], RIVER_LOW - RIVER_TOP)
    } else facets.shape(o.p, [], ['w36737576', 'w36737577'].includes(o.id) ? 0 : RIVER_LOW - RIVER_TOP)
  }
  const g = facets.mesh(null).geometry
  g.rotateX(Math.PI / 2)
  const water = new Reflector(g, {
    textureWidth: 768,
    textureHeight: 448,
    clipBias: 0.001,
    multisample: 0,
    shader: riverShader,
  })
  water.renderOrder = 200
  water.rotation.x = -Math.PI / 2
  water.position.y = RIVER_TOP
  const u = water.material.uniforms
  const mirror = water.onBeforeRender
  let dirty = true
  const old = new T.Matrix4(),
    oldProj = new T.Matrix4()
  let wasDusk = null
  water.onBeforeRender = function (renderer, scene, camera, ...args) {
    if (!u.reflection.value) return
    if (!dirty && old.equals(camera.matrixWorld) && oldProj.equals(camera.projectionMatrix)) return
    old.copy(camera.matrixWorld)
    oldProj.copy(camera.projectionMatrix)
    dirty = false
    mirror.call(this, renderer, scene, camera, ...args)
  }
  water.material.side = T.DoubleSide
  scene.add(water)
  for (const [a, b] of land.edges) {
    const f = span(a, b)
    if (f.x < -950 || f.x > 460) continue
    const y = waterAt(f.x, f.z)
    const n = Math.ceil(f.length / 2.5)
    for (let i = 0; i < n; i++) {
      const l = f.from(0, f.length * (i / n - 0.5)),
        r = f.from(0, f.length * ((i + 1) / n - 0.5))
      const [x, z] = l,
        [xx, zz] = r
      const top = land.ground(x, z) + 0.12,
        top2 = land.ground(xx, zz) + 0.12
      const bottom = Math.min(y - 1.6, top - 1, top2 - 1)
      banks.quad(
        [x, bottom, z],
        [xx, bottom, zz],
        [xx, top2, zz],
        [x, top, z],
        [i, 0, i + 1, 0, i + 1, 1, i, 1],
        0x8e8d81,
      )
      const left = f.from(0.38, f.length * (i / n - 0.5)),
        right = f.from(0.38, f.length * ((i + 1) / n - 0.5))
      const out = f.from(-0.38, f.length * (i / n - 0.5)),
        other = f.from(-0.38, f.length * ((i + 1) / n - 0.5))
      const pt = ([x, z], h) => [x, h, z]
      banks.quad(pt(left, top), pt(right, top2), pt(other, top2), pt(out, top), undefined, 0xe3d6c3)
    }
  }
  const mat = new T.MeshStandardMaterial({
    map: tex.wall,
    side: T.DoubleSide,
    roughness: 0.95,
    vertexColors: true,
  })
  const wall = banks.put(scene, mat, false)
  view?.add(wall, [230, 370, 480], 18)
  const dam = span([-177.29, 31.8], [-151.44, 44.08])
  const p = (u, v, h) => {
    const [x, z] = dam.from(u, v)
    return [x, h, z]
  }
  for (let i = 0; i < 42; i++) {
    const a = dam.length * (i / 42 - 0.5),
      b = a + dam.length / 42
    waterfall.quad(
      p(0, a, RIVER_TOP + 0.015),
      p(0, b, RIVER_TOP + 0.015),
      p(1.15, b, RIVER_LOW),
      p(1.15, a, RIVER_LOW),
      undefined,
      i % 3 === 0 ? 0xc0d2cf : 0x9dbab4,
    )
  }
  waterfall.put(scene, mat, false)
  return (time, near, enabled, sun, dusk, quick = false) => {
    u.quick.value = quick ? 1 : 0
    if (!enabled || !near || wasDusk !== dusk) dirty = true
    wasDusk = dusk
    u.day.value = dusk ? 0.14 : 1
    u.elapsed.value = time
    u.sunDir.value.copy(sun)
    u.reflection.value = near && enabled ? 1 : 0
  }
}
export function buildSurface(scene, map, land, textures, view) {
  const update = baseTerrain(scene, map, land, textures)
  const paving = new T.Group()
  paving.name = 'Мощение Ленина'
  scene.add(paving)
  street(paving, land, textures)
  view?.within(paving, [200, 293, 473], 38)
  const river = water(scene, land, textures, view)
  river.update = update
  return river
}
