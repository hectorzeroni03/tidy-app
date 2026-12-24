// Moving, turning and resizing helpers for rooms and furniture. All sizes are in cm.
// A piece keeps its unturned rectangle (x, y, w, d). `dir` is its quarter turn (see facing.js),
// and `diag` adds another 45 degrees around the middle of that rectangle. `up` is how far it hangs above the floor.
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
// Something without a height, like a patch of floor to keep free, counts as 140 cm tall.
const apart = (a, b) => (a.up || 0) >= (b.up || 0) + (b.h ?? 140) || (b.up || 0) >= (a.up || 0) + (a.h ?? 140);
// Two pieces overlap unless one is above the other or some direction along one of their sides separates them.
const spanAlong = (f, deg) => { // [middle, half length] of the piece seen along a direction
  const a = deg * Math.PI / 180, own = f.diag ? Math.PI / 4 : 0;
  return [(f.x + f.w / 2) * Math.cos(a) + (f.y + f.d / 2) * Math.sin(a),
    (Math.abs(Math.cos(a - own)) * f.w + Math.abs(Math.sin(a - own)) * f.d) / 2];
};
export const overlaps = (a, b) => !apart(a, b) && sameSpot(a, b);
// The same as seen from above, whatever their heights.
export function sameSpot(a, b) {
  if (!a.diag && !b.diag) return Math.abs(a.x + a.w / 2 - b.x - b.w / 2) < (a.w + b.w) / 2 - 0.5 && Math.abs(a.y + a.d / 2 - b.y - b.d / 2) < (a.d + b.d) / 2 - 0.5;
  return [0, 45, 90, 135].every((deg) => {
    const [ma, ha] = spanAlong(a, deg), [mb, hb] = spanAlong(b, deg);
    return Math.abs(ma - mb) < ha + hb - 0.5;
  });
}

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

// ----- levels: a piece on the floor, or raised above it -----
const MAX_UP = 240;
const under = (f, others) => others.filter((o) => o !== f && !isDoor(o) && sameSpot(f, o));
export const sharesSpot = under;
// Lifts a raised piece until it is clear of what is in the same spot. If that gets too high, it moves aside instead.
export function lift(f, others, room) {
  if (!f.up) return;
  for (let hit; (hit = under(f, others).find((o) => overlaps(f, o)));) {
    const next = (hit.up || 0) + hit.h + 5;
    if (next > MAX_UP) { settle(f, others, room); return; }
    f.up = next;
  }
}
export function raise(f, others, room) {
  if (['shelf', 'cabinet'].includes(f.type) && f.h > 60) { f.low = f.h; f.h = 40; } // a tall one becomes a hanging one
  const below = under(f, others).filter((o) => !o.up);
  f.up = below.length ? Math.min(MAX_UP, Math.max(...below.map((o) => o.h)) + 5) : FURNITURE_TYPES[f.type]?.up || 140;
  lift(f, others, room);
}
export function lower(f, others, room) {
  delete f.up;
  if (f.low) { f.h = f.low; delete f.low; }
  settle(f, others, room);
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
// Whether the furniture still fits when the room gets this size, without pieces ending up inside each other.
function fits(room, furniture, w, d) {
  const items = furniture.filter((f) => !isDoor(f)), floor = items.filter((f) => !f.up);
  if (furniture.some((f) => { const b = bounds(f); return isDoor(f) ? Math.max(f.w, f.d) > Math.max(w, d) : b.w > w + 0.5 || b.d > d + 0.5; })) return false;
  const pairs = (list) => list.flatMap((a, i) => list.slice(i + 1).map((b, j) => (overlaps(a, b) ? `${i},${i + 1 + j}` : null))).filter(Boolean);
  const already = new Set(pairs(items));
  if (!already.size && floor.reduce((sum, f) => sum + f.w * f.d, 0) > w * d) return false;
  const copy = furniture.map((f) => ({ ...f }));
  changeRoom({ ...room }, copy, (r) => { r.w = w; r.d = d; });
  return pairs(copy.filter((f) => !isDoor(f))).every((p) => already.has(p));
}
// The closest size to the one asked for that still holds the furniture. A room can always get bigger.
export function fitRoom(room, furniture, w, d) {
  const search = (from, to, ok) => { // smallest size that works between `to` and the current one, to 5 cm
    if (to >= from || ok(to)) return to;
    let bad = to, good = from;
    while (good - bad > 5) { const mid = Math.round((good + bad) / 2); if (ok(mid)) good = mid; else bad = mid; }
    return good;
  };
  const nw = search(room.w, w, (v) => fits(room, furniture, v, Math.max(d, room.d)));
  return [nw, search(room.d, d, (v) => fits(room, furniture, nw, v))];
}
// Makes the room big enough for its biggest piece.
export function growRoom(room, furniture) {
  const boxes = furniture.filter((f) => !isDoor(f)).map(bounds);
  room.w = Math.max(room.w, ...boxes.map((b) => Math.ceil(b.w))); room.d = Math.max(room.d, ...boxes.map((b) => Math.ceil(b.d)));
  for (const f of furniture) if (isDoor(f)) snapDoor(f, room); else keepInside(f, room);
}
export function resizeRoom(room, furniture, id) {
  const [w, d] = room.base || [room.w, room.d], k = scaleOf(id), want = [Math.round(w * k), Math.round(d * k)];
  const size = fitRoom(room, furniture, ...want);
  changeRoom(room, furniture, (r) => {
    [r.w, r.d] = size;
    if (id === 'm') { delete r.base; delete r.size; } else { r.base = [w, d]; r.size = id; }
  });
  return size[0] === want[0] && size[1] === want[1];
}
export function setRoomDims(room, furniture, w, d) {
  const [fw, fd] = fitRoom(room, furniture, w, d);
  changeRoom(room, furniture, (r) => { r.w = fw; r.d = fd; delete r.base; delete r.size; });
  return fw === w && fd === d; // false when the furniture stopped it
}
