import { ExtrudeGeometry, Shape } from "../vendor/three.module.min.js";
import { STREETS } from "../layout.js";
import { weepingWillow } from "./foliage.js";

// The western floodplain widens into two small harbours. The two narrower
// reaches are straight under the roads so both bridges can land on dry ground.
export const riverLevel = -14;
const [north, south] = STREETS.horizontal;
const banks = [
  // z, meadow, town
  [-760, -76, 54], [-440, -240, 15], [-184, -152, 34], [-38, -114, 11],
  [157, -155, 59], [261, -188, 46], [north - 66, -108, 48],
  [north + 66, -108, 48], [660, -211, 14], [715, -211, 18],
  [south - 66, -108, 48], [south + 66, -108, 48], [1110, -149, 27],
  [1224, -138, 57], [1426, -234, 36], [1616, -136, 52],
  [1890, -209, 4], [2350, -76, 54],
];
export function riverBank(z, side = 1) {
  const column = side < 0 ? 1 : 2;
  if (z <= banks[0][0]) return banks[0][column];
  for (let i = 1; i < banks.length; i++) {
    const a = banks[i - 1], b = banks[i];
    if (z > b[0]) continue;
    const t = (z - a[0]) / (b[0] - a[0]);
    return a[column] + (b[column] - a[column]) * t * t * (3 - 2 * t);
  }
  return banks.at(-1)[column];
}

const iron = "#233b3f", enamel = "#336960", timber = "#694538";
const sandstone = "#c2aa87", cream = "#ead7b3", slate = "#605f55";
const sides = [-1, 1], shedZ = 684;
const halfRoad = STREETS.pavement / 2;

// Stitch adjacent cross-sections into the terrain's existing material batches.
// Horizontal UVs use world coordinates, keeping texels square around each bend.
function strip(batch, rows, profile, repeat) {
  let first = true;
  for (const row of rows) {
    const i = batch.points.length / 3, z = row[0];
    for (const [x, y, across] of profile(...row)) {
      batch.points.push(x, y, z);
      if (repeat) batch.uv.push(x / repeat, -z / repeat);
      else batch.uv.push(z / 96, across);
    }
    if (!first) batch.indices.push(i - 2, i, i - 1, i - 1, i, i + 1);
    first = false;
  }
}

function riverBed(grass, water, stone) {
  const rows = [[-4700, -76, 54]];
  for (let z = -760; z <= 2350; z += 5) rows.push([z, riverBank(z, -1), riverBank(z)]);
  rows.push([6300, -76, 54]);
  strip(grass, rows, (_, l) => [[-4850, 0], [l - 16, 0]], 560);
  strip(grass, rows, (_, l) => [[l - 16, 0], [l + 2, riverLevel - 2]], 560);
  strip(water, rows, (_, l, r) => [[l - 1, riverLevel], [r + 1, riverLevel]], 260);
  strip(stone, rows, (_, l, r) => [[r - 2, riverLevel - 1, 0], [r, 0, 1]]);
  strip(grass, rows, (_, l, r) => [[r, 0], [7150, 0]], 560);
  strip(stone, rows, (_, l, r) => [[r - .1, .22, 0], [r + 21, .22, 1]]);
}

function lamp(k, x, y, z) {
  k.cylinder(x, y + 2, z, 1.1, 2, 4, iron, 8);
  k.cylinder(x, y + 9, z, .7, 1, 14, iron, 8);
  k.box(x, y + 16, z, 4.2, 1.2, 4.2, iron);
  k.glass(x, y + 19.5, z, 3.8, 6, 3.8, "#fff0ba");
  k.cylinder(x, y + 24, z, 1, 4.5, 3, iron, 4, Math.PI / 4);
  k.ball(x, y + 26, z, 1.2, 1.4, 1.2, "#e9b963");
}

// A true opening through each pier bay reveals the water below the road.
const bay = new Shape();
bay.moveTo(-21, 0);
bay.lineTo(-21, -16);
bay.lineTo(-17, -16);
bay.absellipse(0, riverLevel, 17, 11, Math.PI, 0, true);
bay.lineTo(17, -16);
bay.lineTo(21, -16);
bay.lineTo(21, 0);
bay.closePath();
const vault = new ExtrudeGeometry(bay, { depth: 1, bevelEnabled: false, curveSegments: 8 });
vault.name = "Willow Avenue bridge vault";

function masonryBridge(k) {
  for (let x = -93; x <= 33; x += 42) {
    k.model(vault, x, .05, north - halfRoad, 1, 1, 2 * halfRoad, "#816f5d");
    for (const side of sides) {
      const z = north + side * halfRoad;
      const edge = t => [x + Math.cos(t) * 18, riverLevel + Math.sin(t) * 12, z];
      for (let i = 0; i < 12; i++) {
        k.beam(...edge(i * Math.PI / 12), ...edge((i + 1) * Math.PI / 12), 2.15, i % 3 ? sandstone : cream);
      }
      k.box(x, -2.6, z, 3, 4, 3, cream);
      k.box(x, 1.3, z, 43, 4.5, 4, sandstone);
      for (let i = -4; i <= 4; i++) {
        k.cylinder(x + i * 4, 7.5, z, 1.25, 1.25, 9, sandstone, 8);
        k.cylinder(x + i * 4, 5.5, z, 1.56, 1.56, 3, cream, 8);
      }
      k.box(x, 12, z, 42, 2.4, 4.2, cream);
    }
  }
  for (const side of sides) for (let i = 0; i <= 4; i++) {
    const x = i * 42 - 114, z = north + side * halfRoad;
    k.cylinder(x, -7, z, 5, 7, 16, slate, 6);
    k.box(x, 7, z, 7, 15, 7, sandstone);
    k.box(x, 15, z, 8, 1.8, 8, cream);
    if (i % 2 === 0) lamp(k, x, 16, z);
    else k.ball(x, 18, z, 2.4, 2.4, 2.4, sandstone);
  }
}

// The lower crossing has a single shallow bowstring truss on each side.
// Only the two end shoes rest on the banks. Keep all steel out of the lanes.
function ironBridge(k) {
  k.box(-30, -2, south, 168, 4.2, halfRoad * 2, iron);
  for (const side of sides) {
    const z = south + side * halfRoad;
    for (const x of [-114, 54]) {
      k.box(x, -7, z, 12, 16, 11, slate);
      k.box(x, 9, z, 9, 18, 9, sandstone);
      k.box(x, 18, z, 10, 2.6, 10, cream);
      lamp(k, x, 19, z);
    }
    k.box(-30, .5, z, 168, 5, 5.2, enamel);
    k.box(-30, 11.5, z, 168, 1.8, 3, iron);
    const arch = i => [i * 12 - 114, 13 + 30 * (1 - ((i - 7) / 7) ** 2), z];
    for (let i = 0; i < 14; i++) {
      const a = arch(i), b = arch(i + 1);
      k.beam(...a, ...b, 4.4, enamel);
      k.beam(a[0], a[1] + 2, z, b[0], b[1] + 2, z, 1.4, "#70a896");
      k.beam(...(i < 7 ? a : b), i < 7 ? b[0] : a[0], 2, z, 1.75, enamel);
      k.beam(a[0] + 6, 2, z, a[0] + 6, 11, z, 1.1, iron);
      if (i > 0) {
        k.beam(a[0], 1, z, ...a, 2, iron);
        k.box(a[0], a[1], z, 4.5, 5, 5, iron);
        k.ball(a[0], a[1], z + 2.6 * side, 1.1, 1.1, 1.1, "#d8ad63");
      }
    }
  }
}

// A timber boat shed on piles, set clear of the east-bank ferry landing.
// The central slip is open to the river underneath the lifting beam.
function boatShed(k) {
  const red = "#a44b37", roof = "#3e5258";
  k.at(riverBank(shedZ, -1) + 46, riverLevel, shedZ);
  for (const side of sides) {
    const v = 20 * side;
    for (const x of [-28, -9, 10, 29, 45]) {
      k.cylinder(x, 2, v, 1.8, 2.1, 10, timber, 8);
      k.cylinder(x, 7.4, v, 2, 2, 1, cream, 8);
    }
    for (let i = 0; i < 23; i++) k.box(i * 3.3 - 27, 4, v, 3.1, 1.4, 13, "#b58659");
    k.box(0, 19.5, v, 58, 30, 2, red);
    for (const x of [-28, -10, 10, 28]) k.box(x, 20, v, 2.7, 31, 3.5, cream);
    for (const x of [-19, 0, 19]) {
      k.box(x, 21, v + side, 13, 12, 1.8, cream);
      k.glass(x, 21, v + 2 * side, 10, 9, 1, "#365269");
      k.box(x, 21, v + 2.7 * side, 1, 9, .9, cream);
    }
    // Shallow metal seams along both pitches of the roof.
    const pitch = Math.atan2(18, 26) * side;
    k.box(0, 44, 13 * side, 68, 2.4, 32, roof, 0, pitch);
    for (let x = -30; x <= 30; x += 6)
      k.box(x, 45.3, 13 * side, .85, .85, 32, "#687d7d", 0, pitch);
    k.beam(34, 35, 26 * side, 34, 53, 0, 2, cream);
    k.beam(28, 22, v, 28, 34, v * .45, 2.2, timber);
    k.box(29, 17, 17 * side, 2.8, 31, 4, cream);
    k.box(37, 5, 11 * side, 22, 2, 5, timber);
  }
  for (const x of [-31, 31]) k.gable(x, 35, 0, 2, 18, 52, red);
  k.box(0, 53.3, 0, 69, 2.7, 2.5, "#a66943");
  k.box(0, 35, 0, 63, 3, 43, cream);
  for (const side of sides) k.box(-29, 19, 13 * side, 2, 32, 14, red);
  k.box(-29, 31, 0, 2, 7, 12, red);
  k.box(-26, 4, 0, 12, 1.8, 40, timber);
  k.box(36, 40, 0, 24, 2, 2, timber);
  k.beam(46, 40, 0, 46, 19, 0, .64, iron);
  k.ball(46, 18, 0, 1.7, 1.7, 1.7, "#db9b43");
  k.ball(23, 1.4, 0, 24, 3.6, 6.8, "#b6402c");
  k.ball(23, 3.6, 0, 23, 1.9, 6.6, cream);
  k.ball(23, 4.4, 0, 20, 1.45, 5.3, timber);
  for (const x of [15, 24, 34]) k.box(x, 5.9, 0, 2, 1, 11, "#c69656");
  // Gangway from the raised meadow down to the work deck.
  for (let i = 0; i < 13; i++)
    k.box(-67 + i * 3, 14.4 - i * .85, 0, 3, 1.4, 16, "#a47655", 0, 0, -.27);
  for (const side of sides) {
    for (const x of [-66, -48, -30]) {
      const h = 15 - (x + 66) * .28;
      k.box(x, h / 2 + 4, 7 * side, 1.6, h + 8, 1.6, timber);
    }
    k.beam(-66, 23, 7 * side, -30, 13, 7 * side, 1.5, timber);
  }
  k.resetOrigin();
}

const willows = [[101, 34], [321, 25], [589, 29], [746, 35], [1138, 32], [1501, 40]]
  .map(([z,r]) => ({ x: riverBank(z, -1) - 17, z, r }));

export function onWaterfront(x, z, r) {
  if (x - r * .75 >= 92) return false;
  if (x + r * .75 > riverBank(z, -1) - 7) return true;
  if (Math.abs(z - shedZ) < r + 11 && x + r > riverBank(shedZ, -1) - 24) return true;
  return willows.some(w => (x - w.x) ** 2 + (z - w.z) ** 2 < (w.r + r) ** 2);
}

function meadow(k) {
  for (const {x, z, r} of willows) weepingWillow(k, x, z, r);
  // Broken shelves of stone follow the foot of the grass slope.
  for (let i = 0; i < 235; i++) {
    const z = -288 + i * 10.7;
    if (Math.sin(z * .045) + Math.cos(z * .079) < -.28 ||
        STREETS.horizontal.some(p => Math.abs(z - p) < halfRoad + 12) ||
        Math.abs(z - shedZ) < 32) continue;
    const size = 6 + 3 * Math.cos(i * 1.24);
    k.ball(riverBank(z, -1) - 2, riverLevel + 2, z, size, size * .73, size * 1.3,
      ["#7d7867", "#a59d7e", "#7e846b", "#b2ab90"][i % 4]);
  }
}

export function waterfront(k, grass, water, stone) {
  riverBed(grass, water, stone);
  masonryBridge(k);
  ironBridge(k);
  boatShed(k);
  meadow(k);
}
