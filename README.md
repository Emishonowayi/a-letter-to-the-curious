# A Letter to the Curious

[Open the live letter](https://a-letter-to-the-curious.rustyweaver4.chatgpt.site/) · [Emisho.V](https://emishovictor.com/)

[![A folded cream letter held shut by a red wax seal](preview.png)](https://a-letter-to-the-curious.rustyweaver4.chatgpt.site/)

What makes a sheet of paper feel real on a screen? This Three.js experiment explores that question through two folds, the small click of a wax seal coming loose, and the way a shadow moves across a handwritten page.

Tap the letter to unfold it, then tap again to close it. With a keyboard, focus the letter and press Enter or Space.

## Run it locally

Use Node.js 20 or newer and npm.

```sh
npm ci
npm run build
```

Open `dist/index.html` in a browser with WebGL 2. The build bundles the code, fonts, textures and audio into one HTML file.

The sliders button opens the local controls. Try moving the seal inside the letter to see how the fold order changes. You can also change the wax depth, paper curl, tilt and sound timing. Use `npm run build:demo` to hide the controls.

## How it works

- [letter.js](letter.js) bends three sections of a mesh around two creases. The edge of each flap follows its hinge with a slight delay. The seal has its own geometry and follows the flap it stays attached to.
- [template.html](template.html) contains the letter, links and settings. Canvas textures carry the handwriting across the folds. The text is also available to screen readers when the letter opens.
- [materials.cjs](materials.cjs) draws the paper, seal, monogram and flowers as SVGs and synthesizes the paper rustle. The release click is generated in the browser.
- [build.cjs](build.cjs) bundles the scene with esbuild and embeds the assets.

## Artwork and sound

The screenshot shows the hosted edition. This repository uses [Caveat](Caveat-license.txt) and generated materials so it runs independently of the hosted edition’s original artwork, title font and recording.

To use your own materials, place any of these files in `assets/` and rebuild. Git ignores local overrides.

| File | Purpose |
| --- | --- |
| `title.ttf` | Heading typeface |
| `paper.png` | Paper texture, sampled at 444 × 612 |
| `wax.png`, `E.svg` | Transparent seal and central monogram |
| `flower.png` | Pressed flowers on the lower flap |
| `rustle.mp3` | Paper sound, about two seconds long |

[Three.js license](Three-license.txt) · [Caveat license](Caveat-license.txt)
