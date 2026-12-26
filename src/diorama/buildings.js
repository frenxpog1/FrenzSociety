import { roomSize } from "../spaces.js";
import { toPixels } from "../layout.js";

const cream = "#fff1d0",
  stone = "#d4bfa1",
  iron = "#354652",
  oak = "#875036";
const brass = "#f3b958",
  brassDark = "#af6d31",
  glazing = "#507988";
const clay = ["#b26046", "#914b39", "#c57c5b"];
const slate = ["#495968", "#3b4c5d", "#677e8b"];
const copper = ["#48796f", "#345d59", "#699585"];
const wine = ["#944444", "#693643", "#c36349"];
const spruce = ["#366057", "#264b48", "#689379"];
const sides = [-1, 1];
const quarter = Math.PI / 2;

// All dimensions are in simulation units. Z points to the street entrance.
// Roof ridges run east-west unless 'cross' turns the whole assembly 90°.
function details(k) {
  function roof(x, y, z, w, rise, d, wall, tile, cross = false, small = false) {
    const run = (cross ? w : d) / 2,
      span = cross ? d : w;
    const turn = cross ? quarter : 0;
    const overhang = small ? 2 : 4;
    const pitch = Math.atan(rise / run);
    const length = Math.hypot(run, rise) * (1 + overhang / run);
    const width = span + overhang * 2;
    const top = y + rise;
    function local(u, v, height, a, b, c, color, tilt = 0) {
      k.box(x + (cross ? v : u), height, z + (cross ? -u : v), a, b, c, color, turn, tilt);
    }
    k.gable(x, y, z, span, rise, run * 2, wall, turn);
    const finish = small ? 1.6 : 2.7;
    for (const s of sides) {
      const edge = (run + overhang) * s;
      const drop = rise * (1 + overhang / run);
      local(0, edge / 2, top - drop / 2, width, finish, length, tile[0], pitch * s);
      local(0, edge, top - drop - 0.5, width + 1, finish + 1, 2, tile[1]);
      // Pale verge boards and shadow lines between courses of tile.
      for (const end of sides)
        local((end * width) / 2, edge / 2, top - drop / 2 - 1, 1.5, finish + 2, length + 1, cream, pitch * s);
      if (!small || s === 1) {
        const rows = Math.floor(length / 5.5);
        for (let j = 1; j < rows; j++) {
          const t = j / rows;
          local(
            0,
            edge * t,
            top - drop * t + finish * 0.57,
            width - 1,
            0.85,
            0.95,
            tile[1],
            pitch * s,
          );
          // Short, sun-bleached replacement tiles in alternating courses.
          if (!small && s > 0 && j % 2) {
            const u = (Math.sin(31 * j + x + width) * 0.42) * width;
            local(u, edge * t, top - drop * t + finish * 0.76, 7 + (j % 5), 0.48, 2, tile[2], pitch);
          }
        }
      }
    }
    local(0, 0, top + 1, width + 2, finish + 0.8, finish * 1.65, tile[2]);
  }

  function windowPane(x, y, z, w, h, trim = cream, side = false, divided = true, pane = glazing) {
    const angle = side ? quarter : 0;
    function part(offset, dy, a, b, c, color, lit = false) {
      const X = x + (side ? offset : 0),
        Z = z + (side ? 0 : offset);
      if (lit) k.glass(X, y + dy, Z, a, b, c, color, angle);
      else k.box(X, y + dy, Z, a, b, c, color, angle);
    }
    part(0.6, 0, w + 2.6, h + 2.6, 2.2, trim);
    part(1.7, 0, w, h, 0.6, pane, true);
    part(2, -h / 2 - 1, w + 4, 1.8, 3.7, stone);
    if (divided) {
      part(2.2, 0, 1.1, h, 0.6, trim);
      part(2.2, h * 0.2, w, 1, 0.6, trim);
    }
  }

  function entry(z, color, wide = true, x = 0) {
    const w = wide ? 23 : 14;
    k.box(x, 1.1, z + 7, w + 13, 2.2, 14, stone);
    k.box(x, 2.8, z + 4, w + 9, 1.6, 9, cream);
    k.box(x, 15, z + 0.9, w + 4, 25, 3.1, cream);
    k.box(x, 14.4, z + 2, w, 22, 2, color);
    for (const s of wide ? sides : [0]) {
      const cx = x + (s * w) / 4;
      k.glass(cx, 19, z + 3.2, (wide ? w / 2 : w) - 3, 9, 0.9, "#619199");
      k.box(cx, 9, z + 3.2, (wide ? w / 2 : w) - 4, 6, 0.8, oak);
      k.ball(x + (wide ? s * 2 : 5), 13, z + 3.9, 0.85, 0.85, 0.85, brass);
    }
    if (wide) k.box(x, 14.5, z + 3.1, 0.9, 22, 1, brassDark);
    const lamp = x - w / 2 - 4.5;
    k.box(lamp, 19, z + 1.4, 3, 6.5, 2.8, iron);
    k.glass(lamp, 19, z + 3, 3.1, 4, 2.4, "#fff0ba");
    k.box(lamp, 21.5, z + 3, 4, 1.4, 3.6, iron);
  }

  function chimney(x, top, z) {
    k.box(x, top - 13, z, 11, 26, 9, "#a65c45");
    k.box(x, top - 3, z, 12, 2, 10, "#7c4836");
    k.box(x, top, z, 14, 2, 12, stone);
    for (const s of sides) {
      k.cylinder(x + s * 3, top + 3, z, 2.1, 2.5, 5, clay[0], 8);
      k.cylinder(x + s * 3, top + 5.6, z, 1.5, 1.5, 0.25, iron, 8);
    }
  }

  function flowers(x, y, z, w, bloom = "#f26451") {
    k.box(x, y, z, w, 4.5, 5.5, "#99543a");
    k.box(x, y + 2, z, w + 1, 1.2, 6.5, "#ce7950");
    k.ball(x, y + 3, z, w * 0.53, 3, 4, "#4c8040");
    for (let i = -2; i <= 2; i++)
      k.ball(x + i * w * 0.19, y + (i % 2 ? 5.5 : 4.5), z + 2, 1.8, 1.6, 1.8, i % 2 ? bloom : "#ffdb81");
  }

  function topiary(x, y, z, size = 1) {
    k.cylinder(x, y + 3 * size, z, 6 * size, 4.2 * size, 6 * size, "#b46a48", 8);
    k.cylinder(x, y + 6 * size, z, 6.6 * size, 6.6 * size, 1.8 * size, "#dd9063", 8);
    k.cylinder(x, y + 9 * size, z, 1 * size, 1.2 * size, 6 * size, oak, 6);
    k.ball(x, y + 15 * size, z, 7 * size, 9 * size, 7 * size, "#558a45");
    k.ball(x + 1 * size, y + 20 * size, z, 5 * size, 5 * size, 5 * size, "#84aa46");
  }

  function plaque(x, y, z, w, h, text, bg = iron, fg = cream) {
    k.box(x, y, z, w + 2, h + 2, 2, brass);
    k.sign(x, y, z + 1.1, w, h, text, bg, fg, 0, true);
  }

  function parapet(x, y, z, w, d, color, interior = "#718384") {
    k.box(x, y, z, w, 3, d, color);
    k.box(x, y + 1.6, z, w - 7, 0.8, d - 7, interior);
    for (const s of sides) {
      k.box(x, y + 3, z + s * (d / 2 - 1.6), w, 4, 3, color);
      k.box(x + s * (w / 2 - 1.6), y + 3, z, 3, 4, d - 6, color);
    }
  }

  function roofVent(x, y, z) {
    k.box(x, y + 3, z, 18, 6, 17, "#b2bbaf");
    k.box(x, y + 6.4, z, 19, 1, 18, "#dce1d4");
    k.cylinder(x, y + 7, z, 6.7, 6.7, 0.6, iron);
    for (let i = -2; i <= 2; i++) k.box(x, y + 7.4, z + 2.5 * i, 12, 0.5, 0.9, "#879b9d");
  }

  function lightwell(x, y, z, w, d) {
    k.box(x, y + 1.6, z, w + 3, 3, d + 3, iron);
    k.box(x, y + 3.1, z, w, 2, d, "#6999a8");
    for (let i = 0; i <= 4; i++) k.box(x + w * (i / 4 - 0.5), y + 4, z, 1.4, 1.5, d, cream);
    for (let i = -1; i <= 1; i++) k.box(x, y + 4, z + (d * i) / 2, w + 1.5, 1.7, 1.4, cream);
  }

  return { roof, windowPane, entry, chimney, flowers, topiary, plaque, parapet, roofVent, lightwell };
}

const cottages = [
  ["#f2d7ac", clay, "#40685f"],
  ["#d99370", slate, "#5e4741"],
  ["#e9e5bf", copper, "#b14a38"],
  ["#b7c4a7", wine, "#36595b"],
  ["#f0bd89", slate, "#507576"],
  ["#fff1d3", clay, "#608997"],
  ["#dfaa86", spruce, "#924234"],
];

function cottage(k, b, part, index) {
  const { roof, windowPane, entry, chimney, flowers, topiary } = part;
  const [plaster, tile, accent] = cottages[index % cottages.length];
  const shutters =
    { willow: "#507867", terracotta: "#a34d36", coastal: "#51779a" }[b.interiorStyle] || accent;
  const gableSide = index % 2 === 0 ? -1 : 1;
  const height = [36, 45, 38, 41][index % 4];
  const rise = [31, 19, 25][index % 3];
  const bay = gableSide * 32;
  const other = -bay;
  const chalet = index % 4 === 2;
  const villa = index % 4 === 1;

  k.box(0, height / 2, -4, 108, height, 76, plaster);
  k.box(0, 2.5, -4, 111, 5, 79, "#a58e73");
  k.box(0, height - 3, -4, 110, 4, 78, oak);
  for (const s of sides) {
    k.box(s * 52.5, height / 2, 34, 3, height, 3, cream);
    k.box(54, height / 2, -4 + 36 * s, 3, height, 3, cream);
    windowPane(54, 19, -4 + 18 * s, 16, 18, cream, true);
  }
  if (chalet) {
    roof(0, height, -4, 108, 36, 76, plaster, tile, true);
    chimney(-20, height + 38, -15);
    k.box(0, height, 35, 108, 3.5, 2, oak);
    windowPane(0, height + 14, 34, 20, 16, oak);
    for (const s of sides) {
      k.box(s * 18, height + 11, 35, 3, 23, 2.5, oak);
      k.beam(s * 18, height, 35, s * 35, height + 11, 35, 2.6, oak);
      k.box(s * 47, 15, 44, 3, 30, 3, oak);
      k.box(s * 30, 10, 45, 36, 2, 2, oak);
      for (let i = 0; i < 7; i++) k.box(s * (16 + i * 4.5), 5, 45, 1.4, 9, 1.4, cream);
    }
  } else {
    roof(0, height, -4, 108, rise, 76, plaster, tile);
    chimney(-gableSide * 39, height + rise + 12, -12);
    // A round attic light in the east gable.
    k.cylinder(54.8, height + 9, -4, 6, 6, 2.5, cream, 16, 0, 0, quarter);
    k.cylinder(56.2, height + 9, -4, 4.4, 4.4, 0.8, glazing, 16, 0, 0, quarter);
    k.box(56.8, height + 9, -4, 0.7, 9, 1, cream);
    k.box(56.8, height + 9, -4, 0.7, 1, 9, cream);
  }

  function shuttered(x, z) {
    windowPane(x, 20, z, 19, 16, cream);
    for (const s of sides) {
      k.box(x + 13.7 * s, 20, z + 1, 5.5, 18, 2.1, shutters);
      for (const t of sides) k.box(x + 13.7 * s, 20 + 6 * t, z + 2.2, 5.6, 1.3, 1, oak);
    }
    flowers(x, 8, z + 3, 20, index % 2 ? "#ea525f" : "#ef8664");
  }
  shuttered(other, 34);

  if (chalet) {
    shuttered(bay, 34);
  } else if (villa) {
    // An Italianate square bay with a glazed belvedere and copper cap.
    k.box(32, 30, 24, 38, 60, 39, plaster);
    k.box(32, 36, 24, 40, 3, 41, cream);
    k.box(32, 59, 24, 42, 4, 43, cream);
    shuttered(32, 43.5);
    windowPane(32, 48, 43.5, 22, 13);
    windowPane(51, 48, 32, 15, 13, cream, true);
    k.cylinder(32, 70, 24, 3, 33, 19, tile[0], 4, quarter / 2);
    k.ball(32, 80, 24, 2.5, 2.5, 2.5, brass);
  } else if (index % 3 === 2) {
    // The upper dormer opens onto a small timber balcony.
    k.box(bay, height + 4, 23, 26, 21, 26, plaster);
    roof(bay, height + 14.5, 23, 26, 10, 26, plaster, tile, true, true);
    windowPane(bay, height + 7, 36, 16, 14);
    k.box(bay, height - 3, 40, 32, 2.4, 12, oak);
    k.box(bay, height + 5, 45, 32, 1.6, 1.7, oak);
    for (let i = -3; i <= 3; i++) k.box(bay + i * 5, height + 1, 45, 1.4, 8, 1.4, cream);
    shuttered(bay, 34);
  } else {
    const eave = height + (index % 3 === 1 ? 6 : 0);
    k.box(bay, eave / 2, 31, 36, eave, 26, plaster);
    k.box(bay, 2.6, 41, 37, 5.2, 8, stone);
    roof(bay, eave, 27, 36, 17, 34, plaster, tile, true, true);
    k.box(bay, eave - 1, 44.5, 36, 2.8, 2, oak);
    k.box(bay, eave + 7, 44.5, 2.5, 15, 2, oak);
    for (const s of sides) k.beam(bay + 13 * s, eave, 44.5, bay, eave + 8, 44.5, 1.8, oak);
    shuttered(bay, 44);
  }
  entry(34, shutters, false);
  for (const s of sides) {
    k.box(s * 11, 15, 45, 2.2, 29, 2.2, cream);
    k.box(s * 11, 4, 45, 3.6, 7, 3.6, stone);
  }
  k.box(0, 30, 41, chalet ? 104 : 26, 2.8, 17, tile[0], 0, 0.24);
  k.box(0, 28, 49, chalet ? 105 : 27, 2.2, 2, cream);
  topiary(-gableSide * 54, 0, 42, 0.82);
}

function school(k, part) {
  const { roof, windowPane, entry, topiary, plaque } = part;
  const brick = "#ba6246";
  // Brick wings and a central clock lantern.
  k.box(0, 29, -5, 155, 58, 90, brick);
  for (const y of [3, 32, 56]) k.box(0, y, -5, 158, y === 3 ? 6 : 3, 93, stone);
  roof(0, 58, -5, 155, 23, 90, brick, slate);
  for (const s of sides) {
    for (const y of [18, 44]) {
      for (const u of [29, 47, 65]) windowPane(u * s, y, 40, 11, 17);
      windowPane(77.5, y, -5 + s * 21, 18, 17, cream, true);
    }
    k.box(75 * s, 29, 40, 4, 58, 5, cream);
    topiary(s * 67, 0, 52, 1.25);
  }
  k.box(0, 36, 22, 39, 72, 60, "#d98352");
  for (const s of sides) {
    k.box(s * 17, 36, 52, 4, 72, 4, cream);
    windowPane(s * 6, 51, 52, 8, 16, cream, false, false);
  }
  for (const y of [31, 65, 71]) k.box(0, y, 30, 43, 3, 47, cream);
  entry(52, oak);
  plaque(0, 35, 54, 31, 8, "SCHOOL", spruce[1]);
  k.box(0, 86, 27, 30, 32, 30, cream);
  for (const s of sides) for (const t of sides) k.box(s * 14, 86, 27 + t * 14, 3, 31, 3, brick);
  for (const y of [75, 100]) k.box(0, y, 27, 35, 3, 35, stone);
  for (const east of [true, false]) {
    const face = (a, dy, d) => (east ? [d, 87 + dy, 27 - a] : [a, 87 + dy, 27 + d]);
    for (const [offset, radius, color] of [
      [15, 11.8, iron],
      [16, 10.5, brass],
      [17, 9.5, cream],
    ]) {
      k.cylinder(
        ...face(0, 0, offset),
        radius,
        radius,
        1.3,
        color,
        24,
        0,
        east ? 0 : quarter,
        east ? quarter : 0,
      );
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      k.box(...face(8 * Math.sin(a), 8 * Math.cos(a), 18), 1.3, 1.3, 0.75, iron, east ? quarter : 0);
    }
    // The moving hands are drawn with the actors in life.js.
  }
  k.cylinder(0, 111, 27, 3, 28, 20, copper[0], 4, quarter / 2);
  k.ball(0, 122, 27, 3.5, 3.5, 3.5, brass);
  k.cylinder(0, 131, 27, 0.7, 0.9, 18, iron, 8);
  k.box(7, 135, 27, 13, 8, 0.8, "#ef6747");
  k.box(16, 134, 29, 7, 8, 0.8, "#ca5037", -0.5);
}

function church(k, part) {
  const { roof, entry, topiary } = part;
  const lime = "#f3dcb4",
    ash = "#ba9b77";
  k.box(0, 28, -18, 130, 56, 58, lime);
  k.box(0, 33, 2, 60, 66, 96, cream);
  roof(0, 56, -18, 130, 25, 58, lime, slate);
  roof(0, 66, 2, 60, 31, 96, cream, slate, true);
  k.box(0, 3, -18, 134, 6, 62, ash);
  k.box(0, 3, 2, 64, 6, 100, ash);
  function lancet(x, z, east, pane) {
    const a = east ? quarter : 0;
    const forward = (d) => [x + (east ? d : 0), z + (east ? 0 : d)];
    for (const [offset, radius, color] of [
      [1, 7.6, ash],
      [2, 5.5, pane],
    ]) {
      const [X, Z] = forward(offset);
      k.cylinder(X, 38, Z, radius, radius, 2, color, 14, 0, east ? 0 : quarter, east ? quarter : 0);
      if (offset === 1) k.box(X, 27, Z, radius * 2, 23, 2, color, a);
      else k.glass(X, 27, Z, radius * 2, 23, 2, color, a);
    }
    const [X, Z] = forward(3.1);
    k.box(X, 29, Z, 1, 27, 1, stone, a);
    k.box(X, 34, Z, 11, 1.8, 1, brass, a);
    k.box(X, 15, Z, 17, 2, 3, ash, a);
  }
  for (const s of sides) {
    lancet(46 * s, 11, false, "#7799b2");
    lancet(65, -18 + 12 * s, true, "#547091");
    lancet(18 * s, 50, false, "#996485");
    lancet(30, 31 + s * 10, true, "#7592ac");
    k.box(s * 28, 25, 51, 6, 50, 9, stone);
    topiary(s * 44, 0, 41, 1.4);
  }
  entry(50, oak, false);
  k.cylinder(0, 26, 52, 8.3, 8.3, 3, oak, 18, 0, quarter);
  for (const [offset, r, color] of [
    [51, 13, ash],
    [52, 11, iron],
    [53, 9, "#648ca3"],
  ]) {
    k.cylinder(0, 51, offset, r, r, 2, color, 24, 0, quarter);
  }
  for (let i = 0; i < 6; i++) k.box(0, 51, 54.4, 1.2, 19, 1, brass, 0, 0, (Math.PI * i) / 6);
  // A square belfry with open arches and a visible bell.
  k.box(0, 54, 2, 34, 108, 34, lime);
  k.box(0, 105, 2, 39, 5, 39, ash);
  for (const s of sides) for (const t of sides) k.box(s * 14, 119, 2 + t * 14, 5, 25, 5, stone);
  k.cylinder(0, 120, 2, 4, 7, 12, brassDark);
  k.cylinder(0, 114, 2, 7, 9, 3, brass);
  k.ball(0, 111, 2, 2, 2, 2, brassDark);
  k.box(0, 132, 2, 39, 4, 39, cream);
  k.cylinder(0, 139, 2, 15, 28, 11, copper[1], 4, quarter / 2);
  k.cylinder(0, 160, 2, 1, 16, 40, copper[0], 8, Math.PI / 8);
  k.ball(0, 180, 2, 3.5, 3.5, 3.5, brass);
  k.box(0, 189, 2, 2, 16, 2, brass);
  k.box(0, 191, 2, 12, 2, 2, brass);
}

function cafe(k, part) {
  const { roof, windowPane, entry, chimney, flowers, topiary, plaque } = part;
  const render = "#e2bc89",
    stripe = "#a34333";
  // Leave a deep terrace in front of the dining room.
  k.box(0, 1.2, 51, 227, 2.4, 52, stone);
  for (let i = -7; i <= 7; i++) k.box(i * 15, 2.4, 51, 14.5, 0.7, 51, "#ecd6b1");
  k.box(0, 25, -19, 216, 50, 96, render);
  k.box(0, 46, -19, 220, 4, 99, spruce[1]);
  k.box(0, 7, -19, 219, 11, 99, spruce[0]);
  roof(0, 50, -19, 216, 32, 96, render, clay);
  chimney(-86, 93, -28);
  chimney(86, 93, -28);
  for (const z of [-19, 10]) windowPane(108, 23, z, 21, 22, spruce[1], true);
  // Kitchen delivery door on the east wall, with one open produce crate.
  // Both stay on the existing plinth, away from the public entrance.
  k.box(109, 15, -48, 3, 28, 19, stone);
  k.box(110.5, 14, -48, 1.5, 25, 16, spruce[1]);
  k.glass(111.5, 20, -48, 0.6, 8, 12, glazing);
  k.box(112, 12, -42, 1.3, 1, 2.5, brass);
  k.box(113, 30, -48, 12, 1.7, 24, spruce[0], 0, 0, -0.14);
  for (const y of [3, 5, 7]) {
    for (const side of sides) {
      k.box(114, y, -33 + side * 5, 8, 1.5, 0.55, oak);
      k.box(114 + side * 4, y, -33, 0.55, 1.5, 10, "#ba8350");
    }
  }
  for (const side of sides)
    for (let i = -1; i <= 1; i++) {
      k.ball(114 + side * 1.8, 7.2, -33 + i * 3, 1.7, 1.6, 1.7, i === 0 ? "#cc8539" : "#ae4632");
    }
  for (const s of sides) {
    for (const u of [37, 62, 87]) windowPane(s * u, 23, 29, 21, 22, spruce[1]);
    for (let i = 0; i < 13; i++) {
      const x = s * (23 + i * 6.5),
        color = i % 2 ? cream : stripe;
      k.box(x, 34, 39, 6.55, 1.8, 23, color, 0, 0.35);
      k.box(x, 28, 49.5, 6.55, 5, 1.6, color);
    }
    k.box(s * 51, 54, 3, 33, 23, 28, cream);
    roof(s * 51, 65.5, 3, 33, 12, 28, cream, spruce, true, true);
    windowPane(s * 51, 59, 17, 21, 10, spruce[1]);
    flowers(s * 51, 51, 20, 20);
    for (const u of [37, 85]) {
      const x = s * u,
        z = 60;
      k.cylinder(x, 8, z, 1, 2, 11, iron);
      k.cylinder(x, 13, z, 10, 10, 1.5, cream, 16);
      for (const side of sides) {
        k.box(x + 13 * side, 6, z, 6, 7, 8, oak);
        k.box(x + 16 * side, 13, z, 1, 9, 8, oak);
      }
      if (u === 85) {
        k.cylinder(x, 22, z, 0.8, 0.8, 20, oak, 8);
        k.cylinder(x, 32, z, 3, 18, 7, spruce[0], 10);
        k.cylinder(x, 29, z, 18.4, 18.4, 1.8, cream, 10);
        k.ball(x, 36, z, 1.3, 1.3, 1.3, brass);
      } else {
        // A shallow saucer, espresso cup and spoon at the inner tables.
        k.cylinder(x + s * 5, 14.1, z, 2.2, 2.2, 0.4, stone);
        k.cylinder(x + s * 5, 15.2, z, 1.5, 1, 2, cream);
        k.cylinder(x + s * 5, 16.2, z, 1.2, 1.2, 0.15, oak);
        k.box(x + s * 5, 14, z + 3.2, 4.4, 0.3, 0.6, iron, 0.16);
      }
    }
    topiary(s * 107, 2, 65);
  }
  entry(29, spruce[1]);
  plaque(0, 43, 34, 65, 13, "WILLOW CAFÉ", spruce[1]);
  k.box(0, 31, 36, 36, 3, 17, spruce[0], 0, 0.2);
  for (const s of sides) k.box(s * 16, 16, 42, 2.7, 28, 2.7, spruce[1]);
  k.box(11, 10, 70, 11, 15, 2, oak, 0, 0.15);
  k.sign(11, 12, 72, 10, 8, "MENU", iron, cream);
}

// Stepped offices mix an older masonry shopfront with a setback pavilion.
// The terrace alternates sides, changing the skyline across the river.
function office(k, part, variant) {
  const { entry, plaque, parapet, lightwell, roofVent, topiary, flowers } = part;
  const masonry = variant ? "#bc7454" : "#e3d1aa";
  const trim = variant ? "#3e535b" : "#477770";
  const facade = variant ? "#4c7083" : "#517d85";
  const wing = variant ? 1 : -1;
  for (let level = 0; level < 3; level++) {
    const top = level === 2,
      bottom = level * 33;
    const x = top ? 27 * wing : 0,
      z = top ? -17 : -5;
    const w = top ? 118 : 178,
      d = top ? 80 : 112;
    const front = z + d / 2,
      side = x + w / 2;
    k.box(x, bottom + 16.5, z, w, 33, d, masonry);
    k.box(x, bottom + 3, z, w + 3, 5, d + 3, trim);
    k.box(x, bottom + 31, z, w + 5, 3, d + 5, cream);
    k.glass(x, bottom + 18, front + 0.7, w - 5, 19, 1.7, facade);
    k.glass(side + 0.7, bottom + 18, z, 1.7, 19, d - 5, facade);
    for (let i = 0; i <= (top ? 8 : 12); i++) {
      const dx = x - w / 2 + 2 + (i * (w - 4)) / (top ? 8 : 12);
      const pylon = i % 2 === 0;
      k.box(dx, bottom + 17, front + 1.6, pylon ? 4 : 1.4, 26, pylon ? 5 : 1.6, pylon ? masonry : trim);
    }
    for (let j = 0; j <= (top ? 6 : 8); j++) {
      const dz = z - d / 2 + 2 + (j * (d - 4)) / (top ? 6 : 8);
      const pylon = j % 2 === 0;
      k.box(side + 1.6, bottom + 17, dz, pylon ? 5 : 1.6, 26, pylon ? 4 : 1.4, pylon ? masonry : trim);
    }
    k.box(x, bottom + 22, front + 1.7, w, 1.2, 1.3, trim);
    k.box(side + 1.7, bottom + 22, z, 1.3, 1.2, d, trim);
  }
  parapet(0, 65, -5, 184, 119, cream, "#bc956a");
  parapet(27 * wing, 99, -17, 127, 86, trim);
  if (variant) {
    // A louvered pergola shades the rooftop lounge below the solar array.
    for (const s of sides) for (const t of sides) k.box(-53 + s * 16, 81, -8 + t * 21, 2.5, 28, 2.5, oak);
    for (let i = -3; i <= 3; i++) k.box(-53 + i * 5.8, 96, -8, 3.6, 2.5, 51, "#da9b62");
    for (const s of sides) k.box(-53, 94, -8 + s * 21, 40, 2, 3, oak);
    for (let i = -1; i <= 1; i++) {
      const z = -14 + 19 * i;
      for (const s of sides) k.box(19 + s * 29, 105, z, 2, 8, 2, iron);
      k.box(19, 108, z, 67, 2, 18, cream, 0, 0.34);
      for (let cell = -2; cell <= 2; cell++) {
        k.box(19 + cell * 13, 109, z + 0.36, 12.4, 0.7, 16.8, "#315373", 0, 0.34);
      }
    }
  } else {
    lightwell(22 * wing, 101, -13, 51, 34);
  }
  for (const s of sides) {
    roofVent(67 * wing, 101, -12 + 12 * s);
    flowers(44 * s, 70, 47, 44);
    topiary(s * 74, 0, 60, 1.25);
    k.box(26 * s, 15, 63, 4, 29, 4, trim);
  }
  for (let i = -2; i <= 1; i++) topiary(-wing * 76, 67, i * 21 + 1);
  k.cylinder(-wing * 55, 75, -8, 2, 4, 14, iron, 8);
  k.cylinder(-wing * 55, 81, -8, 12, 12, 2, cream, 10);
  for (const s of sides) k.box(-wing * 55, 72, -8 + 14 * s, 9, 9, 8, trim);
  k.box(0, 15, 55, 35, 30, 10, trim);
  entry(60, trim);
  k.box(0, 30, 58, 61, 5, 19, trim);
  k.box(0, 33, 58, 63, 1.4, 20, cream);
  plaque(0, 32, 68, 46, 10, variant ? "OFFICE B" : "OFFICE A", trim);
}

function hospital(k, part) {
  const { parapet, entry, topiary, roofVent, lightwell, plaque } = part;
  const white = "#fff7dc",
    mint = "#3c998f",
    sea = "#317470";
  k.box(0, 35, -5, 154, 70, 99, white);
  for (const y of [5, 36, 67]) k.box(0, y, -5, 158, 5, 102, mint);
  for (const y of [21, 52]) {
    for (const s of sides) {
      k.glass(s * 49, y, 45, 50, 17, 2, "#5899a7");
      for (const u of [30, 42, 55, 67]) k.box(s * u, y, 46, 1.6, 18, 2.5, white);
      k.box(s * 49, y + 9, 46, 53, 2, 4, sea);
    }
    k.glass(77, y, -5, 2, 17, 90, "#5899a7");
    for (let i = -3; i <= 3; i++) k.box(78, y, -5 + i * 12, 3, 18, 2, white);
    k.box(78, y + 9, -5, 4, 2, 93, sea);
  }
  parapet(0, 70, -5, 160, 104, white);
  k.box(0, 38, 36, 44, 76, 33, sea);
  k.box(0, 75, 36, 47, 4, 36, white);
  k.glass(0, 56, 53, 26, 8, 3, white);
  k.glass(0, 56, 53, 8, 26, 3, white);
  entry(52.5, mint);
  k.box(0, 29, 57, 62, 4, 22, white);
  plaque(0, 34, 68, 55, 11, "HOSPITAL", sea);
  for (const s of sides) {
    k.box(28 * s, 14, 65, 3, 28, 3, sea);
    topiary(65 * s, 0, 55, 1.3);
    roofVent(-57, 72, -10 + s * 14);
  }
  lightwell(-22, 72, -17, 29, 39);
  // Rooftop landing pad.
  k.cylinder(36, 73, -6, 34, 34, 3, "#e3e8d7", 32);
  k.cylinder(36, 74.7, -6, 31, 31, 0.8, mint, 32);
  for (const s of sides) k.box(36 + s * 10, 75.5, -6, 7, 1, 34, white);
  k.box(36, 75.5, -6, 15, 1, 7, white);
}

function police(k, part) {
  const { roof, entry, windowPane, topiary, plaque } = part;
  const blue = "#37537a",
    block = "#dfcbaa";
  k.box(0, 30, -5, 140, 60, 89, block);
  roof(0, 60, -5, 140, 21, 89, block, slate);
  for (const y of [4, 32, 56]) k.box(0, y, -5, 143, 5, 92, blue);
  for (const s of sides) {
    for (const y of [18, 45]) {
      for (const u of [35, 57]) windowPane(s * u, y, 39.5, 13, 15, cream);
      windowPane(70, y, -5 + 21 * s, 17, 16, cream, true);
    }
    k.box(s * 20, 20, 53, 5, 40, 5, cream);
    k.box(s * 20, 4, 53, 7, 8, 7, stone);
    topiary(60 * s, 0, 50);
  }
  entry(39.5, blue);
  k.box(0, 37, 46, 53, 7, 22, blue);
  plaque(0, 37, 57, 47, 11, "POLICE", blue);
  k.box(0, 48, 45, 50, 14, 20, block);
  roof(0, 55, 32, 50, 16, 46, cream, slate, true, true);
  k.cylinder(0, 55, 56, 10, 10, 3, brass, 6, 0, quarter);
  k.cylinder(0, 55, 58, 7.5, 7.5, 1.5, blue, 6, 0, quarter);
  k.sign(0, 55, 59, 10, 10, "★", blue, brass);
  k.cylinder(-49, 91, -15, 1, 2, 43, iron, 8);
  for (const dy of [-7, 0, 7]) k.box(-49, 99 + dy, -15, 16, 1, 1, iron);
  k.ball(-49, 113, -15, 1.8, 1.8, 1.8, "#fc7247");
}

function jail(k, part) {
  const { entry, parapet, roofVent, lightwell, plaque } = part;
  const brick = "#a77f67",
    concrete = "#c3ba9f";
  k.box(0, 23, -6, 128, 46, 86, brick);
  parapet(0, 46, -6, 132, 90, concrete);
  roofVent(-33, 48, -22);
  roofVent(-10, 48, -22);
  lightwell(26, 48, -12, 30, 28);
  for (const s of sides) {
    const x = 53 * s;
    k.box(x, 31, 34, 28, 62, 31, concrete);
    k.box(x, 56, 34, 32, 4, 35, iron);
    k.glass(x, 64, 34, 30, 13, 32, glazing);
    for (const a of sides) for (const t of sides) k.box(x + 15 * a, 64, 34 + 16 * t, 2, 13, 2, iron);
    k.box(x, 72, 34, 36, 4, 38, iron);
    k.cylinder(x, 80, 34, 5, 25, 13, slate[0], 4, quarter / 2);
    for (const y of [14, 33]) {
      k.box(x, y, 49.7, 16, 10, 2.5, iron);
      k.box(x, y - 5, 51, 18, 2, 3, stone);
      for (let i = -2; i <= 2; i++) k.box(x + i * 3, y, 51, 1, 10, 1, concrete);
    }
    k.box(26 * s, 22, 38, 6, 44, 4, concrete);
  }
  for (const z of [-34, -11, 12]) {
    k.box(64, 27, z, 3, 15, 16, iron);
    for (let i = -2; i <= 2; i++) k.box(66, 27, z + i * 3, 1, 15, 1, concrete);
  }
  entry(37, iron);
  plaque(0, 34, 39, 41, 10, "TOWN JAIL");
}

function casino(k, part) {
  const { entry, plaque, parapet, roofVent, topiary } = part;
  const plum = "#603c52",
    velvet = "#aa3e4c",
    gold = "#ffce69";
  k.box(0, 29, -5, 138, 58, 92, plum);
  parapet(0, 58, -5, 144, 99, gold, plum);
  for (const y of [7, 42, 51]) k.box(0, y, -5, 141, 2, 95, brassDark);
  for (const s of sides) {
    roofVent(48 * s, 60, -29);
    k.box(50 * s, 33, 33, 31, 66, 23, velvet);
    k.glass(50 * s, 27, 45, 24, 22, 2, "#6a4255");
    for (let i = -2; i <= 2; i++) k.box(50 * s + i * 6, 36, 46, 2, 63, 3, brass);
    for (const y of [10, 43, 65]) k.box(50 * s, y, 46, 34, 3, 4, gold);
    topiary(61 * s, 0, 55);
    k.box(s * 28, 14, 59, 3, 28, 3, gold);
  }
  for (let j = -2; j <= 2; j++) {
    k.glass(69, 25, -5 + j * 17, 3, 24, 12, "#986576");
    k.box(71, 26, 2 + j * 17, 2, 33, 2, gold);
  }
  for (let i = 0; i <= 2; i++) {
    k.box(0, 63 + i * 8, 11, 69 - i * 16, 10, 62 - i * 8, velvet);
    k.box(0, 67 + i * 8, 11, 71 - i * 16, 3, 64 - i * 8, gold);
  }
  // Gilt diamond finial and a bulb-lined marquee.
  for (const [z, size, color] of [
    [35, 29, gold],
    [37, 24, plum],
    [39, 17, "#ec5560"],
  ])
    k.box(0, 84, z, size, size, 3, color, 0, 0, Math.PI / 4);
  k.box(0, 1.6, 46, 42, 0.5, 40, velvet);
  entry(41, velvet);
  k.box(0, 30, 52, 72, 7, 24, brassDark);
  plaque(0, 37, 64, 70, 15, "CASINO", plum, gold);
  for (let i = -7; i <= 7; i++) for (const y of [27, 47]) k.glass(i * 5, y, 65, 2, 2, 1.5, "#ffe796");
}

// Derive cosmetic variants from the lot so a saved town keeps its skyline.
export function lotVariant(b) {
  const { x, y } = toPixels(b);
  return Math.abs(Math.round((x + y) / 42)) || 0;
}
export function buildExterior(kit, b) {
  const [w, d] = roomSize(b);
  const part = details(kit);
  const lot = lotVariant(b);
  if (b.type === "square" || b.type === "graveyard") return;
  kit.box(0, 0.7, 0, w + 4, 1.4, d + 4, stone);
  switch (b.type) {
    case "home":
      // Front steps meet the same path, whatever the depth of the porch.
      kit.at(0, 0, (lot % 5) * 1.8 - 4);
      cottage(kit, b, part, lot);
      kit.resetOrigin();
      return;
    case "school":
      return school(kit, part);
    case "church":
      return church(kit, part);
    case "restaurant":
      return cafe(kit, part);
    case "office":
      return office(kit, part, b.id === "office-2" || (b.id !== "office-1" && lot % 3 !== 0));
    case "hospital":
      return hospital(kit, part);
    case "police":
      return police(kit, part);
    case "jail":
      return jail(kit, part);
    case "casino":
      return casino(kit, part);
  }
}
