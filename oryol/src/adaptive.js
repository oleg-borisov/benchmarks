// Frame intervals include GPU back-pressure; timing only JS submission misses
// the slowest devices. No hardware identifiers leave the page or enter storage.
export function softwareRenderer(gl) {
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const name = gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER) || ''
  return /swiftshader|software|llvmpipe|softpipe|microsoft basic render/i.test(name)
}

// Grade changes are discrete. Three slow frames shed a level, whereas
// recovery needs a sustained run with spare budget. Never score a long
// idle-to-motion gap, a map teleport, or a tab returning to the foreground.
export function governor(software, coarse) {
  const max = software ? 1 : coarse ? 3 : 5
  let grade = software ? 0 : coarse ? 2 : 4
  let slow = 0,
    fast = 0,
    until = -Infinity,
    prev = false,
    prevMode = ''
  const levels = [
    ['low', 0.5],
    ['low', 0.68],
    ['low', 0.87],
    ['balanced', 0.66],
    ['balanced', 0.83],
    ['balanced', 1],
  ]
  function frame(mode, now, elapsed, moving, reset = false) {
    if (reset || prevMode !== mode) {
      until = -Infinity
      slow = fast = 0
      prev = false
    }
    prevMode = mode
    if (moving) until = now + 240
    if (mode === 'auto' && moving && prev && elapsed > 0) {
      slow = elapsed > 39 ? slow + 1 : 0
      fast = elapsed < 21 ? fast + 1 : 0
      if (slow >= 3 && grade > 0) {
        grade--
        slow = fast = 0
      } else if (fast >= 64 && grade < max) {
        grade++
        slow = fast = 0
      }
    }
    prev = moving
    const inMotion = now < until
    const [base, factor] = levels[grade]
    const quality = mode === 'auto' ? base : mode
    const scale = !inMotion
      ? 1
      : mode === 'auto'
        ? factor
        : mode === 'low'
          ? software
            ? 0.5
            : 0.85
          : mode === 'balanced'
            ? 0.86
            : 1
    return { quality, moving: inMotion, scale }
  }
  return { frame }
}
