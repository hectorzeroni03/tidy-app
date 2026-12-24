// The mess drawn on a piece of furniture while it is marked messy. Same coordinates as furniture-models.js:
// metres, middle of the footprint at 0, front at +z. Positions are fixed so the mess doesn't jump on every redraw.
const RED = '#C9665B', BLUE = '#5F82B5', NAVY = '#3F4E68', CREAM = '#EDE6D8', GREEN = '#7FA98E', YELLOW = '#E3B563', DARK = '#39423E', WHITE = '#FAFAF7';

const tilt = (m, y = 0, x = 0, z = 0) => { m.rotation.set(x, y, z); return m; };

// A heap of clothes: rumpled, overlapping lumps with sleeves hanging out. s = width of the heap.
function clothes(k, x, y, z, s) {
  tilt(k.box(NAVY, s, s * 0.22, s * 0.75, x, y, z, 0.05), 0.2, 0, 0.05);
  tilt(k.box(RED, s * 0.75, s * 0.24, s * 0.55, x - s * 0.1, y + s * 0.15, z + s * 0.05, 0.05), -0.5, 0.1, -0.14);
  tilt(k.box(CREAM, s * 0.55, s * 0.2, s * 0.5, x + s * 0.12, y + s * 0.3, z - s * 0.04, 0.05), 0.8, -0.1, 0.18);
  tilt(k.box(GREEN, s * 0.42, s * 0.16, s * 0.34, x - s * 0.04, y + s * 0.44, z + s * 0.02, 0.04), 0.1, 0.16, -0.12);
}
// One garment lying flat, for floors and arms.
const garment = (k, c, x, y, z, s, turn) => {
  tilt(k.box(c, s, 0.035, s * 0.7, x, y, z, 0.016), turn);
  tilt(k.box(c, s * 1.4, 0.03, s * 0.24, x, y + 0.004, z, 0.014), turn + 0.35);
};
function papers(k, x, y, z, n = 5) {
  for (let i = 0; i < n; i++) tilt(k.box(i === 2 ? '#F3E2B8' : WHITE, 0.2, 0.004, 0.27, x + ((i * 7) % 5 - 2) * 0.03, y + i * 0.005, z + ((i * 3) % 4 - 1.5) * 0.025, 0.002), i * 0.9);
}
function mug(k, c, x, y, z) {
  k.cyl(c, 0.042, 0.036, 0.095, x, y, z);
  k.cyl('#5A4334', 0.035, 0.035, 0.004, x, y + 0.093, z);
}
function plates(k, x, y, z, n = 4) {
  for (let i = 0; i < n; i++) k.cyl(i % 2 ? '#D5E0E2' : WHITE, 0.115, 0.07, 0.02, x + (i % 3 - 1) * 0.012, y + i * 0.02, z + (i % 2) * 0.012);
  tilt(k.box('#AEB7B5', 0.17, 0.008, 0.018, x, y + n * 0.02, z, 0.003), 0.7);
}
const can = (k, c, x, y, z) => { k.cyl(c, 0.031, 0.031, 0.115, x, y, z); k.cyl('#C7CECC', 0.027, 0.03, 0.006, x, y + 0.115, z); };
const bottle = (k, c, x, y, z, h = 0.2) => { k.cyl(c, 0.034, 0.034, h * 0.72, x, y, z); k.cyl(DARK, 0.014, 0.02, h * 0.28, x, y + h * 0.72, z); };
const ball = (k, x, y, z, c = WHITE) => tilt(k.box(c, 0.07, 0.06, 0.065, x, y, z, 0.022), x * 9, 0.4, 0.3); // crumpled paper
function cable(k, x, y, z) {
  for (let i = 0; i < 9; i++) { // short pieces laid along a squiggle
    const a = i * 0.8;
    tilt(k.box(DARK, 0.065, 0.01, 0.01, x + (i - 4) * 0.028, y, z + Math.sin(a) * 0.05, 0.004), Math.cos(a) * -1.1);
  }
}
function toiletries(k, x, y, z) {
  bottle(k, GREEN, x, y, z, 0.2); bottle(k, YELLOW, x + 0.08, y, z + 0.03, 0.15);
  tilt(k.box(RED, 0.15, 0.03, 0.035, x + 0.06, y, z + 0.12, 0.012), 0.5);
}
const bag = (k, c, x, y, z, s) => { // tied trash or shopping bag
  k.box(c, s, s * 0.9, s * 0.85, x, y, z, s * 0.3);
  k.cyl(c, s * 0.16, s * 0.05, s * 0.2, x, y + s * 0.86, z);
};

const CLUTTER = {
  bed(k, w, h, d) {
    clothes(k, w * 0.16, h * 1.05, d * 0.2, Math.min(0.55, w * 0.45));
    garment(k, YELLOW, -w * 0.22, h * 1.06, d * 0.02, 0.34, 0.6);
    garment(k, BLUE, -w * 0.1, 0.005, d / 2 + 0.16, 0.3, -0.3);
  },
  desk(k, w, h, d) {
    papers(k, -w * 0.33, h, d * 0.18, 6);
    papers(k, w * 0.2, h, -d * 0.05, 5);
    plates(k, w * 0.35, h, d * 0.2, 3);
    mug(k, RED, w * 0.12, h, d * 0.32); mug(k, YELLOW, w * 0.4, h, -d * 0.25);
    can(k, RED, -w * 0.43, h, -d * 0.25);
    cable(k, -w * 0.05, h, d * 0.38);
    ball(k, w * 0.05, 0, d / 2 + 0.12); ball(k, -w * 0.2, 0, d / 2 + 0.04, '#F3E2B8');
  },
  chair(k, w, h, d, name) {
    if (/desk|office|gaming/i.test(name)) { // tech piles up here: laptop bag, tablet, game console
      tilt(k.box(NAVY, w * 0.8, 0.3, 0.13, 0, h, -d * 0.18, 0.05), 0.08, -0.2);
      k.box(DARK, w * 0.3, 0.02, 0.03, 0, h + 0.31, -d * 0.24, 0.008);
      tilt(k.box(DARK, 0.25, 0.014, 0.18, 0.03, h + 0.012, d * 0.2, 0.006), 0.35);
      tilt(k.box('#8FB0BF', 0.22, 0.004, 0.15, 0.03, h + 0.027, d * 0.2, 0.002), 0.35);
      tilt(k.box(DARK, 0.2, 0.02, 0.09, -0.02, h + 0.034, d * 0.16, 0.008), -0.4);
      cable(k, 0, h + 0.012, d * 0.42);
      return;
    }
    clothes(k, 0, h, 0.01, w * 0.95);
    garment(k, YELLOW, 0, h + 0.42, -d * 0.42, w * 0.62, 0);
    tilt(k.box(BLUE, w * 0.4, 0.34, 0.03, -w * 0.2, h + 0.1, -d * 0.35, 0.014), 0, -0.1);
    garment(k, GREEN, w * 0.15, 0.005, d / 2 + 0.08, w * 0.6, 0.5);
  },
  dresser(k, w, h, d) {
    clothes(k, -w * 0.22, h, 0, Math.min(0.42, w * 0.42));
    bottle(k, GREEN, w * 0.2, h, -d * 0.1); bottle(k, YELLOW, w * 0.3, h, d * 0.1, 0.15);
    papers(k, w * 0.32, h, -d * 0.12, 3);
    k.box(CREAM, w * 0.2, 0.2, 0.03, w * 0.24, h * 0.62, d / 2 + 0.03, 0.014);        // hanging out of a drawer
    k.box(RED, w * 0.16, 0.16, 0.03, -w * 0.2, h * 0.42, d / 2 + 0.03, 0.014);
  },
  shelf(k, w, h, d) {
    [RED, CREAM, BLUE, YELLOW].forEach((c, i) => tilt(k.box(c, 0.22, 0.035, 0.16, w * 0.05 + (i % 2) * 0.02, h + i * 0.035, 0, 0.005), i * 0.5));
    [GREEN, RED, BLUE].forEach((c, i) => tilt(k.box(c, 0.2, 0.035, 0.15, -w * 0.12 + i * 0.03, i * 0.035, d / 2 + 0.12, 0.005), 0.4 + i * 0.6));
    papers(k, w * 0.25, 0.002, d / 2 + 0.16, 3);
  },
  nightstand(k, w, h, d) {
    mug(k, RED, -w * 0.32, h, d * 0.25); mug(k, BLUE, w * 0.32, h, d * 0.1);
    ball(k, w * 0.12, h, d * 0.32); cable(k, 0, h, d * 0.38);
    k.box(CREAM, w * 0.4, 0.14, 0.03, 0, h * 0.5, d / 2 + 0.03, 0.014);
  },
  basket(k, w, h, d) {
    clothes(k, 0, h * 0.9, 0, w * 0.95);
    garment(k, BLUE, w * 0.55, 0.005, d * 0.35, w * 0.7, 0.7);
    tilt(k.box(YELLOW, w * 0.3, h * 0.5, 0.03, -w * 0.1, h * 0.45, d * 0.48, 0.014), 0, -0.08);
  },
  bin(k, w, h, d) {
    bag(k, '#4A5450', 0, h * 0.92, 0, w * 0.72);
    ball(k, w * 0.5, 0, d * 0.5); ball(k, -w * 0.3, 0, d * 0.75, '#F3E2B8');
    tilt(k.box('#C9A878', 0.16, 0.05, 0.12, -w * 0.65, 0, d * 0.35, 0.006), 0.5);
  },
  hook(k, w, h, d) {
    const z = -d / 2 + 0.09;
    [[RED, -0.3, 0.52], [CREAM, -0.02, 0.6], [NAVY, 0.28, 0.48]].forEach(([c, x, len], i) =>
      tilt(k.box(c, w * 0.42, len, 0.09, x * w, h - 0.06 - len, z + (i % 2) * 0.04, 0.04), 0, 0, (i - 1) * 0.06));
    garment(k, GREEN, 0.05, 0.005, 0.18, 0.32, 0.4);
  },
  couch(k, w, h, d) {
    clothes(k, w * 0.2, h * 1.02, d * 0.12, 0.42);
    tilt(k.box(CREAM, w * 0.3, 0.05, d * 0.5, -w * 0.18, h * 1.02, d * 0.16, 0.024), 0.35);   // blanket
    tilt(k.box(CREAM, w * 0.24, h * 0.9, 0.05, -w * 0.18, h * 0.16, d / 2 + 0.02, 0.024), 0);
    tilt(k.box('#C9A878', 0.3, 0.04, 0.3, -w * 0.02, h * 1.04, d * 0.24, 0.006), 0.4);        // pizza box
    garment(k, BLUE, w * 0.2, 0.005, d / 2 + 0.16, 0.3, 0.6);
  },
  table(k, w, h, d) {
    plates(k, -w * 0.28, h, d * 0.08, 4);
    mug(k, RED, -w * 0.05, h, -d * 0.22); mug(k, BLUE, w * 0.4, h, d * 0.25);
    can(k, GREEN, w * 0.06, h, d * 0.25); can(k, RED, w * 0.14, h, d * 0.12);
    papers(k, w * 0.27, h, -d * 0.08, 6);
    ball(k, -w * 0.42, h, -d * 0.28);
  },
  tv(k, w, h, d) {
    cable(k, -w * 0.3, h, d * 0.32); cable(k, w * 0.15, h, d * 0.38);
    [-0.36, 0.32].forEach((x) => { // game controllers
      k.box(DARK, 0.14, 0.035, 0.07, x * w, h, d * 0.18, 0.016);
      for (const s of [-1, 1]) k.box(DARK, 0.045, 0.03, 0.08, x * w + s * 0.055, h, d * 0.18 + 0.04, 0.014);
    });
    can(k, RED, w * 0.44, h, 0); mug(k, YELLOW, -w * 0.45, h, 0);
    [GREEN, BLUE, YELLOW].forEach((c, i) => tilt(k.box(c, 0.14, 0.015, 0.18, w * 0.1 + i * 0.06, i * 0.015, d / 2 + 0.14, 0.004), i * 0.7));
  },
  fridge(k, w, h, d) {
    k.box('#C9A878', w * 0.55, 0.16, d * 0.4, -w * 0.1, h, 0, 0.006); bag(k, WHITE, w * 0.28, h, d * 0.1, 0.18);
    [[YELLOW, -0.1, 0.5], [WHITE, 0.14, 0.56], [RED, 0.02, 0.4], [WHITE, 0.24, 0.42]].forEach(([c, x, y], i) =>  // notes on the door
      tilt(k.box(c, 0.11, 0.13, 0.006, x * w, y * h, d / 2 + 0.006, 0.002), 0, 0, (i % 2 ? 1 : -1) * 0.14));
    k.cyl('#C98A4B', 0.12, 0.1, 0.004, w * 0.15, 0.002, d / 2 + 0.16);                       // spill
  },
  stove(k, w, h, d) {
    [[-0.24, 0.23, DARK, 0.12], [0.24, -0.23, RED, 0.1]].forEach(([x, z, c, r]) => {         // pans left on the burners
      k.cyl(c, r, r * 0.88, 0.09, x * w, h + 0.014, z * d);
      k.cyl('#C98A4B', r * 0.9, r * 0.9, 0.004, x * w, h + 0.1, z * d);
      tilt(k.box(DARK, 0.18, 0.018, 0.026, x * w + (x < 0 ? -0.15 : 0.15), h + 0.075, z * d, 0.008), 0.2);
    });
    plates(k, -w * 0.24, h + 0.014, -d * 0.2, 3);
    k.cyl('#C98A4B', 0.05, 0.06, 0.004, w * 0.2, h + 0.012, d * 0.3);
  },
  sink(k, w, h, d) {
    plates(k, -w * 0.1, h, d * 0.05, 7); plates(k, w * 0.2, h, d * 0.16, 4);
    mug(k, RED, w * 0.36, h, -d * 0.12); mug(k, BLUE, -w * 0.38, h, d * 0.3); mug(k, YELLOW, w * 0.1, h, d * 0.38);
    tilt(k.box('#AEB7B5', 0.2, 0.012, 0.02, -w * 0.2, h + 0.15, d * 0.05, 0.005), 0.9);
  },
  counter(k, w, h, d) {
    plates(k, -w * 0.32, h, d * 0.12, 5); mug(k, RED, -w * 0.1, h, d * 0.3); mug(k, GREEN, -w * 0.12, h, -d * 0.1);
    k.box('#C9A878', 0.2, 0.26, 0.08, w * 0.12, h, -d * 0.3, 0.006); k.box(YELLOW, 0.16, 0.22, 0.07, w * 0.33, h, -d * 0.26, 0.006);
    bottle(k, GREEN, w * 0.4, h, d * 0.05, 0.24); ball(k, w * 0.15, h, d * 0.2); papers(k, w * 0.27, h, d * 0.2, 3);
  },
  cabinet(k, w, h, d) {
    k.box('#C9A878', w * 0.5, 0.18, d * 0.6, -w * 0.12, h, 0, 0.006); bag(k, WHITE, w * 0.27, h, 0, Math.min(0.2, w * 0.35));
    k.box(YELLOW, 0.15, 0.22, 0.06, -w * 0.25, 0, d / 2 + 0.1, 0.006);
    tilt(k.box(RED, 0.15, 0.06, 0.22, w * 0.1, 0, d / 2 + 0.14, 0.006), 0.6); can(k, GREEN, w * 0.32, 0, d / 2 + 0.08);
  },
  toilet(k, w, h, d) {
    toiletries(k, -w * 0.25, h * 0.8 + 0.41, -d * 0.4);
    k.cyl(WHITE, 0.055, 0.055, 0.1, w * 0.5 + 0.1, 0, d * 0.1);                               // paper rolls
    k.cyl('#C9A878', 0.02, 0.02, 0.1, w * 0.5 + 0.16, 0, d * 0.28).rotation.z = Math.PI / 2;
    ball(k, w * 0.55, 0, d * 0.42); garment(k, BLUE, 0, 0.005, d / 2 + 0.14, 0.32, 0.3);
  },
  tub(k, w, h, d) {
    [GREEN, YELLOW, RED, WHITE].forEach((c, i) => bottle(k, c, w * (0.1 + i * 0.09), h, d / 2 - 0.035, i % 2 ? 0.16 : 0.21));
    tilt(k.box(BLUE, 0.36, h * 0.7, 0.04, -w * 0.12, h * 0.34, d / 2 + 0.015, 0.018), 0);     // towel over the edge
    garment(k, CREAM, w * 0.05, 0.005, d / 2 + 0.2, 0.4, 0.4);
  },
  vanity(k, w, h, d) {
    toiletries(k, -w * 0.42, h, -d * 0.1); toiletries(k, w * 0.32, h, -d * 0.2);
    tilt(k.box(BLUE, w * 0.34, 0.05, d * 0.3, w * 0.28, h, d * 0.25, 0.022), 0.3);
    k.box(BLUE, w * 0.24, 0.22, 0.03, w * 0.28, h - 0.2, d / 2 + 0.02, 0.014);
  },
  rod(k, w, h, d) {
    clothes(k, -w * 0.18, 0.02, d * 0.1, Math.min(0.42, w * 0.4));
    garment(k, YELLOW, w * 0.25, 0.005, d / 2 + 0.05, 0.34, 0.5);
    tilt(k.box(RED, 0.3, 0.4, 0.05, w * 0.2, h - 0.38, d * 0.2, 0.024), 0.2, 0, 0.2);
  },
  shoes(k, w, h, d) {
    [[RED, -0.3, 0.12, 0.5], [RED, -0.1, 0.2, -0.7], [NAVY, 0.2, 0.1, 1.2], [CREAM, 0.38, 0.22, 0.2]].forEach(([c, x, z, turn]) => {
      tilt(k.box(c, 0.08, 0.05, 0.24, x * w, 0, d / 2 + z, 0.02), turn);
    });
    garment(k, GREEN, 0, h, 0, 0.28, 0.4);
    k.box('#C9A878', 0.2, 0.11, 0.28, w * 0.25, h, 0, 0.006);
  },
  wallshelf(k, w, h, d) {
    clothes(k, 0, h * 0.55, 0, Math.min(0.36, w * 0.35));
    k.box(RED, w * 0.16, 0.24, 0.03, w * 0.3, -0.16, d / 2 + 0.01, 0.014);
  },
  ottoman(k, w, h, d) {
    clothes(k, 0, h, 0, Math.min(w, d) * 0.75);
    garment(k, BLUE, w * 0.2, 0.005, d / 2 + 0.12, 0.28, 0.5);
  },
  door() {},
  other(k, w, h, d) {
    clothes(k, 0, h, 0, Math.min(w, d) * 0.7);
    papers(k, 0, 0.002, d / 2 + 0.16, 3);
  },
};

export function clutter(k, type, w, h, d, name = '') { (CLUTTER[type] || CLUTTER.other)(k, w, h, d, name); }
