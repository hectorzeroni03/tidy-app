import { state, update, replaceAll, newId } from '../store.js';
import { esc, DAYS } from '../util.js';
import { stepPieces } from '../reset.js';
import { unit } from '../units.js';

// Which furniture a reset spot clears. "Automatic" goes by the names, and says what it found.
function pieceSelect(r, i) {
  const auto = stepPieces({ ...r, piece: undefined })[0];
  const opt = (v, label) => `<option value="${esc(v)}" ${v === (r.piece || '') ? 'selected' : ''}>${esc(label)}</option>`;
  return `<label class="field small">Clears the mess on<select data-change="spotPiece" data-i="${i}">
    ${opt('', auto ? `${auto.name} (matched by name)` : 'Nothing matched by name')}
    ${state.rooms.map((room) => `<optgroup label="${esc(room.name)}">${state.furniture.filter((f) => f.roomId === room.id && f.type !== 'door').map((f) => opt(f.id, f.name)).join('')}</optgroup>`).join('')}
    ${opt('none', 'Nothing')}</select></label>`;
}

export function render() {
  return `<header class="page-head"><h1>Settings</h1></header>
  <section class="card">
    <label class="field">Your goal<input value="${esc(state.goal)}" data-change="goal"></label>
  </section>
  <section class="card">
    <h2>Tonight's reset spots</h2>
    <p class="muted small">Keep it short. Three spots is plenty.</p>
    <div class="stack">${state.resetSpots.map((r, i) => `<div class="spot">
      <div class="row-between"><input class="spot-name" value="${esc(r.title)}" data-change="spotTitle" data-i="${i}" aria-label="Spot name">
        <button class="link danger" data-act="delSpot" data-i="${i}">Remove</button></div>
      <textarea rows="2" data-change="spotSteps" data-i="${i}" aria-label="What to do at ${esc(r.title)}">${esc(r.steps)}</textarea>
      ${pieceSelect(r, i)}
    </div>`).join('')}</div>
    <button class="btn small" data-act="addSpot">Add a spot</button>
  </section>
  <section class="card">
    <h2>Rewards</h2>
    <p class="muted small">Stanley can fill these in with real rewards.</p>
    <div class="stack">${state.rewards.map((r, i) => `<div class="row reward-edit">
      <input type="number" min="1" value="${r.days}" data-change="rDays" data-i="${i}" aria-label="Streak days">
      <span class="muted">days:</span>
      <input value="${esc(r.name)}" data-change="rName" data-i="${i}" aria-label="Reward">
      <button class="link danger" data-act="delReward" data-i="${i}" aria-label="Remove reward">×</button></div>`).join('')}</div>
    <button class="btn small" data-act="addReward">Add a reward</button>
  </section>
  <section class="card">
    <label class="field">Drop basket day<select data-change="dropDay">${DAYS.map((d, i) => `<option value="${i}" ${i === state.dropDay ? 'selected' : ''}>${d}</option>`).join('')}</select></label>
  </section>
  <section class="card">
    <label class="field">Show sizes in<select data-change="units"><option value="in" ${unit() === 'in' ? 'selected' : ''}>Feet and inches</option><option value="cm" ${unit() === 'cm' ? 'selected' : ''}>Centimeters</option></select></label>
  </section>
  <section class="card">
    <h2>Nudges</h2>
    <p class="small">The best nudge is one that shows up when you're already on your phone. On iPhone you can set that up with the Shortcuts app:</p>
    <ol class="small">
      <li>Open <strong>Shortcuts</strong>, tap <strong>Automation</strong>, then <strong>+</strong>.</li>
      <li>Choose <strong>App</strong>, pick <strong>TikTok</strong>, and select <strong>Is Opened</strong>. Choose <strong>Run Immediately</strong>.</li>
      <li>Add the action <strong>Open URLs</strong> with this app's web address, or <strong>Show Notification</strong> with "5-minute reset?".</li>
      <li>Optional: add an <strong>If</strong> on the current time so it only runs after 9 PM.</li>
    </ol>
  </section>
  <section class="card">
    <h2>Backup</h2>
    <p class="muted small">Your data is saved on this device only. Make a backup now and then, or to move to another device. Photos are not included.</p>
    <div class="row"><button class="btn small" data-act="export">Save a backup</button>
    <label class="btn small file">Restore a backup<input type="file" accept="application/json" data-change="import" hidden></label></div>
  </section>`;
}

const at = (el) => +el.dataset.i;
export const actions = {
  goal(el) { update((s) => { s.goal = el.value.trim() || s.goal; }); },
  spotTitle(el) { update((s) => { s.resetSpots[at(el)].title = el.value.trim() || s.resetSpots[at(el)].title; }); },
  spotSteps(el) { update((s) => { s.resetSpots[at(el)].steps = el.value.trim(); }); },
  spotPiece(el) { update((s) => { if (el.value) s.resetSpots[at(el)].piece = el.value; else delete s.resetSpots[at(el)].piece; }); },
  delSpot(el) { update((s) => { s.resetSpots.splice(at(el), 1); }); },
  addSpot() { update((s) => s.resetSpots.push({ id: newId('r'), title: 'New spot', steps: 'What goes where' })); },
  rDays(el) { update((s) => { s.rewards[at(el)].days = Math.max(1, +el.value || 1); }); },
  rName(el) { update((s) => { s.rewards[at(el)].name = el.value.trim() || s.rewards[at(el)].name; }); },
  delReward(el) { update((s) => { s.rewards.splice(at(el), 1); }); },
  addReward() { update((s) => s.rewards.push({ id: newId('w'), days: 60, name: 'New reward' })); },
  units(el) { update((s) => { s.units = el.value; }); },
  dropDay(el) { update((s) => { s.dropDay = +el.value; }); },
  export() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `tidy-backup-${new Date().toISOString().slice(0, 10)}.json` });
    a.click();
  },
  async import(el) {
    const file = el.files && el.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || !Array.isArray(data.rooms)) throw new Error('bad');
      if (confirm('Replace everything on this device with this backup?')) replaceAll(data);
    } catch { alert('That file is not a Tidy backup.'); }
  },
};
