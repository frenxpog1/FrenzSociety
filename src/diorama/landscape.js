import { footballPitch } from "./football.js";
import { barangayPlaza } from "./barangay.js";
import { sites } from "./neighbors.js";
import { livedIn } from "./lived-in.js";
import { halfCourt } from "./court.js";
import { clearings, limits } from "./country-roads.js";
import { kitchenGarden as garden, orchardFloor } from "./farmstead.js";
import { churchyard } from "./churchyard.js";
import { orchardExchange, botanicalGarden, landmark } from "./districts.js";
import { shopfronts } from "./market.js";
import { quay } from "./quay.js";
import { publicWalks } from "../lanes.js";
import { paveLanes } from "./lanes.js";
import { neighborhoods } from "./neighborhoods.js";
import { WORLD, roomSize } from "../spaces.js";
import { STREETS, buildingBounds, intersects, toPixels } from "../layout.js";
import { BUS_STOPS } from "../transit.js";
import { bicycle } from "./vehicles.js";
import { bough, roots, whorl, spray as leafSpray, weepingWillow } from "./foliage.js";
import { millLot } from "../fishing.js";
import { millPark } from "./mill.js";
import { onWaterfront } from "./waterfront.js";
import { parkCottages } from "./cottages.js";
import { swanNeckLamp, shelter } from "./stop.js";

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
  const [west,east] = limits(true);
  for (const x of STREETS.vertical) plots.push(rect(x, H/2, STREETS.pavement, H));
  for (const z of STREETS.horizontal) plots.push(rect((west+east)/2,z,east-west,STREETS.pavement));
  plots.push(...clearings());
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
  parcel.trail = (...waypoints) => {
    // Cut the corners of each path twice while keeping its ends on the
    // doorstep or kerb. Short segments need less rounding than long ones.
    let points = waypoints;
    for (let pass = 0; pass < 2; pass++) {
      const rounded = [points[0]];
      for (let i = 1; i < points.length - 1; i++) {
        const [x, z] = points[i];
        for (const [u, v] of [points[i - 1], points[i + 1]]) {
          const t = Math.min(.29, 13 / Math.max(1, Math.hypot(u - x, v - z)));
          rounded.push([x + (u - x) * t, z + (v - z) * t]);
        }
      }
      rounded.push(points.at(-1));
      points = rounded;
    }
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
      k.box(x - dx / 2, 0.09, z - dz / 2, 15, 0.1, len + 3, "#b59e76", angle);
      k.box(x - dx / 2, 0.19, z - dz / 2, 12.7, 0.1, len + 3, "#d6bb8e", angle);
      for (let i = 0; i + .45 < len / 9; i++) {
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
  // Low sprays, with the flowers borne at the tips, in uneven drifts.
  const angle = noise(x, z) * TAU;
  k.shade(x, z, 16, 12, .25, .85);
  for (let i = 0; i < 5; i++) {
    const a = angle + i * 2.4, r = Math.sqrt(i) * 3.4;
    const u = x + 1.1 * r * Math.sin(a), v = z + r * .72 * Math.cos(a);
    const h = 4.5 + noise(u, v, 3) * 3;
    k.model(bough, u, h * .52, v, 6.8, h, 5.6, i % 2 ? "#45724c" : "#5d8646", a);
    k.model(leafSpray, u, h * 1.08, v, 5, h * .49, 6.7, i % 2 ? "#799c50" : "#8fae57", a + .6);
    if (!bloom || i === 3) continue;
    for (let j = 0; j < 3; j++) {
      k.model(bough, u + Math.sin(j * 2.1) * 1.7, h * 1.35 + noise(x, i, j) * 1.6, v + Math.cos(j * 2.1) * 1.7,
        1.8, 1.4, 1.65, (i + j) % 5 ? bloom : cream, j);
    }
  }
}

// A cast heron with a folded neck, a bronze beak and fanned flight feathers.
// The patina picks up the same green as the old copper roofs.
function heron(k, x, z) {
  const dark = "#284e49", green = "#437e71", blue = "#599b87", gilt = "#e5ab57";
  k.at(x, 30, z, .23);
  k.cylinder(0, 1.5, 0, 3.5, 5, 3, dark);
  for (const side of [-1, 1]) {
    k.beam(side * 1.3, 2, 0, side * 1.3, 10, -1.8, 1.1, gilt);
    k.beam(side * 1.3, 10, -1.8, side * 1.3, 14, .6, 1.2, gilt);
    k.beam(0, 14, 0, side * 6, 21, 1, 3.1, green);
    k.beam(side * 6, 21, 1, side * 13, 24, -2, 2.3, green);
    for (let j = 0; j < 6; j++) {
      const u = side * (4.3 + j * 1.43), h = 18 + j * .97;
      k.beam(u, h, 0, u + side * (2 + j), h - 4 + j * 1.45, -7 + j * .7, 1.95,
        j < 2 ? dark : j < 5 ? green : blue);
    }
  }
  k.ball(0, 14, 0, 3.7, 3.8, 7, green);
  k.beam(0, 14, -3, 0, 10, -11, 2.9, dark);
  k.beam(0, 14, 4, 0, 19, 7, 3.3, blue);
  k.beam(0, 19, 7, 0, 23, 4, 2.6, blue);
  k.beam(0, 23, 4, 0, 28, 6, 2.6, green);
  k.ball(0, 28.5, 7, 2, 2.4, 3.4, blue);
  k.beam(0, 29, 6, 0, 28, 1, 1.1, dark);
  k.cylinder(0, 28.2, 13, 0, 1.45, 9, gilt, 6, 0, Math.PI / 2);
  for (const s of [-1, 1]) k.ball(s * 1.7, 29, 8, .55, .55, .55, gilt);
  k.resetOrigin();
}

function fountain(k, x, z) {
  const tier = (y, r, base, height, color) => k.cylinder(x, y, z, r, base, height, color, 24);
  tier(1.8, 28, 28, 1.6, "#af987c");
  tier(3.3, 25, 25, 2, stone);
  tier(5, 23, 23, 2, "#af987c");
  tier(6.6, 24, 24, 2, cream);
  tier(7.6, 21.5, 21.5, 0.8, aqua);
  k.poolOfLight(x, z, 51, 51, 8.2, "#62ede2");
  tier(9, 6, 8, 3, stone);
  tier(13, 3.6, 4.8, 6, "#31685f");
  tier(17.3, 13, 3.9, 4, "#418376");
  tier(19.8, 13, 13, 1.8, brass);
  tier(20.6, 11.8, 11.8, 0.8, aqua);
  tier(24, 2.25, 3, 7, "#336a60");
  tier(28, 6.7, 2, 2.8, cream);
  tier(29.6, 6, 6, 0.7, aqua);
  heron(k, x, z);
  k.halo(x, 31, z, 51, "#ffb16b");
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

function flowerCart(k, x, z, color) {
  // The florist has a canvas parasol and a removable handcart.
  k.shade(x, z, 29, 23, .36, .5);
  k.at(x, 0, z, -.22);
  k.box(0, 8, 0, 33, 6, 14, "#325c56");
  k.box(0, 11, 0, 35, 1.5, 15, brass);
  for (const s of [-1, 1]) {
    k.beam(15, 6, s * 5, 25, 11, s * 5, 1.3, timber);
    k.box(12, 3, s * 5, 1.6, 6, 1.6, timber);
    k.cylinder(-9, 5, s * 8, 5, 5, 2, iron, 12, 0, Math.PI / 2);
    k.cylinder(-9, 5, s * 9.2, 4, 4, .65, wood, 12, 0, Math.PI / 2);
    k.cylinder(-9, 5, s * 10, 1.4, 1.4, 1, brass, 8, 0, Math.PI / 2);
  }
  k.cylinder(-5, 19, -4, .85, 1, 35, timber, 8);
  k.cylinder(-5, 31, -4, 4, 21, 9, color, 10);
  k.cylinder(-5, 27, -4, 21, 21, 2.4, cream, 10);
  k.cylinder(-5, 36, -4, 2, 6, 2.3, cream, 10);
  k.ball(-5, 38, -4, 1.5, 2.4, 1.5, brass);
  for (let i = 0; i < 5; i++) {
    const u = i * 6.7 - 13, v = i % 2 ? 3 : -2;
    k.cylinder(u, 14, v, 3.3, 2.2, 6, i % 2 ? "#77949a" : "#a86442", 8);
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4, r = Math.sqrt(j) * 1.4;
      const tip = [u + r * Math.sin(a), 23 - r * 1.2, v + r * Math.cos(a)];
      k.beam(u, 16, v, ...tip, .72, sage);
      k.model(bough, ...tip, 2, 1.8, 2, [cream, rose, honey, "#bb5974", "#c194c3"][i], a);
    }
  }
  k.resetOrigin();
}

// The paving stops at the next occupied lot. Leave a generous through route
// between the bookshop and bakery, and room to queue at the outdoor stalls.
function marketCourt(k, x, z, parcel, bays) {
  if (!bays.length) return false;
  const pavers = ["#d9c4a1", "#cdb896", "#cfba99", "#dac7ac"];
  for (const bay of bays) {
    const width = bay.right - bay.left;
    const u = (bay.left + bay.right) / 2;
    k.box(u,.17,z-69,width,.34,26,"#ad8a6f");
    const n = Math.ceil(width / 9);
    for (let j=0;j<3;j++) for (let i=0;i<n;i++) {
      const t=(i+.5)/n;
      k.box(bay.left+t*width,.37,z-77+j*8,width/n-.23,.1,7.78,pavers[(i*3+j)%4]);
    }
    k.box(u,.45,z-57,width,.15,1.45,"#9e6f50");
  }
  // A narrow strip between the shops continues straight to the School bus stop.
  parcel(x+10,z-98,32,56, (u,v)=>{
    k.box(u,.165,v+5,32,.33,66,"#ad8162");
    for (const s of [-1,1]) {
      k.box(u+14*s,.35,v+5,1.5,.1,66,cream);
      for (let i=0;i<8;i++)
        k.box(u+6.3*s,.38,v+5+(i-3.5)*8.25,12.5,.14,8.05,pavers[(i+s+4)%4]);
    }
  });
  // Stop each path at the edge of the neighbouring parcel so that the
  // stalls and the bandstand can still occupy their respective lots.
  // Each approach is at grade. There are no steps across the walkway.
  return parcel(x+208,z+8,108,152, (u,v)=>{
    const cx=u-1, cz=v-2;
    for (const [r,top,c] of [[52,.37,"#a57c5c"],[50,.46,cream],[48,.53,"#d0b48a"],
      [33,.62,"#ae7a58"],[31,2.3,"#dcc5a2"],[28,2.6,"#618542"]])
      k.cylinder(cx,top/2,cz,r,r,top,c,32);
    for (let i=0;i<28;i++) {
      const a=i*TAU/28;
      const dx=Math.sin(a),dz=Math.cos(a);
      k.box(cx+40.4*dx,.56,cz+40.4*dz,.54,.05,14.5,"#b79c74",a);
      k.model(bough,cx+24*dx,4.6,cz+24*dz,4.8,4.4,4.9,i%3?"#406641":"#62844a",a);
      k.model(bough,cx+24*dx,8.3,cz+24*dz,2.9,2,2.5,i%7<3?"#e7886d":cream,a);
    }
    tree(k,cx,cz,18,5);
    for (const side of [-1,1]) {
      lantern(k,cx+side*41,cz+side*40);
      bench(k,cx+side*26,cz-side*26,(side<0 ? .75 : -.25)*Math.PI);
      shrubs(k,cx+side*38,cz-side*39,side===1?rose:cream);
    }
    parcel.trail([cx+42,cz+20],[cx+59,cz+32]);
    parcel.trail([cx,cz-42],[cx,cz-76]);
    parcel.trail([cx-12,cz+45],[cx-21,cz+65],[cx-30,cz+75]);
    parcel.trail([cx+41,cz-25],[cx+44,cz-67],[cx+42,cz-100],[cx+41,cz-134]);
  });
}

function plaza(k, x, z, parcel, bays) {
  const eastCourt = marketCourt(k, x, z, parcel, bays);
  if (!bays.length) parcel.trail([x, z - 59], [x, z - 90], [x + 14, z - 104], [x + 14, z - 127]);
  // Cut limestone and a terracotta compass rose set into the market paving.
  k.box(x, .27, z, 165, .54, 122, "#ae9276");
  k.box(x, .54, z, 161, .32, 118, stone);
  for (const [r, h, color] of [
    [58, .8, "#956452"], [56, .9, cream], [54, 1, "#b66c51"],
    [49, 1.08, "#e4c89f"], [36, 1.25, "#577675"], [34, 1.32, cream], [31, 1.4, "#cab793"],
  ]) k.cylinder(x, h / 2, z, r, r, h, color, 32);
  for (let i = 0; i < 32; i++) {
    const a = i * TAU / 32, s = Math.sin(a), c = Math.cos(a);
    k.box(x + 51.5 * s, 1.05, z + 51.5 * c, .75, .1, 4.9, stone, a);
    if (i % 2) continue;
    k.box(x + 42.5 * s, 1.115, z + 42.5 * c, 1.1, .06, 12.5, "#bb956e", a);
    k.box(x + 42.5 * s, 1.17, z + 42.5 * c, 6.5, .07, 6.5, i % 4 ? "#c68a60" : "#557370", a + Math.PI / 4);
    k.box(x + 42.5 * s, 1.22, z + 42.5 * c, 3.7, .06, 3.7, cream, a + Math.PI / 4);
  }
  fountain(k, x, z - 5);
  for (const side of [-1, 1]) {
    // Keep the bakery sightline clear. The short string terminates on its own post.
    if (side > 0) {
      k.cylinder(x,11,z-49,.42,.6,22,iron,8);
      let last = [x + side * 74, 27, z - 49];
      for (let i = 1; i <= 8; i++) {
        const next = [x + side * 74 * (1 - i / 8), 22 + 5 * (1 - i / 8) ** 2, z - 49];
        k.beam(...last, ...next, 0.52, iron);
        if (i < 8 && i % 2 === 0) {
          k.glass(next[0], next[1] - 2, next[2], 2.1, 3, 2.1, "#ffe2a0");
          k.halo(next[0], next[1] - 2, next[2], 12, "#ffb14e");
        } else if (i % 2) k.cylinder(
          next[0],
          next[1] - 3,
          next[2],
          3.8,
          0,
          6,
          [cream, rose, sage, honey][(i >> 1) % 4],
          4,
          Math.PI / 4,
        );
        last = next;
      }
    }
    bench(k, x + side * 69, z, (-side * Math.PI) / 2);
    for (const end of [-1, 1]) {
      const line = side < 0 && end < 0;
      lantern(k, x + side * (line ? 86 : 74), z + end * 49);
      if (line) continue;
      flowerBox(k, x + side * 64, z + end * 29, true, end < 0 ? honey : rose);
    }
    parcel(x + side * 120, z, 64, 122, (u, v) => {
      k.box(u - side * 3, 0.22, v, 70, 0.44, 122, "#cebda0");
      if (side > 0 && eastCourt) parcel.trail([u+24,v],[u+40,v+3]);
      else parcel.trail(
        [u + side * 30, v],
        [u + side * 54, v],
        [u + side * 76, v - 24],
        [u + side * 111, v - 24],
        [u + side * 130, v - 10],
        [u + side * 148, v - 10],
      );
      marketStall(k, u, v - 28, side < 0 ? honey : sage);
      flowerCart(k, u - 3, v + 30, side < 0 ? sage : "#bc5140");
      k.glass(u + 19, 22, v - 25, 3, 4, 3, "#fff0ba");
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
        k.model(bough, u + side * 12, 4.4, v + i * 13, 7, 8.8, 10.5, i % 2 ? "#416948" : "#57804c", .15 * i);
    });
    for (const j of [-1, 1]) {
      if (side < 0 && j < 0) continue;
      shrubs(k, x + side * 49, z + j * 49, j < 0 ? "#f4a162" : "#d96177");
      shrubs(k, x + side * 61, z + j * 49, j > 0 ? cream : honey);
    }
  }
}

// Keep ochre or copper on new shoots and flowers; even the trees in bloom
// have a dark green heart when seen below them from the street.
const leaves = [
  ["#29473c", "#517449", "#829e57", "#acb96b"],
  ["#24433c", "#3f6850", "#618755", "#90ac62"],
  ["#344e3c", "#5b773f", "#899e49", "#b1ba69"],
  ["#21413a", "#416750", "#779768", "#aabe78"],
  ["#404a37", "#6f6b39", "#b35e43", "#ea8052"],
  ["#374834", "#72713a", "#bf873b", "#edb94c"],
  ["#1d3e38", "#305943", "#4a7352", "#74905a"],
  ["#1d3838", "#31554b", "#467361", "#7c9470"],
];

// Recess the dark fork below a few offset lobes. Their staggered heights
// keep one side of a grove low, even when its trees have similar radii.
function woodlandCrown(k, x, z, h, r, species, yaw) {
  const [dark, mid, light, tips] = leaves[species];
  const upright = species === 2 || species === 3;
  const reach = r * (upright ? .87 : 1.22) * (.92 + .22 * noise(x, z, 12));
  const rise = r * (upright ? 1.25 : .95) * (.89 + .27 * noise(x, z, 15));
  k.model(bough, x, h, z, reach * .87, rise * .85, reach * .88, dark, yaw);
  for (let i = 0; i < 3; i++) {
    const a = yaw + 2.34 * i + .54 * noise(x, z, 4 + i);
    const radius = reach * (.58 + .22 * noise(x, z, 23 + i));
    const distance = reach * (.65 - .19 * i);
    const u = x + distance * Math.sin(a), v = z + distance * Math.cos(a);
    const y = h + rise * (.1 + .37 * i + .14 * noise(x, z, i));
    const sunward = Math.cos(a) - Math.sin(a) > .45;
    const tint = i === 2 || sunward ? light : mid;
    k.model(bough, u, y, v, radius, rise * .7, radius * .96, tint, a, -.16);
    k.model(leafSpray, u, y + rise * .36, v, radius * .81, rise * .49, radius * .89,
      i === 2 || sunward ? tips : light, a + .47, .18);
  }
}

// Leave each segment slightly buried in the next so a bent fork stays solid.
// The fixed taper and section count reuse the same instance pool as trunks.
function limb(k, x, y, z, endX, endY, endZ, radius, bark) {
  const dx = endX-x, dy = endY-y, dz = endZ-z;
  k.cylinder(x + dx/2, y + dy/2, z + dz/2, radius*.5, radius,
    Math.hypot(dx, dy, dz) + radius*.52, bark, 6,
    Math.atan2(dx, dz), Math.atan2(Math.hypot(dx, dz), dy));
}

function tree(k, x, z, r, species, far = false, fruit = false, detailed = false) {
  const [dark, mid, light, tips] = leaves[species];
  const stem = species === 2 ? "#86735c" : "#614c3f";
  const yaw = noise(x, z) * TAU;
  const fir = species >= 6;
  const lean = (noise(x, z, 31) - .5) * (fir ? .11 : .33);
  const lift = r * ((far ? .84 : .96) + noise(x, z, 1) * .57);
  const dx = Math.sin(yaw) * lift * Math.tan(lean), dz = Math.cos(yaw) * lift * Math.tan(lean);
  const u = x + dx, v = z + dz;
  k.shade(x, z, r * 1.42, r * 1.34, .30);
  if (far) k.box(x + dx * .58, lift * .58, z + dz * .58,
    r * .13, lift * 1.16 / Math.cos(lean), r * .13, stem, yaw, lean);
  else {
    limb(k, x, 0, z, x + 1.28*dx, 1.28*lift, z + 1.28*dz, .094*r, stem);
    // A root flare sinks into the soil, a little broader on older trees.
    k.shade(x, z, .43*r, .36*r, .4);
    k.model(roots, x, 0, z, r, r, r, stem, yaw, lean);
  }
  if (fir) {
    // Fir skirts droop and overlap. A much narrower second variety marks
    // distant ridges and punctuates the low roofs of the town.
    const count = far ? 4 : 6;
    const rise = r * ((species === 7 ? 2.68 : 2.15) + .56 * noise(z, x, 6));
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const width = r * (1.13 - t * .75) * (.94 + .14 * noise(x, z, i + 3));
      const h = lift * .52 + rise * t * .73;
      const tint = i === 0 ? dark : t < .52 ? mid : i === count - 1 ? tips : light;
      const breadth = species === 7 ? .76 : 1;
      k.model(whorl, x + dx * (.6 + t), h, z + dz * (.6 + t), width * breadth,
        rise * ((far ? .46 : .36) - t * .10), width * breadth * .95, tint, yaw + i * 2.4, lean);
    }
    return;
  }
  if (far) {
    woodlandCrown(k, u, v, lift, r, species, yaw);
    return;
  }
  // Branch fans grow outwards on spreading trees and turn steeply up on
  // the poplars. Opposing forks start at different points on the trunk.
  const slender = species === 2 || species === 3;
  const span = r * (slender ? .76 : 1.14) * (.89 + noise(z, x, 34) * .24);
  const height = r * (slender ? 1.26 : .88) * (.84 + .28 * noise(z, x, 41));
  k.model(bough, u, lift + .42 * height, v, span * .78, height * .72, span * .7, dark, yaw);
  for (let i = 0; i < 7; i++) {
    const a = yaw + i * 2.4 + noise(x, z, i + 10) * .49;
    const spread = span * (.54 + .35 * noise(x, z, i + 22)) * (i < 4 ? 1 : (7 - i) * .24);
    const bx = u + Math.sin(a) * spread, bz = v + Math.cos(a) * spread;
    const by = lift + height * (i * .16 + noise(x, z, i + 8) * .38);
    const radius = span * (.49 + noise(x, z, i + 3) * .24);
    const depth = height * (.44 + noise(z, x, i + 4) * .22);
    if (i < 4) {
      const split = .5 + .12 * i;
      const elbowX = u + .51*spread*Math.sin(a+.24), elbowZ = v + .51*spread*Math.cos(a+.24);
      const elbowY = by*.58 + lift*split*.42;
      limb(k, x+dx*split, lift*split, z+dz*split, elbowX, elbowY, elbowZ, .057*r, stem);
      limb(k, elbowX, elbowY, elbowZ, bx, by, bz, .034*r, stem);
      // Secondary forks catch the lowest visible clusters.
      limb(k, elbowX, elbowY, elbowZ, bx + radius*.3*Math.sin(a-.83),
        by-depth*.27, bz + radius*.3*Math.cos(a-.83), .019*r, "#765d49");
    }
    const sunward = Math.cos(a) - Math.sin(a) > .36;
    const tint = i < 2 && !sunward ? dark : i >= 5 || (i >= 2 && sunward) ? light : mid;
    k.model(bough, bx, by, bz, radius, depth, radius * .88, tint, a, -.14, lean);
    if (detailed) {
      // Around the footpath the camera can see the underside of each limb.
      // Scatter the tips over a shell instead of filling in the silhouette.
      for (let j=0;j<66;j++) {
        const h = 2*(j+.5)/66-1, d = Math.sqrt(1-h*h);
        const theta = j*2.4+a, size = 1.1 + noise(j,bx,i)*1.52;
        const hue = [dark,mid,light,tips][Math.min(3,Math.floor(1.48 + h + noise(j,i,bz)*1.4))];
        const rad = d*radius*(.72+.24*noise(j,i,bx));
        k.model(leafSpray, bx+rad*Math.sin(theta), by+h*depth*.9,
          bz+rad*Math.cos(theta)*.92, size, size*1.39, size*1.28, hue,theta,.53-.66*h);
      }
    }
    // Fruit hangs from individual boughs, including on leaning orchard trees.
    if (fruit && i < 5) {
      k.ball(bx + radius * .33, by - depth * .29, bz + radius * .61,
        1.5, 1.8, 1.5, i % 3 ? "#b44b37" : honey);
    }
    // Small overlapping sprays follow the lit shoulders of each limb.
    // Leave gaps in the canopy where the higher branches have grown apart.
    for (let j = 0; j < 6; j++) {
      const angle = a + j * 2.4;
      const h = j < 2 ? .69 : .1 + .55 * noise(bx, bz, j);
      const d = (.74 - h*h) * radius;
      const size = radius * (.18 + .19 * noise(bz, z, j));
      const lightTip = i > 4 || (i >= 2 && sunward);
      const highlight = h < .33 ? tint : lightTip ? tips : i > 1 || sunward ? light : mid;
      k.model(leafSpray, bx + d*Math.sin(angle), by + h*depth, bz + d*Math.cos(angle),
        size, size*.74, size*1.34, highlight, angle, .44 - .47*h, lean);
    }
  }
}

function streetscape(k, parcel) {
  const cafe = BUS_STOPS.find(stop => stop.side === "north").curb;
  for (const x of STREETS.vertical)
    for (const z of STREETS.horizontal) {
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const u = x + i * 40,
            v = z + j * 40;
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
          // The last pole before the café is set back from the boarding queue.
          if (east && side < 0 && Math.abs(curb - cafe.y) < 12 && Math.abs(t - cafe.x) < 75) {
            swanNeckLamp(k, cafe.x - 80, cafe.y + 6);
          } else {
            // Put the opposite lamp at the end of the bus bay. This keeps
            // the near kerb clear when looking across from the café.
            const shift = east && side > 0 && Math.abs(street - cafe.y) < 55 && Math.abs(t - cafe.x) < 55 ? 47 : 0;
            lantern(k, east ? t + shift : curb, east ? curb : t);
          }
          const p = street + side * 63;
          const u = east ? t + 31 : p,
            v = east ? p : t + 31;
          parcel(u, v, east ? 35 : 14, east ? 14 : 35, (x, z) => {
            // Keep the outer streets quieter. Furniture follows likely foot
            // traffic, with gaps instead of a bench on every third parcel.
            const central = x > 735 && x < 1425 && z > 390 && z < 1040;
            if (!central && noise(x,z,27) < .53) return;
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

// Broken courses of fieldstone with limestone coping. All of the stones
// share the existing box batch, including the projecting piers.
function gardenWall(k, x, z, width) {
  const stone = ["#8c8071", "#a89983", "#b4a088", "#93887d", "#87796c"];
  k.box(x, 5.9, z, width, 11.8, 3.2, "#5b5a51");
  for (let row = 0; row < 4; row++) {
    for (let left = 0; left < width - .3;) {
      const w = Math.min(width - left, 5 + 6 * noise(left, x, row));
      const u = x + left - width / 2 + w / 2;
      k.box(u, row * 2.85 + 1.62, z, w - .17, 2.68, 3.7 + noise(u, z) * .6,
        stone[Math.floor(noise(u, z, row) * stone.length)]);
      left += w;
    }
  }
  for (let i = 0; i < 8; i++)
    k.box(x + (i - 3.5) * width / 8, 12, z, width / 8 - .12, 1.3, 5, "#c1b196");
  for (const side of [-1, 1]) {
    const end = x + side * (width / 2 - 2.8);
    k.box(end, 6.4, z, 5, 12.8, 5, "#968874");
    k.box(end, 13.2, z, 5.6, 1.8, 5.6, "#d6c6ab");
  }
}

function stationHydrangea(k, x, z) {
  // Frost-worn terracotta. The feet rest on the shelter's raised pavers.
  k.shade(x, z, 5, 4.6, .33, 1.33);
  k.cylinder(x, 3.8, z, 3.8, 2.72, 5, "#a85e40", 12);
  k.cylinder(x, 1.58, z, 2.98, 2.98, .52, "#774838", 12);
  k.cylinder(x, 5.7, z, 4, 4, .78, "#d38b61", 12);
  k.cylinder(x, 6.24, z, 3.68, 3.68, .18, "#493c2e", 12);
  const leaves = ["#427348", "#58823d", "#96aa50", "#346451"];
  const petals = ["#ae9eda", "#e3cfec", "#969ced", "#747dcb", "#c4d5ff"];
  // The outer leaves turn down over the pot rim. Smaller, brighter shoots
  // sit between the flower heads instead of forming a single flat skirt.
  for (let i = 0; i < 9; i++) {
    const a = 2.4 * i + noise(x, z);
    const dx = Math.sin(a), dz = Math.cos(a);
    const h = 7.15 + noise(x, i, z);
    k.model(leafSpray, x + 3.23 * dx, h, z + 3.23 * dz,
      1.46, 1.14, 2.35, leaves[i % 4], a, .94);
    k.model(leafSpray, x + 2.65 * dx, h + 1, z + 2.65 * dz,
      1.17, 1.56, 1.84, i % 3 ? "#81a343" : "#b4bf59", a + .39, -.42);
  }
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4 + noise(x, z), r = Math.sqrt(i) * .94;
    const u = x + Math.sin(a) * r, v = z + Math.cos(a) * r;
    const y = 8.6 - r * .54 + noise(x, z, i) * 1.2;
    k.model(leafSpray, u, y, v, 1.97, 1.55, 2.44, leaves[i % 4], a, .23);
    if (i >= 8) continue;
    k.model(bough, u, y + 1, v, 1.71, 1.51, 1.64, petals[i % 5], a);
    for (let j = 0; j < 8; j++) {
      const b = j * 2.4 + a, reach = Math.sqrt(j) * .55;
      k.model(bough, u + reach * Math.cos(b), y + 2.42 - reach * reach * .56,
        v + reach * Math.sin(b), .6, .51, .6, j === 0 ? "#f4dfef" : petals[(i + j % 3) % 5], b);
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
  // Keep all foundations behind the footway. A building or its walk can
  // displace one bed without removing the shelter or the opposite garden.
  parcel(x - 45, z - 25, 66, 30, (u, v) => {
    shelter(k, u - 4, v, noise);
    landmark(k,"visitPark","Park Street",u-4,v,54,23,29);
    stationHydrangea(k, u - 23.5, v + 11);
  });
  parcel(x - 45, z - 51, 66, 22, (u, v) => {
    gardenWall(k, u, v + 8, 64);
    tree(k, u - 23, v - 2, 16, 3, false, false, true);
    tree(k,u+24,v-4,11,0,false,false,true);
    // Ivy softens the wall and shows between the rails from street level.
    for (let i = 0; i < 10; i++) {
      const a = u - 27 + i * 6;
      const h = 16 + 8 * noise(a, v, 5);
      k.model(bough, a, h, v + 1, 6.6, 8, 6.6, i % 2 ? "#33513e" : "#365f49", i);
      for (let j = 0; j < 4; j++) {
        const dx = 4 * Math.sin(j * 2.4 + i);
        const y = h + Math.cos(j * 2.4 + i) * 3.6;
        k.model(leafSpray, a + dx, y + 2.5, v + 6, 3.4, 4, 4,
          ["#557346", "#6a8d57", "#486836", "#638048"][j], dx * .31, .37);
      }
    }
  });
  parcel(x - 87, z - 38, 17, 54, (u, v) => {
    // A willow frames the mill side without planting into the race.
    weepingWillow(k, u - 1, v - 11, 20);
    shrubs(k, u, v + 5, "#bbcde8");
    shrubs(k, u, v + 17, "#cdb2ce");
    for (let j=0;j<150;j++) {
      const a = j*2.4, height = (j%8)/8, reach = (1-.39*height)*(8+noise(j,v,51)*3.5);
      k.model(leafSpray,u+reach*Math.sin(a),1+height*7,v+13+reach*Math.cos(a),
        1.66,2.07,2.39,["#3f6846","#628c46","#799146","#356042"][j%4],a,.77-height);
    }
  });
  parcel(x + 46, z - 45, 64, 26, (u, v) => {
    gardenWall(k, u, v + 9, 62);
    tree(k, u + 21, v - 5, 16, 3, false, false, true);
    for (const dx of [-21, -5, 12, 23]) shrubs(k, u + dx, v - 1, dx > 0 ? null : cream);
    for (const dx of [-21, -5, 13, 23]) {
      const h = 8 + noise(u, v, dx) * 5;
      k.model(bough, u + dx, h, v - 4, 9, 8, 7, dx > 0 ? "#326047" : "#49764a", dx);
      k.model(leafSpray, u + dx, h + 5, v, 8, 6, 6, "#799d50", .4);
    }
  });
  parcel(x + 19, z - 20, 13, 15, (u, v) => {
    k.cylinder(u, .65, v, 5.4, 5.4, 1.3, "#a89b80", 12);
    stationHydrangea(k, u, v);
  });
  parcel(x + 46, z - 21, 37, 17, (u, v) => {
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
  // Low, trained trees keep the market behind them in view.
  for (const row of [-1, 1]) for (const col of [-1, 0, 1]) {
    const u = x + 31 * col, v = z + 22 * row;
    tree(k, u, v, 7.6 + noise(u, v) * 2.4, 1, false, true);
  }
  orchardFloor(k, x, z);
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
        [1257, 731],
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
  group(halfCourt, 154, 96, [
    [
      sites.showCourt.x,
      sites.showCourt.z,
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
    if (["graveyard", "square", "restaurant", "club"].includes(b.type)) continue;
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
  const burialGround = buildings.find(b => b.type === "graveyard");
  const graves = burialGround && toPixels(burialGround);
  const clubLot = buildings.find(b => b.type === "club");
  const club = clubLot && toPixels(clubLot);
  function undergrowth(x, z, size) {
    const yaw = noise(x, z, 29) * TAU;
    for (let j = 0; j < 5; j++) {
      const a = yaw + 2.4 * j;
      const len = size * (.68 + .33 * noise(x, z, j));
      k.model(leafSpray, x + len * .39 * Math.sin(a), j * .36, z + len * .39 * Math.cos(a),
        .53 * len, .67 * len, .74 * len, j < 2 ? "#3c6750" : j < 4 ? "#648743" : "#91a953", a, -.34);
    }
  }
  function plant(x, z, r, species, far = false) {
    // Keep trunks clear of water, paths and buildings. Allow leaves to reach over grass borders.
    if (onWaterfront(x, z, r)) return;
    // A low avenue in front of the cemetery keeps the central path and
    // the family grave clear from the close tracking angle.
    if (graves && z > graves.y && z < graves.y + 310 &&
        Math.abs(x - graves.x + .16*(z - graves.y) + 16) < 50 + r)
      r = Math.min(r, Math.max(5,(z - graves.y - 44)*.085));
    // Keep the lawn in front of the bandstand clear of tall crowns in
    // both the low street camera and the oblique map view.
    if (club && z > club.y+48 && z < club.y+490 &&
        x > club.x-102-r && x < club.x+125+r) {
      if (z < club.y+152) return;
      r = Math.min(r, (z-club.y-64)*.097);
    }
    if (!parcel(x, z, 1.46 * r, 1.46 * r)) return;
    const spacing = far ? .66 : .84;
    if (trees.some((t) => (x - t.x) ** 2 + (z - t.z) ** 2 < ((r + t.r) * spacing) ** 2)) return;
    trees.push({ x, z, r });
    tree(k, x, z, r, species, far);
    if (!far && noise(x, z, 17) < 0.57) {
      const i = Math.floor(noise(x, z, 18) * 7);
      const u = x + Math.sin(i) * r * 0.64,
        v = z + Math.cos(i) * r * 0.64;
      if (parcel(u, v, 20, 18)) undergrowth(u, v, 8);
    }
  }
  // Frame the square with contrasting heights and warmer leaves near the vendors.
  for (const b of buildings) {
    const { x, y: z } = toPixels(b);
    const [w, d] = roomSize(b);
    for (const i of [-1, 1]) {
      if (b.type === "square") {
        plant(x + i * 88, z + 102, 21, i > 0 ? 4 : 1);
        plant(x + i * 88, z + 175, 16, 3);
        plant(x + i * 64, z - 91, i < 0 ? 29 : 22, i < 0 ? 0 : 2);
        plant(x + i * 184, z - 50, i < 0 ? 23 : 24, i < 0 ? 5 : 1);
        plant(x + i * 169, z + 34, 17, 1);
        for (const j of [-1, 1]) {
          parcel(x + i * 114, z + j * 75, 44, 18, (u, v) => {
            undergrowth(u + 11, v, 8);
            undergrowth(u - 7, v, 6);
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
    return 15 + 7 * age + 3 * noise(x, z, i);
  }
  for (const x of STREETS.vertical) {
    for (let z = 70; z < H; z += 58)
      for (const i of [-1, 1]) plant(x + i * 73, z + 15 * i, avenueRadius(x, z, i), i + 1);
  }
  for (const z of STREETS.horizontal) {
    for (let x = 135; x < W; x += 59)
      for (const i of [-1, 1]) plant(x + 17 * i, z + i * 73, avenueRadius(x, z, i), i === 1 ? 1 : 0);
  }
  // Distinct clusters around a few seed trees create glades. Beyond town, use
  // larger and simpler canopies to form a forest at the edge of the camera.
  for (let i = 1; i < 770; i++) {
    const x = noise(i, 1) * (W + 1340) - 670,
      z = noise(i, 2) * (H + 1340) - 670;
    const far = x < -100 || x > W + 65 || z < -65 || z > H + 65;
    // A few long stands of spruce and beech separated by open glades.
    // Trees on the margins of each stand are smaller, younger saplings.
    const grove = Math.sin(x / 106 + Math.cos(z / 133)) + Math.cos(z / 88 + x / 207);
    if (far && grove < -.9) continue;
    const kind = noise(i, 3),
      species = kind < (far ? .42 + .17 * grove : .3) ? 6 + (i % 2) : kind > (far ? .97 : .94) ? 4 + (i % 2) : i % 4;
    const count = far ? 6 : 4;
    for (let n = 0; n < count; n++) {
      const a = noise(i, n, 11) * TAU;
      const offset = (far ? 52 : 35) * Math.sqrt(n);
      const r = far ? 33 - 2.6 * n + 17 * noise(i, n, 10) : 13 + 19 * noise(i, n, 10);
      plant(x + offset * Math.cos(a), z + offset * Math.sin(a), r, n === 3 ? i % 3 : species, far);
    }
  }
  // Spots of ground cover and wildflowers break up the lawns at close range.
  for (let i = 0; i < 720; i++) {
    const x = 93 + noise(i, 741) * (W - 93),
      z = noise(i, 228) * H;
    if (!parcel(x, z, 24, 22)) continue;
    if (i % 3 === 0) undergrowth(x, z, 6 + noise(x, z) * 3);
    else
      for (let j = 0; j < 6; j++) {
        const u = x + noise(i, j, 5) * 18 - 9,
          v = z + noise(i, j, 7) * 12 - 6;
        k.model(leafSpray, u, .35, v, 2.4, 4 + noise(i, j) * 3, 3, j % 2 ? "#789139" : "#6c923f", j, -.34);
        if (j % 3 === 0) k.model(bough, u, 4.4, v, 1.6, 1.1, 1.5, i % 2 ? cream : "#fbcb36");
      }
  }
}

const millBounds = rect(...millLot);

export function overlapsMill(preview) {
  return !!preview && !preview.issue && intersects(millBounds, buildingBounds(preview, 3));
}

function plantMillPark(kit, parcel, ponds) {
  // The entire reach yields as one piece if a lot or its entrance needs
  // either bank. The smaller gardens below can then reclaim the free land.
  parcel(...millLot, () => {
    millPark(kit);
    ponds.push({ x: 910, z: 781, mill: true });
    parcel.trail([814, 690], [832, 690], [847, 697], [859, 697]);
    parcel.trail([939, 697], [967, 697], [998, 670]);
    parcel.trail([967, 697], [987, 721], [996, 748], [996, 807], [977, 842], [977, 876]);
    weepingWillow(kit, 844, 791, 41);
    weepingWillow(kit, 975, 572, 30);
    tree(kit, 843, 542, 28, 0);
    tree(kit, 892, 541, 24, 6);
    tree(kit, 851, 850, 22, 1);
    tree(kit, 884, 857, 17, 5);
    for (const [x, z] of [[834, 747], [845, 815], [861, 822], [971, 661], [988, 638], [909, 837]])
      shrubs(kit, x, z, x % 2 ? honey : cream);
    bench(kit, 965, 727, -.47);
    shrubs(kit, 951, 675, rose);
    lantern(kit, 986, 814);
  });
}

export function buildLandscape(kit, buildings, paths, millKit = kit, marketKit = kit) {
  const lanes = publicWalks(buildings);
  paveLanes(kit, lanes);
  const parcel = makeParcels(kit, buildings, [...paths, ...lanes.map(line=>line.map(([x,y])=>({x,y})))]);
  const ponds = [];
  parkStreet(kit, parcel);
  parkCottages(kit, parcel);
  quay(kit, parcel);
  plantMillPark(millKit, parcel, ponds);
  if (ponds.some(p=>p.mill)) landmark(kit,"showMill","Willow Mill",902,622,132,146,58);
  landmark(kit,"showQuay","Quayside",48,676,88,115,15);
  for (const b of buildings) {
    const { x, y: z } = toPixels(b);
    if (b.type === "square") {
      const bays = shopfronts(marketKit, x, z, parcel, buildings);
      marketKit.group.userData.bays = bays;
      plaza(kit, x, z, parcel, bays);
    }
    if (b.type === "graveyard") churchyard(kit, x, z);
  }
  orchardExchange(kit, parcel);
  botanicalGarden(kit, parcel);
  gardens(kit, parcel, ponds);
  // Keep the lawn beside the farm market open, so trees never hide the stalls.
  for (let u = 640; u <= 712; u += 12) for (let v = 736; v <= 880; v += 12) parcel(u, v, 11, 11, () => {});
  const field=sites.showFootball, plazaSite=sites.showBarangay;
  parcel(field.x, field.z, 156, 98, (x,z)=>{
    footballPitch(kit,x,z);
    parcel.trail([x-52,z+47],[x-56,391],[x-71,415]);
  });
  parcel(plazaSite.x, plazaSite.z, 188, 126, (x,z)=>{
    barangayPlaza(kit,x,z);
    parcel.trail([x,z+61],[x,404],[x-22,417]);
  });
  neighborhoods(kit, buildings, parcel);
  yards(kit, buildings, parcel);
  livedIn(kit, buildings, parcel);
  streetscape(kit, parcel);

  greenery(kit, buildings, parcel);
  return ponds;
}
