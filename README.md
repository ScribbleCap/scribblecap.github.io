# scribblecap.github.io

The website for [ScribbleCap](https://github.com/ScribbleCap/scribblecap), served by
GitHub Pages at <https://scribblecap.github.io/>.

Plain HTML, CSS and a little JavaScript. There is no build step, no tracking and no
request to any other site. To preview it:

```sh
python3 -m http.server 8000
```

## Keeping it accurate

- **Status and formats** (`developers/`, and "Free, and no account needed" on the home page) follow the main repo's `README.md` and `docs/roadmap.md`.
  Update the page when a feature ships.
- **Screenshots** (the `.webp` files in `assets/`) show the real editor
  with invented content (a shop, a flat, a mail app). In `hide-private.webp` the black blocks
  were drawn into the sample picture to match what Redact leaves. Never use real personal data.
- **The opening** is a drawn chat and map, not the app. `hero.js` draws the visitor's line and
  picks Sam's reply; the places it knows are listed at the top and match the map in `index.html`.
  `social.png` shows the same map.
- **Tool marks** in `index.html` are vector paths produced by ScribbleCap's own core,
  except pixelate and redact, which are illustrations.

Licensed under MIT or Apache-2.0, at your option. The font in `assets/`, Atkinson
Hyperlegible Next, has its own licence: `assets/atkinson-hyperlegible-next-OFL.txt`.

## Changing a style, script or the preview picture

GitHub Pages lets browsers keep files for 10 minutes, so a new page can load with an old
stylesheet. When you change `style.css`, `tools.js`, `hero.js`, `try/try.css`, `try/try.js` or
`assets/social.png`, raise its `?v=` number on every page that uses it, `404.html` included.
When you add a page, add it to `sitemap.xml`.

## The browser demo

`try/` is a small stand-in for the editor, written for this site: arrow, circle, text,
six of the app's colours and undo. It keeps the page light (about 80 KB in all) and pictures never leave the browser.
The arrow shape in `try/try.js` follows `crates/core/src/geometry/arrow.rs` in the main
repo; update it if that changes. Its "See all 12 tools" link names
the desktop app's tool count, so keep that number right too.
