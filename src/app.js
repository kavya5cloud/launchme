import * as E from './engine.js';
import { TEMPLATES, BLANK } from './templates.js';
import { load, loadAll, loadFonts, media, isVideo, paint, syncClips, whenMediaLoads } from './media.js';
import { putFile, getFile, saveProject, loadProject } from './store.js';
import { exportVideo, canExport } from './export.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const copy = x => JSON.parse(JSON.stringify(x));
let toastTimer;
function toast(text) { $('toast').textContent = text; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 5000); }

/* ---------- State and history ---------- */
let P = null, t = 0, playing = false, si = 0, lid = null, tab = 'scene', dirty = true;
let past = [], future = [], lastKey = '', lastAt = 0, saveTimer, thumbTimer;
try { const kept = window.claude?.hot?.data?.P || loadProject(); if (kept) P = E.normalize(kept); } catch { P = null; }
try { window.claude?.hot?.snapshot?.(() => ({ P })); } catch { /* not hosted there */ }

const scene = () => P.scenes[si];
const layer = () => scene()?.layers.find(l => l.id === lid) || null;
const tall = () => E.isTall(P);

// Every edit goes through here. Edits with the same key in quick succession are one undo step.
function change(fn, key = '') {
  const now = Date.now();
  if (!key || key !== lastKey || now - lastAt > 900) { past.push(JSON.stringify(P)); if (past.length > 120) past.shift(); future = []; }
  lastKey = key; lastAt = now;
  fn();
  changed();
}
function changed() {
  dirty = true;
  $('undo').disabled = !past.length; $('redo').disabled = !future.length;
  clearTimeout(saveTimer); saveTimer = setTimeout(() => saveProject(P), 300);
  clearTimeout(thumbTimer); thumbTimer = setTimeout(thumbs, 180);
}
function travel(from, to) {
  if (!from.length) return;
  to.push(JSON.stringify(P));
  P = JSON.parse(from.pop()); lastKey = '';
  si = Math.min(si, P.scenes.length - 1);
  if (!layer()) lid = null;
  t = Math.min(t, E.duration(P));
  refresh(); changed();
}
const undo = () => travel(past, future), redo = () => travel(future, past);

// In tall videos, position and size are written to the layer's own tall layout.
function geo(l) {
  if (!tall()) return l;
  if (!l.tall) l.tall = { x: l.x, y: l.y, w: l.w, h: l.h, ...(l.size && { size: l.size }) };
  return l.tall;
}

function start(project, message) {
  if (P) past.push(JSON.stringify(P)); future = [];
  P = E.normalize(project);
  t = 0; si = 0; tab = 'layer'; playing = false; music.pause();
  lid = P.scenes[0].layers.findLast(l => l.type === 'text')?.id || null;
  t = P.scenes[0].dur * 0.75;
  loadFonts(P); loadAll(P);
  changed();
  if (location.hash === '#editor') route(); else location.hash = 'editor';
  if (message) toast(message);
}

/* ---------- Stage ---------- */
const view = $('view');
function fitStage() {
  if (!P || $('editor').hidden) return;
  const s = $('stage'), cs = getComputedStyle(s), pad = parseFloat(cs.paddingLeft) * 2;
  const [w, h] = E.size(P, 720), k = Math.min((s.clientWidth - pad) / w, (s.clientHeight - pad) / h);
  if (view.width !== w || view.height !== h) { view.width = w; view.height = h; }
  $('wrap').style.width = w * k + 'px'; $('wrap').style.height = h * k + 'px';
  dirty = true;
}
function place() {
  const l = layer(), box = $('box');
  box.hidden = !l || playing;
  if (box.hidden) return;
  const g = E.layout(l, tall());
  box.style.cssText = `left:${g.x * 100}%;top:${g.y * 100}%;width:${g.w * 100}%;height:${g.h * 100}%;transform:rotate(${l.rot || 0}deg)`;
}
function drag(e, move, end) {
  e.preventDefault();
  const el = e.currentTarget || e.target;
  try { el.setPointerCapture(e.pointerId); } catch { /* released already */ }
  const onMove = ev => { if (ev.pointerId === e.pointerId) move(ev.clientX - e.clientX, ev.clientY - e.clientY, ev); };
  const stop = ev => { if (ev.pointerId !== e.pointerId) return; for (const [n, f] of [['pointermove', onMove], ['pointerup', stop], ['pointercancel', stop]]) removeEventListener(n, f); end?.(); };
  for (const [n, f] of [['pointermove', onMove], ['pointerup', stop], ['pointercancel', stop]]) addEventListener(n, f);
}
$('stage').addEventListener('pointerdown', e => {
  if (e.target.dataset.h) return;
  setPlaying(false);
  const r = $('wrap').getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  const local = t - E.sceneStart(P, si);
  const under = scene().layers.filter(l => {
    const g = E.layout(l, tall()), [a, b] = E.layerWindow(g, scene());
    return local >= a && local <= b && x >= g.x && x <= g.x + g.w && y >= g.y && y <= g.y + g.h;
  });
  const hit = under.at(-1);
  if (hit?.id !== lid) { lid = hit?.id || null; tab = hit ? 'layer' : 'scene'; panel(); tracks(); place(); }
  if (!hit) return;
  const g0 = { ...E.layout(hit, tall()) }, key = 'move' + Date.now();
  drag(e, (dx, dy) => {
    if (Math.hypot(dx, dy) < 4 && lastKey !== key) return;
    let nx = g0.x + dx / r.width, ny = g0.y + dy / r.height;
    const sx = Math.abs(nx + g0.w / 2 - 0.5) < 0.012, sy = Math.abs(ny + g0.h / 2 - 0.5) < 0.012;
    if (sx) nx = 0.5 - g0.w / 2;
    if (sy) ny = 0.5 - g0.h / 2;
    $('gx').style.display = sx ? 'block' : 'none'; $('gy').style.display = sy ? 'block' : 'none';
    change(() => Object.assign(geo(hit), { x: nx, y: ny }), key); place();
  }, () => { $('gx').style.display = $('gy').style.display = 'none'; });
});
$('stage').addEventListener('dblclick', () => { if (['text', 'sticker'].includes(layer()?.type)) { $('f-text')?.focus(); $('f-text')?.select(); } });
$('box').addEventListener('pointerdown', e => {
  const h = e.target.dataset.h, l = layer();
  if (!h || !l) return;
  e.stopPropagation();
  const r = $('wrap').getBoundingClientRect(), g0 = { ...E.layout(l, tall()) }, key = 'size' + Date.now();
  drag(e, (dx, dy) => {
    const w = Math.max(0.03, g0.w + dx / r.width);
    change(() => {
      const g = geo(l); g.w = w;
      if (h === 'se') {
        if (l.type === 'text') { g.h = g0.h * (w / g0.w); g.size = g0.size * (w / g0.w); } else g.h = Math.max(0.02, g0.h + dy / r.height);
      }
    }, key);
    place(); if (l.type === 'text') setField('size', E.layout(l, tall()).size);
  });
});

/* ---------- Playback ---------- */
const music = new Audio(); music.loop = true;
let musicId = null;
async function readyMusic() {
  const m = P?.music;
  if ((m?.asset || null) === musicId) { if (m) music.volume = m.volume; return; }
  musicId = m?.asset || null; music.pause(); music.removeAttribute('src');
  if (!m) return;
  const blob = await getFile(m.asset);
  if (blob && musicId === m.asset) { music.src = URL.createObjectURL(blob); music.volume = m.volume; if (playing) playMusic(); }
}
function playMusic() { if (!musicId || !music.src) return; try { music.currentTime = music.duration ? t % music.duration : t; } catch { /* not loaded */ } music.play().catch(() => {}); }
function setPlaying(on) {
  const paused = playing && !on;
  playing = on;
  $('playicon').setAttribute('d', on ? 'M7 5h3.500v14H7zM13.500 5H17v14h-3.500z' : 'M8 5.5v13a1 1 0 0 0 1.5.85l10.5-6.5a1 1 0 0 0 0-1.7L9.500 4.650A1 1 0 0 0 8 5.500z');
  $('play').setAttribute('aria-label', on ? 'Pause' : 'Play');
  if (on) { if (t >= E.duration(P) - 0.05) t = 0; playMusic(); } else music.pause();
  if (P && !$('editor').hidden) { followScene(); place(); if (paused) panel(); }
  dirty = true;
}
function followScene() {
  const i = E.sceneAt(P, t).index;
  if (i === si) return;
  si = i; lid = null; if (tab === 'layer') tab = 'scene';
  if (!playing) panel(); tracks(); markScene();
}
function seek(v) { t = E.clamp(v, 0, E.duration(P) - 0.01); dirty = true; if (playing) playMusic(); }
const clockText = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${Math.floor((s % 1) * 10)}`;

let then = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - then) / 1000); then = now;
  if (P && !$('editor').hidden && !exporting) {
    if (playing) {
      t += dt;
      if (t >= E.duration(P)) { t = 0; playMusic(); }
      followScene(); dirty = true;
    }
    if (dirty) {
      dirty = false;
      syncClips(P, t, playing);
      paint(view, P, t);
      $('clock').textContent = clockText(t) + (innerWidth > 640 ? ` / ${clockText(E.duration(P))}` : '');
      $('head').style.left = t * scale() + 'px';
      readyMusic();
    }
  } else if ($('editor').hidden) homeFrame(now);
  requestAnimationFrame(loop);
}
whenMediaLoads(() => { dirty = true; clearTimeout(thumbTimer); thumbTimer = setTimeout(() => { thumbs(); homeStale = true; }, 120); });

/* ---------- Timeline ---------- */
const scale = () => Math.max(38, ($('scroll').clientWidth - 80) / Math.max(1, E.duration(P)));
function strip() {
  const k = scale();
  $('strip').innerHTML = P.scenes.map((s, i) => `<button class="sc" data-i="${i}" style="width:${s.dur * k}px" aria-label="Scene ${i + 1}, ${s.dur.toFixed(1)} seconds"><canvas></canvas><span>${s.dur.toFixed(1)}s</span><i></i></button>`).join('') + '<button class="btn" id="addscene" aria-label="Add scene" title="Add scene">+</button><div id="head"></div>';
  markScene(); thumbs(); dirty = true;
}
function markScene() { document.querySelectorAll('.sc').forEach((b, i) => b.setAttribute('aria-current', i === si)); }
function thumbs() {
  if (!P || $('editor').hidden) return;
  const [w, h] = E.size(P, 120);
  document.querySelectorAll('.sc canvas').forEach((c, i) => {
    const s = P.scenes[i]; if (!s) return;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    E.drawScene(c.getContext('2d'), w, h, P, s, s.dur * 0.8, media, true);
  });
}
function pickScene(i) {
  setPlaying(false); si = E.clamp(i, 0, P.scenes.length - 1); lid = null; tab = 'scene';
  seek(E.sceneStart(P, si) + Math.max(Math.min(1.6, scene().dur * 0.75), scene().dur * 0.6));
  panel(); tracks(); markScene(); place();
}
$('strip').addEventListener('click', e => {
  if (e.target.id === 'addscene') return addScene();
  const b = e.target.closest('.sc'); if (b && e.target.tagName !== 'I') pickScene(+b.dataset.i);
});
$('strip').addEventListener('pointerdown', e => {
  if (e.target.id === 'head') { const t0 = t, k = scale(); setPlaying(false); drag(e, dx => { seek(t0 + dx / k); followScene(); place(); }); return; }
  if (e.target.tagName !== 'I') return;
  const i = +e.target.parentElement.dataset.i, s = P.scenes[i], d0 = s.dur, k = scale(), key = 'dur' + Date.now(), b = e.target.parentElement;
  setPlaying(false);
  drag(e, dx => {
    change(() => { s.dur = Math.round(E.clamp(d0 + dx / k, 0.3, 120) * 10) / 10; }, key);
    b.style.width = s.dur * k + 'px'; b.querySelector('span').textContent = s.dur.toFixed(1) + 's';
    if (i === si) tracks();
  }, () => { strip(); panel(); });
});
const blank = () => ({ id: E.uid(), dur: 1.2, bg: 'bg', transition: 'whip', layers: [make('text', { text: 'New scene', in: 'slam', weight: 800, align: 'center', x: 0.06, y: 0.15, w: 0.88, h: 0.7, size: 22, lh: .95 })] });
function addScene(s = blank()) { change(() => P.scenes.splice(si + 1, 0, s)); strip(); pickScene(si + 1); }

const label = l => (l.type === 'text' ? l.text.replace(/\s+/g, ' ').slice(0, 24) || 'Empty text' : l.type === 'media' ? (isVideo(l.asset) ? 'Clip' : 'Photo') : l.type === 'sticker' ? 'Sticker: ' + l.text.slice(0, 18) : l.type === 'ui' ? E.UI[l.kind] : l.type === 'doodle' ? E.DOODLES[l.kind] : 'Shape');
function tracks() {
  const s = scene();
  $('tracks').innerHTML = [...s.layers].reverse().map(l => {
    const [a, b] = E.layerWindow(l, s);
    return `<div class="tr" data-id="${l.id}" aria-current="${l.id === lid}"><button>${esc(label(l))}</button><div class="lane"><div style="left:${(a / s.dur) * 100}%;width:${((b - a) / s.dur) * 100}%"><i data-e="start"></i><i data-e="end"></i></div></div></div>`;
  }).join('');
}
function select(id) {
  lid = id; tab = 'layer';
  const l = layer(), from = E.sceneStart(P, si), [a, b] = E.layerWindow(l, scene()), local = t - from;
  if (!playing && (local < a + 0.6 || local > b)) seek(from + Math.min(a + 1.2, (a + 2 * b) / 3));
  panel(); place(); document.querySelectorAll('.tr').forEach(r => r.setAttribute('aria-current', r.dataset.id === id));
}
$('tracks').addEventListener('click', e => { const r = e.target.closest('.tr'); if (r && e.target.tagName === 'BUTTON') select(r.dataset.id); });
$('tracks').addEventListener('pointerdown', e => {
  const bar = e.target.closest('.lane div'); if (!bar) return;
  const id = bar.closest('.tr').dataset.id; setPlaying(false); select(id);
  const l = layer(), s = scene(), w = bar.parentElement.clientWidth, [a, b] = E.layerWindow(l, s), edge = e.target.dataset.e, key = 'trim' + Date.now();
  drag(e, dx => {
    const d = Math.round((dx / w) * s.dur * 20) / 20;
    let na = a, nb = b;
    if (edge === 'start') na = E.clamp(a + d, 0, b - 0.1); else if (edge === 'end') nb = E.clamp(b + d, a + 0.1, s.dur); else { const m = E.clamp(d, -a, s.dur - b); na += m; nb += m; }
    change(() => { l.start = na; l.end = nb >= s.dur - 0.01 ? null : nb; }, key);
    bar.style.left = (na / s.dur) * 100 + '%'; bar.style.width = ((nb - na) / s.dur) * 100 + '%';
  });
});

/* ---------- Layers ---------- */
function make(type, extra = {}) {
  return E.normalize({ scenes: [{ layers: [{ type, in: type === 'text' ? 'words' : 'rise', ...extra }] }] }).scenes[0].layers[0];
}
function addLayer(l) { change(() => scene().layers.push(l)); tracks(); select(l.id); }
document.querySelectorAll('[data-add]').forEach(b => { b.onclick = () => {
  const k = b.dataset.add;
  if (k === 'text') { addLayer(make('text', { text: 'Your words here', x: 0.1, y: 0.36, w: 0.8, h: 0.28, size: 8, align: 'center' })); $('f-text')?.focus(); $('f-text')?.select(); }
  if (k === 'shape') addLayer(make('shape', { x: 0.35, y: 0.35, w: 0.3, h: 0.3, in: 'pop' }));
  if (k === 'sticker') { addLayer(make('sticker', { text: 'Brand new', x: 0.36, y: 0.42, w: 0.28, h: 0.14, rot: -6, in: 'spin', loop: 'wiggle' })); $('f-text')?.focus(); $('f-text')?.select(); }
  if (k === 'ui') { addLayer(make('ui', { kind: 'card', text: 'New signups\n1,240\nthis week', x: 0.33, y: 0.3, w: 0.34, h: 0.4 })); $('f-text')?.focus(); }
  if (k === 'doodle') addLayer(make('doodle', { x: 0.4, y: 0.35, w: 0.2, h: 0.25, in: 'draw' }));
  if (k === 'media') pickFile('image/*,video/*', f => addMedia(f));
}; });
let onFile = null;
function pickFile(accept, fn) { const i = $('file'); i.accept = accept; i.value = ''; onFile = fn; i.click(); }
$('file').onchange = () => { const f = $('file').files[0]; if (f && onFile) onFile(f); };

async function takeMedia(file) {
  if (!/^(image|video)\//.test(file.type)) { toast('Choose a photo or a video file.'); return null; }
  const id = 'file:' + E.uid(), kept = await putFile(id, file);
  try { if (!(await load(id))) throw 0; } catch { toast('This browser cannot open that file. JPG, PNG, WebP and MP4 work best.'); return null; }
  if (!kept) toast('Added. This browser will not keep the file after you close the tab, so save the project file.');
  return id;
}
async function addMedia(file) {
  const id = await takeMedia(file); if (!id) return;
  const el = media(id), a = (el.videoWidth || el.naturalWidth) / (el.videoHeight || el.naturalHeight), [W, H] = E.size(P);
  let w = 0.7, h = (w * W) / a / H; if (h > 0.76) { h = 0.76; w = (h * H * a) / W; }
  addLayer(make('media', { asset: id, x: (1 - w) / 2, y: (1 - h) / 2, w, h }));
}
const stage = $('stage');
stage.addEventListener('dragover', e => { e.preventDefault(); stage.classList.add('drop'); });
stage.addEventListener('dragleave', () => stage.classList.remove('drop'));
stage.addEventListener('drop', e => { e.preventDefault(); stage.classList.remove('drop'); const f = e.dataTransfer.files[0]; if (f) addMedia(f); });

/* ---------- Inspector ---------- */
const opts = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(n)}</option>`).join('');
const sel = (id, name, o, v) => `<div class="f"><label for="f-${id}">${name}</label><select id="f-${id}" data-f="${id}">${opts(o, v)}</select></div>`;
const show = (v, unit) => (unit === '%' ? Math.round(v * 100) + '%' : unit === 's' ? (+v).toFixed(1) + 's' : unit === '°' ? Math.round(v) + '°' : (+v).toFixed(1));
const rng = (id, name, v, min, max, step, unit = '') => `<div class="f"><label for="f-${id}">${name}<output id="o-${id}">${show(v, unit)}</output></label><input type="range" id="f-${id}" data-f="${id}" data-u="${unit}" min="${min}" max="${max}" step="${step}" value="${v}"></div>`;
const sw = (id, name, v) => `<div class="f"><span class="lab">${name}</span><div class="sw">${['bg', 'ink', 'accent', 'alt'].map(c => `<button data-c="${id}" data-v="${c}" aria-pressed="${v === c}" aria-label="${{ bg: 'Background', ink: 'Text', accent: 'Accent', alt: 'Second' }[c]} colour" style="background:${P.colors[c]}"></button>`).join('')}<label class="any" aria-label="Any colour"><input type="color" data-c="${id}" value="${/^#/.test(v) ? v : P.colors[v] || '#000000'}"></label></div></div>`;
const btn = (a, name) => `<button class="btn" data-a="${a}">${name}</button>`;
const PALETTES = [['#5f93c4', '#14212e', '#ffe14a', '#ffffff'], ['#a9d8ff', '#0c1b2e', '#ff5a1f', '#ffffff'], ['#ffd93b', '#17130a', '#f0436f', '#ffffff'], ['#4a1942', '#ffe6ef', '#ff9bb5', '#ffffff'], ['#2547ff', '#ffffff', '#ffd84a', '#0b1550'], ['#ffffff', '#14161a', '#8f7bff', '#ece8ff'], ['#f6b98a', '#3b120b', '#a8321a', '#fff3e8'], ['#d9f26b', '#10291c', '#ffffff', '#2f7d4f']];

function panel() {
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
  const s = scene(), raw = layer(); let h = '';
  if (tab === 'layer') {
    if (!raw) h = '<p>Tap something on the video to change it, or add text, a photo, a clip or a shape.</p>';
    else {
      const l = E.layout(raw, tall()), max = s.dur, [a, b] = E.layerWindow(l, s);
      if (l.type === 'text') h += `<div class="f"><label for="f-text">Words</label><textarea id="f-text" data-f="text">${esc(l.text)}</textarea></div>` + rng('size', 'Size', l.size, 1.5, 70, .1) +
        `<div class="two">${sel('font', 'Font', { display: 'Headline', body: 'Body', ...Object.fromEntries(E.FONTS.map(f => [f, f])) }, l.font === 'mono' ? 'JetBrains Mono' : l.font)}${sel('weight', 'Weight', { 400: 'Regular', 500: 'Medium', 600: 'Semibold', 700: 'Bold', 800: 'Extra bold', 900: 'Black' }, l.weight)}${sel('align', 'Align', { left: 'Left', center: 'Centre', right: 'Right' }, l.align)}${sel('valign', 'Sit at', { top: 'Top', middle: 'Middle', bottom: 'Bottom' }, l.valign)}</div>` + sw('color', 'Colour', l.color) + rng('lh', 'Line spacing', l.lh, .8, 1.8, .02);
      if (l.type === 'media') h += `<div class="row">${btn('replace', 'Replace photo or clip')}</div><div class="two">${sel('frame', 'Frame', E.FRAMES, l.frame)}${sel('motion', 'Movement', E.MOTIONS, l.motion)}</div>` + sel('fit', 'Fit', { cover: 'Fill the box', contain: 'Show all of it' }, l.fit) + rng('zoom', 'Zoom', l.zoom, 1, 4, .05) + `<div class="two">${rng('fx', 'Left to right', l.fx, 0, 1, .01, '%')}${rng('fy', 'Top to bottom', l.fy, 0, 1, .01, '%')}</div>` + rng('dim', 'Darken', l.dim, 0, .8, .02, '%') + (l.frame === 'none' ? rng('radius', 'Corners', l.radius, 0, 12, .1) : '') + (isVideo(l.asset) ? rng('trim', 'Start clip at', l.trim, 0, Math.max(1, media(l.asset)?.duration || 60), .1, 's') : '');
      if (l.type === 'shape') h += sel('shape', 'Shape', { rect: 'Rectangle', circle: 'Circle' }, l.shape) + sw('color', 'Colour', l.color) + (l.shape === 'rect' ? rng('radius', 'Corners', l.radius, 0, 20, .1) : '');
      if (l.type === 'sticker') h += `<div class="f"><label for="f-text">Words</label><input id="f-text" data-f="text" maxlength="80" value="${esc(l.text)}"></div>` + sel('icon', 'Badge', E.ICONS, l.icon) + sw('color', 'Sticker colour', l.color) + sw('ink', 'Text colour', l.ink);
      if (l.type === 'ui') {
        const hint = { prompt: 'What gets typed.', chat: 'One message a line. Start your replies with >', card: 'Three lines: title, number, note.', chart: 'Three lines: title, number, then the points, like 1 2 4 9.', bars: 'One bar a line, ending in its number. Start yours with * to highlight it.', steps: 'One step a line.', chip: 'One short line.', pills: 'One word a line.' }[l.kind];
        h += sel('kind', 'Piece', E.UI, l.kind) + (hint ? `<div class="f"><label for="f-text">Content</label><textarea id="f-text" data-f="text" rows="4">${esc(l.text)}</textarea><p>${hint}</p></div>` : '') + (['cursor', 'grid', 'bars', 'steps'].includes(l.kind) ? '' : sw('color', 'Surface', l.color)) + (['cursor'].includes(l.kind) ? '' : sw('ink', 'Text and lines', l.ink)) + '<p>Highlights use the Accent colour under Brand.</p>';
      }
      if (l.type === 'doodle') h += sel('kind', 'Doodle', E.DOODLES, l.kind) + (l.kind === 'confetti' ? '' : sw('color', 'Colour', l.color) + rng('thick', 'Line', l.thick, .2, 3, .05));
      const anims = l.type === 'text' ? Object.fromEntries(Object.entries(E.ANIMS).filter(([k]) => k !== 'draw')) : Object.fromEntries(['none', 'fade', 'rise', 'pop', 'slam', 'spin', 'wipe', ...(l.type === 'doodle' ? ['draw'] : [])].map(k => [k, E.ANIMS[k]]));
      h += `<hr><div class="two">${sel('in', 'Enters with', anims, l.in)}${sel('out', 'Leaves with', { none: 'Nothing', fade: 'Fade', rise: 'Rise' }, l.out)}</div><div class="two">${rng('start', 'Appears at', a, 0, Math.max(.1, max - .1), .05, 's')}${rng('end', 'Gone at', b, .1, max, .05, 's')}</div><div class="two">${rng('opacity', 'Opacity', l.opacity, 0, 1, .02, '%')}${rng('rot', 'Tilt', l.rot, -45, 45, 1, '°')}</div>${sel('loop', 'Keeps moving', E.LOOPS, l.loop)}<hr><div class="row">${btn('up', 'Forward')}${btn('down', 'Back')}</div><div class="row">${btn('dup', 'Duplicate')}${btn('del', 'Delete')}</div>`;
    }
  }
  if (tab === 'scene') h = rng('dur', 'Length', s.dur, .3, Math.max(12, s.dur), .1, 's') + sel('transition', 'Arrives with', E.TRANSITIONS, s.transition) + sw('scenebg', 'Background', s.bg) + `<hr><div class="row">${btn('left', 'Move earlier')}${btn('right', 'Move later')}</div><div class="row">${btn('sdup', 'Duplicate')}${btn('sdel', 'Delete scene')}</div>`;
  if (tab === 'brand') h = `<div class="f"><span class="lab">Pace<output>${E.duration(P).toFixed(1)}s, ${P.scenes.length} ${P.scenes.length === 1 ? 'cut' : 'cuts'}</output></span><div class="row">${btn('slower', 'Slower')}${btn('faster', 'Faster')}</div></div><hr><div class="f"><span class="lab">Colours used across the video</span><div class="pal">${[['bg', 'Back'], ['ink', 'Text'], ['accent', 'Accent'], ['alt', 'Second']].map(([k, n]) => `<label><b style="background:${P.colors[k]}"></b>${n}<input type="color" data-p="${k}" value="${P.colors[k]}" aria-label="${n} colour"></label>`).join('')}</div></div><div class="sets">${PALETTES.map((p, i) => `<button data-set="${i}" aria-label="Colour set ${i + 1}">${p.map(c => `<i style="background:${c}"></i>`).join('')}</button>`).join('')}</div>` +
    `<div class="two">${sel('fdisplay', 'Headline font', Object.fromEntries(E.FONTS.map(f => [f, f])), P.fonts.display)}${sel('fbody', 'Body font', Object.fromEntries(E.FONTS.map(f => [f, f])), P.fonts.body)}</div><hr>` +
    (P.music ? `<div class="f"><span class="lab">Music</span><p>${esc(P.music.name)}</p></div>${rng('volume', 'Volume', P.music.volume, 0, 1, .02, '%')}<div class="row">${btn('music', 'Replace')}${btn('nomusic', 'Remove')}</div>` : `<div class="f"><span class="lab">Music</span><p>Add a track you have the rights to use. It is cut to length and faded out.</p></div><div class="row">${btn('music', 'Add music')}</div>`) +
    `<hr><div class="f"><span class="lab">Project file</span><p>One JSON file with your photos, clips and music inside.</p></div><div class="row">${btn('save', 'Save project')}${btn('open', 'Open project')}</div>`;
  $('panel').innerHTML = h;
}
function setField(id, v) { const f = $('f-' + id), o = $('o-' + id); if (f) f.value = v; if (o) o.textContent = show(v, f.dataset.u); }

$('panel').addEventListener('input', e => {
  const el = e.target, d = el.dataset, f = d.f;
  if (d.p) { change(() => { P.colors[d.p] = el.value; }, 'pal' + d.p); el.parentElement.querySelector('b').style.background = el.value; return; }
  if (d.c) return setColor(d.c, el.value, true);
  if (!f) return;
  let v = el.type === 'range' ? +el.value : el.value;
  if ($('o-' + f)) $('o-' + f).textContent = show(v, d.u);
  if (f === 'dur') { change(() => { scene().dur = v; }, 'dur'); sizes(); tracks(); return; }
  if (f === 'transition') { change(() => { scene().transition = v; }); if (si) { t = E.sceneStart(P, si) - 0.3; const stop = si, end = E.sceneStart(P, si) + 1; playing = true; previewUntil(end, stop); } return; }
  if (f === 'fdisplay' || f === 'fbody') { change(() => { P.fonts[f.slice(1)] = v; }); loadFonts(P); return; }
  if (f === 'volume') { change(() => { P.music.volume = v; }, 'vol'); return; }
  const l = layer(); if (!l) return;
  change(() => {
    if (f === 'size') geo(l).size = v;
    else if (f === 'weight') l.weight = +v;
    else if (f === 'start') l.start = Math.min(v, E.layerWindow(l, scene())[1] - 0.1);
    else if (f === 'end') l.end = v >= scene().dur - 0.01 ? null : Math.max(v, (l.start || 0) + 0.1);
    else l[f] = v;
  }, f + l.id);
  if (f === 'font' || f === 'weight') loadFonts(P);
  if (f === 'text' || f === 'start' || f === 'end') tracks();
  if (f === 'rot') place();
  if (f === 'frame' || f === 'shape' || f === 'kind') panel();
  if (f === 'in') { const from = E.sceneStart(P, si); t = from + (l.start || 0); playing = true; previewUntil(from + Math.min(scene().dur - 0.02, (l.start || 0) + 1.8), si); }
});
// Plays a short stretch so a new animation or transition can be seen, then stops there.
let previewTimer;
function previewUntil(end, index) {
  const keep = lid; clearInterval(previewTimer);
  previewTimer = setInterval(() => { if (!playing || t >= end) { clearInterval(previewTimer); if (playing) { t = end; si = index; lid = keep; if (keep) tab = 'layer'; setPlaying(false); markScene(); tracks(); panel(); place(); } } }, 30);
}
function sizes() { const k = scale(); document.querySelectorAll('.sc').forEach((b, i) => { b.style.width = P.scenes[i].dur * k + 'px'; b.querySelector('span').textContent = P.scenes[i].dur.toFixed(1) + 's'; }); }
function setColor(id, v, live) {
  change(() => { if (id === 'scenebg') scene().bg = v; else layer()[id] = v; }, live ? 'color' + id : '');
  if (!live) panel();
}
$('panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const { c, v, a, set } = b.dataset, s = scene(), l = layer();
  if (c) return setColor(c, v);
  if (set) { const p = PALETTES[+set]; change(() => { P.colors = { bg: p[0], ink: p[1], accent: p[2], alt: p[3] }; }); return panel(); }
  const move = (list, i, d) => { const j = i + d; if (j < 0 || j >= list.length) return false; change(() => { [list[i], list[j]] = [list[j], list[i]]; }); return true; };
  if (a === 'slower' || a === 'faster') {
    const k = a === 'faster' ? 0.85 : 1 / 0.85, at = t / E.duration(P);
    change(() => P.scenes.forEach(x => { const d = E.clamp(x.dur * k, 0.3, 120), r = d / x.dur; x.dur = d; x.layers.forEach(y => { y.start = (y.start || 0) * r; if (y.end != null) y.end *= r; }); }));
    t = at * E.duration(P); strip(); tracks(); return panel();
  }
  if (a === 'replace') pickFile('image/*,video/*', async f => { const id = await takeMedia(f); if (id) { change(() => { l.asset = id; l.zoom = 1; l.fx = l.fy = 0.5; l.trim = 0; }); panel(); tracks(); } });
  if (a === 'up' || a === 'down') { move(s.layers, s.layers.indexOf(l), a === 'up' ? 1 : -1); tracks(); }
  if (a === 'dup') { const n = copy(l); n.id = E.uid(); n.x += .03; n.y += .03; if (n.tall) { n.tall.x += .03; n.tall.y += .03; } addLayer(n); }
  if (a === 'del') removeLayer();
  if (a === 'left' || a === 'right') { const d = a === 'left' ? -1 : 1; if (move(P.scenes, si, d)) { strip(); pickScene(si + d); } }
  if (a === 'sdup') { const n = copy(s); n.id = E.uid(); n.layers.forEach(x => { x.id = E.uid(); }); addScene(n); }
  if (a === 'sdel') { if (P.scenes.length < 2) return toast('A video needs at least one scene.'); change(() => P.scenes.splice(si, 1)); strip(); pickScene(Math.min(si, P.scenes.length - 1)); }
  if (a === 'music') pickFile('audio/*', async f => { const id = 'file:' + E.uid(); await putFile(id, f); change(() => { P.music = { asset: id, name: f.name, volume: 0.8 }; }); panel(); });
  if (a === 'nomusic') { change(() => { P.music = null; }); panel(); }
  if (a === 'save') saveFile();
  if (a === 'open') pickFile('.json,application/json', openFile);
});
function removeLayer() { if (!layer()) return; change(() => { scene().layers = scene().layers.filter(x => x.id !== lid); }); lid = null; tab = 'scene'; panel(); tracks(); place(); }
document.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { tab = b.dataset.tab; panel(); }; });

/* ---------- Files ---------- */
const hosted = !!window.claude?.use;
async function save(filename, blob) {
  if (hosted) {
    const d = await window.claude.use('downloads');
    if (!d) return toast('Files cannot be saved from this view. Open the page in a browser.');
    try { await d.save({ filename, data: blob }); } catch (e) { if (e.code !== 'declined') toast(e.code === 'host_unavailable' ? 'This app cannot save files. Open the page in a browser.' : 'The file could not be saved. Try again.'); }
    return;
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: filename });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const fileName = ext => (P.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'launch-video') + ext;
async function saveFile() {
  const files = {}, ids = new Set([...P.scenes.flatMap(s => s.layers.map(l => l.asset)), P.music?.asset].filter(x => x?.startsWith('file:')));
  for (const id of ids) {
    const b = await getFile(id);
    if (b) files[id] = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
  }
  save(fileName('.json'), new Blob([JSON.stringify({ ...P, files }, null, 1)], { type: 'application/json' }));
}
async function openFile(f) {
  try {
    const raw = JSON.parse(await f.text()), next = E.normalize(raw);
    const swap = {};
    for (const [id, url] of Object.entries(raw.files || {})) {
      const m = /^data:((?:image|video|audio)\/[\w.+-]+)(?:;[^,]*)?;base64,/.exec(url); if (!m) continue;
      const bin = atob(url.slice(m[0].length)), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      swap[id] = 'file:' + E.uid(); await putFile(swap[id], new Blob([bytes], { type: m[1] }));
    }
    next.scenes.forEach(s => s.layers.forEach(l => { if (swap[l.asset]) l.asset = swap[l.asset]; }));
    if (next.music && swap[next.music.asset]) next.music.asset = swap[next.music.asset];
    start(next, 'Project opened. Undo brings back the last one.');
  } catch { toast('That file is not a LaunchMe project.'); }
}

/* ---------- Export ---------- */
let exporting = null, result = null;
const exView = s => { for (const k of ['form', 'run', 'done']) $('ex-' + k).hidden = k !== s; $('ex-go').hidden = s === 'run'; $('ex-close').textContent = s === 'run' ? 'Cancel' : 'Close'; $('ex-go').textContent = s === 'done' ? 'Save video' : 'Export'; };
$('export').onclick = () => {
  setPlaying(false); result = null; exView('form');
  $('ex-size').innerHTML = [1080, 720].map(s => { const [w, h] = E.size(P, s); return `<option value="${s}">${w} × ${h}</option>`; }).join('');
  $('ex-go').disabled = !canExport();
  $('exporter').showModal();
  if (!canExport()) toast('This browser cannot encode video. Use a current Chrome, Edge, Safari or Firefox.');
};
$('ex-go').onclick = async () => {
  if (result) return save(fileName('.mp4'), result.blob);
  exporting = new AbortController(); exView('run'); $('ex-bar').value = 0; $('ex-text').textContent = 'Loading fonts and media';
  const began = Date.now();
  try {
    result = await exportVideo(copy(P), { short: +$('ex-size').value, fps: +$('ex-fps').value, signal: exporting.signal, onProgress: p => {
      $('ex-bar').value = p;
      const left = p > .05 ? Math.ceil((Date.now() - began) / 1000 * (1 / p - 1)) : 0;
      $('ex-text').textContent = `${Math.round(p * 100)}%${left > 1 ? `, about ${left} seconds left` : ''}`;
    } });
    $('ex-video').src = URL.createObjectURL(result.blob);
    $('ex-note').textContent = [`${result.width} × ${result.height}, ${result.seconds.toFixed(1)} seconds, ${(result.blob.size / 1e6).toFixed(1)} MB.`, ...result.notes].join(' ');
    exView('done');
  } catch (e) { result = null; exView('form'); if (e.name !== 'AbortError') toast(e.message || 'The export failed. Try 720p.'); }
  exporting = null; dirty = true;
};
$('ex-close').onclick = () => { if (exporting) exporting.abort(); else $('exporter').close(); };
$('exporter').addEventListener('cancel', e => { if (exporting) { e.preventDefault(); exporting.abort(); } });
$('exporter').addEventListener('close', () => { const v = $('ex-video'); v.pause(); if (v.src) { URL.revokeObjectURL(v.src); v.removeAttribute('src'); v.load(); } });

/* ---------- Bar and keys ---------- */
$('undo').onclick = undo; $('redo').onclick = redo;
$('play').onclick = () => setPlaying(!playing);
$('name').oninput = () => change(() => { P.name = $('name').value; }, 'name');
$('ratio').innerHTML = opts({ '16:9': '16:9', '1:1': '1:1', '4:5': '4:5', '9:16': '9:16' });
$('ratio').onchange = () => { change(() => { P.ratio = $('ratio').value; }); refresh(); };
addEventListener('keydown', e => {
  if ($('editor').hidden || $('exporter').open) return;
  const typing = /^(TEXTAREA|SELECT)$/.test(e.target.tagName) || (e.target.tagName === 'INPUT' && e.target.type !== 'range');
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); return e.shiftKey ? redo() : undo(); }
  if (typing || e.metaKey || e.ctrlKey) return;
  if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setPlaying(!playing); }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeLayer(); }
  if (e.key === 'Escape') { lid = null; tab = 'scene'; panel(); tracks(); place(); }
  if (e.key.startsWith('Arrow') && e.target.type !== 'range') {
    const l = layer(), n = e.shiftKey ? .02 : .004, dx = { ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0, dy = { ArrowUp: -1, ArrowDown: 1 }[e.key] || 0;
    if (l) { e.preventDefault(); change(() => { const g = geo(l); g.x += dx * n; g.y += dy * n; }, 'nudge'); place(); } else if (dx) { seek(t + dx / 30); followScene(); }
  }
});
function refresh() { $('name').value = P.name; $('ratio').value = P.ratio; fitStage(); strip(); tracks(); panel(); place(); $('undo').disabled = !past.length; $('redo').disabled = !future.length; }

/* ---------- Pages ---------- */
const PAGES = ['home', 'templates', 'how', 'source'];
const page = () => (location.hash === '#editor' ? 'editor' : PAGES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home');
const LOOK = TEMPLATES.find(x => x.id === 'look-up');
const demo = E.normalize(LOOK);
const cards = TEMPLATES.map(x => ({ x, p: E.normalize(x), seen: false, at: x.poster }));
const open = x => start(x, P ? 'New project started. Undo brings back the last one.' : '');
let now0 = 0, homeStale = true, stackI = 0, clock = 2.6;

$('grid').innerHTML = TEMPLATES.map((x, i) => {
  const [w, h] = E.size(x, 270);
  return `<button class="glass" data-i="${i}"><span class="pic" style="background:${x.colors.ink}"><canvas width="${w}" height="${h}"></canvas></span><span class="txt"><b>${esc(x.name)}<small>${E.duration(x).toFixed(1)}s, ${x.scenes.length} cuts</small></b><span>${esc(x.about)}</span></span></button>`;
}).join('');
cards.forEach((c, i) => { c.el = $('grid').children[i]; c.cv = c.el.querySelector('canvas'); });
const seen = new IntersectionObserver(es => es.forEach(e => { cards[+e.target.dataset.i].seen = e.isIntersecting; }), { threshold: .2 });
cards.forEach(c => seen.observe(c.el));
$('grid').onclick = e => { const b = e.target.closest('button'); if (b) open(TEMPLATES[+b.dataset.i]); };
$('chips').innerHTML = ['All', ...new Set(TEMPLATES.map(x => x.kind))].map((k, i) => `<button data-k="${k}" aria-pressed="${!i}">${k}</button>`).join('');
$('chips').onclick = e => {
  const k = e.target.dataset.k; if (!k) return;
  for (const b of $('chips').children) b.setAttribute('aria-pressed', b === e.target);
  cards.forEach(c => { c.el.hidden = k !== 'All' && c.x.kind !== k; });
};
document.querySelectorAll('[data-open]').forEach(b => { b.onclick = () => open(TEMPLATES.find(x => x.id === b.dataset.open)); });

function personalise() {
  const name = $('try-name').value.trim() || 'Your name', src = E.normalize(LOOK);
  demo.scenes.forEach((s, i) => s.layers.forEach((l, j) => { if (l.text) l.text = src.scenes[i].layers[j].text.replaceAll('LAUNCHME', name.toUpperCase()); }));
  demo.name = name + ' launch'; homeStale = true;
}
$('try-name').oninput = () => { personalise(); clock = E.sceneStart(demo, 3) + (calm ? 1.6 : .5); };
$('try-name').onkeydown = e => { if (e.key === 'Enter') $('try-go').click(); };
$('try-go').onclick = () => open(demo);

function showStack() {
  const { x } = cards[stackI];
  $('st-name').textContent = x.name; $('st-meta').textContent = `${E.duration(x).toFixed(1)} seconds, ${x.scenes.length} cuts`;
}
$('stack').onclick = () => open(cards[stackI].x);
const stackCanvas = $('stack').querySelector('canvas');
// Paints a project into a canvas of any shape, cropping to fill.
const scratch = document.createElement('canvas');
function cover(cv, p, t) {
  const [w, h] = E.size(p, 270), k = Math.max(cv.width / w, cv.height / h);
  if (scratch.width !== w || scratch.height !== h) { scratch.width = w; scratch.height = h; }
  paint(scratch, p, t);
  cv.getContext('2d').drawImage(scratch, (cv.width - w * k) / 2, (cv.height - h * k) / 2, w * k, h * k);
}
const how = E.normalize(LOOK), SETS = [0, 2, 3, 5, 7].map(i => PALETTES[i]);
const howWords = ['YOUR NAME', 'YOUR DATE', 'YOUR IDEA', 'YOUR LINK'];
let spin = 0;

function homeFrame(now) {
  if (now - now0 < 30) return;
  const dt = Math.min(.1, (now - now0) / 1000); now0 = now;
  if (calm && !homeStale) return;
  if (!calm) { clock = (clock + dt) % E.duration(demo); spin += dt; }
  const at = page();
  if (at === 'home') {
    paint($('hero'), demo, clock);
    const i = Math.floor(spin / 4) % cards.length;
    if (i !== stackI) { stackI = i; showStack(); }
    const c = cards[stackI];
    cover(stackCanvas, c.p, calm ? c.x.poster : (c.x.poster + spin % 4) % E.duration(c.p));
  }
  if (at === 'templates') for (const c of cards) {
    if (c.el.hidden || (!homeStale && !c.seen)) continue;
    if (!calm && c.seen) c.at = (c.at + dt) % E.duration(c.p);
    paint(c.cv, c.p, c.at);
  }
  if (at === 'how') {
    const n = Math.floor(spin / .9), c = cards[(n * 5 + 1) % cards.length];
    cover($('how1'), c.p, c.x.poster + (calm ? 0 : (spin % .9) * .5));
    const m = Math.floor(spin / 1.1), pal = SETS[m % SETS.length];
    how.colors = { bg: pal[0], ink: pal[1], accent: pal[2], alt: pal[3] };
    how.scenes[6].bg = 'bg'; how.scenes[6].layers[0].text = howWords[m % howWords.length];
    E.drawScene($('how2').getContext('2d'), 640, 360, how, how.scenes[6], calm ? .5 : spin % 1.1, media);
    const d = E.duration(demo), q = calm ? .7 : (spin % (d + 1)) / d;
    paint($('how3'), demo, Math.min(q, .999) * d); $('how-bar').style.width = `calc((100% - 28px) * ${Math.min(1, q)})`;
  }
  homeStale = false;
}

// The doodles lean a little towards the pointer.
if (!calm) addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || $('site').hidden) return;
  document.body.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3)); document.body.style.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3));
});

/* ---------- Start ---------- */
let askedCards = false;
function route() {
  const at = page(), ed = at === 'editor', was = !$('editor').hidden;
  if (ed && !P) P = E.normalize(BLANK);
  document.body.dataset.page = at;
  $('site').hidden = ed; $('editor').hidden = !ed;
  for (const p of PAGES) $('p-' + p).hidden = p !== at;
  document.querySelectorAll('.dock a').forEach(a => (a.hash === '#' + at ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  scrollTo(0, 0);
  if (ed) { loadFonts(P); loadAll(P); if (!lid && !was) { tab = 'scene'; t ||= P.scenes[0].dur * .75; } refresh(); return; }
  if (was) setPlaying(false);
  homeStale = true;
  if (!askedCards) { askedCards = true; cards.forEach(c => { loadFonts(c.p); loadAll(c.p); }); }
}
addEventListener('hashchange', route);
new ResizeObserver(() => { fitStage(); if (P && !$('editor').hidden) { sizes(); dirty = true; } }).observe($('stage'));
loadFonts(demo); loadAll(demo); personalise(); showStack(); route();
requestAnimationFrame(loop);
