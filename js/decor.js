// 3D models for the things a streak unlocks, and where they fit in a room. Models are in metres, like furniture-models.js.
import { Group, Mesh, MeshBasicMaterial, SphereGeometry, BoxGeometry, CanvasTexture, SRGBColorSpace } from '../vendor/three-bundle.js';
import { kit } from './furniture-models.js';
import { overlaps, isDoor } from './layout.js';

const GOLD = { color: '#D9A62E', metalness: 0.55, roughness: 0.35 };
const LEAF = ['#4E8F5E', '#64A56F', '#3F7D52'];

// Clean floor: the furniture, with space kept free in front of doors.
export const blockers = (room, furniture) => furniture.map((f) => (isDoor(f) ? { x: f.x - 20, y: f.y - 20, w: f.w + 40, d: f.d + 40, h: 200 } : f));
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

// The view from the window, painted once: 'city' is a skyline with lit windows, 'moon' is trees under a full moon.
function nightView(kind) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), W = c.width = 640, H = c.height = 480;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sky = x.createLinearGradient(0, 0, 0, H);
  (kind === 'city' ? [[0, '#0B1230'], [0.55, '#27305C'], [1, '#6B4F6E']] : [[0, '#0A1430'], [0.6, '#1E3A5F'], [1, '#3B5F7C']]).forEach(([a, b]) => sky.addColorStop(a, b));
  x.fillStyle = sky; x.fillRect(0, 0, W, H);
  for (let i = 0; i < (kind === 'city' ? 25 : 90); i++) { x.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.6})`; x.beginPath(); x.arc(rnd() * W, rnd() * H * 0.55, 0.7 + rnd() * 1.1, 0, 7); x.fill(); }
  if (kind === 'city') {
    // Three rows of buildings: the far ones are paler and hazier.
    [['#3A3F6B', 0.42, 34, 0.35, 5], ['#232A50', 0.56, 52, 0.75, 7], ['#121831', 0.74, 80, 1, 10]].forEach(([wall, top, wide, glow, pane]) => {
      for (let bx = -20; bx < W;) {
        const w = wide * (0.7 + rnd() * 0.8), y = H * (top + (rnd() - 0.6) * 0.24);
        x.fillStyle = wall; x.fillRect(bx, y, w, H - y);
        if (rnd() < 0.2) x.fillRect(bx + w / 2 - 1, y - 22, 2, 22);
        for (let wy = y + pane; wy < H; wy += pane * 1.8) for (let wx = bx + pane * 0.7; wx < bx + w - pane; wx += pane * 1.5) {
          if (rnd() < 0.36) { x.globalAlpha = glow * (0.45 + rnd() * 0.55); x.fillStyle = ['#FFD58A', '#FFC06A', '#FFE9BD', '#BFD8F2'][Math.floor(rnd() * 3.4)]; x.fillRect(wx, wy, pane * 0.7, pane * 0.95); x.globalAlpha = 1; }
        }
        bx += w + rnd() * 5;
      }
    });
  } else {
    const mx = W * 0.68, my = H * 0.27, halo = x.createRadialGradient(mx, my, 20, mx, my, 170);
    halo.addColorStop(0, 'rgba(255,246,214,.55)'); halo.addColorStop(1, 'rgba(255,246,214,0)');
    x.fillStyle = halo; x.fillRect(0, 0, W, H);
    x.fillStyle = '#FFF6DC'; x.beginPath(); x.arc(mx, my, 38, 0, 7); x.fill();
    x.fillStyle = 'rgba(214,200,164,.5)'; for (const [a, b, r] of [[-12, -8, 9], [10, 6, 7], [-4, 16, 5]]) { x.beginPath(); x.arc(mx + a, my + b, r, 0, 7); x.fill(); }
    [['#274560', 0.62], ['#1A3148', 0.7], ['#0E1D2E', 0.8]].forEach(([tone, base], row) => {
      x.fillStyle = tone; x.fillRect(0, H * (base + 0.08), W, H);
      for (let tx = -20; tx < W + 20; tx += 20 + row * 12 + rnd() * 16) {
        const h = 60 + row * 34 + rnd() * 50, w = h * 0.36, y = H * (base + 0.12);
        for (let k = 0; k < 4; k++) { const ty = y - h + h * k * 0.2, half = w * (0.3 + k * 0.23) / 1.1; x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx - half, ty + h * 0.36); x.lineTo(tx + half, ty + h * 0.36); x.fill(); }
      }
    });
  }
  return c;
}
const views = {}; // painted when first needed
// A framed window with curtains, w by h metres, facing +z, its bottom edge at y = 0.
export function nightWindow(w, h, kind) {
  const map = new CanvasTexture(views[kind] ||= nightView(kind)); map.colorSpace = SRGBColorSpace; map.anisotropy = 4;
  const k = kit(null), g = k.g, view = new Mesh(new BoxGeometry(w, h, 0.01), new MeshBasicMaterial({ map }));
  view.position.set(0, h / 2, 0.005); g.add(view);
  const bar = (bw, bh, bx, by, t = 0.05) => k.box('#F4F1EA', bw, bh, t, bx, by, 0.02, 0.006);
  bar(w + 0.12, 0.06, 0, -0.06); bar(w + 0.12, 0.06, 0, h); for (const s of [-1, 1]) bar(0.06, h + 0.06, s * (w / 2 + 0.03), -0.03);
  bar(0.03, h, 0, 0, 0.03); bar(w, 0.03, 0, h * 0.5, 0.03);
  k.box('#F4F1EA', w + 0.24, 0.035, 0.14, 0, -0.085, 0.06, 0.01);                        // sill
  k.box('#39423E', w + 0.62, 0.022, 0.022, 0, h + 0.13, 0.08, 0.008);                    // curtain rail
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(i % 2 ? '#C9BBA3' : '#D8CCB6', 0.075, h + 0.36, 0.045, s * (w / 2 + 0.05 + i * 0.065), -0.23, 0.075 + (i % 2) * 0.015, 0.02);
  return g;
}
