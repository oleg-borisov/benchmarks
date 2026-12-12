/**
 * The display owns its presentation state; the engine owns movement and rendering.
 * All controls share the same options object so keyboard and pointer changes agree.
 */
export function setupUI({ options, places = [], actions }) {
  const byId = id => document.getElementById(id);
  const viewer = byId('viewer');
  const world = byId('world');
  const progress = byId('progress');
  const panel = byId('panel');
  const list = byId('bookmarks');
  const fieldNames = [
    'dayTime', 'exposure', 'lens', 'motion', 'quality', 'sharpness',
    'flashlight', 'bounce', 'sunshafts', 'reflections', 'sound',
  ];

  let state = 'loading';
  let previous = 'intro';
  let focusAfterClose = byId('start');
  let toastTimer;
  let currentPlace = 0;
  let visibleSize = null;

  // A local, pre-rendered view of this particular city, not a second map source.
  const poster = new Image();
  poster.onload = () => byId('loading').style.setProperty('--opening', 'url("' + poster.src + '")');
  poster.src = './gallery/0.webp';

  function toast(text) {
    const status = byId('toast');
    status.textContent = text;
    status.hidden = !text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { status.hidden = true; }, 2450);
  }

  function onProgress(value, text) {
    if (state !== 'loading') return;
    if (Number.isFinite(value)) progress.value = Math.max(0, Math.min(1, value));
    if (text) byId('status').textContent = text;
  }

  function setState(next) {
    state = next;
    const modal = next === 'settings' || next === 'places';
    viewer.classList.toggle('is-playing', next === 'playing');
    byId('loading').hidden = !['loading', 'error'].includes(next);
    byId('attribution').hidden = !byId('loading').hidden;
    byId('attribution').inert = modal;
    byId('intro').hidden = next !== 'intro';
    byId('hud').hidden = next !== 'playing';
    panel.hidden = !modal;
    world.inert = modal || !byId('loading').hidden;
    if (next !== 'playing') byId('joystick').classList.remove('used');
  }

  function ready() {
    if (state !== 'loading') return;
    progress.value = 1;
    setState('intro');
    sync();
  }

  function error(message) {
    const playing = isPlaying();
    setState('error');
    if (playing) actions.pause?.();
    byId('status').textContent = message || 'Не удалось открыть город. Проверьте поддержку WebGL 2 в браузере.';
    byId('retry').hidden = false;
    progress.hidden = true;
  }

  function isPlaying() { return state === 'playing'; }

  function play() {
    if (isPlaying() || state === 'loading' || state === 'error') return;
    setState('playing');
    world.focus({ preventScroll: true });
    actions.play?.();
  }

  function openPanel(view) {
    if (state === 'loading' || state === 'error') return;
    const playing = isPlaying();
    if (state === 'intro' || playing) {
      previous = state;
      focusAfterClose = playing ? world : document.activeElement;
    }
    setState(view);
    if (playing) actions.pause?.();
    const selecting = view === 'places';
    byId('places-view').hidden = !selecting;
    byId('settings-view').hidden = selecting;
    byId('panel-title').textContent = selecting ? 'Выбрать место' : 'Камера и свет';
    byId('resume').textContent = previous === 'playing' ? 'Продолжить' : 'Начать';
    byId('panel-scroll').scrollTop = 0;
    sync();
    byId('close').focus({ preventScroll: true });
  }

  function closePanel() {
    if (panel.hidden) return;
    if (previous === 'playing') play();
    else {
      setState('intro');
      (focusAfterClose?.closest?.('#intro') ? focusAfterClose : byId('start')).focus({ preventScroll: true });
    }
  }

  function pause() {
    if (panel.hidden && isPlaying()) openPanel('settings');
  }

  function setPlace(index) {
    if (!places[index]) return;
    currentPlace = Number(index);
    byId('place-label').textContent = places[index].name;
    [...list.children].forEach((li, i) => {
      if (i === currentPlace) li.firstChild.setAttribute('aria-current', 'location');
      else li.firstChild.removeAttribute('aria-current');
    });
  }

  function teleport(index) {
    if (!places[index]) return;
    setPlace(index);
    actions.teleport?.(Number(index));
    play();
    toast(places[index].name);
  }

  places.forEach((place, i) => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    const number = document.createElement('span');
    const label = document.createElement('span');
    number.className = 'number';
    number.textContent = String(i + 1).padStart(2, '0');
    number.setAttribute('aria-hidden', 'true');
    label.textContent = place.name;
    button.append(number, label, byId('start').querySelector('svg').cloneNode(true));
    button.addEventListener('click', () => teleport(i));
    li.append(button);
    list.append(li);
  });
  setPlace(0);
  byId('place').hidden = byId('places').hidden = places.length === 0;
  byId('overview').hidden = byId('show-map').hidden = !actions.map;

  function setDimensions(width, height) {
    if (width > 0 && height > 0) visibleSize = [Math.round(width), Math.round(height)];
    const [w, h] = visibleSize || [world.width, world.height];
    byId('dimensions').textContent = w && h ? w + ' × ' + h : '';
  }

  function dayPeriod(time) {
    if (time < .11) return 'Рассвет';
    if (time < .33) return 'Утро';
    if (time < .66) return 'День';
    if (time < .8) return 'Вечер';
    if (time < .92) return 'Закат';
    return 'Ночь';
  }

  function sync() {
    fieldNames.forEach(key => {
      const field = byId(key);
      const value = options[key];
      if (field.type === 'checkbox') field.checked = Boolean(value);
      else if (value !== undefined && field.value !== String(value)) field.value = value;
    });
    const ev = Number(options.exposure || 0);
    byId('ev').textContent = (ev > 0 ? '+' : '') + ev.toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' EV';
    const period = dayPeriod(options.dayTime ?? .72);
    byId('day-label').textContent = period;
    byId('dayTime').setAttribute('aria-valuetext', period);
    byId('torch').setAttribute('aria-pressed', String(Boolean(options.flashlight)));
    setDimensions();
  }

  function change(key, value) {
    options[key] = value;
    actions.update?.(key, value);
    sync();
  }

  fieldNames.forEach(key => {
    const field = byId(key);
    field.addEventListener(field.type === 'range' ? 'input' : 'change', () => {
      change(key, field.type === 'checkbox' ? field.checked : field.type === 'range' ? field.valueAsNumber : field.value);
    });
  });

  byId('capture').addEventListener('click', async () => {
    const button = byId('capture');
    if (button.disabled) return;
    try {
      button.disabled = true;
      const saved = await actions.screenshot();
      if (saved !== false) toast('Кадр сохранён');
    } catch (reason) {
      console.warn('Capture failed', reason);
      toast('Не удалось сохранить кадр');
    } finally { button.disabled = false; }
  });
  byId('start').addEventListener('click', play);
  byId('resume').addEventListener('click', play);
  byId('pause').addEventListener('click', pause);
  byId('torch').addEventListener('click', () => change('flashlight', !options.flashlight));
  byId('settings').addEventListener('click', () => openPanel('settings'));
  byId('back-settings').addEventListener('click', () => openPanel('settings'));
  byId('place').addEventListener('click', () => openPanel('places'));
  byId('places').addEventListener('click', () => openPanel('places'));
  byId('overview').addEventListener('click', () => actions.map?.());
  byId('show-map').addEventListener('click', () => actions.map?.());
  byId('retry').addEventListener('click', () => location.reload());
  byId('close').addEventListener('click', closePanel);
  byId('reset').addEventListener('click', () => {
    actions.reset?.();
    setPlace(0);
    sync();
    play();
  });

  // Keep the keyboard in the current dialog and let native inputs handle arrows.
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      event.preventDefault();
      closePanel();
      return;
    }
    if (event.key !== 'Tab') return;
    const tabbable = [...panel.querySelectorAll('button:not(:disabled), input, select, summary, a[href]')]
      .filter(el => el.getClientRects().length > 0);
    const first = tabbable[0], last = tabbable[tabbable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  });
  new MutationObserver(() => {
    visibleSize = null;
    setDimensions();
  }).observe(world, { attributes: true, attributeFilter: ['width', 'height'] });
  sync();
  return { play, pause, isPlaying, onProgress, ready, error, sync, toast, setDimensions, setPlace, teleport, closePanel };
}
