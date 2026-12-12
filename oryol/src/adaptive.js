// Frame intervals include GPU back-pressure; timing only JS submission misses
// the slowest devices. No hardware identifiers leave the page or enter storage.
export function softwareRenderer(gl) {
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const name = gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER) || ''
  return /swiftshader|software|llvmpipe|softpipe|microsoft basic render/i.test(name)
}

// Auto stays on a single lighting pipeline. A first turn must not recompile a
// scene's worth of shaders to drop from a shadowed to an unshadowed profile.
// Three slow frames shed a level, recovery needs sustained headroom. Never
// score an idle gap, a map teleport, or a tab returning to the foreground.
export function governor(software, coarse) {
  const levels = [software ? 0.37 : 0.41, 0.5, 0.66, 0.82, 1]
  const max = software ? 2 : coarse ? 3 : 4
  let grade = software ? 1 : coarse ? 2 : 3
  let slow = 0,
    fast = 0,
    until = -Infinity,
    hold = 240,
    prev = false,
    prevMode = ''
  function frame(mode, now, elapsed, moving, reset = false) {
    if (reset || prevMode !== mode) {
      until = -Infinity
      slow = fast = 0
      hold = 240
      prev = false
    }
    prevMode = mode
    if (moving) {
      if (prev) hold = Math.max(240, hold * 0.92, Math.min(1150, elapsed * 3.1))
      until = now + hold
    }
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
    const quality = mode === 'auto' ? 'low' : mode
    const scale = !inMotion
      ? 1
      : mode === 'auto'
        ? levels[grade]
        : mode === 'low'
          ? software
            ? 0.37
            : 0.62
          : mode === 'balanced'
            ? 0.86
            : 1
    return { quality, moving: inMotion, scale }
  }
  return { frame }
}
