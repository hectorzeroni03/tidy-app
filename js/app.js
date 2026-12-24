import { state, subscribe, save } from './store.js';
import { growRoom } from './layout.js';
import * as tonight from './views/tonight.js';
import * as progress from './views/progress.js';
import * as find from './views/find.js';
import * as space from './views/space.js';
import * as settings from './views/settings.js';
import { watchForUpdates } from './update.js';

const VIEWS = { tonight, progress, find, space, settings };
const TABS = [
  ['tonight', 'Tonight', '<path d="M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z"/>'],
  ['progress', 'Progress', '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
  ['find', 'Find', '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'],
  ['space', 'My space', '<path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21v-7h6v7"/>'],
  ['settings', 'Settings', '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'],
];

// UI state that is not saved
export const ui = {
  tab: (location.hash.slice(1) in VIEWS) ? location.hash.slice(1) : 'tonight',
  roomId: state.rooms[0]?.id, sel: null, mode: '3d', query: '', found: null, foundSpot: null, flash: null, dayDetail: null,
};

const main = document.getElementById('main');
const nav = document.getElementById('nav');
let current = null;

export function go(tab, patch = {}) {
  Object.assign(ui, patch, { tab });
  history.replaceState(null, '', '#' + tab);
  render(true);
}
export function setUi(patch) { Object.assign(ui, patch); render(); }

export function render(scrollTop = false) {
  const view = VIEWS[ui.tab];
  if (current && current !== view && current.unmount) current.unmount();
  current = view;
  main.innerHTML = view.render(ui);
  view.mount && view.mount(main, ui);
  nav.innerHTML = TABS.map(([id, label, icon]) => `<button class="tab ${id === ui.tab ? 'on' : ''}" data-tab="${id}" aria-label="${label}">
    <svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg><span>${label}</span></button>`).join('');
  if (scrollTop) window.scrollTo(0, 0);
}

nav.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab, { found: null }); });
main.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = current.actions && current.actions[el.dataset.act];
  if (fn) fn(el, e);
});
main.addEventListener('change', (e) => {
  const el = e.target.closest('[data-change]');
  if (!el) return;
  const fn = current.actions && current.actions[el.dataset.change];
  if (fn) fn(el, e);
});
main.addEventListener('input', (e) => {
  const el = e.target.closest('[data-input]');
  if (!el) return;
  const fn = current.actions && current.actions[el.dataset.input];
  if (fn) fn(el, e);
});

subscribe(() => render());
window.addEventListener('focus', () => render()); // a new day may have started
render();

watchForUpdates();
// Rooms could once be made smaller than a piece in them.
state.rooms.forEach((r) => growRoom(r, state.furniture.filter((f) => f.roomId === r.id)));
save();
