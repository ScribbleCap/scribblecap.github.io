// A small stand-in for the editor: three tools and undo. Pictures never leave this page.
const $ = id => document.getElementById(id);
const sheet = $('sheet'), picture = $('picture'), marks = $('marks'), undo = $('undo'), note = $('note');
const tools = [...document.querySelectorAll('[data-tool]')];
let tool = 'arrow', draft = null, field = null, own = false, praised = false, latest = 0;
const earlier = []; // Pictures replaced by a newer one, with their marks, so Undo can bring them back.
const hints = {
  arrow: 'Drag on the picture to draw an arrow. Nothing here is saved.',
  circle: 'Drag on the picture to draw a circle. Nothing here is saved.',
  text: 'Tap or click where the text should go, then type.',
};
function say(text, problem = false) {
  note.textContent = text;
  note.classList.toggle('problem', problem);
}

// The same outline as ScribbleCap's own arrow (crates/core/src/geometry/arrow.rs).
function arrow(a, b, size) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
  if (!len) return '';
  const s = len < 5 * size ? len / 5 : size, h = (s - 1.5) * .7 + 6;
  const head = Math.min(Math.max(2 * h, 6), .4 * len), tail = Math.max(.08 * s, 1.5);
  const shaft = Math.max(Math.min(.5 * h, .25 * head), tail), barb = .55 * head;
  const p = (x, y) => `${(a.x + (x * dx - y * dy) / len).toFixed(2)} ${(a.y + (x * dy + y * dx) / len).toFixed(2)} `;
  const m1 = (tail + shaft) / 2, m2 = (tail + m1) / 2, base = len - head, mid = (len / 2 + base) / 2, bx = len - 1.1 * head, k = -4 / 3 * tail;
  return `M${p(0, -tail)}C${p(base / 2, -m2)}${p(mid, -m1)}${p(base, -shaft)}L${p(bx, -barb)}L${p(len, 0)}L${p(bx, barb)}L${p(base, shaft)}`
    + `C${p(mid, m1)}${p(base / 2, m2)}${p(0, tail)}C${p(k, tail)}${p(k, -tail)}${p(0, -tail)}Z`;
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
const changed = () => { undo.disabled = !marks.childElementCount && !earlier.length; };
// Says what to do next, once per picture.
function drawn() {
  changed();
  if (praised) return;
  praised = true;
  say(own ? 'To keep this, take a screenshot of it. The desktop app can save and share.' : 'That’s all it takes. Now try one of your own pictures.');
}
function choose(name) {
  tool = name;
  for (const b of tools) b.setAttribute('aria-pressed', String(b.dataset.tool === name));
  say(hints[name]);
}

function type(at) {
  const k = scale(), input = field = document.createElement('input');
  const left = Math.min(at.x / k, Math.max(0, sheet.clientWidth - 180));
  input.setAttribute('aria-label', 'Your text');
  input.maxLength = 60;
  input.style.cssText = `left:${left}px;top:${at.y / k}px;width:${Math.min(260, sheet.clientWidth - left)}px`;
  const finish = keep => {
    if (field !== input) return;
    field = null;
    if (keep && input.value.trim()) {
      const t = add('text');
      t.textContent = input.value.trim();
      t.setAttribute('x', (left + 8) * k);
      t.setAttribute('y', at.y + 8 * k);
      t.setAttribute('font-size', 22 * k);
      t.setAttribute('stroke-width', 5 * k);
      // Keep long text inside the picture: shrink it if needed, then move it left.
      const room = marks.viewBox.baseVal.width - 16 * k, wide = t.getComputedTextLength();
      if (wide > room) t.setAttribute('font-size', 22 * k * room / wide);
      t.setAttribute('x', Math.max(8 * k, Math.min((left + 8) * k, room + 8 * k - Math.min(wide, room))));
      drawn();
    }
    input.remove();
  };
  input.addEventListener('blur', () => finish(true));
  input.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter' && !e.isComposing) finish(true);
    if (e.key === 'Escape') finish(false);
  });
  sheet.append(input);
  input.focus();
}

sheet.addEventListener('pointerdown', event => {
  if (event.button || !event.isPrimary || event.target === field || tool === 'text') return;
  field?.blur();
  sheet.setPointerCapture(event.pointerId);
  draft = { start: point(event), tool, size: 12 * scale(), node: null };
});
// Clicking away from an open text box only finishes it; the next click starts another.
let finishing = false;
sheet.addEventListener('pointerdown', event => { finishing = Boolean(field) && event.target !== field; }, true);
sheet.addEventListener('click', event => {
  if (tool === 'text' && event.target !== field && !finishing) type(point(event));
});
sheet.addEventListener('pointermove', event => {
  if (!draft) return;
  const a = draft.start, b = point(event), k = scale();
  if (!draft.node) {
    if (Math.hypot(b.x - a.x, b.y - a.y) < 4 * k) return;
    draft.node = add(draft.tool === 'arrow' ? 'path' : 'ellipse');
  }
  const set = (n, v) => draft.node.setAttribute(n, v);
  if (draft.tool === 'arrow') return set('d', arrow(a, b, draft.size));
  set('cx', (a.x + b.x) / 2); set('cy', (a.y + b.y) / 2);
  set('rx', Math.abs(b.x - a.x) / 2); set('ry', Math.abs(b.y - a.y) / 2);
  set('stroke-width', 4 * k);
});
sheet.addEventListener('pointerup', () => {
  if (!draft) return;
  const { node, tool: used } = draft;
  draft = null;
  if (node) drawn();
  else say(`Hold and drag to draw ${used === 'arrow' ? 'an arrow' : 'a circle'}.`);
});
sheet.addEventListener('pointercancel', () => { draft?.node?.remove(); draft = null; changed(); });

function show(view) {
  field?.remove(); field = null;
  marks.replaceChildren(...view.marks);
  marks.setAttribute('viewBox', `0 0 ${view.w} ${view.h}`);
  sheet.style.setProperty('--r', view.w / view.h);
  picture.src = view.src; picture.alt = view.alt;
  own = view.own; praised = view.praised;
  changed();
}
function back() {
  if (marks.childElementCount) { marks.lastElementChild.remove(); return changed(); }
  if (!earlier.length) return;
  show(earlier.pop());
  say('Your last picture is back.');
}
undo.addEventListener('click', back);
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
  field?.blur(); // Keeps text that was still being typed.
  draft?.node?.remove(); draft = null;
  const { width: w, height: h } = marks.viewBox.baseVal;
  earlier.push({ src: picture.src, alt: picture.alt, w, h, own, praised, marks: [...marks.children] });
  show({ src: url, alt: 'Your picture', w: test.naturalWidth || 1200, h: test.naturalHeight || 800, own: true, praised: false, marks: [] });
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
