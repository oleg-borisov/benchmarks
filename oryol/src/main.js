import { governor } from './adaptive.js'
import { makeWorld } from './world.js'
import { stops } from './walk.js'
import { ALEX, clamp } from './land.js'
import { atlas } from './atlas.js'
import { makeSound } from './audio.js'

const $ = (q) => document.querySelector(q),
  all = (q) => [...document.querySelectorAll(q)]
const canvas = $('#city'),
  sections = all('#intro,#walk,aside')
const coarse = matchMedia('(pointer:coarse)').matches
const query = new URLSearchParams(location.search)
const prefs = {}
for (const el of all('[data-option]')) {
  prefs[el.dataset.option] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value
}
if (matchMedia('(prefers-reduced-motion: reduce)').matches) prefs.motion = 0
if (coarse) prefs.reflections = false
let toastTimer
function toast(text, ms = 2000) {
  const n = $('#message')
  n.textContent = text
  n.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => n.classList.remove('show'), ms)
}

async function start() {
  const world = await makeWorld(
    canvas,
    (msg, n) => {
      $('#phase').textContent = msg
      $('#done').value = n
    },
    query.get('classic') !== '1',
  )
  const { rig, route, render, map, land, dem } = world
  const { camera, renderer } = rig
  const controller = governor(rig.software, coarse)
  if (rig.software) prefs.reflections = false
  let draw = controller.frame(prefs.quality, 0, 0, false)
  let changedView = false,
    lastAnimation = 0
  const sound = makeSound(),
    keys = new Set()
  const pick = query.get('place')
  const bankStop = {
    id: 'bank',
    title: 'Банк с моста',
    at: ALEX.from(5.43, -4.76),
    aim: [-317.65, 265.96],
    tilt: -0.078,
  }
  const first = stops.find((s) => s.id === pick) || (world.info.packs.includes('bank') ? bankStop : stops[3])
  $('#bank-view').onclick = () => visit(bankStop)
  camera.userData.capture = world.info.packs.length > 0
  let player = route.start(first),
    mode = 'intro',
    visited = false
  let stick = null,
    drag = null,
    forward = 0,
    strafe = 0,
    eye = 1.66,
    pace = 0,
    steps = 0,
    lean = 0
  let last = 0,
    frames = 0,
    totalFrames = 0,
    sample = 0,
    previousFrame = 0,
    fps = 0,
    dirty = true,
    force = true,
    pending = 0,
    simTime = 0
  let timer = 0,
    lockRequested = false,
    dragMode = false,
    crouched = false,
    initialPointer = true
  const drawMap = atlas($('#map'), $('#locations'), map, land, visit)
  $('#dem').textContent = dem.meta.credit
  function wake() {
    if (!pending) pending = requestAnimationFrame(tick)
  }
  function mark(redraw = false) {
    if (redraw) force = true
    dirty = true
    wake()
  }
  function resize() {
    draw = controller.frame(prefs.quality, 0, 0, false, true)
    $('#size').textContent = rig.resize(draw.quality)
    mark(true)
  }
  function sync() {
    for (const el of all('[data-option]')) {
      if (el.type === 'checkbox') el.checked = prefs[el.dataset.option]
      else el.value = prefs[el.dataset.option]
    }
    $('#ev').textContent = (prefs.exposure > 0 ? '+' : '') + prefs.exposure + ' EV'
    $('#metrics').hidden = !prefs.stats
    const quick = prefs.quality === 'auto' || prefs.quality === 'low'
    for (const key of ['lens', 'sharpness', 'shafts', 'reflections']) {
      document.querySelector('[data-option="' + key + '"]').disabled = quick
    }
    $('#torch').setAttribute('aria-pressed', String(prefs.torch))
    $('#crouch').setAttribute('aria-pressed', String(crouched))
  }
  function clearMotion() {
    keys.clear()
    forward = 0
    strafe = 0
    stick = null
    drag = null
    $('#stick i').style.transform = ''
    $('#stick').style.left = ''
    $('#stick').style.top = ''
  }
  function show(next) {
    const was = mode
    mode = next
    sections.forEach((section) => {
      section.hidden = section.id !== mode
    })
    if (mode !== 'walk') {
      clearMotion()
      if (document.pointerLockElement === canvas) document.exitPointerLock?.()
      sound.start(false)
      if (mode === 'atlas') drawMap(player)
      if (mode !== 'intro') $('#' + mode).scrollTop = 0
      if (was === 'walk') $('#enter span').textContent = 'Продолжить'
    } else {
      visited = true
      last = 0
      canvas.focus({ preventScroll: true })
      sound.start(prefs.sound)
    }
    mark()
  }
  function fallback() {
    if (mode === 'walk' && !dragMode) {
      dragMode = true
      toast('Удерживайте мышь и ведите для обзора')
    }
  }
  function enter() {
    show('walk')
    if (!coarse && !dragMode) {
      if (!canvas.requestPointerLock) return fallback()
      lockRequested = true
      initialPointer = true
      try {
        const result = canvas.requestPointerLock()
        result?.catch(fallback)
      } catch {
        fallback()
      }
    }
  }
  function visit(stop) {
    const next = route.locate(...stop.at)
    if (!next) {
      toast('Эта точка сейчас недоступна')
      return
    }
    player = route.start(stop)
    crouched = false
    eye = 1.66
    pace = 0
    lean = 0
    steps = 0
    clearMotion()
    sync()
    mark(true)
    enter()
    toast(stop.title)
  }
  function toggleTorch() {
    prefs.torch = !prefs.torch
    sync()
    mark()
    toast(prefs.torch ? 'Фонарь включён' : 'Фонарь выключен', 950)
  }
  async function fullScreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen()
      else throw Error('unsupported')
    } catch {
      toast('Полный экран недоступен в этом браузере')
    }
  }
  function photo() {
    if (draw.moving) {
      draw = controller.frame(prefs.quality, 0, 0, false, true)
      $('#size').textContent = rig.resize(draw.quality)
    }
    // The browser is free to discard the drawing buffer between frames.
    render({ ...prefs, quality: draw.quality }, simTime, false, false)
    // Capture the active drawing buffer, not the overlaid interface.
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          toast('Не удалось сохранить кадр')
          return
        }
        const url = URL.createObjectURL(blob),
          a = document.createElement('a')
        a.href = url
        a.download = 'Oryol-' + new Date().toISOString().replaceAll(':', '-') + '.jpg'
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 20000)
        toast('Кадр подготовлен · ' + canvas.width + ' × ' + canvas.height)
      },
      'image/jpeg',
      0.965,
    )
  }
  function look(dx, dy, scale = 0.00211) {
    changedView = true
    player.yaw -= dx * scale
    player.pitch = clamp(player.pitch - dy * scale, -1.47, 1.473)
    mark()
  }
  function held(key) {
    return Number(keys.has(key))
  }
  function tick(now) {
    pending = 0
    const elapsed = last ? now - last : 0
    const dt = last ? Math.min(elapsed / 1000, 0.19) : 1 / 60
    last = now
    const active = mode === 'walk'
    const animate = active && draw.quality !== 'low' && world.animated()
    const shift = held('ShiftLeft') || held('ShiftRight'),
      down = crouched || held('KeyC')
    const h = active && down ? 1.06 : 1.662
    const x = player.x,
      z = player.z
    let amount = 0,
      steering = false
    if (active) {
      simTime += dt
      const turn = (held('ArrowLeft') - held('ArrowRight')) * dt * 1.52
      const tilt = (held('ArrowUp') - held('ArrowDown')) * dt * 1.14
      if (turn || tilt) {
        changedView = true
        player.yaw += turn
        player.pitch = clamp(player.pitch + tilt, -1.47, 1.47)
        dirty = true
      }
      const f = held('KeyW') - held('KeyS') + forward,
        r = held('KeyD') - held('KeyA') + strafe
      const speed = down ? 1.34 : shift || Math.hypot(strafe, forward) > 0.91 ? 5.3 : 2.38
      const delta = (speed * dt) / Math.max(1, Math.hypot(f, r)),
        c = Math.cos(player.yaw),
        s = Math.sin(player.yaw)
      if (f || r) {
        steering = true
        amount = route.move(player, (r * c - f * s) * delta, (-r * s - f * c) * delta)
        if (amount) dirty = true
        else if (now > timer) {
          timer = now + 2900
          if (x < -652 || x > 45 || z < -710 || z > 404) toast('Край прогулки · M открывает карту')
        }
      }
      if (prefs.sound) sound.update(land.shore(x, z))
      if (animate && now - lastAnimation >= (rig.software ? 850 : 39)) {
        dirty = true
        lastAnimation = now
      }
    }
    if (Math.abs(eye - h) > 0.002 || Math.abs(lean) > 0.002) dirty = true
    eye += (h - eye) * Math.min(1, dt * 10)
    lean += ((amount > 0 ? 1 : 0) - lean) * Math.min(1, dt * 11)
    pace += amount * (shift ? 4.7 : 6.15)
    steps += amount
    if (steps > (shift ? 1.37 : 0.87)) {
      steps = 0
      if (prefs.sound && active) sound.step(player.area)
    }
    const bob = prefs.motion * lean
    camera.position.set(player.x, player.y + eye + 0.028 * Math.sin(pace) * bob, player.z)
    camera.rotation.set(
      player.pitch + 0.004 * Math.sin(pace * 0.5) * bob,
      player.yaw,
      0.008 * Math.sin(pace * 0.5) * bob,
      'YXZ',
    )
    const next = controller.frame(
      prefs.quality,
      now,
      elapsed,
      active && (steering || amount > 0 || changedView || Math.abs(eye - h) > 0.002),
      force || !active,
    )
    changedView = false
    if (next.quality !== draw.quality || next.scale !== draw.scale) {
      $('#size').textContent = rig.resize(next.quality, next.scale)
      dirty = true
    }
    if (next.moving !== draw.moving) dirty = true
    draw = next
    if (dirty) {
      render({ ...prefs, quality: draw.quality }, simTime, force, draw.moving)
      dirty = false
      force = false
      if (!sample || now - previousFrame > 500) {
        sample = now
        frames = fps = 0
      } else frames++
      previousFrame = now
      totalFrames++
      if (now - sample > 1000) {
        fps = (frames * 1000) / (now - sample)
        frames = 0
        sample = now
      }
      if (prefs.stats) {
        const { triangles, calls } = renderer.info.render
        const preset =
          draw.quality === 'low'
            ? 'Быстро'
            : draw.quality === 'balanced'
              ? 'Баланс'
              : draw.quality === 'native'
                ? 'Высокое'
                : 'Ультра'
        $('#metrics').textContent =
          preset +
          ' · ' +
          (fps ? fps.toFixed(1) : '…') +
          ' FPS · ' +
          triangles.toLocaleString('ru') +
          ' тр. · ' +
          calls +
          ' выз.'
      }
    }
    // When the view is stable, the direct path freezes ripples and the HUD.
    // No animation loop, timer or readback. Input always restarts with a
    // normal first step, rather than one giant delta for the idle period.
    if (active && (animate || steering || draw.moving || Math.abs(lean) > 0.002 || Math.abs(eye - h) > 0.002))
      wake()
    else if (!pending) last = 0
  }

  $('#enter').onclick = enter
  $('#pause').onclick = () => show('panel')
  $('#torch').onclick = toggleTorch
  $('#crouch').onclick = () => {
    crouched = !crouched
    sync()
    mark()
  }
  $('#still').onclick = photo
  $('#full').onclick = fullScreen
  $('#about').onclick = () => show('sources')
  $('#reset').onclick = () => visit(first)
  for (const b of all('[data-close]')) b.onclick = () => (visited ? enter() : show('intro'))
  for (const b of all('[data-resume]')) b.onclick = enter
  for (const b of all('[data-map]')) b.onclick = () => show('atlas')
  for (const b of all('[data-settings]')) b.onclick = () => show('panel')
  for (const el of all('[data-option]'))
    el.oninput = () => {
      const k = el.dataset.option
      prefs[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value
      if (k === 'quality') resize()
      sync()
      mark()
    }
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) {
      if (mode !== 'walk') document.exitPointerLock()
      lockRequested = false
    } else if (mode === 'walk' && !lockRequested && !dragMode) show('panel')
  })
  document.addEventListener('pointerlockerror', fallback)
  document.addEventListener('mousemove', (e) => {
    if (mode !== 'walk' || document.pointerLockElement !== canvas) return
    // Some compositors send an artificial recenter jump on lock acquisition.
    const delta = Math.hypot(e.movementX, e.movementY)
    if (delta === 0) return
    if (initialPointer) {
      initialPointer = false
      if (delta > 74) return
    }
    if (delta > Math.min(410, innerWidth * 0.45)) return
    look(e.movementX, e.movementY)
  })
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target.matches('input,select') && e.code !== 'Escape'))
      return
    const key = e.code
    if (key === 'Escape' && !e.repeat) {
      if (document.pointerLockElement) return
      if (mode === 'walk') show('panel')
      else if (mode !== 'intro') show('intro')
      return
    }
    if (key === 'KeyM' && !e.repeat) {
      if (mode === 'atlas') visited ? enter() : show('intro')
      else show('atlas')
      return
    }
    if (mode !== 'walk') {
      if (mode === 'intro' && (key === 'Enter' || key === 'Space') && e.target.tagName !== 'BUTTON') {
        e.preventDefault()
        enter()
      }
      return
    }
    e.preventDefault()
    if (e.repeat) return
    keys.add(key)
    wake()
    if (key === 'KeyF') e.shiftKey ? fullScreen() : toggleTorch()
    if (key === 'KeyG') {
      prefs.bounce = !prefs.bounce
      sync()
      mark()
      toast(prefs.bounce ? 'Рассеянный свет включён' : 'Рассеянный свет выключен')
    }
    if (key === 'KeyP') photo()
  })
  document.addEventListener('keyup', (e) => keys.delete(e.code))
  canvas.addEventListener('pointerdown', (e) => {
    if (mode !== 'walk' || document.pointerLockElement) return
    const p = { id: e.pointerId, x: e.clientX, y: e.clientY }
    canvas.setPointerCapture(e.pointerId)
    if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45) {
      stick = p
      $('#stick').style.left = p.x - 56 + 'px'
      $('#stick').style.top = p.y - 56 + 'px'
    } else drag = p
    $('#swipe').style.display = 'none'
  })
  canvas.addEventListener('pointermove', (e) => {
    if (mode !== 'walk' || document.pointerLockElement) return
    if (e.pointerId === stick?.id) {
      const x = e.clientX - stick.x,
        y = e.clientY - stick.y,
        r = Math.max(Math.hypot(x, y), 53)
      strafe = x / r
      forward = -y / r
      wake()
      $('#stick i').style.transform = 'translate(' + strafe * 39 + 'px,' + -forward * 39 + 'px)'
    } else if (e.pointerId === drag?.id) {
      look(e.clientX - drag.x, e.clientY - drag.y, 0.0043)
      drag.x = e.clientX
      drag.y = e.clientY
    }
  })
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(event, (e) => {
      if (e.pointerId === stick?.id) {
        stick = null
        forward = strafe = 0
        $('#stick i').style.transform = ''
        $('#stick').style.left = ''
        $('#stick').style.top = ''
      }
      if (e.pointerId === drag?.id) drag = null
    })
  window.addEventListener('resize', resize)
  window.addEventListener('blur', () => {
    if (mode === 'walk') show('panel')
  })
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    show('panel')
    error('Графический контекст сброшен. Перезагрузите прогулку.')
  })
  if (query.has('metrics')) prefs.stats = true
  // Optional local diagnostics for the browser smoke test. No network telemetry.
  if (query.has('test'))
    window.oryolSnapshot = () => ({
      mode,
      ...player,
      prefs: { ...prefs },
      draw: { ...draw, width: canvas.width, height: canvas.height },
      info: world.info,
      frames,
      totalFrames,
      scheduled: !!pending,
      fps,
      render: { ...renderer.info.render },
    })
  sync()
  resize()
  show('intro')
  $('#done').value = 1
  await new Promise((resolve) => requestAnimationFrame(resolve))
  $('#loading').hidden = true
}
function error(text) {
  $('#loading').hidden = false
  $('#phase').textContent = text
  $('#done').hidden = true
  $('#retry').hidden = false
}
$('#retry').onclick = () => location.reload()
start().catch((e) => {
  console.error(e)
  error('Не удалось открыть город. Проверьте поддержку WebGL 2 и аппаратное ускорение браузера.')
})
