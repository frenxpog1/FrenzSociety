import { WORLD, roomSize } from "../spaces.js";
import { STREETS, buildingBounds, intersects, toPixels } from "../layout.js";
import { BUS_STOPS } from "../transit.js";
import { bicycle } from "./vehicles.js";
import { bough, whorl, spray as leafSpray } from "./foliage.js";

const TAU = Math.PI * 2;
const iron = "#293e41",
  brass = "#e3a759",
  stone = "#ded3b9",
  cream = "#fff3d6";
const wood = "#a76643",
  timber = "#694536",
  aqua = "#518c91",
  spray = "#ade3df";
const rose = "#bf584c",
  sage = "#487762",
  honey = "#d39949";
const { width: W, height: H } = WORLD;

// Coordinate seeds keep distant gardens and trees intact when a new lot is built.
function noise(x, z, salt = 0) {
  const n = Math.sin(x * 12.091 + z * 73.713 + salt * 51.175) * 43758.5453;
  return n - Math.floor(n);
}
function rect(x, z, w, d) {
  return { left: x - w / 2, right: x + w / 2, top: z - d / 2, bottom: z + d / 2 };
}

// Decorative parcels never alter simulation lots. Keep the door walks and shared
// pavement clear, and retire only the scenery in the way of a new building.
function makeParcels(k, buildings, paths) {
  const plots = buildings.map((b) => buildingBounds(b, 3));
  const walls = buildings.filter((b) => b.type !== "square").map((b) => buildingBounds(b));
  for (const x of STREETS.vertical) plots.push(rect(x, H / 2, STREETS.pavement, H + 1600));
  for (const z of STREETS.horizontal) plots.push(rect(W / 2, z, W + 1600, STREETS.pavement));
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      plots.push(rect((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) + 19, Math.abs(b.y - a.y) + 19));
    }
  }
  function parcel(x, z, w, d, draw) {
    const lot = rect(x, z, w, d);
    if (plots.some((p) => intersects(lot, p))) return false;
    if (draw) {
      plots.push(lot);
      draw(x, z);
    }
    return true;
  }
  // Gravel trails are scenic. They sit below the main footpaths and are
  // reserved before planting, keeping the entrances to the parks visible.
  parcel.trail = (...points) => {
    const runs = points.slice(1).map(([x, z], i) => {
      const [u, v] = points[i],
        dx = x - u,
        dz = z - v;
      const bounds = rect(x - dx / 2, z - dz / 2, Math.abs(dx) + 13, Math.abs(dz) + 13);
      return { x, z, dx, dz, bounds };
    });
    if (runs.some((run) => walls.some((wall) => intersects(run.bounds, wall)))) return;
    for (const { x, z, dx, dz, bounds } of runs) {
      plots.push(bounds);
      const angle = Math.atan2(dx, dz),
        len = Math.hypot(dx, dz);
      k.box(x - dx / 2, 0.09, z - dz / 2, 15, 0.1, len + 5, "#bfab75", angle);
      k.box(x - dx / 2, 0.19, z - dz / 2, 12, 0.1, len + 4, "#e0c68e", angle);
      for (let i = 0; i < len / 9; i++) {
        const t = ((i + 0.45) * 9) / len;
        const offset = (noise(i, x, z) - 0.5) * 10;
        k.box(
          x - t * dx + offset * Math.cos(angle),
          0.26,
          z - t * dz - offset * Math.sin(angle),
          1.3,
          0.08,
          1.9,
          i % 2 ? "#cfb685" : "#edd599",
          i,
        );
      }
    }
  };
  return parcel;
}

function lantern(k, x, z) {
  k.cylinder(x, 3, z, 2, 3, 6, iron, 8);
  k.cylinder(x, 16, z, 0.84, 1.26, 27, iron, 8);
  k.cylinder(x, 27.5, z, 2.9, 1.2, 2, brass, 8);
  k.glass(x, 31, z, 4.6, 6, 4.6, "#fff0ba");
  k.cylinder(x, 35, z, 1.4, 5.6, 3, iron, 4, Math.PI / 4);
  k.ball(x, 37, z, 1.2, 1.4, 1.2, brass);
}

function bench(k, x, z, angle = 0) {
  // The backrest is on the negative local z side.
  const plank = (dx, y, dz, w, h, d, color) => {
    k.box(
      x + dx * Math.cos(angle) + dz * Math.sin(angle),
      y,
      z - dx * Math.sin(angle) + dz * Math.cos(angle),
      w,
      h,
      d,
      color,
      angle,
    );
  };
  for (const i of [-1, 1]) {
    plank(9 * i, 3, 0, 1.5, 6, 6.5, iron);
    plank(9 * i, 8.5, -3.5, 1.2, 8.4, 1.4, iron);
  }
  for (let i = 0; i < 3; i++) plank(0, 6, -2 + i * 2.5, 24, 1.2, 2.1, wood);
  for (let i = 0; i < 2; i++) plank(0, 9.3 + i * 2.4, -3, 24, 1.9, 1.3, wood);
}

function flowerBox(k, x, z, vertical, color = rose) {
  k.box(x, 2.5, z, vertical ? 9 : 28, 5, vertical ? 28 : 9, "#bc835c");
  k.box(x, 5, z, vertical ? 10 : 29, 1.4, vertical ? 29 : 10, "#dbac7b");
  k.box(x, 6.1, z, vertical ? 8 : 27, 2.4, vertical ? 27 : 8, "#54823d");
  for (let i = 0; i < 6; i++) {
    const u = i * 4.5 - 11,
      v = i % 2 ? 1.35 : -1.35;
    k.ball(
      x + (vertical ? v : u),
      7.5 + noise(x, z, i) * 1.9,
      z + (vertical ? u : v),
      2.4,
      2.6,
      2.5,
      i % 3 ? color : cream,
    );
  }
}

function shrubs(k, x, z, bloom) {
  k.ball(x - 4, 3.8, z, 7.6, 7.4, 6.3, "#548437");
  k.ball(x + 4, 3.8, z + 1.6, 7, 6, 6, "#799d3c");
  k.ball(x, 4.2, z - 4, 6.5, 8.1, 6.5, "#669036");
  if (!bloom) return;
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      r = Math.sqrt(i) * 3;
    k.ball(
      x + r * Math.cos(a),
      11 - r * 0.5 + noise(x, z, i) * 1.8,
      z + r * Math.sin(a),
      2.1,
      1.9,
      2.2,
      i % 4 ? bloom : cream,
    );
  }
}

function fountain(k, x, z) {
  const tier = (y, r, base, height, color) => k.cylinder(x, y, z, r, base, height, color, 24);
  tier(1.8, 28, 28, 1.6, "#af987c");
  tier(3.3, 25, 25, 2, stone);
  tier(5, 23, 23, 2, "#af987c");
  tier(6.6, 24, 24, 2, cream);
  tier(7.6, 21.5, 21.5, 0.8, aqua);
  tier(9, 6, 8, 3, stone);
  tier(13, 3.6, 4.8, 6, "#c2a17d");
  tier(17.3, 13, 3.9, 4, stone);
  tier(19.8, 13, 13, 1.8, cream);
  tier(20.6, 11.8, 11.8, 0.8, aqua);
  tier(24, 2.25, 3, 7, "#b0a085");
  tier(28, 6.7, 2, 2.8, cream);
  tier(29.6, 6, 6, 0.7, aqua);
  tier(33, 1.2, 1.6, 7, spray);
  k.ball(x, 36, z, 2, 2, 2, spray);
  for (let i = 0; i < 8; i++) {
    const a = (TAU / 8) * i + 0.2;
    for (const [r, y, run] of [
      [11, 20.6, 7],
      [5, 30, 4.6],
    ]) {
      let prev = [x + r * Math.cos(a), y, z + r * Math.sin(a)];
      for (let j = 1; j <= 3; j++) {
        const t = j / 3,
          distance = r + t * run;
        const next = [
          x + distance * Math.cos(a),
          y + t - (r > 6 ? 13.6 : 10) * t * t,
          z + distance * Math.sin(a),
        ];
        k.beam(...prev, ...next, 0.94, spray);
        prev = next;
      }
      k.ball(...prev, 2.3, 1.9, 2.3, "#e1fbec");
    }
  }
}

function marketStall(k, x, z, color) {
  for (const i of [-1, 1])
    for (const j of [-1, 1]) k.box(x + i * 19, 13.8, z - 9 + j * 10, 1.6, 27.6, 1.6, timber);
  k.box(x, 4.6, z + 11, 39, 9, 12, wood);
  k.box(x, 9, z + 11, 41, 1.3, 13, "#e2b47b");
  for (const dy of [2, 7]) k.box(x, dy, z + 17, 39, 1.3, 1.2, timber);
  for (let i = -3; i <= 3; i++) {
    const stripe = i % 2 ? color : cream;
    for (const j of [-1, 1]) {
      k.box(x + 6.6 * i, 30, z - 9 + 6 * j, 6.6, 1.3, 13.9, stripe, 0, 0.51 * j);
      k.box(x + 6.6 * i, 25.6, z - 9 + 12 * j, 6.6, 2.9, 1.3, stripe);
    }
  }
  for (let i = -1; i <= 1; i++) {
    k.box(x + i * 12, 10.7, z + 11, 11, 2.6, 9, timber);
    for (let j = 0; j < 6; j++)
      k.ball(
        x + i * 12 + (j % 3) * 3.3 - 3.3,
        12.7,
        z + (j < 3 ? 9 : 12.5),
        1.9,
        2,
        1.9,
        ["#ec5c35", "#ffbb39", "#a6ca47"][i + 1],
      );
  }
  // Stall keepers are part of the market model, separate from the saved population.
  const u = x + (color === honey || color === sage ? -8 : 9);
  const skin = color === rose || color === sage ? "#b57550" : "#edb287";
  for (const side of [-1, 1]) {
    k.box(u + side * 1.2, 4, z + 2, 2, 8, 2.3, iron);
    k.beam(u + side * 2.6, 13, z + 2, u + side * 3.3, 11, z + 7, 1.8, cream);
    k.ball(u + side * 3.3, 11.2, z + 7, 1.2, 1.2, 1.2, skin);
  }
  k.box(u, 10.5, z + 2, 5.3, 7, 3.7, color);
  k.ball(u, 16.5, z + 2, 2.9, 3, 2.9, skin);
  k.ball(u, 17.9, z + 1.4, 3, 2.4, 2.7, timber);
  for (const i of [-1, 1]) k.box(u + i * 1.1, 16.6, z + 4.7, 0.52, 0.66, 0.44, iron);
  if (color === honey || color === rose) {
    k.cylinder(u, 19.6, z + 2, 2.9, 2.9, 2.4, cream, 8);
    k.ball(u, 21.2, z + 2, 3.8, 1.9, 3.8, cream);
  } else {
    k.cylinder(u, 18.6, z + 2, 5.5, 5.5, 1.1, honey, 8);
    k.ball(u, 19.7, z + 2, 3.8, 2, 3.8, honey);
  }
}

function plaza(k, x, z, parcel) {
  parcel.trail([x, z - 59], [x, z - 90], [x + 14, z - 104], [x + 14, z - 127]);
  k.box(x, 0.28, z, 165, 0.56, 122, "#c6b59c");
  k.box(x, 0.54, z, 161, 0.32, 118, stone);
  for (const [r, h, color] of [
    [57, 0.8, "#aa977b"],
    [54, 0.91, cream],
    [50, 1, "#ccb89c"],
    [36, 1.12, "#af9576"],
    [33, 1.2, stone],
  ]) {
    k.cylinder(x, h / 2, z, r, r, h, color, 24);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24;
    k.box(x + 43 * Math.sin(a), 1.04, z + 43 * Math.cos(a), 1, 0.13, 14, "#b8a386", a);
  }
  fountain(k, x, z - 5);
  for (const side of [-1, 1]) {
    // A shallow catenary of festival flags on the rear side of the square.
    let last = [x + side * 74, 27, z - 49];
    for (let i = 1; i <= 8; i++) {
      const next = [x + side * 74 * (1 - i / 8), 22 + 5 * (1 - i / 8) ** 2, z - 49];
      k.beam(...last, ...next, 0.52, iron);
      if (side < 0 || i < 8)
        k.cylinder(
          next[0],
          next[1] - 3,
          next[2],
          3.8,
          0,
          6,
          [cream, rose, sage, honey][i % 4],
          4,
          Math.PI / 4,
        );
      last = next;
    }
    bench(k, x + side * 69, z, (-side * Math.PI) / 2);
    for (const end of [-1, 1]) {
      lantern(k, x + side * 74, z + end * 49);
      flowerBox(k, x + side * 64, z + end * 29, true, end < 0 ? honey : rose);
    }
    parcel(x + side * 120, z, 64, 122, (u, v) => {
      k.box(u - side * 3, 0.22, v, 70, 0.44, 122, "#cebda0");
      parcel.trail(
        [u + side * 30, v],
        [u + side * 54, v],
        [u + side * 76, v - 24],
        [u + side * 111, v - 24],
        [u + side * 130, v - 10],
        [u + side * 148, v - 10],
      );
      for (const end of [-1, 1]) {
        marketStall(k, u, v + end * 30, side < 0 ? (end < 0 ? honey : rose) : end < 0 ? sage : "#5a81ae");
      }
    });
    parcel(x + side * 46, z + 132, 36, 124, (u, v) => {
      k.box(u, 0.2, v, 36, 0.4, 124, "#b7ad88");
      k.box(u, 0.51, v, 32, 0.8, 121, "#6e8f51");
      for (const end of [-1, 1]) {
        lantern(k, u - side * 14, v + end * 55);
        flowerBox(k, u, v + end * 41, true, side < 0 ? rose : honey);
        shrubs(k, u, v + end * 17, end > 0 ? cream : "#cc7fb9");
      }
      bench(k, u - side * 11, v, (-side * Math.PI) / 2);
      for (let i = -4; i <= 4; i++)
        k.ball(u + side * 12, 4.4, v + i * 13, 6, 7.4, 8.5, i % 2 ? "#4d743b" : "#587b42");
    });
    for (const j of [-1, 1]) {
      shrubs(k, x + side * 49, z + j * 49, j < 0 ? "#f4a162" : "#d96177");
      shrubs(k, x + side * 61, z + j * 49, j > 0 ? cream : honey);
    }
  }
}

function cemetery(k, x, z) {
  k.box(x, 0.25, z, 145, 0.5, 112, "#83a468");
  k.box(x, 0.6, z, 16, 0.35, 112, stone);
  for (const side of [-1, 1]) {
    k.box(x + side * 70, 5, z, 4, 10, 112, "#a59e8b");
    k.box(x + side * 42, 4, z + 54, 56, 8, 4, "#a59e8b");
    k.box(x + side * 14, 7, z + 54, 6, 14, 6, stone);
    k.cylinder(x + side * 14, 16, z + 54, 1.5, 6, 4, iron, 4, Math.PI / 4);
    for (const dx of [27, 51])
      for (const dz of [-32, -3, 26]) {
        const u = x + side * dx,
          v = z + dz;
        k.box(u, 1, v, 14, 1.6, 21, "#c4bdae");
        k.box(u, 6, v - 9, 10, 11, 3, stone);
        k.cylinder(u, 11.5, v - 9, 5, 5, 3, stone, 12, 0, Math.PI / 2);
        k.box(u, 10, v - 7.4, 1, 6, 0.5, "#928c80");
        k.box(u, 11, v - 7.4, 4, 1, 0.5, "#928c80");
      }
  }
  k.box(x, 5, z - 54, 141, 10, 4, "#a59e8b");
}

// Understory, mature leaves, new growth and a few brighter tips.
const leaves = [
  ["#304e39", "#55774a", "#81994e", "#adc06b"],
  ["#233f37", "#3f6a50", "#638a5b", "#91ab67"],
  ["#45583c", "#74844d", "#98a660", "#bcc57b"],
  ["#2b483f", "#476958", "#6c8e69", "#94ac72"],
  ["#79493e", "#ad6258", "#d88c79", "#f3bd91"],
  ["#76412b", "#ae7136", "#cf9441", "#e7b65c"],
  ["#193d38", "#255449", "#406c59", "#598062"],
  ["#233e3b", "#345b50", "#4b7362", "#719069"],
];

function tree(k, x, z, r, species, far = false) {
  const [dark, mid, light, tips] = leaves[species];
  const lift = r * (0.87 + noise(x, z, 1) * 0.77);
  const stem = species === 2 ? "#a69777" : "#624939";
  const yaw = noise(x, z) * TAU;
  const fir = species >= 6;
  const lean = (noise(x, z, 31) - 0.5) * (fir ? 0.09 : 0.24);
  const dx = Math.sin(yaw) * lift * Math.tan(lean), dz = Math.cos(yaw) * lift * Math.tan(lean);
  k.cylinder(x + dx * .7, lift * .7, z + dz * .7, r * .05, r * .1, lift * 1.4 / Math.cos(lean), stem, 6, yaw, lean);
  if (!far) k.shade(x, z, r * 1.4, r * 1.4, 0.25);
  if (fir) {
    // Rotate successive branch whorls so gaps admit light to the lower needles.
    const count = far ? 2 : 5;
    const rise = r * (2.38 + .53 * noise(z, x, 6));
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const width = r * (1 - t * (far ? .38 : .61)) * (.92 + .12 * noise(x, z, i + 3));
      const h = lift * .57 + rise * t * (far ? .4 : .69);
      const tint = i === 0 ? dark : t < .72 ? mid : species === 7 && !far && i === 4 ? tips : light;
      k.model(whorl, x + dx * (.6 + t), h, z + dz * (.6 + t), width,
        rise * (far ? .62 : .44 - t * .12), width * .91, tint, yaw + i * 2.4, lean);
    }
    return;
  }
  const u = x + dx, v = z + dz;
  if (far) {
    k.model(bough, u, lift + r * .5, v, r, r * 1.14, r * .94, mid, yaw, lean);
    return;
  }
  const slender = species === 2 || species === 3;
  const span = r * (slender ? .78 : 1) * (.91 + noise(z, x, 34) * .13);
  const height = r * (slender ? 1.12 : .83) * (.9 + .22 * noise(z, x, 41));
  k.model(bough, u, lift, v, span * .75, height * .69, span * .74, dark, yaw);
  // Trace forks into offset branch tips. The first branches spread low and
  // wide, while the final two fold over the crown, leaving an uneven skyline.
  for (let i = 0; i < 7; i++) {
    const a = yaw + i * 2.4 + noise(x, z, i + 10) * .34;
    const spread = span * (.44 + .25 * noise(x, z, i + 22)) * (i < 5 ? 1 : .45);
    const bx = u + Math.sin(a) * spread, bz = v + Math.cos(a) * spread;
    const by = lift + height * (i * .16 + noise(x, z, i + 8) * .2);
    const radius = span * (.49 + noise(x, z, i + 3) * .19);
    const depth = height * (.48 + noise(z, x, i + 4) * .22);
    if (i < 4) k.beam(x + dx * .5, lift * .5, z + dz * .5, bx, by, bz, r * .083, stem);
    const sunward = Math.cos(a) - Math.sin(a) > .4;
    const tint = i >= 5 || (i > 1 && sunward) ? light : mid;
    k.model(bough, bx, by, bz, radius, depth, radius * .87, tint, a, -.19, lean);
    // Short, individually angled sprays break up the silhouette at street scale.
    for (const side of [-1, 1]) {
      const angle = a + side * .58;
      k.model(leafSpray, bx + radius * .6 * Math.sin(angle), by + depth * (side > 0 ? .34 : .58),
        bz + radius * .6 * Math.cos(angle), radius * .45, depth * .36, radius * .59,
        sunward && side < 0 ? tips : tint, angle, -.13, side * .18);
    }
  }
}

function streetscape(k, parcel) {
  for (const x of STREETS.vertical)
    for (const z of STREETS.horizontal) {
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const u = x + i * 36,
            v = z + j * 36;
          lantern(k, u, v);
          if (i === -1 && j === -1) {
            k.box(u, 23, v, 30, 6, 2, iron);
            k.box(u, 16, v, 2, 6, 30, iron);
            k.sign(u, 23, v + 1.1, 29, 5.6, z < 800 ? "WILLOW AVE" : "PARK ST", "#286257", cream);
            k.sign(
              u + 1.1,
              16,
              v,
              29,
              5.6,
              x < 1100 ? "CREEK RD" : "GARDEN RD",
              "#286257",
              cream,
              Math.PI / 2,
            );
          }
        }
    }
  // The inner curb stripe carries lanterns, the outer verge benches, postboxes
  // and flowers. Leave an open strip at +/-44 for the pedestrian planner.
  for (const east of [true, false]) {
    const streets = east ? STREETS.horizontal : STREETS.vertical;
    const cross = east ? STREETS.vertical : STREETS.horizontal;
    for (const street of streets)
      for (const side of [-1, 1]) {
        for (let i = 0; i < (east ? 15 : 12); i++) {
          const t = (east ? 126 : 46) + i * 150 + (side > 0 ? 51 : 0);
          if (cross.some((c) => Math.abs(c - t) < 106)) continue;
          const curb = street + side * 35;
          lantern(k, east ? t : curb, east ? curb : t);
          const p = street + side * 63;
          const u = east ? t + 31 : p,
            v = east ? p : t + 31;
          parcel(u, v, east ? 35 : 14, east ? 14 : 35, (x, z) => {
            if (i % 3 === 0) {
              bench(k, x, z, (side > 0 ? Math.PI : 0) + (east ? 0 : Math.PI / 2));
            } else if (i % 3 === 1) {
              flowerBox(k, x, z, !east, side > 0 ? rose : honey);
            } else {
              k.cylinder(x, 2, z, 4.3, 4.3, 4, iron, 10);
              k.cylinder(x, 8.4, z, 3.8, 3.8, 10, "#b63e34", 10);
              k.cylinder(x, 14, z, 4.8, 4.8, 1.8, "#c74936", 10);
              k.ball(x, 15, z, 4, 1.5, 4, "#c74936");
              k.box(x, 11, z + 3.67, 4.6, 1.4, 0.6, iron);
              k.box(x, 7.5, z + 3.8, 3.6, 3.2, 0.32, cream);
            }
          });
        }
      }
  }
}

// Follow the real Café stop. The path up to the fountain and both travel
// lanes stay clear, even if an imported town has a different street frontage.
function parkStreet(k, parcel) {
  const { x, y: z } = BUS_STOPS.find(stop => stop.side === "north").curb;
  // The boarding strip is worn through beside the door, not at every stop.
  k.shade(x, z + 1, 21, 10, 0.22, 1.05);
  for (let i = 0; i < 25; i++) {
    const a = i * 2.4, radius = Math.sqrt(i);
    const u = x + 2.95 * radius * Math.cos(a), v = z + 1.35 * radius * Math.sin(a);
    k.ball(u, 1, v, 6.5 - radius, 0.064 + i * 0.002, 3.7 - radius * 0.57,
      i % 5 ? "#aca08c" : "#b7ad98");
  }
  // Glazed, bent-metal shelter, with a ribbed copper roof and a lit timetable.
  parcel(x - 45, z - 25, 66, 30, (u, v) => {
    const pine = "#1a3935", copper = "#487c73";
    k.box(u, 0.57, v, 66, 1.14, 30, "#b3a68e");
    for (let i = -3; i <= 3; i++) k.box(u + i * 9, 1.15, v, 8.6, 0.28, 28, stone);
    k.box(u, 12.8, v - 11, 57, 22, 1.2, "#678285");
    for (const dx of [-28, -11, 8, 28]) {
      k.box(u + dx, 15, v - 11, 2, 30, 2, pine);
      k.box(u + dx, 4.4, v - 11, 3, 6, 3, iron);
    }
    for (const h of [5, 22]) k.box(u, h, v - 10.3, 55, 1.2, 1, pine);
    for (const side of [-1, 1]) {
      const edge = u + 28 * side;
      k.box(edge, 15, v + 10, 2.1, 30, 2.1, pine);
      k.box(edge, 4.2, v + 10, 3.2, 6, 3.2, iron);
      k.box(edge, 6.9, v + 10, 3.4, 0.85, 3.4, brass);
      k.beam(edge, 19, v + 10, edge, 28, v + 1, 1.25, pine);
      k.box(edge, 9, v, 1.4, 1.4, 20, pine);
      k.box(u, 30, v + side * 9, 64, 1.8, 10.5, copper, 0, side * 0.36);
      for (let i = -3; i <= 3; i++)
        k.box(u + 10 * i, 31, v + side * 9, 0.9, 1, 10.8, pine, 0, side * 0.36);
    }
    k.box(u, 31.7, v, 64, 1.8, 9, "#759694");
    for (let i = -3; i <= 3; i++) k.box(u + 10 * i, 32.6, v, 0.85, 1, 9, pine);
    k.box(u, 28, v + 14, 64, 2.7, 1.4, pine);
    k.box(u, 28.9, v + 14.6, 64, 0.54, 0.5, brass);
    k.box(u, 27, v + 15, 43, 9, 1.6, pine);
    k.sign(u, 27, v + 15.9, 42, 8.5, "PARK STREET", pine, cream, 0, true);
    k.box(u + 17, 14.5, v - 9, 13, 14, 1, cream);
    k.box(u + 17, 20, v - 8.4, 12, 2.3, 0.4, rose);
    for (let i = 0; i < 5; i++) {
      k.box(u + 13, 17 - i * 1.8, v - 8.3, 1.5, 0.85, 0.3, copper);
      k.box(u + 18, 17 - i * 1.8, v - 8.3, i % 2 ? 7 : 5, 0.52, 0.3, iron);
    }
    k.glass(u + 16, 25, v - 7, 15, 1.6, 3, "#fff0ba");
    bench(k, u - 9, v - 4);
    k.shade(u - 8, v - 3, 21, 10, 0.4, 1.34);
  });
  parcel(x + 32, z - 21, 37, 17, (u, v) => {
    k.box(u, 0.5, v, 37, 1, 17, "#ad9f87");
    for (const dx of [-15, 15]) {
      k.box(u + dx, 5, v - 2, 1.3, 10, 1.3, iron);
      k.box(u + dx, 1.5, v - 2, 3, 1.1, 3, iron);
    }
    k.box(u, 9.8, v - 2, 31, 1.3, 1.4, iron);
    k.at(u, 1, v + 0.5, Math.PI * 0.48, 1.07);
    bicycle(k, rose, 1.4);
    k.resetOrigin();
  });
}

function wharf(k, x, z, side, color) {
  // Planks step out from the bank. The rowboat is moored parallel to the pier.
  for (let i = 0; i < 13; i++) k.box(x - side * (i * 5 - 5), 4, z, 4.8, 2, 19, wood);
  for (const dx of [8, 31, 53])
    for (const dz of [-8, 8]) {
      k.cylinder(x - side * dx, 4, z + dz, 1.5, 1.5, 8, timber, 8);
      k.cylinder(x - side * dx, 8.1, z + dz, 1.7, 1.7, 1, stone, 8);
    }
  const u = x - side * 34,
    v = z + 19;
  k.ball(u, 1.5, v, 22, 4.6, 7.6, color);
  k.ball(u, 3.5, v, 22, 2.8, 7.8, cream);
  k.ball(u, 4.7, v, 19.2, 2, 6, timber);
  for (const dx of [-7, 6]) k.box(u + dx, 6.7, v, 3, 0.9, 12, "#e2b773");
  k.beam(u - 9, 7.5, v + 1, u + 5, 1, v + 14, 1.2, wood);
  k.beam(u - 9, 7.5, v - 1, u + 5, 1, v - 14, 1.2, wood);
  k.beam(u + side * 16, 5, v - 2, x - side * 8, 6.5, z + 8, 0.7, timber);
}

function riverside(k) {
  wharf(k, 78, 160, 1, rose);
  wharf(k, -88, 704, -1, honey);
  wharf(k, 80, 1224, 1, sage);
  for (let i = 0; i < 58; i++) {
    const side = i % 2 ? 1 : -1;
    const x = -6 + side * 68,
      z = i * 36 - 250;
    if ([...STREETS.horizontal, 160, 704, 1224].some((t) => Math.abs(t - z) < 68)) continue;
    for (let j = 0; j < 6; j++) {
      const u = x + noise(i, j, 12) * 6,
        v = z + noise(i, j, 13) * 14;
      k.cylinder(u, 5, v, 0, 1.6, 10 + noise(i, j) * 8, j % 2 ? "#869340" : "#a2ac48", 5, j, 0.37);
    }
    for (let j = 0; j < 4; j++) {
      const u = x - side * (11 + noise(i, j) * 12),
        v = z + noise(j, i, 9) * 14;
      k.cylinder(u, 0.55, v, 2.7, 2.7, 0.34, "#6d974c", 8);
      if (j === 0) k.ball(u, 1.2, v, 1.6, 1.3, 1.6, "#f2b4b2");
    }
  }
}

function pavilion(k, x, z) {
  k.cylinder(x, 1, z, 50, 50, 2, "#ceb994", 8, Math.PI / 8);
  k.cylinder(x, 2.5, z, 40, 40, 2, stone, 8, Math.PI / 8);
  k.cylinder(x, 4.5, z, 36, 36, 2.3, "#cc915e", 8, Math.PI / 8);
  for (let i = 0; i < 8; i++) {
    const angle = (TAU / 8) * (i + 0.5);
    const u = x + 34 * Math.sin(angle),
      v = z + 34 * Math.cos(angle);
    k.box(u, 19, v, 2.4, 30, 2.4, cream, angle);
    k.box(u, 9.5, v, 4, 12, 4, cream, angle);
    k.beam(x, 65, z, x + 43 * Math.sin(angle), 35, z + 43 * Math.cos(angle), 1.2, "#347168");
    if (i % 2) shrubs(k, x + 44 * Math.sin(angle), z + 44 * Math.cos(angle), i === 3 ? rose : "#d88fd5");
    for (const side of [-1, 1]) {
      const a = angle + side * 0.52;
      k.beam(u, 25, v, x + 31 * Math.sin(a), 32, z + 31 * Math.cos(a), 1.6, cream);
    }
    if (i !== 0 && i !== 2) {
      const a = angle - Math.PI / 8;
      for (const h of [8, 14])
        k.box(x + 31.5 * Math.sin(a), h, z + 31.5 * Math.cos(a), 26, 1.5, 1.5, cream, a);
    }
  }
  k.cylinder(x, 33, z, 40, 40, 3, cream, 8, Math.PI / 8);
  k.cylinder(x, 38, z, 29.5, 44, 8, "#327069", 8, Math.PI / 8);
  k.cylinder(x, 51, z, 7.5, 30, 19, "#59968c", 8, Math.PI / 8);
  k.cylinder(x, 62, z, 2, 8, 6, "#356462", 8, Math.PI / 8);
  k.ball(x, 66, z, 2.4, 3.1, 2.4, brass);
  k.glass(x, 31, z, 5, 6, 5, "#fff0ba");
  k.shade(x, z, 42, 42, 0.3, 5.7);
}

function pond(k, x, z) {
  // Intersecting, shallow lobes give the shore an irregular outline.
  for (const [dx, dz, r] of [
    [-16, -7, 39],
    [10, 10, 39],
    [37, -8, 24],
  ]) {
    const u = x + dx,
      v = z + dz;
    k.cylinder(u, 0.2, v, r + 4, r + 4, 0.4, "#c9b781", 24);
    k.cylinder(u, 0.51 + 0.002 * dx, v, r, r, 0.32, "#4aaba6", 24);
    k.cylinder(u, 0.74 + 0.002 * dx, v, r - 6, r - 6, 0.24, "#419eaa", 24);
    for (let i = 0; i < 25; i++) {
      const a = (i / 25) * TAU,
        radius = r + 3 * noise(x, i);
      const px = u + radius * Math.cos(a),
        pz = v + radius * Math.sin(a);
      if (
        Math.hypot(px - x + 16, pz - z + 7) < 38 ||
        Math.hypot(px - x - 10, pz - z - 10) < 38 ||
        Math.hypot(px - x - 37, pz - z + 8) < 23
      )
        continue;
      if (i % 6 === 2) {
        for (let j = 0; j < 4; j++) {
          k.cylinder(px + j * 1.4, 4, pz, 0, 2, 13, "#7c9438", 5, j, 0.31);
        }
      } else if (i % 4 !== 0) {
        k.ball(px, 1, pz, 7, 3.5 + noise(i, x) * 3, 6, i % 3 ? "#ada989" : "#838e7e");
      }
    }
    for (let i = 0; i < 4; i++) {
      k.box(u - 8 + noise(dx, i) * 16, 1, v - 12 + i * 6, 6 + i * 2, 0.1, 0.82, spray);
      const px = u + 9 + noise(i, dx) * 12,
        pz = v + noise(i, dz) * 11;
      k.cylinder(px, 1, pz, 3.5, 3.5, 0.4, "#86af43", 8);
      if (i === 0) k.ball(px, 2, pz, 2.2, 2, 2.2, "#f7a89b");
    }
  }
  tree(k, x - 51, z - 39, 24, 1);
  bench(k, x + 31, z - 46);
  for (const [dx, dz, color] of [
    [-58, -25, cream],
    [-51, 23, honey],
    [56, 21, "#f08272"],
    [42, 45, rose],
    [-22, 44, "#d88fd5"],
  ])
    shrubs(k, x + dx, z + dz, color);
}

function terrace(k, x, z) {
  k.box(x, 0.25, z, 112, 0.5, 128, "#d5c19f");
  if (x > W / 2) {
    // A shaded court and trellis across the café's delivery lane.
    for (const side of [-1, 1]) {
      k.box(x, 1.5, z + side * 42, 94, 3, 28, timber);
      k.box(x, 3.1, z + side * 42, 90, 1, 25, "#6e7950");
      for (const dx of [-39, 39]) {
        for (const dz of [31, 53])
          k.box(x + dx, 15, z + dz * side, 2.2, 30, 2.2, timber);
        k.box(x + dx, 30, z + side * 42, 4, 2, 36, timber);
      }
      for (const dz of [31, 53]) k.box(x, 30.8, z + side * dz, 86, 2.2, 2.3, timber);
      for (let i = -6; i <= 6; i++) {
        k.box(x + 7 * i, 32, z + side * 42, 2.6, 1.8, 34, wood);
        if (i > -2 && i < 3) continue;
        const v = z + side * (49 - 9 * noise(x, i));
        k.ball(x + 7 * i, 33, v, 8, 4, 13, i % 3 ? "#476841" : "#698343");
        k.ball(x + 7 * i, 34, v + side * 11, 3, 3, 4, i % 3 ? "#bd8ca8" : cream);
      }
      for (const dx of [-26, 0, 26]) shrubs(k, x + dx, z + side * 42, side > 0 ? cream : rose);
      bench(k, x + side * 18, z + side * 22, side > 0 ? Math.PI : 0);
      lantern(k, x - side * 47, z + side * 25);
    }
    return;
  }
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const u = x + 25 * i,
        v = z + 29 * j;
      k.cylinder(u, 4, v, 1.5, 3, 8, iron, 6);
      k.cylinder(u, 8, v, 9, 9, 1.5, cream);
      k.cylinder(u, 16, v, 0.8, 0.8, 19, wood);
      for (const side of [-1, 1]) {
        k.box(u + 13 * side, 3, v, 4, 5, 6, iron);
        k.box(u + 13 * side, 5, v, 7, 1.4, 7, wood);
        k.box(u + 16 * side, 8, v, 1.2, 6, 7, wood);
      }
      k.cylinder(u, 24, v, 0, 18, 8, i === j ? rose : "#eab044", 8);
      k.cylinder(u, 25, v, 0, 12, 6, cream, 8);
      k.ball(u, 29, v, 1.4, 1.7, 1.4, wood);
      k.shade(u, v, 19, 19, 0.25, 0.6);
      flowerBox(k, x + i * 50, v, true, rose);
      lantern(k, x + i * 51, z + j * 55);
    }
}

function court(k, x, z) {
  const worn = z > STREETS.horizontal[1];
  const stripe = worn ? "#cec4ac" : cream;
  k.box(x, 0.4, z, 151, 0.8, 94, worn ? "#857f62" : "#537d66");
  k.box(x, 0.86, z, 128, 0.2, 63, worn ? "#848c80" : "#578394");
  for (const i of [-1, 1]) {
    for (const offset of [31, 23]) k.box(x, 1, z + i * offset, 128, 0.1, 1, stripe);
    k.box(x + i * 64, 1, z, 1, 0.1, 63, stripe);
    k.box(x + i * 36, 1, z, 1, 0.1, 46, stripe);
    k.box(x, 4.6, z + i * 33, 1.2, 9, 1.2, iron);
    for (const dz of [-40, 0, 40]) k.box(x + i * 74, 9, z + dz, 1.3, 18, 1.3, iron);
    for (const h of [4, 11, 17]) k.box(x + i * 74, h, z, 1, 0.8, 80, iron);
  }
  k.box(x, 1, z, 73, 0.1, 1, stripe);
  if (worn) {
    // Scuffs at the service line and an unpainted brace at the east end.
    for (let j = 0; j < 34; j++) {
      const u = x + (j % 2 ? 1 : -1) * (54 + noise(j, z) * 11);
      const v = z + 32 * (noise(j, x) - 0.5);
      k.box(u, 1.08 + j * 0.001, v, 2 + noise(j, v) * 6, 0.04, 1.5,
        j % 3 ? "#9a9981" : "#777d69", noise(j, u) - 0.5);
    }
    for (const offset of [2, 37]) k.box(x + 75, 9, z + offset, 1.6, 18, 1.8, "#a9825b");
    k.beam(x + 76, 3, z + 2, x + 76, 16, z + 37, 1.4, "#b5a182");
  }
  for (let i = -30; i <= 30; i += 3) k.box(x, 4, z + i, 0.52, 6, 0.52, iron);
  for (const h of [2.5, 5]) k.box(x, h, z, 0.6, 0.6, 66, iron);
  k.box(x, 7, z, 1.2, 1, 66, cream);
  k.ball(x - 57, 2, z + 22, 1, 1, 1, "#ede864");
}

function orchard(k, x, z) {
  const age = noise(x, z);
  for (const row of [-1, 1]) {
    for (const col of [-1, 0, 1]) {
      const u = x + 31 * col, v = z + 22 * row;
      const r = 9 + age * 4 + noise(u, v) * 5;
      tree(k, u, v, r, row > 0 ? 1 : 2);
      for (let i = 0; i < 5; i++) {
        const a = 0.8 * i - 1.2;
        k.ball(u + Math.sin(a) * 0.9 * r, r * (1.4 + noise(u, v, i) * 0.55),
          v + Math.cos(a) * 0.9 * r, 1.5, 1.8, 1.5, i % 3 ? "#b44b37" : honey);
      }
    }
  }
  for (const side of [-1, 1]) {
    for (const dx of [-40, 0, 40]) k.box(x + dx, 5, z + 43 * side, 2.5, 10, 2.5, timber);
    for (const y of [3, 8]) k.box(x, y, z + 43 * side, 81, 1.3, 1.3, wood);
  }
}

function garden(k, x, z) {
  k.box(x, 0.25, z, 126, 0.5, 88, "#c7b584");
  for (let i = -2; i <= 2; i++) {
    const u = x + i * 24;
    k.box(u, 1.4, z, 17, 2.8, 72, wood);
    k.box(u, 2.8, z, 14, 1, 69, "#77513d");
    for (let j = 0; j < 8; j++) {
      const v = z - 29 + j * 8.3;
      k.ball(u + 3, 4, v, 4, 4.3, 4.7, "#5c8838");
      k.ball(u - 3, 4, v, 4.8, 4.9, 4.7, i % 2 ? "#83ad4c" : "#598b40");
      if (i % 2 === 0) k.ball(u + (j % 2) * 6 - 3, 8, v, 3, 2.9, 3, i ? "#ec8835" : cream);
    }
  }
  for (const side of [-1, 1]) {
    for (let i = -3; i <= 3; i++) k.box(x + 20 * i, 5, z + side * 42, 2.5, 10, 2.5, timber);
    for (const h of [4, 8]) k.box(x, h, z + side * 42, 122, 1.6, 1.5, wood);
  }
}

function playPark(k, x, z) {
  k.box(x, 0.3, z, 112, 0.6, 108, "#e0c588");
  k.box(x, 0.72, z, 110, 0.4, 105, "#b88853");
  k.box(x, 0.9, z, 105, 0.4, 100, "#e0c588");
  for (let i = 0; i < 28; i++) {
    k.box(
      x + noise(x, i) * 100 - 50,
      1.12,
      z + noise(z, i) * 98 - 49,
      2.4,
      0.1,
      1,
      i % 2 ? "#cbac72" : "#f8e0a3",
      i,
    );
  }
  for (const side of [-1, 1]) {
    for (const m of [-1, 1]) {
      shrubs(k, x + side * 44, z + m * 43, m === 1 ? rose : cream);
      shrubs(k, x + side * 45, z + m * 31);
    }
  }
  for (let i = -4; i <= 4; i++) k.box(x + i * 13, 6, z - 52, 3.3, 12, 3.3, cream);
  for (const h of [5, 9]) k.box(x, h, z - 52, 104, 2, 1.8, cream);
  k.box(x - 20, 12, z - 12, 48, 2, 39, wood);
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      k.box(x - 20 + 22 * i, 15, z - 12 + j * 17, 2.8, 30, 2.8, "#457d78");
    }
  k.cylinder(x - 20, 36, z - 12, 1, 36, 15, rose, 4, Math.PI / 4);
  for (const dx of [-28, -12]) k.box(x + dx, 7, z + 20, 2, 2.4, 32, honey, 0, 0.43);
  k.box(x - 20, 6, z + 20, 15, 1.5, 32, honey, 0, 0.43);
  for (const dx of [-38, -2]) k.box(x + dx, 16, z + 5, 14, 8, 2, "#449f94");
  for (let i = 0; i < 4; i++) k.box(x + 1.8, 4 + i * 3, z - 13, 2, 1.8, 13, honey);
  for (const dz of [-26, 0]) {
    for (const dx of [10, 41]) k.beam(x + dx, 0, z + dz, x + 26, 27, z + dz, 2, wood);
  }
  k.box(x + 26, 27, z - 13, 2, 2, 36, timber);
  for (const dz of [-18, -8]) k.box(x + 26, 16, z + dz, 0.6, 22, 0.6, iron);
  k.box(x + 26, 6, z - 13, 6, 1.8, 13, rose);
  bench(k, x + 20, z + 45, Math.PI);
}

function gardens(k, parcel, ponds) {
  // Curated views around the original neighborhood, checked against the actual
  // loaded layout so that a new lot or rerouted path always takes precedence.
  const group = (draw, w, d, sites) => {
    for (const [x, z, ...trails] of sites)
      parcel(x, z, w, d, () => {
        draw(k, x, z);
        if (draw === pond) ponds.push({ x, z });
        for (const route of trails) parcel.trail(...route);
      });
  };
  group(pond, 152, 128, [
    [
      907,
      782,
      [
        [960, 707],
        [960, 724],
        [931, 745],
        [902, 720],
        [856, 720],
        [835, 742],
        [813, 742],
      ],
      [
        [950, 731],
        [984, 752],
        [990, 780],
        [980, 823],
        [943, 854],
        [941, 877],
      ],
    ],
    [
      210,
      606,
      [
        [237, 524],
        [237, 561],
        [267, 572],
        [291, 613],
      ],
    ],
    [2110, 711],
    [878, 1520],
    [
      1540,
      1100,
      [
        [1453, 1040],
        [1540, 1040],
        [1552, 984],
      ],
    ],
  ]);
  group(pavilion, 102, 102, [
    [
      1251,
      789,
      [
        [1214, 709],
        [1214, 723],
        [1251, 753],
      ],
      [
        [1251, 831],
        [1251, 877],
      ],
      [
        [1291, 790],
        [1307, 790],
        [1324, 772],
        [1347, 772],
      ],
    ],
  ]);
  group(orchard, 102, 102, [
    [
      588,
      788,
      [
        [588, 830],
        [588, 848],
        [566, 877],
      ],
      [
        [632, 788],
        [707, 789],
      ],
    ],
    [
      1265,
      1299,
      [
        [1304, 1299],
        [1348, 1299],
      ],
    ],
  ]);
  group(pavilion, 102, 102, [[2060, 234]]);
  group(terrace, 112, 128, [
    [
      883,
      1085,
      [
        [883, 1022],
        [883, 984],
      ],
      [
        [883, 1148],
        [883, 1168],
        [906, 1193],
        [1080, 1193],
      ],
    ],
    [
      1280,
      1085,
      [
        [1280, 1022],
        [1280, 984],
      ],
      [
        [1226, 1085],
        [1210, 1085],
      ],
    ],
  ]);
  group(court, 154, 96, [
    [
      1259,
      305,
      [
        [1234, 350],
        [1234, 376],
        [1194, 415],
      ],
    ],
    // A shade orchard replaces the second court by the east office.
  ]);
  group(orchard, 102, 102, [
    [
      1540,
      646,
      [
        [1512, 690],
        [1490, 709],
        [1453, 709],
      ],
    ],
  ]);
  group(court, 154, 96, [
    [
      576,
      1335,
      [
        [599, 1290],
        [599, 1261],
        [624, 1234],
        [707, 1234],
      ],
    ],
  ]);
  group(playPark, 114, 111, [
    [
      888,
      304,
      [
        [888, 356],
        [888, 386],
        [863, 415],
      ],
    ],
    [
      609,
      1108,
      [
        [663, 1122],
        [707, 1122],
      ],
    ],
    [2080, 1165],
  ]);
  group(garden, 126, 88, [
    [621, 617],
    [2053, 125],
    [2190, 125],
    [2053, 230],
    [2188, 230],
    [881, 1270],
    [1607, 1340],
    [1746, 1340],
    [192, 1368],
    [331, 1368],
  ]);
}

function yards(k, buildings, parcel) {
  for (const b of buildings) {
    if (["graveyard", "square", "restaurant"].includes(b.type)) continue;
    const { x, y: z } = toPixels(b),
      [w, d] = roomSize(b);
    for (const side of [-1, 1]) {
      const front = z + d / 2 + 29 + (b.type === "home" ? 10 * noise(x, z, 31) : 0);
      const center = x + side * (w / 2 - 22);
      const bloom = side === -1 ? rose : noise(x, z) > 0.5 ? "#c588d3" : honey;
      parcel(center, front, 47, 18, (u, v) => {
        if (b.type === "home") {
          for (const h of [4, 8]) k.box(u, h, v + 6, 47, 1.4, 1.3, cream);
          for (let i = -4; i <= 4; i++) k.box(u + i * 5.5, 5, v + 6, 2.1, 10.4, 1.8, cream);
          k.box(u - side * 22, 7, v + 6, 2.5, 14, 2.5, timber);
          k.box(u - side * 22, 15.4, v + 6, 5, 4.2, 7, rose);
          k.box(u - side * 22, 16.1, v + 9.6, 4.2, 0.9, 0.38, iron);
          shrubs(k, u + side * 11, v - 2, bloom);
        } else {
          shrubs(k, u + 10, v, bloom);
          shrubs(k, u - 10, v, cream);
        }
      });
      if (b.type === "home") {
        parcel(x + side * (w / 2 + 17), z + 8, 8, d + 20, (u, v) => {
          for (const i of [-2, -1, 0, 1, 2]) k.box(u, 5, v + i * 25, 2, 10, 2, cream);
          for (const h of [4, 8]) k.box(u, h, v, 1.4, 1.4, 101, cream);
        });
      }
    }
  }
}

function greenery(k, buildings, parcel) {
  const trees = [];
  function plant(x, z, r, species, far = false) {
    // Keep trunks clear of water, paths and buildings. Allow leaves to reach over grass borders.
    if (x + r * 0.65 > -92 && x - r * 0.65 < 85) return;
    if (!parcel(x, z, 1.46 * r, 1.46 * r)) return;
    if (trees.some((t) => (x - t.x) ** 2 + (z - t.z) ** 2 < ((r + t.r) * 0.86) ** 2)) return;
    trees.push({ x, z, r });
    tree(k, x, z, r, species, far);
    if (!far && noise(x, z, 17) < 0.57) {
      const i = Math.floor(noise(x, z, 18) * 7);
      const u = x + Math.sin(i) * r * 0.64,
        v = z + Math.cos(i) * r * 0.64;
      if (parcel(u, v, 20, 14)) shrubs(k, u, v, [rose, cream, "#dc8fc6", honey][i]);
    }
  }
  // Paired ornamentals at landmarks and a sheltered woodland edge behind the homes.
  for (const b of buildings) {
    const { x, y: z } = toPixels(b);
    const [w, d] = roomSize(b);
    for (const i of [-1, 1]) {
      if (b.type === "square") {
        for (const j of [102, 175]) plant(x + i * 88, z + j, 19, j < 110 ? 4 : 1);
        plant(x + i * 64, z - 91, 25, 0);
        plant(x + i * 184, z - 50, 23, 5);
        plant(x + i * 169, z + 34, 18, 1);
        for (const j of [-1, 1]) {
          parcel(x + i * 114, z + j * 75, 44, 18, (u, v) => {
            shrubs(k, u + 11, v, j > 0 ? honey : rose);
            shrubs(k, u - 11, v, j > 0 ? cream : "#c57fce");
          });
        }
      } else {
        plant(x + i * (w / 2 + 32), z - d * 0.29, 23, b.type === "church" ? 4 : b.type === "home" ? 2 : 6);
      }
    }
  }
  // Avenue trees were planted a block at a time. Leave newer rows sparse.
  function avenueRadius(x, z, i) {
    const age = noise(Math.floor(x / 350), Math.floor(z / 310), i);
    return 9 + 9 * age + 5 * noise(x, z, i);
  }
  for (const x of STREETS.vertical) {
    for (let z = 70; z < H; z += 58)
      for (const i of [-1, 1]) plant(x + i * 71, z + 15 * i, avenueRadius(x, z, i), i + 1);
  }
  for (const z of STREETS.horizontal) {
    for (let x = 135; x < W; x += 59)
      for (const i of [-1, 1]) plant(x + 17 * i, z + i * 71, avenueRadius(x, z, i), i === 1 ? 1 : 0);
  }
  // Distinct clusters around a few seed trees create glades. Beyond town, use
  // larger and simpler canopies to form a forest at the edge of the camera.
  for (let i = 1; i < 770; i++) {
    const x = noise(i, 1) * (W + 1340) - 670,
      z = noise(i, 2) * (H + 1340) - 670;
    const far = x < -100 || x > W + 65 || z < -65 || z > H + 65;
    const kind = noise(i, 3),
      species = kind < (far ? 0.49 : 0.3) ? 6 + (i % 2) : kind > 0.9 && !far ? 4 + (i % 2) : i % 4;
    for (let n = 0; n < (far ? 6 : 4); n++) {
      const a = noise(i, n, 11) * TAU;
      const offset = (far ? 52 : 35) * Math.sqrt(n);
      const r = far ? 21 + 17 * noise(i, n, 10) : 13 + 19 * noise(i, n, 10);
      plant(x + offset * Math.cos(a), z + offset * Math.sin(a), r, n === 3 ? i % 3 : species, far);
    }
  }
  // Spots of ground cover and wildflowers break up the lawns at close range.
  for (let i = 0; i < 720; i++) {
    const x = 93 + noise(i, 741) * (W - 93),
      z = noise(i, 228) * H;
    if (!parcel(x, z, 24, 22)) continue;
    if (i % 3 === 0) shrubs(k, x, z, [rose, "#daa3d6", cream, honey][i % 4]);
    else
      for (let j = 0; j < 6; j++) {
        const u = x + noise(i, j, 5) * 18 - 9,
          v = z + noise(i, j, 7) * 12 - 6;
        k.cylinder(u, 1.2, v, 0, 2, 4 + noise(i, j) * 3, j % 2 ? "#789139" : "#6c923f", 5, j, 0.44);
        if (j % 3 === 0) k.ball(u, 3, v, 1.6, 1.3, 1.5, i % 2 ? cream : "#fbcb36");
      }
  }
}

export function buildLandscape(kit, buildings, paths) {
  const parcel = makeParcels(kit, buildings, paths);
  parkStreet(kit, parcel);
  for (const b of buildings) {
    const { x, y: z } = toPixels(b);
    if (b.type === "square") plaza(kit, x, z, parcel);
    if (b.type === "graveyard") cemetery(kit, x, z);
  }
  const ponds = [];
  gardens(kit, parcel, ponds);
  yards(kit, buildings, parcel);
  streetscape(kit, parcel);
  riverside(kit);
  greenery(kit, buildings, parcel);
  return ponds;
}
