export const coverageStyles = Object.freeze({
  footprint: { color: '#64717b', label: 'Типовые объёмы' },
  'individual-frontage': { color: '#e1ad62', label: 'Фасады по источникам' },
  landmark: { color: '#6ecbbd', label: 'Отдельные модели' },
});

// The scene and atlas share the same ordered footprints. Parts in a multipolygon
// can share an OSM ID; verify the part counter as well as the order.
export function readCoverage(inventory, buildings) {
  const rows = inventory?.contours;
  if (inventory?.version !== 1 || !Array.isArray(rows) || rows.length !== buildings.length) {
    throw new Error('Coverage is not from this map');
  }
  const occurrences = new Map(), counts = Object.fromEntries(Object.keys(coverageStyles).map(key => [key, 0]));
  const models = rows.map((row, i) => {
    const id = buildings[i].id;
    const part = (occurrences.get(id) || 0) + 1;
    occurrences.set(id, part);
    if (row?.id !== id || row?.part !== part || !Object.hasOwn(coverageStyles, row?.model)) {
      throw new Error('Coverage is not from this map');
    }
    counts[row.model]++;
    return row.model;
  });
  return {models, counts};
}
