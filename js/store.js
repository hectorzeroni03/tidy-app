// All app data lives in localStorage on this device. Photos live in IndexedDB (see photos.js).
const KEY = 'tidy-app-v1';

// Heatmap colors, in the order of the clean types below. The first set is the standard one, the rest are a reward.
const PALETTES = {
  forest: ['#9CC7AE', '#7C9CC9', '#E3A963', '#2F6B57'],
  ocean: ['#A9D6E5', '#F2B66D', '#5BA3C4', '#1F4E79'],
  sunset: ['#F6C77D', '#8E7CC3', '#EE8A5F', '#A8322D'],
  berry: ['#E8B4CF', '#7FA6D6', '#B86BA8', '#5B2A62'],
};
const type = (id, label, rank) => ({ id, label, rank, get color() { return (PALETTES[state.look.colors] || PALETTES.forest)[rank - 1]; } });
export const CLEAN_TYPES = [type('reset', 'Quick reset', 1), type('desk', 'Desk', 2), type('bathroom', 'Bathroom', 3), type('deep', 'Deep clean', 4)];

export const FURNITURE_TYPES = {
  bed: { label: 'Bed', color: '#A9BCD6', w: 140, d: 200, h: 50 },
  desk: { label: 'Desk', color: '#B99572', w: 120, d: 60, h: 75 },
  chair: { label: 'Chair', color: '#8E9C94', w: 50, d: 50, h: 45 },
  dresser: { label: 'Dresser', color: '#B99572', w: 100, d: 50, h: 90 },
  shelf: { label: 'Shelf', color: '#B99572', w: 80, d: 30, h: 180 },
  wallshelf: { label: 'Wall shelf', color: '#B99572', w: 100, d: 30, h: 35, up: 175 }, // up = height off the floor
  nightstand: { label: 'Nightstand', color: '#B99572', w: 45, d: 40, h: 55 },
  basket: { label: 'Basket', color: '#D8C7A0', w: 45, d: 45, h: 40 },
  hook: { label: 'Hook', color: '#8F9A94', w: 40, d: 10, h: 160 },
  couch: { label: 'Couch', color: '#8FA9C4', w: 200, d: 90, h: 45 },
  table: { label: 'Table', color: '#B99572', w: 100, d: 60, h: 45 },
  ottoman: { label: 'Ottoman', color: '#B58E77', w: 65, d: 50, h: 42 },
  tv: { label: 'TV stand', color: '#6F7C76', w: 150, d: 40, h: 50 },
  bin: { label: 'Bin', color: '#7D8C84', w: 35, d: 35, h: 50 },
  fridge: { label: 'Fridge', color: '#C3CDD2', w: 70, d: 70, h: 180 },
  stove: { label: 'Stove', color: '#87918C', w: 60, d: 60, h: 90 },
  sink: { label: 'Kitchen sink', color: '#A9C3CC', w: 60, d: 60, h: 90 },
  counter: { label: 'Counter', color: '#C9B79B', w: 90, d: 60, h: 90 },
  cabinet: { label: 'Cabinet', color: '#B99572', w: 80, d: 45, h: 180 },
  toilet: { label: 'Toilet', color: '#DCE3E4', w: 40, d: 65, h: 45 },
  tub: { label: 'Shower or tub', color: '#A9C3CC', w: 170, d: 75, h: 55 },
  vanity: { label: 'Bathroom sink', color: '#C9B79B', w: 80, d: 50, h: 85 },
  rod: { label: 'Clothes rail', color: '#8F9A94', w: 130, d: 50, h: 165 },
  shoes: { label: 'Shoe rack', color: '#B99572', w: 75, d: 32, h: 50 },
  door: { label: 'Door', color: '#C9A67E', w: 80, d: 10, h: 200 },
  other: { label: 'Other', color: '#B7C4BC', w: 60, d: 60, h: 60 },
};

// For pick lists: alphabetical, with "Other" last.
export const TYPE_LIST = Object.entries(FURNITURE_TYPES)
  .sort(([a, x], [b, y]) => (a === 'other') - (b === 'other') || x.label.localeCompare(y.label));

let uid = Date.now();
export const newId = (p = 'id') => p + (uid++).toString(36);

export function dayKey(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function defaults() {
  const f = (id, roomId, type, name, x, y, extra = {}) => {
    const t = FURNITURE_TYPES[type];
    return { id, roomId, type, name, x, y, w: t.w, d: t.d, h: t.h, spots: [], ...extra };
  };
  const furniture = [
    f('bed', 'bedroom', 'bed', 'Bed', 20, 20, { spots: [{ name: 'Under the bed', items: ['Spare sheets'] }] }),
    f('desk', 'bedroom', 'desk', 'Desk', 260, 20, { spots: [
      { name: 'Top drawer', items: ['Switch', 'iPad'] },
      { name: 'Second drawer', items: ['Cables', 'Chargers'] },
      { name: 'Desk tray', items: ['Papers to keep'] },
      { name: 'Side hook', items: ['Headphones'] },
    ] }),
    f('dchair', 'bedroom', 'chair', 'Desk chair', 295, 95, { spots: [{ name: 'Keep clear', items: [] }] }),
    f('cchair', 'bedroom', 'chair', 'Clothes chair', 190, 160, { spots: [{ name: 'Keep clear', items: [] }] }),
    f('dresser', 'bedroom', 'dresser', 'Dresser', 0, 225, { w: 50, d: 100, spots: [
      { name: 'Top drawers', items: ['Socks', 'Underwear'] }, { name: 'Bottom drawers', items: ['Clean clothes'] },
    ] }),
    f('hamper', 'bedroom', 'basket', 'Hamper', 250, 260, { spots: [{ name: 'Hamper', items: ['Dirty clothes'] }] }),
    f('hook', 'bedroom', 'hook', 'Door hook', 190, 0, { spots: [{ name: 'Hook', items: ['Wear-again clothes', 'Backpack', 'Laptop bag'] }] }),
    f('bdoor', 'bedroom', 'door', 'Door', 100, 330),
    f('couch', 'living', 'couch', 'Couch', 20, 190, { spots: [{ name: 'Arm', items: ['Blanket'] }] }),
    f('ctable', 'living', 'table', 'Coffee table', 60, 100),
    f('tv', 'living', 'tv', 'TV stand', 20, 10, { spots: [{ name: 'Left basket', items: ['Game controllers', 'Remotes'] }] }),
    f('entry', 'living', 'table', 'Entry table', 280, 280, { w: 90, d: 40, h: 80, spots: [
      { name: 'Mail tray', items: ['Mail'] }, { name: 'Bowl', items: ['Keys', 'Wallet'] },
    ] }),
    f('drop', 'living', 'basket', 'Drop basket', 300, 200, { spots: [{ name: 'Drop basket', items: ['Things without a home yet'] }] }),
    f('ldoor', 'living', 'door', 'Door', 180, 330),
  ];
  return {
    v: 1,
    goal: 'A place I feel calm and comfortable',
    rooms: [
      { id: 'bedroom', name: 'Bedroom', w: 380, d: 340 },
      { id: 'living', name: 'Living room', w: 400, d: 340 },
    ],
    furniture,
    resetSpots: [
      { id: 'r1', title: 'Clothes chair', steps: 'Dirty clothes go in the hamper. Wear-again clothes go on the door hook.' },
      { id: 'r2', title: 'Desk chair tech', steps: 'Switch and iPad go in the top desk drawer. Laptop goes in your backpack.' },
      { id: 'r3', title: 'Desk', steps: 'Trash in the bin, cups to the kitchen, papers to keep go in the desk tray.' },
    ],
    log: {},          // { 'YYYY-MM-DD': ['reset', 'desk', ...] }
    checks: { day: null, done: {} },
    messy: {},        // { furnitureId: true }
    units: null,      // 'in' or 'cm'; null follows the device's region
    dropDay: 0,       // 0 = Sunday
    photos: [],       // [{ id, spot, date }] — image data is in IndexedDB
    look: {},         // choices that came with rewards, see rewards.js
    seenRewards: [],  // ids of rewards whose "you unlocked" card was closed
    welcomed: false,  // true once the "did someone set up your rooms?" card is answered
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...defaults(), ...JSON.parse(raw) };
  } catch (e) { console.warn('Could not read saved data', e); }
  return defaults();
}

export const state = load();
const listeners = new Set();
export const subscribe = (fn) => listeners.add(fn);

export function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
}
export function update(fn) {
  fn(state);
  save();
  listeners.forEach((l) => l());
}
export function replaceAll(data) {
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, defaults(), data);
  save();
  listeners.forEach((l) => l());
}

// ----- derived values -----
export function todayChecks() {
  const today = dayKey();
  if (state.checks.day !== today) return {};
  return state.checks.done;
}

export function streak(from = new Date()) {
  const d = new Date(from);
  if (!(state.log[dayKey(d)] || []).length) d.setDate(d.getDate() - 1); // today not done yet: count from yesterday
  let n = 0;
  while ((state.log[dayKey(d)] || []).length) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// The longest run of days with something logged.
export function bestStreak() {
  let best = 0, run = 0, prev = null;
  for (const k of Object.keys(state.log).filter((d) => state.log[d].length).sort()) {
    const day = Math.round(Date.parse(k + 'T00:00Z') / 864e5);
    run = prev !== null && day - prev === 1 ? run + 1 : 1;
    best = Math.max(best, run); prev = day;
  }
  return best;
}
export const cleanNights = () => Object.values(state.log).filter((l) => l.length).length;

export function topType(day) {
  const list = state.log[day] || [];
  let best = null;
  for (const id of list) {
    const t = CLEAN_TYPES.find((c) => c.id === id);
    if (t && (!best || t.rank > best.rank)) best = t;
  }
  return best;
}

export function toggleLog(type, day = dayKey()) {
  update((s) => {
    const list = s.log[day] ? [...s.log[day]] : [];
    const i = list.indexOf(type);
    if (i >= 0) list.splice(i, 1); else list.push(type);
    if (list.length) s.log[day] = list; else delete s.log[day];
  });
}

export function allItems() {
  const out = [];
  for (const f of state.furniture) {
    const room = state.rooms.find((r) => r.id === f.roomId);
    for (const sp of f.spots) for (const item of sp.items) out.push({ item, spot: sp.name, furniture: f, room });
  }
  return out;
}
