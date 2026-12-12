const layers = ['buildings', 'areas', 'props', 'roads']

// The production build already publishes the OpenStreetMap tables as standalone
// JSON. Fetch them concurrently instead of parsing another copy inside the
// application bundle. The gallery doesn't need them until its map is opened.
export function cityDataLoader(fetchImpl = fetch, base = './data/') {
  let pending
  return function loadCityData() {
    if (!pending) pending = Promise.all(layers.map(async name => {
      const response = await fetchImpl(base + name + '.json')
      if (!response.ok) throw new Error('Missing map layer: ' + name)
      const rows = await response.json()
      if (!Array.isArray(rows)) throw new Error('Invalid map layer: ' + name)
      return [name, rows]
    })).then(Object.fromEntries).catch(error => {
      pending = undefined
      throw error
    })
    return pending
  }
}
