// Starter templates: short, fast cuts. Each one is plain project data, in the
// same shape as an exported project file. Positions are fractions of the frame.
// `tall` is the layout used for 9:16 and 4:5. `kind` is the filter on the
// Templates page.

const at = (x, y, w, h, size) => ({ x, y, w, h, ...(size && { size }) });
const T = (text, x, y, w, h, size, o = {}) => ({ type: 'text', text, x, y, w, h, size, in: 'words', weight: 800, lh: .92, ...o });
const M = (asset, x, y, w, h, o = {}) => ({ type: 'media', asset: `media/${asset}.jpg`, x, y, w, h, in: 'rise', ...o });
const S = (x, y, w, h, o = {}) => ({ type: 'shape', x, y, w, h, in: 'pop', ...o });
const K = (text, icon, x, y, w, h, o = {}) => ({ type: 'sticker', text, icon, x, y, w, h, in: 'spin', loop: 'wiggle', ...o });
const D = (kind, x, y, w, h, o = {}) => ({ type: 'doodle', kind, x, y, w, h, in: 'draw', ...o });
const scene = (dur, bg, transition, ...layers) => ({ dur, bg, transition, layers });
const mid = { align: 'center' };
const photo = (name, motion = 'in', o = {}) => M(name, 0, 0, 1, 1, { in: 'none', motion, dim: .16, ...o });
// One word or phrase, filling the frame.
const shout = (text, o = {}) => T(text, .04, .08, .92, .84, 34, { ...mid, in: 'slam', lh: .88, ...o });
const line = (text, y, o = {}) => T(text, .08, y, .84, .12, 4, { ...mid, font: 'body', weight: 700, in: 'fade', start: .25, lh: 1.1, ...o });

const U = (kind, text, x, y, w, h, o = {}) => ({ type: 'ui', kind, text, x, y, w, h, in: 'rise', ...o });
const grid = (ink = 'ink') => U('grid', '', 0, 0, 1, 1, { in: 'none', ink });

export const TEMPLATES = [
  {
    id: 'ai-launch', name: 'AI launch', kind: 'AI', about: 'Meet it, ask it, watch it answer. Clean and white.', poster: 3.6,
    ratio: '16:9', fonts: { display: 'Inter Tight', body: 'Inter Tight' },
    colors: { bg: '#fbfbfc', ink: '#15171c', accent: '#ff7a59', alt: '#ffffff' },
    scenes: [
      scene(1.7, 'bg', 'cut', T('Meet Juno', .1, .3, .6, .4, 17, { weight: 550, in: 'blur', align: 'right', tall: at(.08, .44, .84, .16, 17) }), U('orb', '', .74, .36, .15, .27, { in: 'pop', loop: 'float', start: .35, color: '#ffd0f0', tall: at(.34, .24, .32, .18) })),
      scene(2.3, 'bg', 'fade', T('Ask for the week', .1, .2, .8, .16, 7, { ...mid, weight: 550, in: 'blur' }), U('prompt', 'Plan my launch week and write the posts', .14, .46, .72, .15, { tall: at(.06, .46, .88, .08) })),
      scene(2.8, 'bg', 'fade', U('chip', 'Monday, 7:45 am', .38, .07, .24, .085, { in: 'pop', tall: at(.25, .08, .5, .05) }), T('Done before breakfast.', .1, .19, .8, .14, 6, { ...mid, weight: 550, in: 'blur' }),
        U('card', 'Posts written\n14\nready to review', .08, .42, .26, .36, { start: .3, tall: at(.08, .36, .84, .16) }), U('card', 'Replies sent\n238\nsince midnight', .37, .42, .26, .36, { start: .45, tall: at(.08, .54, .84, .16) }), U('card', 'Bugs filed\n3\nwith steps', .66, .42, .26, .36, { start: .6, tall: at(.08, .72, .84, .16) })),
      scene(1.2, 'accent', 'zoom', T('Juno works nights.', .06, .2, .88, .6, 16, { ...mid, weight: 600, color: 'alt', in: 'blur' })),
      scene(1.9, 'bg', 'fade', U('orb', '', .43, .16, .14, .25, { in: 'pop', color: '#ffd0f0', tall: at(.34, .24, .32, .18) }), T('Juno', .1, .44, .8, .26, 17, { ...mid, weight: 600, in: 'blur', start: .1 }), line('Join the waitlist at juno.example', .76, { weight: 500 })),
    ],
  },
  {
    id: 'benchmark', name: 'Benchmark', kind: 'Numbers', about: 'Bars race on black. For speed and price claims.', poster: 2,
    ratio: '16:9', fonts: { display: 'Space Grotesk', body: 'Space Grotesk' },
    colors: { bg: '#08080a', ink: '#f3f3f1', accent: '#ff6a2b', alt: '#1b1b20' },
    scenes: [
      scene(.9, 'bg', 'cut', grid(), shout('How fast?', { weight: 500, in: 'blur', size: 24 })),
      scene(2.3, 'bg', 'cut', grid(), U('bars', 'Runtime A 63 t/s\n*Kiln 274 t/s\nRuntime B 125 t/s', .08, .2, .86, .6, { in: 'fade' })),
      scene(.7, 'accent', 'whip', shout('4.3×', { weight: 700, color: 'bg', size: 48 })),
      scene(1.7, 'bg', 'cut', grid(), T('$0.37 / M', .08, .2, .84, .6, 25, { weight: 500, in: 'type' })),
      scene(1.2, 'ink', 'flash', T('Same model. Smaller bill.', .06, .14, .88, .72, 17, { weight: 700, color: 'bg', in: 'slam' })),
      scene(1.8, 'bg', 'zoom', grid(), T('Kiln', .06, .16, .88, .5, 34, { ...mid, weight: 700, in: 'blur' }), line('kiln.example', .8, { color: 'accent' })),
    ],
  },
  {
    id: 'ui-pop', name: 'UI pop', kind: 'Product', about: 'Cards, pills and a pointer. For fintech and consumer apps.', poster: 4.9,
    ratio: '16:9', fonts: { display: 'Figtree', body: 'Figtree' },
    colors: { bg: '#0a84ff', ink: '#0b1c33', accent: '#ff5a36', alt: '#ffffff' },
    scenes: [
      scene(1.1, 'alt', 'cut', T('$347', .05, .1, .9, .8, 60, { ...mid, weight: 600, color: 'bg', in: 'echo' })),
      scene(1.8, 'alt', 'cut', T('split four ways', .1, .4, .8, .2, 10, { ...mid, weight: 700, color: 'bg', in: 'blur' }),
        ...[[.12, .14], [.6, .1], [.16, .72], [.64, .74]].map(([x, y], i) => U('chip', '$86.75', x, y, .22, .13, { color: ['#c8f560', '#ffd84a', '#9fe8ff', '#ffb3dc'][i], in: 'pop', start: .15 + i * .12, tall: at(i % 2 ? .52 : .1, i < 2 ? .24 : .7, .38, .06) })), U('cursor', '', .77, .82, .06, .1, { in: 'none', start: .5, tall: at(.74, .74, .1, .06) })),
      scene(1.5, 'alt', 'whip', U('pills', 'fast\nsimple\nsecure\nshared', 0, 0, 1, 1, { in: 'none', color: 'bg', ink: 'alt' })),
      scene(2.5, 'bg', 'zoom', T('Money, minus the maths', .1, .4, .8, .2, 8.4, { ...mid, weight: 700, color: 'alt', in: 'blur' }),
        U('card', 'Budget left\n$120\nresets Friday', .05, .07, .27, .3, { start: .15, rot: -3, tall: at(.06, .08, .52, .13) }), U('chart', 'Saved\n$1,950\n1 2 2 4 5 9', .68, .05, .26, .34, { start: .3, rot: 3, tall: at(.42, .23, .52, .15) }), U('chat', 'Dinner was $347\n> Already split', .05, .66, .36, .28, { start: .4, tall: at(.06, .63, .8, .12) }), U('steps', 'Priya paid\nSam paid\nLeo paid', .7, .64, .25, .3, { start: .5, ink: 'alt', tall: at(.3, .78, .6, .15) })),
      scene(1.7, 'accent', 'flash', T('Halfsies', .06, .16, .88, .5, 30, { ...mid, weight: 800, color: 'alt', in: 'letters' }), line('On the App Store Friday', .74, { color: 'alt' })),
    ],
  },
  {
    id: 'agent-day', name: 'Agent at work', kind: 'AI', about: 'One day, hour by hour, on a laptop. For agents and automations.', poster: 3.6,
    ratio: '16:9', fonts: { display: 'Inter Tight', body: 'Inter Tight' },
    colors: { bg: '#f4f1ea', ink: '#1c1a17', accent: '#6a5cff', alt: '#ffffff' },
    scenes: [
      scene(1.2, 'bg', 'cut', T('You closed the laptop.', .08, .2, .84, .6, 15, { ...mid, weight: 600, in: 'blur' })),
      scene(2.2, 'bg', 'fade', photo('pier', 'in', { dim: .1 }), M('editor', .2, .12, .6, .66, { frame: 'laptop', fy: 0, in: 'rise', tall: at(.1, .3, .8, .27) }), U('chip', 'It kept working', .35, .84, .3, .1, { start: .5, in: 'pop', tall: at(.2, .66, .6, .06) })),
      ...[['11:20 pm', 'Customer asks for a refund\n> Refunded, and the bug is logged'], ['2:05 am', 'Build is failing on main\n> Fixed the flaky test, all green'], ['6:40 am', 'What did I miss?\n> Nothing. Here is the summary']].map(([time, talk]) =>
        scene(1.5, 'bg', 'whip', U('chip', time, .4, .1, .2, .09, { in: 'pop', tall: at(.3, .18, .4, .05) }), U('chat', talk, .12, .32, .76, .44, { in: 'none', start: .1, tall: at(.06, .36, .88, .2) }))),
      scene(1.9, 'accent', 'zoom', T('Night Shift', .06, .2, .88, .42, 24, { ...mid, weight: 700, color: 'alt', in: 'blur' }), line('Try it free at nightshift.example', .7, { color: 'alt' })),
    ],
  },
  {
    id: 'before-after', name: 'Before and after', kind: 'Product', about: 'The old way, then yours. For replacing a painful tool.', poster: 4.3,
    ratio: '16:9', fonts: { display: 'Figtree', body: 'Figtree' },
    colors: { bg: '#e9ecef', ink: '#17191d', accent: '#12b76a', alt: '#ffffff' },
    scenes: [
      scene(.8, 'ink', 'cut', shout('The old way', { color: 'alt', size: 24, in: 'slam' })),
      scene(1.9, 'bg', 'cut', ...[['Export the CSV', .06, .1, -4], ['Fix the dates', .5, .07, 3], ['Email it again', .12, .4, 2], ['v7 FINAL final', .54, .38, -3], ['Ask who has it', .3, .7, 4]].map(([t, x, y, rot], i) => U('chip', t, x, y, .38, .17, { rot, in: 'slam', start: i * .2, tall: at(.08 + (i % 2) * .16, .12 + i * .15, .68, .09) }))),
      scene(.7, 'accent', 'flash', shout('Now', { color: 'alt', size: 40 })),
      scene(2.2, 'alt', 'zoom', T('One link. Always current.', .06, .18, .42, .64, 11, { weight: 800, in: 'blur', tall: at(.08, .1, .84, .26, 13) }), U('steps', 'Connected\nCleaned\nShared', .56, .2, .38, .6, { start: .2, tall: at(.12, .46, .8, .34) })),
      scene(1.7, 'accent', 'whip', T('Sheetless', .06, .2, .88, .42, 26, { ...mid, weight: 800, color: 'alt', in: 'letters' }), line('Import your first sheet today', .7, { color: 'alt' })),
    ],
  },
  {
    id: 'big-news', name: 'Big news', kind: 'Numbers', about: 'A round, a record or a million users. Built around one chart.', poster: 3.2,
    ratio: '16:9', fonts: { display: 'Archivo', body: 'Archivo' },
    colors: { bg: '#0d2b1f', ink: '#eafbe9', accent: '#b8f34a', alt: '#17402f' },
    scenes: [
      scene(1, 'accent', 'cut', shout('Some news', { color: 'bg', weight: 800, size: 26, in: 'letters' })),
      scene(2.5, 'bg', 'zoom', U('chart', 'Teams on Fernway\n1,204\n1 2 2 3 5 6 9 14', .48, .1, .46, .8, { tall: at(.08, .4, .84, .42) }), T('Two years, one curve', .06, .16, .36, .68, 10, { weight: 800, in: 'lines', tall: at(.08, .1, .84, .24, 13) })),
      scene(2, 'ink', 'whip', T('$4,200,000', .04, .16, .92, .46, 26, { ...mid, weight: 800, color: 'bg', in: 'count' }), line('raised to keep going', .68, { color: 'bg', size: 6 })),
      scene(1.9, 'bg', 'flash', T('Fernway', .05, .18, .9, .44, 28, { ...mid, weight: 800, color: 'accent', in: 'blur' }), line('We are hiring at fernway.example', .7)),
    ],
  },
  {
    id: 'quiet-teaser', name: 'Quiet teaser', kind: 'Teaser', about: 'Blurred words in the dark. For the week before.', poster: 4.6,
    ratio: '16:9', fonts: { display: 'Inter Tight', body: 'Inter Tight' },
    colors: { bg: '#0b0b10', ink: '#f2f0ff', accent: '#7c6bff', alt: '#ff9ecb' },
    scenes: [
      ...['Your inbox', 'was never', 'the problem.'].map(w => scene(.95, 'bg', 'cut', shout(w, { weight: 500, size: 20, in: 'blur' }))),
      scene(1.6, 'bg', 'fade', U('orb', '', .3, .1, .4, .8, { in: 'pop', color: 'alt', tall: at(.1, .3, .8, .4) })),
      scene(1.2, 'bg', 'fade', shout('It was everything after.', { weight: 500, size: 17, in: 'blur' })),
      scene(2, 'bg', 'fade', T('12.01', .06, .18, .88, .46, 32, { ...mid, weight: 600, in: 'blur' }), line('halo.example', .74, { color: 'accent', weight: 500 })),
    ],
  },
  {
    id: 'feature-wall', name: 'Moving pills', kind: 'Product', about: 'Rows of words sliding past. For feature lists and integrations.', poster: 1.6,
    ratio: '16:9', fonts: { display: 'Syne', body: 'Figtree' },
    colors: { bg: '#fff4d6', ink: '#1d1235', accent: '#ff4d8d', alt: '#6b2cff' },
    scenes: [
      scene(.8, 'alt', 'cut', shout('Plays nice with', { color: 'bg', size: 20, lh: 1 })),
      scene(2.4, 'bg', 'zoom', U('pills', 'calendar\ninvoices\nnotes\nmaps\npayroll\nforms\nchat', 0, 0, 1, 1, { in: 'none', color: 'alt', ink: 'bg' })),
      scene(.6, 'accent', 'cut', shout('40 apps', { color: 'bg', size: 34 })), scene(.6, 'ink', 'cut', shout('One login', { color: 'bg', size: 26, lh: 1 })),
      scene(1.8, 'bg', 'flash', T('Latch', .06, .16, .88, .48, 32, { ...mid, color: 'alt', in: 'letters', lh: 1 }), line('See the full list at latch.example', .78)),
    ],
  },
  {
    id: 'look-up', name: 'Look up', kind: 'Photo', about: 'Landscapes, stickers and one loud headline.', poster: 3.2,
    ratio: '16:9', fonts: { display: 'Inter Tight', body: 'Inter Tight' },
    colors: { bg: '#5f93c4', ink: '#14212e', accent: '#ffe14a', alt: '#ffffff' },
    scenes: [
      scene(.7, 'bg', 'cut', photo('meadow'), shout('LOOK', { color: 'alt' })),
      scene(.6, 'bg', 'cut', photo('canyon', 'out'), shout('UP', { color: 'alt', size: 52 })),
      scene(.6, 'bg', 'cut', photo('sea', 'left'), shout('NOW', { color: 'alt', size: 44 })),
      scene(2.4, 'bg', 'zoom', photo('meadow', 'in'),
        T('LAUNCHME IS HERE', .16, .2, .68, .6, 20, { color: 'alt', in: 'lines', tall: at(.07, .24, .86, .5, 21) }),
        K('Real photos', 'heart', .6, .13, .23, .13, { rot: -7, start: .35, color: 'accent', tall: at(.4, .17, .5, .07) }),
        K('Every word editable', 'bolt', .1, .74, .3, .13, { rot: 6, start: .5, color: 'alt', tall: at(.08, .74, .62, .07) }),
        D('loops', .85, .34, .13, .2, { start: .4, tall: at(.62, .82, .28, .1) }),
        D('scales', .06, .12, .1, .16, { color: 'alt', start: .5, tall: at(.08, .08, .2, .09) })),
      scene(1.5, 'accent', 'whip',
        M('editor', .12, .14, .76, .96, { frame: 'browser', fy: 0, fx: 0, in: 'rise', tall: at(.06, .3, .88, .34) }),
        K('Drag anything', 'plus', .64, .06, .26, .14, { rot: 6, start: .25, color: 'ink', ink: 'accent', tall: at(.36, .2, .54, .075) })),
      scene(.55, 'ink', 'cut', shout('EDIT', { color: 'accent' })),
      scene(.55, 'accent', 'cut', shout('EXPORT', { color: 'ink' })),
      scene(1.9, 'bg', 'zoom', photo('canyon', 'in'),
        T('LAUNCHME', .05, .2, .9, .46, 30, { ...mid, color: 'alt', in: 'letters' }),
        D('underline', .24, .64, .52, .1, { start: .4, thick: 1 }), line('Free and open source', .77, { color: 'alt' })),
    ],
  },
  {
    id: 'word-rush', name: 'Word rush', kind: 'Type', about: 'One word a beat. Nothing to show yet, plenty to say.', poster: 2.1,
    ratio: '16:9', fonts: { display: 'Archivo', body: 'Archivo' },
    colors: { bg: '#ffd93b', ink: '#17130a', accent: '#f0436f', alt: '#ffffff' },
    scenes: [
      ...[['ink', 'bg', 'MEETINGS'], ['bg', 'ink', 'ABOUT'], ['accent', 'alt', 'MEETINGS'], ['alt', 'ink', 'ARE']].map(([b, c, w]) => scene(.42, b, 'cut', shout(w, { color: c, weight: 900 }))),
      scene(1.1, 'accent', 'cut', S(-.12, -.35, .9, 1.6, { shape: 'circle', color: 'bg' }), T('OVER.', .06, .15, .88, .7, 40, { weight: 900, in: 'slam', start: .06 })),
      scene(1.7, 'alt', 'whip', T('Hush writes the update so nobody says it out loud', .06, .1, .88, .8, 14, { weight: 900 }), D('ring', .03, .08, .28, .28, { start: .7, color: 'accent', tall: at(.02, .13, .6, .13) })),
      scene(1.3, 'bg', 'zoom', T('45', .06, .05, .5, .9, 52, { weight: 900, in: 'count', tall: at(.06, .12, .88, .4, 60) }), T('minutes back, every day', .58, .3, .36, .4, 8, { weight: 900, start: .2, tall: at(.08, .55, .84, .25, 12) })),
      scene(1.7, 'accent', 'flash', T('HUSH', .06, .14, .88, .56, 40, { ...mid, weight: 900, in: 'letters' }), line('Join the beta at hush.example', .76)),
    ],
  },
  {
    id: 'countdown', name: 'Countdown', kind: 'Event', about: 'Three, two, one, reveal. For a release date.', poster: 2.2,
    ratio: '16:9', fonts: { display: 'Anton', body: 'Figtree' },
    colors: { bg: '#f7c98b', ink: '#16213f', accent: '#e8482c', alt: '#ffffff' },
    scenes: [
      ...[['3', 'accent', 'alt'], ['2', 'bg', 'ink'], ['1', 'ink', 'bg']].map(([n, b, c]) => scene(.45, b, 'cut', T(n, .1, -.06, .8, 1.12, 66, { ...mid, in: 'slam', color: c, weight: 400, lh: 1 }))),
      scene(1.8, 'ink', 'flash', photo('launchpad', 'in', { fy: .8, dim: .1 }), T('ORBIT 2.0', .05, .08, .42, .5, 18, { weight: 400, color: 'bg', in: 'lines', lh: 1.05, valign: 'top', tall: at(.07, .08, .86, .3, 20) })),
      scene(.5, 'accent', 'cut', shout('LIGHTER', { weight: 400, color: 'alt', lh: 1.05 })),
      scene(.5, 'bg', 'cut', shout('QUIETER', { weight: 400, lh: 1.05 })),
      scene(1.2, 'ink', 'cut', photo('orbit', 'out', { dim: .3 }), shout('FURTHER', { weight: 400, color: 'alt', lh: 1.05 })),
      scene(1.7, 'accent', 'zoom', T('OUT TODAY', .06, .18, .88, .5, 28, { ...mid, weight: 400, color: 'alt', in: 'slam', lh: 1.05 }), line('orbit.example', .74, { color: 'bg' })),
    ],
  },
  {
    id: 'photo-rush', name: 'Photo rush', kind: 'Photo', about: 'A new photo every beat. For brands, trips and studios.', poster: 3.3,
    ratio: '16:9', fonts: { display: 'Inter Tight', body: 'Inter Tight' },
    colors: { bg: '#1d2140', ink: '#ffffff', accent: '#ff7ac2', alt: '#ffffff' },
    scenes: [
      ...[['canyon', 'in', 'GO'], ['dahlia', 'out', 'SLOWER'], ['tower', 'up', 'LOOK'], ['petals', 'left', 'CLOSER']].map(([p, m, w]) => scene(.5, 'bg', 'cut', photo(p, m), shout(w))),
      scene(1.6, 'accent', 'whip',
        M('sea', .06, .1, .27, .8, { rot: -4, in: 'spin', tall: at(.08, .06, .5, .27) }), M('dahlia', .36, .14, .27, .8, { rot: 3, in: 'spin', start: .12, tall: at(.42, .3, .5, .27) }), M('canyon', .67, .08, .27, .8, { rot: -2, in: 'spin', start: .24, tall: at(.1, .55, .5, .27) }),
        K('Autumn issue', 'star', .36, .02, .28, .13, { rot: -4, start: .5, color: 'bg', ink: 'ink', tall: at(.3, .85, .56, .075) })),
      ...['pier', 'orbit', 'meadow'].map((p, i) => scene(.35, 'bg', 'cut', photo(p, i % 2 ? 'out' : 'in', { dim: .05 }))),
      scene(1.9, 'bg', 'zoom', photo('petals', 'in', { dim: .25 }), T('FIELD NOTES', .06, .16, .88, .56, 28, { ...mid, in: 'letters' }), line('Out now at fieldnotes.example', .78)),
    ],
  },
  {
    id: 'product-tour', name: 'Product tour', kind: 'Product', about: 'Problem, product, proof, link. For web apps.', poster: 3.3,
    ratio: '16:9', fonts: { display: 'Figtree', body: 'Figtree' },
    colors: { bg: '#a9d8ff', ink: '#0c1b2e', accent: '#ff5a1f', alt: '#ffffff' },
    scenes: [
      scene(1, 'bg', 'cut', T('Launch day needs a video.', .07, .14, .86, .72, 17, { weight: 900, in: 'slam' })),
      scene(1, 'accent', 'cut', T('You have one evening.', .07, .14, .86, .72, 17, { weight: 900 }), D('underline', .07, .71, .46, .1, { color: 'ink', start: .35, thick: 1, tall: at(.08, .72, .7, .06) })),
      scene(1.8, 'bg', 'zoom', T('Meet LaunchMe', .1, .04, .8, .14, 7, { ...mid, weight: 900, tall: at(.08, .1, .84, .14, 10) }), M('editor', .14, .21, .72, .9, { frame: 'browser', fx: 0, fy: 0, tall: at(.06, .3, .88, .36) }), K('New', 'star', .8, .16, .14, .13, { rot: 9, start: .4, tall: at(.66, .26, .28, .07) })),
      scene(1.5, 'alt', 'whip', T('Change any word, colour or clip', .06, .16, .38, .66, 8.4, { weight: 900, lh: 1, tall: at(.08, .07, .84, .3, 10) }), M('editor', .48, .12, .62, .76, { frame: 'browser', zoom: 1.9, fx: 1, fy: .25, motion: 'up', tall: at(.08, .44, 1, .46) })),
      scene(.5, 'ink', 'cut', shout('No account', { color: 'bg', size: 22 })), scene(.5, 'bg', 'cut', shout('No watermark', { size: 22 })),
      scene(1.8, 'accent', 'flash', T('LaunchMe', .08, .2, .84, .4, 22, { ...mid, weight: 900, in: 'letters' }), line('Free and open source', .68)),
    ],
  },
  {
    id: 'sticker-bomb', name: 'Sticker bomb', kind: 'Type', about: 'Tags pile in from everywhere. For feature lists.', poster: 2.3,
    ratio: '1:1', fonts: { display: 'Inter Tight', body: 'Inter Tight' },
    colors: { bg: '#ff9fd0', ink: '#251038', accent: '#ffe14a', alt: '#ffffff' },
    scenes: [
      scene(.8, 'bg', 'cut', shout('WHAT’S NEW?', { in: 'letters' })),
      scene(2.2, 'accent', 'zoom', ...[['Dark mode', 'star', .06, .08, -8, 'alt'], ['Faster sync', 'bolt', .48, .16, 6, 'bg'], ['Offline', 'tick', .12, .32, 5, 'bg'], ['Shared folders', 'heart', .42, .42, -5, 'alt'], ['Undo send', 'play', .06, .6, -6, 'alt'], ['Keyboard everything', 'plus', .4, .74, 7, 'bg']].map(([t, i, x, y, rot, color], n) => K(t, i, x, y, .46, .14, { rot, color, start: n * .16, tall: at(x, y, .5, .09) }))),
      scene(1, 'ink', 'whip', T('SIX THINGS. ONE UPDATE.', .06, .12, .88, .76, 22, { color: 'accent', in: 'slam' })),
      scene(1.7, 'bg', 'flash', D('confetti', .02, .02, .96, .96), T('PING 4', .06, .2, .88, .46, 30, { ...mid, in: 'slam' }), line('Update today', .74)),
    ],
  },
  {
    id: 'feature-drop', name: 'Feature drop', kind: 'Product', about: 'Three things you shipped, one screen each.', poster: 2,
    ratio: '16:9', fonts: { display: 'Space Grotesk', body: 'Space Grotesk' },
    colors: { bg: '#4a1942', ink: '#ffe6ef', accent: '#ff9bb5', alt: '#ffffff' },
    scenes: [
      scene(.8, 'accent', 'cut', shout('New this month', { color: 'bg', size: 22, weight: 700 })),
      ...[['Drag it', 'editor', .25, 0, 1.7], ['Trim it', 'editor', .1, 1, 1.9], ['Recolour it', 'brand', 1, 0, 2.6]].map(([t, shot, fx, fy, zoom], i) =>
        scene(1.5, i % 2 ? 'accent' : 'bg', 'whip',
          T(t, i % 2 ? .62 : .05, .2, .33, .6, 11, { weight: 700, in: 'slam', color: i % 2 ? 'bg' : 'ink', tall: at(.08, .08, .84, .26, 15) }),
          M(shot, i % 2 ? .05 : .43, .12, .52, .76, { frame: 'browser', zoom, fx, fy, motion: i % 2 ? 'left' : 'in', tall: at(.08, .4, .84, .46) }),
          D(i % 2 ? 'arrow' : 'spark', i % 2 ? .64 : .3, i % 2 ? .7 : .1, .12, .2, { start: .35, color: i % 2 ? 'bg' : 'accent', tall: at(.72, .3, .2, .1) }))),
      scene(1.7, 'accent', 'zoom', T('Update now', .06, .2, .88, .42, 22, { ...mid, weight: 700, color: 'bg', in: 'letters' }), line('yourapp.example/changelog', .68, { color: 'bg' })),
    ],
  },
  {
    id: 'app-launch', name: 'App launch', kind: 'Product', about: 'Vertical, with a phone. For Reels, Shorts and Stories.', poster: 1.9,
    ratio: '9:16', fonts: { display: 'Syne', body: 'Figtree' },
    colors: { bg: '#2547ff', ink: '#ffffff', accent: '#ffd84a', alt: '#0b1550' },
    scenes: [
      ...[['POCKET', 'accent', 'alt'], ['SIZED.', 'alt', 'accent']].map(([w, b, c]) => scene(.5, b, 'cut', shout(w, { color: c }))),
      scene(2.2, 'bg', 'zoom', S(.3, .2, .6, .9, { shape: 'circle', color: 'accent', tall: at(-.2, .3, 1.4, .8) }), T('Edit on your phone', .05, .2, .26, .5, 8, { lh: 1, tall: at(.08, .06, .84, .18, 11) }), M('phone', .5, .1, .26, 1.04, { frame: 'phone', fy: 0, start: .1, tall: at(.17, .29, .66, .8) }), K('Tap to edit', 'bolt', .68, .2, .24, .13, { rot: 8, start: .5, color: 'ink', ink: 'alt', tall: at(.46, .42, .48, .06) })),
      ...['Any word', 'Any clip', 'Any shape'].map((w, i) => scene(.45, ['alt', 'accent', 'bg'][i], 'cut', shout(w, { color: ['accent', 'alt', 'ink'][i], size: 26 }))),
      scene(1.7, 'accent', 'flash', T('Get the app', .06, .24, .88, .38, 20, { ...mid, color: 'alt', in: 'slam' }), line('Link in bio', .68, { color: 'alt' })),
    ],
  },
  {
    id: 'milestone', name: 'Milestone', kind: 'Type', about: 'One number, counted up fast. For thank-you posts.', poster: 1.8,
    ratio: '1:1', fonts: { display: 'Archivo', body: 'Archivo' },
    colors: { bg: '#d9f26b', ink: '#10291c', accent: '#ffffff', alt: '#2f7d4f' },
    scenes: [
      scene(.6, 'ink', 'cut', shout('YOU DID THIS', { color: 'bg', weight: 900 })),
      scene(2, 'bg', 'zoom', T('10,000', .04, .2, .92, .44, 36, { ...mid, weight: 900, in: 'count' }), T('notes shared this week', .1, .73, .8, .14, 7, { ...mid, weight: 700, start: .4 }), D('underline', .14, .61, .72, .1, { start: .6, color: 'alt', thick: 1.1 })),
      scene(.5, 'alt', 'cut', shout('THANK', { color: 'bg', weight: 900 })),
      scene(1.7, 'bg', 'flash', D('confetti', .02, .02, .96, .96), T('YOU', .04, .1, .92, .64, 50, { ...mid, weight: 900, in: 'slam' }), line('jotted.example', .8)),
    ],
  },
  {
    id: 'repo-release', name: 'Repo release', kind: 'Product', about: 'A terminal that types itself. For libraries and CLIs.', poster: 2.8,
    ratio: '16:9', fonts: { display: 'Space Grotesk', body: 'JetBrains Mono' },
    colors: { bg: '#ffffff', ink: '#14161a', accent: '#8f7bff', alt: '#ece8ff' },
    scenes: [
      scene(.9, 'accent', 'cut', shout('One command.', { size: 24, weight: 700 })),
      scene(2.8, 'alt', 'whip', S(.08, .12, .84, .76, { color: 'ink', radius: 1.6, in: 'rise' }), T('$ npx tidyrepo\n\nreading 214 files\nremoving 38 unused exports\n\ndone. go outside.', .13, .19, .74, .62, 4.4, { font: 'mono', weight: 500, color: 'alt', in: 'type', start: .15, valign: 'top', lh: 1.45, speed: 50 })),
      ...['No config', 'No plugins', 'No sign-up'].map((w, i) => scene(.45, ['bg', 'ink', 'accent'][i], 'cut', shout(w, { size: 26, weight: 700, color: i === 1 ? 'bg' : 'ink' }))),
      scene(1.8, 'accent', 'zoom', T('tidyrepo 1.0', .05, .2, .9, .4, 24, { ...mid, weight: 700, in: 'letters' }), line('github.com/you/tidyrepo', .68, { weight: 500 })),
    ],
  },
  {
    id: 'opening-day', name: 'Opening day', kind: 'Event', about: 'Photo-led. For shops, cafés and events.', poster: 1.1,
    ratio: '4:5', fonts: { display: 'Playfair Display', body: 'Figtree' },
    colors: { bg: '#f6b98a', ink: '#3b120b', accent: '#a8321a', alt: '#fff3e8' },
    scenes: [
      scene(1.5, 'accent', 'cut', photo('coffee', 'in', { fx: .75, dim: .42 }), T('A good one, finally', .06, .08, .6, .5, 13, { color: 'alt', valign: 'top', lh: 1, in: 'lines', tall: at(.07, .06, .86, .36, 15) })),
      ...[['Small room.', 'bg', 'ink'], ['Short menu.', 'accent', 'alt'], ['Great coffee.', 'alt', 'accent']].map(([w, b, c]) => scene(.6, b, 'cut', shout(w, { color: c, size: 22, lh: 1 }))),
      scene(1.7, 'accent', 'whip', M('coffee', .5, 0, .5, 1, { in: 'none', zoom: 1.5, fx: .55, fy: .3, motion: 'left', tall: at(0, 0, 1, .52) }), T('Saturday\n8 am', .06, .2, .4, .4, 11, { color: 'alt', lh: 1.02, in: 'slam', tall: at(.07, .56, .86, .22, 13) }), T('12 Harbour Street', .06, .64, .4, .1, 3.6, { color: 'bg', font: 'body', weight: 700, in: 'fade', start: .3, tall: at(.07, .81, .86, .08, 4.4) })),
      scene(1.7, 'bg', 'zoom', T('Pikku Café', .06, .24, .88, .36, 19, { ...mid, in: 'letters', lh: 1 }), line('First cup is on us', .66)),
    ],
  },
  {
    id: 'save-the-date', name: 'Save the date', kind: 'Event', about: 'When, where, sign up. For demo days and meetups.', poster: 1.8,
    ratio: '1:1', fonts: { display: 'Instrument Serif', body: 'Figtree' },
    colors: { bg: '#ff8fc0', ink: '#2a0f3d', accent: '#ffffff', alt: '#5a2a8c' },
    scenes: [
      scene(1, 'alt', 'cut', T('Come and break it first', .07, .14, .86, .72, 20, { weight: 400, color: 'bg', in: 'slam' })),
      scene(1.7, 'bg', 'zoom', S(-.2, .1, 1.4, 1.6, { shape: 'circle', color: 'accent' }), T('14', .1, .2, .8, .56, 54, { ...mid, weight: 400, in: 'slam', color: 'alt', lh: .9, start: .1 }), T('Wednesday in April', .1, .78, .8, .12, 6.6, { ...mid, weight: 400, start: .3 }), D('ring', .22, .22, .56, .5, { start: .35, color: 'bg', thick: 1 })),
      ...[['Demos at six', 'accent', 'ink'], ['Pizza at seven', 'alt', 'bg'], ['Bugs all night', 'bg', 'ink']].map(([w, b, c]) => scene(.6, b, 'cut', shout(w, { weight: 400, size: 28, color: c }))),
      scene(1.8, 'alt', 'flash', T('Open Build Night', .06, .18, .88, .46, 22, { ...mid, weight: 400, color: 'bg', in: 'letters' }), line('Save a seat at build.example', .72, { color: 'accent' })),
    ],
  },
];

export const BLANK = {
  id: 'blank', name: 'Untitled launch', ratio: '16:9', fonts: { display: 'Inter Tight', body: 'Inter Tight' },
  colors: { bg: '#5f93c4', ink: '#14212e', accent: '#ffe14a', alt: '#ffffff' },
  scenes: [scene(1.5, 'accent', 'cut', shout('START HERE'))],
};
