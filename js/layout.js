// Moving and resizing helpers for rooms and furniture. All sizes are in cm.
export const SIZES = [['s', 'Small', 0.8], ['m', 'Medium', 1], ['l', 'Large', 1.25]];
const scaleOf = (id) => SIZES.find((s) => s[0] === id)[2];
const clamp = (v, max) => Math.round(Math.max(0, Math.min(max, v)));

export const isDoor = (f) => f.type === 'door';
const overlaps = (a, b, x = a.x, y = a.y) => x < b.x + b.w && b.x < x + a.w && y < b.y + b.d && b.y < y + a.d;

export function keepInside(f, room) {
  f.x = clamp(f.x, room.w - f.w); f.y = clamp(f.y, room.d - f.d);
}

// Moves a piece to the closest open floor. Leaves it alone if it is already clear or nothing is free.
export function settle(f, others, room) {
  const near = others.filter((o) => o !== f && !isDoor(o));
  const clear = (x, y) => !near.some((o) => overlaps(f, o, x, y));
  if (isDoor(f) || clear(f.x, f.y)) return;
  let best = null;
  for (let x = 0; x <= room.w - f.w; x += 5) for (let y = 0; y <= room.d - f.d; y += 5) {
    const far = Math.hypot(x - f.x, y - f.y);
    if ((!best || far < best.far) && clear(x, y)) best = { x, y, far };
  }
  if (best) { f.x = best.x; f.y = best.y; }
}

// Doors always sit on a wall, so put this one on the wall it is closest to.
export function snapDoor(f, room) {
  const cx = f.x + f.w / 2, cy = f.y + f.d / 2, long = Math.max(f.w, f.d), thick = Math.min(f.w, f.d);
  const walls = [cy, room.w - cx, room.d - cy, cx], wall = walls.indexOf(Math.min(...walls)); // top, right, bottom, left
  const flat = wall % 2 === 0;
  f.w = flat ? long : thick; f.d = flat ? thick : long;
  f.x = flat ? cx - f.w / 2 : wall === 1 ? room.w - f.w : 0;
  f.y = flat ? (wall === 2 ? room.d - f.d : 0) : cy - f.d / 2;
  keepInside(f, room);
  delete f.dir;
}

// Small, medium and large are worked out from the size the thing had first, kept in `base` while it is not medium.
export const sizeOf = (thing) => thing.size || 'm';
function setSize(thing, id) {
  const [w, d] = thing.base || [thing.w, thing.d], k = scaleOf(id);
  thing.w = Math.round(w * k); thing.d = Math.round(d * k);
  if (id === 'm') { delete thing.base; delete thing.size; } else { thing.base = [w, d]; thing.size = id; }
}
export const forgetSize = (thing) => { delete thing.base; delete thing.size; };

// Where a piece goes when its room or the piece changes size: it keeps its distance to the nearer wall.
const anchor = (pos, len, room, newLen, newRoom) => {
  const before = pos, after = room - pos - len;
  return after < before ? newRoom - after - newLen : before;
};
export function resizePiece(f, id, room) {
  const { x, y, w, d } = f;
  setSize(f, id);
  f.x = anchor(x, w, room.w, f.w, room.w); f.y = anchor(y, d, room.d, f.d, room.d);
  keepInside(f, room);
}
export function changeRoom(room, furniture, change) {
  const { w, d } = room;
  change(room);
  for (const f of furniture) {
    f.x = anchor(f.x, f.w, w, f.w, room.w); f.y = anchor(f.y, f.d, d, f.d, room.d);
    keepInside(f, room);
    if (isDoor(f)) snapDoor(f, room);
  }
  const placed = [];
  for (const f of [...furniture].sort((a, b) => b.w * b.d - a.w * a.d)) { settle(f, placed, room); placed.push(f); }
}
export const resizeRoom = (room, furniture, id) => changeRoom(room, furniture, (r) => setSize(r, id));
