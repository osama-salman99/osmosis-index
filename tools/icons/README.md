# App icons

One logo per app (`glyphs3.mjs`, which builds on `glyphs.mjs`), in the app's colour from `colours.mjs`, the one
place each colour is written down. Two ways:
- Home-screen icons: the logo as lit glass with a coloured glow on a dark tile (`iconlib.mjs`, `ios()`).
- Favicon: the same logo, flat, with no tile, sized to span 56 of 64 units; the app's deep colour on a light tab
  bar, its bright colour on a dark one (`final.mjs`, `fav()`).

Make every app's files in `./final/<app>/` (or only some: `ONLY=cart,gold`):

    npm install && npx playwright-core install chromium   # once; or CHROMIUM=<path to a Chromium>
    node final.mjs

Python 3 with Pillow resizes the pictures. Files: `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`,
`icon-maskable-512.png` (logo at 80%), `favicon.svg`, `favicon.png` (32) and `brand.css`. Copy them over the
app's own ones in `src/main/resources/static/`.

Cut-outs: a logo's `<mask>` is turned into plain outlines by `unmask.mjs` (paper.js in `lib/`, MIT licence) as
the favicon is written, because iOS blurs SVG masks.

`node check-colours.mjs <folder of app checkouts>` lists every place an app's colour is written by hand
instead of read from its `brand.css`.
