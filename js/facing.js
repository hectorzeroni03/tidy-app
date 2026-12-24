// Which way a piece of furniture faces. 0 = towards the bottom of the plan, 1 = left, 2 = top, 3 = right.
// f.dir is set once someone turns a piece; until then it is worked out from where the piece stands.

const LONG = ['bed', 'toilet'];            // the front is at a short end
const SQUARE_OK = ['chair', 'basket', 'bin'];

const mid = (f) => [f.x + f.w / 2, f.y + f.d / 2];
const gap = (a, b) => Math.hypot(Math.max(0, a.x - b.x - b.w, b.x - a.x - a.w), Math.max(0, a.y - b.y - b.d, b.y - a.y - a.d));

function choices(f) {
  if (SQUARE_OK.includes(f.type) || Math.abs(f.w - f.d) < 8) return [0, 1, 2, 3];
  const wide = f.w > f.d;
  return wide !== LONG.includes(f.type) ? [0, 2] : [1, 3];
}

export function facing(f, room, furniture) {
  if (Number.isInteger(f.dir)) return f.dir;
  const dirs = choices(f);
  // Couches face the TV, chairs face the desk or table they are pulled up to.
  const target = f.type === 'couch' ? furniture.find((x) => x.type === 'tv')
    : f.type === 'chair' ? furniture.filter((x) => ['desk', 'table'].includes(x.type) && gap(f, x) < 50).sort((a, b) => gap(f, a) - gap(f, b))[0] : null;
  if (target) {
    const [ax, ay] = mid(f), [bx, by] = mid(target);
    const towards = [by - ay, ax - bx, ay - by, bx - ax];
    return dirs.reduce((best, k) => (towards[k] > towards[best] ? k : best));
  }
  // Everything else has its back to the nearest wall.
  const behind = [f.y, room.w - f.x - f.w, room.d - f.y - f.d, f.x];
  const best = dirs.reduce((b, k) => (behind[k] < behind[b] ? k : b));
  return behind[best] > 60 && dirs.includes(0) ? 0 : best;
}

// Quarter turn clockwise, around the middle, staying inside the room.
export function turn(f, room, furniture) {
  if (f.base) f.base.reverse();
  const dir = (facing(f, room, furniture) + 1) % 4;
  const [cx, cy] = mid(f);
  [f.w, f.d] = [f.d, f.w];
  f.x = Math.round(Math.max(0, Math.min(room.w - f.w, cx - f.w / 2)));
  f.y = Math.round(Math.max(0, Math.min(room.d - f.d, cy - f.d / 2)));
  f.dir = dir;
}
