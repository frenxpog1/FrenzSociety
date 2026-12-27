// Lofted wooden rowing boats. Five overlapping strakes run from a square
// transom to a sharp, raised bow, with a separate inner skin and rail.
import { BufferGeometry, Float32BufferAttribute } from "../vendor/three.module.min.js";

const sides = [-1, 1], quarter = Math.PI / 2;
const oak = "#a9764a", pale = "#c79a68", dark = "#6b472f", iron = "#343b3d", rope = "#c9b489";
const HALF = 17, BEAM = 6.7, stations = 30, strakes = 5;

const along = i => -1 + 2 * i / stations;
const width = t => BEAM * (t < -.15 ? 1 - .42 * ((-.15 - t) / .85) ** 2.1 : Math.max(0, 1 - ((t + .15) / 1.15) ** 2.5));
const sheer = t => 4.5 + 1.75 * Math.max(0, t) ** 2.4 + .55 * Math.max(0, -t) ** 2;
const keel = t => -.9 + 3.6 * Math.max(0, (t - .55) / .45) ** 2.4 + .5 * Math.max(0, -t) ** 3;
// n runs from the keel to the rail. Bilges are round, topsides nearly upright.
function skin(t, n, inset = 0) {
  const a = n * quarter, w = Math.max(0, width(t) - inset);
  return [w * Math.sin(a) ** .78, keel(t) + inset * .7 + (sheer(t) - keel(t) - inset * .7) * (1 - Math.cos(a)) ** .86, t * HALF];
}

function build(name, draw) {
  const points = [], faces = [];
  const quad = (a, b, c, d) => { const n = points.length / 3; points.push(...a, ...b, ...c, ...d); faces.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  // A strip keeps its own vertices, so shading is smooth along it and creased at its edges.
  const strip = (top, bottom) => {
    const n = points.length / 3;
    for (let i = 0; i < top.length; i++) points.push(...top[i], ...bottom[i]);
    for (let i = 0; i < top.length - 1; i++) { const j = n + i * 2; faces.push(j, j + 1, j + 2, j + 2, j + 1, j + 3); }
  };
  draw(strip, quad);
  const shape = new BufferGeometry();
  shape.name = name;
  shape.setAttribute("position", new Float32BufferAttribute(points, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}
const line = f => Array.from({ length: stations + 1 }, (_, i) => f(along(i)));
const mirror = (s, [x, y, z]) => [x * s, y, z];

const planking = build("Clinker hull", strip => {
  for (const s of sides) for (let j = 0; j < strakes; j++) {
    const low = j / strakes, high = (j + 1) / strakes;
    // Each plank stands proud of the one below and shows its lower edge.
    const upper = line(t => mirror(s, skin(t, high))), lower = line(t => { const p = skin(t, low); return mirror(s, [p[0] + (j && p[0] ? .3 : 0), p[1] - (j ? .08 : 0), p[2]]); });
    s > 0 ? strip(lower, upper) : strip(upper, lower);
    if (j) {
      const under = line(t => mirror(s, skin(t, low)));
      s > 0 ? strip(under, lower) : strip(lower, under);
    }
  }
});
const lining = build("Boat lining", strip => {
  for (const s of sides) for (let j = 0; j < 4; j++) {
    const upper = line(t => mirror(s, skin(t, (j + 1) / 4, .55))), lower = line(t => mirror(s, skin(t, j / 4, .55)));
    s > 0 ? strip(upper, lower) : strip(lower, upper);
  }
});
const rail = build("Gunwale", strip => {
  for (const s of sides) {
    const at = (dx, dy) => line(t => { const [x, y, z] = skin(t, 1); return [s * Math.max(0, x + dx), y + dy, z + (t === 1 ? .5 : 0)]; });
    const rings = [at(-.75, .1), at(-.75, .75), at(.6, .75), at(.6, .1), at(-.75, .1)];
    for (let i = 0; i < 4; i++) s > 0 ? strip(rings[i], rings[i + 1]) : strip(rings[i + 1], rings[i]);
  }
});
const transom = build("Transom", (strip, quad) => {
  const z = -HALF;
  for (let j = 0; j < 10; j++) {
    const a = skin(-1, j / 10), b = skin(-1, (j + 1) / 10);
    for (const d of [-.45, .45]) {
      const p = [[-a[0], a[1], z + d], [a[0], a[1], z + d], [b[0], b[1], z + d], [-b[0], b[1], z + d]];
      d < 0 ? quad(p[1], p[0], p[3], p[2]) : quad(...p);
    }
  }
});

function oar(k, x, y, z, turn, tilt) {
  k.joint(x, y, z, turn, tilt);
  k.cylinder(0, 0, 0, .34, .42, 21, pale, 10, 0, quarter);
  k.cylinder(0, 0, -11.4, .3, .36, 2.6, dark, 10, 0, quarter);
  k.cylinder(0, 0, -4.4, .55, .55, 2, "#4b352a", 10, 0, quarter);
  // The blade widens out of the shaft and is tipped with paint.
  for (const [d, w] of [[11.2, .9], [12.6, 1.5], [14, 1.85], [15.4, 1.9]]) k.box(0, 0, d, w, .3, 1.5, pale);
  k.box(0, 0, 16.6, 1.8, .32, 1, "#b5523a");
  k.endJoint();
}

// Draw at the current origin with the bow along +z, floating at y = 0.
function dress(k, color) {
  k.model(planking, 0, 0, 0, 1, 1, 1, color);
  k.model(lining, 0, 0, 0, 1, 1, 1, oak);
  k.model(transom, 0, 0, 0, 1, 1, 1, color);
  k.model(rail, 0, 0, 0, 1, 1, 1, "#e0d3b5");
  k.box(0, 5.35, -HALF, 2 * width(-1) + .6, .8, 1.4, "#e0d3b5");
  // Stem post, keel and a brass ring for the painter.
  for (let i = 0; i < 6; i++) {
    const a = i / 6, b = (i + 1) / 6, p = u => [0, -.9 + 7.4 * u ** 1.25, HALF - 3.6 + 4.1 * Math.sqrt(u)];
    k.beam(...p(a), ...p(b), .72, dark);
  }
  k.box(0, -1, -2, .7, .8, 27, dark);
  k.beam(-.55, 5.1, HALF + .7, .55, 5.1, HALF + .7, .28, "#b98d45");
  // Steamed ribs follow the lining.
  for (let r = -6; r <= 5; r++) {
    const t = r * .14 + .02;
    for (const s of sides) for (let j = 1; j < 5; j++) {
      const a = skin(t, j / 5, .62), b = skin(t, (j + 1) / 5, .62);
      k.beam(s * a[0], a[1] + .1, a[2], s * b[0], b[1] + .1, b[2], .42, "#8d5f3b");
    }
  }
  // Floorboards with gaps, then three thwarts on knees.
  for (let i = -3; i <= 3; i++) {
    const half = Math.abs(i) > 2 ? 9 : 12.4;
    k.box(i * 1.28, .95, -2 - Math.abs(i) * .2, 1.12, .32, half * 2, i % 2 ? "#a47248" : "#b28254");
  }
  for (const z of [-7, 0]) k.box(0, 1.18, z, 8.6, .22, .8, dark);
  for (const [z, d] of [[-12.6, 4.6], [-2.6, 3], [6.8, 2.8]]) {
    const w = width(z / HALF) - .5;
    k.box(0, 3.35, z, 2 * w, .55, d, pale);
    k.box(0, 3.66, z, 2 * w - .6, .1, .14, "#94673f");
    for (const s of sides) {
      k.beam(s * (w - .3), 3.3, z, s * (w - 1.7), 1.9, z, .5, dark);
      k.box(s * (w - .8), 3.7, z, .3, .18, .3, "#c9a25a");
    }
  }
  for (const s of sides) {
    const x = width(-.02) + .15;
    k.box(s * x, 5.4, .4, 1.3, .6, 2.6, dark);
    for (const d of [-.55, .55]) k.beam(s * x, 5.6, .4 + d, s * x, 6.9, .4 + d * 1.3, .26, iron);
  }
  oar(k, -2.3, 4.6, 1.5, -.09, -.03);
  oar(k, 2.5, 4.55, -.5, .13, -.02);
  // Coil of rope in the bow, a bailer and a folded net aft.
  for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) {
    const r = 1.9 - j * .4, a = i * Math.PI / 6, b = a + Math.PI / 6;
    k.beam(r * Math.sin(a), 1.75 + j * .4, 10.6 + r * Math.cos(a), r * Math.sin(b), 1.75 + j * .4, 10.6 + r * Math.cos(b), .48, rope);
  }
  k.cylinder(-2.5, 1.95, -6.6, 1, .85, 1.7, "#8e9a9a", 12);
  k.cylinder(-2.5, 2.81, -6.6, .85, .85, .06, "#4a5658", 12);
  for (let i = 0; i < 6; i++) k.ball(2 + Math.sin(i * 2.4) * .9, 1.6 + (i % 2) * .35, -7.6 + Math.cos(i * 2.4) * 1.1, 1.05, .55, 1, i % 2 ? "#4f6f68" : "#5d8077");
}

// `scale` is uniform. The painter hangs in a curve to a cleat or a post.
export function rowboat(k, x, z, turn, color, { scale = 1, name, mooring, y = 1.15 } = {}) {
  // Nest inside the caller's frame, which may be a landing or the whole town.
  k.joint(x, y, z, turn, 0, 0, scale, scale, scale);
  dress(k, color);
  k.endJoint();
  // Signs ignore the instance frame. Only name a boat placed in town space.
  if (name && typeof document !== "undefined") k.sign(x - Math.sin(turn) * (HALF + .56) * scale, y + 3.2 * scale, z - Math.cos(turn) * (HALF + .56) * scale,
    6.6 * scale, 1.5 * scale, name, color, "#e9dcb9", turn + Math.PI);
  k.shade(x, z, 8.6 * scale, 17.5 * scale, .42, .97);
  if (mooring) {
    const bow = [x + Math.sin(turn) * (HALF + .8) * scale, y + 5.1 * scale, z + Math.cos(turn) * (HALF + .8) * scale];
    let last = bow;
    for (let i = 1; i <= 8; i++) {
      const u = i / 8, p = bow.map((v, j) => v + (mooring[j] - v) * u);
      p[1] = Math.max(1.05, p[1] - 11 * u * (1 - u));
      k.beam(...last, ...p, .34, rope);
      last = p;
    }
    for (let i = 0; i < 3; i++) k.cylinder(mooring[0], mooring[1] - .6 + i * .45, mooring[2], 2.5, 2.5, .4, rope, 12);
  }
}
