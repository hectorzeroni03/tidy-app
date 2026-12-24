import { state, update, newId, FURNITURE_TYPES } from '../store.js';
import { esc } from '../util.js';
import { ROOM_TEMPLATES, fromTemplate } from '../templates.js';
import { turn } from '../facing.js';
import { makeLink } from '../share.js';
import { loadSetupForm, loadSetupActions } from './load-setup.js';
import { setUi, ui as UI, render as rerender } from '../app.js';

let three = null; // lazily loaded 3D module

function room(ui) { return state.rooms.find((r) => r.id === ui.roomId) || state.rooms[0]; }

function plan2d(r, ui) {
  const items = state.furniture.filter((f) => f.roomId === r.id);
  return `<div class="plan-wrap"><div class="plan" id="plan" style="aspect-ratio:${r.w} / ${r.d}" data-w="${r.w}" data-d="${r.d}">
    ${items.map((f) => {
      const t = FURNITURE_TYPES[f.type] || FURNITURE_TYPES.other;
      return `<button class="piece ${f.id === ui.sel ? 'sel' : ''}" data-piece="${f.id}"
        style="left:${f.x / r.w * 100}%;top:${f.y / r.d * 100}%;width:${f.w / r.w * 100}%;height:${f.d / r.d * 100}%;background:${t.color}"
        aria-label="${esc(f.name)}"><span>${esc(f.name)}</span>${state.messy[f.id] ? '<i class="messy-dot"></i>' : ''}
        ${f.id === ui.sel ? '<i class="handle" data-handle="1"></i>' : ''}</button>`;
    }).join('')}
  </div></div>
  <p class="muted small">Drag furniture to move it. Drag the corner handle to resize. Tap empty floor to deselect.</p>`;
}

function detail(f) {
  if (!f) return `<section class="card soft">Tap a piece of furniture to see what lives there.</section>`;
  return `<section class="card">
    <div class="row-between">
      <input class="title-input" value="${esc(f.name)}" data-change="rename" aria-label="Furniture name">
      <button class="btn small ${state.messy[f.id] ? 'warn-on' : 'warn'}" data-act="messy" aria-pressed="${!!state.messy[f.id]}">${state.messy[f.id] ? 'Messy now' : 'Mark messy'}</button>
    </div>
    <div class="stack">
    ${f.spots.map((sp, i) => `<div class="spot">
        <div class="row-between"><input class="spot-name" value="${esc(sp.name)}" data-change="spotName" data-i="${i}" aria-label="Spot name">
          <button class="link danger" data-act="delSpot" data-i="${i}" aria-label="Remove spot ${esc(sp.name)}">Remove</button></div>
        <div class="chips">${sp.items.map((it, j) => `<span class="chip item">${esc(it)}<button data-act="delItem" data-i="${i}" data-j="${j}" aria-label="Remove ${esc(it)}">×</button></span>`).join('')}</div>
        <form class="inline" data-i="${i}"><input placeholder="Add an item that lives here" aria-label="New item for ${esc(sp.name)}"><button class="btn small">Add</button></form>
      </div>`).join('')}
    </div>
    <form class="inline" data-newspot="1"><input placeholder="New spot, like 'Top drawer'" aria-label="New spot"><button class="btn small">Add spot</button></form>
    <details><summary>Size and type</summary>
      <div class="grid3">
        <label class="field">Width (cm)<input type="number" min="10" value="${f.w}" data-change="dim" data-k="w"></label>
        <label class="field">Depth (cm)<input type="number" min="5" value="${f.d}" data-change="dim" data-k="d"></label>
        <label class="field">Height (cm)<input type="number" min="5" value="${f.h}" data-change="dim" data-k="h"></label>
      </div>
      <label class="field">Type<select data-change="type">${Object.entries(FURNITURE_TYPES).map(([k, t]) =>
        `<option value="${k}" ${k === f.type ? 'selected' : ''}>${t.label}</option>`).join('')}</select></label>
      <div class="row"><button class="btn small" data-act="rotate">Turn 90°</button>
      <button class="btn small danger" data-act="delete">Delete furniture</button></div>
    </details>
  </section>`;
}

const templatePicker = () => `<section class="card stack">
  <div class="row-between"><h2>Add a room</h2>${state.rooms.length ? '<button class="link" data-act="closeAdd">Cancel</button>' : ''}</div>
  <p class="muted small">Templates come with furniture and suggested homes. You can change everything.</p>
  <div class="grid2">${Object.entries(ROOM_TEMPLATES).map(([k, t]) => `<button class="btn" data-act="addTemplate" data-key="${k}">${t.label}</button>`).join('')}</div>
  <button class="btn small" data-act="addEmpty">Empty room</button>
</section>`;

const shareCard = () => `<section class="card stack">
  <h2>Set this up for someone else</h2>
  <p class="muted small">Build the rooms here, then send them as a link. It includes every room, what lives where, and the reset spots from Settings. Anyone with the link can see them. Your streak, photos and rewards are not included.</p>
  ${state.rooms.length ? '<button class="btn primary" data-act="share">Send these rooms</button><p class="small" id="shareNote" role="status" hidden></p>' : ''}
  <details><summary>Load rooms someone sent you</summary><div class="stack">${loadSetupForm()}
    <button class="btn" data-act="pasteSetup">Paste my rooms</button></div></details>
</section>`;

export function render(ui) {
  const r = room(ui);
  if (!r) return `<header class="page-head"><h1>My space</h1></header>${templatePicker()}${shareCard()}`;
  ui.roomId = r.id;
  const sel = state.furniture.find((f) => f.id === ui.sel && f.roomId === r.id);
  return `<header class="page-head"><h1>My space</h1></header>
  <div class="chips">${state.rooms.map((x) => `<button class="chip ${x.id === r.id ? 'on' : ''}" data-act="room" data-id="${x.id}">${esc(x.name)}</button>`).join('')}
    <button class="chip add" data-act="addRoom">+ Room</button></div>
  ${ui.addingRoom ? templatePicker() : ''}
  <div class="seg" role="group" aria-label="View">
    <button class="${ui.mode === '3d' ? 'on' : ''}" data-act="mode" data-mode="3d">3D view</button>
    <button class="${ui.mode === '2d' ? 'on' : ''}" data-act="mode" data-mode="2d">2D plan (edit)</button>
  </div>
  ${ui.mode === '3d' ? `<div class="scene" id="scene"><p class="muted center">Loading 3D view…</p></div>
    <p class="muted small">Drag to spin, pinch or scroll to zoom. Tap furniture to see what lives there.</p>` : plan2d(r, ui)}
  ${detail(sel)}
  <section class="card">
    <h2>Add furniture</h2>
    <div class="row"><select id="newType" aria-label="Furniture type">${Object.entries(FURNITURE_TYPES).map(([k, t]) => `<option value="${k}">${t.label}</option>`).join('')}</select>
    <button class="btn primary" data-act="addPiece">Add to ${esc(r.name)}</button></div>
  </section>
  <details class="card"><summary>Room settings</summary>
    <label class="field">Room name<input value="${esc(r.name)}" data-change="roomName"></label>
    <div class="grid3">
      <label class="field">Width (cm)<input type="number" min="100" value="${r.w}" data-change="roomDim" data-k="w"></label>
      <label class="field">Depth (cm)<input type="number" min="100" value="${r.d}" data-change="roomDim" data-k="d"></label>
    </div>
    ${state.rooms.length > 1 ? `<button class="btn small danger" data-act="delRoom">Delete this room</button>` : ''}
  </details>
  ${shareCard()}`;
}

export async function mount(root, ui) {
  root.querySelectorAll('form.inline').forEach((form) => form.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = form.querySelector('input').value.trim();
    if (!val) return;
    withSel((f) => { if (form.dataset.newspot) f.spots.push({ name: val, items: [] }); else f.spots[+form.dataset.i].items.push(val); });
  }));
  if (ui.mode === '2d') return mountPlan(root, ui);
  const host = root.querySelector('#scene');
  try {
    three = three || await import('../three-view.js');
    if (UI.tab !== 'space' || UI.mode !== '3d' || !host.isConnected) return;
    three.show(host, room(ui), state.furniture.filter((f) => f.roomId === room(ui).id), ui.sel, state.messy,
      (id) => setUi({ sel: id }));
  } catch (err) {
    console.error(err);
    host.innerHTML = '<p class="muted center">The 3D view could not load on this device. Use the 2D plan instead.</p>';
  }
}
export function unmount() { three && three.hide(); }

function mountPlan(root, ui) {
  const plan = root.querySelector('#plan');
  if (!plan) return;
  const r = room(ui);
  let drag = null;
  plan.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-piece]');
    if (!el) { if (e.target === plan) setUi({ sel: null }); return; }
    const f = state.furniture.find((x) => x.id === el.dataset.piece);
    const rect = plan.getBoundingClientRect();
    drag = { el, f, sx: e.clientX, sy: e.clientY, k: r.w / rect.width, x: f.x, y: f.y, w: f.w, d: f.d,
      resize: !!e.target.dataset.handle, moved: false };
    el.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  plan.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = (e.clientX - drag.sx) * drag.k, dy = (e.clientY - drag.sy) * drag.k;
    if (Math.abs(dx) + Math.abs(dy) > 2) drag.moved = true;
    const st = drag.el.style;
    if (drag.resize) {
      drag.nw = Math.max(10, Math.min(r.w - drag.x, Math.round(drag.w + dx)));
      drag.nd = Math.max(5, Math.min(r.d - drag.y, Math.round(drag.d + dy)));
      st.width = drag.nw / r.w * 100 + '%'; st.height = drag.nd / r.d * 100 + '%';
    } else {
      drag.nx = Math.max(0, Math.min(r.w - drag.w, Math.round(drag.x + dx)));
      drag.ny = Math.max(0, Math.min(r.d - drag.d, Math.round(drag.y + dy)));
      st.left = drag.nx / r.w * 100 + '%'; st.top = drag.ny / r.d * 100 + '%';
    }
  });
  const end = () => {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.moved) { setUi({ sel: d.f.id }); return; }
    update((s) => {
      const f = s.furniture.find((x) => x.id === d.f.id);
      if (d.resize) { f.w = d.nw ?? f.w; f.d = d.nd ?? f.d; } else { f.x = d.nx ?? f.x; f.y = d.ny ?? f.y; }
    });
    UI.sel = d.f.id;
  };
  plan.addEventListener('pointerup', end);
  plan.addEventListener('pointercancel', end);
}

function withSel(fn) {
  update((s) => { const f = s.furniture.find((x) => x.id === UI.sel); if (f) fn(f, s); });
}

export const actions = {
  room(el) { setUi({ roomId: el.dataset.id, sel: null }); },
  mode(el) { setUi({ mode: el.dataset.mode }); },
  ...loadSetupActions,
  async share() {
    const url = await makeLink();
    const note = document.getElementById('shareNote');
    try {
      if (navigator.share) { await navigator.share({ title: 'Your rooms in Tidy', url }); return; }
      await navigator.clipboard.writeText(url);
      note.textContent = 'Link copied. Paste it into a message.';
      note.hidden = false;
    } catch (e) {
      if (e.name !== 'AbortError') prompt('Copy this link and send it', url);
    }
  },
  addRoom() { setUi({ addingRoom: !UI.addingRoom }); },
  closeAdd() { setUi({ addingRoom: false }); },
  addTemplate(el) {
    const { room: r, furniture } = fromTemplate(el.dataset.key, state.rooms.map((x) => x.name));
    update((s) => { s.rooms.push(r); s.furniture.push(...furniture); });
    setUi({ roomId: r.id, sel: null, addingRoom: false });
  },
  addEmpty() {
    const name = prompt('Room name', 'Closet');
    if (!name) return;
    const id = newId('room');
    update((s) => s.rooms.push({ id, name, w: 300, d: 300 }));
    setUi({ roomId: id, sel: null, addingRoom: false });
  },
  delRoom() {
    const r = room(UI);
    if (!confirm(`Delete ${r.name} and everything in it?`)) return;
    update((s) => { s.rooms = s.rooms.filter((x) => x.id !== r.id); s.furniture = s.furniture.filter((f) => f.roomId !== r.id); });
    setUi({ roomId: state.rooms[0]?.id, sel: null });
  },
  roomName(el) { const r = room(UI); update(() => { r.name = el.value.trim() || r.name; }); },
  roomDim(el) { const r = room(UI); const v = Math.max(100, +el.value || 0); update(() => { r[el.dataset.k] = v; }); },
  addPiece() {
    const type = document.getElementById('newType').value, t = FURNITURE_TYPES[type], r = room(UI), id = newId('f');
    update((s) => s.furniture.push({ id, roomId: r.id, type, name: t.label, x: Math.max(0, (r.w - t.w) / 2), y: Math.max(0, (r.d - t.d) / 2), w: t.w, d: t.d, h: t.h, spots: [] }));
    setUi({ sel: id, mode: '2d' });
  },
  rename(el) { withSel((f) => { f.name = el.value.trim() || f.name; }); },
  messy() { update((s) => { if (s.messy[UI.sel]) delete s.messy[UI.sel]; else s.messy[UI.sel] = true; }); },
  spotName(el) { withSel((f) => { f.spots[+el.dataset.i].name = el.value.trim() || f.spots[+el.dataset.i].name; }); },
  delSpot(el) { withSel((f) => { f.spots.splice(+el.dataset.i, 1); }); },
  delItem(el) { withSel((f) => { f.spots[+el.dataset.i].items.splice(+el.dataset.j, 1); }); },
  dim(el) { withSel((f) => { f[el.dataset.k] = Math.max(5, +el.value || f[el.dataset.k]); }); },
  type(el) { withSel((f) => { f.type = el.value; }); },
  rotate() { withSel((f, s) => { const r = room(UI); turn(f, r, s.furniture.filter((x) => x.roomId === r.id)); }); },
  delete() {
    const f = state.furniture.find((x) => x.id === UI.sel);
    if (!f || !confirm(`Delete ${f.name}?`)) return;
    update((s) => { s.furniture = s.furniture.filter((x) => x.id !== f.id); delete s.messy[f.id]; });
    setUi({ sel: null });
  },
};
