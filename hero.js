// The opening: circle a place on the map and Sam answers. Nothing drawn here is sent or saved.
const map = document.getElementById('map'), pad = document.getElementById('pad'), ink = document.getElementById('ink');
const sent = document.getElementById('sent'), sentInk = document.getElementById('sent-ink');
const picture = document.getElementById('picture'), reply = document.getElementById('reply');
const hint = document.getElementById('hint'), again = document.getElementById('again');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const places = [
  { x: 520, y: 390, r: 85, say: 'Oh, that one! See you at 2.' },
  { x: 690, y: 477, r: 85, say: 'Ah, by the river! See you at 2.' },
  { x: 530, y: 110, r: 90, say: 'The station? OK, I’ll wait there.' },
  { x: 400, y: 245, r: 80, say: 'The playground? I’ll bring snacks.' },
];
let points = null, timers = [], frame = 0, touched = false;

const after = (ms, run) => timers.push(setTimeout(run, ms));
function stop() { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(frame); }

// A smooth line: curves through the midpoints, with the drawn points as handles.
function path(p) {
  let d = `M${p[0].x} ${p[0].y}`;
  for (let i = 1; i < p.length - 1; i++) d += `Q${p[i].x} ${p[i].y} ${(p[i].x + p[i + 1].x) / 2} ${(p[i].y + p[i + 1].y) / 2}`;
  const end = p[p.length - 1];
  return `${d}L${end.x} ${end.y}`;
}
function box(p) {
  const xs = p.map(q => q.x), ys = p.map(q => q.y);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
  return { left, right, top, bottom, x: (left + right) / 2, y: (top + bottom) / 2 };
}
function answer(b) {
  const inside = places.filter(q => q.x > b.left && q.x < b.right && q.y > b.top && q.y < b.bottom);
  if (inside.length > 1) return 'That’s half the town! Which bit?';
  const near = inside[0] || places.map(q => ({ q, d: Math.hypot(q.x - b.x, q.y - b.y) })).filter(n => n.d < n.q.r).sort((a, c) => a.d - c.d)[0]?.q;
  if (near) return near.say;
  if (b.y > 560) return 'In the river? I’ll bring a towel.';
  return 'Hmm, that’s not a café.';
}
function clear() {
  stop();
  ink.setAttribute('d', '');
  picture.hidden = reply.hidden = true;
}
function send(p, mine) {
  const b = box(p), d = path(p), w = Math.min(900, Math.max(440, (b.right - b.left) * 1.5)), h = w * .62;
  const x = Math.max(0, Math.min(900 - w, b.x - w / 2)), y = Math.max(0, Math.min(700 - h, b.y - h / 2));
  sentInk.setAttribute('d', d);
  sent.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
  after(calm ? 0 : 250, () => { picture.hidden = false; });
  after(calm ? 0 : 1100, () => {
    reply.textContent = answer(b);
    reply.hidden = false;
    hint.textContent = mine ? 'That’s the whole idea. Draw again if you like.' : 'Your turn: circle the other café.';
  });
}
// Draws the circle for anyone who would rather watch, or can’t use a pointer.
function show() {
  clear();
  const p = [];
  for (let i = 0; i <= 44; i++) {
    const t = -2.2 + i / 44 * 6.75, k = 1 + .07 * Math.sin(i / 9);
    p.push({ x: Math.round(530 + 74 * k * Math.cos(t)), y: Math.round(390 + 44 * k * Math.sin(t)) });
  }
  if (calm) { ink.setAttribute('d', path(p)); return send(p, false); }
  let from;
  const step = now => {
    from ??= now;
    const n = Math.min(p.length, 2 + Math.floor((now - from) / 900 * p.length));
    ink.setAttribute('d', path(p.slice(0, n)));
    if (n < p.length) frame = requestAnimationFrame(step); else send(p, false);
  };
  frame = requestAnimationFrame(step);
}
const at = event => {
  const q = new DOMPoint(event.clientX, event.clientY).matrixTransform(map.getScreenCTM().inverse());
  return { x: Math.round(q.x), y: Math.round(q.y) };
};
pad.addEventListener('pointerdown', event => {
  if (event.button || !event.isPrimary) return;
  touched = true;
  clear();
  pad.setPointerCapture(event.pointerId);
  points = [at(event)];
});
pad.addEventListener('pointermove', event => {
  if (!points || !event.isPrimary) return;
  const q = at(event), last = points[points.length - 1];
  if (Math.hypot(q.x - last.x, q.y - last.y) < 4) return;
  points.push(q);
  ink.setAttribute('d', path(points));
});
const lift = () => {
  if (!points) return;
  const p = points; points = null;
  const b = box(p);
  if (Math.hypot(b.right - b.left, b.bottom - b.top) < 24) { ink.setAttribute('d', ''); hint.textContent = 'Hold and drag to draw a circle.'; return; }
  send(p, true);
};
pad.addEventListener('pointerup', lift);
pad.addEventListener('pointercancel', lift);
again.addEventListener('click', () => { touched = true; show(); });

clear();
again.hidden = false;
hint.textContent = 'Circle the café you mean.';
// If nobody draws, show how it goes, once the map is on screen.
new IntersectionObserver((entries, watch) => {
  if (!entries.some(e => e.isIntersecting)) return;
  watch.disconnect();
  if (!touched) after(calm ? 0 : 2600, () => { if (!touched) show(); });
}, { threshold: .5 }).observe(map);
