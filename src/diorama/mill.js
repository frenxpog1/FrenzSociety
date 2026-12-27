import { BufferGeometry, Float32BufferAttribute } from "../vendor/three.module.min.js";
import { rowboat } from "./boats.js";

// Mill reach between the two street culverts. The race turns across the
// wheel, narrows at the footbridge, then runs into the duck pond.
export const millBanks = [
  // z, west bank, east bank
  [524, 926, 968], [552, 924, 961], [581, 927, 966], [607, 918, 958],
  [623, 912, 945], [631, 879, 938], [642, 871, 934], [662, 864, 928],
  [684, 875, 923], [699, 876, 923], [723, 881, 935], [738, 872, 963],
  [759, 853, 976], [786, 858, 987], [804, 869, 982], [828, 888, 956],
  [839, 913, 952], [857, 921, 957], [876, 925, 964],
];
function banks(z) {
  let i = 1;
  while (z > millBanks[i][0]) i++;
  const a = millBanks[i - 1], b = millBanks[i], t = (z - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
const noise = (i, salt) => {
  const n = Math.sin(i * 112.19 + salt * 21.87) * 7543.23;
  return n - Math.floor(n);
};
const TAU = 2 * Math.PI;
const iron = "#263944", beam = "#563328", cedar = "#995339", brass = "#d3a158",
  bone = "#ffeac3", red = "#a8392c", slate = "#4c6163", stone = "#bfaa8a";
const sides = [-1, 1];

// Share a single ribbon across all layout rebuilds. Use the same samples
// for the ripples and the shore so the water never escapes onto the lawn.
function ribbon(inset) {
  const points = [], faces = [];
  for (let i = 0; i <= 88; i++) {
    const z = 524 + 4 * i;
    const [l, r] = banks(z);
    const drift = Math.sin(z * .129) * 1.15 * Math.sin(i * Math.PI / 88);
    const d = inset > 0 ? Math.min(inset, (r - l) * .43) : inset;
    points.push(l + d + drift, 0, z, r - d + drift, 0, z);
    const j = i * 2;
    if (i) faces.push(j - 2, j, j - 1, j - 1, j, j + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(points, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  g.name = "Mill race";
  return g;
}
const bands = [
  [-4, "#999572"], [0, "#729e85"], [2.8, "#529c93"], [6, "#348c8c"], [11, "#2b7b87"],
].map(([inset, color]) => [ribbon(inset), color]);

function stream(k) {
  for (const [i, [mesh, color]] of bands.entries())
    k.model(mesh, 0, .24 + i * .085, 0, 1, 1, 1, color);
  for (const s of sides) {
    for (let i = 0; i < 58; i++) {
      const z = 531 + i * 5.88;
      if (Math.abs(z - 697) < 14 || (s < 0 && z < 659) || (s > 0 && z > 754 && z < 803)) continue;
      const [l, r] = banks(z);
      const x = (s < 0 ? l : r) + s * noise(i, s) * 3;
      const h = 1.5 + noise(i, 4 * s) * 3.7;
      k.ball(x, h * .23, z, 4 + h * .27, h, 4 + noise(i, 11) * 3,
        ["#888974", "#aba58a", "#b7b298", "#737f74"][i % 4]);
      if (i % 5 === 1) {
        for (let j = -2; j <= 2; j++) {
          k.cylinder(x + s * 3, 4, z + j * 1.6, 0, 1.45, 8 + noise(i, j) * 9, j % 2 ? "#648344" : "#9d9f4e", 5, 0, .24 * j, -s * .27);
          if (j === 1) k.beam(x, 7, z, x + 1, 14, z, 1.5, beam);
        }
      }
    }
  }
  for (const [x, z] of [[947, 524], [944, 876]]) {
    k.box(x, 2, z, 48, 4, 5, slate);
    k.box(x, 5, z, 52, 3, 6, stone);
    for (let i = -2; i <= 2; i++) k.box(x + i * 9, 11, z, 3, 10, 3, iron);
    k.box(x, 16, z, 48, 2, 3, iron);
    for (const s of sides) k.box(x + s * 25, 9, z, 6, 18, 6, stone);
  }
  for (const [x, z] of [[865, 762], [954, 807], [885, 799], [937, 745]]) {
    for (let i = 0; i < 7; i++) {
      const u = x + Math.sin(i * 2.4) * i * 1.8, v = z + Math.cos(i * 2.4) * i * 1.4;
      k.cylinder(u, .89 + i * .03, v, 3.4, 3.4, .34, i % 2 ? "#80a855" : "#99b75b", 8);
      if (i === 1) k.ball(u, 2, v, 2, 1.65, 2, "#f9b29d");
    }
  }
}

function footbridge(k) {
  // Baked curve for the deck and handrails. Leave enough room under the
  // centre for the mill's tailwater, and meet each footpath at ground level.
  const at = (i, dy, dz) => [899 + i * 5, 1 + 10 * (1 - (i / 8) ** 2) + dy, 697 + dz];
  k.shade(899, 697, 57, 25, .42, .94);
  for (let i = -8; i < 8; i++) {
    const [x, y, z] = at(i + .5, 0, 0);
    k.box(x, y, z, 4.84, 1.7, 23, i % 3 ? "#bb7951" : "#d09061", 0, 0, Math.atan(-(i + .5) / 16));
    for (const s of sides) {
      const d = 10.4 * s;
      for (const [level, thick, color] of [[-1.4, 3.4, beam], [4, 1.2, red], [10.5, 2.1, red]])
        k.beam(...at(i, level, d), ...at(i + 1, level, d), thick, color);
    }
  }
  for (let i = -8; i <= 8; i += 2) for (const s of sides) {
    const [x, y, z] = at(i, 0, 10.4 * s);
    k.box(x, y + 5, z, 1.8, 13, 1.8, red);
    k.box(x, y + 12, z, 2.3, 1.2, 2.3, brass);
    if (Math.abs(i) === 6) {
      k.box(x, y - 3.5, z, 6, 8, 6, slate);
      k.box(x, y + 9, z, 2.6, 20, 2.6, iron);
      k.glass(x, y + 20, z, 4, 6, 4, "#fff0ba");
      k.cylinder(x, y + 24, z, 1, 4.5, 3, iron, 4, Math.PI / 4);
    }
  }
}

function roof(k, x, y, z, span, run, rise, turn = 0) {
  k.at(x, y, z, turn);
  k.gable(0, 0, 0, span, rise, run * 2, "#dca66f");
  const a = Math.atan2(rise, run), pitch = Math.hypot(run, rise);
  for (const s of sides) {
    k.box(0, rise * .46, s * run * .54, span + 8, 3.6, pitch * 1.08, "#9d3f30", 0, s * a);
    k.box(0, -rise * .08, s * run * 1.08, span + 9, 4.3, 2.5, beam);
    for (const t of sides) {
      k.box(t * (span / 2 + 4), rise * .46, s * run * .54, 1.7, 4.2, pitch * 1.08, bone, 0, s * a);
      k.beam(t * (span / 2 + .7), 0, s * run, t * (span / 2 + .7), rise, 0, 2.1, beam);
    }
    const rows = Math.round(pitch / 5);
    for (let i = 1; i <= rows; i++) {
      const f = i / rows;
      k.box(0, rise * (1 - f) + 2, s * run * f, span + 6, .86, 1.54, i % 3 ? "#c26040" : "#b15035", 0, s * a);
      k.box(noise(i, span) * span * .7 - span * .35, rise * (1 - f) + 2.4, s * run * f, 7, .65, 1.7, "#df8350", 0, s * a);
    }
  }
  k.box(0, rise + 1.35, 0, span + 11, 3, 4, "#d3794f");
  k.resetOrigin();
}

function millHouse(k) {
  const ochre = "#eac394";
  k.shade(870, 598, 80, 62, .42);
  k.box(871, 7, 594, 91, 14, 72, "#806f5b");
  k.box(871, 29, 594, 88, 34, 68, ochre);
  k.box(871, 46, 594, 94, 4, 73, beam);
  k.box(871, 59, 594, 91, 24, 70, "#f4d4a6");
  // Two uneven roof ridges, the kiln chimney, and a projecting grain loft.
  roof(k, 871, 71, 594, 92, 35, 32);
  k.box(857, 69, 622, 36, 21, 27, ochre);
  roof(k, 857, 79, 621, 32, 18, 22, Math.PI / 2);
  for (const x of [838, 876, 912]) {
    k.box(x, 53, 630, 3, 34, 3, beam);
    k.box(x, 24, 628, 3, 41, 3, beam);
  }
  for (const y of [15, 45, 69]) k.box(871, y, 630, 92, 2.5, 2.6, beam);
  for (const z of [561, 582, 605, 629]) k.box(917, 40, z, 3, 58, 2.9, beam);
  for (const y of [15, 46, 69]) k.box(917, y, 594, 2.4, 2.8, 72, beam);
  for (const s of sides) {
    k.beam(918, 70, 594 + s * 32, 918, 90, 594, 2.4, beam);
    k.beam(918, 47, 594, 918, 69, 594 + s * 28, 2, beam);
    k.beam(857 + s * 17, 79, 638, 857, 99, 638, 2.5, beam);
    k.box(857 + s * 17, 63, 636, 2.7, 33, 3, beam);
    k.beam(893, 46, 631, 893 + s * 15, 68, 631, 2.4, beam);
  }
  k.box(857, 79, 637, 36, 3, 3, beam);
  k.box(857, 89, 638, 2, 21, 2.4, beam);
  k.box(857, 62, 636, 18, 28, 3, cedar);
  for (let i = -2; i <= 2; i++) k.box(857 + 3.3 * i, 62, 638, .7, 27, .8, beam);
  k.beam(849, 50, 639, 865, 74, 639, 1.8, beam);
  k.box(857, 48, 641, 39, 3, 13, beam);
  k.box(857, 80, 646, 3, 3, 23, beam);
  k.beam(857, 80, 655, 857, 92, 639, 1.2, iron);
  k.beam(857, 80, 654, 857, 45, 654, .65, iron);
  k.box(857, 42, 654, 7, 7, 7, "#be8b50");
  for (const y of [39, 45]) k.box(857, y, 654, 7.5, 1, 7.5, beam);
  k.box(852, 96, 573, 11, 40, 12, "#914835");
  for (const y of [112, 117]) k.box(852, y, 573, 14, 3, 15, "#c37651");
  k.box(852, 118.5, 573, 9, 1.3, 10, iron);
  for (const [x, y, z, turn] of [[841, 30, 629, 0], [894, 58, 632, 0], [918, 31, 571, 1], [918, 31, 615, 1], [918, 78, 594, 1]]) {
    k.at(x, y, z, turn * Math.PI / 2);
    k.box(0, 0, 0, 13, 16, 1.4, beam);
    k.glass(0, 0, 1, 10, 13, 1, "#466d75");
    k.box(0, 0, 1.7, 1, 14, 1, brass);
    k.box(0, 1, 1.7, 11, 1, 1, brass);
    k.box(0, -8, 2, 15, 2, 5, bone);
    k.resetOrigin();
  }
  // The wheel is undershot. Two low retaining walls turn the moving water
  // towards its submerged paddles, leaving the upper bank open to the sky.
  for (const side of sides) {
    for (let i = 0; i < 5; i++) {
      const x = 909 + i * 7, z = 643 - i * i * .9 + side * 11;
      k.box(x, 2.6, z, 8, 5.2, 4.5, i % 2 ? "#817c6a" : "#a2937b", i * .23);
      k.box(x, 5.5, z, 8, 1.3, 5, stone, i * .23);
    }
  }
  // A covered drying balcony hangs above the outside bend.
  k.box(925, 43, 597, 19, 2.6, 57, beam);
  k.box(925, 61, 597, 21, 2.7, 61, "#3e726b", 0, 0, -.35);
  for (let i = -2; i <= 2; i++) {
    const z = 597 + i * 13;
    k.box(933, 50, z, 2, 17, 2, cedar);
    k.beam(918, 29, z, 933, 42, z, 2.6, beam);
    k.box(925, 62.5, z, 21, .8, 1.3, "#619580", 0, 0, -.35);
    if (i % 2) {
      k.box(935, 47, z, 5, 5, 17, cedar);
      for (let j = -3; j <= 3; j++) {
        k.ball(936, 49, z + j * 2.3, 3, 2.9, 2.5, "#598243");
        k.ball(938, 51, z + j * 2.3, 1.2, 1.5, 1.4, j % 2 ? "#e87055" : bone);
      }
    }
  }
  k.box(933, 52, 597, 2, 2, 55, beam);
  k.glass(915, 32, 631, 4, 6, 4, "#fff0ba");
  k.shade(890, 642, 36, 19, .4, .86);
  k.cylinder(887, 24, 643, 3, 3, 36, iron, 12, 0, Math.PI / 2);
  k.box(887, 12, 656, 5, 24, 5, beam);
  for (const s of sides) k.beam(887, 24, 656, 887 + s * 12, 0, 656, 3, cedar);
  k.box(887, 24, 655, 9, 9, 6, iron);
  k.cylinder(887, 24, 661, 2.5, 2.5, 3, brass, 10, 0, Math.PI / 2);
  // Approach from the west pavement.
  k.box(837, .23, 651, 45, .46, 16, "#c2ae8a");
  k.box(837, .29, 638, 16, .48, 20, "#c2ae8a");
  k.box(837, 10, 630, 13, 20, 2, beam);
  k.box(837, 9.8, 631.4, 10, 19, 1.1, "#375d50");
  k.ball(840, 10, 632, 1, 1, 1, brass);
  for (let j = 0; j < 3; j++) {
    const x = 826 + j * 11 + Math.sin(j * 3) * 3, z = 666 - Math.sin(j * 2) * 3;
    k.cylinder(x, 6, z, 5, 5, 12, cedar, 10);
    for (const y of [2, 10]) k.cylinder(x, y, z, 5.4, 5.4, 1.7, iron, 10);
  }
  k.glass(847, 19, 633, 4, 5, 4, "#fff0ba");
}

function landing(k) {
  for (let i = 0; i < 11; i++) {
    k.box(980, 2, 750 + i * 5, 34, 2, 4.8, i % 3 ? "#af7952" : "#ce9460");
  }
  for (const z of [750, 774, 800]) {
    for (const x of [965, 994]) {
      k.cylinder(x, 4, z, 2, 2, 9, beam, 8);
      k.cylinder(x, 9, z, 2.15, 2.15, 1.5, stone, 8);
    }
  }
  // A skiff moored to the timber landing.
  k.at(0, 0, 0);
  rowboat(k, 948, 762, Math.PI - .3, "#245a56", { scale: .98, name: "DALISAY", mooring: [965, 7.4, 750] });
  k.resetOrigin();
}

export function millPark(k) {
  stream(k);
  millHouse(k);
  footbridge(k);
  landing(k);
}

// Render motion with the other street life, so pausing freezes the wheel,
// its wake and the small glints on the shaded surface together.
export function turnMill(k, time) {
  k.at(887, 24, 642);
  k.joint(0, 0, 0, 0, 0, -time * .47);
  for (let i = 0; i < 16; i++) {
    const a = TAU * i / 16, b = TAU * (i + 1) / 16;
    const point = (t, r, d) => [r * Math.cos(t), r * Math.sin(t), d];
    for (const d of [-8, 8]) {
      k.beam(...point(a, 22, d), ...point(b, 22, d), 3.2, cedar);
      k.beam(...point(a, 19.9, d), ...point(b, 19.9, d), 1.6, beam);
      if (i % 2 === 0) k.beam(0, 0, d, ...point(a, 22, d), 2.4, beam);
      k.box(...point(a, 22, d + Math.sign(d) * 1.6), 1.6, 1.6, 1, brass);
    }
    k.box(...point(a, 21.8, 0), 9.2, 1.5, 15.8, "#9a6037", 0, 0, a);
  }
  k.endJoint();
  k.resetOrigin();
  for (let i = 0; i < 21; i++) {
    const f = (time * 1.7 + noise(i, 6)) % 1;
    k.ball(891 - f * 19, 1 + 17 * f * (1 - f), 635 + noise(i, 7) * 18, 1.15, 1.25, 1.15, i % 3 ? "#9cd7c8" : "#f2f9dc");
  }
  // Ripples along the race are part of the water shader in weathering.js.
}
