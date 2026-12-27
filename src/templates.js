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

export const TEMPLATES = [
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
