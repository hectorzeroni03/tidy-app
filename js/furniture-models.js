// Simple 3D furniture, built from rounded boxes and cylinders. Sizes are in metres.
// Each model stands on the floor around the middle of its footprint, with its back at -z and its front at +z.
import { Group, Mesh, MeshStandardMaterial, Color, CylinderGeometry, RoundedBoxGeometry } from '../vendor/three-bundle.js';
import { clutter } from './clutter.js';

const WHITE = '#F7F8F6', DARK = '#39423E', METAL = '#AEB7B5', CLOTH = '#EDE6D8', GLASS = '#CFE0E4', TOP = '#F0ECE4';
const shade = (c, k) => '#' + new Color(c).lerp(new Color(k < 0 ? '#000000' : '#ffffff'), Math.abs(k)).getHexString();

export function kit(tint, g = new Group()) {
  const mat = (color, opt = {}) => {
    const c = new Color(color);
    if (tint) c.lerp(new Color(tint), 0.6);
    return new MeshStandardMaterial({ color: c, roughness: 0.75, ...opt });
  };
  const add = (geo, color, x, y, z, opt) => {
    const m = new Mesh(geo, mat(color, opt));
    m.position.set(x, y, z);
    m.castShadow = !opt?.transparent; m.receiveShadow = true;
    g.add(m);
    return m;
  };
  return {
    g, add,
    // box from its size, middle x and z, and bottom y
    box(color, w, h, d, x, y, z, r = 0.012, opt) {
      const s = [w, h, d].map((v) => Math.max(0.004, v));
      return add(new RoundedBoxGeometry(...s, 2, Math.min(r, ...s.map((v) => v / 2.01))), color, x, y + s[1] / 2, z, opt);
    },
    // upright cylinder: top radius, bottom radius, height
    cyl(color, rt, rb, h, x, y, z, opt) { return add(new CylinderGeometry(rt, rb, h, 28), color, x, y + h / 2, z, opt); },
  };
}

function legs(k, color, w, h, d, t = 0.045) {
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(color, t, h, t, x * (w / 2 - t), 0, z * (d / 2 - t), 0.008);
}
// A grid of drawer or door fronts with handles.
function fronts(k, color, w, y0, h, d, cols, rows, handle = 'bar') {
  const cw = w / cols, rh = h / rows;
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const x = -w / 2 + cw * (c + 0.5), y = y0 + rh * r;
    k.box(shade(color, 0.16), cw - 0.025, rh - 0.025, 0.02, x, y + 0.0125, d / 2, 0.006);
    if (handle === 'bar') k.box(DARK, Math.min(0.14, cw * 0.4), 0.018, 0.025, x, y + rh * 0.68, d / 2 + 0.018, 0.006);
    else k.box(DARK, 0.018, Math.min(0.16, rh * 0.35), 0.025, x + (c < cols / 2 ? 1 : -1) * (cw / 2 - 0.05), y + rh * 0.5, d / 2 + 0.018, 0.006);
  }
}
function faucet(k, y, z) {
  k.cyl(METAL, 0.014, 0.014, 0.2, 0, y, z);
  k.box(METAL, 0.026, 0.024, 0.15, 0, y + 0.19, z + 0.06, 0.01);
}
function basinUnit(k, c, w, h, d) {
  k.box(c, w, h - 0.04, d - 0.03, 0, 0, -0.015);
  fronts(k, c, w, 0.08, h - 0.14, d - 0.03, 2, 1, 'door');
  k.box(TOP, w, 0.04, d, 0, h - 0.04, 0);
  k.box(METAL, w * 0.62, 0.012, d * 0.55, 0, h - 0.004, d * 0.06, 0.006);
  k.box('#7F8C8C', w * 0.54, 0.012, d * 0.46, 0, h, d * 0.06, 0.006);
  faucet(k, h, -d * 0.32);
}

const MODELS = {
  bed(k, c, w, h, d) {
    const wood = '#B99572', two = w > 1.15;
    k.box(wood, w, h + 0.4, 0.06, 0, 0, -d / 2 + 0.03, 0.02);                       // headboard
    k.box(wood, w, h * 0.4, d - 0.06, 0, h * 0.15, 0.03);                          // frame
    k.box(WHITE, w * 0.96, h * 0.45, d - 0.1, 0, h * 0.55, 0.03, 0.06);            // mattress
    k.box(c, w, h * 0.42, d * 0.64, 0, h * 0.64, d * 0.18, 0.05);                  // blanket
    k.box(shade(c, 0.4), w * 1.005, h * 0.43, d * 0.1, 0, h * 0.645, -d * 0.12, 0.05); // folded edge
    for (const x of two ? [-0.24, 0.24] : [0]) k.box(WHITE, w * (two ? 0.42 : 0.7), 0.13, d * 0.17, x * w, h * 0.97, -d * 0.35, 0.06);
  },
  desk(k, c, w, h, d) {
    const pw = Math.min(0.38, w * 0.35);
    k.box(c, w, 0.04, d, 0, h - 0.04, 0);
    k.box(shade(c, -0.15), pw, h - 0.04, d * 0.9, w / 2 - pw / 2 - 0.02, 0, 0);
    for (let i = 0; i < 3; i++) {
      const rh = (h - 0.08) / 3, x = w / 2 - pw / 2 - 0.02;
      k.box(shade(c, 0.16), pw - 0.03, rh - 0.02, 0.02, x, 0.03 + i * rh, d * 0.45, 0.006);
      k.box(DARK, 0.12, 0.018, 0.025, x, 0.03 + (i + 0.6) * rh, d * 0.45 + 0.018, 0.006);
    }
    for (const z of [-1, 1]) k.box(shade(c, -0.15), 0.045, h - 0.04, 0.045, -w / 2 + 0.045, 0, z * (d / 2 - 0.045));
    // monitor and keyboard
    const mw = Math.min(0.52, w * 0.45);
    k.box(METAL, 0.18, 0.015, 0.14, -w * 0.12, h, -d * 0.22);
    k.box(METAL, 0.035, 0.14, 0.03, -w * 0.12, h, -d * 0.25);
    k.box(DARK, mw, 0.31, 0.03, -w * 0.12, h + 0.1, -d * 0.22);
    k.box('#8FB0BF', mw - 0.04, 0.27, 0.008, -w * 0.12, h + 0.12, -d * 0.22 + 0.016, 0.004);
    k.box(WHITE, mw * 0.75, 0.016, 0.12, -w * 0.12, h, d * 0.18, 0.006);
  },
  chair(k, c, w, h, d) {
    legs(k, '#8A6B4E', w * 0.92, h - 0.05, d * 0.92, 0.04);
    k.box(c, w * 0.94, 0.07, d * 0.94, 0, h - 0.06, 0, 0.03);
    for (const x of [-1, 1]) k.box('#8A6B4E', 0.035, 0.42, 0.035, x * w * 0.4, h, -d * 0.42);
    k.box(c, w * 0.92, 0.27, 0.05, 0, h + 0.17, -d * 0.42, 0.024);
  },
  dresser(k, c, w, h, d) {
    legs(k, shade(c, -0.3), w, 0.1, d);
    k.box(c, w, h - 0.1, d - 0.02, 0, 0.08, -0.01);
    k.box(shade(c, -0.12), w + 0.02, 0.03, d, 0, h - 0.03, 0);
    fronts(k, c, w - 0.04, 0.1, h - 0.15, d - 0.02, w > 0.7 ? 2 : 1, h > 0.7 ? 4 : 3);
  },
  shelf(k, c, w, h, d, name) {
    const folded = /closet|linen|wardrobe|clothes/i.test(name);
    const t = 0.025, n = Math.max(2, Math.round(h / 0.36));
    for (const x of [-1, 1]) k.box(c, t, h, d, x * (w / 2 - t / 2), 0, 0, 0.005);
    k.box(shade(c, -0.2), w - t, h, 0.012, 0, 0, -d / 2 + 0.006, 0.004);
    const colors = ['#7C9CC9', '#E3A963', '#9CC7AE', '#C9836B', '#EDE6D8', '#55776A'];
    for (let i = 0; i <= n; i++) {
      const y = (h - t) * i / n;
      k.box(c, w - t, t, d, 0, y, 0, 0.005);
      if (i === n) break;
      const room = h / n - 0.06, side = i % 2 ? 1 : -1; // books, starting from alternating sides
      if (folded) { // stacks of folded clothes
        const sw = Math.min(0.3, w * 0.4);
        for (const s of [-1, 1]) for (let j = 0; j < 2 + ((i + (s > 0 ? 1 : 0)) % 3); j++) {
          k.box(colors[(i * 2 + j + (s > 0 ? 3 : 0)) % 6], sw, 0.05, d * 0.8, s * w * 0.23, y + t + j * 0.052, 0, 0.02);
        }
        continue;
      }
      let used = 0.05;
      for (let b = 0; used < w * (i % 3 === 1 ? 0.45 : 0.72); b++) {
        const bw = 0.03 + ((b * 7 + i * 3) % 4) * 0.007;
        k.box(colors[(b + i * 2) % 6], bw, room * (0.68 + ((b * 5 + i) % 4) * 0.08), d * 0.7, side * (w / 2 - used - bw / 2), y + t, 0, 0.004);
        used += bw + 0.004;
      }
    }
  },
  wallshelf(k, c, w, h, d) {
    k.box(c, w, 0.03, d, 0, 0, 0, 0.006);
    for (const x of [-1, 1]) { k.box(DARK, 0.02, 0.13, 0.02, x * w * 0.38, -0.13, -d / 2 + 0.012, 0.004); k.box(DARK, 0.02, 0.02, d * 0.8, x * w * 0.38, -0.02, -d * 0.08, 0.004); }
    const n = Math.max(2, Math.round(w / 0.4)), tall = Math.max(0.08, h - 0.05);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + w * (i + 0.5) / n, bw = Math.min(0.32, w / n * 0.8);
      if (i % 2) for (let j = 0; j < 3; j++) k.box(['#7C9CC9', '#EDE6D8', '#9CC7AE'][j], bw, 0.05, d * 0.75, x, 0.03 + j * 0.052, 0, 0.02);
      else { k.box('#D8C7A0', bw, tall * 0.75, d * 0.8, x, 0.03, 0, 0.012); k.box('#C4B083', bw + 0.015, tall * 0.18, d * 0.84, x, 0.03 + tall * 0.7, 0, 0.012); }
    }
  },
  ottoman(k, c, w, h, d) {
    legs(k, '#6E563F', w * 0.92, 0.09, d * 0.92, 0.04);
    k.box(c, w, h * 0.55, d, 0, 0.07, 0, 0.04);
    k.box(shade(c, 0.16), w * 1.01, h - 0.07 - h * 0.5, d * 1.01, 0, 0.07 + h * 0.5, 0, 0.055);
    k.cyl(shade(c, -0.2), 0.018, 0.018, 0.012, 0, h - 0.006, 0);
  },
  nightstand(k, c, w, h, d) {
    legs(k, shade(c, -0.3), w, 0.14, d, 0.035);
    k.box(c, w, h - 0.12, d - 0.02, 0, 0.12, -0.01);
    fronts(k, c, w - 0.03, 0.14, h - 0.17, d - 0.02, 1, 2);
    k.cyl(METAL, 0.05, 0.06, 0.02, 0, h, -d * 0.1);
    k.cyl(METAL, 0.01, 0.01, 0.18, 0, h, -d * 0.1);
    k.cyl('#FBE9C0', 0.07, 0.11, 0.15, 0, h + 0.16, -d * 0.1);
  },
  basket(k, c, w, h, d) {
    const s = d / w, r = w / 2;
    const cyl = (...a) => { const m = k.cyl(...a); m.scale.z = s; return m; };
    cyl(c, r * 0.97, r * 0.8, h * 0.94, 0, 0, 0);
    for (let i = 1; i < 5; i++) { const q = r * (0.8 + 0.17 * i / 5) + 0.006; cyl(shade(c, -0.14), q, q, 0.014, 0, h * 0.94 * i / 5, 0); }
    cyl(shade(c, -0.2), r, r, 0.03, 0, h * 0.92, 0);
    cyl(CLOTH, r * 0.86, r * 0.86, 0.01, 0, h * 0.945, 0);
    k.box('#7C9CC9', w * 0.42, 0.07, d * 0.36, -w * 0.1, h * 0.93, d * 0.06, 0.035).rotation.y = 0.5;
    k.box(WHITE, w * 0.34, 0.06, d * 0.3, w * 0.14, h * 0.93, -d * 0.12, 0.03).rotation.y = -0.4;
  },
  bin(k, c, w, h, d) {
    const s = d / w, r = w / 2;
    k.cyl(c, r * 0.95, r * 0.74, h * 0.88, 0, 0, 0).scale.z = s;
    k.cyl(shade(c, -0.3), r, r, h * 0.07, 0, h * 0.86, 0).scale.z = s;
    k.cyl(shade(c, -0.15), r * 0.55, r * 0.95, h * 0.07, 0, h * 0.93, 0).scale.z = s;
    k.box(DARK, w * 0.3, 0.02, 0.06, 0, 0.01, d * 0.42);                             // pedal
  },
  hook(k, c, w, h, d) {
    const z = -d / 2 + 0.012, y = h - 0.09;
    k.box('#B99572', w, 0.09, 0.024, 0, y, z);
    for (const x of [-0.34, 0, 0.34]) k.box(DARK, 0.022, 0.022, 0.07, x * w, y + 0.03, z + 0.04, 0.008);
    k.box('#7C9CC9', w * 0.3, 0.5, 0.05, -w * 0.32, y - 0.44, z + 0.05, 0.024);      // something hanging
    k.box(CLOTH, w * 0.3, 0.38, 0.05, w * 0.32, y - 0.32, z + 0.05, 0.024);
  },
  couch(k, c, w, h, d) {
    const arm = Math.min(0.2, w * 0.13), back = Math.min(0.24, d * 0.3), n = w > 1.7 ? 3 : w > 1.1 ? 2 : 1;
    legs(k, '#6E563F', w * 0.96, 0.08, d * 0.94, 0.05);
    k.box(c, w, h * 0.62, d, 0, 0.06, 0, 0.04);
    k.box(c, w, h + 0.32, back, 0, 0.06, -d / 2 + back / 2, 0.07);
    for (const x of [-1, 1]) k.box(shade(c, -0.08), arm, h + 0.1, d, x * (w / 2 - arm / 2), 0.06, 0, 0.07);
    const cw = (w - arm * 2) / n;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + arm + cw * (i + 0.5);
      k.box(shade(c, 0.18), cw - 0.015, h * 0.36, d - back - 0.01, x, h * 0.66, back / 2 + 0.01, 0.045);
      k.box(shade(c, 0.12), cw - 0.03, 0.34, 0.13, x, h, -d / 2 + back + 0.05, 0.06).rotation.x = -0.12;
    }
    k.box('#E9C58E', 0.32, 0.3, 0.1, -w / 2 + arm + 0.2, h, -d / 2 + back + 0.17, 0.048).rotation.x = -0.25;
  },
  table(k, c, w, h, d) {
    k.box(c, w, 0.045, d, 0, h - 0.045, 0, 0.015);
    k.box(shade(c, -0.15), w - 0.12, 0.05, d - 0.12, 0, h - 0.095, 0);
    legs(k, shade(c, -0.15), w - 0.04, h - 0.045, d - 0.04, 0.05);
  },
  tv(k, c, w, h, d) {
    const tw = Math.min(w * 0.85, 1.25), th = tw * 0.56;
    legs(k, DARK, w, 0.1, d);
    k.box('#B99572', w, h - 0.1, d - 0.02, 0, 0.09, -0.01);
    fronts(k, '#B99572', w - 0.03, 0.11, h - 0.14, d - 0.02, 3, 1);
    k.box(DARK, tw * 0.35, 0.015, 0.18, 0, h, 0);
    k.box(DARK, 0.08, 0.08, 0.03, 0, h, 0);
    k.box('#1F2624', tw, th, 0.04, 0, h + 0.06, 0, 0.012);
    k.box('#5B7683', tw - 0.04, th - 0.04, 0.008, 0, h + 0.08, 0.02, 0.004, { roughness: 0.3 });
  },
  fridge(k, c, w, h, d) {
    const split = h * 0.66;
    k.box(shade(c, -0.12), w, h - 0.03, d - 0.05, 0, 0.03, -0.025, 0.02);
    k.box(shade(c, 0.25), w, split - 0.06, 0.05, 0, 0.05, d / 2 - 0.025, 0.02);
    k.box(shade(c, 0.25), w, h - split - 0.01, 0.05, 0, split + 0.005, d / 2 - 0.025, 0.02);
    k.box(DARK, 0.022, split * 0.4, 0.035, -w * 0.38, split * 0.52, d / 2 + 0.02, 0.01);
    k.box(DARK, 0.022, (h - split) * 0.5, 0.035, -w * 0.38, split + (h - split) * 0.12, d / 2 + 0.02, 0.01);
  },
  stove(k, c, w, h, d) {
    k.box(WHITE, w, h - 0.02, d - 0.03, 0, 0, -0.015);
    k.box(DARK, w, 0.02, d, 0, h - 0.02, 0, 0.008);
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      k.cyl('#7A8582', w * 0.17, w * 0.17, 0.012, x * w * 0.24, h, z * d * 0.23);
      k.cyl(DARK, w * 0.1, w * 0.1, 0.012, x * w * 0.24, h + 0.004, z * d * 0.23);
    }
    k.box(DARK, w * 0.86, h * 0.45, 0.02, 0, h * 0.2, d / 2 - 0.02, 0.01);           // oven door
    k.box('#66757B', w * 0.64, h * 0.26, 0.01, 0, h * 0.26, d / 2 - 0.006, 0.004);
    k.box(METAL, w * 0.7, 0.025, 0.04, 0, h * 0.68, d / 2, 0.01);
    for (let i = 0; i < 4; i++) k.cyl(DARK, 0.022, 0.022, 0.03, (i - 1.5) * w * 0.2, h * 0.82, d / 2 - 0.015).rotation.x = Math.PI / 2;
    k.box(METAL, w, 0.12, 0.03, 0, h, -d / 2 + 0.015);
  },
  sink: basinUnit,
  counter(k, c, w, h, d) {
    k.box(c, w, h - 0.04, d - 0.03, 0, 0, -0.015);
    const n = Math.max(1, Math.round(w / 0.45));
    fronts(k, c, w, 0.08, h * 0.62, d - 0.03, n, 1, 'door');
    fronts(k, c, w, 0.08 + h * 0.62, h * 0.38 - 0.14, d - 0.03, n, 1);
    k.box(TOP, w, 0.04, d, 0, h - 0.04, 0);
  },
  cabinet(k, c, w, h, d) {
    k.box(c, w, h, d - 0.02, 0, 0, -0.01);
    fronts(k, c, w - 0.02, 0.06, h - 0.1, d - 0.02, w > 0.5 ? 2 : 1, h > 1.2 ? 2 : 1, 'door');
  },
  toilet(k, c, w, h, d) {
    const tank = d * 0.27, bd = d - tank, z = tank / 2;
    k.box(WHITE, w, 0.38, tank, 0, h * 0.8, -d / 2 + tank / 2, 0.03);
    k.box(TOP, w + 0.02, 0.03, tank + 0.02, 0, h * 0.8 + 0.38, -d / 2 + tank / 2, 0.012);
    k.box(METAL, 0.05, 0.015, 0.03, 0, h * 0.8 + 0.41, -d / 2 + tank / 2);
    k.cyl(WHITE, w * 0.3, w * 0.36, h * 0.5, 0, 0, z - bd * 0.08);
    k.cyl(WHITE, w * 0.48, w * 0.28, h * 0.5, 0, h * 0.45, z).scale.z = bd / (w * 0.96);
    k.cyl(shade(c, -0.12), w * 0.5, w * 0.5, 0.03, 0, h * 0.95, z).scale.z = bd / w;
    k.cyl('#8FB4BF', w * 0.33, w * 0.33, 0.006, 0, h * 0.95 + 0.028, z).scale.z = bd / w;
  },
  tub(k, c, w, h, d) {
    const t = 0.07;
    k.box(WHITE, w, 0.1, d, 0, 0, 0, 0.03);
    for (const z of [-1, 1]) k.box(WHITE, w, h, t, 0, 0, z * (d / 2 - t / 2), 0.03);
    for (const x of [-1, 1]) k.box(WHITE, t, h, d, x * (w / 2 - t / 2), 0, 0, 0.03);
    k.box(c, w - t * 1.6, 0.02, d - t * 1.6, 0, h * 0.62, 0, 0.008, { roughness: 0.25 });  // water
    const x = -w / 2 + 0.05;                                                          // shower and glass screen
    k.cyl(METAL, 0.013, 0.013, 1.35, x, h, 0);
    k.box(METAL, 0.28, 0.022, 0.022, x + 0.13, h + 1.33, 0, 0.01);
    k.cyl(METAL, 0.05, 0.1, 0.04, x + 0.26, h + 1.29, 0);
    k.box(GLASS, w * 0.42, 1.3, 0.012, -w / 2 + w * 0.21, h, d / 2 - t / 2, 0.004, { transparent: true, opacity: 0.4, depthWrite: false });
  },
  vanity(k, c, w, h, d) {
    basinUnit(k, c, w, h, d);
    k.box('#B99572', w * 0.8, 0.62, 0.025, 0, h + 0.28, -d / 2 + 0.013);              // mirror
    k.box('#D8E8EC', w * 0.8 - 0.05, 0.57, 0.01, 0, h + 0.305, -d / 2 + 0.028, 0.004, { roughness: 0.15 });
  },
  rod(k, c, w, h, d) {
    for (const x of [-1, 1]) {
      k.box(DARK, 0.03, h, 0.03, x * (w / 2 - 0.02), 0, 0, 0.01);
      k.box(DARK, 0.03, 0.03, d, x * (w / 2 - 0.02), 0, 0, 0.01);
    }
    k.box(DARK, w, 0.03, 0.03, 0, h - 0.03, 0, 0.01);
    k.box(DARK, w, 0.02, 0.02, 0, 0.12, 0, 0.008);
    const colors = ['#5F82B5', '#EDE6D8', '#3F4E68', '#7FA98E', '#C9665B', '#E3B563', '#8E9C94'];
    const n = Math.max(3, Math.round(w / 0.13));
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.09 + (w - 0.18) * i / (n - 1), len = h * (0.42 + ((i * 5) % 4) * 0.06);
      k.box(METAL, 0.01, 0.06, 0.012, x, h - 0.08, 0, 0.004);
      k.box(colors[i % colors.length], 0.045, len, Math.min(0.4, d * 0.85), x, h - 0.08 - len, 0, 0.02);
    }
  },
  shoes(k, c, w, h, d) {
    const colors = ['#F4F1EA', '#3F4E68', '#C9665B', '#6E563F', '#7FA98E'];
    for (const x of [-1, 1]) k.box(shade(c, -0.15), 0.025, h, d, x * (w / 2 - 0.0125), 0, 0, 0.005);
    [0.1, 0.5, 0.96].forEach((y, row) => {
      k.box(c, w - 0.05, 0.02, d, 0, h * y, 0, 0.005);
      if (row === 2) return;
      const pairs = Math.max(1, Math.floor(w / 0.24));
      for (let i = 0; i < pairs; i++) for (const s of [-1, 1]) {
        const x = -w / 2 + w * (i + 0.5) / pairs + s * 0.05, col = colors[(i + row * 2) % 5];
        k.box(col, 0.08, 0.05, d * 0.8, x, h * y + 0.02, 0, 0.02);
        k.box(col, 0.075, 0.1, d * 0.38, x, h * y + 0.02, -d * 0.2, 0.025);
      }
    });
  },
  door(k, c, w, h, d) {
    const slab = w - 0.12, pw = slab * 0.34;
    for (const x of [-1, 1]) k.box(WHITE, 0.06, h, d, x * (w / 2 - 0.03), 0, 0, 0.006);
    k.box(WHITE, w, 0.06, d, 0, h - 0.06, 0, 0.006);
    k.box(c, slab, h - 0.07, d * 0.5, 0, 0.01, 0, 0.006);
    for (const x of [-1, 1]) for (const [y, ph] of [[0.08, 0.36], [0.54, 0.38]]) { // four raised panels
      k.box(shade(c, -0.12), pw, h * ph, d * 0.56, x * slab * 0.23, h * y, 0, 0.006);
    }
    const knob = Math.min(1, h * 0.5);
    for (const z of [-1, 1]) k.cyl(METAL, 0.03, 0.03, 0.06, slab / 2 - 0.05, knob, z * d * 0.45).rotation.x = Math.PI / 2;
  },
  other(k, c, w, h, d) {
    k.box('#C9A878', w, h, d, 0, 0, 0, 0.008);                                       // cardboard box
    k.box('#E3CDA6', w * 0.14, 0.004, d, 0, h, 0);
    k.box('#E3CDA6', w * 0.14, h * 0.25, 0.004, 0, h * 0.75, d / 2);
  },
};

export function model(type, color, w, h, d, { tint = null, name = '', messy = false } = {}) {
  const k = kit(tint);
  (MODELS[type] || MODELS.other)(k, color, w, h, d, name);
  if (messy) clutter(kit(null, k.g), type, w, h, d, name);
  return k.g;
}
