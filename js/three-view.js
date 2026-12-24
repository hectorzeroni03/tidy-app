import { WebGLRenderer, Scene, PerspectiveCamera, Color, HemisphereLight, DirectionalLight, Mesh, BoxGeometry, PlaneGeometry,
  MeshStandardMaterial, MeshBasicMaterial, Group, Raycaster, Vector2, CanvasTexture, Sprite, SpriteMaterial,
  DoubleSide, SRGBColorSpace, PointLight, OrbitControls, Box3, Vector3 } from '../vendor/three-bundle.js';
import { FURNITURE_TYPES } from './store.js';
import { facing } from './facing.js';
import { model } from './furniture-models.js';
import { overlaps, isDoor } from './layout.js';
import { blockers, findSpot, plant, pet, vacuum, trophyShelf, rug, stringLights, floorLamp, nightWindow } from './decor.js';

const CM = 0.01; // 1 unit = 1 m
let hemi, sun, movers = [], vacuumAt = null;
const still = matchMedia('(prefers-reduced-motion: reduce)');
let renderer, scene, camera, controls, group, host, onPick, raf, lastView;
const pickables = [], faders = [];

function init() {
  renderer = new WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  scene = new Scene();
  scene.background = new Color('#E9EEE8');
  camera = new PerspectiveCamera(45, 1, 0.05, 100);
  hemi = new HemisphereLight('#ffffff', '#c9bfae', 1.6);
  scene.add(hemi);
  sun = new DirectionalLight('#ffffff', 1.6);
  sun.position.set(3, 6, 4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
  scene.add(sun);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.minDistance = 1.5; controls.maxDistance = 14;
  controls.enablePan = false;

  // tap to select (ignore drags)
  const ray = new Raycaster(), v = new Vector2();
  let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
    const r = renderer.domElement.getBoundingClientRect();
    v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v, camera);
    const hits = ray.intersectObjects(pickables, false);
    const hit = hits.find((x) => !x.object.userData.door) || hits[0]; // a door in front never blocks the furniture behind it
    onPick && onPick(hit ? hit.object.userData.id : null);
  });
  new ResizeObserver(size).observe(renderer.domElement);
}

function size() {
  if (!host) return;
  const w = host.clientWidth, h = host.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}

function label(name, messy) {
  const text = messy ? `● ${name}` : name;
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  const fs = 44; ctx.font = `600 ${fs}px Inter, system-ui, sans-serif`;
  const w = Math.ceil(ctx.measureText(text).width) + 36;
  c.width = w; c.height = fs + 28;
  ctx.font = `600 ${fs}px Inter, system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath(); ctx.roundRect(0, 0, c.width, c.height, 18); ctx.fill();
  ctx.fillStyle = messy ? '#C2410C' : '#1E2A24'; ctx.textBaseline = 'middle'; ctx.fillText(text, 18, c.height / 2 + 2);
  const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace;
  const s = new Sprite(new SpriteMaterial({ map: tex, depthTest: false }));
  s.renderOrder = 10;
  const k = 0.0024; s.scale.set(c.width * k, c.height * k, 1);
  return s;
}

// A thick glowing frame, drawn over everything so it shows even behind other furniture.
function outline(size, mid) {
  const g = new Group(), t = 0.03, mat = new MeshBasicMaterial({ color: '#E8590C', depthTest: false, transparent: true });
  const bar = (w, h, d, x, y, z) => { const m = new Mesh(new BoxGeometry(w, h, d), mat); m.position.set(mid.x + x, mid.y + y, mid.z + z); m.renderOrder = 9; g.add(m); };
  const w = size.x + 0.08, h = size.y + 0.04, d = size.z + 0.08;
  for (const a of [-0.5, 0.5]) for (const b of [-0.5, 0.5]) {
    bar(w + t, t, t, 0, a * h, b * d); bar(t, h + t, t, a * w, 0, b * d); bar(t, t, d + t, a * w, b * h, 0);
  }
  return g;
}

// ----- what a streak unlocked (see rewards.js) -----
function decorate(room, furniture, messy, deco, W, D) {
  const taken = blockers(room, furniture), cx = room.w / 2, cy = room.d / 2;
  const toWall = (x, y) => Math.min(x, room.w - x) + Math.min(y, room.d - y); // lowest in the corners
  // The camera starts at the bottom right of the plan, so count what stands between a spot and that corner.
  const hidden = (x, y) => [35, 60, 85, 110].filter((r) => furniture.some((f) => f.h > 35 && !f.up && !isDoor(f) && overlaps({ x: x + r * 0.58 - 15, y: y + r * 0.81 - 15, w: 30, d: 30 }, f))).length;
  const back = (x, y) => toWall(x, y) + (x + y) * 0.2;
  const put = (g, spot, turn = 0) => { g.rotation.y = turn; g.position.set((spot.x + spot.w / 2) * CM, 0, (spot.y + spot.d / 2) * CM); group.add(g); taken.push(spot); return g; };
  const warm = (x, y, z, power, reach) => { const l = new PointLight('#FFC173', power, reach, 1.6); l.position.set(x, y, z); group.add(l); };

  if (deco.rug) { const g = rug(deco.rug, W, D); g.position.set(W / 2, 0.001, D / 2); group.add(g); }
  if (deco.pet) {
    const spot = findSpot(room, taken, 62, 62, (x, y) => Math.hypot(x - cx, y - cy) + hidden(x, y) * 60), asleep = !furniture.some((f) => messy[f.id]);
    if (spot) {
      const p = pet(deco.pet.kind, asleep);
      put(p.g, spot);
      movers.push((t) => { if (asleep) p.body.scale.y = 1 + Math.sin(t * 1.6) * 0.035; else p.body.rotation.y = Math.sin(t * 0.9) * 0.45; });
      const tag = label([deco.pet.name, asleep ? 'zzz' : ''].filter(Boolean).join(' ') || '?!');
      tag.position.set(p.g.position.x, asleep ? 0.42 : 0.72, p.g.position.z);
      group.add(tag);
      if (asleep) movers.push((t) => { tag.position.y = 0.42 + Math.sin(t * 1.6) * 0.02; });
    }
  }
  if (deco.trophies) {
    // Back against a wall: the far wall or the left one if there is space, otherwise any.
    const spots = [[80, 28, 0, (x, y) => y], [28, 80, Math.PI / 2, (x) => x + 1], [28, 80, -Math.PI / 2, (x) => room.w - x + 2], [80, 28, Math.PI, (x, y) => room.d - y + 3]]
      .map(([w, d, turn, score]) => ({ turn, spot: findSpot(room, taken, w, d, score) })).filter((o) => o.spot).sort((a, b) => a.spot.s - b.spot.s);
    if (spots[0]) put(trophyShelf(deco.trophies), spots[0].spot, spots[0].turn);
  }
  if (deco.plant) { const spot = findSpot(room, taken, 40, 40, back); if (spot) put(plant(deco.plant), spot); }
  if (deco.night) {
    const spot = findSpot(room, taken, 30, 30, back);
    if (spot) { const g = put(floorLamp(), spot); warm(g.position.x, 1.3, g.position.z, 3.2, 7); } else warm(W / 2, 1.8, D / 2, 3.2, 7);
    // On the far or the left wall, where the least furniture stands in front of it.
    const w = Math.min(1.5, Math.max(W, D) * 0.4), h = 1.1, best = [];
    for (const side of ['far', 'left']) {
      const len = side === 'far' ? room.w : room.d, half = w * 50 + 35;
      for (let at = half; at <= len - half; at += 10) {
        const zone = { h: 210, ...(side === 'far' ? { x: at - half, y: 0, w: half * 2, d: 25 } : { x: 0, y: at - half, w: 25, d: half * 2 }) };
        best.push({ side, at, cost: furniture.reduce((n, f) => n + ((f.up || 0) + f.h > 90 && overlaps(zone, f) ? (f.up || 0) + f.h : 0), 0) + Math.abs(at - len / 2) * 0.1 + (side === 'left' ? 5 : 0) });
      }
    }
    best.sort((a, b) => a.cost - b.cost);
    if (best[0]) {
      const { side, at } = best[0], g = nightWindow(w, h, deco.night), far = side === 'far';
      g.position.set(far ? at * CM : 0.01, 0.95, far ? 0.01 : at * CM); g.rotation.y = far ? 0 : Math.PI / 2;
      group.add(g); faders.push({ hide: g, x: far ? W / 2 : 0, z: far ? 0 : D / 2, out: far ? [0, -1] : [-1, 0] });
      const moon = new PointLight('#8FB0FF', 1.6, 5, 1.5); moon.position.set(g.position.x + (far ? 0 : 0.5), 1.5, g.position.z + (far ? 0.5 : 0)); group.add(moon);
    }
  }
  if (deco.vacuum) roam(room, taken);
}

// The robot vacuum drives from one free patch of floor to the next, straight on when it can.
function roam(room, taken) {
  const step = Math.max(20, Math.ceil(Math.max(room.w, room.d) / 30)), open = new Set(), key = (i, j) => `${i},${j}`;
  for (let i = 0; 18 + i * step <= room.w - 18; i++) for (let j = 0; 18 + j * step <= room.d - 18; j++) {
    if (!taken.some((o) => overlaps({ x: i * step, y: j * step, w: 36, d: 36, h: 30 }, o))) open.add(key(i, j));
  }
  // Keep to the biggest connected patch, so it never gets stuck in a gap between furniture.
  let free = new Set();
  while (open.size) {
    const patch = new Set(), next = [open.values().next().value];
    while (next.length) {
      const c = next.pop();
      if (!open.delete(c)) continue;
      patch.add(c);
      const [i, j] = c.split(',').map(Number);
      next.push(key(i + 1, j), key(i - 1, j), key(i, j + 1), key(i, j - 1));
    }
    if (patch.size > free.size) free = patch;
  }
  if (!free.size) return;
  const same = vacuumAt && vacuumAt.room === room.id && free.has(key(...vacuumAt.to));
  const at = same ? vacuumAt : { room: room.id, from: [...free][Math.floor(free.size / 2)].split(',').map(Number), dir: [1, 0], start: null };
  if (same) at.from = at.to;
  at.to = at.from; at.start = null; vacuumAt = at;
  const g = vacuum(), pos = ([i, j]) => [(18 + i * step) * CM, (18 + j * step) * CM];
  const place = (k) => { const [ax, az] = pos(at.from), [bx, bz] = pos(at.to); g.position.set(ax + (bx - ax) * k, 0, az + (bz - az) * k); };
  place(0); g.rotation.y = Math.atan2(at.dir[0], at.dir[1]); group.add(g);
  movers.push((t) => {
    if (at.start === null) at.start = t;
    let k = (t - at.start) / (step * 0.03); // 33 cm a second
    if (k >= 1) {
      at.from = at.to; at.start = t; k = 0;
      const ways = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => free.has(key(at.from[0] + a, at.from[1] + b)));
      const ahead = ways.find((d) => d[0] === at.dir[0] && d[1] === at.dir[1]), sides = ways.filter((d) => d[0] !== -at.dir[0] || d[1] !== -at.dir[1]);
      const next = ahead && Math.random() < 0.85 ? ahead : (sides.length ? sides : ways)[Math.floor(Math.random() * (sides.length || ways.length))];
      if (!next) return;
      at.dir = next; at.to = [at.from[0] + next[0], at.from[1] + next[1]];
    }
    place(k);
    const want = Math.atan2(at.dir[0], at.dir[1]), off = Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y));
    g.rotation.y += off * 0.12;
  });
}

function build(room, furniture, sel, messy, found, deco) {
  if (group) { scene.remove(group); group.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material || []].flat()) { m.map?.dispose(); m.dispose(); } }); }
  group = new Group(); pickables.length = 0; faders.length = 0; movers = [];
  scene.background.set(deco.night ? '#151A24' : '#E9EEE8');
  hemi.intensity = deco.night ? 0.8 : 1.6; hemi.color.set(deco.night ? '#8FA3D9' : '#ffffff');
  sun.intensity = deco.night ? 0.25 : 1.6; sun.color.set(deco.night ? '#9DB4F0' : '#ffffff');
  const W = room.w * CM, D = room.d * CM;
  const floor = new Mesh(new PlaneGeometry(W, D), new MeshStandardMaterial({ color: '#E2D5BE', roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, D / 2); floor.receiveShadow = true;
  group.add(floor);
  const wallH = deco.night || furniture.some((f) => f.up) ? 2.3 : 1.1; // tall enough for what hangs on them
  // Walls in plan order: top, right, bottom, left. `out` points away from the room.
  const walls = [[W, W / 2, 0, 0, [0, -1]], [D, W, D / 2, Math.PI / 2, [1, 0]], [W, W / 2, D, 0, [0, 1]], [D, 0, D / 2, Math.PI / 2, [-1, 0]]];
  for (const [len, x, z, turn, out] of walls) {
    const wall = new Mesh(new PlaneGeometry(len, wallH), new MeshStandardMaterial({ color: deco.wall || '#F3EFE7', side: DoubleSide, transparent: true }));
    wall.rotation.y = turn; wall.position.set(x, wallH / 2, z);
    group.add(wall);
    faders.push({ meshes: [wall], x, z, out, solid: deco.night ? 1 : 0.85, faded: 0.05 });
    if (deco.lights) {
      const string = stringLights(len, deco.night);
      string.rotation.y = turn; string.position.set(x - out[0] * 0.03, wallH - 1.1, z - out[1] * 0.03);
      group.add(string); faders.push({ hide: string, x, z, out });
    }
  }
  for (const f of furniture) {
    const t = FURNITURE_TYPES[f.type] || FURNITURE_TYPES.other;
    const w = f.w * CM, d = f.d * CM;
    const h = f.type === 'hook' ? Math.min(f.h * CM, 1.05) : f.h * CM; // the walls are drawn 1.1 m high
    const dir = facing(f, room, furniture), sideways = dir % 2 === 1;
    const piece = model(f.type, t.color, sideways ? d : w, h, sideways ? w : d, { tint: f.id === sel ? '#F0A030' : null, name: f.name, messy: !!messy[f.id] });
    if (f.id === found) {
      const own = new Box3().setFromObject(piece);
      piece.add(outline(own.getSize(new Vector3()), own.getCenter(new Vector3())));
    }
    if (deco.night && f.type === 'nightstand') piece.traverse((o) => { if (o.material?.color?.getHexString() === 'fbe9c0') { o.material.emissive.set('#FFC766'); o.material.emissiveIntensity = 1.1; } });
    piece.rotation.y = -(dir + (f.diag ? 0.5 : 0)) * Math.PI / 2;
    piece.position.set(f.x * CM + w / 2, (f.up || 0) * CM, f.y * CM + d / 2);
    group.add(piece);
    if (f.type === 'door') {
      const meshes = [];
      piece.traverse((o) => { if (o.isMesh) meshes.push(o); });
      faders.push({ meshes, x: piece.position.x, z: piece.position.z, out: walls[dir][4], solid: 1, faded: 0.22 });
    }
    const box = new Box3().setFromObject(piece), size = box.getSize(new Vector3()), mid = box.getCenter(new Vector3());
    // An invisible box around the piece makes thin parts, like table legs, easy to tap.
    const hit = new Mesh(new BoxGeometry(size.x, size.y, size.z), new MeshBasicMaterial({ visible: false }));
    hit.position.copy(mid); hit.userData.id = f.id; hit.userData.door = f.type === 'door';
    group.add(hit); pickables.push(hit);
    const tag = label(f.name, !!messy[f.id]);
    tag.position.set(mid.x, box.max.y + 0.12, mid.z);
    group.add(tag);
  }
  decorate(room, furniture, messy, deco, W, D);
  scene.add(group);
  const mid = wallH > 2 ? 0.8 : 0.3, view = `${room.id}:${room.w}x${room.d}:${mid}`; // frame the room again when it changes size
  if (lastView !== view) {
    lastView = view;
    const reach = Math.max(W, D, 3); // small rooms still need space for tall furniture
    controls.target.set(W / 2, mid, D / 2);
    camera.position.set(W / 2 + reach * 0.85, reach * 1.2 + mid - 0.3, D / 2 + reach * 1.2);
    controls.update();
  }
}

// Walls and doors between the camera and the room turn see-through, so they never hide the furniture.
function fade() {
  for (const f of faders) {
    const near = (camera.position.x - f.x) * f.out[0] + (camera.position.z - f.z) * f.out[1] > 0;
    if (f.near === near) continue;
    f.near = near;
    if (f.hide) { f.hide.visible = !near; continue; }
    for (const m of f.meshes) {
      const opacity = near ? f.faded : f.solid, clear = opacity < 1;
      if (m.material.transparent !== clear) { m.material.transparent = clear; m.material.needsUpdate = true; }
      m.material.opacity = opacity;
      m.material.depthWrite = !near;
      if (f.solid === 1) m.castShadow = !near;
    }
  }
}

function loop(now = 0) {
  raf = requestAnimationFrame(loop);
  if (!still.matches) movers.forEach((move) => move(now / 1000));
  controls.update(); fade(); renderer.render(scene, camera);
}

export function show(el, room, furniture, sel, messy, pick, found, deco = {}) {
  if (!renderer) init();
  host = el; onPick = pick;
  el.innerHTML = '';
  el.appendChild(renderer.domElement);
  size();
  build(room, furniture, sel, messy, found, deco);
  cancelAnimationFrame(raf); loop();
}
export function hide() { cancelAnimationFrame(raf); host = null; }
