// Cutaway rooms use the simulation's X/Z floor plan. All furnishings are local
// to the lot, including seat centers used by the resident animation.
import { cafe, deskSlots, roomSize, homeBedSlots } from "../spaces.js";
import { homeStyle } from "../home-design.js";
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

function plant(k, x, z, y = 1.5, size = 1) {
  k.shade(x, z, 8 * size, 7 * size, 0.35, y + 0.12);
  k.cylinder(x, y + 3 * size, z, 4.6 * size, 3.2 * size, 6 * size, "#bd6443", 8);
  k.cylinder(x, y + 6 * size, z, 5 * size, 5 * size, 1.3 * size, "#ea9a6d", 8);
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 0.4;
    k.ball(
      x + Math.cos(angle) * 3 * size,
      y + (9 + (i % 3)) * size,
      z + Math.sin(angle) * 3 * size,
      2.8 * size,
      (4 + (i % 3)) * size,
      2.6 * size,
      ["#3f8261", "#7b9d51", "#639355"][i % 3],
    );
  }
  k.ball(x, y + 13 * size, z, 3 * size, 6 * size, 3 * size, "#9bb952");
}

function chair(k, x, z, color, facing = "north") {
  const dx = facing === "east" ? -1 : facing === "west" ? 1 : 0;
  const dz = facing === "north" ? 1 : 0;
  k.shade(x, z, 10, 9, 0.33, 1.63);
  k.cylinder(x, 1.95, z, 2.8, 4.5, 0.9, iron, 8);
  k.cylinder(x, 3.5, z, 1, 1, 3, iron, 8);
  k.box(x, 4.9, z, 10, 1.2, 10, color);
  k.box(x + dx * 5, 8.2, z + dz * 5, dx ? 1.5 : 10, 7, dz ? 1.5 : 10, color);
  k.box(x + dx * 5, 11.7, z + dz * 5, dx ? 1.6 : 10, 0.7, dz ? 1.6 : 10, walnut);
}

function cup(k, x, y, z, color = ivory) {
  k.cylinder(x, y + 1.35, z, 1.6, 1.25, 2.7, color, 10);
  k.cylinder(x, y + 2.72, z, 1.2, 1.2, 0.1, "#623a2d", 10);
  k.box(x + 1.65, y + 1.6, z, 1, 1.25, 0.7, color);
}

function bed(k, x, z, blanket, frame = walnut, width = 1) {
  k.shade(x, z, 20 * width, 28, 0.32, 1.61);
  k.box(x, 3, z, 21 * width, 3, 34, frame);
  k.box(x, 6, z - 17, 22 * width, 9, 2, frame);
  k.box(x, 4.7, z, 20 * width, 1.8, 33, white);
  k.box(x, 5.8, z + 4, 20.5 * width, 0.65, 25, blanket);
  k.box(x, 6.3, z - 7, 20.5 * width, 0.5, 3, linen);
  k.box(x, 6.3, z + 13, 20.5 * width, 0.5, 1, linen);
  k.ball(x, 6.2, z - 12, 8 * width, 1.5, 3.5, ivory);
  for (const side of [-1, 1]) k.box(x + side * 10 * width, 5, z + 4, 1, 2, 25, blanket);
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

const quiltColors = ["#d9a454", "#a65a47", "#658597", "#b5b26e"];
export function quiltColor(b, index) {
  if (index === 0) return homeStyle(b).fabric;
  const number = Number(b.id?.replace(/\D/g, "")) || 0;
  return quiltColors[(number + index - 1) % quiltColors.length];
}

function home(k, b) {
  const style = homeStyle(b), slots = homeBedSlots(b);
  const throwColor = quiltColor(b, 1);
  for (const slot of slots)
    bed(k, slot.x, slot.y, quiltColor(b, slot.index), walnut, slot.widthScale);
  for (const x of [-35, -9]) {
    k.box(x, 20, -43, 16, 12, 1.3, walnut);
    k.box(x, 20, -42.2, 14, 10, 0.6, ivory);
    k.box(x, 20, -41.8, 12, 8, 0.4, x === -35 ? throwColor : style.wall);
    k.cylinder(x + 2, 21, -41.4, 2, 2, 0.5, "#ffde89", 12, 0, Math.PI / 2);
    k.box(x - 1, 17.5, -41.3, 8, 2.1, 0.4, "#425c54");
  }
  if (slots.length <= 4) {
    k.box(-52, 5, -30, 10, 7, 11, oak);
    k.cylinder(-52, 11, -30, 0.65, 0.65, 5, brass);
    k.cylinder(-52, 15, -30, 2.6, 4, 5, "#ffd28b");
  }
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

  if (slots.length === 2) {
    // The two front sitting positions double as the home idle anchors.
    k.box(-27, 1.65, 23, 53, 0.3, 35, brick);
    k.box(-27, 1.86, 23, 50, 0.2, 32, "#f3cca1");
    k.box(-27, 2, 23, 46, 0.2, 28, style.wall);
    for (let i = -2; i <= 2; i++) k.box(-27 + i * 8, 2.15, 33, 4, 0.15, 4, ivory, Math.PI / 4);
    k.shade(-24, 20, 31, 16, 0.25, 2.22);
    k.box(-24, 4, 20, 43, 3, 15, style.sofa);
    k.box(-24, 8, 13, 43, 9, 4, style.wall);
    for (const side of [-1, 1]) {
      k.box(-24 + side * 9, 5.6, 21, 17.6, 1, 12, style.sofa);
      k.box(-24 + side * 20, 6.8, 21, 3.5, 6, 15, style.wall);
      k.box(-24 + side * 14, 9, 17, 7, 6, 2.8, side === 1 ? ivory : throwColor, 0, -0.2, side * 0.2);
    }
    k.box(-25, 4, 34, 16, 4, 6, walnut);
    k.box(-25, 6.4, 34, 20, 1, 8, ash);
    k.box(-29, 7.3, 34, 6, 0.8, 4.6, brick, 0.2);
    cup(k, -21, 6.9, 34);
  }
  diningTable(k, 35, 23, 7);
  cup(k, 35, 9, 27, teal);
  k.cylinder(35, 9.4, 21, 3.6, 3, 0.8, white);
  for (let i = -1; i <= 1; i++) k.ball(35 + i * 1.8, 10.5, 21 + (i % 2), 1.35, 1.4, 1.35, colors[i + 1]);
  chair(k, 25, 23, style.wall, "east");
  chair(k, 45, 23, style.wall, "west");
  plant(k, 52, 3);
  if (slots.length <= 4) plant(k, -51, 4, 1.5, 0.78);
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
      return restaurant(k);
    case "church":
      return church(k);
    case "hospital":
      return hospital(k);
    case "jail":
      return jail(k);
    case "casino":
      return casino(k);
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

function restaurant(k) {
  const board = "#21483e";
  k.box(0, 21, -73, 75, 14, 2, walnut);
  k.sign(0, 21, -71.9, 72, 11, "WILLOW CAFÉ   •   LUNCH $" + gameConfig.mealCost, board, ivory);
  for (const x of [-59, 57]) windowBay(k, x, -74);

  // Back counter, fresh ingredients and an oven under the burners.
  k.box(-92, 16, -71, 31, 1.6, 6, walnut);
  for (let i = 0; i < 5; i++) {
    const x = -104 + i * 6;
    k.cylinder(x, 20, -71, 2.2, 2.2, 6.4, colors[i]);
    k.cylinder(x, 23.4, -71, 2.35, 2.35, 0.8, brass);
    k.box(x, 20, -68.8, 3, 2, 0.4, linen);
  }
  kitchen(k, -24, -48, 12, 26, steel);
  const stove = cafe.stove.x;
  hob(k, stove, 11, -47, 34, 23, 2);
  k.box(stove, 6, -34, 30, 8, 1, steel);
  k.box(stove, 5, -33.4, 25, 4.6, 0.7, iron);
  for (let i = -1; i <= 1; i++) k.box(stove + i * 8, 8.7, -33, 3, 1.2, 1, iron);
  k.cylinder(stove + 8, 14, -41, 5.3, 5.1, 4, brick);
  k.cylinder(stove + 8, 16.3, -41, 4.5, 5.6, 1.3, linen);
  k.ball(stove + 8, 17, -41, 1.5, 1, 1.5, iron);
  k.box(cafe.kitchen.x, 11.6, -42, 25, 1.3, 12, oak);
  for (let i = 0; i < 5; i++)
    k.ball(-41 + (i % 3) * 4, 14, -44 + Math.floor(i / 3) * 4, 2, 2, 2, i % 2 ? brick : "#91ab4a");
  k.box(-26, 12.8, -43, 2, 0.5, 7, steel, -0.2);
  k.box(-25, 13, -38, 1.5, 0.9, 4, iron, -0.2);
  sink(k, 10, 11, -46);
  for (let i = 0; i < 3; i++) k.cylinder(40 + i * 7, 14, -49, 3, 3, 6, [white, teal, brass][i]);
  k.box(89, 15, -55, 32, 27, 24, "#c1d0ca");
  for (const side of [-1, 1]) {
    k.box(89 + side * 8, 15, -42, 15.3, 26, 2, white);
    k.box(89 + side * 3, 16, -40, 1.4, 9, 2, iron);
  }

  k.box(-15, 6, -9, 178, 9, 14, board);
  k.box(-15, 10.4, -9, 180, 1.2, 16, ash);
  k.box(-15, 3, -1.8, 178, 1, 1, brass);
  for (let i = -100; i <= 70; i += 10) k.box(i, 6, -1.7, 1.2, 7, 0.9, teal);
  // Two-group espresso machine, pastry board and payment terminal.
  k.box(-83, 16, -11, 23, 10, 7, steel);
  k.box(-83, 20, -8, 24, 4, 9, brick);
  k.box(-83, 11.3, -6, 24, 0.6, 8, iron);
  for (const x of [-88, -78]) {
    k.cylinder(x, 17.2, -5, 1.5, 1.2, 2, brass);
    cup(k, x, 11.6, -5);
    cup(k, x, 22, -8);
  }
  k.box(-54, 11.6, -8, 19, 1.2, 10, walnut);
  for (let i = 0; i < 3; i++) k.ball(-60 + 6 * i, 13, -8, 2.8, 2, 3.7, "#e49b4a");
  const till = cafe.counter.x;
  k.box(till, 11.9, -9, 14, 1.8, 10, iron);
  k.box(till, 15, -9, 3, 6, 2, steel);
  k.box(till, 18, -9, 15, 8, 2, iron);
  k.box(till, 18, -7.9, 13, 6, 0.3, "#9fdbd4");
  k.box(till, 10.4, -21, 15, 1.2, 10, ash);
  k.box(till, 11.4, -21, 12, 0.8, 7, iron);
  for (let i = 0; i < 3; i++) k.box(till, 11.9, -23 + i * 2, 10, 0.3, 1, steel);
  plant(k, 39, -9, 11, 0.55);
  for (const q of cafe.queue) k.box(q.x, 1.6, q.y, 9, 0.2, 1.7, teal);

  for (const { x, y: z } of cafe.tables) {
    diningTable(k, x, z, 12);
    k.cylinder(x, 11.4, z - 7, 1.4, 2, 4.8, teal);
    for (const i of [-1, 0, 1]) {
      k.beam(x, 13, z - 7, x + i * 2, 16 - i * i, z - 7, 0.4, "#668f55");
      k.ball(x + i * 2, 16 - i * i, z - 7, 1.2, 1.2, 1.2, i ? brick : brass);
    }
    cup(k, x - 5, 9, z + 8);
    k.box(x + 5, 9.2, z + 7.8, 4, 0.3, 4.6, linen);
    k.box(x + 5, 9.5, z + 7.8, 0.7, 0.4, 4, iron);
  }
  for (const s of cafe.seats) chair(k, s.x, s.y, brick, s.facing);
  for (const x of [-103, 103]) plant(k, x, 61, 1.5, 1.2);
}

function church(k) {
  // Jewel-toned clerestory, raised altar, candles and a processional runner.
  for (const x of [-50, -29, 29, 50]) {
    k.box(x, 17, -54, 17, 23, 2, walnut);
    for (const side of [-1, 1])
      for (let j = 0; j < 3; j++)
        k.glass(
          x + side * 3.7,
          10 + j * 7,
          -52.8,
          6.3,
          6.3,
          0.6,
          ["#c35547", "#497d9f", "#e9bb58"][(j + (side > 0 ? 1 : 0)) % 3],
        );
    k.box(x, 17, -52, 5, 5, 1, ivory, 0, 0, Math.PI / 4);
  }
  for (const z of [-34, 0, 33]) {
    k.box(-71, 17, z, 2, 23, 19, walnut);
    for (const side of [-1, 1])
      k.glass(-69.6, 17, z + side * 4, 1, 21, 7, side === 1 ? "#cc8459" : "#46798f");
    k.box(-69, 15, z, 1, 1.5, 18, walnut);
  }
  // Split the runner around the central kneelers, leaving a clear way in.
  k.box(0, 1.75, 9, 35, 0.4, 90, "#ad3438");
  for (const x of [-14, 14]) k.box(x, 2, 9, 0.9, 0.2, 90, brass);
  k.box(0, 2.3, -40, 88, 2, 29, "#ccad82");
  k.box(0, 4, -42, 72, 2, 25, ivory);
  k.box(0, 8, -41, 34, 6, 12, walnut);
  k.box(0, 11.5, -41, 38, 1.6, 14, white);
  k.box(0, 12.5, -41, 10, 0.5, 14, "#9a3032");
  k.box(0, 9, -34, 10, 7, 0.5, "#9a3032");
  k.box(0, 18, -52, 3, 22, 3, brass);
  k.box(0, 22, -52, 15, 3, 3, brass);
  for (const x of [-14, -10, 10, 14]) {
    k.cylinder(x, 15.5, -42, 1, 1, 6, white);
    k.ball(x, 19.5, -42, 0.9, 1.6, 0.9, "#ffae36");
  }
  for (const x of [-28, 28]) plant(k, x, -42, 5);
  for (const z of [-7, 17, 41]) {
    // Five seats per row. Keep the central kneeler low to see the altar.
    k.box(0, 3.5, z, 9, 3, 7, walnut);
    k.box(0, 5, z, 10, 1.5, 8, "#ca8052");
    for (const x of [-35, 35]) {
      const w = 38;
      k.box(x, 5, z, w, 1.3, 10, oak);
      k.box(x, 8, z + 5, w, 7, 1.8, walnut);
      k.box(x, 11.6, z + 5, w + 1, 1, 2, oak);
      for (const side of [-1, 1]) k.box(x + side * (w / 2 - 1), 5, z, 2, 7, 12, walnut);
      k.box(x, 5.8, z, w - 4, 0.5, 7, "#a8593f");
    }
  }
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

function casino(k) {
  const red = "#a72d46";
  k.box(0, 16, -54, 44, 23, 2, brass);
  k.sign(0, 16, -52.8, 42, 21, "CASINO", "#4b2335", "#f6cf80");
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = side * (32 + i * 15);
      k.box(x, 13, -47, 14, 23, 11, walnut);
      k.box(x, 18, -41, 13, 12, 2, brass);
      k.box(x, 18, -39.8, 11, 10, 0.5, iron);
      k.box(x, 10, -39, 14, 4, 7, red);
      for (let j = -1; j <= 1; j++) {
        k.box(x + 3.4 * j, 18, -39.3, 3, 6, 0.8, white);
        k.box(x + 3.4 * j, 18, -38.8, 1.8, 1.8, 0.5, j === 0 ? teal : red, 0, 0, Math.PI / 4);
      }
      k.ball(x, 25, -47, 3, 3, 3, brass);
    }
    const x = side * 34;
    k.cylinder(x, 5, -4, 12, 14, 7, walnut);
    k.cylinder(x, 8, -4, 22, 22, 2, brass, 16);
    k.cylinder(x, 9.2, -4, 20, 20, 1, "#106448", 16);
    for (let i = -2; i <= 2; i++) {
      const cx = x + i * 5;
      k.box(cx, 9.9, -4, 4.4, 0.4, 7, white);
      k.box(cx, 10.2, -4, 2, 0.3, 2, i % 2 ? red : iron, Math.PI / 4);
      for (let j = 0; j < 3; j++) k.cylinder(cx, 10.1 + j * 0.8, 6, 2, 2, 0.8, j % 2 ? ivory : colors[i + 2]);
    }
    for (const offset of [-27, 27]) chair(k, x + offset, -4, red, offset > 0 ? "west" : "east");
    plant(k, side * 63, 42);
  }
}
