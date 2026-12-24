// Moving, turning and resizing helpers for rooms and furniture. All sizes are in cm.
// A piece keeps its unturned rectangle (x, y, w, d). `dir` is its quarter turn (see facing.js),
// and `diag` adds another 45 degrees around the middle of that rectangle.
import { FURNITURE_TYPES } from './store.js';
import { facing } from './facing.js';

export const SIZES = [['s', 'Small', 0.8], ['m', 'Medium', 1], ['l', 'Large', 1.25]];
const scaleOf = (id) => SIZES.find((s) => s[0] === id)[2];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(Math.max(lo, hi), v));

export const isDoor = (f) => f.type === 'door';

// The upright box around a piece, which is bigger than the piece itself when it stands diagonally.
export function bounds(f) {
  if (!f.diag) return { x: f.x, y: f.y, w: f.w, d: f.d };
  const s = (f.w + f.d) * Math.SQRT1_2;
  return { x: f.x + (f.w - s) / 2, y: f.y + (f.d - s) / 2, w: s, d: s };
}
function moveTo(f, x, y) { // puts the top left of the bounds here
  const b = bounds(f);
  f.x = Math.round(f.x + x - b.x); f.y = Math.round(f.y + y - b.y);
}
export function keepInside(f, room) {
  const b = bounds(f);
  moveTo(f, clamp(b.x, 0, room.w - b.w), clamp(b.y, 0, room.d - b.d));
}
// Two pieces overlap unless some direction along one of their sides separates them.
const spanAlong = (f, deg) => { // [middle, half length] of the piece seen along a direction
  const a = deg * Math.PI / 180, own = f.diag ? Math.PI / 4 : 0;
  return [(f.x + f.w / 2) * Math.cos(a) + (f.y + f.d / 2) * Math.sin(a),
    (Math.abs(Math.cos(a - own)) * f.w + Math.abs(Math.sin(a - own)) * f.d) / 2];
};
export const overlaps = (a, b) => (a.diag || b.diag ? [0, 45, 90, 135] : [0, 90]).every((deg) => {
  const [ma, ha] = spanAlong(a, deg), [mb, hb] = spanAlong(b, deg);
  return Math.abs(ma - mb) < ha + hb - 0.5;
});

// Moves a piece to the closest open floor. Leaves it alone if it is already clear or nothing is free.
export function settle(f, others, room) {
  const near = others.filter((o) => o !== f && !isDoor(o)), b = bounds(f);
  const clear = (x, y) => !near.some((o) => overlaps({ ...f, x: f.x + x - b.x, y: f.y + y - b.y }, o));
  if (isDoor(f) || clear(b.x, b.y)) return;
  let best = null;
  for (let x = 0; x <= room.w - b.w; x += 5) for (let y = 0; y <= room.d - b.d; y += 5) {
    const far = Math.hypot(x - b.x, y - b.y);
    if ((!best || far < best.far) && clear(x, y)) best = { x, y, far };
  }
  if (best) moveTo(f, best.x, best.y);
}

// Doors always sit on a wall, so put this one on the wall it is closest to.
export function snapDoor(f, room) {
  const cx = f.x + f.w / 2, cy = f.y + f.d / 2, long = Math.max(f.w, f.d), thick = Math.min(f.w, f.d);
  const walls = [cy, room.w - cx, room.d - cy, cx], wall = walls.indexOf(Math.min(...walls)); // top, right, bottom, left
  const flat = wall % 2 === 0;
  delete f.dir; delete f.diag;
  f.w = flat ? long : thick; f.d = flat ? thick : long;
  f.x = flat ? cx - f.w / 2 : wall === 1 ? room.w - f.w : 0;
  f.y = flat ? (wall === 2 ? room.d - f.d : 0) : cy - f.d / 2;
  keepInside(f, room);
}

// Turns a piece by 45 degrees around its middle: step 1 is clockwise, -1 is back. Its size never changes.
export function turn(f, room, furniture, step = 1) {
  const dir = facing(f, room, furniture), next = (dir * 2 + (f.diag ? 1 : 0) + step + 8) % 8;
  f.dir = Math.floor(next / 2);
  if ((f.dir - dir) % 2) {
    f.x = Math.round(f.x + (f.w - f.d) / 2); f.y = Math.round(f.y + (f.d - f.w) / 2);
    [f.w, f.d] = [f.d, f.w];
  }
  if (next % 2) f.diag = true; else delete f.diag;
  keepInside(f, room);
}

// ----- furniture sizes: the same small, medium and large for every piece of a type -----
const preset = (type, id) => {
  const t = FURNITURE_TYPES[type] || FURNITURE_TYPES.other, k = scaleOf(id);
  return [Math.round(t.w * k), Math.round(t.d * k)];
};
// Null when someone gave the piece its own size.
export function pieceSize(f) {
  const found = SIZES.find(([id]) => { const [w, d] = preset(f.type, id); return (f.w === w && f.d === d) || (f.w === d && f.d === w); });
  return found ? found[0] : null;
}
// Where a piece goes when its room or the piece changes size: it keeps its distance to the nearer wall.
const anchor = (pos, len, room, newLen, newRoom) => {
  const after = room - pos - len;
  return after < pos ? newRoom - after - newLen : pos;
};
export function resizePiece(f, id, room) {
  const [w, d] = preset(f.type, id), before = bounds(f);
  // A turned piece says which side is its width. Otherwise the long side stays the long side.
  const sideways = Number.isInteger(f.dir) ? f.dir % 2 === 1 : (w > d) !== (f.w > f.d) && f.w !== f.d && w !== d;
  [f.w, f.d] = sideways ? [d, w] : [w, d];
  const after = bounds(f);
  moveTo(f, anchor(before.x, before.w, room.w, after.w, room.w), anchor(before.y, before.d, room.d, after.d, room.d));
  keepInside(f, room);
}

// ----- room sizes: worked out from the size the room had first, kept in `base` while it is not medium -----
export const roomSize = (room) => room.size || 'm';
export function changeRoom(room, furniture, change) {
  const { w, d } = room;
  const stacked = new Map(furniture.map((f) => [f, furniture.filter((o) => o !== f && overlaps(f, o))]));
  change(room);
  for (const f of furniture) {
    const b = bounds(f);
    moveTo(f, anchor(b.x, b.w, w, b.w, room.w), anchor(b.y, b.d, d, b.d, room.d));
    keepInside(f, room);
    if (isDoor(f)) snapDoor(f, room);
  }
  const placed = [];
  for (const f of [...furniture].sort((a, b) => b.w * b.d - a.w * a.d)) {
    settle(f, placed.filter((o) => !stacked.get(f).includes(o)), room); // a chair already under a desk may stay there
    placed.push(f);
  }
}
export function resizeRoom(room, furniture, id) {
  changeRoom(room, furniture, (r) => {
    const [w, d] = r.base || [r.w, r.d], k = scaleOf(id);
    r.w = Math.round(w * k); r.d = Math.round(d * k);
    if (id === 'm') { delete r.base; delete r.size; } else { r.base = [w, d]; r.size = id; }
  });
}
export function setRoomDims(room, furniture, w, d) {
  changeRoom(room, furniture, (r) => { r.w = w; r.d = d; delete r.base; delete r.size; });
}
