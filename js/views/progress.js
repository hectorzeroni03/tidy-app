import { state, update, streak, bestStreak, dayKey, newId, CLEAN_TYPES } from '../store.js';
import { putPhoto, deletePhoto, shrink, photoUrl } from '../photos.js';
import { esc, plural, fmtDate } from '../util.js';
import { REWARDS, has, shown, preview } from '../rewards.js';
import { choices, lookActions } from './decorate.js';
import { go, setUi } from '../app.js';

function areas() {
  const names = new Set(state.photos.map((p) => p.spot));
  state.resetSpots.forEach((r) => names.add(r.title));
  return [...names];
}

export function render(ui) {
  const s = streak();
  const now = new Date(), monthPrefix = dayKey(now).slice(0, 7);
  const counts = CLEAN_TYPES.map((c) => ({ ...c, n: Object.entries(state.log).filter(([k, v]) => k.startsWith(monthPrefix) && v.includes(c.id)).length }));
  const best = bestStreak();
  const area = ui.photoArea || areas()[0];
  const shots = state.photos.filter((p) => p.spot === area).sort((a, b) => a.date.localeCompare(b.date));
  return `
  <header class="page-head"><h1>Progress</h1></header>
  <section class="card">
    <div class="stats">
      <div><div class="big">${s}</div><div class="muted">current streak</div></div>
      <div><div class="big">${best}</div><div class="muted">best streak</div></div>
    </div>
    <h3>This month</h3>
    <div class="legend">${counts.map((c) => `<span><i style="background:${c.color}"></i>${c.label}: ${c.n}</span>`).join('')}</div>
  </section>
  <section class="card">
    <h2>Rewards</h2>
    <p class="muted small">${preview ? 'Preview: everything shows as unlocked. Your real streak has not changed.' : 'Each one unlocks when your streak gets there. What you unlock is yours, even if you miss a night.'}</p>
    <div class="stack">${REWARDS.map(shown).map((r) => { const got = has(r.id); return `<div class="reward ${got ? 'got' : 'locked'}">
      <span class="icon" aria-hidden="true">${r.icon}</span><div><strong>${r.name}</strong><small>${r.text}</small></div>
      ${!got ? `<span>${plural(r.days - s, 'day', 'days')} to go</span>` : r.id === 'calm' ? '<span>Unlocked</span>' : `<button class="link" data-act="seeReward" aria-label="See it: ${r.name}">See it</button>`}</div>
      ${got && r.id === 'calm' ? `<div class="reward-more">${choices('colors')}</div>` : ''}`; }).join('')}</div>
  </section>
  <section class="card">
    <h2>Before and after</h2>
    <div class="chips">${areas().map((a) => `<button class="chip ${a === area ? 'on' : ''}" data-act="area" data-area="${esc(a)}">${esc(a)}</button>`).join('')}</div>
    ${shots.length >= 2 ? `<div class="compare">
        <figure><img data-photo="${shots[0].id}" alt="First photo of ${esc(area)}"><figcaption>${fmtDate(shots[0].date)}</figcaption></figure>
        <figure><img data-photo="${shots.at(-1).id}" alt="Latest photo of ${esc(area)}"><figcaption>${fmtDate(shots.at(-1).date)}</figcaption></figure>
      </div>` : ''}
    ${shots.length === 1 ? `<div class="compare one"><figure><img data-photo="${shots[0].id}" alt="Photo of ${esc(area)}"><figcaption>${fmtDate(shots[0].date)}. Add another to compare.</figcaption></figure></div>` : ''}
    ${shots.length === 0 && area ? `<p class="muted">No photos of ${esc(area)} yet. Snap one now as your "before".</p>` : ''}
    <label class="btn primary file">Take a photo of ${esc(area || 'this spot')}
      <input type="file" accept="image/*" capture="environment" data-change="addPhoto" data-area="${esc(area || 'Room')}" hidden></label>
    ${shots.length ? `<details><summary>All ${shots.length} photos</summary><div class="thumbs">${shots.map((p) =>
      `<figure><img data-photo="${p.id}" alt="${esc(area)} on ${fmtDate(p.date)}"><figcaption>${fmtDate(p.date)}
       <button class="link danger" data-act="delPhoto" data-id="${p.id}">Delete</button></figcaption></figure>`).join('')}</div></details>` : ''}
  </section>`;
}

export function mount(root) {
  root.querySelectorAll('img[data-photo]').forEach(async (img) => {
    const u = await photoUrl(img.dataset.photo);
    if (u) img.src = u;
  });
}

export const actions = {
  ...lookActions,
  seeReward() { go('space', { mode: '3d', sel: null, found: null }); },
  area(el) { setUi({ photoArea: el.dataset.area }); },
  async addPhoto(el) {
    const file = el.files && el.files[0];
    if (!file) return;
    const blob = await shrink(file);
    const id = newId('p');
    await putPhoto(id, blob);
    update((s) => s.photos.push({ id, spot: el.dataset.area, date: dayKey() }));
  },
  async delPhoto(el) {
    if (!confirm('Delete this photo?')) return;
    await deletePhoto(el.dataset.id);
    update((s) => { s.photos = s.photos.filter((p) => p.id !== el.dataset.id); });
  },
};
