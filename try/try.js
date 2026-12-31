// A small stand-in for the editor: three tools, colours and undo. Pictures never leave this page.
const $ = id => document.getElementById(id);
const sheet = $('sheet'), picture = $('picture'), marks = $('marks'), undo = $('undo'), note = $('note');
const tools = [...document.querySelectorAll('[data-tool]')];
const colours = [...document.querySelectorAll('[data-colour]')];
let tool = 'arrow', colour = '#e5194a', draft = null, moving = null, field = null, own = false, praised = false, latest = 0;
const steps = []; // How to take back each change, newest last.
const hints = {
  arrow: 'Drag on the picture to draw an arrow. Nothing here is saved.',
  circle: 'Drag on the picture to draw a circle. Nothing here is saved.',
  text: 'Tap or click where the text should go, then type. Drag text to move it.',
};
function say(text, problem = false) {
  note.textContent = text;
  note.classList.toggle('problem', problem);
}

// The same outline as ScribbleCap's own arrow: a straight bar with a triangular head.
// How the numbers were chosen: docs/drawing-design.md in the ScribbleCap repository.
function arrow(a, b, size) {
  const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy);
  if (!length) return '';
  const bar = .375, long = 2.2, wide = 1.3, round = .16;
  const unit = Math.min(size + 2, length / (long + 1.2)), end = length / unit;
  const at = (along, side) => [a.x + (along * dx - side * dy) * unit / length, a.y + (along * dy + side * dx) * unit / length];
  const text = points => points.map(p => p.map(v => v.toFixed(2)).join(' ')).join(' ');
  // Line to `from`, then a curve to `to` that stays inside `corner`.
  const turn = (from, corner, to) => `L${text([from])}Q${text([corner, to])}`;
  const back = end - long, cut = round / Math.hypot(long, wide);
  const edge = side => at(end - long * (1 - cut), side * wide * (1 - cut));
  return `M${text([at(0, 0)])}${turn(at(0, round - bar), at(0, -bar), at(round, -bar))}`
    + `L${text([at(back, -bar)])}${turn(at(back, round - wide), at(back, -wide), edge(-1))}L${text([[b.x, b.y]])}`
    + `${turn(edge(1), at(back, wide), at(back, wide - round))}L${text([at(back, bar)])}`
    + `${turn(at(round, bar), at(0, bar), at(0, bar - round))}Z`;
}

// Picture pixels per screen pixel, so marks look the same size on any picture or screen.
const scale = () => sheet.clientWidth ? marks.viewBox.baseVal.width / sheet.clientWidth : 1;
function point(event) {
  const box = sheet.getBoundingClientRect(), k = scale();
  return { x: (event.clientX - box.left) * k, y: (event.clientY - box.top) * k };
}
function add(name) {
  return marks.appendChild(document.createElementNS('http://www.w3.org/2000/svg', name));
}
// Light colours get a dark edge, so they show on a white picture.
const light = ['#ffcc00', '#34c759', '#ffffff'];
function paint(node, value) {
  node.dataset.colour = value;
  node.style.setProperty('--c', value);
  node.style.setProperty('--edge', light.includes(value) ? '#1c1c1c' : '#fff');
}
const changed = () => { undo.disabled = !steps.length && !field; };
function did(takeBack) { steps.push(takeBack); changed(); }
// Says what to do next, once per picture.
function drawn(node) {
  did(() => node.remove());
  if (praised) return;
  praised = true;
  say(own ? 'To keep this, take a screenshot of it. The desktop app can save and share.' : 'That’s all it takes. Now try one of your own pictures.');
}
function choose(name) {
  tool = name;
  sheet.style.cursor = name === 'text' ? 'text' : '';
  for (const b of tools) b.setAttribute('aria-pressed', String(b.dataset.tool === name));
  say(hints[name]);
}

function pick(value) {
  colour = value;
  for (const b of colours) b.setAttribute('aria-pressed', String(b.dataset.colour === value));
  if (field) paint(field, value);
}

// A text mark's words, colour and place. `size` is the height it was first written at.
function write(node, { words, ink, x, y, size }) {
  const { width: w, height: h } = marks.viewBox.baseVal, gap = size * .36;
  node.look = { words, ink, x, y, size };
  node.textContent = words;
  paint(node, ink);
  node.setAttribute('font-size', size);
  // Keep long text inside the picture: shrink it if needed, then move it left.
  const room = w - 2 * gap, wide = node.getComputedTextLength(), fits = wide > room ? size * room / wide : size;
  node.setAttribute('font-size', fits);
  node.setAttribute('stroke-width', fits * .23);
  node.look.x = Math.max(gap, Math.min(x, w - gap - Math.min(wide, room)));
  node.look.y = Math.max(size, Math.min(y, h - size * .3));
  node.setAttribute('x', node.look.x);
  node.setAttribute('y', node.look.y);
}
function textAt(p) {
  const near = 4 * scale();
  return [...marks.querySelectorAll('text')].reverse().find(t => {
    const b = t.getBBox();
    return p.x > b.x - near && p.x < b.x + b.width + near && p.y > b.y - near && p.y < b.y + b.height + near;
  });
}

// Opens a text box at a point, or on text that is already there.
function type(at, node) {
  const k = scale(), input = field = document.createElement('input'), before = node?.look;
  const x = before ? before.x / k - 8 : at.x / k, y = before ? before.y / k - 8 : at.y / k;
  const left = Math.max(0, Math.min(x, sheet.clientWidth - 180));
  input.setAttribute('aria-label', 'Your text');
  input.maxLength = 60;
  input.style.cssText = `left:${left}px;top:${y}px;width:${Math.min(260, sheet.clientWidth - left)}px`;
  if (node) { input.value = before.words; pick(before.ink); node.style.visibility = 'hidden'; }
  paint(input, colour);
  input.finish = keep => {
    if (field !== input) return;
    field = null;
    const words = input.value.trim(), ink = input.dataset.colour;
    input.remove();
    if (node) {
      node.style.visibility = '';
      if (keep && !words) {
        const next = node.nextSibling;
        node.remove();
        did(() => marks.insertBefore(node, next));
      } else if (keep && (words !== before.words || ink !== before.ink)) {
        write(node, { ...before, words, ink });
        did(() => write(node, before));
      }
    } else if (keep && words) {
      const t = add('text');
      write(t, { words, ink, x: (left + 8) * k, y: (y + 8) * k, size: 22 * k });
      drawn(t);
    }
    changed();
  };
  input.addEventListener('blur', () => input.finish(true));
  input.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter' && !e.isComposing) input.finish(true);
    if (e.key === 'Escape') input.finish(false);
  });
  sheet.append(input);
  input.focus();
  changed();
}

// A short message right where the visitor pressed.
let tip = null;
function hint(p, text) {
  const k = scale(), mine = tip = document.createElement('span');
  mine.className = 'tip';
  mine.textContent = text;
  sheet.append(mine);
  mine.style.left = `${Math.max(0, Math.min(p.x / k - mine.offsetWidth / 2, sheet.clientWidth - mine.offsetWidth))}px`;
  mine.style.top = `${Math.max(0, p.y / k - mine.offsetHeight - 12)}px`;
  setTimeout(() => mine.remove(), 2500);
}

let dragged = false;
sheet.addEventListener('pointerdown', event => {
  if (event.button || !event.isPrimary || event.target === field) return;
  tip?.remove();
  field?.finish(true); // Pressing anywhere else keeps the text and carries on from there.
  dragged = false;
  const start = point(event);
  if (tool === 'text') {
    const node = textAt(start);
    if (!node) return;
    moving = { node, start, from: node.look };
  } else draft = { start, tool, size: 12 * scale(), node: null };
  sheet.setPointerCapture(event.pointerId);
});
sheet.addEventListener('click', event => {
  if (tool !== 'text' || event.target === field || dragged) return;
  const at = point(event);
  type(at, textAt(at));
});
sheet.addEventListener('pointermove', event => {
  if (tool === 'text' && !moving) sheet.style.cursor = textAt(point(event)) ? 'move' : 'text';
  if (!moving) return;
  const { node, start, from } = moving, p = point(event);
  if (!dragged && Math.hypot(p.x - start.x, p.y - start.y) < 4 * scale()) return;
  dragged = true;
  write(node, { ...from, x: from.x + p.x - start.x, y: from.y + p.y - start.y });
});
sheet.addEventListener('pointerup', () => {
  if (!moving) return;
  const { node, from } = moving;
  moving = null;
  if (dragged) did(() => write(node, from));
});
sheet.addEventListener('pointermove', event => {
  if (!draft) return;
  const a = draft.start, b = point(event), k = scale();
  if (!draft.node) {
    if (Math.hypot(b.x - a.x, b.y - a.y) < 4 * k) return;
    draft.node = add(draft.tool === 'arrow' ? 'path' : 'ellipse');
    paint(draft.node, colour);
  }
  const set = (n, v) => draft.node.setAttribute(n, v);
  if (draft.tool === 'arrow') return set('d', arrow(a, b, draft.size));
  set('cx', (a.x + b.x) / 2); set('cy', (a.y + b.y) / 2);
  set('rx', Math.abs(b.x - a.x) / 2); set('ry', Math.abs(b.y - a.y) / 2);
  set('stroke-width', 4 * k);
});
sheet.addEventListener('pointerup', () => {
  if (!draft) return;
  const { node, tool: used, start } = draft;
  draft = null;
  if (node) return drawn(node);
  const how = `Hold and drag to draw ${used === 'arrow' ? 'an arrow' : 'a circle'}.`;
  say(how);
  hint(start, how);
});
sheet.addEventListener('pointercancel', () => { draft?.node?.remove(); draft = null; if (moving) write(moving.node, moving.from); moving = null; });

function show(view) {
  field?.finish(false);
  marks.replaceChildren(...view.marks);
  marks.setAttribute('viewBox', `0 0 ${view.w} ${view.h}`);
  sheet.style.setProperty('--r', view.w / view.h);
  picture.src = view.src; picture.alt = view.alt;
  own = view.own; praised = view.praised;
  changed();
}
function back() {
  if (field) return field.finish(false); // Only the text being typed goes, never the one before it.
  steps.pop()?.();
  changed();
}
undo.addEventListener('click', back);
// Keep an open text box open while Undo or a colour is pressed.
for (const b of [undo, ...colours]) b.addEventListener('mousedown', event => event.preventDefault());
for (const b of colours) b.addEventListener('click', () => pick(b.dataset.colour));
for (const b of tools) b.addEventListener('click', () => choose(b.dataset.tool));
addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if ((event.metaKey || event.ctrlKey) && key === 'z' && !event.shiftKey) { event.preventDefault(); return back(); }
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const name = { a: 'arrow', o: 'circle', t: 'text' }[key];
  if (name) choose(name);
});

async function open(file) {
  if (!file) return;
  const turn = ++latest;
  const url = URL.createObjectURL(file), test = new Image();
  test.src = url;
  try { await test.decode(); } catch {
    URL.revokeObjectURL(url);
    if (turn === latest) say('This browser can’t open that file as a picture. Try a PNG or JPEG.', true);
    return;
  }
  if (turn !== latest) return URL.revokeObjectURL(url); // A newer picture was chosen meanwhile.
  field?.finish(true); // Keeps text that was still being typed.
  draft?.node?.remove(); draft = moving = null;
  const { width: w, height: h } = marks.viewBox.baseVal;
  const last = { src: picture.src, alt: picture.alt, w, h, own, praised, marks: [...marks.children] };
  show({ src: url, alt: 'Your picture', w: test.naturalWidth || 1200, h: test.naturalHeight || 800, own: true, praised: false, marks: [] });
  did(() => { show(last); say('Your last picture is back.'); });
  say('Your picture stays on this device. Undo brings the last one back.');
}
$('own').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', event => { open(event.target.files[0]); event.target.value = ''; });
addEventListener('paste', event => {
  const file = [...event.clipboardData.files].find(f => f.type.startsWith('image/'));
  if (file) { event.preventDefault(); open(file); }
});
addEventListener('dragover', event => {
  event.preventDefault();
  document.body.classList.toggle('dropping', event.dataTransfer.types.includes('Files'));
});
addEventListener('dragleave', event => { if (!event.relatedTarget) document.body.classList.remove('dropping'); });
addEventListener('drop', event => { event.preventDefault(); document.body.classList.remove('dropping'); open(event.dataTransfer.files[0]); });
