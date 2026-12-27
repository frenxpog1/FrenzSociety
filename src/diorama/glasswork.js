// Pointed windows with leaded stained glass, shared by the church inside and
// out. Panels are flat convex pieces, clipped to the arch and cut back so the
// dark backing shows through as lead.
import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Path, Shape } from "../vendor/three.module.min.js";

const TAU = Math.PI * 2;

// A pointed arch outline, anticlockwise from the lower left. y starts at 0.
function outline(w, h, inset = 0) {
  const r = w / 2 - inset, spring = h - w * .82, rise = h - spring - inset * 1.35;
  const points = [[-r, inset], [r, inset]];
  // Each side is an arc centred on the opposite half of the springing line.
  const c = (rise * rise - r * r) / (2 * r), R = c + r;
  const end = Math.atan2(rise, c);
  for (let i = 0; i <= 9; i++) { const a = end * i / 9; points.push([-c + R * Math.cos(a), spring + R * Math.sin(a)]); }
  for (let i = 8; i >= 0; i--) { const a = end * i / 9; points.push([c - R * Math.cos(a), spring + R * Math.sin(a)]); }
  return points;
}

function clip(piece, hull) {
  for (let i = 0; i < hull.length && piece.length; i++) {
    const [ax, ay] = hull[i], [bx, by] = hull[(i + 1) % hull.length];
    const side = ([x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    const next = [];
    piece.forEach((p, j) => {
      const q = piece[(j + 1) % piece.length], a = side(p), b = side(q);
      if (a >= 0) next.push(p);
      if (a * b < 0) { const t = a / (a - b); next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
    piece = next;
  }
  return piece;
}

// Pull a piece toward its centre by the width of the lead.
function cut(piece, lead) {
  const x = piece.reduce((s, p) => s + p[0], 0) / piece.length, y = piece.reduce((s, p) => s + p[1], 0) / piece.length;
  return piece.map(p => { const l = Math.hypot(p[0] - x, p[1] - y) || 1, u = Math.max(0, 1 - lead / l); return [x + (p[0] - x) * u, y + (p[1] - y) * u]; });
}

function panel(pieces) {
  const points = [], normals = [], faces = [];
  for (const [piece, z] of pieces) {
    if (piece.length < 3) continue;
    const n = points.length / 3;
    for (const [x, y] of piece) { points.push(x, y, z); normals.push(0, 0, 1); }
    for (let i = 1; i < piece.length - 1; i++) faces.push(n, n + i, n + i + 1);
  }
  const shape = new BufferGeometry();
  shape.name = "Stained glass";
  shape.setAttribute("position", new Float32BufferAttribute(points, 3));
  shape.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  shape.setIndex(faces);
  return shape;
}

const disc = (x, y, r, n = 20) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i * TAU / n), y + r * Math.sin(i * TAU / n)]);
function petals(add, x, y, r, count, colors, lift) {
  for (let i = 0; i < count; i++) {
    const a = (i + .5) * TAU / count, half = Math.PI / count;
    const piece = [[x + r * .36 * Math.cos(a - half), y + r * .36 * Math.sin(a - half)]];
    for (let j = 0; j <= 4; j++) { const b = a - half + 2 * half * j / 4; piece.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    piece.push([x + r * .36 * Math.cos(a + half), y + r * .36 * Math.sin(a + half)]);
    add(colors[i % colors.length], cut(piece, r * .055), lift);
  }
  add(colors[colors.length - 1], disc(x, y, r * .3, 12), lift);
}

const cache = new Map();
function window(w, h, colors) {
  const key = [w, h, ...colors].join();
  if (cache.has(key)) return cache.get(key);
  const [field, second, accent, border, gold] = colors;
  const groups = new Map(), lead = w * .016;
  const add = (color, piece, z = 0) => { if (piece.length > 2) (groups.get(color) || groups.set(color, []).get(color)).push([piece, z]); };
  // Border strips follow the arch, with small gold corners between them.
  const rim = w * .1, outer = outline(w, h, lead), inner = outline(w, h, rim), hull = outline(w, h, rim + lead);
  let tick = 0;
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length, parts = Math.max(1, Math.round(Math.hypot(outer[j][0] - outer[i][0], outer[j][1] - outer[i][1]) / (w * .24)));
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let n = 0; n < parts; n++)
      add(tick++ % 3 ? border : gold, cut([mix(outer[i], outer[j], n / parts), mix(outer[i], outer[j], (n + 1) / parts), mix(inner[i], inner[j], (n + 1) / parts), mix(inner[i], inner[j], n / parts)], lead));
  }
  // Diamond quarries fill the lights.
  const u = w * .17, v = u * 1.35;
  for (let j = -1; j * v < h + v; j++) for (let i = -4; i <= 4; i++) {
    const x = (i + (j % 2 ? .5 : 0)) * u * 2, y = j * v;
    const piece = clip([[x, y - v], [x + u, y], [x, y + v], [x - u, y]], hull);
    if (piece.length > 2) add((i * 2 + j + 40) % 3 ? ((i + j) % 2 ? field : second) : accent, cut(piece, lead));
  }
  // Roundels sit over the quarries, each on its own dark ring.
  const r = w * .3, high = h - w * .72, low = r + w * .24;
  const count = Math.max(1, Math.min(3, Math.floor((high - low) / (r * 2.25)) + 1));
  for (let i = 0; i < count; i++) {
    const y = count === 1 ? (high + low) / 2 : low + (high - low) * i / (count - 1);
    add("#262a2e", disc(0, y, r * 1.1, 28), w * .012);
    petals(add, 0, y, r, i % 2 ? 6 : 8, i % 2 ? [gold, field, accent] : [accent, border, gold], w * .024);
  }
  const made = [...groups].map(([color, pieces]) => [color, panel(pieces)]);
  cache.set(key, made);
  return made;
}

function ring(w, h, thick) {
  const key = "frame" + [w, h, thick].join();
  if (cache.has(key)) return cache.get(key);
  const draw = (shape, points) => points.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y));
  const shape = new Shape(), hole = new Path();
  draw(shape, outline(w + thick * 2, h + thick * 2.4).map(([x, y]) => [x, y - thick]));
  draw(hole, outline(w, h).reverse());
  shape.closePath(); hole.closePath(); shape.holes.push(hole);
  const frame = new ExtrudeGeometry(shape, { depth: 1, bevelEnabled: true, bevelSize: thick * .16, bevelThickness: .25, bevelSegments: 2 });
  frame.name = "Pointed frame";
  cache.set(key, frame);
  return frame;
}
function plate(w, h) {
  const key = "plate" + [w, h].join();
  if (!cache.has(key)) cache.set(key, panel([[outline(w, h), 0]]));
  return cache.get(key);
}

export const windows = [
  ["#3f78ad", "#2c5a92", "#d9a93c", "#a8323f", "#edc45f"],
  ["#5e9a8c", "#33776f", "#c8553f", "#2f5b8f", "#e8bd55"],
  ["#8a4a7f", "#a8506a", "#e0ab44", "#2f6a8c", "#f0ca6b"],
  ["#4a86a8", "#7d4a86", "#d88a3a", "#27665c", "#edc45f"],
];
// (x, y, z) is the middle of the sill on the wall face, looking along ry.
export function stained(k, x, y, z, w, h, { colors = windows[0], ry = 0, frame = "#ba9b77", thick = 1.4, deep = 1.4, sill = true } = {}) {
  const s = Math.sin(ry), c = Math.cos(ry), at = d => [x + s * d, y, z + c * d];
  k.model(plate(w, h), ...at(.2), 1, 1, 1, "#23272b", ry);
  for (const [color, shape] of window(w, h, colors)) color === "#262a2e"
    ? k.model(shape, ...at(.34), 1, 1, 1, color, ry) : k.glaze(shape, ...at(.34), 1, 1, 1, color, ry);
  k.model(ring(w, h, thick), ...at(.1), 1, 1, deep, frame, ry);
  if (sill) { const [X, , Z] = at(deep * .8); k.box(X, y - thick * 1.1, Z, w + thick * 4, thick * .9, deep * 1.8 + .8, frame, ry); }
}

// Closed pointed panels and frames for niches, doors and carved backs.
export function pointed(k, x, y, z, w, h, color, ry = 0) { k.model(plate(w, h), x, y, z, 1, 1, 1, color, ry); }
export function archFrame(k, x, y, z, w, h, thick, deep, color, ry = 0) { k.model(ring(w, h, thick), x, y, z, 1, 1, deep, color, ry); }
