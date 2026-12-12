// Locally synthesised wind, water, birds and alternating footfalls. No recorded
// ambience, no microphone, and no sound before the first user gesture.
export function makeSound() {
  let ctx,
    bus,
    water,
    noise,
    birds = 0
  function loop(freq, gain) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      level = ctx.createGain()
    src.buffer = noise
    src.loop = true
    filter.type = 'lowpass'
    filter.frequency.value = freq
    level.gain.value = gain
    src.connect(filter).connect(level).connect(bus)
    src.start()
    return level.gain
  }
  function start(active) {
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) return
    if (!ctx && active) {
      ctx = new Audio()
      bus = ctx.createGain()
      bus.gain.value = 0
      bus.connect(ctx.destination)
      noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
      const n = noise.getChannelData(0)
      for (let j = 0; j < n.length; j++) n[j] = Math.random() * 2 - 1
      water = loop(2150, 0)
      loop(310, 0.064)
      loop(79, 0.072)
    }
    if (!ctx) return
    if (active) ctx.resume().catch(() => {})
    bus.gain.setTargetAtTime(active ? 0.76 : 0, ctx.currentTime, 0.11)
  }
  function step(area) {
    if (!ctx) return
    const t = ctx.currentTime,
      src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      g = ctx.createGain()
    src.buffer = noise
    src.playbackRate.value = 0.72 + Math.random() * 0.18
    filter.type = 'lowpass'
    filter.frequency.value = (area === 'grass' ? 1400 : 740) + Math.random() * 190
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.2, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.018, t + 0.065)
    g.gain.linearRampToValueAtTime(0.084, t + 0.101)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.235)
    src.connect(filter).connect(g).connect(bus)
    src.start(t, Math.random() * 1.7, 0.26)
  }
  function update(distance) {
    if (!ctx) return
    const t = ctx.currentTime
    water.setTargetAtTime(0.06 * Math.max(0, 1 - distance / 27), t, 0.42)
    if (t < birds) return
    birds = t + 5 + Math.random() * 11
    for (let i = 0; i < 2; i++) {
      const n = ctx.createOscillator(),
        g = ctx.createGain(),
        a = t + 0.14 * i
      n.frequency.setValueAtTime(2270 + Math.random() * 340, a)
      n.frequency.linearRampToValueAtTime(3140 - i * 350, a + 0.071)
      n.frequency.linearRampToValueAtTime(2070, a + 0.119)
      g.gain.setValueAtTime(0.00001, a)
      g.gain.exponentialRampToValueAtTime(0.008, a + 0.046)
      g.gain.exponentialRampToValueAtTime(0.00001, a + 0.12)
      n.connect(g).connect(bus)
      n.start(a)
      n.stop(a + 0.124)
    }
  }
  return { start, step, update }
}
