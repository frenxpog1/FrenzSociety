// The botanic gardens: a clear three-vaulted glasshouse with planting you can
// see from outside, and a formal garden laid around a tiered fountain.
import { cast, mold, range, skin } from "./bake.js";
import { bough } from "./foliage.js";
import { nub as cushion } from "./furnishings.js";
import { banana, blade, bloom, frond, monstera, paddle, palmTree, rosette, tulip } from "./plants.js";

const sides = [-1, 1], TAU = Math.PI * 2, quarter = Math.PI / 2;
const iron = "#e9ebe2", rib = "#d7dcd2", green = "#2f5d4f", brass = "#c79a4a", plinth = "#a08a70", stone = "#d6c7a8", pale = "#e6dcc4", soil = "#4b382b", gravel = "#cdb98f", water = "#4d8f96";
const petals = ["#c94a5b", "#f1c04a", "#fbf2e6", "#9c6fc0", "#e8855a", "#e59bb5"];
const blooms = petals.map(bloom), tulips = petals.map(tulip);
const wave = n => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };

const vault = skin(range(-.5, .5, 1).map(z => range(0, Math.PI, 24).map(a => [Math.cos(a), Math.sin(a), z])), { flip: true });
const drum = skin(range(0, 1, 6).map(t => range(0, TAU, 28).map(a => [Math.cos(a) * Math.cos(t * quarter), Math.sin(t * quarter), Math.sin(a) * Math.cos(t * quarter)])), { flip: true });

const bench = mold(k => {
  for (const s of sides) { k.tube([[s * 5, 0, 1.6], [s * 5.1, 3.6, 1.8], [s * 5, 6.4, 1.2]], .24, "#25453b"); k.tube([[s * 5, 0, -1.8], [s * 5, 4, -1.6], [s * 5, 8.6, -2.6]], .24, "#25453b"); k.tube([[s * 5, 6.4, 1.4], [s * 5, 6.5, -1.9]], .3, "#25453b"); }
  for (let i = 0; i < 4; i++) k.soft(0, 4, -1.3 + i * .95, 10.4, .4, .8, "#a7774a"); for (let i = 0; i < 4; i++) k.soft(0, 5.3 + i * 1, -1.95 - i * .22, 10.4, .8, .34, "#a7774a");
}, true);
const urn = mold(k => {
  k.box(0, 1.6, 0, 4.2, 3.2, 4.2, pale); k.box(0, 3.4, 0, 4.8, .5, 4.8, stone);
  for (const [y, a, b, h] of [[4.1, .8, 1.5, .9], [5.4, 2.4, .9, 1.8], [6.9, 2.7, 2.4, 1.2], [7.7, 3.1, 2.8, .5]]) k.cylinder(0, y, 0, a, b, h, pale, 22);
  k.cylinder(0, 7.98, 0, 2.5, 2.5, .1, soil, 18);
}, true);
const boxwood = "#3f6d3c";

function planted(k, x, y, z, seed) {
  cast(k, urn, x, y, z);
  rosette(k, blade, x, y + 7.9, z, 3.6, 10, "#6b9a4a", { spin: seed, tilt: .35, alt: "#87b05a" });
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .5 + i * .2; cast(k, blooms[(seed + i % 2 * 2) % 6], x + Math.sin(a) * r, y + 7.8, z + Math.cos(a) * r, { scale: 2.1, ry: i }); }
}

export function glasshouse(k, x, z) {
  k.box(x, .8, z, 205, 1.6, 104, plinth); k.box(x, 1.75, z, 203, .4, 101.6, stone);
  for (let i = 0; i < 25; i++) for (let j = 0; j < 12; j++) if ((i + j) % 2) k.box(x - 96 + i * 8, 1.98, z - 44 + j * 8, 7.7, .08, 7.7, "#c3b390");
  for (const wing of [-1, 0, 1]) {
    const cx = x + wing * 67, r = wing ? 32 : 35, h = wing ? 25 : 43, len = wing ? 80 : 100;
    // A brick plinth, then slim white glazing bars and clear glass.
    for (const s of sides) {
      k.box(cx + s * r, 4.4, z, 1.7, 5.4, len, "#a5634a"); k.box(cx + s * r, 7.3, z, 2.4, .7, len + 1, pale);
      for (const e of sides) if (!(wing === 0 && e > 0)) { k.box(cx, 4.4, z + e * len / 2, 2 * r, 5.4, 1.7, "#a5634a"); k.box(cx, 7.3, z + e * len / 2, 2 * r + 1, .7, 2.4, pale); }
      if (!wing) { k.box(cx + s * 23.5, 4.4, z + len / 2, 23, 5.4, 1.7, "#a5634a"); k.box(cx + s * 23.5, 7.3, z + len / 2, 23, .7, 2.4, pale); }
      const bays = Math.round(len / 10);
      for (let i = 0; i <= bays; i++) { const v = z - len / 2 + i * len / bays; k.box(cx + s * r, h / 2 + 3.6, v, .7, h - 7, i % 5 ? .55 : 1.3, iron); }
      for (const y of [h * .55, h]) k.box(cx + s * r, y, z, .8, y === h ? 1.3 : .5, len, iron);
      k.pane(cx + s * (r + .1), h / 2 + 3.6, z, len, h - 7.2, "#c9ecea", quarter);
      const face = z + s * len / 2;
      for (let i = -5; i <= 5; i++) { const o = r * i / 6, top = h + Math.sqrt(r * r - o * o); k.box(cx + o, (top + 7.4) / 2, face, i % 3 ? .5 : .95, top - 7.4, .6, iron); }
      for (let j = 0; j < 18; j++) { const a = j * Math.PI / 18, b = a + Math.PI / 18; for (const [q, t] of [[r, 1.4], [r * .68, .5], [r * .36, .45]]) k.beam(cx + Math.cos(a) * q, h + Math.sin(a) * q, face, cx + Math.cos(b) * q, h + Math.sin(b) * q, face, t, iron); }
      for (const y of [h * .55, h]) k.box(cx, y, face, 2 * r, .6, .6, iron);
      k.pane(cx, h / 2 + 3.6, face + s * .1, 2 * r, h - 7.2, "#d3f0ec"); k.film(drum, cx, h, face, r * .99, r * .99, .02, "#d3f0ec");
    }
    k.film(vault, cx, h, z, r, r, len, "#d5f1ee"); k.film(vault, cx, h, z, r - .4, r - .4, len, "#a9dcd9");
    // Hoops and purlins; every fifth hoop is structural.
    const hoops = Math.round(len / 10);
    for (let i = 0; i <= hoops; i++) for (let j = 0; j < 16; j++) { const a = j * Math.PI / 16, b = a + Math.PI / 16, v = z - len / 2 + i * len / hoops; k.beam(cx + Math.cos(a) * r, h + Math.sin(a) * r, v, cx + Math.cos(b) * r, h + Math.sin(b) * r, v, i % 5 ? .5 : 1.1, i % 5 ? rib : iron); }
    for (let j = 1; j < 10; j++) { const a = j * Math.PI / 10; k.box(cx + Math.cos(a) * r, h + Math.sin(a) * r, z, .42, .42, len, rib, 0, 0, a); }
    // A bright streak where the sky catches the curve.
    for (const a of [1.95, 2.25]) for (let i = 0; i < hoops; i += 2) k.box(cx + Math.cos(a) * (r + .15), h + Math.sin(a) * (r + .15), z - len / 2 + (i + .5) * len / hoops, .06, r * .17, len / hoops - 1.4, "#eefaf6", 0, 0, a);
    k.box(cx, h + r + .8, z, 3.4, 1.4, len + 1, iron);
    for (let i = 0; i <= len / 4; i++) k.cylinder(cx, h + r + 2.4, z - len / 2 + i * 4, .1, .34, 2, iron, 6);
    for (const e of sides) { k.cylinder(cx, h + r + 4, z + e * len / 2, .16, .7, 5.6, brass, 8); k.ball(cx, h + r + 7, z + e * len / 2, .8, .8, .8, brass); }
    interior(k, cx, z, r - 3, len, wing);
  }
  // A lantern crowns the central nave.
  k.cylinder(x, 81.2, z, 8.6, 9.4, 5.6, iron, 12); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; k.box(x + 8.8 * Math.sin(a), 81.4, z + 8.8 * Math.cos(a), 3.1, 4, .5, "#9fcfcb", a); }
  k.cylinder(x, 85.2, z, 1, 10, 3.6, "#6e9f93", 12); k.cylinder(x, 90, z, .2, .9, 7, brass, 10); k.ball(x, 94, z, 1.2, 1.2, 1.2, brass);
  // Entrance porch: open doors, a glazed canopy and the name.
  const f = z + 50.6;
  for (const s of sides) {
    k.box(x + s * 12.2, 14, f + .4, 1.3, 25, 1.6, iron); k.box(x + s * 14.6, 12, f + 6.6, 1.1, 21, 1.1, green); k.cylinder(x + s * 14.6, 1.8 + 1.4, f + 6.6, 1.2, 1.6, 2.6, green, 12);
    k.beam(x + s * 14.6, 18, f + 6.6, x + s * 11, 22, f + 6.6, .6, green);
    // Doors stand ajar.
    k.box(x + s * 10.4, 10.4, f + 4.6, .6, 16.8, 8.4, green, s * -.24); k.pane(x + s * 10.4, 12.2, f + 4.6, 7, 11, "#d3f0ec", quarter - s * .24);
    planted(k, x + s * 20.5, 1.9, f + 5.4, s > 0 ? 0 : 3);
  }
  k.box(x, 22.8, f + 4, 32, .8, 9, green); k.box(x, 23.4, f + 4, 30, .4, 8, "#a8d5d0"); for (let i = 0; i < 13; i++) k.cylinder(x - 15 + i * 2.5, 21.9, f + 8.4, .9, .9, .25, green, 12, 0, quarter);
  k.box(x, 29, f + 1.4, 54, 7.6, 1, green); k.box(x, 29, f + 1.8, 52.6, 6.4, .3, brass); k.sign(x, 29, f + 2.1, 52, 6, "BOTANIC GARDENS", "#254b40", "#f3e6c8", 0, true);
}

function interior(k, cx, z, r, len, wing) {
  const half = len / 2 - 5;
  for (const s of sides) {
    const u = cx + s * (r * .62), w = r * .62;
    k.box(u, 2.6, z, w, 1.8, half * 2, "#a8927a"); k.box(u, 3.5, z, w - 1.4, .3, half * 2 - 1.4, soil);
    for (let i = 0; i < 9; i++) {
      const v = z - half + 4 + i * (half * 2 - 8) / 8, n = i * 3 + (s > 0 ? 1 : 0) + (wing + 1) * 7, o = u + (wave(n) - .5) * w * .45;
      const kind = (n + i) % 5;
      if (wing === 0 && i % 2 === 0) palmTree(k, o, v, 26 + 12 * wave(n + 3), n);
      else if (kind === 0) banana(k, o, v, wing ? 17 : 24, n);
      else if (kind === 1) monstera(k, o, v, 7, undefined, 3.6);
      else if (kind === 2) rosette(k, frond, o, 3.8, v, 8.5, 11, "#4d8a45", { spin: n, alt: "#70a854" });
      else if (kind === 3) { rosette(k, blade, o, 3.7, v, 7.4, 12, wing > 0 ? "#8a9f88" : "#5f9a4b", { spin: n, tilt: .5, alt: wing > 0 ? "#a8b99f" : "#c4cf6d" }); if (wing > 0) k.cylinder(o, 8, v, .2, .3, 9, "#7f9464", 7); }
      else rosette(k, paddle, o, 3.7, v, 7.8, 9, "#3f7f49", { spin: n, tilt: .35, alt: "#a34d5e" });
      for (let j = 0; j < 4; j++) cast(k, blooms[(n + j) % 6], u - s * (w * .4 - .4 * j), 3.6, v - 2.6 + j * 1.7, { scale: 2.2 + .5 * wave(n + j), ry: n + j });
    }
  }
  // Hanging baskets under the ridge.
  for (let i = 0; i < 3; i++) { const v = z - len / 3 + i * len / 3, y = wing ? 33 : 52; k.cylinder(cx, y + 9, v, .1, .1, 16, "#8c9a90", 5); k.model(cushion, cx, y, v, 4.6, 3, 4.6, "#8a5f38"); rosette(k, frond, cx, y + .8, v, 7, 10, "#5c9a4b", { alt: "#82b85e", spin: i }); }
  // Lanterns glow through the glass at night.
  for (const v of [-26, 26]) { k.cylinder(cx, 11, z + v, .3, .5, 18, green, 8); k.glass(cx, 21.6, z + v, 2.6, 3.6, 2.6, "#fff0ba"); k.cylinder(cx, 24, z + v, .3, 2.3, 1.4, green, 8); k.poolOfLight(cx, z + v, r * 2.1, 58, 2.3, "#ffcf86"); }
  if (!wing) { k.cylinder(cx, 3, z + 8, 7, 7.4, 2.4, pale, 30); k.cylinder(cx, 4.1, z + 8, 6.2, 6.2, .3, water, 30); for (let i = 0; i < 6; i++) { k.cylinder(cx + Math.sin(i * 2.4) * 4, 4.35, z + 8 + Math.cos(i * 2.4) * 4, 1.3, 1.3, .12, "#5d9450", 14); if (i % 2) k.model(cushion, cx + Math.sin(i * 2.4) * 4, 4.9, z + 8 + Math.cos(i * 2.4) * 4, 1.1, .9, 1.1, "#f1c9d2"); } }
  else cast(k, bench, cx, 2, z - 6, { ry: wing > 0 ? -quarter : quarter });
}

function hedge(k, x, z, w, d, h = 3.4) {
  k.box(x, .4 + h / 2, z, w, h, d, "#355c33");
  const along = w > d, n = Math.max(1, Math.round(Math.max(w, d) / 3.6));
  for (let i = 0; i < n; i++) { const o = (i + .5) / n - .5; k.model(bough, x + (along ? o * w : 0), .4 + h * .62, z + (along ? 0 : o * d), along ? 2.5 : w * .72, h * .62, along ? d * .72 : 2.5, i % 2 ? boxwood : "#4a7b44", i); }
}
function roseArch(k, x, z, along) {
  const at = (u, y, v) => along ? [x + v, y, z + u] : [x + u, y, z + v];
  for (const d of [-2.4, 2.4]) { for (const s of sides) k.beam(...at(s * 7, 0, d), ...at(s * 7, 14, d), .5, "#dfe2d6"); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 12, b = a + Math.PI / 12; k.beam(...at(7 * Math.cos(a), 14 + 7 * Math.sin(a), d), ...at(7 * Math.cos(b), 14 + 7 * Math.sin(b), d), .5, "#dfe2d6"); } }
  for (const s of sides) for (let i = 0; i < 5; i++) k.beam(...at(s * 7, 2.4 + i * 2.6, -2.4), ...at(s * 7, 2.4 + i * 2.6, 2.4), .3, "#dfe2d6");
  for (let i = 0; i < 46; i++) {
    const t = i / 45, a = t * (28 + 7 * Math.PI), [u, y] = a < 14 ? [7, a] : a < 14 + 7 * Math.PI ? [7 * Math.cos((a - 14) / 7), 14 + 7 * Math.sin((a - 14) / 7)] : [-7, 28 + 7 * Math.PI - a];
    const p = at(u + (wave(i) - .5) * 1.4, y + .3, (wave(i + 9) - .5) * 5);
    k.model(blade, ...p, 3.4, 3.4, 3.2, i % 2 ? "#4f8140" : "#6d9c4e", i * 2.4, -.2);
    if (i % 3) for (let j = 0; j < 4; j++) k.model(cushion, p[0] + .3 * Math.sin(j * 1.6), p[1] + .6 + .1 * j, p[2] + .5 + .3 * Math.cos(j * 1.6), 1.2 - j * .15, .8, 1.2 - j * .15, i % 5 ? "#dd7f93" : "#f7e1df", j);
  }
}
function topiary(k, x, z, h, spiral) {
  k.cylinder(x, 1.4, z, .5, .6, 2.8, "#6d5039", 8);
  if (spiral) for (let i = 0; i < 40; i++) { const t = i / 40, a = t * TAU * 3.4, r = 3.1 * (1 - t * .82); k.model(bough, x + Math.sin(a) * r * .5, 2.4 + t * h, z + Math.cos(a) * r * .5, r * .78 + .4, 1, r * .78 + .4, i % 2 ? boxwood : "#4f8246", a); }
  else for (const [y, r] of [[.18, 3.7], [.55, 2.7], [.86, 1.8]]) k.model(bough, x, 2.2 + y * h, z, r, r * .95, r, y > .5 ? "#548a49" : boxwood, y * 9);
}

export function formalGarden(k, x, z) {
  k.box(x, .23, z, 237, .46, 151, gravel);
  for (let i = 0; i < 150; i++) k.box(x + (wave(i) - .5) * 234, .48, z + (wave(i + 200) - .5) * 148, .8 + wave(i) * .7, .1, .7, i % 3 ? "#b9a37a" : "#dccba4", i);
  // Brick edging marks the cross paths and the fountain court.
  for (const s of sides) { k.box(x, .56, z + s * 73.5, 235, .3, 1.4, "#a0664a"); k.box(x + s * 116.8, .56, z, 1.4, .3, 148, "#a0664a"); }
  for (let i = 0; i < 48; i++) { const a = i * TAU / 48; k.box(x + 38.6 * Math.sin(a), .52, z + 38.6 * Math.cos(a), 4.8, .24, 2.6, i % 2 ? "#a96f50" : "#c3a37d", a); }
  // Tiered fountain. Three rings of water fall into the lily pool.
  for (const [r, h, c] of [[31, 1.3, stone], [29.6, 2.9, pale], [30.4, 3.3, stone]]) k.cylinder(x, h / 2, z, r, r + .5, h, c, 48);
  k.cylinder(x, 3.32, z, 28, 28, .1, water, 48); k.cylinder(x, 3.38, z, 20, 20, .06, "#5ba0a4", 40);
  for (const [y, a, b, h] of [[4.6, 3.6, 4.6, 3], [8, 1.7, 2.6, 5], [11, 9, 3, 2.4], [12.4, 9.4, 9, .7], [15.6, 1.1, 1.9, 6], [19.2, 5.2, 1.7, 1.8], [20.3, 5.5, 5.2, .5], [22.6, .7, 1.2, 4.4], [25.2, 1.9, .7, 1.4]]) k.cylinder(x, y, z, a, b, h, y > 24 ? brass : pale, 32);
  k.cylinder(x, 12.8, z, 8.6, 8.6, .1, "#8fc7c8", 30); k.cylinder(x, 20.6, z, 4.8, 4.8, .1, "#8fc7c8", 24);
  for (const [r, y, d, n] of [[9.2, 12.6, 5, 16], [5.3, 20.4, 3, 10]]) for (let i = 0; i < n; i++) { const a = i * TAU / n, drop = y - (n > 10 ? 3.4 : 12.8); for (let j = 0; j < 4; j++) { const t = j / 4, u = (j + 1) / 4, p = v => [x + Math.sin(a) * (r + d * .3 * v), y - drop * v * v, z + Math.cos(a) * (r + d * .3 * v)]; k.beam(...p(t), ...p(u), .26 - j * .03, "#dff2f1"); } }
  for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 16 + 10 * wave(i + 3), u = x + Math.sin(a) * r, v = z + Math.cos(a) * r, s = 1.7 + wave(i) * 1.3; k.cylinder(u, 3.5, v, s, s, .16, i % 2 ? "#5c9350" : "#7aa95c", 16); if (i % 3 === 0) for (let j = 0; j < 7; j++) k.model(cushion, u + .42 * Math.sin(j * .9), 4.1, v + .42 * Math.cos(j * .9), .5, 1, .9, i % 2 ? "#f3d2da" : "#fdf6ea", j * .9, -.6); }
  for (const s of sides) for (const t of sides) {
    const u = x + s * 72, v = z + t * 37, pick = (s + 1) + (t + 1) / 2;
    k.box(u, .7, v, 70, .9, 47, "#a0664a"); k.box(u, 1.2, v, 68, .5, 45, soil);
    for (const e of sides) { hedge(k, u, v + e * 20.6, 67, 3.6); hedge(k, u + e * 32, v, 3.6, 37); }
    // Drifts of bulbs in bands, planted closely enough to read as color.
    for (let r = 0; r < 4; r++) for (let i = 0; i < 40 - r * 7; i++) {
      const a = i * TAU / (40 - r * 7), n = i + r * 41 + pick * 170;
      cast(k, r % 2 ? blooms[(pick + r) % 6] : tulips[(pick * 2 + r) % 6], u + Math.sin(a) * (26.5 - r * 5) + (wave(n) - .5) * 1.3, 1.4, v + Math.cos(a) * (15.6 - r * 3.2) + (wave(n + 5) - .5) * 1.1, { scale: 2.9 + wave(n) * .9, ry: n });
    }
    topiary(k, u, v, 13, pick % 2 === 0); for (const e of sides) topiary(k, u + e * 27.6, v - t * 16, 7, false);
    // Lamps at the outer corners, seats facing the pool.
    const lx = x + s * 113, lz = z + t * 67;
    k.box(lx, 1.8, lz, 4, 3, 4, stone); k.cylinder(lx, 11, lz, .5, .9, 17, green, 12); k.cylinder(lx, 19.8, lz, 1.7, .8, 1, green, 12); k.glass(lx, 22.6, lz, 3.4, 4.6, 3.4, "#fff0ba"); k.cylinder(lx, 25.8, lz, .5, 3.1, 1.9, green, 8); k.ball(lx, 27, lz, .5, .7, .5, brass);
    cast(k, bench, x + s * 31, .4, z + t * 42, { ry: t > 0 ? Math.PI - s * .5 : s * .5 }); planted(k, x + s * 12, .4, z + t * 55, pick);
  }
  roseArch(k, x, z + 67, false); roseArch(k, x, z - 60, false); roseArch(k, x - 108, z, true); roseArch(k, x + 108, z, true);
}
