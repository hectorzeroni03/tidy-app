import { WebGLRenderer, Scene, PerspectiveCamera, Color, HemisphereLight, DirectionalLight, Mesh, BoxGeometry, PlaneGeometry,
  MeshStandardMaterial, MeshBasicMaterial, Group, Raycaster, Vector2, CanvasTexture, Sprite, SpriteMaterial,
  DoubleSide, SRGBColorSpace, OrbitControls, Box3, Vector3 } from '../vendor/three-bundle.js';
import { FURNITURE_TYPES } from './store.js';
import { facing } from './facing.js';
import { model } from './furniture-models.js';

const CM = 0.01; // 1 unit = 1 m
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
  scene.add(new HemisphereLight('#ffffff', '#c9bfae', 1.6));
  const sun = new DirectionalLight('#ffffff', 1.6);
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

function build(room, furniture, sel, messy, found) {
  if (group) { scene.remove(group); group.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose?.(); }); }
  group = new Group(); pickables.length = 0; faders.length = 0;
  const W = room.w * CM, D = room.d * CM;
  const floor = new Mesh(new PlaneGeometry(W, D), new MeshStandardMaterial({ color: '#E2D5BE', roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, D / 2); floor.receiveShadow = true;
  group.add(floor);
  const wallH = 1.1;
  // Walls in plan order: top, right, bottom, left. `out` points away from the room.
  const walls = [[W, W / 2, 0, 0, [0, -1]], [D, W, D / 2, Math.PI / 2, [1, 0]], [W, W / 2, D, 0, [0, 1]], [D, 0, D / 2, Math.PI / 2, [-1, 0]]];
  for (const [len, x, z, turn, out] of walls) {
    const wall = new Mesh(new PlaneGeometry(len, wallH), new MeshStandardMaterial({ color: '#F3EFE7', side: DoubleSide, transparent: true }));
    wall.rotation.y = turn; wall.position.set(x, wallH / 2, z);
    group.add(wall);
    faders.push({ meshes: [wall], x, z, out, solid: 0.85, faded: 0.08 });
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
    piece.rotation.y = -(dir + (f.diag ? 0.5 : 0)) * Math.PI / 2;
    piece.position.set(f.x * CM + w / 2, 0, f.y * CM + d / 2);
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
  scene.add(group);
  const view = `${room.id}:${room.w}x${room.d}`; // frame the room again when it changes size
  if (lastView !== view) {
    lastView = view;
    const reach = Math.max(W, D, 3); // small rooms still need space for tall furniture
    controls.target.set(W / 2, 0.3, D / 2);
    camera.position.set(W / 2 + reach * 0.85, reach * 1.2, D / 2 + reach * 1.2);
    controls.update();
  }
}

// Walls and doors between the camera and the room turn see-through, so they never hide the furniture.
function fade() {
  for (const f of faders) {
    const near = (camera.position.x - f.x) * f.out[0] + (camera.position.z - f.z) * f.out[1] > 0;
    if (f.near === near) continue;
    f.near = near;
    for (const m of f.meshes) {
      const opacity = near ? f.faded : f.solid, clear = opacity < 1;
      if (m.material.transparent !== clear) { m.material.transparent = clear; m.material.needsUpdate = true; }
      m.material.opacity = opacity;
      m.material.depthWrite = !near;
      if (f.solid === 1) m.castShadow = !near;
    }
  }
}

function loop() { raf = requestAnimationFrame(loop); controls.update(); fade(); renderer.render(scene, camera); }

export function show(el, room, furniture, sel, messy, pick, found) {
  if (!renderer) init();
  host = el; onPick = pick;
  el.innerHTML = '';
  el.appendChild(renderer.domElement);
  size();
  build(room, furniture, sel, messy, found);
  cancelAnimationFrame(raf); loop();
}
export function hide() { cancelAnimationFrame(raf); host = null; }
