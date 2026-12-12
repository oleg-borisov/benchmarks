import './map.css';
import { coverageStyles, readCoverage } from './src/mapCoverage.js';

// Local metres (east, south) from the column on Palace Square.
const bounds = [-1219, -876, 1231, 1100];
const [west, north, east, south] = bounds;
const spanX = east - west, spanZ = south - north;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const labels = [
  ['Н Е В А', -154, -527, -.50, 1, 'water'],
  ['Большая Нева', -851, 75, -.64, 1, 'water'],
  ['Невский проспект', 380, 363, .24, 1, 'street'],
  ['Марсово поле', 883, -469, 0, 1, 'park'],
  ['Зимний дворец', -102, -151, -.62, 1.35],
  ['Исаакиевский собор', -541, 552, 0, 1.6],
  ['Дворцовый мост', -430, -236, .94, 1.7, 'street'],
  ['Казанский собор', 506, 512, 0, 1.65],
  ['Адмиралтейство', -448, 120, -.63, 1.45],
  ['Летний сад', 1107, -560, -1.13, 1.8, 'park'],
  ['Александровский сад', -502, 292, -.65, 1.9, 'park'],
  ['Миллионная ул.', 443, -498, -.67, 1.9, 'street'],
  ['Гороховая ул.', 33, 755, .89, 2, 'street'],
  ['Спас на Крови', 726, -114, 0, 2],
  ['Биржа', -629, -488, -.59, 2],
  ['Дворцовая наб.', 226, -512, -.62, 2.8, 'street'],
  ['Мариинский дворец', -353, 912, 0, 2.5],
  ['Большая Морская ул.', -249, 625, -.68, 3, 'street'],
];

// Paint the OSM layers only while the map is open. The cached atlas keeps panning
// independent of the number of paths, without retaining its texture during play.
function atlas({ areas, roads, buildings, props = [] }, coverage) {
  const tile = document.createElement('canvas');
  tile.width = Math.round(spanX); tile.height = Math.round(spanZ);
  const c = tile.getContext('2d', { alpha: false });
  c.translate(-west, -north);
  c.fillStyle = '#2c3e49'; c.fillRect(west, north, spanX, spanZ);
  function path(points) {
    c.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
  }
  function polygon({rings}, fill, stroke) {
    c.beginPath();
    for (const ring of rings) { path(ring); c.closePath(); }
    c.fillStyle = fill; c.fill('evenodd');
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.35; c.stroke(); }
  }
  const colors = {
    square:'#625f59', park:'#2f544c', grass:'#3b6157', forest:'#365b52', garden:'#365b52',
    paved:'#374952', parking:'#3b4b55', water:'#123346', bridge:'#67717a',
  };
  for (const type of ['paved','parking','park','garden','forest','grass','square','water','bridge']) {
    for (const item of areas) {
      if (item.type === type) polygon(item, colors[type], type === 'water' ? '#80a9bb' : null);
    }
  }
  c.lineCap = c.lineJoin = 'round';
  for (const road of roads) {
    if (road.tunnel) continue;
    const foot = ['footway','steps','service'].includes(road.type);
    c.beginPath(); path(road.path);
    c.strokeStyle = foot ? '#a4b7b055' : '#829098';
    c.lineWidth = Math.max(foot ? 1.5 : 3.5, road.width || 0);
    c.stroke();
  }
  c.fillStyle = '#74938199';
  for (const prop of props) {
    if (prop.type !== 'tree') continue;
    c.beginPath(); c.arc(prop.x, prop.z, 2.1, 0, Math.PI * 2); c.fill();
  }
  buildings.forEach((item, index) => {
    const model = coverage?.[index];
    const fill = model ? coverageStyles[model].color : item.name ? '#838986' : '#64717b';
    polygon(item, fill, '#243542');
  });
  return tile;
}

const mapMarkup = `
  <header class="map-header">
    <h2 id="map-title">Карта центра</h2>
    <p>Выберите место из списка или точку на карте.</p>
    <button class="circle" data-nav="close" aria-label="Закрыть карту" title="Закрыть карту (Esc)">
      <svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>
    </button>
  </header>
  <div class="map-content">
    <div class="map-drawing">
      <canvas tabindex="0" aria-label="Карта Петербурга. Стрелки сдвигают карту, плюс и минус меняют масштаб. Выберите место из списка, чтобы переместиться."></canvas>
      <span class="map-north" aria-hidden="true">С<svg viewBox="0 0 24 24"><path d="M12 1 4 22l8-5 8 5Z"/></svg></span>
      <div class="map-controls">
        <button data-nav="here" title="Где я" aria-label="Показать моё место">
          <svg viewBox="0 0 24 24"><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/></svg>
        </button>
        <button data-nav="in" title="Приблизить" aria-label="Приблизить"><svg viewBox="0 0 24 24"><path d="M4 12h16M12 4v16"/></svg></button>
        <button data-nav="out" title="Отдалить" aria-label="Отдалить"><svg viewBox="0 0 24 24"><path d="M4 12h16"/></svg></button>
        <button data-nav="fit" title="Вся карта" aria-label="Вся карта"><svg viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg></button>
      </div>
      <p class="map-notice" role="status"></p>
    </div>
    <nav class="map-list" aria-label="Точки прогулки">
      <header><span class="sun"></span><span class="eyebrow">Места для прогулки</span></header>
    </nav>
  </div>
  <div class="map-coverage" hidden>
    <div class="map-coverage-key"></div>
    <p>Категории показывают, как сделаны модели, а не точность обмеров. <a href="./data/building-inventory.json" target="_blank" rel="noopener noreferrer">Полный реестр контуров</a></p>
  </div>
  <footer class="map-footer">
    <span class="map-heading"><svg viewBox="0 0 24 24"><path d="M12 1 3 22l9-4 9 4Z"/></svg>Вы здесь</span>
    <button class="map-coverage-toggle" type="button" aria-pressed="false">Покрытие 3D</button>
    <a target="_blank" rel="noopener noreferrer" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
  </footer>`;

export function setupMap({data, places, player, ui, onOpen, onClose, onTravel}) {
  const modal = document.createElement('dialog');
  modal.setAttribute('aria-labelledby', 'map-title');
  modal.className = 'city-map';
  modal.innerHTML = mapMarkup;
  document.body.append(modal);
  const canvas = modal.querySelector('canvas'), c = canvas.getContext('2d');
  const list = modal.querySelector('nav');
  const notice = modal.querySelector('.map-notice');
  const gallery = document.getElementById('viewer')?.hasAttribute('data-gallery');
  if (gallery) {
    modal.querySelector('.map-header p').textContent = 'Откройте вид по номеру или из списка.';
    modal.querySelector('.map-heading').lastChild.textContent = 'Текущий кадр';
    canvas.setAttribute('aria-label','Петербург. Выберите кадр из списка или по номеру.');
  }
  const pointers = new Map(), buttons = [];
  let tile, width, height, dpr, fit, scale, zoom = 1, cx, cz;
  let markers = [], highlighted = -1, moved = false, pinch = 0, last;
  let request, noticeTimer;
  let coverage, showCoverage = false;
  const coverageButton = modal.querySelector('.map-coverage-toggle');
  const coverageBox = modal.querySelector('.map-coverage');

  coverageButton.addEventListener('click', async () => {
    if (!coverage) {
      coverageButton.disabled = true;
      coverageButton.textContent = 'Загрузка…';
      try {
        const response = await fetch(new URL('./data/building-inventory.json', document.baseURI));
        if (!response.ok) throw new Error('Coverage unavailable');
        coverage = readCoverage(await response.json(), data.buildings);
      } catch {
        if (modal.open) inform('Не удалось загрузить реестр. Попробуйте ещё раз.');
        return;
      } finally {
        coverageButton.disabled = false;
        coverageButton.textContent = 'Покрытие 3D';
      }
      const key = coverageBox.querySelector('.map-coverage-key');
      for (const [model, {color, label}] of Object.entries(coverageStyles)) {
        const entry = document.createElement('span'), swatch = document.createElement('i');
        swatch.style.backgroundColor = color;
        swatch.setAttribute('aria-hidden', 'true');
        entry.append(swatch, document.createTextNode(label + ': ' + coverage.counts[model].toLocaleString('ru-RU')));
        key.append(entry);
      }
    }
    if (!modal.open) return;
    showCoverage = !showCoverage;
    coverageButton.setAttribute('aria-pressed', String(showCoverage));
    coverageBox.hidden = !showCoverage;
    tile.width = tile.height = 1;
    tile = atlas(data, showCoverage ? coverage.models : null);
    resize();
  });

  function isOpen() { return modal.open; }
  function open() {
    if (isOpen()) return;
    modal.showModal();
    onOpen?.();
    tile = atlas(data, showCoverage ? coverage.models : null);
    notice.textContent = '';
    fitAll();
    list.scrollTop = 0;
    canvas.focus({preventScroll:true});
  }
  function close() {
    if (!isOpen()) return;
    modal.close();
    cancelAnimationFrame(request);
    request = null; pointers.clear(); marked(-1);
    tile.width = tile.height = 1;
    tile = null; clearTimeout(noticeTimer);
    onClose?.();
  }
  function fitAll() {
    cx = (west + east) / 2; cz = (north + south) / 2;
    zoom = 1; resize();
  }
  function resize() {
    if (!modal.open || !tile) return;
    const box = canvas.getBoundingClientRect();
    width = box.width; height = box.height;
    if (!width || !height) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(dpr * width); canvas.height = Math.round(dpr * height);
    fit = Math.max(.001, Math.min((width-18)/spanX, (height-18)/spanZ));
    render();
  }
  const project = (x,z) => [(x-cx)*scale + width/2, (z-cz)*scale + height/2];
  const unproject = (x,y) => [cx + (x-width/2)/scale, cz + (y-height/2)/scale];
  function render() {
    scale = zoom * fit;
    const constrain = (v, dimension, a, b) => {
      const half = dimension / (2 * scale);
      return 2 * half >= b - a ? (a+b)/2 : clamp(v, a + half, b - half);
    };
    cx = constrain(cx, width, west, east); cz = constrain(cz, height, north, south);
    if (!request) request = requestAnimationFrame(draw);
  }
  function setZoom(factor, x = width/2, y = height/2) {
    const [tx,tz] = unproject(x,y);
    zoom = clamp(zoom*factor, 1, 8);
    cx = tx - (x-width/2)/(zoom*fit); cz = tz - (y-height/2)/(zoom*fit);
    render();
  }
  function draw() {
    request = null;
    if (!modal.open || !tile) return;
    c.setTransform(dpr,0,0,dpr,0,0);
    c.clearRect(0,0,width,height);
    const [left,top] = project(west,north);
    c.drawImage(tile,left,top,spanX*scale,spanZ*scale);
    const [px,py] = project(player.x, player.z);
    const occupied = [[px,py,15,15]];
    const free = (x,y,w,h) => x>w && x<width-w && y>h && y<height-h &&
      occupied.every(([a,b,r,t]) => Math.abs(x-a)>r+w || Math.abs(y-b)>t+h);
    const r = width > 550 ? 12 : 10;
    markers = places.map((place,i) => {
      const [x,y] = project(place.x, place.z);
      let mx = x, my = y;
      if (x > -r && y > -r && x < width+r && y < height+r) {
        // Keep the player arrow and overlapping starting points separately selectable.
        for (let n=0; n<25 && !free(mx,my,r+1,r+1); n++) {
          const a = n*Math.PI/4, len = (1 + Math.floor(n/8)) * (r*2+8);
          mx = x + Math.cos(a)*len; my = y + Math.sin(a)*len;
        }
        occupied.push([mx,my,r+2,r+2]);
      }
      return {x,y,mx,my,i};
    });
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const [label,x,z,rotation,minZoom,kind] of labels) {
      if (zoom < minZoom) continue;
      const [sx,sy]=project(x,z);
      const river = kind === 'water';
      c.font = river ? 'italic 16px Georgia, serif' : '12px system-ui, sans-serif';
      const textWidth = c.measureText(label).width / 2;
      const w = Math.abs(Math.cos(rotation))*textWidth+7, h = Math.abs(Math.sin(rotation))*textWidth+7;
      if (!free(sx,sy,w,h)) continue;
      occupied.push([sx,sy,w,h]); c.save(); c.translate(sx,sy); c.rotate(rotation);
      c.fillStyle = river ? '#b5e3eb' : (kind === 'park' ? '#ceead8' : '#ebefe9');
      c.strokeStyle = '#101f2ccc'; c.lineWidth = 3.5; c.strokeText(label,0,0); c.fillText(label,0,0); c.restore();
    }
    for (const {x,y,mx,my,i} of markers) {
      const hot = i===highlighted;
      c.beginPath(); c.moveTo(x,y); c.lineTo(mx,my); c.strokeStyle='#ffde9e'; c.lineWidth=1.5; c.stroke();
      c.beginPath(); c.arc(mx,my,hot ? r+3 : r,0,Math.PI*2);
      c.fillStyle = hot ? '#ffb55d' : '#ffde9e'; c.fill();
      c.lineWidth = 2; c.strokeStyle = '#1a2631'; c.stroke();
      c.font = 'bold ' + (r+1) + 'px system-ui, sans-serif'; c.fillStyle = '#1a2631';
      c.fillText(String(i+1),mx,my+.5);
    }
    c.save(); c.translate(px,py); c.rotate(-player.yaw);
    c.beginPath(); c.moveTo(0,-15); c.lineTo(-10,11); c.lineTo(0,7); c.lineTo(10,11); c.closePath();
    c.strokeStyle='#0a2931'; c.lineWidth=4; c.stroke(); c.fillStyle='#67ebde'; c.fill();
    c.restore();
    const length=[500,250,100,50,25,10,5].find(n => n*scale < Math.min(width*.26,110)) || 5;
    c.fillStyle='#eef7f7'; c.font='11px system-ui, sans-serif'; c.textAlign='left';
    c.strokeStyle='#0d1b26'; c.lineWidth=3;
    c.strokeText(length+' м', 13, height-26); c.fillText(length+' м', 13, height-26);
    c.fillRect(13,height-17,length*scale,2);
  }

  function marked(index, reveal = false) {
    if (highlighted === index) return;
    highlighted = index;
    buttons.forEach((button, i) => button.classList.toggle('current', i === index));
    if (!modal.open || !tile) return;
    const place = places[index];
    if (reveal && place) {
      const [x,y] = project(place.x,place.z);
      if (x<18 || y<18 || x>width-18 || y>height-18) { cx=place.x; cz=place.z; }
    }
    render();
  }
  function inform(text) {
    notice.textContent = text;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.textContent=''; }, 2600);
  }
  function visit(index) {
    close();
    ui.teleport(index);
  }
  places.forEach((place, i) => {
    const button = document.createElement('button');
    const number = document.createElement('span');
    number.textContent = String(i+1);
    button.append(number, document.createTextNode(place.name));
    button.addEventListener('click', () => visit(i));
    button.addEventListener('focus', () => marked(i,true));
    button.addEventListener('mouseenter', () => marked(i,true));
    button.addEventListener('mouseleave', () => marked(-1));
    buttons.push(button); list.append(button);
  });
  const commands = {
    close, fit: fitAll,
    here: () => { cx=player.x; cz=player.z; zoom=Math.max(zoom,2.4); render(); },
    in: () => setZoom(1.5), out: () => setZoom(1/1.5),
  };
  modal.querySelectorAll('[data-nav]').forEach(button => button.addEventListener('click', commands[button.dataset.nav]));
  modal.addEventListener('cancel', e => { e.preventDefault(); close(); });
  modal.addEventListener('keydown', e => {
    if (e.key === 'Escape' || e.code === 'KeyM') {
      e.stopPropagation(); e.preventDefault(); if (!e.repeat) close(); return;
    }
    if (e.target !== canvas) return;
    const offsets = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp:[0,-1], ArrowDown:[0,1] };
    if (offsets[e.key]) {
      const [x,y] = offsets[e.key];
      cx += x*72/scale; cz += y*72/scale; render();
    } else if (['=', '+', '-'].includes(e.key)) setZoom(e.key === '-' ? 1/1.5 : 1.5);
    else return;
    e.stopPropagation(); e.preventDefault();
  });
  function point(e) {
    const box = canvas.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  }
  function markerAt(x,y) {
    const nearby = markers.find(m => Math.hypot(m.mx-x, m.my-y) < 15);
    return nearby?.i ?? -1;
  }
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    setZoom(Math.exp(clamp(-e.deltaY*.0025, -.8, .8)), ...point(e));
  }, {passive:false});
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !tile) return;
    canvas.setPointerCapture(e.pointerId);
    const pos = point(e); pointers.set(e.pointerId,pos);
    last = pos; moved = pointers.size > 1; pinch = 0;
  });
  canvas.addEventListener('pointermove', e => {
    const [x,y] = point(e);
    if (!pointers.has(e.pointerId)) {
      if (e.pointerType === 'mouse') {
        const i = markerAt(x,y); marked(i);
        canvas.title = places[i]?.name || '';
        canvas.style.cursor = i>=0 ? 'pointer' : 'crosshair';
      }
      return;
    }
    pointers.set(e.pointerId,[x,y]);
    if (pointers.size >= 2) {
      const [[a,b],[u,v]] = pointers.values();
      const dist = Math.hypot(a-u,b-v);
      if (pinch && dist > 0) setZoom(dist/pinch,(a+u)/2,(b+v)/2);
      pinch = dist; moved = true;
    } else {
      const dx=x-last[0], dy=y-last[1];
      if (!moved && Math.hypot(dx,dy)<5) return;
      moved = true; cx -= dx/scale; cz -= dy/scale; render();
    }
    last = [x,y];
  });
  canvas.addEventListener('pointercancel', e => { pointers.delete(e.pointerId); moved = true; });
  canvas.addEventListener('pointerup', e => {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size) { last = pointers.values().next().value; return; }
    if (moved) return;
    const [x,y] = point(e), i = markerAt(x,y);
    if (i >= 0) { visit(i); return; }
    if (gallery) { inform('Выберите один из номеров на карте'); return; }
    const [tx,tz] = unproject(x,y);
    if (tx<west || tx>east || tz<north || tz>south) {
      inform('Выберите точку внутри карты'); return;
    }
    if (onTravel?.(tx,tz)) close();
    else inform('Сюда нельзя перейти. Выберите улицу или площадь.');
  });
  new ResizeObserver(resize).observe(canvas);
  return {open, close, isOpen};
}
