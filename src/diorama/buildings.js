import { porchDetails } from "./households.js";
import { roomSize } from "../spaces.js";
import { toPixels } from "../layout.js";
import { CircleGeometry, CylinderGeometry, ExtrudeGeometry, Shape } from "../vendor/three.module.min.js";
import { archFrame, pointed, stained, windows } from "./glasswork.js";

const cream = "#fff1d0",
  stone = "#d4bfa1",
  iron = "#354652",
  oak = "#875036";
const brass = "#f3b958",
  brassDark = "#af6d31",
  glazing = "#507988";
const clay = ["#a45a42", "#824436", "#b9775a"];
const slate = ["#4d5661", "#3a424c", "#737d86"];
const copper = ["#4f8078", "#2f5551", "#83a898"];
const wine = ["#944444", "#693643", "#c36349"];
const spruce = ["#366057", "#264b48", "#689379"];
const sides = [-1, 1];
const quarter = Math.PI / 2;

// Half a barrel vault. Scaling the same profile into shallow and deep arches
// also keeps the window heads in a single instance batch for each building.
const archProfile = new Shape();
archProfile.absarc(0, 0, 1, 0, Math.PI, false);
archProfile.closePath();
const lightDisc = new CircleGeometry(1, 24);
const arch = new ExtrudeGeometry(archProfile, { depth: 1, curveSegments: 6, bevelEnabled: false });
arch.translate(0, 0, -0.5);

// Masonry left above an open arch. The bell can still be seen through it
// from the market and from either side of the nave.
const spandrelProfile = new Shape();
spandrelProfile.moveTo(-1, 0);
spandrelProfile.absarc(0, 0, 1, Math.PI, 0, true);
spandrelProfile.lineTo(1, 1.14);
spandrelProfile.lineTo(-1, 1.14);
spandrelProfile.closePath();
const spandrel = new ExtrudeGeometry(spandrelProfile, { depth: 1, curveSegments: 6, bevelEnabled: false });
spandrel.translate(0, 0, -0.5);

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
          // Measure relief perpendicular to the roof so that tile lips on
          // steep gables don't disappear into the plane.
          const v = edge * t + s * Math.sin(pitch) * finish / 2;
          const h = top - drop * t + Math.cos(pitch) * finish / 2;
          local(0, v, h, width - 1, 0.85, 1.05, tile[1], pitch * s);
          // Short, sun-bleached replacement tiles in alternating courses.
          if (!small && s > 0 && j % 2) {
            const u = (Math.sin(31 * j + x + width) * 0.42) * width;
            local(u, v, h + .35, 7 + (j % 5), 0.48, 2, tile[2], pitch);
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

  // The reflected sky above the transom stays dark when residents light a room.
  function archedWindow(x, sill, z, w, h, side = false, trim = cream) {
    const r = w / 2, spring = sill + h - r;
    const pane = "#345665";
    const angle = side ? quarter : 0;
    for (const [offset, radius, color] of [[0.6, r + 1.3, trim], [1.7, r, pane]]) {
      k.model(arch, x + (side ? offset : 0), spring, z + (side ? 0 : offset),
        radius, radius, offset < 1 ? 2.2 : 0.6, color, angle);
    }
    windowPane(x, (sill + spring) / 2, z, w, h - r, trim, side, false, pane);
    const X = x + (side ? 2.2 : 0), Z = z + (side ? 0 : 2.2);
    k.box(X, sill + h / 2, Z, 1.2, h, 0.85, trim, angle);
    k.box(X, spring, Z, w + 1, 1.5, 0.85, trim, angle);
  }

  // The front of the dormer is anchored to a point on the slope. Its
  // cheeks continue back into the host roof, hiding the cut at the valley.
  function dormer(x, sill, z, wall, tile, east = false) {
    const dx = east ? 1 : 0, dz = east ? 0 : 1;
    const cx = x - 9 * dx, cz = z - 9 * dz;
    k.box(cx, sill + 5, cz, 20, 19, 18, wall, east ? quarter : 0);
    roof(cx, sill + 14.5, cz, east ? 18 : 20, 8, east ? 20 : 18, wall, tile, !east, true);
    windowPane(x, sill + 7, z, 11, 10, cream, east, true, "#38585f");
    k.box(x + 1.5 * dx, sill + 14, z + 1.5 * dz, 21, 1.8, 2, tile[1], east ? quarter : 0);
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

  return { roof, windowPane, archedWindow, dormer, entry, chimney, flowers, topiary, plaque, parapet, roofVent, lightwell };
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

// A square frustum scaled to the footprint. Split normals keep the four
// roof planes crisp when the low afternoon light grazes their seams.
function hip(ratio) {
  const r = Math.SQRT1_2;
  const shape = new CylinderGeometry(r * ratio, r, 1, 4, 1, false, quarter / 2).toNonIndexed();
  shape.computeVertexNormals();
  return shape;
}
const skirt = hip(0.75), cap = hip(0.3);

// A projecting reading nook on the garden side. Keep the apron and eave
// inside the lot, including on the narrowest home construction preview.
function bayWindow(k, z, shutters, tile) {
  k.box(57, 6, z, 8, 11, 24, shutters);
  k.box(57, 19, z, 8, 18, 24, cream);
  k.glass(61.2, 19, z, 1, 16, 22, "#456874");
  for (const s of sides) {
    k.glass(57.5, 19, z + 12 * s, 5.5, 16, 1, "#456874");
    k.box(62, 19, z + 4 * s, 1, 16, 1.4, cream);
    k.box(57, 19 + 9 * s, z, 11, 2, 28, stone);
  }
  k.box(62, 22, z, 1, 1.3, 23, cream);
  k.model(cap, 54, 31, z, 21, 6, 30, tile[0]);
  k.box(59, 28.8, z, 11, 1.7, 30, tile[1]);
}

function mansard(k, { roof, windowPane, chimney }, tile) {
  k.model(skirt, 0, 46, -4, 116, 22, 84, tile[0]);
  k.model(cap, 0, 64, -4, 89, 14, 65, tile[0]);
  k.box(0, 57, -4, 90, 2, 66, tile[1]);
  k.box(0, 71, -4, 28, 2, 21, tile[2]);
  for (const s of sides) {
    for (const t of sides) {
      k.beam(s * 58, 35, -4 + t * 42, s * 43.5, 57, -4 + t * 31.5, 2, tile[1]);
      k.beam(s * 44.5, 57, -4 + t * 32.5, s * 13.35, 71, -4 + t * 9.75, 1.7, tile[1]);
    }
    for (let i = -2; i <= 2; i++) k.beam(s * 58, 35, -4 + i * 10, s * 43.5, 57, -4 + i * 10, 1.1, tile[1]);
    const x = 31 * s;
    k.box(x, 46, 31, 21, 20, 15, cream);
    roof(x, 56, 31, 21, 9, 15, cream, copper, true, true);
    windowPane(x, 46, 38.5, 13, 13, copper[1]);
  }
  chimney(-30, 74, -13);
}

// Rainwater goods, a wall-hung air conditioner and an aerial. Homes differ in
// what was added and which side of the house it was convenient to put it.
function services(k, index, height, rise) {
  const metal = "#7f8583", pvc = "#c9c4b4", dark = "#3d4244";
  const eave = height - rise * .105 - 1.9;
  for (const s of sides) {
    const z = -4 + s * 42.8;
    k.box(0, eave, z, 116, 1.5, 1.9, metal);
    k.box(0, eave + .7, z, 115, .3, 1, dark);
  }
  for (const x of [-52.6, 52.6]) {
    k.beam(x, eave, 38.6, x, eave - 4, 36.7, 1.5, metal);
    k.box(x, (eave - 4) / 2 + 1, 36.7, 1.6, eave - 6, 1.6, metal);
    for (const y of [9, 22]) k.box(x, y, 36.2, 2.6, .8, 1.8, dark);
  }
  const y = height > 40 ? 34 : 30;
  k.box(57.4, y, -4, 5, 7.4, 11, "#d6d2c5");
  k.cylinder(60.1, y, -5.6, 2.9, 2.9, .5, dark, 14, 0, 0, quarter);
  for (const i of [-1, 0, 1]) k.box(60.4, y + i * 1.7, -5.6, .2, .35, 5.4, "#aaa79c");
  for (const s of sides) k.box(56.8, y - 4.3, -4 + s * 4, 5.4, .8, .8, dark);
  k.box(54.8, y / 2, .6, .9, y, .9, pvc);
  k.box(55, 9, -10, 1.6, 6.5, 4.6, "#9da19c");
  if (index % 2) {
    const u = index % 4 === 1 ? -24 : 20, top = height + rise + 2;
    k.cylinder(u, top + 7, -4, .35, .35, 14, metal, 6);
    for (let i = 0; i < 5; i++) k.box(u, top + 13, -8 + i * 2, 7 - i * .8, .3, .3, metal);
    k.box(u, top + 13, -4, .35, .35, 10, metal);
  } else {
    k.cylinder(-30, height + rise * .55 + 4, 16, .4, .4, 7, metal, 6);
    k.cylinder(-30, height + rise * .55 + 8, 17, 4.6, 2, 1.5, "#cfccc0", 16, .4, .95);
  }
}

function cottage(k, b, part, index) {
  const { roof, windowPane, entry, chimney, flowers, topiary } = part;
  const [plaster, tile, accent] = cottages[index % cottages.length];
  const shutters =
    { willow: "#507867", terracotta: "#a34d36", coastal: "#51779a" }[b.interiorStyle] || accent;
  const gableSide = index % 2 === 0 ? -1 : 1;
  const height = [36, 45, 38, 41][index % 4];
  const bay = gableSide * 32;
  const other = -bay;
  const chalet = index % 4 === 2;
  const villa = index % 4 === 1;
  const attic = index % 8 === 4;
  const turret = index % 8 === 1;
  const rise = turret ? 19 : [31, 19, 25][index % 3];

  k.box(0, height / 2, -4, 108, height, 76, plaster);
  k.box(0, 2.5, -4, 111, 5, 79, "#a58e73");
  k.box(0, height - 3, -4, 110, 4, 78, oak);
  for (const s of sides) {
    k.box(s * 52.5, height / 2, 34, 3, height, 3, cream);
    k.box(54, height / 2, -4 + 36 * s, 3, height, 3, cream);
    const z = -4 + 18 * s;
    if (s < 0 && !chalet && index % 3 !== 0) bayWindow(k, z, shutters, tile);
    else if (!turret || s < 0) {
      windowPane(54, 19, z, 16, 18, cream, true);
      for (const t of sides) k.box(55, 19, z + t * 11.5, 2, 20, 4.5, shutters);
    }
  }
  if (attic) {
    mansard(k, part, tile);
  } else if (chalet) {
    roof(0, height, -4, 108, 36, 76, plaster, tile, true);
    chimney(-20, height + 38, -15);
    k.box(0, height, 35, 108, 3.5, 2, oak);
    windowPane(0, height + 14, 34, 20, 16, oak);
    for (const z of [-40, -4, 32]) k.box(55, 19, z, 3, 37, 3, oak);
    for (const s of sides) k.beam(56, 33, -4, 56, 25, -4 + s * 9, 2, oak);
    if (index % 8 === 6) part.dormer(42, height + 9, -2, plaster, tile, true);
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
    if (index % 3 === 0 && !turret) part.dormer(other, height + 7, 25, plaster, tile);
    // A round attic light in the east gable.
    k.cylinder(54.8, height + 9, -4, 6, 6, 2.5, cream, 16, 0, 0, quarter);
    k.cylinder(56.2, height + 9, -4, 4.4, 4.4, 0.8, glazing, 16, 0, 0, quarter);
    k.box(56.8, height + 9, -4, 0.7, 9, 1, cream);
    k.box(56.8, height + 9, -4, 0.7, 1, 9, cream);
    services(k, index, height, rise);
  }

  function shuttered(x, z) {
    windowPane(x, 20, z, 19, 16, cream);
    for (const s of sides) {
      k.box(x + 13.7 * s, 20, z + 1, 5.5, 18, 2.1, shutters);
      for (const t of sides) k.box(x + 13.7 * s, 20 + 6 * t, z + 2.2, 5.6, 1.3, 1, oak);
    }
    if (x !== other) flowers(x, 8, z + 3, 20, index % 2 ? "#ea525f" : "#ef8664");
  }
  shuttered(other, 34);
  porchDetails(k, b, other);

  if (chalet || attic) {
    shuttered(bay, 34);
  } else if (turret) {
    // An octagonal stair tower with a flared copper eave and a gilt finial.
    const z = 31.5;
    const ring = (y, r, h, color) => k.cylinder(40, y, z, r, r, h, color, 8, quarter / 4);
    ring(31, 20, 62, plaster);
    for (const y of [4, 34, 61]) ring(y, 21, 3, stone);
    for (const y of [11, 39]) {
      part.archedWindow(40, y, z + 18.4, 11, 18, false, shutters);
      part.archedWindow(58.4, y, z, 11, 18, true, shutters);
    }
    k.cylinder(40, 65, z, 16, 24, 6, copper[1], 8, quarter / 4);
    k.cylinder(40, 76, z, 2, 16, 16, copper[0], 8, quarter / 4);
    k.ball(40, 85, z, 2.4, 2.4, 2.4, brass);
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
  const { roof, archedWindow, entry, topiary, plaque } = part;
  const brick = "#a44937", brickShadow = "#74382f";
  // Recessed brick galleries join taller end halls. The stepped gable fronts
  // rise above the slate so each wing still reads from across the park.
  k.box(0, 29, -7, 150, 58, 84, brick);
  roof(0, 58, -7, 106, 21, 84, brick, slate);
  for (const y of [3, 31, 56]) k.box(0, y, -7, 151, y === 3 ? 6 : 3, 87, stone);
  for (const s of sides) {
    const x = s * 58;
    k.box(x, 32, -2, 39, 64, 96, brick);
    roof(x, 64, -2, 39, 22, 96, brick, slate, true);
    part.chimney(s * 27, 93, -29);
    for (const y of [3, 31, 61]) k.box(x, y, -2, 42, y === 3 ? 6 : 3, 99, stone);
    for (const sill of [9, 36]) {
      archedWindow(29 * s, sill, 35, 12, 18);
      for (const dx of sides) archedWindow(x + dx * 7.4, sill, 46, 10.5, 20);
      if (s > 0) for (const z of [-33, -2, 29]) archedWindow(77.5, sill, z, 14, 20, true);
    }
    for (const dx of sides) {
      const pier = x + dx * 17.5;
      k.box(pier, 32, 46, 4.5, 62, 5, brickShadow);
      for (const y of [6, 30, 57]) k.box(pier, y, 47, 6, 3, 6, stone);
    }
    for (let i = 0; i < 4; i++) {
      const w = 42 - 11 * i;
      k.box(x, 64 + i * 7, 49.5, w, 7, 5, brick);
      k.box(x, 68 + i * 7, 49.5, w + 2, 2.2, 7, stone);
    }
    k.cylinder(x, 72, 53, 8.5, 8.5, 2.5, cream, 16, 0, quarter);
    k.cylinder(x, 72, 54.6, 6, 6, 1.1, iron, 16, 0, quarter);
    for (let j = -1; j <= 1; j++) k.box(x, 72 + j * 2.6, 55.3, 10, 1.2, 1.1, brassDark);
    topiary(s * 69, 0, 54, 1.2);
  }
  // The east gallery has two reading rooms in the attic and a row of
  // pilasters that line up with the window bays on both floors.
  for (const z of [-24, 20]) part.dormer(74, 68, z, brick, slate, true);
  for (const z of [-48, -17.5, 13.5, 44]) {
    k.box(78, 30, z, 5, 58, 5, brickShadow);
    for (const y of [5, 31, 57]) k.box(79, y, z, 6, 3.5, 7.5, stone);
  }
  k.box(0, 36, 22, 39, 72, 60, brick);
  for (const s of sides) {
    k.box(s * 17, 36, 52, 5.5, 72, 5, stone);
    archedWindow(s * 6, 43, 52, 8, 17);
  }
  for (const y of [31, 65, 71]) k.box(0, y, 30, 43, 3, 50, cream);
  entry(52, oak);
  plaque(0, 35, 55, 32, 8, "SCHOOL", spruce[1]);
  // Keep both clock faces at the bearings of the live hands in life.js.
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
  // A bell-cast copper dome with a glazed lantern and forked pennant.
  k.box(0, 102, 27, 39, 2, 39, copper[1]);
  const dome = [[102, 21], [106, 16], [112, 15], [118, 12], [122, 6]];
  for (let i = 1; i < dome.length; i++) {
    const [a, r] = dome[i - 1], [b, R] = dome[i];
    k.cylinder(0, (a + b) / 2, 27, R, r, b - a, copper[0], 12);
    for (let j = 0; j < 12; j++) {
      const u = Math.cos(j * Math.PI / 6), v = Math.sin(j * Math.PI / 6);
      k.beam(u * r, a, 27 + v * r, u * R, b, 27 + v * R, 1, copper[2]);
    }
  }
  k.glass(0, 125, 27, 8, 7, 8, "#fff0ba");
  for (const dx of sides) for (const dz of sides) k.box(4 * dx, 124.6, 27 + 4 * dz, 1.6, 6, 1.6, copper[1]);
  k.cylinder(0, 130, 27, 1, 8.5, 6, copper[0], 8);
  k.ball(0, 133, 27, 2, 2, 2, brass);
  k.cylinder(0, 136, 27, 0.6, 0.8, 8, iron, 8);
  k.box(5, 135, 27, 10, 6, 0.8, "#d04832");
  for (const s of sides) k.box(13.5, 135 + 2.4 * s, 29, 9, 2.8, 0.8, "#a0332d", -0.5, 0, s * 0.25);
}

function belfry(k, lime, ash) {
  k.box(0, 54, 2, 34, 108, 34, lime);
  k.box(0, 105, 2, 39, 5, 39, ash);
  k.box(0, 108, 2, 37, 2, 37, cream);
  for (const s of sides) {
    for (const t of sides) {
      k.box(s * 14, 119, 2 + t * 14, 5, 25, 5, stone);
      k.box(s * 14, 120, 2 + t * 14, 7.5, 2.5, 7.5, cream);
      k.box(s * 14, 98, 2 + t * 14, 8, 10, 8, stone);
    }
    k.model(spandrel, 0, 120, 2 + s * 14, 11.6, 10, 5, lime);
    k.model(spandrel, s * 14, 120, 2, 11.6, 10, 5, lime, quarter);
    k.box(0, 128, 2 + s * 16, 4, 6, 4, cream);
    k.box(s * 16, 128, 2, 4, 6, 4, cream);
  }
  k.cylinder(0, 119, 2, 4, 7, 12, brassDark);
  k.cylinder(0, 113, 2, 7, 9, 3, brass);
  k.ball(0, 110.5, 2, 2, 2, 2, brassDark);
  k.box(0, 132, 2, 39, 4, 39, cream);
  k.cylinder(0, 139, 2, 15, 28, 11, copper[1], 4, quarter / 2);
  // The spire flares over the square bell chamber. A seam along each
  // arris carries the eye up to the finial at the original sightline.
  const points = [[141, 16], [148, 11.5], [179, 1.5]];
  for (let i = 1; i < points.length; i++) {
    const [a, r] = points[i - 1], [b, R] = points[i];
    k.cylinder(0, (a + b) / 2, 2, R, r, b - a, copper[0], 8, Math.PI / 8);
    for (let j = 0; j < 8; j++) {
      const angle = (j + .5) * Math.PI / 4, u = Math.cos(angle), v = Math.sin(angle);
      k.beam(r * u, a, 2 + r * v, R * u, b, 2 + R * v, 1.1, copper[2]);
    }
  }
  k.ball(0, 180, 2, 3.5, 3.5, 3.5, brass);
  k.box(0, 189, 2, 2, 16, 2, brass);
  k.box(0, 191, 2, 12, 2, 2, brass);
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
  function lancet(x, z, east, look, w = 11) {
    stained(k, x + (east ? .1 : 0), 15.6, z + (east ? 0 : .1), w, 28.5,
      { colors: windows[look], ry: east ? quarter : 0, frame: ash, thick: 1.7, deep: 2.4 });
  }
  for (const s of sides) {
    lancet(46 * s, 11, false, 0);
    lancet(65, -18 + 12 * s, true, 1);
    lancet(18.6 * s, 50, false, 2, 8.6);
    lancet(30, 31 + s * 10, true, 3);
    // Stepped buttresses support the nave and the ends of the transept.
    for (const [x, z, h] of [[s * 28, 51, 60], [s * 62, 12, 51], [s * 62, -45, 51]]) {
      k.box(x, h / 2, z, 6, h, 8, stone);
      k.box(x, 12, z + 1, 8, 24, 11, ash);
      k.box(x, 24, z + 1, 9, 3, 12, cream, 0, .18);
      k.box(x, h - 1, z, 7, 3, 10, cream, 0, .25);
      // Small crocketed pinnacles finish each pier.
      k.box(x, h + 2.5, z, 4.6, 5, 4.6, stone);
      k.box(x, h + 5.2, z, 5.6, .9, 5.6, cream);
      k.cylinder(x, h + 10.2, z, .3, 3.4, 9.2, ash, 4, quarter / 2);
      for (let i = 0; i < 3; i++) for (const e of sides) for (const f of sides)
        k.ball(x + e * (2.1 - i * .6), h + 7 + i * 2.6, z + f * (2.1 - i * .6), .6, .7, .6, cream);
      k.ball(x, h + 15.2, z, .9, 1.1, .9, cream);
    }
    k.beam(30 * s, 66, 53, 0, 97, 53, 3.3, ash);
    k.beam(68, 56, -18 + 29 * s, 68, 81, -18, 3, ash);
    topiary(s * 44, 0, 41, 1.4);
  }
  part.archedWindow(0, 69, 50, 9, 16, false, ash);
  // Two wide steps, then a deep porch of four receding arches.
  k.box(0, 1.1, 58, 30, 2.2, 15, stone);
  k.box(0, 2.9, 55.5, 25, 1.6, 9, cream);
  for (const [i, w, h] of [[0, 19.6, 33], [1, 17.6, 31], [2, 15.6, 29], [3, 13.6, 27]])
    archFrame(k, 0, 3.6, 50 + (3 - i) * 1.25, w - 2, h - 1.6, 1.05, 1.3, i % 2 ? cream : ash);
  pointed(k, 0, 3.6, 50.5, 13, 26.6, "#3a2519");
  // Leaves of narrow boards, wrought strap hinges and ring handles.
  for (const s of sides) {
    for (let i = 0; i < 4; i++) k.box(s * (.95 + i * 1.5), 11, 51, 1.38, 14.6, .7, i % 2 ? "#7a4a2c" : "#6d4027");
    for (const y of [6.2, 15.4]) {
      k.box(s * 3.4, y, 51.5, 5.6, .6, .35, iron);
      for (const d of sides) k.beam(s * 1.6, y, 51.5, s * .9, y + d * 1.1, 51.5, .35, iron);
      for (let i = 0; i < 3; i++) k.ball(s * (2 + i * 1.6), y, 51.75, .28, .28, .28, brass);
    }
    for (let i = 0; i < 8; i++) { const a = i * quarter / 2, b = a + quarter / 2; k.beam(s * 1.2 + .7 * Math.cos(a), 10.6 + .7 * Math.sin(a), 51.7, s * 1.2 + .7 * Math.cos(b), 10.6 + .7 * Math.sin(b), 51.7, .24, brass); }
    // Colonnettes stand in the porch beneath a carved impost.
    for (const [x, z] of [[8.2, 52.9], [10.1, 54.3]]) {
      k.cylinder(s * x, 11.4, z, .8, .8, 14, stone, 12);
      k.cylinder(s * x, 4.4, z, 1, 1.35, 1.6, cream, 12);
      k.cylinder(s * x, 19, z, 1.4, .8, 1.8, cream, 12);
    }
    k.box(s * 9.2, 20.3, 53.4, 4.6, .9, 4.4, ash);
    // Hanging lanterns light the porch steps.
    k.beam(s * 12.6, 25, 51, s * 12.6, 25.6, 56.4, .6, iron);
    k.beam(s * 12.6, 25.4, 56, s * 12.6, 23.8, 56, .3, iron);
    k.cylinder(s * 12.6, 23.4, 56, .5, 1.9, 1.3, iron, 6);
    k.glass(s * 12.6, 21, 56, 2.2, 3.4, 2.2, "#fff0ba");
    k.cylinder(s * 12.6, 18.9, 56, 1.9, 1, .8, iron, 6);
  }
  k.box(0, 18.6, 51.3, 12.8, .9, 1, "#5b3622");
  stained(k, 0, 19, 50.7, 9.6, 9.6, { colors: windows[2], frame: "#5b3622", thick: .5, deep: .5, sill: false });
  // A string course and a row of little blind arches under the rose.
  k.box(0, 37.2, 50.8, 23, 1.2, 2.2, cream);
  k.box(0, 36.2, 50.6, 21.6, .8, 1.6, ash);
  // The rose: moulded rings, twelve stone spokes and jewelled lights.
  for (const [offset, r, color] of [[50.8, 13, ash], [51.6, 11.9, cream], [52.2, 10.8, ash], [52.7, 9.9, "#23272b"]])
    k.cylinder(0, 51, offset, r, r, 1.6, color, 40, 0, quarter);
  const jewels = ["#3f78ad", "#a8323f", "#5e9a8c", "#d9a93c"];
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, b = a + Math.PI / 12, u = Math.cos(a), v = Math.sin(a);
    k.beam(2.8 * u, 51 + 2.8 * v, 53.9, 9.9 * u, 51 + 9.9 * v, 53.9, .5, cream);
    k.model(lightDisc, 7.7 * Math.cos(b), 51 + 7.7 * Math.sin(b), 53.7, 1.75, 1.75, 1, cream);
    k.glaze(lightDisc, 7.7 * Math.cos(b), 51 + 7.7 * Math.sin(b), 53.82, 1.42, 1.42, 1, jewels[i % 4]);
    k.glaze(lightDisc, 4.5 * Math.cos(b), 51 + 4.5 * Math.sin(b), 53.7, .95, .95, 1, jewels[(i + 1) % 4]);
  }
  k.cylinder(0, 51, 53.7, 3, 3, .9, cream, 24, 0, quarter);
  k.glaze(lightDisc, 0, 51, 54.25, 2.35, 2.35, 1, "#e8bd55");
  // Dentils climb the gable to a carved cross.
  for (const s of sides) for (let i = 1; i < 13; i++) k.box(s * (28.5 - i * 2.2), 64.4 + i * 2.27, 52, 1.1, 1.5, 1.6, cream);
  k.box(0, 101, 53, 1.3, 8, 1.3, cream); k.box(0, 102, 53, 5, 1.3, 1.3, cream);
  belfry(k, lime, ash);
}

// The old winter garden joins two clay-roofed kitchens. A fanlight faces the
// terrace. The transverse ribs follow the twelve facets of the glazed vault.
function winterGarden(k) {
  const frame = "#234c4a";
  k.box(0, 51, -17, 90, 15, 104, frame);
  k.glass(0, 52, 35, 84, 10, 2, glazing);
  k.model(arch, 0, 57, -17, 45, 22, 104, frame);
  k.model(arch, 0, 57, 35.5, 44, 21, 1.5, "#355e65");
  k.box(0, 57, 36, 92, 3, 4, brassDark);
  for (const s of sides) {
    k.box(s * 44, 51, -17, 5, 4, 108, copper[0]);
    k.box(s * 44, 57, -17, 4, 4, 109, frame);
    k.box(s * 43, 42, 36, 4, 30, 4, copper[1]);
  }
  const point = i => [45 * Math.cos(i * Math.PI / 12), 57 + 22 * Math.sin(i * Math.PI / 12)];
  const panes = ["#528a8e", "#659999", "#5e9396", "#57848b"];
  for (let i = 1; i <= 12; i++) {
    const [x, y] = point(i), [u, v] = point(i - 1);
    const length = Math.hypot(u - x, v - y), slope = Math.atan2(v - y, u - x);
    for (let j = 0; j <= 5; j++) {
      const z = -69 + j * 21;
      const end = z === 36 || z === -69;
      k.beam(x, y, z, u, v, z, end ? 3.7 : 2, end ? copper[1] : copper[0]);
      if (j < 5) {
        // Individually framed sheets follow the curvature of the roof.
        k.box((u + x) / 2, (v + y) / 2, z + 10.5, length - .7, .9, 20,
          panes[(i * 3 + j * j + j) % panes.length], 0, 0, slope);
      }
    }
    if (i % 2 === 0) {
      k.box(x, y, -17, 1.8, 1.7, 104, copper[1]);
      k.beam(0, 57, 36.5, x, y, 36.5, 1.9, brass);
    }
  }
  k.model(arch, 0, 57, 37, 15, 11, 2, brass);
  k.model(arch, 0, 57, 38, 12, 8, 1, "#ed9c49");
  for (let i = -2; i <= 2; i++) k.box(i * 16, 53, 36, 2.8, 10, 2, frame);

  // A narrow raised lantern vents the conservatory above the kitchens.
  k.box(0, 80, -17, 24, 9, 75, frame);
  k.box(0, 81, -17, 25, 5, 76, "#9ccac3");
  k.box(0, 83.2, -17, 28.5, .9, 81.5, brassDark);
  k.model(cap, 0, 86, -17, 28, 5, 81, copper[0]);
  k.box(0, 89, -17, 9, 1.5, 25, copper[1]);
  for (let i = -3; i <= 3; i++) k.box(0, 81, -17 + i * 12.5, 26, 6, 1.5, copper[1]);
  for (const s of sides) {
    k.box(0, 81, -17 + s * 38, 2, 6, 2, copper[1]);
    for (const t of sides) {
      k.beam(14 * s, 83.5, -17 + t * 40.5, 4 * s, 89, -17 + t * 12, 1.5, copper[2]);
    }
  }
}

function cafe(k, part) {
  const { roof, windowPane, entry, chimney, topiary, plaque } = part;
  const render = "#e2bc89",
    stripe = "#a34333";
  // Leave a deep terrace in front of the dining room.
  k.box(0, 1.2, 51, 227, 2.4, 52, stone);
  for (let i = -7; i <= 7; i++) k.box(i * 15, 2.4, 51, 14.5, 0.7, 51, "#ecd6b1");
  k.box(0, 25, -19, 216, 50, 96, render);
  k.box(0, 46, -19, 220, 4, 99, spruce[1]);
  k.box(0, 7, -19, 219, 11, 99, spruce[0]);
  for (const s of sides) {
    roof(s * 76, 50, -19, 64, 24, 96, render, clay);
    part.dormer(s * 76, 58, 16, render, spruce);
  }
  chimney(-86, 84, -28);
  winterGarden(k);
  // The glazed corner turns the terrace frontage onto the garden walk.
  for (const z of [-19, 10]) {
    k.box(110, 21, z, 6, 34, 27, spruce[1]);
    windowPane(113, 23, z, 21, 22, cream, true);
    k.box(113, 38, z, 11, 2, 29, spruce[0], 0, 0, -.24);
    k.box(115, 8, z, 5, 4, 22, oak);
    for (let i = -2; i <= 2; i++) {
      k.ball(115, 11, z + i * 4.2, 3, 2.1, 3, "#55864a");
      k.ball(117, 11, z + i * 4.2, 1.6, 1.6, 1.6, i % 2 ? "#d94c3f" : "#f2c560");
    }
  }
  k.model(arch, 109, 54, -19, 15, 10, 2, spruce[1], quarter);
  for (const h of [55, 58, 61]) k.box(110.5, h, -19, 2, 1.4, 25 - (h - 55) * 1.6, copper[0]);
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
    for (const u of [49.5, 74.5, 102]) {
      k.box(s * u, 24, 31, 3, 42, 4, spruce[1]);
      k.beam(s * u, 22, 32, s * u, 31, 44, 1.8, oak);
    }
    for (let i = 0; i < 13; i++) {
      const x = s * (23 + i * 6.5),
        color = i % 2 ? cream : stripe;
      k.box(x, 34, 39, 6.55, 1.8, 23, color, 0, 0.35);
      k.box(x, 28, 49.5, 6.55, 5, 1.6, color);
    }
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
  plaque(0, 42, 38, 65, 13, "KAPEHAN", spruce[1]);
  k.box(0, 31, 36, 36, 3, 17, spruce[0], 0, 0.2);
  for (const s of sides) k.box(s * 16, 16, 42, 2.7, 28, 2.7, spruce[1]);
  k.box(11, 10, 70, 11, 15, 2, oak, 0, 0.15);
  k.sign(11, 12, 72, 10, 8, "MENU", iron, cream);
}

// A converted weaving shed. A steep strip of glass on one face of each
// sawtooth leaves a broad standing-seam roof on the opposite side.
const tooth = new Shape();
tooth.moveTo(-19, 0);
tooth.lineTo(-9, 21);
tooth.lineTo(19, 0);
tooth.closePath();
const millRoof = new ExtrudeGeometry(tooth, { depth: 178, bevelEnabled: false });
millRoof.translate(0, 0, -89);

function millOffice(k, { archedWindow, entry, plaque, flowers }) {
  const brick = "#a6563e", stonework = "#dbbb93";
  k.box(0, 33, -5, 178, 66, 112, brick);
  for (const y of [3, 33, 65]) k.box(0, y, -5, 182, y === 3 ? 6 : 3, 116, stonework);
  for (const y of [9, 39]) {
    for (const s of sides) for (const x of [37, 57, 77]) archedWindow(s * x, y, 51, 14, 22, false, stonework);
    for (let z = -47; z <= 37; z += 21) archedWindow(89, y, z, 14, 22, true, stonework);
  }
  for (const z of [-43, -5, 33]) {
    k.model(millRoof, 0, 66, z, 1, 1, 1, brick, quarter);
    k.box(0, 76.5, z - 5, 182, 2.2, 35, slate[0], 0, -Math.atan(21 / 28));
    k.box(0, 76.5, z + 14, 182, 2, Math.hypot(10, 21), "#639392", 0, Math.atan(21 / 10));
    for (let i = -6; i <= 6; i++) {
      k.beam(i * 15, 88, z + 9, i * 15, 67, z + 19.5, 1.8, iron);
      k.beam(i * 15, 88, z + 9, i * 15, 67, z - 19, 1.5, slate[1]);
    }
    k.box(0, 87.5, z + 9, 184, 2, 3, copper[1]);
    k.box(0, 67, z + 19, 184, 3, 3, copper[1]);
    k.beam(90, 66, z - 19, 90, 87, z + 9, 3, stonework);
    k.beam(90, 66, z + 19, 90, 87, z + 9, 3, stonework);
  }
  k.cylinder(-65, 87, -37, 8, 11, 44, brick, 12);
  for (const y of [92, 100, 107]) k.cylinder(-65, y, -37, 10, 10, 2, y === 107 ? stonework : iron, 12);
  k.cylinder(-65, 109, -37, 6.5, 6.5, 0.4, iron, 12);
  k.box(0, 40, 49, 44, 80, 24, brick);
  k.box(0, 80, 49, 48, 4, 27, stonework);
  for (const s of sides) {
    k.box(s * 20, 40, 61, 5, 80, 4, stonework);
    archedWindow(s * 8, 43, 61, 11, 29);
    flowers(s * 56, 5, 55, 50);
  }
  entry(61, spruce[1]);
  k.box(0, 32, 62, 54, 4, 18, spruce[1]);
  plaque(0, 34, 71, 48, 11, "OFFICE A", spruce[1]);
}

// Across town a newer office steps back to give the roof garden afternoon sun.
function office(k, part, variant) {
  if (!variant) return millOffice(k, part);
  const { entry, plaque, parapet, roofVent, topiary, flowers } = part;
  const masonry = "#bc7454", trim = "#3e535b", facade = "#4c7083";
  for (let level = 0; level < 3; level++) {
    const top = level === 2,
      bottom = level * 33;
    const x = top ? 27 : 0,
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
  parapet(27, 99, -17, 127, 86, trim);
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
  for (const s of sides) {
    roofVent(67, 101, -12 + 12 * s);
    flowers(44 * s, 70, 47, 44);
    topiary(s * 74, 0, 60, 1.25);
    k.box(26 * s, 15, 63, 4, 29, 4, trim);
  }
  for (let i = -2; i <= 1; i++) topiary(-76, 67, i * 21 + 1);
  k.cylinder(-55, 75, -8, 2, 4, 14, iron, 8);
  k.cylinder(-55, 81, -8, 12, 12, 2, cream, 10);
  for (const s of sides) k.box(-55, 72, -8 + 14 * s, 9, 9, 8, trim);
  k.box(0, 15, 55, 35, 30, 10, trim);
  entry(60, trim);
  k.box(0, 30, 58, 61, 5, 19, trim);
  k.box(0, 33, 58, 63, 1.4, 20, cream);
  plaque(0, 32, 68, 46, 10, "OFFICE B", trim);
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

// Where smoke leaves a cottage, in lot coordinates. Mirrors chimney() above.
export function chimneyOf(b) {
  if (b.type !== "home") return null;
  const lot = lotVariant(b), index = lot, dz = (lot % 5) * 1.8 - 4;
  const height = [36, 45, 38, 41][index % 4], rise = index % 8 === 1 ? 19 : [31, 19, 25][index % 3];
  if (index % 8 === 4) return { x: -30, y: 81, z: -13 + dz };
  if (index % 4 === 2) return { x: -20, y: height + 45, z: -15 + dz };
  return { x: index % 2 === 0 ? 39 : -39, y: height + rise + 19, z: -12 + dz };
}
