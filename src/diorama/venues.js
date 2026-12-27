// The café and the casino, dressed for close-ups. Worktops, tables, seats and
// queue marks stay on the anchors in spaces.js that residents walk to.
import { cafe } from "../spaces.js";
import { gameConfig } from "../constants.js";
import { casing, chair, cushion, plant } from "./furnishings.js";
import { spray } from "./foliage.js";
import { stool, stoolZ } from "./gaming.js";

const walnut = "#5f3d2a", oak = "#a87a4e", rattan = "#c19a62", iron = "#2b3235", cream = "#eee4cf";
const steel = "#a4adac", white = "#efece4", brass = "#b88a3e", board = "#24433a", marble = "#dcd7cc";
const crust = "#c68a45", red = "#8e2a38";
const sides = [-1, 1], quarter = Math.PI / 2, TAU = Math.PI * 2;

function ring(count, draw) {
  for (let i = 0; i < count; i++) draw(i * TAU / count, i);
}

function crockery(k, x, y, z, count, color = white) {
  for (let i = 0; i < count; i++) k.cylinder(x, y + .22 + i * .42, z, 2.1, 1.5, .34, color, 18);
}

function bottle(k, x, y, z, color, cap = brass, size = 1) {
  k.cylinder(x, y + 1.7 * size, z, .72 * size, .76 * size, 3.4 * size, color, 10);
  k.cylinder(x, y + 4 * size, z, .28 * size, .62 * size, 1.3 * size, color, 10);
  k.cylinder(x, y + 4.8 * size, z, .33 * size, .33 * size, .5 * size, cap, 10);
  k.cylinder(x, y + 1.7 * size, z, .8 * size, .8 * size, 1.4 * size, cream, 10);
}

function pendant(k, x, y, z, top) {
  // Woven rattan shades over warm bulbs.
  k.cylinder(x, (y + top) / 2 + 1.4, z, .13, .13, top - y - 2.8, iron, 6);
  k.cylinder(x, y + 1.4, z, 1.1, 3.7, 3.4, rattan, 16);
  for (const [h, r] of [[-.2, 3.8], [1, 2.95], [2.3, 1.8]]) k.cylinder(x, y + h, z, r, r + .16, .3, "#8c6a3d", 16);
  k.glass(x, y - .55, z, 1.7, 1.2, 1.7, "#fff0ba");
}

function espresso(k, x) {
  // Two groups, a drip tray and warming cups. The barista faces north.
  k.model(casing, x, 15.7, -11, 23, 8.2, 7.4, steel);
  k.model(casing, x, 19.6, -8.6, 24, 3.2, 11, "#7b2c28");
  for (const s of sides) k.model(casing, x + s * 11.8, 16.4, -9, .9, 9, 10, walnut);
  k.box(x, 12.1, -5, 21, .5, 7.4, iron);
  for (let i = -9; i <= 9; i++) k.box(x + i * 1.08, 12.42, -5, .5, .14, 6.8, steel);
  for (const dx of [-5, 5]) {
    k.cylinder(x + dx, 17.2, -4.4, 2, 1.7, 1.8, steel, 16);
    k.cylinder(x + dx, 15.9, -4.4, 1.55, 1.3, .9, iron, 16);
    k.beam(x + dx, 15.9, -3.4, x + dx, 15.4, .4, .7, walnut);
    k.cylinder(x + dx, 13.5, -4.4, 1.25, .9, 1.9, white, 14);
    k.cylinder(x + dx, 14.48, -4.4, 1, 1, .06, "#4d2f1f", 14);
  }
  for (const s of sides) k.beam(x + s * 9.4, 17.6, -4, x + s * 9.8, 13.2, -2.6, .32, steel);
  k.cylinder(x, 19.6, -2.9, 1.25, 1.25, .5, white, 16, 0, quarter);
  k.beam(x, 19.6, -2.6, x + .6, 20.3, -2.6, .16, red);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++)
    k.cylinder(x - 9 + i * 2.6, 21.9, -10.6 + j * 2.8, 1.12, .8, 1.5, (i + j) % 5 ? white : "#48655f", 12);
  // Grinder with a hopper of beans, then a knock box.
  k.model(casing, x + 16.4, 14.6, -9, 4.4, 6.4, 5.4, iron);
  k.cylinder(x + 16.4, 19.6, -9, 2.6, 1.3, 3.6, "#6b4a30", 14);
  k.cylinder(x + 16.4, 21.6, -9, 2.8, 2.8, .4, iron, 14);
  k.beam(x + 16.4, 14.2, -6.4, x + 16.4, 13.6, -4.8, .9, steel);
  k.cylinder(x - 15.6, 12.7, -8, 2, 1.8, 2.4, walnut, 14);
}

function pastries(k, x, z) {
  // An open brass case, so the bread is visible without a sheet of glass.
  const w = 36, y = 11.2;
  k.box(x, y + .3, z, w, .6, 11, walnut);
  k.box(x, y + 5.2, z - 1.4, w - 1, .35, 7, marble);
  k.box(x, y + 9.8, z - 2, w + .8, .5, 7.4, walnut);
  for (const s of sides) {
    for (const [a, b] of [[4.8, .6], [-4.8, 9.6]]) k.beam(x + s * w / 2, y + .6, z + a, x + s * w / 2, y + 9.6, z + (b === .6 ? 1.6 : -4.8), .4, brass);
    k.beam(x + s * w / 2, y + 5.2, z - 4.8, x + s * w / 2, y + 5.2, z + 2, .3, brass);
  }
  // Pan de sal, ensaymada and slices of ube cake.
  for (let i = 0; i < 11; i++) for (let j = 0; j < 2; j++)
    k.model(cushion, x - 15.6 + i * 1.72, y + 1.5 + (i + j) % 2 * .1, z + j * 2.5 - .4, 1.85, 1.6, 2.3, (i + j) % 3 ? crust : "#d49c57", i * .2);
  for (let i = 0; i < 5; i++) {
    const u = x + 5 + i * 2.7;
    ring(7, (a, n) => k.ball(u + .7 * Math.sin(a), y + 1.3 + n * .06, z + .9 + .7 * Math.cos(a), .62, .55, .62, "#d9ab66"));
    k.ball(u, y + 1.95, z + .9, .6, .35, .6, "#f0e3bb");
  }
  for (let i = 0; i < 7; i++) {
    const u = x - 14 + i * 3;
    k.cylinder(u, y + 5.6, z - 1.2, 1.4, 1.4, .16, white, 14);
    for (const [h, c] of [[6, "#6c4a7c"], [6.6, "#efe5ee"], [7.1, "#7e5a90"]]) k.box(u, y + h, z - 1.2, 1.3, .55, 2, c, .2);
    k.ball(u, y + 7.7, z - 1.4, .3, .3, .3, "#a3363a");
  }
  k.cylinder(x + 11, y + 5.9, z - 1.4, 3, 3, .3, white, 20);
  k.cylinder(x + 11, y + 7.1, z - 1.4, 2.5, 2.5, 2.2, "#5a3926", 20);
  ring(8, a => k.ball(x + 11 + 1.9 * Math.sin(a), y + 8.3, z - 1.4 + 1.9 * Math.cos(a), .42, .4, .42, cream));
}

function machuca(k) {
  // Patterned cement tiles through the dining room, like an old bahay na bato.
  const size = 9.6;
  for (let i = -11; i <= 11; i++) for (let j = 0; j < 6; j++) {
    const x = i * size, z = 9.5 + j * size;
    k.box(x, 1.6, z, 9.3, .08, 9.3, (i + j) % 2 ? "#cdbb9b" : "#d9cdb4");
    k.box(x, 1.65, z, 5.1, .04, 5.1, (i + j) % 2 ? "#3f6a63" : "#a5583c", quarter / 2);
    k.box(x, 1.68, z, 2.3, .04, 2.3, "#e0d5bd", quarter / 2);
    for (const s of sides) for (const t of sides) k.box(x + s * 3.9, 1.65, z + t * 3.9, 1.5, .04, 1.5, "#50726b");
  }
}

function kitchenWall(k) {
  // White tiles with a darker course, open shelves and a proper extractor.
  for (let j = 0; j < 4; j++) for (let i = 0; i < 29; i++) {
    const x = -112 + i * 8 + (j % 2) * 4;
    if (Math.abs(x + 59) < 17 || Math.abs(x - 57) < 17 || x > 112) continue;
    k.box(x, 11.9 + j * 2.65, -73.3, 7.8, 2.5, .6, j === 3 ? "#5d8078" : (i * 7 + j * 3) % 5 ? "#dedbd0" : "#d2cfc4");
  }
  const x = cafe.stove.x;
  k.cylinder(x, 25.5, -63, 7, 23, 6, steel, 4, quarter / 2);
  k.box(x, 22.2, -63, 33, 1.3, 20, "#8a9391");
  k.box(x, 29.4, -65, 9, 4, 9, steel);
  for (let i = 0; i < 4; i++) {
    const u = -47 + i * 5;
    k.beam(u, 25.8, -72.4, u, 23.4, -71.6, .25, iron);
    k.cylinder(u, 20.9, -71.6, 2 - i * .2, 2 - i * .2, .7, i % 2 ? "#8d5a38" : iron, 16, 0, quarter);
  }
  k.box(-39, 26, -72.4, 21, .4, .4, brass);
}

export function dressCafe(k, { windowBay, sink, hob }) {
  machuca(k);
  kitchenWall(k);
  k.box(0, 24, -73, 76, 9.6, 2, walnut);
  k.sign(0, 24, -71.9, 73, 7.4, "KAPEHAN   •   LUNCH $" + gameConfig.mealCost, board, cream);
  k.sign(0, 16.7, -71.9, 60, 3.4, "KAPE • TSOKOLATE • PAN DE SAL • ENSAYMADA • TAPSILOG", board, "#d8c79c");
  k.halo(0, 25, -50, 60, "#e7a657");
  for (const x of [-59, 57]) windowBay(k, x, -74);

  // Back counter: slatted oak doors under a rounded stone top.
  k.box(-24, 5.8, -48, 168, 8.6, 25, "#445a54");
  k.model(casing, -24, 10.4, -48, 170, 1.7, 27.4, marble);
  k.box(-24, 2, -35.8, 168, 1.4, .8, iron);
  for (let i = 0; i < 12; i++) {
    const x = -101 + i * 14;
    if (Math.abs(x - cafe.stove.x) < 16) continue;
    k.box(x, 6.3, -35.3, 13, 6.6, .8, oak);
    for (let j = -2; j <= 2; j++) k.box(x + j * 2.4, 6.1, -34.8, .3, 5.4, .24, walnut);
    k.box(x, 9, -34.6, 4.4, .4, .5, brass);
  }
  const stove = cafe.stove.x;
  k.model(casing, stove, 6.3, -47, 34.5, 9.2, 26.4, steel);
  hob(k, stove, 11.2, -47, 33, 22, 2);
  k.box(stove, 6, -33.5, 27, 5, .5, iron);
  k.beam(stove - 12, 9.2, -32.7, stove + 12, 9.2, -32.7, .55, steel);
  for (let i = -2; i <= 2; i++) k.cylinder(stove + i * 5.4, 10.4, -33.4, .85, .85, .8, iron, 12, 0, quarter);
  // Sinigang on the back ring, a kawali ready at the front.
  k.cylinder(stove - 8, 15, -52, 5.2, 5, 5.6, steel, 22);
  k.cylinder(stove - 8, 17.9, -52, 4.7, 4.7, .16, "#b98a4c", 22);
  for (let i = 0; i < 6; i++) k.ball(stove - 8 + 2.8 * Math.sin(i * 2.4), 18, -52 + 2.8 * Math.cos(i * 2.4), .9, .4, .8, ["#6f8a4a", "#a8463a", "#e3d9b8"][i % 3]);
  for (const s of sides) k.box(stove - 8 + s * 5.6, 16.4, -52, 1.1, .5, 2.2, iron);
  k.cylinder(stove + 8, 13.6, -42, 5.8, 3.4, 2.6, iron, 22);
  k.cylinder(stove + 8, 14.8, -42, 5, 5, .14, "#473527", 22);
  k.beam(stove + 12.6, 14.6, -39.4, stove + 18, 15.6, -36, .8, walnut);
  k.cylinder(stove + 8, 14, -52, 5.2, 5, 3.6, "#8b3a2e", 22);
  k.cylinder(stove + 8, 16.2, -52, 3.6, 5.3, 1, "#9a4638", 22);
  k.ball(stove + 8, 17.1, -52, .9, .7, .9, iron);

  // Chopping, plating and washing, left to right.
  k.model(casing, cafe.kitchen.x, 11.9, -43, 25, 1.2, 12, oak);
  for (let i = 0; i < 9; i++) k.cylinder(-41 + (i % 5) * 1.6, 12.75, -44.6 + Math.floor(i / 5) * 3, .95, .95, .3, i % 3 ? "#b8483a" : "#d8683f", 12, 0, .3);
  for (let i = 0; i < 7; i++) k.model(spray, -33 + (i % 4) * 1.3, 12.6, -45 + (i % 3) * 1.5, 1.2, .9, 1.4, i % 2 ? "#5f8446" : "#7c9b51", i);
  k.box(-27, 12.75, -43, 1.5, .16, 7, steel, -.2);
  k.box(-26.2, 13, -38.6, 1.2, .8, 3.4, walnut, -.2);
  sink(k, 10, 11.2, -46);
  for (let i = 0; i < 3; i++) crockery(k, 25 + i * 5.6, 11.3, -50, 9 - i * 2, i === 1 ? "#a9bdb6" : white);
  for (let i = 0; i < 4; i++) k.cylinder(26 + i * 4, 12.4, -41, 1.8, 1.1, 1.9, i % 2 ? "#4c6d66" : white, 14);
  k.cylinder(48, 14.6, -47, 4.3, 4, 6.4, white, 20);
  k.cylinder(48, 18.2, -47, 2.8, 4.4, 1.4, "#8b3a2e", 20);
  k.ball(48, 19.3, -47, .8, .6, .8, iron);

  // Shelf of beans and syrups at the left end.
  k.box(-94, 24.4, -70.5, 32, .9, 6, walnut);
  for (let i = 0; i < 6; i++) {
    const x = -107 + i * 5;
    k.cylinder(x, 27, -70, 1.9, 1.9, 4.4, ["#4a2f20", "#d9c79e", "#6d4a2f", "#7b8f63", "#3c281d", "#b7793d"][i], 14);
    k.cylinder(x, 29.5, -70, 2, 2, .7, oak, 14);
  }

  // A steel refrigerator and a lit cooler of bottled drinks.
  k.model(casing, 80, 15.4, -56, 17, 28, 23, steel);
  k.box(80, 20, -44.3, 15.4, .3, .3, iron);
  for (const y of [15, 24]) k.beam(86, y - 3.4, -43.6, 86, y + 3.4, -43.6, .6, iron);
  k.model(casing, 99, 15.4, -56, 18, 28, 23, "#33473f");
  k.box(99, 15, -44.5, 15, 21, .6, "#d9e2dc");
  for (let j = 0; j < 4; j++) {
    k.box(99, 5.7 + j * 5, -43.6, 14.6, .3, 2, steel);
    for (let i = 0; i < 6; i++) bottle(k, 92.8 + i * 2.5, 5.9 + j * 5, -43.4, ["#8f3a2c", "#4c7d4c", "#c98a35", "#5b3a26"][(j + (i > 2)) % 4], iron, .82);
  }
  k.sign(99, 27.4, -44, 15, 2.8, "MALAMIG", "#33473f", cream);

  // Service counter: vertical oak battens, a brass foot rail and stone top.
  k.box(-15, 5.9, -9, 177, 8.8, 13, board);
  for (let i = 0; i < 89; i++) k.box(-103 + i * 2, 6.1, -2.2, 1.35, 8, .7, i % 3 ? oak : "#98693f");
  k.box(-15, 2, -2, 178, 1.2, 1.2, walnut);
  k.model(casing, -15, 10.6, -9, 181, 1.5, 17, marble);
  k.cylinder(-15, 3.4, .5, .42, .42, 176, brass, 10, 0, 0, quarter);
  for (let i = 0; i < 9; i++) k.beam(-99 + i * 21, 3.4, .5, -99 + i * 21, 2.6, -2, .4, brass);
  // Tall pieces stay between the cooks and the till. Residents working at the
  // stove and the board can then be watched across the low half of the counter.
  pastries(k, 29, -8.4);
  k.cylinder(-90, 12.4, -8, 6, 4.8, 2.2, rattan, 20);
  for (const h of [11.8, 12.7]) k.cylinder(-90, h, -8, 5.7 + (h - 11.8) * .6, 5.4 + (h - 11.8) * .6, .3, "#8c6a3d", 20);
  for (let i = 0; i < 14; i++) k.model(cushion, -90 + 1.2 * Math.sqrt(i) * Math.sin(i * 2.4), 14 + (i < 6 ? .7 : 0), -8 + 1.1 * Math.sqrt(i) * Math.cos(i * 2.4), 2, 1.7, 2.5, i % 3 ? crust : "#d49c57", i);
  espresso(k, -7);
  // Trays and napkins between the bread and the coffee.
  for (let i = 0; i < 4; i++) k.model(casing, -30, 11.7 + i * .5, -8, 10, .4, 7, i % 2 ? walnut : "#7a5134", i * .03);
  for (let i = 0; i < 3; i++) k.cylinder(-50 + i * 3.8, 13, -10, 1.4, 1, 3.4 + i * .5, cream, 14);

  const till = cafe.counter.x;
  k.beam(till, 11.5, -10, till, 16, -11.6, 1.2, iron);
  k.cylinder(till, 11.6, -10, 3, 3.2, .5, iron, 16);
  k.model(casing, till, 17.6, -11.4, 13, 8.4, .9, iron, 0, -.18);
  k.box(till, 17.6, -10.85, 11.8, 7.2, .2, "#b9d0c9", 0, -.18);
  for (let i = 0; i < 6; i++) k.box(till - 3.6 + (i % 3) * 3.6, 19 - Math.floor(i / 3) * 2.8, -10.6 - (i < 3 ? .3 : -.2), 3, 2.2, .14, ["#a6503c", "#3f6a63", "#c08b3f"][i % 3], 0, -.18);
  k.model(casing, till + 10.6, 12.2, -6, 3, 1.3, 5, iron, 0, .2);
  k.cylinder(till - 8, 13.2, -4, 1.6, 1.5, 3.6, "#a9c0bb", 14);
  for (let i = 0; i < 5; i++) k.cylinder(till - 8 + Math.sin(i * 2) * .6, 12 + i * .35, -4 + Math.cos(i * 2) * .6, .55, .55, .16, brass, 10);

  // A timber beam carries the lamps above the counter.
  for (const x of [-103.5, 73.5]) k.box(x, 19.5, -14.6, 1.7, 16.4, 1.7, walnut);
  k.box(-15, 34, -14.6, 180, 1.5, 1.9, walnut);
  for (const x of [-103.5, 73.5]) k.box(x, 30, -14.6, 1.7, 8, 1.7, walnut);
  for (const x of [-97, -47, -4, 20, 46]) pendant(k, x, 26, -14.6, 34);

  for (const q of cafe.queue) {
    k.cylinder(q.x, 1.73, q.y, 3.2, 3.2, .1, brass, 20);
    k.cylinder(q.x, 1.77, q.y, 2.8, 2.8, .1, board, 20);
  }
  for (const [n, { x, y: z }] of cafe.tables.entries()) {
    k.shade(x, z, 17, 17, .4, 1.7);
    k.cylinder(x, 2, z, 1.6, 6.4, .9, iron, 20);
    k.cylinder(x, 5, z, .95, 1.2, 6, iron, 14);
    k.cylinder(x, 7.9, z, 12, 11.4, 1, walnut, 32);
    k.cylinder(x, 8.65, z, 12, 12, .6, oak, 32);
    for (const s of sides) {
      // A place setting at each seat.
      k.cylinder(x + s * 6.6, 9, z, 3.9, 3.9, .12, rattan, 20);
      k.cylinder(x + s * 6.6, 9.1, z, 3.2, 3.2, .1, "#9d7a4a", 20);
      k.box(x + s * 6.4, 9.15, z - 4.4 * s, 3.6, .12, 1.8, cream);
      k.box(x + s * 6.4, 9.27, z - 4.7 * s, 3.4, .1, .22, steel);
      k.box(x + s * 6.4, 9.27, z - 4.1 * s, 3.2, .1, .3, steel);
    }
    k.cylinder(x, 10.6, z - 6, .8, 1.3, 3.4, "#486a63", 14);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + n, u = x + 1.6 * Math.sin(a), v = z - 6 + 1.3 * Math.cos(a), h = 14.2 + (i % 3) * .8;
      k.beam(x, 12.1, z - 6, u, h, v, .2, "#5f7a45");
      ring(5, b => k.ball(u + .62 * Math.sin(b), h, v + .62 * Math.cos(b), .52, .34, .52, i % 2 ? cream : "#c0705a"));
      k.ball(u, h + .25, v, .36, .34, .36, "#c79335");
      if (i % 2) k.model(spray, u, h - 1.4, v, 1.1, .9, 1.3, "#6a8a4d", a);
    }
    // Vinegar, soy sauce and sugar live on every table.
    bottle(k, x - 1.6, 9, z + 6.4, "#c9b88a", "#8e3328", .74);
    bottle(k, x + .4, 9, z + 7, "#3a251a", "#8e3328", .74);
    k.cylinder(x + 2.5, 10, z + 6.4, .9, .9, 1.9, white, 12);
    k.box(x + 4.6, 10.6, z + 7, 2.6, 3.4, .22, board, .5, -.2);
  }
  for (const s of cafe.seats) chair(k, s.x, s.y, "#8b3d33", s.facing);

  // Family photographs between the side windows, and today's beans.
  for (const [i, z] of [-13, -2, 9].entries()) {
    k.box(-115.3, 21 + (i % 2) * 1.6, z, .7, 7.6, 8.4 - (i % 2) * 2, walnut);
    k.box(-114.9, 21 + (i % 2) * 1.6, z, .3, 6.2, 7 - (i % 2) * 2, cream);
    k.box(-114.7, 20.6 + (i % 2) * 1.6, z, .2, 4.4, 5 - (i % 2) * 1.6, ["#8a9a8e", "#b08d66", "#6f8791"][i]);
  }
  for (const [x, z, t] of [[-108, 17, .2], [-109, 24, -.3], [-104.5, 21, .7]]) {
    k.model(cushion, x, 4.6, z, 7, 6.6, 6, "#b59c71", t);
    k.model(cushion, x, 7.9, z, 4.4, 1.6, 3.6, "#c3ab80", t);
    k.cylinder(x, 5, z + 3, 1.6, 1.6, .16, "#4c6d5a", 14, t, quarter);
  }
  for (const x of [-103, 103]) plant(k, x, 63, 1.5, 1.15);
  plant(k, 106, -30, 1.5, 1.3);
}

const suit = ["#a02d35", "#22282b"];
function card(k, x, y, z, turn, color) {
  k.box(x, y, z, 2.5, .09, 3.6, "#f0ece1", turn);
  k.box(x, y + .06, z, .85, .05, .85, color, turn + quarter / 2);
  const c = Math.cos(turn), s = Math.sin(turn);
  for (const i of sides) k.box(x + i * (.85 * c + 1.3 * s), y + .06, z + i * (1.3 * c - .85 * s), .3, .05, .5, color, turn);
}

const chipColors = ["#a02d35", "#2f5d52", "#23282c", "#d8d0ba", "#35517a", "#b88a3e"];
function chips(k, x, y, z, count, color) {
  for (let i = 0; i < count; i++) {
    const u = x + Math.sin(i * 5.3 + x) * .1, v = z + Math.cos(i * 3.7 + z) * .1;
    k.cylinder(u, y + .17 + i * .34, v, .98, .98, .3, color, 14);
    k.cylinder(u, y + .17 + i * .34, v, 1, 1, .1, "#e6dfcc", 14);
  }
}

function leatherRail(k, x, y, z, radius, color) {
  ring(30, a => k.model(cushion, x + radius * Math.sin(a), y, z + radius * Math.cos(a), radius * TAU / 30 + .9, 1.9, 3.4, color, a));
}

function cardTable(k, x, z) {
  k.shade(x, z, 30, 30, .42, 1.7);
  k.cylinder(x, 2, z, 8, 9.6, 1, "#3a2219", 24);
  k.cylinder(x, 5, z, 4.2, 7, 6, walnut, 16);
  ring(8, a => k.beam(x + 6.6 * Math.sin(a), 2, z + 6.6 * Math.cos(a), x + 4.6 * Math.sin(a), 7.6, z + 4.6 * Math.cos(a), .5, brass));
  k.cylinder(x, 8, z, 21.6, 18, 1.8, walnut, 40);
  k.cylinder(x, 8.95, z, 20.4, 20.4, .2, brass, 40);
  k.cylinder(x, 9.1, z, 19.4, 19.4, .3, "#24573f", 40);
  leatherRail(k, x, 9.3, z, 20.4, "#4a2a22");
  // Printed layout: an arc and a betting circle in front of every player.
  ring(44, a => k.box(x + 13.6 * Math.sin(a), 9.29, z + 13.6 * Math.cos(a), 1.3, .05, .26, "#c8b069", a));
  ring(6, (a, i) => {
    const u = x + 15.7 * Math.sin(a + quarter), v = z + 15.7 * Math.cos(a + quarter);
    ring(12, b => k.box(u + 1.7 * Math.sin(b), 9.3, v + 1.7 * Math.cos(b), .9, .05, .18, "#dfd2a4", b));
    if (i % 3 !== 2) chips(k, u, 9.3, v, 2 + (i * 3) % 5, chipColors[i]);
    const p = x + 10.4 * Math.sin(a + quarter), q = z + 10.4 * Math.cos(a + quarter);
    card(k, p, 9.36, q, a + quarter + .14, suit[i % 2]);
    card(k, p + 1.2 * Math.cos(a), 9.46, q + .9, a + quarter - .16, suit[(i + 1) % 2]);
  });
  for (let i = -2; i <= 2; i++) card(k, x + i * 3, 9.36, z + .6, i * .03, suit[Math.abs(i) % 2]);
  // The dealer's float and shoe.
  k.box(x, 9.7, z - 6.6, 15, .8, 3.4, "#3a2219");
  for (let i = 0; i < 6; i++) k.cylinder(x - 6 + i * 2.4, 10.2, z - 6.6, .95, .95, 2.9, chipColors[i], 14, 0, quarter);
  k.model(casing, x + 10, 10.5, z - 7, 3.6, 2.6, 5.4, "#23282c", .5);
  k.box(x + 9, 9.9, z - 4.4, 2.5, .3, 1.4, white, .5);
}

function roulette(k, x, z) {
  k.shade(x, z, 26, 17, .42, 1.7);
  for (const s of sides) for (const t of sides) k.cylinder(x + s * 14, 4.6, z + t * 6, 1, .7, 6.4, walnut, 10);
  k.model(casing, x, 8, z, 34, 2, 18, walnut);
  k.box(x, 9.1, z, 31.6, .2, 15.8, "#24573f");
  for (const t of sides) k.model(cushion, x, 9.3, z + t * 8.4, 34.4, 1.7, 1.9, "#4a2a22");
  for (const s of sides) k.model(cushion, x + s * 16.6, 9.3, z, 1.9, 1.7, 18, "#4a2a22");
  const u = x - 8.6;
  k.cylinder(u, 10, z, 6.9, 7.2, 1.8, walnut, 36);
  k.cylinder(u, 10.95, z, 6.5, 6.5, .1, brass, 36);
  ring(37, (a, i) => k.box(u + 5 * Math.sin(a), 11.05, z + 5 * Math.cos(a), .8, .14, 1.7, i ? suit[i % 2] : "#2f6b4c", a));
  // The turret and the ball move, so ambience.js draws them.
  k.cylinder(u, 11.1, z, 3.9, 4.1, .3, "#6d432b", 30);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
    k.box(x + 2 + i * 2.2, 9.24, z - 3.6 + j * 2.9, 2, .06, 2.6, "#dccf9f");
    k.box(x + 2 + i * 2.2, 9.28, z - 3.6 + j * 2.9, 1.75, .06, 2.35, suit[(i + j) % 2]);
  }
  for (const [i, j, n, c] of [[1, 0, 4, 1], [4, 1, 3, 4], [3, 2, 6, 0]]) chips(k, x + 2 + i * 2.2, 9.3, z - 3.6 + j * 2.9, n, chipColors[c]);
}

function slot(k, x, i) {
  const enamel = ["#7d2330", "#23415a", "#5b2c5c"][i % 3];
  k.shade(x, -42, 11, 13, .4, 1.7);
  k.model(casing, x, 8, -47, 13.4, 13.4, 12.6, "#2a1d20");
  k.model(casing, x, 19.4, -48.6, 13.4, 13, 9.4, enamel);
  for (const s of sides) k.box(x + s * 6.35, 15.4, -43.4, .5, 23, .5, brass);
  // Lit glass, three reels, a button deck and an arched topper.
  k.box(x, 19.2, -43.7, 11.4, 8.6, .5, brass);
  k.box(x, 19.2, -43.4, 10.6, 7.8, .3, "#17191b");
  for (let j = -1; j <= 1; j++) {
    k.model(cushion, x + 3.35 * j, 19.2, -43.1, 3, 7, 1.1, "#ece6d4");
    for (let n = -1; n <= 1; n++) {
      const kind = (i * 2 + j + n * 5 + 9) % 3, y = 19.2 + n * 2.2, u = x + 3.35 * j, near = -42.46;
      if (kind === 0) k.box(u, y, near, 1.2, 1.2, .16, suit[0], 0, 0, quarter / 2);
      else if (kind === 1) { for (const s of sides) k.ball(u + s * .45, y - .25, near, .42, .42, .16, "#a02d35"); k.beam(u, y + .7, near, u + .45, y, near, .13, "#4d7a45"); }
      else k.box(u, y, near, 1.9, .75, .16, "#2b4c71");
    }
  }
  k.box(x, 19.2, -42.2, 11, .16, .14, "#d6a13f");
  k.model(casing, x, 13.8, -41.4, 13, 1.6, 6, "#2a1d20", 0, .22);
  for (let j = 0; j < 4; j++) k.cylinder(x - 4 + j * 2.6, 14.6, -40.4, .85, .85, .5, ["#d6a13f", "#e9e2cf", "#e9e2cf", "#a02d35"][j], 12, 0, .22);
  k.box(x, 7.4, -40.5, 9, 6.6, .3, enamel);
  k.box(x, 7.4, -40.25, 3.4, 3.4, .2, brass, 0, 0, quarter / 2);
  k.box(x, 3, -39.8, 7.4, 1.6, 2, steel);
  k.beam(x + 7.2, 15, -45, x + 7.6, 22, -44, .6, steel);
  k.ball(x + 7.6, 22.6, -44, 1.1, 1.1, 1.1, "#a02d35");
  k.cylinder(x, 25.8, -47, 6.6, 6.6, 3, enamel, 28, 0, quarter);
  k.cylinder(x, 25.8, -45.4, 5.4, 5.4, .3, brass, 28, 0, quarter);
  k.box(x, 27.6, -45.1, 7, 2, .4, cream);
  for (const [a, b] of [[-1.7, 0], [0, 1], [1.7, 0]]) k.ball(x + a, 27.5, -44.8, .7, .7, .2, b ? "#a02d35" : "#d6a13f");
  k.halo(x, 21, -38, 21, i % 2 ? "#e98a55" : "#d9a04a");
}

export function dressCasino(k) {
  // Patterned carpet: overlapping medallions within a plain border.
  for (let i = -5; i <= 5; i++) for (let j = -3; j <= 3; j++) {
    const x = i * 12.6, z = j * 12.6 + 2, odd = (i + j) % 2;
    k.box(x, 1.61, z, 8.2, .08, 8.2, odd ? "#6f2235" : "#8f4a35", quarter / 2);
    k.box(x, 1.66, z, 5.4, .04, 5.4, odd ? "#b08142" : "#5b1b2c", quarter / 2);
    k.box(x, 1.69, z, 2.9, .04, 2.9, odd ? "#5b1b2c" : "#b08142");
  }
  for (const s of sides) {
    k.box(0, 1.56, s * 50.5, 146, .1, 1.1, "#b08142");
    k.box(s * 71, 1.56, 0, 1.1, .1, 101, "#b08142");
  }
  k.box(0, 1.74, 39, 19, .1, 32, "#7d1f30");
  for (const s of sides) k.box(s * 8.8, 1.81, 39, .5, .08, 32, "#c59a4c");

  // Panelled wall, pilasters and a sunburst behind the house name.
  for (const x of [-72, -22.6, 22.6, 72]) {
    k.box(x, 16, -54.6, 3.4, 26, 2.2, "#6d4a26");
    k.box(x, 16, -53.4, 1.5, 24, .5, brass);
    k.model(casing, x, 29.2, -54, 5, 1.8, 3.6, brass);
  }
  for (let i = -6; i <= 6; i++) {
    const a = i * .2;
    k.beam(20 * Math.sin(a) * .5, 14, -54.4, 24 * Math.sin(a), 15 + 13.6 * Math.cos(a), -54.4, .8, i % 2 ? "#d0a250" : "#8d6630");
  }
  k.box(0, 17, -53.4, 38, 11.6, 1.6, brass);
  k.sign(0, 17, -52.4, 36, 9.8, "CASINO", "#3d1524", "#efc673");
  for (let i = 0; i <= 13; i++) for (const s of sides) k.glass(-18.2 + i * 2.8, 17 + s * 5.3, -52.4, .8, .8, .5, "#ffe796");
  k.halo(0, 18, -34, 56, "#e9a04a");

  for (const side of sides) {
    for (let i = 0; i < 3; i++) slot(k, side * (32 + i * 15), i + (side > 0 ? 1 : 0));
    for (let i = 0; i < 3; i++) k.model(cushion, ...stool(k, side * (32 + i * 15), stoolZ, "#7d2330", brass, walnut));
    const x = side * 34;
    cardTable(k, x, -4);
    for (const offset of [-27, 27]) {
      chair(k, x + offset, -4, "#7d2330", offset > 0 ? "west" : "east");
      k.model(cushion, x + offset * .97, 6.7, -4, 9, 1.8, 9, "#93303d");
    }
    plant(k, side * 66, 45, 1.5, 1.05);
    // Brass posts and a velvet rope guide the way in.
    for (const z of [30, 48]) {
      k.cylinder(side * 14, 2, z, 1.9, 2.2, .9, brass, 18);
      k.cylinder(side * 14, 6.4, z, .45, .45, 9, brass, 12);
      k.ball(side * 14, 11.2, z, .95, .95, .95, brass);
    }
    for (let i = 0; i < 8; i++) {
      const y = t => 10 - 11 * (t / 8) * (1 - t / 8);
      k.beam(side * 14, y(i), 30 + i * 2.25, side * 14, y(i + 1), 32.25 + i * 2.25, .95, "#8e2438");
    }
  }
  roulette(k, -41, 31);

  // Cashier: a walnut desk, brass bars and racks of chips.
  k.shade(45, 33, 26, 12, .42, 1.7);
  k.model(casing, 45, 5.8, 33, 36, 8.8, 10, walnut);
  for (let i = -2; i <= 2; i++) k.box(45 + i * 6.8, 5.8, 38.1, 5.4, 6, .3, i % 2 ? "#6e4a30" : "#7a5437");
  k.model(casing, 45, 10.6, 33, 38, 1.2, 12, "#3b2a24");
  for (let i = -5; i <= 5; i++) if (Math.abs(i) > 1) k.cylinder(45 + i * 3.4, 15.2, 34, .26, .26, 8.4, brass, 8);
  for (const y of [19.6, 13]) for (const s of sides) k.box(45 + s * 11.9, y, 34, 13.6, .5, .6, brass);
  k.box(45, 21, 34, 37.6, 2.4, 1.2, walnut);
  k.sign(45, 21, 34.7, 22, 1.9, "CASHIER", "#3d1524", "#efc673");
  for (let i = 0; i < 5; i++) chips(k, 32 + i * 2.5, 11.2, 31.4, 5 + (i * 3) % 6, chipColors[i]);
  k.model(casing, 56, 13.2, 31.6, 6.4, 3.8, 5, iron);
  k.box(56, 15.4, 31, 4.4, 1, 3, "#8aa79d", 0, .4);
  for (let i = 0; i < 3; i++) k.box(45 + i * .3, 11.4 + i * .22, 36, 4.6, .2, 2.2, "#8ba182", i * .12);
}
