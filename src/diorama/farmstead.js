// The farm market: two timber halls with stepped fruit and plant displays, the
// kitchen garden behind them and the orchard in front.
import { cast, mold, range } from "./bake.js";
import { block as casing, nub as cushion } from "./furnishings.js";
import { blade, frond, paddle, rosette } from "./plants.js";

const sides = [-1, 1], quarter = Math.PI / 2, TAU = Math.PI * 2;
const post = "#6d4a30", beam = "#8a6040", board = "#a57a50", pale = "#c79a66", iron = "#2c3133", cream = "#f3e6c8", stone = "#c9b594", soil = "#5b4030", clay = "#b8643f";
const wave = n => Math.sin(n * 12.9898) * 43758.5453 % 1;

// ---- Produce ------------------------------------------------------------
const pile = (k, n, w, d, y, draw) => { for (let i = 0; i < n; i++) { const a = i * 2.4, r = Math.sqrt((i + .5) / n); draw(Math.sin(a) * r * w, y + .9 * (1 - r) + .16 * Math.abs(wave(i)), Math.cos(a) * r * d, i); } };
const stock = {
  tomato: k => pile(k, 26, 2.6, 1.8, 1.5, (x, y, z, i) => { k.ball(x, y, z, .62, .54, .62, i % 4 ? "#c23a28" : "#d9562f"); k.model(cushion, x, y + .52, z, .4, .12, .4, "#4d7a3c", i); }),
  mango: k => pile(k, 22, 2.6, 1.8, 1.5, (x, y, z, i) => k.model(cushion, x, y, z, 1.7, 1.2, 1.2, i % 3 ? "#e9a92f" : "#d98a2c", i, .3)),
  calamansi: k => pile(k, 40, 2.7, 1.9, 1.4, (x, y, z, i) => k.ball(x, y, z, .42, .42, .42, i % 5 ? "#5f9440" : "#93ad48")),
  eggplant: k => pile(k, 16, 2.4, 1.6, 1.5, (x, y, z, i) => { k.model(cushion, x, y, z, .95, .95, 2.8, i % 3 ? "#4b2a55" : "#603468", i * .4); k.model(cushion, x + Math.sin(i * .4) * 1.3, y + .1, z + Math.cos(i * .4) * 1.3, .7, .6, .6, "#5f8a43"); }),
  cabbage: k => pile(k, 8, 2.1, 1.5, 1.8, (x, y, z, i) => { k.ball(x, y, z, 1.15, 1, 1.15, "#a9c573"); for (let j = 0; j < 5; j++) k.model(cushion, x + Math.sin(j * 1.26 + i) * .72, y + .15, z + Math.cos(j * 1.26 + i) * .72, 1.4, 1.5, .4, j % 2 ? "#8fb35f" : "#bdd389", j * 1.26 + i, -.35); }),
  carrot: k => pile(k, 22, 2.4, 1.2, 1.4, (x, y, z, i) => { k.cylinder(x, y, z, .36, .08, 2.6, "#dd7a2b", 9, .25 * Math.sin(i), quarter); k.model(blade, x, y, z - 1.2, .9, .8, 1.5, "#5c9444", Math.PI + .5 * Math.sin(i * 3)); }),
  corn: k => pile(k, 18, 2.5, 1.5, 1.4, (x, y, z, i) => { k.model(cushion, x, y, z, .85, .85, 2.6, "#ecc548", i * .3); k.model(cushion, x - Math.sin(i * .3) * .7, y - .08, z - Math.cos(i * .3) * .7, 1.1, 1, 1.7, "#8fae58", i * .3); }),
  squash: k => pile(k, 6, 2, 1.4, 1.9, (x, y, z, i) => { for (let j = 0; j < 8; j++) { const a = j * TAU / 8; k.ball(x + Math.sin(a) * .55, y, z + Math.cos(a) * .55, .62, .85, .62, j % 2 ? "#cf7428" : "#dc8a34"); } k.rod([x, y + .6, z], [x + .15, y + 1.2, z], .13, "#6b7a3c", 6); }),
  banana: k => pile(k, 7, 2, 1.3, 1.6, (x, y, z, i) => { for (let j = -2; j <= 2; j++) k.tube(range(0, 1, 5).map(t => [x + j * .34, y + .75 * Math.sin(t * Math.PI) + .1, z - 1.1 + 2.2 * t]), .22, j % 2 ? "#e6c33d" : "#f0d055"); }),
  onion: k => pile(k, 30, 2.6, 1.8, 1.4, (x, y, z, i) => { k.ball(x, y, z, .55, .5, .55, i % 3 ? "#8c3550" : "#a94c62"); k.rod([x, y + .4, z], [x, y + .8, z], .07, "#d8bd8c", 4); }),
  pechay: k => pile(k, 9, 2.2, 1.5, 1.4, (x, y, z, i) => { for (let j = 0; j < 7; j++) k.model(paddle, x, y - .3, z, 1.5, 2, 1.7, j % 2 ? "#4c8b42" : "#6aa653", j * .9 + i, -.55); k.model(cushion, x, y + .1, z, .8, .9, .8, "#edf0dc"); }),
  apple: k => pile(k, 28, 2.6, 1.8, 1.5, (x, y, z, i) => { k.ball(x, y, z, .6, .56, .6, i % 4 ? "#a92b2b" : "#cf9a3a"); k.rod([x, y + .45, z], [x + .1, y + .8, z], .05, "#5b4026", 4); }),
};
const crateOf = fill => mold(k => {
  for (const s of sides) { for (const y of [.5, 1.35]) { k.box(0, y, s * 2.3, 6.6, .62, .2, pale); k.box(s * 3.2, y, 0, .2, .62, 4.6, board); } for (const t of sides) k.box(s * 3, .95, t * 2.12, .34, 1.7, .34, beam); }
  k.box(0, .2, 0, 6.3, .2, 4.5, beam); k.box(0, 1, 0, 6, .5, 4.2, "#6d5334");
  fill(k);
}, true);
const crates = Object.fromEntries(Object.entries(stock).map(([n, f]) => [n, crateOf(f)]));
const basket = mold(k => {
  for (let j = 0; j < 6; j++) k.tube(range(0, TAU, 18).map(a => [(2 + j * .16) * Math.cos(a), .3 + j * .5, (2 + j * .16) * Math.sin(a)]), .27, j % 2 ? "#c1924f" : "#a97a3d");
  k.cylinder(0, 2.4, 0, 2.6, 2.4, .3, "#5f4527", 18); k.tube(range(0, Math.PI, 12).map(a => [2.8 * Math.cos(a), 3 + 2.7 * Math.sin(a), 0]), .16, "#8c6431");
}, true);
const sack = mold(k => { k.model(cushion, 0, 2.2, 0, 4.4, 4.6, 3.6, "#d4bf92"); k.cylinder(0, 4.4, 0, 1.7, 1.5, .7, "#c0a878", 16); k.ball(0, 4.6, 0, 1.4, .5, 1.4, "#f0e8d2"); k.box(0, 2.3, 1.76, 1.9, 1.3, .1, "#8d3a2c"); }, true);
const pots = ["#d85f62", "#f0c14e", "#fbf0e2", "#b48bd0", "#e98a4a"].map(c => mold(k => {
  k.cylinder(0, .8, 0, .95, .68, 1.6, clay, 16); k.cylinder(0, 1.55, 0, 1.08, 1.08, .32, "#c87650", 16); k.cylinder(0, 1.72, 0, .9, .9, .06, soil, 14);
  for (let i = 0; i < 7; i++) k.model(blade, 0, 1.6, 0, 1.4, 1.5, 1.3, i % 2 ? "#5a9148" : "#75a856", i * .9);
  for (let i = 0; i < 6; i++) { const a = i * 2.4, r = .25 + .1 * i, x = Math.sin(a) * r, z = Math.cos(a) * r; k.rod([x * .4, 1.7, z * .4], [x, 3, z], .05, "#5b8a45", 4); for (let j = 0; j < 5; j++) k.ball(x + .22 * Math.sin(j * 1.26), 3.05, z + .22 * Math.cos(j * 1.26), .17, .11, .17, c); k.ball(x, 3.12, z, .12, .1, .12, "#f2cf62"); }
}, true));
const seedlings = mold(k => { k.box(0, .3, 0, 5.8, .6, 4, "#30363a"); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const x = -2.2 + i * 1.1, z = -1.2 + j * 1.2; k.box(x, .62, z, .9, .1, .9, soil); for (let n = 0; n < 4; n++) k.model(blade, x, .6, z, 1, 1.4, .8, (i + j) % 2 ? "#7bb457" : "#5f9c4a", n * 1.6 + i); } }, true);

function priceBoard(k, x, z, turn) {
  k.box(x, 4.3, z, 5.4, 7, .5, post, turn, -.16); k.box(x, 4.4, z + .32, 4.6, 6, .2, "#26332f", turn, -.16);
  for (let i = 0; i < 4; i++) k.box(x - .3 * (i % 2), 6.3 - i * 1.15, z + .7 + (1.7 - i) * -.18, 3.2 - (i % 2) * .8, .24, .1, i ? "#efe9d8" : "#eab94f", turn, -.16);
}

export function marketHall(k, x, z, east) {
  const accent = east ? "#2f5f7d" : "#a13f30";
  k.shade(x, z, 48, 27, .38, .86);
  k.box(x, .4, z, 78, .8, 48, stone);
  for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) k.box(x - 35.1 + i * 7.8, .84, z - 20 + j * 8, 7.5, .12, 7.7, ["#c8b391", "#bca683", "#d2bf9e", "#c2ae8b"][(i * 3 + j * 5) % 4]);
  // Boarded back wall with shelves, then an open front on turned posts.
  for (let i = 0; i < 26; i++) k.box(x - 37.5 + i * 3, 11.8, z - 20.6, 2.85, 22, .9, i % 3 ? board : "#96693f");
  for (const s of sides) for (let i = 0; i < 8; i++) k.box(x + s * 38, 8, z - 19 + i * 3, .9, 14.6, 2.85, i % 3 ? board : "#96693f");
  for (const y of [7.4, 13]) { k.box(x, y, z - 18.6, 72, .6, 3.4, beam); for (let i = 0; i < 17; i++) { const u = x - 33.5 + i * 4.2; if ((i + y) % 3 > .5) { k.cylinder(u, y + 1.6, z - 18.4, .9, .9, 2.4, ["#d99a3a", "#a43c2c", "#7a9b4c", "#e4d2a2"][i % 4], 14); k.cylinder(u, y + 3, z - 18.4, .95, .95, .4, i % 2 ? cream : iron, 14); } else cast(k, basket, u, y + .3, z - 18.4, { scale: .7 }); } }
  for (let i = 0; i < 4; i++) for (const v of [-19, 9.6]) {
    const u = x - 36 + i * 24;
    k.box(u, 1.9, z + v, 3.4, 2.2, 3.4, stone); k.box(u, 12.8, z + v, 1.9, 20, 1.9, post); k.box(u, 22.4, z + v, 3, 1, 3, beam);
    if (v > 0) for (const s of sides) if (Math.abs(u + s * 6 - x) < 38) k.beam(u, 16.8, z + v, u + s * 5.4, 22.2, z + v, 1.05, beam);
  }
  k.box(x, 23.2, z + 9.6, 78, 1.8, 1.8, beam); k.box(x, 23.2, z - 19, 78, 1.8, 1.8, beam);
  // King-post trusses show at both gables and over each bay.
  for (let i = 0; i < 4; i++) { const u = x - 37 + i * 24.7; k.beam(u, 24, z - 22, u, 35.8, z - 4.7, 1.1, post); k.beam(u, 24, z + 12.6, u, 35.8, z - 4.7, 1.1, post); k.beam(u, 24.2, z - 19, u, 24.2, z + 9.6, 1, post); k.beam(u, 24.2, z - 4.7, u, 35, z - 4.7, .9, post); }
  for (const s of sides) {
    const w = 18.6, rise = 12.4, a = Math.atan2(rise, w);
    k.box(x, 30.4, z - 4.7 + s * w / 2, 80, 1.1, Math.hypot(w, rise) + 1.4, east ? "#a8583a" : "#9c4a34", 0, s * a);
    k.box(x, 24, z - 4.7 + s * (w + .4), 80.4, 1.2, .7, post);
    k.beam(x - 40, 24.2, z - 4.7 + s * w, x - 40, 37, z - 4.7, 1, cream); k.beam(x + 40, 24.2, z - 4.7 + s * w, x + 40, 37, z - 4.7, 1, cream);
  }
  for (let i = 0; i < 20; i++) k.cylinder(x - 38 + i * 4, 37, z - 4.7, 1.05, 1.05, 3.9, "#8b412d", 10, 0, 0, quarter);
  k.box(x, 40, z - 4.7, 7, 5, 6, cream); k.gable(x, 42.4, z - 4.7, 8.4, 3, 7.4, "#8b412d", quarter);
  for (const s of sides) for (let i = 0; i < 3; i++) k.box(x, 38.7 + i * 1.3, z - 4.7 + s * 3.1, 5, .5, .3, post);
  k.cylinder(x, 47.3, z - 4.7, .16, .16, 4.4, iron, 6); k.beam(x - 2.4, 48.6, z - 4.7, x + 2.4, 48.6, z - 4.7, .22, iron); k.model(cushion, x + 1.1, 49.6, z - 4.7, 2.2, 1.6, .4, iron);
  // Hand-painted sign, scalloped awnings and a string of bulbs.
  k.box(x, 27.4, z + 13.2, 43, 6.4, .9, post); k.sign(x, 27.4, z + 13.75, 41, 5.4, east ? "SEEDLINGS" : "FARM PRODUCE", east ? "#274a60" : "#7d2e23", cream, 0, true);
  for (let b = -1; b <= 1; b++) for (let i = 0; i < 9; i++) {
    const u = x + b * 24 - 9.6 + i * 2.4, c = i % 2 ? cream : accent;
    k.box(u, 19, z + 13.2, 2.4, .3, 8, c, 0, .4); k.box(u, 16.8, z + 16.9, 2.4, 1.6, .24, c); k.cylinder(u, 16, z + 16.9, 1.18, 1.18, .24, c, 14, 0, quarter);
  }
  for (let i = 0; i < 24; i++) { const u = x - 36 + i * 3.13, y = 21.6 - 1.1 * Math.abs(Math.sin(i * Math.PI / 8)); k.ball(u, y, z + 11.6, .42, .52, .42, "#ffe3a0"); }
  // Stepped displays spill toward the path.
  const names = ["tomato", "mango", "cabbage", "carrot", "banana", "eggplant", "corn", "squash", "calamansi", "onion", "pechay", "apple"];
  for (let b = -1; b <= 1; b++) {
    const u = x + b * 24;
    for (const [y, v, d] of [[6.2, 9, 5], [4.4, 14, 5.4], [2.4, 19.4, 5.8]]) { k.box(u, y / 2 + .8, z + v, 20.6, y, d, beam); k.box(u, y + .9, z + v, 21.4, .5, d + .5, pale); for (let i = 0; i < 7; i++) k.box(u - 9 + i * 3, y / 2 + .8, z + v + d / 2 + .06, 2.7, y - .5, .14, i % 2 ? board : "#96693f"); }
    for (let r = 0; r < 3; r++) for (let i = -1; i <= 1; i++) {
      const [y, v] = [[7.2, 9], [5.4, 14], [3.4, 19.4]][r], w = u + i * 6.9;
      if (!east) { cast(k, crates[names[(r * 5 + i + b * 3 + 13) % 12]], w, y, z + v, { rx: .2 }); k.box(w, y + 1.3, z + v + 2.9, 2.2, 1.3, .14, cream, 0, -.2); k.box(w, y + 1.4, z + v + 3.02, 1.3, .3, .1, "#7d2e23", 0, -.2); }
      else if ((r + i + b + 6) % 3 === 0) cast(k, seedlings, w, y, z + v, {});
      else for (let n = 0; n < 6; n++) cast(k, pots[(r * 2 + i + b + n + 9) % 5], w - 2.1 + n % 3 * 2.1, y, z + v - 1.1 + Math.floor(n / 3) * 2.2, { ry: n, scale: .92 });
    }
    // Hanging scale and garlic, or trailing baskets.
    const h = x + b * 24 + 9;
    k.beam(h, 22, z + 8, h, 18, z + 8, .14, iron);
    if (east) { k.model(cushion, h, 16.8, z + 8, 4, 2.6, 4, "#8a5f38"); rosette(k, frond, h, 17.4, z + 8, 4.6, 9, "#5a9448", { alt: "#7fb45c", spin: b }); }
    else { k.cylinder(h, 16.9, z + 8, 1.5, 1.5, .9, "#d8d3c4", 20, 0, quarter); k.cylinder(h, 16.9, z + 8.5, 1.2, 1.2, .1, "#fbf6e8", 20, 0, quarter); k.beam(h, 16.9, z + 8.6, h + .5, 17.6, z + 8.6, .12, "#a02d35"); for (const s of sides) k.beam(h, 15.6, z + 8, h + s * 1.6, 13.4, z + 8, .1, iron); k.cylinder(h, 13.2, z + 8, 1.9, 1.3, .5, "#b9bdb8", 18); }
  }
  for (const [u, v, c] of [[-33, 21, 0], [-13, 22.4, 1], [12, 22.4, 1], [35.6, 20, 0]]) c ? cast(k, east ? basket : sack, x + u, .85, z + v, { scale: .9, ry: u }) : priceBoard(k, x + u, z + v, u < 0 ? .22 : -.22);
  k.cylinder(x + 35.6, 3.5, z + 13.4, 1.9, 1.7, 5.4, "#7a5232", 16); for (const y of [1.8, 5]) k.cylinder(x + 35.6, y, z + 13.4, 1.98, 1.98, .3, iron, 16);
  k.poolOfLight(x, z + 18, 84, 40, 1.1);
}

// ---- Kitchen garden -----------------------------------------------------
const lettuce = c => mold(k => { for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) k.model(paddle, 0, .1 + j * .2, 0, 1.7 - j * .35, 1.5, 1.9 - j * .5, (i + j) % 2 ? c : "#8dbb58", i * .785 + j * .4, -.3 - j * .4); }, true);
const greens = lettuce("#6fa548"), reds = lettuce("#8a4550");
const head = mold(k => { k.ball(0, 1.2, 0, 1.2, 1.05, 1.2, "#b4cc84"); for (let i = 0; i < 9; i++) k.model(paddle, 0, .1, 0, 3.4, 2.1, 2.9, i % 2 ? "#6f9d68" : "#86b177", i * .7, i % 2 ? -.12 : -.35); }, true);
const stalk = mold(k => { k.rod([0, 0, 0], [0, 12.5, 0], .3, "#7f9f4c", 7); for (let i = 0; i < 9; i++) k.model(blade, 0, 1.5 + i * 1.15, 0, 4.4, 5, 5.2 - i * .28, i % 2 ? "#5f9440" : "#7bab4c", i * 2.75); for (const s of sides) { k.model(cushion, s * .7, 6.4, .3, .9, 2.7, .9, "#a9bf5f", 0, 0, -s * .3); k.model(cushion, s * 1, 7.7, .4, .4, .9, .4, "#b26a34"); } for (let i = 0; i < 7; i++) k.rod([0, 12.2, 0], [Math.sin(i) * 1.1, 14.2, Math.cos(i) * 1.1], .1, "#d9b868", 4); }, true);
const vine = mold(k => { k.rod([0, 0, 0], [0, 9.5, 0], .2, pale, 6); for (let i = 0; i < 22; i++) { const a = i * 2.4, y = 1.2 + i * .36; k.model(blade, 0, y, 0, 3.4, 2.6, 2.5 - i * .04, i % 2 ? "#4f8a41" : "#69a24d", a); } for (let i = 0; i < 11; i++) { const a = i * 2.4 + .6, y = 1.8 + i * .6; k.ball(Math.sin(a) * 1.35, y, Math.cos(a) * 1.35, .56, .52, .56, i % 4 ? "#cc3b2a" : "#dda03a"); } }, true);
const sunflower = mold(k => { k.rod([0, 0, 0], [0, 12, .4], .24, "#6c9440", 7); for (let i = 0; i < 7; i++) k.model(paddle, 0, 1.6 + i * 1.3, 0, 5.4, 3, 3.6, i % 2 ? "#568f40" : "#70a64c", i * 2.4); k.cylinder(0, 12.6, .9, 1.25, 1.25, .5, "#5d3a1e", 20, 0, 1.2); for (let i = 0; i < 18; i++) { const a = i * TAU / 18; k.model(cushion, Math.sin(a) * 1.75, 12.6 + Math.cos(a) * 1.65, .75 + Math.cos(a) * -.6, .55, 1.4, .24, i % 2 ? "#efb52c" : "#f7ca45", 0, -.35, -a); } }, true);
const tuft = mold(k => { for (let i = 0; i < 10; i++) k.model(blade, 0, 0, 0, .7, 2.6, 1.5, i % 2 ? "#5c9a44" : "#79b254", i * .65, -.7); k.cylinder(0, .2, 0, .45, .3, .6, "#dd7a2b", 10); }, true);

export function kitchenGarden(k, x, z) {
  k.box(x, .25, z, 126, .5, 88, "#a58a62");
  // Dark, ridged rows. Each bed holds one crop at its real height.
  const plots = [[-49, stalk, 6.2, 5.4, 2], [-24.5, vine, 6.4, 6, 2], [0, null, 5.2, 5, 3], [24.5, head, 6.3, 6, 3], [49, sunflower, 6.6, 6, 2]];
  for (const [dx, crop, gap, step, lanes] of plots) {
    const u = x + dx, w = 19;
    k.box(u, .8, z, w, 1, 74, soil);
    for (const s of sides) { k.box(u + s * (w / 2 + .3), 1.2, z, .8, 1.7, 75.4, post); k.box(u, 1.2, z + s * 37.6, w + 1.4, 1.7, .8, post); }
    for (let l = 0; l < lanes; l++) {
      const v = u + (l - (lanes - 1) / 2) * gap;
      for (let i = 0; i < 24; i++) k.model(cushion, v, 1.5, z - 35 + i * 3.05, 4.2, 1.5, 3.9, i % 3 ? "#664836" : "#573c2c", i);
      for (let i = 0; i * step < 70; i++) {
        const q = z - 34 + i * step, turn = wave(i * 7 + l + dx) * 3;
        if (crop) cast(k, crop, v, 1.8, q, { ry: turn, scale: .9 + .14 * Math.abs(wave(i + l * 9)) });
        else cast(k, l === 1 ? tuft : (i + l) % 2 ? greens : reds, v, 1.9, q, { ry: turn });
      }
    }
  }
  // A scarecrow, a barrow, a water butt and a path of trodden straw.
  const sx = x - 12.2, sz = z + 12;
  k.cylinder(sx, 8, sz, .4, .4, 16, post, 8); k.beam(sx - 5, 12, sz, sx + 5, 12, sz, .6, post);
  k.model(casing, sx, 10.6, sz, 4.4, 5.4, 2.2, "#47698a"); for (const s of sides) { k.beam(sx + s * 2, 12.2, sz, sx + s * 4.8, 12, sz, 1.6, "#47698a"); for (let i = 0; i < 4; i++) k.beam(sx + s * 5, 12, sz, sx + s * 6.4, 11.4 + i * .4, sz + (i - 1.5) * .4, .14, "#d8b45f"); }
  k.box(sx + .7, 9.7, sz + 1.12, 1.4, 1.4, .1, "#b8553d"); k.ball(sx, 14.8, sz, 1.5, 1.6, 1.4, "#dcc08a"); k.cylinder(sx, 16.1, sz, 2.9, 3, .3, "#c69a4b", 20); k.cylinder(sx, 17.2, sz, 1.1, 1.6, 2, "#d2a758", 18);
  for (const s of sides) k.ball(sx + s * .5, 15, sz + 1.3, .2, .24, .12, iron);
  const bx = x + 12.4, bz = z - 16;
  k.model(casing, bx, 3.6, bz, 5.6, 2.8, 7.2, "#4d7a63", 0, .1); k.box(bx, 4.8, bz, 4.6, .4, 6, soil); for (let i = 0; i < 6; i++) cast(k, i % 2 ? greens : tuft, bx - 1.2 + i % 3 * 1.2, 4.8, bz - 1.8 + Math.floor(i / 3) * 3, { scale: .8, ry: i });
  k.cylinder(bx, 1.8, bz + 4.4, 1.5, 1.5, .8, iron, 18, 0, 0, quarter); for (const s of sides) k.beam(bx + s * 2.2, 3.4, bz + 2, bx + s * 2.6, 4.4, bz - 7.6, .45, pale);
  k.cylinder(x + 12.3, 4.6, z + 33, 3, 2.7, 8.4, "#7a5232", 18); for (const y of [2.2, 7]) k.cylinder(x + 12.3, y, z + 33, 3.08, 3.02, .4, iron, 18); k.cylinder(x + 12.3, 8.6, z + 33, 2.7, 2.7, .1, "#6d9aa0", 18);
  // Split-rail fence with a gate on the market side.
  for (const s of sides) for (let i = -3; i <= 3; i++) {
    const u = x + 20 * i, v = z + s * 42;
    k.cylinder(u, 4.6, v, .95, 1.1, 9.2, "#8f7456", 9); k.cylinder(u, 9.3, v, .5, 1, .5, "#a58a68", 9);
    if (i < 3 && !(s > 0 && i === 0)) for (const h of [3.2, 6.7]) k.beam(u, h + .3 * Math.sin(i * 3 + h), v, u + 20, h - .3 * Math.sin(i * 2 + h), v, .95, i % 2 ? "#9b8060" : "#a98d6b");
  }
}

// Ladders and picking crates between low, trained fruit trees.
export function orchardFloor(k, x, z) {
  for (const s of sides) for (let i = -1; i <= 1; i++) { const u = x + i * 40, v = z + s * 43; k.cylinder(u, 4.6, v, .95, 1.1, 9.2, "#8f7456", 9); if (i < 1) for (const h of [3.2, 6.7]) k.beam(u, h, v, u + 40, h + .4, v, .95, "#9b8060"); }
  for (const s of sides) k.beam(x - 14 + s * 1.3, .6, z + 8, x - 14 + s * .8, 15, z + 1.4, .4, pale);
  for (let i = 1; i < 8; i++) k.beam(x - 15.2 + i * .05, .6 + i * 1.8, z + 8 - i * .83, x - 12.8 - i * .05, .6 + i * 1.8, z + 8 - i * .83, .3, pale);
  cast(k, crates.apple, x + 6, .6, z + 5, { ry: .3 }); cast(k, crates.mango, x + 13, .6, z + 8, { ry: -.5 }); cast(k, crates.apple, x + 7, 2.5, z + 5.2, { ry: .1 });
  cast(k, basket, x + 1, .5, z + 9, {});
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 6 + i * 1.5; k.model(blade, x + Math.sin(a) * r, .4, z + Math.cos(a) * r * .8, 1.6, 2.4, 2.2, i % 2 ? "#6d9445" : "#87a953", i); if (i % 4 === 0) k.ball(x + Math.sin(a) * r, .9, z + 1 + Math.cos(a) * r * .8, .6, .56, .6, "#c0412c"); }
}
