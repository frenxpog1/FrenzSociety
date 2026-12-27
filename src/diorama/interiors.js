// Cutaway rooms use the simulation's X/Z floor plan. All furnishings are local
// to the lot, including seat centers used by the resident animation.
import { cafe, deskSlots, roomSize } from "../spaces.js";
import { houseNumber, roomDetails } from "./households.js";
import { homeStyle } from "../home-design.js";
import { dressChurch } from "./chapel.js";
import { dressCafe, dressCasino } from "./venues.js";
import { bed, belongings, chair, plant, sofa } from "./furnishings.js";
import { gameConfig } from "../constants.js";

const ivory = "#fff1d7",
  linen = "#f5e9d3",
  white = "#f8f7ef",
  walnut = "#724933";
const oak = "#bc8050",
  ash = "#dfb781",
  teal = "#296265",
  iron = "#35444a";
const steel = "#93acac",
  brass = "#e4ac4b",
  brick = "#b74e3e",
  navy = "#294661";
const colors = [brick, teal, brass, "#92b1a8", "#db8e6b", navy];
const accents = {
  office: "#47737c",
  restaurant: "#3d7064",
  school: "#528073",
  police: navy,
  jail: "#65747c",
  hospital: "#6eadae",
  casino: "#65283e",
  church: "#8b5c41",
};

function windowBay(k, x, z, side = false) {
  const put = (u, y, offset, w, h, depth, color, glass = false) => {
    const position = side ? [x + offset, y, z + u, depth, h, w] : [x + u, y, z + offset, w, h, depth];
    if (glass) k.glass(...position, color);
    else k.box(...position, color);
  };
  put(0, 18, 0.5, 24, 17, 1.4, walnut);
  put(0, 18, 1.3, 22, 15, 0.6, "#9acbd0", true);
  put(0, 18, 1.8, 1, 16, 0.8, ivory);
  put(0, 20, 1.8, 22, 0.9, 0.8, ivory);
  put(0, 10, 2, 27, 1, 4, ivory);
}

function shell(k, b, accent) {
  const [w, d] = roomSize(b),
    right = w / 2,
    back = -d / 2;
  const casino = b.type === "casino";
  const tile = {
    restaurant: ["#f3e6cc", "#def0db"],
    jail: ["#b9c2bd", "#b3bab9"],
    office: ["#aabcb7", "#a5b7b0"],
    hospital: ["#d7ede8", "#eaf2eb"],
  }[b.type];
  const floor = b.type === "home" ? homeStyle(b).floor : casino ? "#83354a" : "#daaf7d";
  k.box(0, 0.1, 0, w + 11, 1.6, d + 11, "#908879");
  k.box(0, 1.1, 0, w + 5, 0.5, d + 5, tile ? "#94a49f" : "#987051");
  // Broad setts for the public rooms, staggered boards for wood floors.
  const rows = tile ? 6 : Math.ceil(d / 9),
    depth = d / rows;
  if (casino) {
    k.box(0, 1.4, 0, w, 0.2, d, floor);
    for (let x = -60; x <= 60; x += 20)
      for (let z = -40; z <= 40; z += 20) k.box(x, 1.53, z, 6, 0.1, 6, "#9c4052", Math.PI / 4);
  } else
    for (let j = 0; j < rows; j++) {
      const count = tile ? 8 : 3 + (j % 2),
        width = w / count;
      for (let i = 0; i < count; i++) {
        const color = tile ? tile[(j + i) % 2] : floor;
        k.box(
          -right + (i + 0.5) * width,
          1.4,
          back + (j + 0.5) * depth,
          width - 0.25,
          0.2,
          depth - 0.25,
          color,
        );
      }
    }

  // High walls on the far faces only. Keep the front threshold walkable.
  const wall = casino ? "#4b2436" : b.type === "jail" ? "#c9cbc3" : "#f0dfc3";
  const cap = casino ? brass : walnut;
  k.box(0, 15, back - 2, w + 8, 29, 4, wall);
  k.box(-right - 2, 15, 0, 4, 29, d, wall);
  k.box(0, 6, back, w, 9, 1, accent);
  k.box(-right, 6, 0, 1, 9, d, accent);
  for (const y of [10.5, 29.5]) {
    const t = y > 11 ? 5 : 1.5,
      inset = y > 11 ? -2 : 0.4;
    k.box(0, y, back + inset, w + 8, 1.2, t, cap);
    k.box(-right + inset, y, 0, t, 1.2, d, cap);
  }
  k.box(right + 2, 3, 0, 4, 5, d, accent);
  k.box(right + 2, 5.7, 0, 4.6, 0.9, d, linen);
  for (const sign of [-1, 1]) {
    const x = (sign * (right + 16)) / 2;
    k.box(x, 3, -back + 2, right - 8, 5, 4, accent);
    k.box(x, 5.7, -back + 2, right - 8, 0.9, 4.6, linen);
    k.box(sign * 13, 3.5, -back + 2, 3, 6, 5, cap);
  }
  k.box(0, 0.8, -back + 4, 23, 1.6, 8, ash);
  k.box(0, 1.65, -back - 6, 22, 0.3, 9, accent);
  k.box(0, 1.83, -back - 8.8, 20, 0.15, 0.7, brass);
  if (!["jail", "casino", "church"].includes(b.type))
    for (const z of [back * 0.53, -back * 0.53]) windowBay(k, -right, z, true);
}

function cup(k, x, y, z, color = ivory) {
  k.cylinder(x, y + 1.35, z, 1.6, 1.25, 2.7, color, 10);
  k.cylinder(x, y + 2.72, z, 1.2, 1.2, 0.1, "#623a2d", 10);
  k.box(x + 1.65, y + 1.6, z, 1, 1.25, 0.7, color);
}

function sink(k, x, y, z) {
  k.box(x, y + 0.25, z, 14, 0.5, 9, steel);
  k.box(x, y + 0.55, z, 11, 0.2, 7, "#587b80");
  k.cylinder(x, y + 3, z - 5, 0.65, 0.65, 6, iron, 8);
  k.box(x, y + 6, z - 3, 1.1, 1, 5, iron);
  k.box(x, y + 5.4, z - 1, 1, 1.8, 1, iron);
}

function hob(k, x, y, z, width, depth, rows) {
  k.box(x, y + 0.2, z, width, 0.5, depth, iron);
  const radius = width * 0.17;
  for (let row = 0; row < rows; row++)
    for (const sign of [-1, 1]) {
      const cx = x + sign * width * 0.24;
      const cz = z + (row - (rows - 1) / 2) * depth * 0.47;
      k.cylinder(cx, y + 0.5, cz, radius, radius, 0.4, steel);
      k.cylinder(cx, y + 0.7, cz, radius - 0.8, radius - 0.8, 0.4, "#203337");
    }
}

function kitchen(k, x, z, count, depth, color) {
  const w = count * 14;
  k.box(x, 5.8, z, w, 8.6, depth, color);
  k.box(x, 10.3, z, w + 1.5, 1.4, depth + 1.5, linen);
  for (let i = 0; i < count; i++) {
    const cx = x - w / 2 + i * 14 + 7;
    k.box(cx, 5.9, z + depth / 2, 13, 6.6, 0.9, oak);
    k.box(cx, 8.2, z + depth / 2 + 0.7, 4, 0.6, 0.7, iron);
  }
}

function diningTable(k, x, z, radius) {
  k.shade(x, z, radius * 1.4, radius * 1.4, 0.27, 1.62);
  k.cylinder(x, 2, z, 3, radius * 0.6, 1, iron);
  k.cylinder(x, 5, z, 1.5, 1.5, 6, iron);
  k.cylinder(x, 8, z, radius, radius - 1, 1.3, walnut, 16);
  k.cylinder(x, 8.8, z, radius, radius, 0.4, ash, 16);
}

function home(k, b) {
  const style = homeStyle(b);
  const number = houseNumber(b);
  const throwColor = ["#d9a454", "#a65a47", "#658597", "#b5b26e"][number % 4];
  bed(k, -35, -20, style.fabric);
  bed(k, -9, -20, throwColor);
  k.box(-35, 20, -43, 16, 12, 1.3, walnut);
  k.box(-35, 20, -42.2, 14, 10, 0.6, ivory);
  k.box(-35, 20, -41.8, 12, 8, 0.4, throwColor);
  k.cylinder(-33, 21, -41.4, 2, 2, 0.5, "#ffde89", 12, 0, Math.PI / 2);
  k.box(-36, 17.5, -41.3, 8, 2.1, 0.4, "#425c54");
  k.box(-52, 5, -30, 10, 7, 11, oak);
  k.cylinder(-52, 11, -30, 0.65, 0.65, 5, brass);
  k.cylinder(-52, 15, -30, 2.6, 4, 5, "#ffd28b");
  k.box(5, 8, -29, 2, 14, 30, style.wall);
  k.box(5, 15.5, -29, 3, 1, 31, walnut);
  windowBay(k, 21, -44);
  kitchen(k, 31, -35, 3, 14, teal);
  sink(k, 21, 11, -35);
  hob(k, 41, 11, -35, 17, 10, 1);
  k.box(43, 22, -40, 14, 9, 7, style.wall);
  k.box(43, 17, -39, 18, 1.5, 10, steel);
  k.box(51, 12, -17, 13, 21, 12, "#e7edda");
  k.box(51, 16, -10.8, 13, 1, 0.8, steel);
  k.box(47, 11.5, -10, 0.9, 6, 1, iron);
  k.box(52, 18.5, -10.2, 4, 4.5, 0.2, "#ffe5a1", 0, 0, -0.1);
  k.ball(52, 20, -10, 0.6, 0.6, 0.6, brick);

  // The two front sitting positions double as the home idle anchors.
  k.box(-27, 1.65, 23, 53, 0.3, 35, brick);
  k.box(-27, 1.86, 23, 50, 0.2, 32, "#f3cca1");
  k.box(-27, 2, 23, 46, 0.2, 28, style.wall);
  for (let i = -2; i <= 2; i++) k.box(-27 + i * 8, 2.15, 33, 4, 0.15, 4, ivory, Math.PI / 4);
  sofa(k, -24, 20, style.sofa, style.wall, throwColor);
  k.box(-25, 4, 34, 16, 4, 6, walnut);
  k.box(-25, 6.4, 34, 20, 1, 8, ash);
  k.box(-29, 7.3, 34, 6, 0.8, 4.6, brick, 0.2);
  cup(k, -21, 6.9, 34);
  diningTable(k, 35, 23, 7);
  cup(k, 35, 9, 27, teal);
  k.cylinder(35, 9.4, 21, 3.6, 3, 0.8, white);
  for (let i = -1; i <= 1; i++) k.ball(35 + i * 1.8, 10.5, 21 + (i % 2), 1.35, 1.4, 1.35, colors[i + 1]);
  chair(k, 25, 23, style.wall, "east");
  chair(k, 45, 23, style.wall, "west");
  roomDetails(k, b);
  belongings(k, style, throwColor, number);
  plant(k, -51, 4, 1.5, 0.78);
}

export function buildInterior(k, b) {
  if (b.type === "square" || b.type === "graveyard") return;
  const accent = b.type === "home" ? homeStyle(b).wall : accents[b.type];
  shell(k, b, accent);
  switch (b.type) {
    case "home":
      return home(k, b);
    case "office":
    case "police":
    case "school":
      return workroom(k, b, accent);
    case "restaurant":
      return dressCafe(k, { windowBay, sink, hob });
    case "church":
      return dressChurch(k);
    case "hospital":
      return hospital(k);
    case "jail":
      return jail(k);
    case "casino":
      return dressCasino(k);
  }
}

function desk(k, slot, i, student, accent) {
  const { x, y: z } = slot;
  const w = student ? 32 : 40,
    depth = student ? 15 : 19;
  const center = z - depth / 2 - 5;
  k.shade(x, center, w * 0.8, depth, 0.26, 1.63);
  chair(k, x, z, student ? oak : accent);
  for (const sign of [-1, 1]) {
    k.box(x + sign * (w / 2 - 3), 5, center, 1.8, 7, depth - 2, iron);
    k.box(x + sign * (w / 2 - 3), 2, center, 2.4, 1, depth, walnut);
  }
  k.box(x, 8.3, center, w, 1.4, depth, ash);
  k.box(x, 7.2, center - depth / 2 + 1, w - 4, 2.5, 1.5, walnut);
  if (student) {
    k.box(x, 9.2, center, 14, 0.4, 10, colors[i], 0.08);
    for (const side of [-1, 1]) {
      k.box(x + 3.4 * side, 9.6, center, 6.4, 0.5, 9, white, 0, 0, 0.06 * side);
      for (const row of [-2, 0, 2]) k.box(x + 3.4 * side, 9.91, center + row, 4.5, 0.15, 0.35, steel);
    }
    k.box(x + 10, 9.4, center + 2, 0.7, 0.7, 8, brass, 0.2);
    k.box(x - 11, 9.7, center - 2, 6, 1.4, 8, colors[(i + 2) % colors.length], -0.14);
    k.box(x - 11, 10.44, center - 3, 4, 0.2, 1, linen, -0.14);
    return;
  }

  // The screen stands behind the keyboard, facing the resident and camera.
  const screen = center - 5;
  k.box(x, 9.4, screen, 9, 0.8, 5, iron);
  k.box(x, 11, screen, 2.4, 3.4, 2, steel);
  k.box(x, 16.4, screen, 19, 10.5, 1.5, iron);
  k.box(x, 16.5, screen + 0.8, 17, 8.5, 0.25, i % 2 ? navy : "#e6f0e6");
  k.box(x - 6.5, 16.5, screen + 1, 3.5, 8, 0.2, "#558687");
  for (let n = 0; n < 4; n++) {
    if (i % 2) k.box(x + 2, 19 - n * 1.7, screen + 1, 7 + (n % 2) * 4, 0.55, 0.2, n % 2 ? ivory : "#80c6ac");
    else {
      const h = 1.7 + ((n * 3 + i) % 5);
      k.box(x - 3 + 3.2 * n, 13 + h / 2, screen + 1, 2.1, h, 0.2, colors[n]);
    }
  }
  k.box(x + 3, 9.1, center + 5, 24, 0.25, 7, teal);
  k.box(x, 9.5, center + 5, 15, 0.6, 4, linen);
  for (let n = -1; n <= 1; n++) k.box(x, 9.9, center + 5 + n * 1.15, 12, 0.2, 0.5, steel);
  k.ball(x + 11, 9.7, center + 5, 1.4, 1, 2, ivory);
  k.box(x + 14, 9.3, center - 4, 6, 0.6, 8, colors[i], -0.15);
  cup(k, x - 14, 9, center + 2, i % 2 ? brick : ivory);
}

function noticeboard(k, x, z) {
  k.box(x, 18, z, 42, 16, 2, walnut);
  k.box(x, 18, z + 1, 40, 14, 0.5, "#cb925c");
  for (let i = 0; i < 5; i++) {
    const cx = x - 15 + i * 7.5;
    k.box(
      cx,
      18 + (i % 2),
      z + 1.6,
      6,
      7.5,
      0.3,
      [linen, "#ffd679", "#aecac6"][i % 3],
      0,
      0,
      i % 2 ? 0.12 : -0.08,
    );
    k.ball(cx, 21 + (i % 2), z + 2, 0.7, 0.7, 0.7, brick);
  }
}

function locker(k, x, z) {
  k.box(x, 11.5, z, 12, 20, 9, "#718889");
  k.box(x, 11.5, z + 4.6, 10.5, 18.5, 0.5, "#adc1bd");
  for (const h of [17, 18.5]) k.box(x, h, z + 5, 7, 0.6, 0.4, iron);
  k.box(x + 3, 11.5, z + 5.2, 1, 3, 0.8, iron);
}

function workroom(k, b, accent) {
  const [w, d] = roomSize(b),
    back = -d / 2;
  const student = b.type === "school";
  const scheme = b.id === "office-2" ? "#ab6945" : accent;
  for (const [i, slot] of deskSlots(b).entries()) desk(k, slot, i, student, scheme);
  if (student) {
    for (const side of [-1, 1]) windowBay(k, side * w * 0.34, back);
    k.box(0, 17, back + 1, 76, 19, 2, walnut);
    k.box(0, 17, back + 2, 73, 16, 1, "#244b42");
    k.sign(-10, 17, back + 2.6, 44, 10, "A B C    1 2 3", "#244b42", ivory);
    for (const [a, c] of [
      [13, 22],
      [22, 31],
    ])
      k.beam(a, 12, back + 3, c, 12, back + 3, 0.7, white);
    k.beam(13, 12, back + 3, 22, 23, back + 3, 0.7, white);
    k.beam(22, 23, back + 3, 31, 12, back + 3, 0.7, white);
    k.box(0, 8, back + 3, 76, 1, 4, oak);
    k.box(21, 9, back + 3, 7, 1.4, 2, steel);
    // A bookcase and a small globe in the reading corner.
    k.box(-59, 7, back + 8, 34, 11, 10, oak);
    k.box(-59, 7, back + 13, 32, 8, 1, walnut);
    for (let i = 0; i < 10; i++)
      k.box(-73 + 3 * i, 6.5, back + 14, 2.6, 6.5 + (i % 3), 2, colors[i % colors.length]);
    k.cylinder(-61, 14, back + 9, 1, 4, 3, brass);
    k.ball(-61, 21, back + 9, 6, 6, 6, "#649fb3");
    k.ball(-59, 22, back + 13, 3, 2, 2, "#92ac61");
    plant(k, 69, back + 12);
  } else {
    noticeboard(k, 0, back + 1);
    if (b.type === "police") {
      windowBay(k, 41, back);
      for (let i = 0; i < 4; i++) locker(k, -66 + i * 12, back + 7);
      k.box(-26, 6, 40, 38, 9, 11, navy);
      k.box(-26, 11, 40, 41, 1.5, 13, ash);
      k.sign(-26, 6.5, 45.6, 29, 7, "POLICE", navy, ivory);
      k.box(-33, 12, 40, 8, 0.5, 10, white, -0.07);
      k.box(-22, 12.25, 39, 1, 1, 7, iron, 0.12);
      cup(k, -14, 11.75, 39, navy);
      k.box(56, 4, 20, 10, 3, 42, walnut);
      for (const z of [6, 20, 34]) {
        k.box(56, 5.8, z, 11, 1.8, 13, navy);
        k.box(61, 9, z, 2, 8, 13, navy);
        k.box(61, 13, z, 2, 0.7, 13, steel);
      }
      k.box(43, 5, 12, 10, 7, 12, oak);
      k.box(43, 9, 12, 7, 1.1, 9, teal, 0.07);
      k.box(43, 10, 12, 6, 1, 8, ivory, -0.2);
      plant(k, 66, -17);
      // Gold badge emblem over the public counter.
      k.cylinder(-73, 20, 0, 11, 11, 1, navy, 12, 0, 0, Math.PI / 2);
      k.cylinder(-72, 20, 0, 8, 8, 1, brass, 6, 0, 0, Math.PI / 2);
      k.cylinder(-71, 20, 0, 4, 4, 1, navy, 6, 0, 0, Math.PI / 2);
    } else {
      // Shared filing wall and copier.
      windowBay(k, 40, back);
      for (let i = 0; i < 4; i++) locker(k, -83 + i * 12, back + 7);
      k.box(70, 7, back + 8, 18, 11, 13, steel);
      k.box(70, 15, back + 8, 20, 6, 14, white);
      k.box(70, 15, back + 15, 15, 2, 1, iron);
      k.box(70, 15, back + 18, 11, 0.4, 6.5, linen);
      k.box(70, 18.4, back + 8, 16, 1, 11, iron);
      plant(k, 86, 55, 1.5, 0.85);
    }
  }
  plant(k, -w / 2 + 11, d / 2 - 11);
}


function hospital(k) {
  for (const x of [-49, 0, 49]) {
    windowBay(k, x, -59);
    bed(k, x, -17, "#89c9b6", steel);
    k.box(x + 17, 5.8, -29, 11, 8.6, 10, teal);
    k.box(x + 17, 10.4, -29, 12, 1, 11, white);
    k.box(x + 17, 16, -31, 12, 10, 4, white);
    k.box(x + 17, 16, -28.8, 10, 8, 0.6, navy);
    const trace = [
      [-4, 0],
      [-2, 0],
      [-1, 2],
      [1, -2],
      [2, 0],
      [4, 0],
    ];
    for (let i = 1; i < trace.length; i++) {
      const [a, c] = trace[i - 1],
        [u, v] = trace[i];
      k.beam(x + 17 + a, 16 + c, -28.3, x + 17 + u, 16 + v, -28.3, 0.5, "#84e89b");
    }
    k.cylinder(x - 15, 2, -28, 2, 4, 1, steel);
    k.cylinder(x - 15, 13, -28, 0.6, 0.6, 22, iron);
    k.box(x - 15, 24, -28, 7, 0.8, 0.8, iron);
    k.box(x - 13, 20.5, -28, 4, 6, 2, "#cef4f0");
    k.beam(x - 13, 18, -28, x - 10, 6, -20, 0.45, steel);
  }
  for (const x of [-24, 24]) {
    k.box(x, 11, -37, 1.2, 19, 38, "#80bebc");
    k.box(x, 21, -37, 2, 1, 39, steel);
    for (let i = 0; i < 6; i++) k.box(x + 0.75, 11, -52 + 6 * i, 0.9, 19, 2, "#a2d2c6");
  }
  k.box(0, 6, 37, 89, 9, 12, teal);
  k.box(0, 11, 37, 92, 1.5, 14, ivory);
  k.box(0, 6.5, 43.5, 3, 7, 1, white);
  k.box(0, 6.5, 43.5, 8, 3, 1.1, white);
  for (const x of [-21, 21]) {
    k.box(x, 12.2, 37, 10, 0.8, 8, steel, 0.1);
    k.box(x, 12.8, 37, 8, 0.5, 7, white, 0.1);
    plant(k, x * 3, 42);
  }
  for (let i = 0; i < 3; i++) {
    k.cylinder(31 + i * 4, 14, 37, 1.6, 1.6, 4.5, white);
    k.cylinder(31 + i * 4, 16.5, 37, 1.7, 1.7, 1, colors[i]);
  }
  k.box(-35, 14, 37, 10, 5, 5, white);
  k.box(-35, 15, 39.8, 7, 1.1, 0.8, teal);
  k.box(-35, 16.8, 37, 8, 0.6, 3, steel);
}

function jail(k) {
  for (const x of [-42, -1, 40]) {
    bed(k, x, -21, "#899c99", iron);
    k.box(x, 20, -54, 24, 10, 2, iron);
    k.glass(x, 20, -52.8, 21, 8, 0.6, "#a3c6c3");
    for (let i = -2; i <= 2; i++) k.box(x + i * 4, 20, -52, 0.8, 9, 0.8, iron);
    k.box(x, 20, 20, 41, 1.6, 1.6, iron);
    k.box(x, 10, 20, 41, 0.8, 1, steel);
    for (let i = -4; i <= 4; i++) k.box(x + i * 4, 11, 20, 0.8, 19, 0.8, iron);
    k.box(x + 12, 10.5, 20.6, 4, 4, 1, walnut);
    k.box(x + 12, 10.5, 21.3, 1, 2, 0.6, brass);
  }
  for (const x of [-62.5, -21.5, 19.5, 60.5]) {
    k.box(x, 20, -17, 1.6, 1.6, 75, iron);
    k.box(x, 2, -17, 1.6, 1, 75, iron);
    for (let z = -52; z <= 20; z += 6) k.box(x, 11, z, 1, 19, 1, iron);
  }
  // Low lockers keep the cell fronts visible from the street side.
  for (const x of [-53, -40, -27]) {
    k.box(x, 6, 35, 12.5, 9, 10, "#718889");
    k.box(x, 6, 40, 11, 7, 1, steel);
    k.box(x, 8, 40.6, 4, 0.7, 0.6, iron);
  }
}
