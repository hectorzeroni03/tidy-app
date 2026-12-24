// Packs the rooms into a link so one person can set them up and another can load them.
// The data sits after the # in the link, which browsers do not send to the web server.
// This file must work with older cached copies of store.js, so import only `state` and `update` from it.
import { state, update } from './store.js';
import { facing } from './facing.js';

const MAX_CODE = 60000;

const toB64 = (bytes) => {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

// Only the rooms, furniture and reset spots are shared. Streaks, photos and rewards never leave the device.
export async function makeCode() {
  const order = state.rooms.flatMap((r) => state.furniture.filter((f) => f.roomId === r.id)).map((f) => f.id);
  const data = {
    r: state.rooms.map((r) => [r.name, r.w, r.d, state.furniture.filter((f) => f.roomId === r.id)
      .map((f, _, all) => [f.type, f.name, f.x, f.y, f.w, f.d, f.h, f.spots.map((s) => [s.name, s.items]), ...(Number.isInteger(f.dir) || f.up ? [facing(f, r, all) + (f.diag ? 4 : 0)] : []), ...(f.up ? [f.up] : [])])]),
    t: state.resetSpots.map((s) => [s.title, s.steps, ...(s.piece === 'none' ? [-1] : order.includes(s.piece) ? [order.indexOf(s.piece)] : [])]),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  // The first character says how it is packed: 1 = compressed, 0 = plain (older browsers).
  if (typeof CompressionStream === 'undefined') return '0' + toB64(bytes);
  return '1' + toB64(await pipe(bytes, new CompressionStream('deflate')));
}
export const makeLink = async () => new URL('setup.html', document.baseURI).href + '#' + await makeCode();

const num = (v, min, max) => {
  if (!Number.isFinite(v)) throw new Error('bad number');
  return Math.min(max, Math.max(min, Math.round(v)));
};
const str = (v, max = 80) => {
  if (typeof v !== 'string') throw new Error('bad text');
  return v.slice(0, max);
};
const arr = (v, max) => {
  if (!Array.isArray(v) || v.length > max) throw new Error('bad list');
  return v;
};

// Accepts a whole message, a link, or just the code. Throws if there is no valid setup in it.
// Every value is checked and every id is made here, because the text can come from anywhere.
export async function readCode(text) {
  const src = String(text).trim();
  const code = (src.match(/setup(?:\.html)?#([01][\w-]+)/) || src.match(/^([01][\w-]+)$/) || [])[1];
  if (!code || code.length > MAX_CODE) throw new Error('no setup found');
  let bytes = fromB64(code.slice(1));
  if (code[0] === '1') bytes = await pipe(bytes, new DecompressionStream('deflate'));
  const data = JSON.parse(new TextDecoder().decode(bytes));
  const stamp = Date.now().toString(36);
  let n = 0;
  const id = (p) => `${p}${stamp}-${n++}`;
  const furniture = [];
  const rooms = arr(data.r, 30).map(([name, w, d, pieces]) => {
    const room = { id: id('room'), name: str(name), w: num(w, 100, 5000), d: num(d, 100, 5000) };
    for (const [type, fname, x, y, fw, fd, fh, spots, dir, up] of arr(pieces, 200)) {
      furniture.push({ id: id('f'), roomId: room.id, type: /^[a-z]{1,20}$/.test(type) ? type : 'other', name: str(fname),
        x: num(x, -500, 5000), y: num(y, -500, 5000), w: num(fw, 5, 5000), d: num(fd, 5, 5000), h: num(fh, 5, 500),
        spots: arr(spots, 50).map(([sname, items]) => ({ name: str(sname), items: arr(items, 200).map((i) => str(i)) })),
        ...(dir === undefined ? {} : { dir: num(dir, 0, 7) % 4, ...(dir >= 4 ? { diag: true } : {}) }), ...(up === undefined ? {} : { up: num(up, 1, 300) }) });
    }
    return room;
  });
  if (!rooms.length) throw new Error('no rooms');
  const resetSpots = arr(data.t, 50).map(([title, steps, piece]) => {
    const spot = { id: id('r'), title: str(title), steps: str(steps, 500) };
    if (piece === -1) spot.piece = 'none';
    else if (piece !== undefined && furniture[piece]) spot.piece = furniture[piece].id;
    return spot;
  });
  return { rooms, furniture, resetSpots };
}

// Swaps in the shared rooms. The streak, photos, rewards and goal on this device stay as they are.
export function applySetup({ rooms, furniture, resetSpots }) {
  update((s) => {
    Object.assign(s, { rooms, furniture, resetSpots, messy: {}, welcomed: true });
    s.checks = { day: null, done: {} };
  });
}
