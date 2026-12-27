# LaunchMe

Fast, editable launch videos in the browser. Pick a quick-cut template, change every word, photo, clip, sticker, doodle and colour, and export an MP4.

- 20 fast launch video templates, all under twelve seconds, plus a blank project, each in 16:9, 1:1, 4:5 and 9:16
- Text, photo, video clip, shape, sticker, hand-drawn doodle and interface layers you can drag, resize and trim
- Interface pieces with their own motion: prompt bar, chat, number card, growth chart, benchmark bars, checklist, chip, moving pills, pointer, orb
- 15 entrance animations, 9 scene transitions, browser, phone and laptop frames
- Faster and slower buttons that re-time the whole video
- One palette and font pair for the whole video
- Your own music, cut to length and faded out
- MP4 export at 720p or 1080p, 30 or 60 fps, encoded in the tab with WebCodecs
- No build step, no server, no account, no watermark

## Run it

It is a static site. Any web server works:

```sh
npm start
```

or `python3 -m http.server`. Opening `index.html` straight from disk does not work, because browsers block modules there.

To host it, upload the folder to any static host. On GitHub Pages: Settings, Pages, deploy from the `main` branch, root folder.

## How it works

| File | What it does |
| --- | --- |
| `src/engine.js` | Draws one frame: `draw(ctx, W, H, project, t, media)`. The preview and the export share it |
| `src/templates.js` | The templates, as project data |
| `src/app.js` | The pages and the editor |
| `src/media.js` | Loads photos, clips and fonts, and keeps clips in step |
| `src/export.js` | Steps through the frames and encodes the MP4 |
| `src/store.js` | Autosave in localStorage and IndexedDB |

Positions are fractions of the frame, so a project fits any shape. A layer can carry a second layout, `tall`, for 4:5 and 9:16. Colours are named `bg`, `ink`, `accent` and `alt`, or a hex value.

## Add a template

Add an entry to `src/templates.js`, then run `npm test`. You can also build it in the editor, choose Brand, Save project, and copy the scenes out of the file. Use photos you took or that are licensed to share, and add the credit below.

## Browser support

Export needs WebCodecs: current Chrome, Edge, Safari and Firefox. Where a browser has no H.264 encoder, the MP4 holds VP9 or AV1 instead, and the export screen says so.

## Credits

- [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) by Vanilagy, MIT
- Fonts from Fontsource, SIL Open Font License, see `fonts/LICENSES.txt`
- `media/launchpad.jpg`: Falcon 9 and DSCOVR by SpaceX, CC0
- `media/orbit.jpg`: SpaceX, CC0
- `media/canyon.jpg` by Ashim D'Silva and `media/pier.jpg`, Unsplash, CC0
- `media/meadow.jpg` by Peter Thomas, `media/sea.jpg` by Nattu Adnan, `media/dahlia.jpg` by TJ Holowaychuk, `media/tower.jpg` by Viktor Forgacs, `media/petals.jpg` by Martin Adams: [Unsplash license](https://unsplash.com/license)
- `media/coffee.jpg`: Rachel Michetti, courtesy of Pikolo Espresso Bar, CC0

## Licence

The code is MIT. Photos and fonts keep the licences listed above.
