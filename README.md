# scribblecap.github.io

The website for [ScribbleCap](https://github.com/ScribbleCap/scribblecap), served by
GitHub Pages at <https://scribblecap.github.io/>.

Plain HTML, CSS and a little JavaScript. There is no build step, no tracking and no
request to any other site. To preview it:

```sh
python3 -m http.server 8000
```

## Keeping it accurate

- **Status and formats** follow the main repo's `README.md` and `docs/roadmap.md`.
  Update the page when a feature ships.
- **Screenshots** (`assets/editor*.webp`, `assets/social.png`) show the real editor
  with an invented shop. Never use a screenshot with real personal data.
- **Tool marks** in `index.html` are vector paths produced by ScribbleCap's own core,
  except pixelate and redact, which are illustrations.

Licensed under MIT or Apache-2.0, at your option.
