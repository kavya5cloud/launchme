import test from 'node:test';
import assert from 'node:assert/strict';
import { normalize, duration, sceneAt, size, layerWindow, isTall, layout } from '../src/engine.js';
import { TEMPLATES } from '../src/templates.js';

test('every template is a valid project and survives a round trip', () => {
  for (const t of TEMPLATES) {
    const p = normalize(t);
    assert.equal(p.scenes.length, t.scenes.length);
    assert.ok(duration(p) >= 4 && duration(p) < 12, t.id);
    assert.ok(t.poster < duration(p), t.id);
    const strip = x => JSON.stringify(x, (k, v) => (k === 'id' ? undefined : v));
    assert.equal(strip(normalize(JSON.parse(JSON.stringify(p)))), strip(p));
  }
});

test('time maps to the right scene', () => {
  const p = normalize({ scenes: [{ dur: 1 }, { dur: 2 }] });
  assert.equal(sceneAt(p, 0.99).index, 0);
  assert.equal(sceneAt(p, 1).index, 1);
  assert.equal(sceneAt(p, 9).local, 2);
});

test('sizes are even and match the ratio', () => {
  for (const ratio of ['16:9', '1:1', '4:5', '9:16']) for (const s of [720, 1080]) {
    const [w, h] = size({ ratio }, s);
    assert.equal(w % 2 + h % 2, 0);
    assert.equal(Math.min(w, h), s);
  }
});

test('tall layout only applies to tall videos', () => {
  const l = { x: 1, tall: { x: 2 } };
  assert.equal(layout(l, isTall({ ratio: '16:9' })).x, 1);
  assert.equal(layout(l, isTall({ ratio: '9:16' })).x, 2);
});

test('untrusted files are cleaned', () => {
  assert.throws(() => normalize({}));
  const p = normalize({ ratio: '__proto__', colors: { bg: 'url(x)' }, scenes: [{ dur: 'x', bg: '"><img>', layers: [{ type: 'nope', x: 'NaN', color: 'red;' }] }] });
  assert.equal(p.ratio, '16:9');
  assert.equal(p.colors.bg, '#ffffff');
  assert.equal(p.scenes[0].bg, 'bg');
  assert.equal(p.scenes[0].layers[0].color, 'ink');
  assert.deepEqual(layerWindow({ start: 9 }, { dur: 3 }), [3, 3]);
});
