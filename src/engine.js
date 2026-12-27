// The renderer. draw(ctx, W, H, project, t, media) paints one frame.
// It is a pure function of its arguments, so the preview, the thumbnails
// and the exported file always match. No DOM access except the canvas.

export const RATIOS = { '16:9': [16, 9], '1:1': [1, 1], '4:5': [4, 5], '9:16': [9, 16] };
export const FONTS = ['Inter Tight', 'Figtree', 'Anton', 'Archivo', 'Space Grotesk', 'Instrument Serif', 'Syne', 'Playfair Display', 'JetBrains Mono'];
export const ANIMS = { none: 'None', fade: 'Fade', rise: 'Rise', blur: 'Blur in', echo: 'Echo', slam: 'Slam in', letters: 'Letter by letter', words: 'Word by word', lines: 'Line reveal', type: 'Typewriter', pop: 'Pop', wipe: 'Wipe', spin: 'Spin in', draw: 'Draw on', count: 'Count up' };
export const TRANSITIONS = { cut: 'Cut', fade: 'Fade', push: 'Push', wipe: 'Wipe', iris: 'Iris', rise: 'Rise over', zoom: 'Zoom through', whip: 'Whip', flash: 'Flash' };
export const MOTIONS = { none: 'Still', in: 'Slow push in', out: 'Slow pull out', left: 'Pan left', right: 'Pan right', up: 'Pan up' };
export const FRAMES = { none: 'No frame', browser: 'Browser window', phone: 'Phone', laptop: 'Laptop' };
export const LOOPS = { none: 'Stay still', wiggle: 'Wiggle', float: 'Float', turn: 'Turn' };
export const UI = { prompt: 'Prompt bar', chat: 'Chat', card: 'Number card', chart: 'Growth chart', bars: 'Benchmark bars', steps: 'Checklist', chip: 'Chip', pills: 'Moving pills', cursor: 'Mouse pointer', orb: 'Orb', grid: 'Grid lines' };
export const DOODLES = { loops: 'Loops', zigzag: 'Zigzag', underline: 'Underline', ring: 'Ring', spark: 'Spark', arrow: 'Arrow', scales: 'Scales', confetti: 'Confetti' };
export const ICONS = { play: 'Play', bolt: 'Bolt', star: 'Star', heart: 'Heart', tick: 'Tick', plus: 'Plus' };
const TRANS_TIME = 0.32, ENTER = 0.38;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = p => 1 - (1 - p) ** 4;
const easeInOut = p => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
const back = p => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;

export const uid = () => Math.random().toString(36).slice(2, 9);

export function size(project, short = 1080) {
  const [a, b] = RATIOS[project.ratio] || RATIOS['16:9'];
  const k = short / Math.min(a, b);
  return [Math.round((a * k) / 2) * 2, Math.round((b * k) / 2) * 2];
}

export const duration = project => project.scenes.reduce((s, x) => s + x.dur, 0);

export function sceneAt(project, t) {
  let start = 0;
  const last = project.scenes.length - 1;
  for (let i = 0; i <= last; i++) {
    const d = project.scenes[i].dur;
    if (t < start + d || i === last) return { index: i, start, local: clamp(t - start, 0, d) };
    start += d;
  }
  return { index: -1, start: 0, local: 0 };
}

export const sceneStart = (project, index) => project.scenes.slice(0, index).reduce((s, x) => s + x.dur, 0);

// A layer keeps a second layout, `tall`, used when the video is taller than wide.
export const isTall = project => { const [a, b] = RATIOS[project.ratio] || [16, 9]; return b > a; };
export const layout = (layer, tall) => (tall && layer.tall ? { ...layer, ...layer.tall } : layer);

export const color = (project, c) => project.colors[c] || c || '#000';

export function layerWindow(layer, scene) {
  const start = clamp(layer.start || 0, 0, scene.dur);
  const end = layer.end == null ? scene.dur : clamp(layer.end, start, scene.dur);
  return [start, end];
}

function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export const family = (project, f) =>
  f === 'body' ? project.fonts.body : f === 'mono' ? 'JetBrains Mono' : !f || f === 'display' ? project.fonts.display : f;

// Wraps text to the box, shrinking it until it fits.
export function fitText(ctx, text, w, h, px, lh, setFont) {
  for (let i = 0; ; i++) {
    setFont(px);
    const lines = [];
    let widest = 0;
    for (const para of String(text).split('\n')) {
      let line = '';
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const next = line ? line + ' ' + word : word;
        if (line && ctx.measureText(next).width > w) { lines.push(line); line = word; } else line = next;
        widest = Math.max(widest, ctx.measureText(word).width);
      }
      lines.push(line);
    }
    if (i > 40 || px < 6 || (widest <= w && lines.length * px * lh <= h * 1.02)) return { lines, px };
    px *= 0.94;
  }
}

function drawText(ctx, project, L, box, p, age) {
  const { x, y, w, h, u } = box;
  const lh = L.lh || 1.08;
  const fam = family(project, L.font);
  const mono = fam === 'JetBrains Mono';
  const setFont = px => {
    ctx.font = `${L.weight || 700} ${px}px "${fam}", system-ui, sans-serif`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${(mono || fam === 'Anton' ? 0 : -0.025) * px}px`;
  };
  let text = L.text || '';
  const fit = fitText(ctx, text, w, h, (L.size || 6) * u, lh, setFont);
  if (L.in === 'count') {
    text = text.replace(/\d[\d,]*/, n => {
      const v = Math.round(+n.replace(/,/g, '') * easeOut(p));
      return n.includes(',') ? v.toLocaleString('en-US') : String(v);
    });
    fit.lines = fitText(ctx, text, w, h, fit.px, lh, setFont).lines;
  }
  setFont(fit.px);
  const { lines, px } = fit;
  const step = px * lh;
  const total = lines.length * step;
  const top = y + (L.valign === 'top' ? 0 : L.valign === 'bottom' ? h - total : (h - total) / 2);
  ctx.fillStyle = color(project, L.color || 'ink');
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  const count = text.split(/\s+/).filter(Boolean).length;
  let n = 0, typed = L.in === 'type' ? Math.floor(age * (L.speed || 28)) : Infinity;
  const all = text.length;
  lines.forEach((line, i) => {
    const lw = ctx.measureText(line).width;
    const lx = L.align === 'center' ? x + (w - lw) / 2 : L.align === 'right' ? x + w - lw : x;
    const ly = top + i * step + step / 2 + px * 0.35;
    if (L.in === 'type') {
      const part = line.slice(0, Math.max(0, typed));
      ctx.fillText(part, lx, ly);
      const here = typed >= 0 && (typed < line.length || i === lines.length - 1);
      if (here && (typed < all || age % 1 < 0.55)) ctx.fillRect(lx + ctx.measureText(part).width + px * 0.08, ly - px * 0.76, px * 0.5, px * 0.94);
      typed -= line.length + 1;
    } else if (L.in === 'words') {
      let done = '';
      for (const word of line.split(' ')) {
        const delay = Math.min(0.065, 0.6 / Math.max(1, count)) * n++;
        const q = easeOut(clamp((age - delay) / 0.32));
        ctx.save();
        ctx.globalAlpha *= clamp(q * 1.6);
        ctx.fillText(word, lx + ctx.measureText(done).width, ly + (1 - q) * px * 0.55);
        ctx.restore();
        done += word + ' ';
      }
    } else if (L.in === 'blur') {
      const cw = Math.max(1, line.length);
      for (let c = 0; c < line.length; c++) {
        const q = easeOut(clamp((age - (0.45 * (c + i * cw)) / Math.max(12, all)) / 0.45));
        if (q <= 0 || line[c] === ' ') continue;
        ctx.save();
        ctx.globalAlpha *= q;
        if (q < 0.98 && 'filter' in ctx) ctx.filter = `blur(${((1 - q) * px * 0.16).toFixed(2)}px)`;
        ctx.fillText(line[c], lx + ctx.measureText(line.slice(0, c)).width - (1 - q) * px * 0.12, ly);
        ctx.restore();
      }
    } else if (L.in === 'echo') {
      const a = ctx.globalAlpha, q = easeOut(clamp(age / 0.5));
      for (let k = 3; k; k--) for (const d of [-1, 1]) { ctx.globalAlpha = a * (0.36 - 0.1 * k) * q; ctx.fillText(line, lx, ly + d * k * total * 0.86 * q); }
      ctx.globalAlpha = a; ctx.fillText(line, lx, ly);
    } else if (L.in === 'letters') {
      for (let c = 0; c < line.length; c++) {
        const q = clamp((age - Math.min(0.035, 0.5 / all) * n++) / 0.28);
        if (q <= 0 || line[c] === ' ') continue;
        const cw = ctx.measureText(line[c]).width, s = Math.max(0.01, back(q));
        ctx.save();
        ctx.translate(lx + ctx.measureText(line.slice(0, c)).width + cw / 2, ly - px * 0.35);
        ctx.rotate((1 - q) * (c % 2 ? 0.5 : -0.5));
        ctx.scale(s, s);
        ctx.fillText(line[c], -cw / 2, px * 0.35);
        ctx.restore();
      }
    } else if (L.in === 'lines') {
      const q = easeOut(clamp((age - i * 0.07) / 0.42));
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - w, ly - px * 0.95, w * 3, px * 1.24);
      ctx.clip();
      ctx.fillText(line, lx, ly + (1 - q) * px * 1.25);
      ctx.restore();
    } else ctx.fillText(line, lx, ly);
  });
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

// Hand-drawn marks, as strokes of points in a 0..1 box.
const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const ink = {
  loops: () => [line(90, p => [0.08 + p * 0.72 + 0.12 * Math.sin(p * 21), 0.42 + p * 0.2 - 0.32 * Math.cos(p * 21)])],
  zigzag: () => [line(6, p => [0.03 + p * 0.94, Math.round(p * 6) % 2 ? 0.15 : 0.85])],
  underline: () => [line(30, p => [0.02 + p * 0.95, 0.35 - 0.2 * Math.sin(p * 3)]), line(30, p => [0.9 - p * 0.72, 0.62 + 0.18 * Math.sin(p * 4)])],
  ring: () => [line(80, p => [0.5 + (0.44 + 0.04 * p) * Math.cos(p * 7.2 - 2), 0.5 + (0.47 - 0.07 * p) * Math.sin(p * 7.2 - 2)])],
  spark: () => Array.from({ length: 8 }, (_, i) => line(2, p => { const a = (i * Math.PI) / 4 + 0.2, r = 0.2 + p * (i % 2 ? 0.18 : 0.28); return [0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]; })),
  arrow: () => [line(40, p => [0.05 + p * 0.85, 0.2 + 0.62 * Math.sin(p * 2.4) * p + 0.1 * p]), [[0.66, 0.56], [0.9, 0.72], [0.84, 0.36]]],
  scales: () => [[0, 0], [1, 0], [2, 0], [0.5, 1], [1.5, 1], [1, 2]].map(([x, y]) => line(12, p => [(x + 0.12 + 0.76 * p) / 3, (y + 0.2 + 0.55 * Math.sin(p * Math.PI)) / 3])),
};
const glyph = {
  play: [[-0.3, -0.45], [0.5, 0], [-0.3, 0.45]],
  bolt: [[0.12, -0.6], [-0.38, 0.1], [-0.04, 0.1], [-0.12, 0.6], [0.38, -0.12], [0.04, -0.12]],
  star: Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.26 : 0.6, a = (i * Math.PI) / 5 - Math.PI / 2; return [r * Math.cos(a), r * Math.sin(a)]; }),
  heart: line(40, p => { const a = p * 2 * Math.PI; return [0.034 * 16 * Math.sin(a) ** 3, -0.034 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) - 0.05]; }),
  tick: [[-0.5, 0.02], [-0.33, -0.16], [-0.12, 0.05], [0.33, -0.42], [0.5, -0.24], [-0.12, 0.4]],
  plus: [[-0.13, -0.5], [0.13, -0.5], [0.13, -0.13], [0.5, -0.13], [0.5, 0.13], [0.13, 0.13], [0.13, 0.5], [-0.13, 0.5], [-0.13, 0.13], [-0.5, 0.13], [-0.5, -0.13], [-0.13, -0.13]],
};

function drawDoodle(ctx, project, L, box, p) {
  const { x, y, w, h, u } = box;
  ctx.strokeStyle = ctx.fillStyle = color(project, L.color || 'accent');
  if (L.kind === 'confetti') {
    const c = ['bg', 'accent', 'alt', 'ink'];
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, r = 0.5 * Math.sqrt((i + 0.6) / 16) * easeOut(p), s = (0.05 + 0.03 * (i % 3)) * Math.min(w, h);
      ctx.save();
      ctx.translate(x + w * (0.5 + r * Math.cos(a)), y + h * (0.5 + r * Math.sin(a)));
      ctx.rotate(a + p * 2);
      ctx.fillStyle = color(project, c[i % 4]);
      ctx.fillRect(-s / 2, -s / 2, s, i % 2 ? s : s * 0.45);
      ctx.restore();
    }
    return;
  }
  ctx.lineWidth = (L.thick || 0.7) * u;
  ctx.lineCap = ctx.lineJoin = 'round';
  const strokes = (ink[L.kind] || ink.loops)();
  strokes.forEach((pts, i) => {
    const q = clamp(p * strokes.length - i) * (pts.length - 1);
    if (q <= 0) return;
    ctx.beginPath();
    for (let k = 0; k <= Math.ceil(q); k++) {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(k, pts.length - 1)], f = k > q ? q - Math.floor(q) : 1;
      ctx.lineTo(x + w * (a[0] + (b[0] - a[0]) * f), y + h * (a[1] + (b[1] - a[1]) * f));
    }
    ctx.stroke();
  });
}

function drawSticker(ctx, project, L, box) {
  const { x, y, w, h, u } = box, r = h * 0.16, fold = h * 0.3, ink = color(project, L.ink || 'ink');
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 2 * u; ctx.shadowOffsetY = 0.8 * u;
  ctx.fillStyle = color(project, L.color || 'accent');
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.lineTo(x + w, y + h - fold); ctx.lineTo(x + w - fold, y + h);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,.22)';
  ctx.beginPath(); ctx.moveTo(x + w, y + h - fold); ctx.lineTo(x + w - fold, y + h); ctx.lineTo(x + w - fold * 0.9, y + h - fold * 0.9); ctx.closePath(); ctx.fill();
  // One line, sized to fill the sticker.
  const text = (L.text || '').replace(/\s+/g, ' '), fam = family(project, L.font), left = x + h * 0.42, room = w - h * 0.7;
  const font = px => { ctx.font = `700 ${px}px "${fam}", system-ui, sans-serif`; };
  font(100);
  const px = Math.min(h * 0.5, (room / Math.max(1, ctx.measureText(text).width)) * 100);
  font(px); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = ink;
  ctx.fillText(text, left + room / 2, y + h / 2 + px * 0.35);
  const b = h * 0.34;
  ctx.save(); ctx.translate(x + b * 0.5, y + b * 0.1);
  ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(0, 0, b, 0, 7); ctx.fill();
  ctx.fillStyle = color(project, L.color || 'accent'); ctx.beginPath();
  (glyph[L.icon] || glyph.play).forEach(([a, c]) => ctx.lineTo(a * b, c * b)); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// Interface pieces. `text` holds the content, one item per line.
const NUM = /-?\d[\d,]*(?:\.\d+)?/;
const counted = (s, k) => s.replace(NUM, n => {
  const d = (n.split('.')[1] || '').length;
  return (+n.replace(/,/g, '') * k).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: n.includes(',') });
});
function drawUI(ctx, project, L, box, age, local) {
  const { x, y, w, h, u } = box, lines = (L.text || '').split('\n').filter(s => s.trim());
  const face = color(project, L.color || 'alt'), ink = color(project, L.ink || 'ink'), hot = project.colors.accent;
  const onHot = (() => { const v = parseInt(hot.slice(1), 16) || 0; return ((v >> 16) * 299 + ((v >> 8) & 255) * 587 + (v & 255) * 114) / 1000 > 150 ? '#14181f' : '#ffffff'; })();
  const grow = (from, len = 0.6) => easeOut(clamp((age - from) / len));
  const type = (s, tx, ty, px, weight = 600, max = 1e9, align = 'left', fill = ink, f = 'body') => {
    const set = q => { ctx.font = `${weight} ${q}px "${family(project, f)}", system-ui, sans-serif`; };
    set(px); const m = ctx.measureText(s).width; if (m > max) { px *= max / m; set(px); }
    ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = fill; ctx.fillText(s, tx, ty + px * 0.35);
    return ctx.measureText(s).width;
  };
  const panel = (px, py, pw, ph, r, fill = face, lift = 1) => {
    ctx.save(); ctx.shadowColor = `rgba(10,20,40,${0.16 * lift})`; ctx.shadowBlur = 3.4 * u * lift; ctx.shadowOffsetY = 1.1 * u * lift;
    ctx.fillStyle = fill; rr(ctx, px, py, pw, ph, r); ctx.fill(); ctx.restore();
  };
  const a0 = ctx.globalAlpha, dim = k => { ctx.globalAlpha = a0 * k; };
  if (L.kind === 'grid') {
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1, 0.07 * u); dim(0.16);
    const s = 9 * u, off = (local * 1.6 * u) % s;
    ctx.beginPath(); ctx.save(); ctx.rect(x, y, w, h); ctx.clip(); ctx.beginPath();
    for (let i = x - s + off; i < x + w; i += s) { ctx.moveTo(i, y); ctx.lineTo(i, y + h); }
    for (let i = y; i < y + h; i += s) { ctx.moveTo(x, i); ctx.lineTo(x + w, i); }
    ctx.stroke(); ctx.restore();
  }
  if (L.kind === 'orb') {
    const r = Math.min(w, h) / 2, cx = x + w / 2, cy = y + h / 2, c = [hot, face, ink];
    ctx.save(); ctx.shadowColor = hot; ctx.shadowBlur = r * 0.5; ctx.fillStyle = hot; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
    c.forEach((k, i) => {
      const t = local * 1.5 + i * 2.1, gx = cx + Math.cos(t) * r * 0.55, gy = cy + Math.sin(t * 1.2) * r * 0.55, g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r * 1.15);
      g.addColorStop(0, k); g.addColorStop(1, k.length === 7 ? k + '00' : 'transparent'); ctx.fillStyle = g; dim(i === 2 ? 0.45 : 0.95); ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    });
    dim(0.8); const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.45, 0, cx - r * 0.35, cy - r * 0.45, r * 0.6);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#ffffff00'); ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r); ctx.restore();
  }
  if (L.kind === 'prompt') {
    const r = h / 2, s = h * 0.62;
    panel(x, y, w, h, r);
    ctx.save(); ctx.strokeStyle = hot; ctx.lineWidth = 0.35 * u; ctx.lineCap = 'round'; const loop = 2 * (w + h) - 1.7 * h;
    ctx.setLineDash([loop * 0.16, loop * 0.34]); ctx.lineDashOffset = -local * loop * 0.35; rr(ctx, x, y, w, h, r); ctx.stroke(); ctx.restore();
    const msg = lines.join(' ') || 'Ask anything', n = Math.floor(Math.max(0, age - 0.25) * 30), room = w - r * 1.1 - s - h * 0.5;
    ctx.font = `500 ${h * 0.34}px "${family(project, 'body')}", system-ui, sans-serif`;
    const px = h * 0.34 * Math.min(1, room / ctx.measureText(msg).width), tw = type(msg.slice(0, n), x + r * 0.95, y + h / 2, px, 500);
    if (n < msg.length || age % 1 < 0.5) { ctx.fillStyle = hot; ctx.fillRect(x + r * 0.95 + tw + px * 0.12, y + h / 2 - px * 0.55, px * 0.1, px * 1.1); }
    const cx = x + w - h / 2, k = n >= msg.length ? 1 - 0.14 * Math.sin(clamp((age - 0.25 - msg.length / 30) / 0.25) * Math.PI) : 1;
    ctx.fillStyle = hot; ctx.beginPath(); ctx.arc(cx, y + h / 2, (s / 2) * k, 0, 7); ctx.fill();
    ctx.strokeStyle = onHot; ctx.lineWidth = s * 0.09; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath();
    ctx.moveTo(cx, y + h / 2 + s * 0.2); ctx.lineTo(cx, y + h / 2 - s * 0.2); ctx.moveTo(cx - s * 0.17, y + h / 2 - s * 0.03); ctx.lineTo(cx, y + h / 2 - s * 0.2); ctx.lineTo(cx + s * 0.17, y + h / 2 - s * 0.03); ctx.stroke();
  }
  if (L.kind === 'chip') {
    panel(x, y, w, h, h / 2, face, 0.7);
    ctx.fillStyle = hot; ctx.beginPath(); ctx.arc(x + h * 0.55, y + h / 2, h * 0.13, 0, 7); ctx.fill();
    type(lines[0] || '', x + h * 0.4 + w / 2, y + h / 2, h * 0.42, 600, w - h * 1.5, 'center');
  }
  if (L.kind === 'card' || L.kind === 'chart') {
    const pad = Math.min(w, h) * 0.12, chart = L.kind === 'chart', big = h * (chart ? 0.2 : 0.34);
    panel(x, y, w, h, Math.min(w, h) * 0.1);
    type(lines[0] || '', x + pad, y + h * (chart ? 0.13 : 0.22), h * (chart ? 0.075 : 0.13), 600, w - 2 * pad);
    type(counted(lines[1] || '', grow(0.1, 0.8)), x + pad, y + h * (chart ? 0.32 : 0.54), big, 750, w - 2 * pad, 'left', ink, 'display');
    if (!chart) { dim(0.62); type(lines[2] || '', x + pad, y + h * 0.82, h * 0.11, 500, w - 2 * pad); dim(1); }
    else {
      const v = ((lines[2] || '').match(/[\d.]+/g) || [1, 2, 2, 4, 5, 9]).map(Number), top = Math.max(...v, 1), X = i => x + pad + ((w - 2 * pad) * i) / Math.max(1, v.length - 1), Y = n => y + h * 0.9 - (h * 0.42 * n) / top;
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, pad * 0.8 + (w - pad * 1.2) * grow(0.15, 0.9), h); ctx.clip();
      ctx.beginPath(); v.forEach((n, i) => ctx.lineTo(X(i), Y(n))); ctx.strokeStyle = hot; ctx.lineWidth = 0.55 * u; ctx.lineJoin = ctx.lineCap = 'round'; ctx.stroke();
      ctx.lineTo(X(v.length - 1), y + h * 0.9); ctx.lineTo(X(0), y + h * 0.9); ctx.closePath(); ctx.fillStyle = hot; dim(0.16); ctx.fill(); ctx.restore();
    }
  }
  if (L.kind === 'bars') {
    const rows = lines.map(s => { const star = s.startsWith('*'), t = s.replace(/^\*\s*/, ''), all = [...t.matchAll(/-?\d[\d,]*(?:\.\d+)?/g)], m = /\|/.test(t) ? null : all.at(-1), [n, v] = m ? [t.slice(0, m.index), t.slice(m.index)] : t.split('|'); return { star, name: n.trim(), value: (v || '').trim(), n: +(NUM.exec(v || '')?.[0] || 0).toString().replace(/,/g, '') }; });
    const top = Math.max(1, ...rows.map(r => r.n)), step = h / Math.max(1, rows.length), lab = w * 0.27;
    rows.forEach((r, i) => {
      const k = grow(0.1 + i * 0.1, 0.7), by = y + i * step + step * 0.28, bh = step * 0.44, px = Math.min(step * 0.32, 4 * u), bw = Math.max(2, (w - lab) * 0.76 * (r.n / top) * k);
      type(r.name, x, by + bh / 2, px, r.star ? 750 : 500, lab * 0.92);
      ctx.fillStyle = r.star ? hot : ink; dim(r.star ? 1 : 0.42); ctx.fillRect(x + lab, by, bw, bh); dim(1);
      type(counted(r.value, k), x + lab + bw + px * 0.45, by + bh / 2, px * 0.92, r.star ? 750 : 500, w - lab - bw - px * 0.4);
    });
  }
  if (L.kind === 'pills') {
    const n = Math.max(3, Math.round(h / (11 * u))), rh = h / n, ph = rh * 0.86, pw = ph * 2.9, unit = pw + ph + rh * 0.28;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    for (let r = 0; r < n; r++) {
      const dir = r % 2 ? 1 : -1, cy = y + r * rh + rh / 2, shift = ((local * 9 * u * dir + r * unit * 0.37) % unit + unit) % unit;
      for (let i = -1; i * unit + shift < w + unit; i++) {
        const px = x + i * unit + shift - unit, word = lines[((r * 2 + i) % lines.length + lines.length) % lines.length] || '';
        const s = easeOut(clamp((age - r * 0.05) / 0.35));
        ctx.fillStyle = face; rr(ctx, px + (pw * (1 - s)) / 2, cy - (ph * s) / 2, pw * s, ph * s, ph); ctx.fill();
        if (s > 0.6) type(word, px + pw / 2, cy, ph * 0.44, 650, pw * 0.8, 'center');
        const ax = px + pw + rh * 0.14 + ph / 2; ctx.fillStyle = hot; ctx.beginPath(); ctx.arc(ax, cy, (ph / 2) * s, 0, 7); ctx.fill();
        ctx.save(); ctx.translate(ax, cy); ctx.rotate(((r + i) % 3) * 0.78 + grow(0.2 + r * 0.06, 0.5) * 6.28); ctx.strokeStyle = onHot; ctx.lineWidth = ph * 0.055; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-ph * 0.2, 0); ctx.lineTo(ph * 0.2, 0); ctx.moveTo(ph * 0.05, -ph * 0.14); ctx.lineTo(ph * 0.2, 0); ctx.lineTo(ph * 0.05, ph * 0.14); ctx.stroke(); ctx.restore();
      }
    }
    ctx.restore();
  }
  if (L.kind === 'chat') {
    const step = h / Math.max(1, lines.length);
    lines.forEach((s, i) => {
      const k = clamp((age - i * 0.4) / 0.3); if (k <= 0) return;
      const mine = s.startsWith('>'), msg = s.replace(/^>\s*/, ''), bh = step * 0.74, px = Math.min(bh * 0.42, 4.4 * u);
      ctx.font = `500 ${px}px "${family(project, 'body')}", system-ui, sans-serif`;
      const bw = Math.min(w * 0.86, ctx.measureText(msg).width + bh * 0.8), bx = mine ? x + w - bw : x, by = y + i * step + (1 - easeOut(k)) * 3 * u;
      dim(k); panel(bx, by, bw, bh, bh * 0.36, mine ? hot : face, 0.7); type(msg, bx + bh * 0.4, by + bh / 2, px, 500, bw - bh * 0.7, 'left', mine ? onHot : ink); dim(1);
    });
  }
  if (L.kind === 'steps') {
    const step = h / Math.max(1, lines.length);
    lines.forEach((s, i) => {
      const k = grow(i * 0.22, 0.35), d = Math.min(step * 0.52, 6 * u), cy = y + i * step + step / 2, done = grow(0.2 + i * 0.22, 0.25); if (k <= 0) return;
      dim(k); ctx.fillStyle = hot; ctx.beginPath(); ctx.arc(x + d / 2, cy, (d / 2) * (0.6 + 0.4 * done), 0, 7); ctx.fill();
      ctx.strokeStyle = onHot; ctx.lineWidth = d * 0.1; ctx.lineCap = ctx.lineJoin = 'round'; ctx.save(); ctx.beginPath(); ctx.rect(x, cy - d, d * done, 2 * d); ctx.clip(); ctx.beginPath(); ctx.moveTo(x + d * 0.29, cy + d * 0.02); ctx.lineTo(x + d * 0.44, cy + d * 0.17); ctx.lineTo(x + d * 0.72, cy - d * 0.16); ctx.stroke(); ctx.restore();
      type(s, x + d * 1.45 + (1 - k) * 3 * u, cy, d * 0.72, 650, w - d * 1.5); dim(1);
    });
  }
  if (L.kind === 'cursor') {
    const q = easeInOut(clamp(age / 0.7)), s = Math.min(w, h), cx = x + (1 - q) * 26 * u, cy = y + (1 - q) * 20 * u, c = clamp((age - 0.75) / 0.4), k = 1 - 0.16 * Math.sin(clamp((age - 0.68) / 0.22) * Math.PI);
    if (c > 0 && c < 1) { ctx.strokeStyle = hot; ctx.lineWidth = 0.4 * u; dim(1 - c); ctx.beginPath(); ctx.arc(cx, cy, s * 0.9 * easeOut(c), 0, 7); ctx.stroke(); dim(1); }
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s * k, s * k); ctx.beginPath();
    [[0, 0], [0, 0.92], [0.22, 0.72], [0.37, 1.04], [0.53, 0.97], [0.39, 0.66], [0.69, 0.65]].forEach(([a, b]) => ctx.lineTo(a, b)); ctx.closePath();
    ctx.lineJoin = 'round'; ctx.lineWidth = 0.13; ctx.strokeStyle = '#ffffff'; ctx.stroke(); ctx.fillStyle = '#111318'; ctx.fill(); ctx.restore();
  }
  ctx.globalAlpha = a0;
}

function drawPicture(ctx, L, src, x, y, w, h, progress) {
  const sw = src.videoWidth || src.naturalWidth || src.width;
  const sh = src.videoHeight || src.naturalHeight || src.height;
  if (!sw || !sh) return;
  const contain = L.fit === 'contain';
  const k = contain ? Math.min(w / sw, h / sh) : Math.max(w / sw, h / sh);
  const m = L.motion || 'none';
  const pan = m === 'left' || m === 'right' || m === 'up';
  const zoom = (L.zoom || 1) * (contain ? 1 : m === 'in' ? 1 + 0.1 * progress : m === 'out' ? 1.1 - 0.1 * progress : pan ? 1.12 : 1);
  const dw = sw * k * zoom, dh = sh * k * zoom;
  let fx = L.fx ?? 0.5, fy = L.fy ?? 0.5;
  if (pan) {
    const s = progress - 0.5;
    if (m === 'left') fx = clamp(fx + s * 0.8);
    if (m === 'right') fx = clamp(fx - s * 0.8);
    if (m === 'up') fy = clamp(fy + s * 0.8);
  }
  ctx.drawImage(src, x + (w - dw) * fx, y + (h - dh) * fy, dw, dh);
}

function drawMedia(ctx, project, L, box, src, progress) {
  const { x, y, w, h, u } = box;
  const frame = L.frame || 'none';
  let r = (L.radius || 0) * u, ix = x, iy = y, iw = w, ih = h, ir = r;
  if (frame !== 'none') {
    r = frame === 'phone' ? w * 0.14 : 1.1 * u;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.28)';
    ctx.shadowBlur = 5 * u;
    ctx.shadowOffsetY = 2 * u;
    ctx.fillStyle = frame === 'browser' ? '#ffffff' : '#101114';
    rr(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.restore();
    if (frame === 'laptop') {
      const b = w * 0.016, base = h * 0.045;
      ctx.fillStyle = '#c3c8cf'; rr(ctx, x - w * 0.09, y + h, w * 1.18, base, base * 0.6); ctx.fill();
      ctx.fillStyle = '#8e949d'; rr(ctx, x + w * 0.42, y + h, w * 0.16, base * 0.35, base * 0.3); ctx.fill();
      ix += b; iy += b; iw -= 2 * b; ih -= 2 * b; ir = r * 0.6;
    } else if (frame === 'phone') {
      const b = w * 0.034;
      ix += b; iy += b; iw -= 2 * b; ih -= 2 * b; ir = r - b;
    } else {
      const bar = 2.6 * u;
      ctx.fillStyle = '#c9ced6';
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + (1.6 + i * 1.3) * u, y + bar / 2, 0.42 * u, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#eef0f3';
      rr(ctx, x + w * 0.28, y + bar * 0.22, w * 0.44, bar * 0.56, bar);
      ctx.fill();
      iy += bar; ih -= bar; ir = 0;
    }
  }
  ctx.save();
  if (frame === 'browser') { rr(ctx, x, y, w, h, r); ctx.clip(); }
  rr(ctx, ix, iy, iw, ih, ir);
  ctx.clip();
  if (src) drawPicture(ctx, L, src, ix, iy, iw, ih, progress);
  else {
    ctx.fillStyle = '#d5dae1';
    ctx.fillRect(ix, iy, iw, ih);
    ctx.fillStyle = '#4a5361';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${Math.min(2.4 * u, iw / 11)}px "${project.fonts.body}", system-ui, sans-serif`;
    ctx.fillText('Your photo or clip', ix + iw / 2, iy + ih / 2);
  }
  if (L.dim) { ctx.fillStyle = `rgba(0,0,0,${L.dim})`; ctx.fillRect(ix, iy, iw, ih); }
  ctx.restore();
}

function drawLayer(ctx, W, H, project, scene, raw, local, media, tall, still) {
  const L = layout(raw, tall);
  const [start, end] = layerWindow(L, scene);
  if (!still && (local < start || local > end)) return;
  const u = Math.sqrt(W * H) / 100;
  const box = { x: L.x * W, y: L.y * H, w: L.w * W, h: L.h * H, u };
  const age = still ? 99 : local - start;
  const p = clamp(age / ENTER), q = easeOut(p);
  let alpha = L.opacity ?? 1;
  const textual = L.type === 'text';
  ctx.save();
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  if (L.rot) { ctx.translate(cx, cy); ctx.rotate((L.rot * Math.PI) / 180); ctx.translate(-cx, -cy); }
  const anim = !textual && ['words', 'lines', 'type', 'count', 'letters', 'blur', 'echo'].includes(L.in) ? 'rise' : L.in;
  if (L.loop && L.loop !== 'none') {
    const s = still ? 0 : local;
    if (L.loop === 'float') ctx.translate(0, Math.sin(s * 3 + L.x * 9) * 0.9 * u);
    else { ctx.translate(cx, cy); ctx.rotate(L.loop === 'turn' ? s * 1.2 : Math.round(Math.sin(s * 12 + L.x * 20) * 1.5) * 0.028); ctx.translate(-cx, -cy); }
  }
  if (anim === 'slam') { const s = 1 + 1.6 * (1 - easeOut(clamp(age / 0.24))) - 0.03 * Math.sin(clamp((age - 0.18) / 0.16) * Math.PI); alpha *= clamp(age / 0.08); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy); }
  if (anim === 'spin') { const s = Math.max(0.001, back(p)); alpha *= clamp(p * 4); ctx.translate(cx, cy); ctx.rotate((1 - q) * -2.4); ctx.scale(s, s); ctx.translate(-cx, -cy); }
  if (anim === 'fade') alpha *= p;
  if (anim === 'rise') { alpha *= clamp(p * 2); ctx.translate(0, (1 - q) * 6 * u); }
  if (anim === 'pop') { const s = Math.max(0.001, back(p)); alpha *= clamp(p * 4); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy); }
  if (anim === 'wipe' && p < 1) { ctx.beginPath(); ctx.rect(box.x - 1, box.y - 6 * u, (box.w + 2) * q, box.h + 14 * u); ctx.clip(); }
  if (L.out && L.out !== 'none' && !still) {
    const o = clamp((end - local) / 0.35);
    alpha *= o;
    if (L.out === 'rise') ctx.translate(0, -(1 - easeOut(o)) * 5 * u);
  }
  ctx.globalAlpha *= clamp(alpha);
  if (textual) drawText(ctx, project, L, box, clamp(age / 0.8), age);
  else if (L.type === 'ui') drawUI(ctx, project, L, box, age, local);
  else if (L.type === 'sticker') drawSticker(ctx, project, L, box);
  else if (L.type === 'doodle') drawDoodle(ctx, project, L, box, anim === 'draw' || L.kind === 'confetti' ? clamp(age / 0.55) : 1);
  else if (L.type === 'media') drawMedia(ctx, project, L, box, media && media(L.asset), clamp((local - start) / Math.max(0.1, end - start)));
  else {
    ctx.fillStyle = color(project, L.color || 'accent');
    if (L.shape === 'circle') { ctx.beginPath(); ctx.ellipse(cx, cy, Math.min(box.w, box.h) / 2, Math.min(box.w, box.h) / 2, 0, 0, 7); }
    else rr(ctx, box.x, box.y, box.w, box.h, (L.radius || 0) * u);
    ctx.fill();
  }
  ctx.restore();
}

export function drawScene(ctx, W, H, project, scene, local, media, still) {
  ctx.fillStyle = color(project, scene.bg || 'bg');
  ctx.fillRect(0, 0, W, H);
  const tall = isTall(project);
  for (const layer of scene.layers) drawLayer(ctx, W, H, project, scene, layer, local, media, tall, still);
}

export function draw(ctx, W, H, project, t, media) {
  const { index, local } = sceneAt(project, t);
  if (index < 0) return;
  const scene = project.scenes[index], prev = project.scenes[index - 1];
  const kind = scene.transition || 'cut';
  const len = Math.min(TRANS_TIME, scene.dur / 2);
  ctx.save();
  if (!prev || kind === 'cut' || local >= len) {
    drawScene(ctx, W, H, project, scene, local, media);
    ctx.restore();
    return;
  }
  const e = easeInOut(local / len);
  if (kind === 'flash') {
    drawScene(ctx, W, H, project, scene, local, media);
    ctx.globalAlpha = 1 - local / len; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.restore(); return;
  }
  if (kind === 'zoom' || kind === 'whip') {
    const first = local < len / 2, k = first ? (local / len) * 2 : (local / len) * 2 - 1;
    ctx.fillStyle = color(project, scene.bg || 'bg'); ctx.fillRect(0, 0, W, H);
    ctx.translate(W / 2, H / 2);
    if (kind === 'zoom') { const s = first ? 1 + 1.4 * k ** 3 : 1 + 0.5 * (1 - easeOut(k)); ctx.scale(s, s); }
    else { const v = first ? -(k ** 3) : (1 - k) ** 3; ctx.transform(1, 0, v * 0.25, 1, v * W, 0); }
    ctx.translate(-W / 2, -H / 2);
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    if (first) drawScene(ctx, W, H, project, prev, prev.dur - 0.001, media); else drawScene(ctx, W, H, project, scene, local, media);
    ctx.restore(); return;
  }
  if (kind === 'push') ctx.translate(-e * W, 0);
  drawScene(ctx, W, H, project, prev, prev.dur - 0.001, media);
  if (kind === 'push') ctx.translate(W, 0);
  if (kind === 'fade') ctx.globalAlpha = e;
  if (kind === 'rise') ctx.translate(0, (1 - e) * H);
  if (kind === 'wipe') { ctx.beginPath(); ctx.rect(0, 0, W * e, H); ctx.clip(); }
  if (kind === 'iris') { ctx.beginPath(); ctx.arc(W / 2, H / 2, Math.hypot(W, H) * 0.5 * e, 0, 7); ctx.clip(); }
  if (kind === 'push' || kind === 'rise') { ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); }
  if (kind === 'fade') {
    // Fade as one flat picture, so layers do not show through each other.
    const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
    drawScene(c.getContext('2d'), W, H, project, scene, local, media);
    ctx.drawImage(c, 0, 0);
  } else drawScene(ctx, W, H, project, scene, local, media);
  ctx.restore();
}

// Reads a project from outside. Keeps what it knows, drops what it doesn't.
const num = (v, a, b, d) => (Number.isFinite(+v) && v !== null && v !== '' ? clamp(+v, a, b) : d);
const str = (v, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
const pick = (v, set, d) => (Object.hasOwn(set, v) ? v : d);
const col = (v, d) => (['bg', 'ink', 'accent', 'alt'].includes(v) || /^#[0-9a-f]{6}$/i.test(v) ? v : d);
export function normalize(input) {
  if (!input || !Array.isArray(input.scenes) || !input.scenes.length) throw new Error('This file is not a LaunchMe project.');
  const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);
  const font = (v, d) => (FONTS.includes(v) ? v : d);
  const place = l => ({ x: num(l.x, -2, 3, 0.1), y: num(l.y, -2, 3, 0.1), w: num(l.w, 0.01, 4, 0.5), h: num(l.h, 0.005, 4, 0.3), ...(l.size != null && { size: num(l.size, 0.5, 80, 6) }) });
  const layer = l => {
    const type = ['text', 'media', 'shape', 'sticker', 'doodle', 'ui'].includes(l.type) ? l.type : 'text';
    const o = { id: uid(), type, ...place(l), start: num(l.start, 0, 600, 0), end: l.end == null ? null : num(l.end, 0, 600, null), in: pick(l.in, ANIMS, 'none'), out: ['fade', 'rise'].includes(l.out) ? l.out : 'none', opacity: num(l.opacity, 0, 1, 1), rot: num(l.rot, -180, 180, 0), loop: pick(l.loop, LOOPS, 'none') };
    if (l.tall) o.tall = place(l.tall);
    if (type === 'text') Object.assign(o, { text: str(l.text), size: num(l.size, 0.5, 80, 6), font: ['display', 'body', 'mono'].includes(l.font) ? l.font : font(l.font, 'display'), weight: num(l.weight, 100, 900, 700), color: col(l.color, 'ink'), align: ['left', 'center', 'right'].includes(l.align) ? l.align : 'left', valign: ['top', 'middle', 'bottom'].includes(l.valign) ? l.valign : 'middle', lh: num(l.lh, 0.7, 2, 1.08) });
    if (type === 'media') Object.assign(o, { asset: str(l.asset, 200), fit: l.fit === 'contain' ? 'contain' : 'cover', frame: pick(l.frame, FRAMES, 'none'), motion: pick(l.motion, MOTIONS, 'none'), radius: num(l.radius, 0, 40, 0), zoom: num(l.zoom, 1, 6, 1), fx: num(l.fx, 0, 1, 0.5), fy: num(l.fy, 0, 1, 0.5), dim: num(l.dim, 0, 0.9, 0), trim: num(l.trim, 0, 36000, 0) });
    if (type === 'sticker') Object.assign(o, { text: str(l.text, 80), color: col(l.color, 'accent'), ink: col(l.ink, 'ink'), icon: pick(l.icon, ICONS, 'play') });
    if (type === 'ui') Object.assign(o, { kind: pick(l.kind, UI, 'card'), text: str(l.text), color: col(l.color, 'alt'), ink: col(l.ink, 'ink') });
    if (type === 'doodle') Object.assign(o, { kind: pick(l.kind, DOODLES, 'loops'), color: col(l.color, 'accent'), thick: num(l.thick, 0.1, 6, 0.7) });
    if (type === 'shape') Object.assign(o, { shape: l.shape === 'circle' ? 'circle' : 'rect', color: col(l.color, 'accent'), radius: num(l.radius, 0, 60, 0) });
    return o;
  };
  const c = input.colors || {}, f = input.fonts || {};
  return {
    v: 1, name: str(input.name, 80) || 'Untitled launch', ratio: pick(input.ratio, RATIOS, '16:9'),
    colors: { bg: hex(c.bg, '#ffffff'), ink: hex(c.ink, '#111111'), accent: hex(c.accent, '#ff5a1f'), alt: hex(c.alt, '#e8ecf1') },
    fonts: { display: font(f.display, 'Inter Tight'), body: font(f.body, 'Inter Tight') },
    music: input.music && input.music.asset ? { asset: str(input.music.asset, 200), name: str(input.music.name, 120), volume: num(input.music.volume, 0, 1, 0.8) } : null,
    scenes: input.scenes.slice(0, 100).map(s => ({ id: uid(), dur: num(s.dur, 0.3, 120, 3), bg: col(s.bg, 'bg'), transition: pick(s.transition, TRANSITIONS, 'cut'), layers: (Array.isArray(s.layers) ? s.layers : []).slice(0, 60).map(layer) })),
  };
}
