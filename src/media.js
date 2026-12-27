// Loads pictures and clips, and hands the renderer whatever is ready.
import { getFile } from './store.js';
import { draw, sceneStart, layerWindow, isTall, layout } from './engine.js';

const items = new Map();
let onReady = () => {};
export const whenMediaLoads = fn => { onReady = fn; };

// Only the bundled pictures and the person's own uploads are ever loaded.
async function urlOf(id) {
  if (/^media\/[\w.-]+$/.test(id)) return { url: id, video: false };
  if (!id.startsWith('file:')) return null;
  const blob = await getFile(id);
  return blob && { url: URL.createObjectURL(blob), video: blob.type.startsWith('video/') };
}

export function load(id) {
  if (!id) return Promise.resolve(null);
  if (items.has(id)) return items.get(id).loading;
  const item = { el: null, video: false };
  items.set(id, item);
  item.loading = (async () => {
    const src = await urlOf(id);
    if (!src) return null;
    if (src.video) {
      const v = document.createElement('video');
      Object.assign(v, { muted: true, playsInline: true, loop: true, preload: 'auto', src: src.url });
      await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('This browser cannot play that clip.')); setTimeout(ok, 8000); v.load(); });
      item.video = true;
      item.el = v;
    } else {
      const im = new Image();
      im.src = src.url;
      await im.decode();
      item.el = im;
    }
    onReady();
    return item.el;
  })();
  item.loading.catch(() => {});
  return item.loading;
}

export const media = id => { const i = items.get(id); if (!i) { if (id) load(id); return null; } return i.el; };
export const isVideo = id => !!items.get(id)?.video;

export async function loadAll(project) {
  const ids = new Set(project.scenes.flatMap(s => s.layers.map(l => l.asset)).filter(Boolean));
  await Promise.allSettled([...ids].map(load));
}

// Which clips are on screen at t, and which second of each should show.
function* clips(project, t) {
  const tall = isTall(project);
  for (let i = 0; i < project.scenes.length; i++) {
    const s = project.scenes[i], from = sceneStart(project, i);
    if (t < from || t >= from + s.dur) continue;
    for (const raw of s.layers) {
      if (raw.type !== 'media' || !isVideo(raw.asset)) continue;
      const [a, b] = layerWindow(layout(raw, tall), s), local = t - from;
      if (local < a || local > b) continue;
      const v = items.get(raw.asset).el;
      yield [v, ((raw.trim || 0) + local - a) % (v.duration || 1e9)];
    }
  }
}

export function syncClips(project, t, playing) {
  const live = new Set();
  for (const [v, want] of clips(project, t)) {
    live.add(v);
    if (Math.abs(v.currentTime - want) > (playing ? 0.25 : 0.02)) v.currentTime = want;
    if (playing && v.paused) v.play().catch(() => {});
    if (!playing && !v.paused) v.pause();
    if (!playing) v.onseeked = onReady;
  }
  for (const i of items.values()) if (i.video && i.el && !live.has(i.el) && !i.el.paused) i.el.pause();
}

export async function seekClips(project, t) {
  await Promise.all([...clips(project, t)].map(([v, want]) => {
    v.pause();
    if (Math.abs(v.currentTime - want) < 0.004) return null;
    return new Promise(done => {
      const end = () => { clearTimeout(timer); v.removeEventListener('seeked', end); done(); };
      const timer = setTimeout(end, 3000);
      v.addEventListener('seeked', end);
      v.currentTime = want;
    });
  }));
}

const asked = new Map();
export function loadFonts(project) {
  const names = new Set([project.fonts.display, project.fonts.body, 'JetBrains Mono', ...project.scenes.flatMap(s => s.layers.map(l => l.font))].filter(f => f && !['display', 'body', 'mono'].includes(f)));
  const weights = new Set([700, ...project.scenes.flatMap(s => s.layers.filter(l => l.type === 'text').map(l => l.weight || 700))]);
  return Promise.allSettled([...names].flatMap(f => [...weights].map(w => {
    const k = `${w} 40px "${f}"`;
    if (!asked.has(k)) asked.set(k, document.fonts.load(k).then(r => { onReady(); return r; }));
    return asked.get(k);
  })));
}

export function paint(canvas, project, t) {
  draw(canvas.getContext('2d'), canvas.width, canvas.height, project, t, media);
}
