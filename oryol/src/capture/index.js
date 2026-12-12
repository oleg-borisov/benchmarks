import { Box3, Sphere, Frustum, Matrix4 } from 'three'
import { ALEX } from '../land.js'
const modules = {
  gostinaya: () => import('./gostinaya.js'),
  garden: () => import('./garden.js'),
  quarter: () => import('./quarter.js'),
  rail: () => import('./rail.js'),
  bank: () => import('./bank.js'),
  lenina: () => import('./lenina.js'),
  square: () => import('./square.js'),
  cathedral: () => import('./cathedral.js'),
  yubileyny: () => import('./yubileyny.js'),
}
// Do not add two models at the same address. In particular, do not draw the
// reconstructed bridge over the original procedural railing or bank.
export async function assemble(scene, options, enabled) {
  const packs = {},
    replaced = new Set(),
    records = [],
    dynamic = []
  const claims = new Set(),
    frustum = new Frustum(),
    clip = new Matrix4()
  if (enabled) {
    const entries = Object.entries(modules)
    // Let the browser overlap distinct atlas requests. Register in fixed order,
    // so object IDs, collisions and coverage do not depend on network timing.
    const ready = await Promise.all(
      entries.map(async ([slug, load]) => {
        const pack = await load()
        if (slug !== 'rail') return pack.build({ ...options, baseURL: './' + slug + '-capture/' })
        const group = await pack.addRail()
        return { group, replaces: [], coverage: group.userData.coverage }
      }),
    )
    for (let i = 0; i < entries.length; i++) {
      const slug = entries[i][0],
        result = ready[i]
      scene.add(result.group)
      const { group, replaces, coverage } = result
      if (!group?.isGroup || !coverage?.length || !Array.isArray(replaces))
        throw Error('Incomplete survey: ' + slug)
      for (const id of replaces) {
        if (replaced.has(id)) throw Error('Duplicate volume: ' + id)
        replaced.add(id)
      }
      for (const item of coverage) {
        if (
          !item.id ||
          claims.has(item.id) ||
          !item.sources?.length ||
          !item.observed?.length ||
          !Array.isArray(item.inferred) ||
          !Array.isArray(item.missing)
        )
          throw Error('Incomplete coverage: ' + slug + '/' + item.id)
        claims.add(item.id)
        records.push({ ...item, zone: slug })
      }
      if (slug !== 'cathedral') {
        const nodes =
          slug === 'lenina' || slug === 'garden' || (slug === 'yubileyny' && replaces.length > 1)
            ? group.children
            : [group]
        const bounds = nodes.map((node) => {
          const box = new Box3().setFromObject(node)
          return { node, box, ...box.getBoundingSphere(new Sphere()) }
        })
        dynamic.push({ group, slug, bounds })
      }
      // Software WebGL emulates every anisotropy tap. One bilinear mip is
      // sufficient at the tiny travel resolution. Hardware profiles keep their
      // actual material filters.
      if (options.quality === 'low')
        group.traverse((m) => {
          if (m.material?.isMeshBasicMaterial && m.material.map) m.material.map.anisotropy = 1
        })
      packs[slug] = group
    }
  }
  function update(position, quality, moving, dusk, camera) {
    const cheap = camera && quality === 'low'
    if (cheap)
      frustum.setFromProjectionMatrix(
        clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      )
    const radius = quality === 'low' ? (moving ? 173 : 210) : quality === 'balanced' ? 262 : 430
    for (const { group, slug, bounds } of dynamic) {
      let any = false
      for (const { node, box, center, radius: r } of bounds) {
        const visible = center.distanceTo(position) < r + radius && (!cheap || frustum.intersectsBox(box))
        node.visible = visible
        any ||= visible
      }
      group.visible = any
      if (!any) continue
      group.userData.update?.(position, quality, moving, dusk, cheap && moving ? frustum : null)
      if (slug === 'rail' && Math.hypot(position.x - ALEX.x, position.z - ALEX.z) > 350) group.visible = false
    }
  }
  return { packs, records, replaced, update }
}
