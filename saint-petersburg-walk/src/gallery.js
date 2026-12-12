import './gallery.css';

// This is deliberately labelled as a gallery. The stills are local renders of
// the same 3D views, not a second, simulated movement model.
export function openGallery({ canvas, places, openMap, goTo }) {
  const viewer = canvas.closest('#viewer');
  viewer.dataset.gallery = 'true';
  canvas.hidden = true;
  const section = document.createElement('section');
  section.className = 'stills';
  section.setAttribute('aria-label', 'Галерея видов Петербурга');
  section.innerHTML = `
    <div class="stills-haze" aria-hidden="true"></div>
    <div class="stills-image"></div>
    <div class="stills-top">
      <div class="stills-badge"><i class="sun"></i>Галерея <span data-count></span></div>
      <button class="circle" data-fit title="Показать весь кадр" aria-label="Показать весь кадр" aria-pressed="false">
        <svg viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/><path d="M7 9h10v6H7Z"/></svg>
      </button>
      <button class="circle" data-map aria-label="Карта" title="Карта (M)">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><path d="m16 7-2.2 6.8L7 17l3.2-6.8z"/><path d="m10.2 10.2 3.6 3.6"/></svg>
      </button>
    </div>
    <p class="stills-error" role="status" hidden></p>
    <div class="stills-bottom">
      <div class="stills-caption">
        <h1 aria-live="polite"></h1>
        <p>Это кадры из 3D-сцены. Для свободной прогулки нужен браузер с WebGL 2.</p>
      </div>
      <div class="stills-nav">
        <button class="circle" data-prev title="Предыдущий кадр" aria-label="Предыдущий кадр">
          <svg viewBox="0 0 24 24"><path d="m14 5-7 7 7 7"/></svg>
        </button>
        <button class="circle" data-next title="Следующий кадр" aria-label="Следующий кадр">
          <svg viewBox="0 0 24 24"><path d="m10 5 7 7-7 7"/></svg>
        </button>
      </div>
    </div>`;
  viewer.append(section);
  const el = selector => section.querySelector(selector);
  const frame = el('.stills-image');
  const fit = el('[data-fit]');
  const hint = el('.stills-error');
  let selected = -1;
  let generation = 0;
  let drag = null;

  function choose(index) {
    if (!places[index]) return;
    selected = index;
    const token = ++generation;
    const photo = new Image();
    photo.draggable = false;
    photo.alt = places[index].name + ' — кадр из 3D-прогулки';
    frame.setAttribute('aria-busy', 'true');
    hint.hidden = true;
    el('[data-count]').textContent = String(index+1).padStart(2, '0') + ' / ' + places.length;
    el('h1').textContent = places[index].name;
    photo.onload = () => {
      if (token !== generation) return;
      frame.replaceChildren(photo);
      el('.stills-haze').style.backgroundImage = 'url("' + photo.src + '")';
      frame.setAttribute('aria-busy', 'false');
    };
    photo.onerror = () => {
      if (token !== generation) return;
      frame.replaceChildren();
      frame.setAttribute('aria-busy', 'false');
      hint.textContent = 'Не удалось загрузить кадр. Перейдите к следующему виду.';
      hint.hidden = false;
    };
    photo.src = './gallery/' + index + '.webp';
  }
  function navigate(step) {
    const next = (selected + step + places.length) % places.length;
    if (goTo) goTo(next); else choose(next);
  }
  function setFit(contain) {
    section.classList.toggle('whole', contain);
    fit.setAttribute('aria-pressed', String(contain));
    fit.title = contain ? 'Заполнить экран' : 'Показать весь кадр';
    fit.setAttribute('aria-label', fit.title);
  }
  setFit(matchMedia('(orientation: portrait)').matches);
  fit.addEventListener('click', () => setFit(!section.classList.contains('whole')));
  el('[data-prev]').addEventListener('click', () => navigate(-1));
  el('[data-next]').addEventListener('click', () => navigate(1));
  el('[data-map]').addEventListener('click', openMap);
  document.addEventListener('keydown', e => {
    if (document.querySelector('.city-map[open]') || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    if (e.key === 'ArrowLeft') navigate(-1);
    else if (e.key === 'ArrowRight') navigate(1);
    else if (e.code === 'KeyM') openMap();
    else return;
    e.preventDefault();
  });
  frame.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = [e.clientX, e.clientY]; frame.setPointerCapture(e.pointerId);
  });
  frame.addEventListener('pointercancel', () => { drag = null; });
  frame.addEventListener('pointerup', e => {
    if (!drag || !e.isPrimary) return;
    const x = e.clientX-drag[0], y = e.clientY-drag[1];
    if (Math.abs(x)>42 && Math.abs(x)>Math.abs(y)*1.4) navigate(x<0 ? 1 : -1);
    drag = null;
  });
  const start = Math.trunc(Number(new URLSearchParams(location.search).get('place'))) || 0;
  choose(Math.max(0, Math.min(places.length-1, start)));
  return { choose, getIndex: () => selected };
}
