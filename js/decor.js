// 3D models for the things a streak unlocks, and where they fit in a room. Models are in metres, like furniture-models.js.
import { Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, SphereGeometry, BoxGeometry, InstancedMesh, Matrix4, CanvasTexture, SRGBColorSpace } from '../vendor/three-bundle.js';
import { kit } from './furniture-models.js';
import { overlaps, isDoor } from './layout.js';

const GOLD = { color: '#D9A62E', metalness: 0.55, roughness: 0.35 };
const LEAF = ['#4E8F5E', '#64A56F', '#3F7D52'];

// Clean floor: the furniture, with space kept free in front of doors.
export const blockers = (room, furniture) => furniture.map((f) => (isDoor(f) ? { x: f.x - 20, y: f.y - 20, w: f.w + 40, d: f.d + 40 } : f));
// Finds open floor for something of w by d cm, as near as possible to where `score` is lowest. Null when the room is full.
export function findSpot(room, taken, w, d, score) {
  const step = Math.max(10, Math.round(Math.max(room.w, room.d) / 50));
  let best = null;
  for (let x = 4; x <= room.w - w - 4; x += step) for (let y = 4; y <= room.d - d - 4; y += step) {
    const s = score(x + w / 2, y + d / 2);
    if ((!best || s < best.s) && !taken.some((o) => overlaps({ x: x - 3, y: y - 3, w: w + 6, d: d + 6 }, o))) best = { x, y, w, d, s };
  }
  return best;
}

const ball = (k, color, r, x, y, z, sx = 1, sy = 1, sz = 1, opt) => { const m = k.add(new SphereGeometry(r, 20, 14), color, x, y, z, opt); m.scale.set(sx, sy, sz); return m; };

// Grows for about six weeks of logged nights, then flowers.
export function plant(nights) {
  const k = kit(null), t = Math.min(1, nights / 42), h = 0.12 + t * 0.85;
  k.cyl('#C9775A', 0.16, 0.115, 0.24, 0, 0, 0);
  k.cyl('#B4664B', 0.172, 0.172, 0.045, 0, 0.21, 0);
  k.cyl('#5A4334', 0.145, 0.145, 0.01, 0, 0.247, 0);
  k.cyl('#6E8B57', 0.012, 0.018, h, 0, 0.25, 0);
  const n = 4 + Math.round(t * 18);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, up = (i + 1) / n, size = 0.09 + t * 0.09 * (1.2 - up * 0.6), out = size * 1.05;
    const leaf = ball(k, LEAF[i % 3], size, Math.cos(a) * out, 0.27 + h * up, Math.sin(a) * out, 1.15, 0.2, 0.55);
    leaf.rotation.set(0, -a, 0.5);
  }
  if (nights >= 30) for (let i = 0; i < 5; i++) ball(k, '#F2A7B5', 0.045, Math.cos(i * 1.9) * 0.15, 0.3 + h * (0.45 + i * 0.14), Math.sin(i * 1.9) * 0.15);
  return k.g;
}

const COATS = { cat: ['#D9924E', '#F6E8D6'], dog: ['#C9A06A', '#F3E6CF'] };
// Curled up in its bed when the room is tidy, sitting up and looking at the mess when it isn't.
export function pet(kind, asleep) {
  const k = kit(null), [coat, light] = COATS[kind], dog = kind === 'dog', body = new Group();
  k.cyl('#5F7F9E', 0.3, 0.28, 0.07, 0, 0, 0);
  k.cyl('#DCE5EC', 0.24, 0.24, 0.02, 0, 0.065, 0);
  const b = kit(null, body);
  const head = (x, y, z) => {
    ball(b, coat, 0.105, x, y, z);
    ball(b, light, 0.05, x, y - 0.03, z + 0.08, 1.1, 0.8, dog ? 1.3 : 0.8);
    ball(b, '#39423E', 0.014, x, y - 0.012, z + (dog ? 0.145 : 0.12));
    for (const s of [-1, 1]) {
      if (dog) ball(b, '#8A6138', 0.05, x + s * 0.1, y + 0.01, z, 0.45, 1.3, 0.8);
      else b.cyl(coat, 0.002, 0.04, 0.075, x + s * 0.06, y + 0.075, z);
      if (asleep) b.box('#39423E', 0.035, 0.007, 0.008, x + s * 0.042, y + 0.015, z + 0.094);
      else ball(b, '#26302B', 0.016, x + s * 0.042, y + 0.02, z + 0.093);
    }
  };
  if (asleep) {
    ball(b, coat, 0.17, -0.02, 0.13, -0.02, 1.15, 0.6, 1);
    head(0.09, 0.15, 0.1);
    for (let i = 0; i < 9; i++) { const a = 2.2 + i * 0.22; ball(b, i > 6 ? light : coat, 0.034, Math.cos(a) * 0.2, 0.105, Math.sin(a) * 0.17); }
  } else {
    ball(b, coat, 0.12, 0, 0.2, -0.04, 1, 1.25, 0.95);
    ball(b, light, 0.075, 0, 0.2, 0.05, 0.9, 1.2, 0.6);
    for (const s of [-1, 1]) { b.cyl(coat, 0.026, 0.03, 0.15, s * 0.055, 0.08, 0.07); ball(b, light, 0.034, s * 0.055, 0.095, 0.09, 1, 0.7, 1.2); }
    head(0, 0.42, 0.03);
    for (let i = 0; i < 7; i++) ball(b, coat, 0.026, 0.1 + i * 0.022, 0.1 + i * i * 0.005, -0.1);
  }
  k.g.add(body);
  return { g: k.g, body };
}

export function vacuum() {
  const k = kit(null);
  k.cyl('#39423E', 0.17, 0.17, 0.07, 0, 0.01, 0);
  k.cyl('#F0F2EF', 0.15, 0.155, 0.015, 0, 0.08, 0);
  k.box('#64C08A', 0.05, 0.006, 0.02, 0, 0.094, 0.1);
  ball(k, '#F5C93B', 0.075, 0, 0.145, -0.02, 1, 0.8, 1.2);
  ball(k, '#F5C93B', 0.052, 0, 0.225, 0.04);
  k.box('#E8772E', 0.045, 0.014, 0.04, 0, 0.21, 0.1);
  for (const s of [-1, 1]) ball(k, '#26302B', 0.009, s * 0.026, 0.24, 0.083);
  k.cyl('#2F4468', 0.05, 0.045, 0.03, 0, 0.262, 0.035);                                  // captain's hat
  k.cyl('#FAFAF7', 0.062, 0.05, 0.022, 0, 0.288, 0.035);
  return k.g;
}

const gold = (k, m) => { Object.assign(m.material, { metalness: GOLD.metalness, roughness: GOLD.roughness }); return m; };
const BADGES = ['#64A56F', '#7C9CC9', '#D9924E', '#C9665B', '#4A4F8C', '#F5C93B', '#2F6B57'];
export function trophyShelf(count) {
  const k = kit(null), w = 0.8, h = 0.95, d = 0.26;
  for (const x of [-1, 1]) gold(k, k.box(GOLD.color, 0.03, h, d, x * (w / 2 - 0.015), 0, 0));
  for (const y of [0.04, 0.48, h - 0.03]) gold(k, k.box(GOLD.color, w, 0.03, d, 0, y, 0));
  k.box('#4B3A2C', w - 0.05, h - 0.05, 0.015, 0, 0.03, -d / 2 + 0.01);
  for (let i = 0; i < count; i++) {
    const top = i > 3, x = top ? (i - 5) * 0.22 : (i - 1.5) * 0.18, y = top ? 0.51 : 0.07;
    k.cyl('#39423E', 0.05, 0.055, 0.03, x, y, 0);
    const rim = gold(k, k.cyl(GOLD.color, 0.075, 0.075, 0.022, x, y + 0.1, 0)); rim.rotation.x = Math.PI / 2;
    const face = k.cyl(BADGES[i % 7], 0.055, 0.055, 0.03, x, y + 0.096, 0); face.rotation.x = Math.PI / 2;
  }
  gold(k, k.cyl(GOLD.color, 0.08, 0.09, 0.03, 0, h, 0));                                   // the cup on top
  gold(k, k.cyl(GOLD.color, 0.018, 0.03, 0.09, 0, h + 0.03, 0));
  gold(k, k.cyl(GOLD.color, 0.1, 0.045, 0.15, 0, h + 0.11, 0));
  for (const s of [-1, 1]) gold(k, k.box(GOLD.color, 0.05, 0.09, 0.02, s * 0.115, h + 0.145, 0, 0.008));
  return k.g;
}

export function rug({ kind, color }, W, D) {
  const k = kit(null), w = W * 0.55, d = D * 0.5;
  if (kind === 'round') {
    const r = Math.min(w, d) / 2;
    [[1, color], [0.82, '#F3E9DA'], [0.7, color], [0.3, '#F3E9DA']].forEach(([s, c], i) => k.cyl(c, r * s, r * s, 0.006 + i * 0.003, 0, 0, 0));
  } else {
    k.box(color, w, 0.008, d, 0, 0, 0, 0.004);
    if (kind === 'stripes') for (let i = 0; i < 5; i++) k.box('#F3EFE7', w * 0.09, 0.011, d, w * (i - 2) * 0.2, 0, 0, 0.004);
    else k.box('#DDE8DC', w * 0.86, 0.011, d * 0.82, 0, 0, 0, 0.004), k.box(color, w * 0.8, 0.014, d * 0.74, 0, 0, 0, 0.004);
  }
  k.g.traverse((o) => { o.castShadow = false; });
  return k.g;
}

// One wall's worth of bulbs on a sagging wire, along x.
export function stringLights(len, night) {
  const g = new Group(), bulb = new SphereGeometry(night ? 0.032 : 0.028, 10, 8), wire = new MeshBasicMaterial({ color: '#4B554F' });
  const mats = ['#FFD98A', '#FFB47A', '#FFF0C2'].map((color) => new MeshBasicMaterial({ color }));
  const n = Math.max(4, Math.round(len / 0.24)), at = (i) => [(i / n - 0.5) * len, 0.98 - Math.abs(Math.sin(i / n * Math.PI * Math.max(1, Math.round(len / 1.4)))) * 0.12];
  for (let i = 0; i < n; i++) {
    const [x, y] = at(i), [x2, y2] = at(i + 1), seg = new Mesh(new BoxGeometry(Math.hypot(x2 - x, y2 - y), 0.007, 0.007), wire);
    seg.position.set((x + x2) / 2, (y + y2) / 2, 0); seg.rotation.z = Math.atan2(y2 - y, x2 - x); g.add(seg);
    if (i) { const m = new Mesh(bulb, mats[i % 3]); m.position.set(x, y - 0.03, 0); g.add(m); }
  }
  return g;
}

export function floorLamp() {
  const k = kit(null);
  k.cyl('#39423E', 0.12, 0.13, 0.025, 0, 0, 0);
  k.cyl('#39423E', 0.012, 0.012, 1.15, 0, 0.02, 0);
  k.cyl('#FFE3A8', 0.12, 0.17, 0.24, 0, 1.12, 0, { emissive: '#FFC766', emissiveIntensity: 1.1 });
  return k.g;
}

// Rooftops and lit windows below and around the room, as if it sat high above a city.
export function city(W, D) {
  const g = new Group(), c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = 64; c.height = 256;
  x.fillStyle = '#1B2440'; x.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 20; j++) {
    const r = (i * 7 + j * 13 + i * j * 5) % 11;
    x.fillStyle = r < 5 ? ['#FFD98A', '#FFC46B', '#FFF0C2', '#9CC4E8', '#FFB47A'][r] : '#263154';
    x.fillRect(6 + i * 14, 6 + j * 12.5, 8, 7);
  }
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace;
  const side = new MeshBasicMaterial({ map }), roof = new MeshBasicMaterial({ color: '#2A3558' });
  const spots = [], gap = 1.25;
  for (let i = -13; i <= 13; i++) for (let j = -13; j <= 13; j++) {
    const px = W / 2 + i * gap, pz = D / 2 + j * gap, near = Math.max(Math.abs(px - W / 2) - W / 2, Math.abs(pz - D / 2) - D / 2);
    if (near > 0.75) spots.push([px, pz, near, Math.abs(Math.sin(i * 12.9 + j * 78.2) * 437) % 1]);
  }
  const towers = new InstancedMesh(new BoxGeometry(1, 1, 1), [side, side, roof, roof, side, side], spots.length), m = new Matrix4();
  spots.forEach(([px, pz, , r], i) => {
    const w = 0.6 + r * 0.32, top = -0.45 - ((r * 7) % 1) * 1.7;
    m.makeScale(w, 4, 0.62 + ((r * 3) % 1) * 0.3); m.setPosition(px, top - 2, pz); towers.setMatrixAt(i, m);
  });
  g.add(towers);
  const slab = new Mesh(new BoxGeometry(W + 0.12, 0.3, D + 0.12), new MeshStandardMaterial({ color: '#59627A' }));
  slab.position.set(W / 2, -0.16, D / 2); g.add(slab);
  return g;
}
