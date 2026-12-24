import { state, update, newId, FURNITURE_TYPES, TYPE_LIST } from '../store.js';
import { esc } from '../util.js';
import { ROOM_TEMPLATES, fromTemplate } from '../templates.js';
import { facing } from '../facing.js';
import { unit, toUnit, fromUnit, STEP, showDims } from '../units.js';
import { SIZES, pieceSize, resizePiece, roomSize, resizeRoom, setRoomDims, fitRoom, growRoom, turn, keepInside, settle, snapDoor, isDoor, lift, raise, lower, sharesSpot } from '../layout.js';
import { ideasFor, giveHome } from '../suggest.js';
import { makeLink } from '../share.js';
import { decor } from '../rewards.js';
import { decorateCard, lookActions } from './decorate.js';
import { loadSetupForm, loadSetupActions } from './load-setup.js';
import { setUi, ui as UI, render as rerender } from '../app.js';

let three = null; // lazily loaded 3D module

function room(ui) { return state.rooms.find((r) => r.id === ui.roomId) || state.rooms[0]; }

const NO_BACK = ['table', 'basket', 'bin', 'ottoman', 'other']; // look the same from every side

function plan2d(r, ui) {
  const items = state.furniture.filter((f) => f.roomId === r.id);
  // Every room is drawn at the same scale, so a bed looks the same size wherever it is.
  const widest = Math.max(400, ...state.rooms.map((x) => x.w)) + 30; // leaves room to drag the wall out
  return `<div class="plan-wrap"><div class="plan" id="plan" style="width:${r.w / widest * 100}%;aspect-ratio:${r.w} / ${r.d}" data-w="${r.w}" data-d="${r.d}">
    ${[...items].sort((a, b) => (a.up || 0) - (b.up || 0)).map((f) => {
      const t = FURNITURE_TYPES[f.type] || FURNITURE_TYPES.other;
      return `<button class="piece ${NO_BACK.includes(f.type) ? '' : 'back' + facing(f, r, items)} ${f.w < 60 ? 'tight' : ''} ${f.id === ui.sel ? 'sel' : ''} ${Math.min(f.w, f.d) < 20 ? 'thin' : ''} ${f.diag ? 'diag' : ''} ${f.up ? 'raised' : ''} ${f.id === ui.found ? 'found' : ''}" data-piece="${f.id}"
        style="left:${f.x / r.w * 100}%;top:${f.y / r.d * 100}%;width:${f.w / r.w * 100}%;height:${f.d / r.d * 100}%;background:${t.color}"
        aria-label="${esc(f.name)}"><span>${esc(f.name)}</span>${state.messy[f.id] ? '<i class="messy-dot"></i>' : ''}${f.id === ui.sel && !isDoor(f) ? ['e', 's', 'se'].map((h) => `<i class="handle ${h}" data-handle="${h}"></i>`).join('') : ''}</button>`;
    }).join('')}
    <i class="wall e" data-wall="e"></i><i class="wall s" data-wall="s"></i>
  </div></div>
  <p class="muted small">Drag furniture to move it. Tap a piece to turn it, or to resize it with the green dots. Drag the right or bottom wall to resize the room.</p>`;
}

// A shelf above a clothes rail: which level a piece is on, and what else is in the same spot.
function levelRow(f) {
  const mates = sharesSpot(f, state.furniture.filter((x) => x.roomId === f.roomId));
  const button = (up, label) => `<button class="${!!f.up === up ? 'on' : ''}" data-act="level" data-up="${up ? 1 : ''}" aria-pressed="${!!f.up === up}">${label}</button>`;
  return `<div class="seg" role="group" aria-label="Level">${button(false, 'On the floor')}${button(true, 'Raised')}</div>
    ${f.up ? `<div class="level">${stepper('Off the floor', f.up, 'dim', 'up')}</div>` : ''}
    ${mates.length ? `<div class="chips level">${mates.map((x) => `<button class="chip" data-act="pickPiece" data-id="${x.id}">${(x.up || 0) > (f.up || 0) ? 'Above' : 'Below'}: ${esc(x.name)}</button>`).join('')}</div>` : ''}`;
}

const sizeButtons = (act, now, label) => `<div class="seg three" role="group" aria-label="${label}">${SIZES.map(([id, name]) =>
  `<button class="${id === now ? 'on' : ''}" data-act="${act}" data-size="${id}" aria-pressed="${id === now}">${name}</button>`).join('')}</div>`;

function doorDetail(f) {
  return `<section class="card stack"><h2>${esc(f.name)}</h2>
    <p class="muted small">Drag it along any wall in the 2D plan. It snaps to the nearest wall.</p>
    <button class="btn small danger" data-act="delete">Delete door</button></section>`;
}

// - and + buttons around a number you can also type
const stepper = (label, cm, act, k) => `<div class="stepper"><span>${label}</span>
  <button class="btn small" data-act="${act}Step" data-k="${k}" data-by="-1" aria-label="Less ${label.toLowerCase()}">−</button>
  <input type="number" inputmode="numeric" min="1" value="${toUnit(cm)}" data-change="${act}" data-k="${k}" aria-label="${label} in ${unit() === 'in' ? 'inches' : 'cm'}">
  <button class="btn small" data-act="${act}Step" data-k="${k}" data-by="1" aria-label="More ${label.toLowerCase()}">+</button>
  <span class="muted small">${unit()}</span></div>`;
// Sections that stay open while the page redraws
const keep = (key) => `data-keep="${key}" ${opened.has(key) ? 'open' : ''}`;
const opened = new Set();
const isSideways = (f) => facing(f, room(UI), state.furniture.filter((x) => x.roomId === f.roomId)) % 2 === 1;

function detail(f) {
  if (!f) return `<section class="card soft">Tap a piece of furniture to see what lives there.</section>`;
  if (isDoor(f)) return doorDetail(f);
  const ideas = ideasFor(f), side = isSideways(f);
  return `<section class="card">
    <div class="row-between">
      <input class="title-input" value="${esc(f.name)}" data-change="rename" aria-label="Furniture name">
      <button class="btn small ${state.messy[f.id] ? 'warn-on' : 'warn'}" data-act="messy" aria-pressed="${!!state.messy[f.id]}">${state.messy[f.id] ? 'Messy now' : 'Mark messy'}</button>
    </div>
    <div class="row tools"><button class="btn small turn" data-act="rotate" data-by="-1" aria-label="Turn left 45 degrees">↺</button>
      <button class="btn small turn" data-act="rotate" data-by="1" aria-label="Turn right 45 degrees">↻</button>
      ${sizeButtons('pieceSize', pieceSize(f), 'Furniture size')}</div>
    ${levelRow(f)}
    <details ${keep('size')}><summary>Custom size: ${side ? showDims(f.d, f.w) : showDims(f.w, f.d)}</summary><div class="stack">
      ${stepper('Width', side ? f.d : f.w, 'dim', 'w')}${stepper('Depth', side ? f.w : f.d, 'dim', 'd')}${stepper('Height', f.h, 'dim', 'h')}</div></details>
    <div class="stack" id="spots">
    ${f.spots.map((sp, i) => `<div class="spot ${f.id === UI.found && sp.name === UI.foundSpot ? 'found' : ''}">
        <div class="row-between">${f.spots.length > 1 ? `<button class="grip" data-grip="${i}" aria-label="Move ${esc(sp.name)}. Drag, or use the up and down arrow keys.">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14M5 15h14"/></svg></button>` : ''}<input class="spot-name" value="${esc(sp.name)}" data-change="spotName" data-i="${i}" aria-label="Spot name">
          <button class="link danger" data-act="delSpot" data-i="${i}" aria-label="Remove spot ${esc(sp.name)}">Remove</button></div>
        <div class="chips">${sp.items.map((it, j) => `<span class="chip item">${esc(it)}<button data-act="delItem" data-i="${i}" data-j="${j}" aria-label="Remove ${esc(it)}">×</button></span>`).join('')}</div>
        <form class="inline" data-i="${i}"><input placeholder="Add an item that lives here" aria-label="New item for ${esc(sp.name)}"><button class="btn small">Add</button></form>
      </div>`).join('')}
    </div>
    ${ideas.length ? `<h3>Often kept here</h3><div class="chips">${ideas.map((x) =>
      `<button class="chip add" data-act="takeIdea" data-spot="${esc(x.spot)}" data-item="${esc(x.item)}">+ ${esc(x.item)}</button>`).join('')}</div>` : ''}
    <form class="inline" data-newspot="1"><input placeholder="New spot, like 'Top drawer'" aria-label="New spot"><button class="btn small">Add spot</button></form>
    <button class="btn small copy" data-act="duplicate">Duplicate</button>
    <details ${keep('type')}><summary>Type and delete</summary>
      <label class="field">Type<select data-change="type">${TYPE_LIST.map(([k, t]) =>
        `<option value="${k}" ${k === f.type ? 'selected' : ''}>${t.label}</option>`).join('')}</select></label>
      <button class="btn small danger" data-act="delete">Delete furniture</button>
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
    <p class="muted small">Drag to spin, pinch or scroll to zoom. Tap furniture to see what lives there.</p>${decorateCard(keep('decorate'))}` : plan2d(r, ui)}
  ${detail(sel)}
  <section class="card">
    <h2>Add furniture</h2>
    <div class="row add-row"><select id="newType" aria-label="Furniture type">${TYPE_LIST.map(([k, t]) => `<option value="${k}">${t.label}</option>`).join('')}</select>
    <button class="btn primary" data-act="addPiece">Add to ${esc(r.name)}</button></div>
  </section>
  <details class="card" ${keep('room')}><summary>Room settings</summary>
    <label class="field">Room name<input value="${esc(r.name)}" data-change="roomName"></label>
    <h3>Room size</h3>
    ${sizeButtons('roomSize', roomSize(r), 'Room size')}
    <p class="muted small">${ui.roomNote || 'A rough match is fine. Furniture moves to fit.'}</p>
    <details ${keep('roomExact')}><summary>Custom size: ${showDims(r.w, r.d)}</summary><div class="stack">
      ${stepper('Width', r.w, 'roomDim', 'w')}${stepper('Depth', r.d, 'roomDim', 'd')}</div></details>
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
  root.querySelectorAll('details[data-keep]').forEach((el) => el.addEventListener('toggle', () => opened[el.open ? 'add' : 'delete'](el.dataset.keep)));
  mountSpots(root);
  if (ui.mode === '2d') return mountPlan(root, ui);
  const host = root.querySelector('#scene');
  try {
    three = three || await import('../three-view.js');
    if (UI.tab !== 'space' || UI.mode !== '3d' || !host.isConnected) return;
    three.show(host, room(ui), state.furniture.filter((f) => f.roomId === room(ui).id), ui.sel, state.messy,
      (id) => setUi({ sel: id, found: null }), ui.found, decor());
  } catch (err) {
    console.error(err);
    host.innerHTML = '<div class="center"><p class="muted">The 3D view could not load.</p><button class="btn" data-act="reload">Try again</button><p class="muted small">If it keeps happening, use the 2D plan.</p></div>';
  }
}
export function unmount() { three && three.hide(); }

function moveSpot(from, to) {
  withSel((f) => { if (to >= 0 && to < f.spots.length) f.spots.splice(to, 0, ...f.spots.splice(from, 1)); });
}

// Drag a spot by its grip to change the order.
function mountSpots(root) {
  const list = root.querySelector('#spots');
  if (!list) return;
  const rows = [...list.children];
  list.querySelectorAll('.grip').forEach((grip) => {
    const from = +grip.dataset.grip, row = rows[from];
    let startY = null, to = from, boxes;
    grip.addEventListener('pointerdown', (e) => {
      grip.setPointerCapture(e.pointerId);
      startY = e.clientY; to = from; boxes = rows.map((x) => x.getBoundingClientRect());
      row.classList.add('dragging');
      e.preventDefault();
    });
    grip.addEventListener('pointermove', (e) => {
      if (startY === null) return;
      const dy = e.clientY - startY, mid = boxes[from].top + boxes[from].height / 2 + dy;
      to = boxes.filter((b, i) => i !== from && mid > b.top + b.height / 2).length;
      const step = boxes[from].height + 8;
      rows.forEach((x, i) => { x.style.transform = `translateY(${i === from ? dy : i > from && i <= to ? -step : i < from && i >= to ? step : 0}px)`; });
    });
    const end = (e) => {
      if (startY === null) return;
      startY = null;
      row.classList.remove('dragging');
      rows.forEach((x) => { x.style.transform = ''; });
      if (e.type === 'pointerup' && to !== from) moveSpot(from, to);
    };
    grip.addEventListener('pointerup', end);
    grip.addEventListener('pointercancel', end);
    grip.addEventListener('keydown', (e) => {
      const next = from + (e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0);
      if (next === from || next < 0 || next >= rows.length) return;
      e.preventDefault();
      moveSpot(from, next);
      document.querySelector(`[data-grip="${next}"]`)?.focus();
    });
  });
}

function mountPlan(root, ui) {
  const plan = root.querySelector('#plan');
  if (!plan) return;
  const r = room(ui);
  let drag = null;
  const tag = document.createElement('div'); // shows the size while something is being resized
  tag.className = 'size-tag';
  const say = (text) => { tag.textContent = text; if (!tag.isConnected) plan.parentElement.append(tag); };

  plan.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-piece]'), wall = e.target.dataset.wall;
    if (!el && !wall) { if (e.target === plan) setUi({ sel: null, found: null }); return; }
    const rect = plan.getBoundingClientRect();
    drag = { el: el || e.target, wall, handle: e.target.dataset.handle, sx: e.clientX, sy: e.clientY, k: r.w / rect.width, moved: false };
    if (el) {
      drag.id = el.dataset.piece;
      drag.start = { ...state.furniture.find((x) => x.id === drag.id) };
      drag.side = isSideways(drag.start);
    } else {
      // Hold the furniture still on screen while the wall moves.
      const boxes = [...plan.querySelectorAll('.piece')].map((p) => [p, p.offsetLeft, p.offsetTop, p.offsetWidth, p.offsetHeight]);
      Object.assign(plan.style, { width: rect.width + 'px', height: rect.height + 'px', aspectRatio: 'auto' });
      boxes.forEach(([p, x, y, w, h]) => Object.assign(p.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }));
    }
    drag.el.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  plan.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = (e.clientX - drag.sx) * drag.k, dy = (e.clientY - drag.sy) * drag.k;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
    if (!drag.moved) return;
    if (drag.wall) {
      const size = (v) => Math.max(100, Math.min(1500, Math.round(v / 5) * 5));
      drag.min ||= fitRoom(r, state.furniture.filter((x) => x.roomId === r.id), ...(drag.wall === 'e' ? [100, r.d] : [r.w, 100]));
      drag.w = drag.wall === 'e' ? Math.max(drag.min[0], size(r.w + dx)) : r.w; drag.d = drag.wall === 's' ? Math.max(drag.min[1], size(r.d + dy)) : r.d;
      plan.style.width = drag.w / drag.k + 'px'; plan.style.height = drag.d / drag.k + 'px';
      const stuck = drag.wall === 'e' ? drag.w === drag.min[0] : drag.d === drag.min[1];
      say(showDims(drag.w, drag.d) + (stuck ? ' · as small as the furniture allows' : ''));
      return;
    }
    const f = { ...drag.start };
    if (drag.handle) {
      // Work along the piece's own sides, and keep the opposite side where it is.
      const turned = f.diag ? Math.PI / 4 : 0, cos = Math.cos(turned), sin = Math.sin(turned);
      const du = drag.handle.includes('e') ? dx * cos + dy * sin : 0, dv = drag.handle.includes('s') ? dy * cos - dx * sin : 0;
      f.w = Math.max(10, Math.min(r.w, Math.round(f.w + du))); f.d = Math.max(10, Math.min(r.d, Math.round(f.d + dv)));
      const gw = (f.w - drag.start.w) / 2, gd = (f.d - drag.start.d) / 2;
      f.x = Math.round(drag.start.x + drag.start.w / 2 + gw * cos - gd * sin - f.w / 2);
      f.y = Math.round(drag.start.y + drag.start.d / 2 + gw * sin + gd * cos - f.d / 2);
      if (!f.diag) { f.w = Math.min(f.w, r.w - f.x); f.d = Math.min(f.d, r.d - f.y); }
      say(drag.side ? showDims(f.d, f.w) : showDims(f.w, f.d));
    } else { f.x = Math.round(f.x + dx); f.y = Math.round(f.y + dy); }
    keepInside(f, r);
    drag.next = f;
    Object.assign(drag.el.style, { left: f.x / r.w * 100 + '%', top: f.y / r.d * 100 + '%', width: f.w / r.w * 100 + '%', height: f.d / r.d * 100 + '%' });
  });
  const end = (e) => {
    if (!drag) return;
    const d = drag; drag = null;
    if (e.type === 'pointercancel' || (d.wall && !d.moved)) { rerender(); return; }
    if (d.wall) { withRoom((rm, pieces) => setRoomDims(rm, pieces, d.w, d.d)); return; }
    if (d.next) update((s) => {
      const f = s.furniture.find((x) => x.id === d.id);
      Object.assign(f, { x: d.next.x, y: d.next.y, w: d.next.w, d: d.next.d });
      if (isDoor(f)) snapDoor(f, r); else liftAll(s.furniture);
    });
    setUi({ sel: d.id, found: null });
  };
  plan.addEventListener('pointerup', end);
  plan.addEventListener('pointercancel', end);
}

function withSel(fn) {
  update((s) => { const f = s.furniture.find((x) => x.id === UI.sel); if (f) fn(f, s); });
}

// Raised pieces go up if something now stands in their way.
function liftAll(furniture) {
  const r = room(UI), pieces = furniture.filter((f) => f.roomId === r.id);
  pieces.filter((f) => f.up).sort((a, b) => a.up - b.up).forEach((f) => lift(f, pieces, r));
}
// Changes the selected piece, then makes sure the room and what hangs above still fit.
function reshape(fn) {
  withSel((f, s) => {
    const r = room(UI), pieces = s.furniture.filter((x) => x.roomId === r.id);
    fn(f, r, pieces);
    growRoom(r, pieces);
    liftAll(pieces);
  });
}

// "Width" is always side to side when you stand in front of the piece, however it is turned.
const sideKey = (f, k) => ((k === 'w' || k === 'd') && isSideways(f) ? (k === 'w' ? 'd' : 'w') : k);
const stepped = (cm, el) => fromUnit(toUnit(cm) + el.dataset.by * STEP());
function setSide(f, k, cm) {
  if (!(cm > 0)) return;
  const r = room(UI), key = sideKey(f, k), before = f[key], max = key === 'w' ? r.w : key === 'd' ? r.d : key === 'up' ? 240 : 300;
  f[key] = Math.max(5, Math.min(max, cm));
  if (key === 'w') f.x = Math.round(f.x + (before - f.w) / 2);
  if (key === 'd') f.y = Math.round(f.y + (before - f.d) / 2);
  keepInside(f, r);
}
function setRoomSide(k, cm) {
  if (!(cm > 0)) return;
  sizeRoom((r, pieces) => setRoomDims(r, pieces, ...['w', 'd'].map((x) => (x === k ? Math.max(100, Math.min(1500, cm)) : r[x]))));
}
// `fn` says whether the room got the size that was asked for.
function sizeRoom(fn) {
  let ok = true;
  withRoom((r, pieces) => { ok = fn(r, pieces); });
  setUi({ roomNote: ok ? null : 'This is as small as the furniture allows. Remove or shrink a piece to go smaller.' });
}
function withRoom(fn) {
  update((s) => { const r = room(UI); fn(r, s.furniture.filter((f) => f.roomId === r.id)); });
}

export const actions = {
  reload() { location.reload(); },
  room(el) { setUi({ roomId: el.dataset.id, sel: null, found: null, roomNote: null }); },
  mode(el) { setUi({ mode: el.dataset.mode }); },
  ...loadSetupActions,
  ...lookActions,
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
    const name = prompt('Room name', 'Office');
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
  roomDim(el) { setRoomSide(el.dataset.k, fromUnit(+el.value)); },
  roomDimStep(el) { setRoomSide(el.dataset.k, stepped(room(UI)[el.dataset.k], el)); },
  roomSize(el) { sizeRoom((r, pieces) => resizeRoom(r, pieces, el.dataset.size)); },
  pieceSize(el) { reshape((f, r) => resizePiece(f, el.dataset.size, r)); },
  level(el) { reshape((f, r, pieces) => { if (!!f.up !== !!el.dataset.up) (el.dataset.up ? raise : lower)(f, pieces, r); }); },
  pickPiece(el) { setUi({ sel: el.dataset.id, found: null }); },
  duplicate() {
    const r = room(UI), id = newId('f');
    update((s) => {
      const f = s.furniture.find((x) => x.id === UI.sel), pieces = s.furniture.filter((x) => x.roomId === r.id);
      const base = f.name.replace(/ \d+$/, '');
      let n = 2;
      while (pieces.some((x) => x.name === `${base} ${n}`)) n++;
      // The spots come along empty, because the items themselves are still in the first one.
      const copy = { ...f, id, name: `${base} ${n}`, spots: f.spots.map((sp) => ({ name: sp.name, items: [] })) };
      settle(copy, pieces, r);
      if (copy.x === f.x && copy.y === f.y) { copy.x += 15; copy.y += 15; keepInside(copy, r); } // no free floor
      s.furniture.push(copy);
    });
    setUi({ sel: id, found: null });
  },
  takeIdea(el) { update((s) => giveHome(s, UI.sel, el.dataset.spot, el.dataset.item)); },
  addPiece() {
    const type = document.getElementById('newType').value, t = FURNITURE_TYPES[type], r = room(UI), id = newId('f');
    const f = { id, roomId: r.id, type, name: t.label, x: (r.w - t.w) / 2, y: (r.d - t.d) / 2, w: t.w, d: t.d, h: t.h, ...(t.up ? { up: t.up } : {}), spots: [] };
    growRoom(r, [...state.furniture.filter((x) => x.roomId === r.id), f]);
    keepInside(f, r);
    if (isDoor(f)) { f.y = r.d; snapDoor(f, r); } // new doors start on the bottom wall
    update((s) => { settle(f, s.furniture.filter((x) => x.roomId === r.id), r); s.furniture.push(f); if (!isDoor(f)) liftAll(s.furniture); });
    setUi({ sel: id, mode: '2d' });
  },
  rename(el) { withSel((f) => { f.name = el.value.trim() || f.name; }); },
  messy() { update((s) => { if (s.messy[UI.sel]) delete s.messy[UI.sel]; else s.messy[UI.sel] = true; }); },
  spotName(el) { withSel((f) => { f.spots[+el.dataset.i].name = el.value.trim() || f.spots[+el.dataset.i].name; }); },
  delSpot(el) { withSel((f) => { f.spots.splice(+el.dataset.i, 1); }); },
  delItem(el) { withSel((f) => { f.spots[+el.dataset.i].items.splice(+el.dataset.j, 1); }); },
  dim(el) { reshape((f) => setSide(f, el.dataset.k, fromUnit(+el.value))); },
  dimStep(el) { reshape((f) => setSide(f, el.dataset.k, stepped(f[sideKey(f, el.dataset.k)], el))); },
  type(el) { reshape((f, r) => {
    const t = FURNITURE_TYPES[f.type = el.value];
    if (isDoor(f)) { delete f.up; snapDoor(f, r); } else if (t.up && !f.up) { f.up = t.up; f.h = t.h; }
  }); },
  rotate(el) { reshape((f, r, pieces) => turn(f, r, pieces, +el.dataset.by)); },
  delete() {
    const f = state.furniture.find((x) => x.id === UI.sel);
    if (!f || !confirm(`Delete ${f.name}?`)) return;
    update((s) => { s.furniture = s.furniture.filter((x) => x.id !== f.id); delete s.messy[f.id]; });
    setUi({ sel: null });
  },
};
