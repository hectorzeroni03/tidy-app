import { state, update, allItems } from '../store.js';
import { suggestHome, giveHome } from '../suggest.js';
import { esc } from '../util.js';
import { go, ui } from '../app.js';

function results(q) {
  const query = q.trim().toLowerCase();
  const list = allItems().filter((r) => !query || r.item.toLowerCase().includes(query))
    .sort((a, b) => a.item.localeCompare(b.item));
  if (!list.length) {
    const opts = state.furniture.map((f) => f.spots.map((sp, i) =>
      `<option value="${f.id}|${i}">${esc(f.name)}: ${esc(sp.name)}</option>`).join('')).join('');
    const idea = suggestHome(q);
    const pick = `<label class="field">Home<select id="homePick">${opts}</select></label>
      <button class="btn ${idea ? '' : 'primary'}" data-act="addHome">Save as its home</button>`;
    if (!idea) return `<section class="card soft stack">
      <p><strong>"${esc(q.trim())}" doesn't have a home yet.</strong> For now, put it in the drop basket. Or pick a home for it:</p>
      ${pick}</section>`;
    return `<section class="card stack"><p class="muted small">Suggested home for "${esc(q.trim())}"</p>
      <div><div class="result-item">${esc(idea.furniture.name)}: ${esc(idea.spot)}</div>
      <div class="muted small">${esc(idea.room?.name || '')}</div></div>
      <button class="btn primary" data-act="takeIdea" data-id="${idea.furniture.id}" data-spot="${esc(idea.spot)}">Yes, it lives there</button>
      <details><summary>Pick another place</summary><div class="stack">${pick}</div></details></section>`;
  }
  return list.map((r) => `<article class="card result">
    <div class="result-item">${esc(r.item)}</div>
    <div class="result-home">${esc(r.furniture.name)}: ${esc(r.spot)}</div>
    <div class="row-between"><span class="muted small">${esc(r.room?.name || '')}</span>
      <button class="btn small" data-act="show" data-id="${r.furniture.id}" data-spot="${esc(r.spot)}">Show on map</button></div>
  </article>`).join('');
}

export function render(ui) {
  return `<header class="page-head"><h1>Where does it go?</h1></header>
  <label class="field">Type an item
    <input id="q" type="search" value="${esc(ui.query)}" placeholder="headphones, mail, cables…" data-input="q" autocomplete="off"></label>
  <div id="results" class="stack">${results(ui.query)}</div>`;
}

export const actions = {
  q(el) {
    // update results only, so the keyboard stays open
    ui.query = el.value;
    document.getElementById('results').innerHTML = results(el.value);
  },
  show(el) {
    const f = state.furniture.find((x) => x.id === el.dataset.id);
    go('space', { roomId: f.roomId, sel: f.id, found: f.id, foundSpot: el.dataset.spot });
  },
  takeIdea(el) {
    const q = document.getElementById('q').value.trim();
    if (q) update((s) => giveHome(s, el.dataset.id, el.dataset.spot, q));
  },
  addHome() {
    const q = document.getElementById('q').value.trim();
    const [fid, i] = document.getElementById('homePick').value.split('|');
    if (!q || !fid) return;
    update((s) => s.furniture.find((f) => f.id === fid).spots[+i].items.push(q));
  },
};
