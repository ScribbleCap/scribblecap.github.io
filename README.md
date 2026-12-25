# scribblecap.github.io

The website for [ScribbleCap](https://github.com/ScribbleCap/scribblecap), served by
GitHub Pages at <https://scribblecap.github.io/>.

Plain HTML, CSS and a little JavaScript. There is no build step, no tracking and no
request to any other site. To preview it:

```sh
python3 -m http.server 8000
```

## Keeping it accurate

- **Status and formats** (the "For developers" section) follow the main repo's `README.md` and `docs/roadmap.md`.
  Update the page when a feature ships.
- **Screenshots** (`assets/editor*.webp`, `assets/social.png`) show the real editor
  with an invented shop. Never use a screenshot with real personal data.
- **Tool marks** in `index.html` are vector paths produced by ScribbleCap's own core,
  except pixelate and redact, which are illustrations.

Licensed under MIT or Apache-2.0, at your option. The font in `assets/`, Atkinson
Hyperlegible Next, has its own licence: `assets/atkinson-hyperlegible-next-OFL.txt`.

## Changing a style, script or the preview picture

GitHub Pages lets browsers keep files for 10 minutes, so a new page can load with an old
stylesheet. When you change `style.css`, `tools.js`, `try/try.css`, `try/try.js` or
`assets/social.png`, raise its `?v=` number on every page that uses it, `404.html` included.
When you add a page, add it to `sitemap.xml`.

## The browser demo

`try/` is a small stand-in for the editor, written for this site: arrow, circle, text and
undo. It keeps the page light (about 80 KB in all) and pictures never leave the browser.
The arrow shape in `try/try.js` follows `crates/core/src/geometry/arrow.rs` in the main
repo; update it if that changes. Its "See all 12 tools" link names
the desktop app's tool count, so keep that number right too.
