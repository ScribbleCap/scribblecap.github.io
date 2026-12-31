// Shows the mark each tool makes. Keys work only while focus is inside the
// tools section, so they never clash with browser or assistive-tech shortcuts.
const section = document.getElementById('tools');
const about = document.getElementById('about');
const buttons = [...section.querySelectorAll('[data-tool]')];

function show(button) {
  for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
  for (const mark of section.querySelectorAll('[data-mark]')) {
    mark.toggleAttribute('hidden', mark.dataset.mark !== button.dataset.tool);
  }
  about.textContent = button.dataset.about;
}

for (const button of buttons) button.addEventListener('click', () => { button.focus(); show(button); });

section.addEventListener('keydown', event => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const button = buttons.find(candidate => candidate.dataset.key === event.key.toLowerCase());
  if (!button) return;
  event.preventDefault();
  button.focus();
  show(button);
});
