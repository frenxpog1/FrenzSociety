import { marketFrontages } from "../market-plan.js";
import { millBanks } from "./mill.js";
import { riverBank } from "./waterfront.js";
import { publicWalks } from "../lanes.js";
import { WORLD, roomSize } from "../spaces.js";
import { STREETS, buildingBounds, intersects, streetDistance, toPixels } from "../layout.js";
import { entrancePaths } from "../navigation.js";
import { BUS_STOPS } from "../transit.js";
import { gradient, oval, rounded, stroke } from "../paint.js";
import { compassFrame, drawCompass } from "../hud/instruments.js";

const { width: W, height: H } = WORLD;
const ink = "#304e4a", paper = "#fff0ca", water = "#509da5", clay = "#be6041";
const sides = [-1, 1];

function creek(ctx, hasMill) {
  // The centre of the main channel is west of the playable bounds.
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let y = 0; y <= H; y += 20) ctx.lineTo(riverBank(y), y);
  ctx.lineTo(0, H);
  ctx.closePath();
  if (hasMill) {
    ctx.moveTo(millBanks[0][1], millBanks[0][0]);
    for (const [y, left] of millBanks) ctx.lineTo(left, y);
    for (const [y, , right] of [...millBanks].reverse()) ctx.lineTo(right, y);
    ctx.closePath();
  }
  ctx.lineWidth = 25;
  ctx.strokeStyle = "#ece2bc";
  ctx.stroke();
  ctx.fillStyle = water;
  ctx.fill();
  for (let y = 24; y < H; y += 79) {
    const x = riverBank(y) / 2;
    if (x > 13) stroke(ctx, [[x - 10, y], [x + 10, y]], "#aeede0", 6);
  }
  if (hasMill !== undefined) {
    for (const y of [162, 676, 1220])
      rounded(ctx, riverBank(y) - 48, y - 10, 58, 20, 2, "#cc9058", "#715642", 5);
    for (const y of [219, 1240])
      stroke(ctx, [[riverBank(y) + 12, y], [104, y]], paper, 16);
  }
  if (hasMill) {
    rounded(ctx, 859, 684, 80, 26, 4, "#ffcb81", "#8a4f37", 8);
    roof(ctx, 871, 594, 91, 72, clay);
  }
}

function streets(ctx) {
  const roads = [
    ...STREETS.horizontal.map(y => [[0, y], [W, y]]),
    ...STREETS.vertical.map(x => [[x, 0], [x, H]]),
  ];
  for (const [width, color] of [
    [STREETS.pavement + 10, "#9c9e77"], [STREETS.pavement, "#e9d9b7"],
    [STREETS.asphalt, "#777e78"],
  ]) for (const road of roads) stroke(ctx, road, color, width);
  ctx.setLineDash([21, 34]);
  for (const road of roads) stroke(ctx, road, "#f8e7c393", 6);
  ctx.setLineDash([]);
  for (const y of STREETS.horizontal) {
    for (const side of sides) rounded(ctx, 0, y + side * 52 - 6, 93, 12, 1, ink);
    for (const x of STREETS.vertical) {
      rounded(ctx, x - 46, y - 46, 92, 92, 18, "#777e78");
      for (const side of sides) {
        const d = side * STREETS.crosswalkOffset;
        for (const t of [-18, 0, 18]) {
          rounded(ctx, x + d - 9, y + t - 4, 18, 8, 1, paper);
          rounded(ctx, x + t - 4, y + d - 9, 8, 18, 1, paper);
        }
      }
    }
  }
  for (const { curb: { x, y } } of BUS_STOPS) {
    oval(ctx, x, y, 23, 23, ink);
    oval(ctx, x, y, 14, 14, "#ffca62");
  }
}

function roof(ctx, x, y, w, h, color) {
  const left = x - w / 2, top = y - h / 2;
  rounded(ctx, left + 8, top + 13, w + 6, h + 5, 7, "#27483758");
  rounded(ctx, left, top, w, h, 5, color, "#443d32", 7);
  rounded(ctx, left + 4, top + 4, w - 8, h / 2 - 4, 2, "#fff3c451");
  stroke(ctx, [[left + 5, y], [x + w / 2 - 5, y]], "#ffebb590", 6);
}

function building(ctx, b) {
  const { x, y } = toPixels(b), [w, h] = roomSize(b);
  if (b.type === "square") {
    rounded(ctx, x - 82, y - 61, 164, 122, 15, paper, "#af8c60", 8);
    for (const [r, c] of [[57, clay], [45, paper], [34, "#367f89"], [14, "#c1f5ef"]])
      oval(ctx, x, y, r, r, c);
    return;
  }
  if (b.type === "club") {
    rounded(ctx, x-w/2, y-h/2, w, h, 16, "#322742", "#9d5253", 9);
    oval(ctx,x,y,43,43,"#ffd07d");
    oval(ctx,x+16,y-12,37,37,"#322742");
    oval(ctx,x+23,y-3,10,10,"#72e6d9");
    return;
  }
  if (b.type === "graveyard") {
    rounded(ctx, x - 67, y - 50, 134, 100, 10, "#839572", ink, 6);
    for (const i of [-40, 0, 40]) for (const j of [-32, 4])
      rounded(ctx, x + i - 11, y + j, 22, 26, 5, "#f7ebc9");
    return;
  }
  const colors = { home: clay, hospital: "#197970", casino: "#8d3943", restaurant: "#b74a2f",
    office: "#426668", school: "#3c5369", church: "#45526a" };
  roof(ctx, x, y, w, h, colors[b.type] || "#566876");
  if (b.type === "hospital") {
    ctx.fillStyle = "#fffbdf";
    ctx.fillRect(x - 12, y - 40, 24, 80);
    ctx.fillRect(x - 40, y - 12, 80, 24);
  } else if (b.type === "casino") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    rounded(ctx, -25, -25, 50, 50, 2, "#ffcc60", "#fff6bf", 6);
    ctx.restore();
  } else if (b.type === "restaurant") {
    roof(ctx, x, y - 5, 80, h - 6, "#387775");
    for (let i = -4; i <= 4; i++)
      rounded(ctx, x + i * 22 - 11, y + 45, 22, 35, 3, i % 2 ? "#c8563c" : paper);
  } else if (b.type === "office") {
    for (const i of [-47, 0, 47]) rounded(ctx, x + i - 14, y - 38, 28, 76, 2, "#315566", "#a7c2b7", 5);
  } else if (b.type === "church" || b.type === "school") {
    roof(ctx, x, y + 7, 42, h, "#34415b");
    oval(ctx, x, y + 20, 13, 13, paper);
  } else {
    rounded(ctx, x + w * .21, y - h * .3, 20, 21, 2, "#784332", paper, 5);
  }
}

// Use the same seed trees as the landscape. A few broad crowns read better
// at this scale than every shrub along the avenues.
function trees(ctx, free) {
  function noise(i, salt) {
    const n = Math.sin(i * 12.091 + salt * 73.713) * 43758.5453;
    return n - Math.floor(n);
  }
  for (let i = 1; i < 770; i++) {
    const x = noise(i, 1) * (W + 1340) - 670, y = noise(i, 2) * (H + 1340) - 670;
    if (x < 110 || x > W + 35 || y < -35 || y > H + 35 ||
        streetDistance(x, y) < 86 || !free(x, y, 70, 70)) continue;
    const r = 27 + noise(i, 4) * 18;
    oval(ctx, x + 8, y + 13, r * 1.25, r, "#37614335");
    for (const [dx, dy, f] of [[-18, 11, .71], [18, 7, .87], [0, -14, 1]]) {
      const c = noise(i, 3) < .35 ? "#477663" : i % 5 ? "#689259" : "#98a559";
      oval(ctx, x + dx, y + dy, r * f, r * f, "#3e644c");
      oval(ctx, x + dx, y + dy - 4, r * f - 3, r * f - 4, c);
      oval(ctx, x + dx - 7, y + dy - 11, r * f * .52, r * f * .49, "#f4ed8b35");
    }
  }
}

function gardens(ctx, free, hasMill, buildings) {
  function pond(x, y, r) {
    oval(ctx, x, y, r + 10, r * .75 + 10, "#e7ddb5");
    oval(ctx, x, y, r, r * .75, water);
    stroke(ctx, [[x - 14, y], [x + 13, y]], "#c8f7e3", 7);
  }
  if (free(2049, 701, 236, 303)) {
    stroke(ctx, [[2049, 877], [2049, 824], [2103, 845], [2188, 845], [2216, 811],
      [2216, 570], [2186, 541], [2049, 541], [2049, 524]], paper, 13);
    rounded(ctx, 1931, 670, 236, 155, 18, "#508564", paper, 9);
    for (const i of sides) for (const j of sides)
      rounded(ctx, 2049 + i * 60 - 47, 748 + j * 38 - 25, 94, 50, 9, "#9eb966", paper, 6);
    pond(2049, 748, 34);
    roof(ctx, 2049, 617, 206, 106, "#51928a");
    for (let i = -2; i <= 2; i++)
      stroke(ctx, [[2049 + i * 37, 571], [2049 + i * 37, 663]], "#e1f3ce", 7);
  } else if (free(2110, 711, 152, 128)) pond(2110, 711, 61);
  if (hasMill) {
    for (const points of [
      [[814, 690], [859, 697]], [[939, 697], [967, 697], [998, 670]],
      [[967, 697], [996, 748], [996, 807], [977, 876]],
    ]) stroke(ctx, points, paper, 13);
  } else if (free(907, 782, 152, 128)) pond(907, 782, 61);
  for (const [x, y] of [[210, 606], [878, 1520], [1540, 1100]])
    if (free(x, y, 152, 128)) pond(x, y, 61);
  for (const [x, y] of [[1259, 305], [576, 1335]]) if (free(x, y, 154, 96)) {
    rounded(ctx, x - 68, y - 40, 136, 80, 2, "#578478", paper, 7);
    if (y === 305) {
      rounded(ctx, x - 68, y - 40, 136, 80, 2, "#408a92", paper, 7);
      rounded(ctx, x - 19, y - 37, 38, 42, 1, clay, paper, 3);
      oval(ctx, x, y - 30, 8, 8, paper);
    } else stroke(ctx, [[x, y - 40], [x, y + 40]], paper, 6);
  }
  for (const [x, y] of [[621, 617], [2053, 125], [2190, 125], [2188, 230], [881, 1270],
    [1607, 1340], [1746, 1340], [192, 1368], [331, 1368]]) if (free(x, y, 126, 88)) {
    rounded(ctx, x - 60, y - 40, 120, 80, 5, "#a58855");
    for (let d = -42; d <= 42; d += 28)
      rounded(ctx, x + d - 7, y - 34, 14, 68, 4, "#5c8c4f", "#bacc71", 4);
  }
  for (const x of [579, 661]) if (free(x, 691, 80, 50)) roof(ctx, x, 691, 78, 46, "#b66d3a");
  for (const [x, y] of [[1037, 782], [1142, 785]]) if (free(x, y, 66, 70)) roof(ctx, x, y, 60, 50, "#43545a");
  for (const b of buildings) if (b.type === "home") {
    const { x, y } = toPixels(b);
    for (const i of sides) {
      const u = x + i * 76;
      if (free(u, y - 8, 9, 129)) stroke(ctx, [[u, y + 55], [u, y - 72]], "#6d935b", 10);
      if (free(x + i * 43, y - 78, 66, 9))
        stroke(ctx, [[u, y - 78], [x + i * 10, y - 78]], "#6d935b", 10);
    }
    if (free(x, y - 109, 136, 44)) {
      oval(ctx, x - 43, y - 107, 24, 22, "#588253");
      oval(ctx, x - 50, y - 114, 13, 12, "#99b75b");
    }
  }
}

function plan(ctx, buildings, hasMill) {
  ctx.fillStyle = gradient(ctx, 0, 0, W, H, "#c6d59b", "#9fbc82");
  ctx.fillRect(0, 0, W, H);
  const walks = publicWalks(buildings);
  for (const { building: b, points } of entrancePaths(buildings)) {
    const { x, y } = toPixels(b);
    walks.push([[x, y + roomSize(b)[1] / 2], ...points.map(p => [p.x, p.y])]);
  }
  const lots = buildings.map(b => buildingBounds(b, 3));
  for (const line of walks) for (let i = 1; i < line.length; i++) {
    const [x, y] = line[i - 1], [u, v] = line[i];
    lots.push({ left: Math.min(x, u) - 9.5, right: Math.max(x, u) + 9.5,
      top: Math.min(y, v) - 9.5, bottom: Math.max(y, v) + 9.5 });
  }
  function free(x, y, w, h) {
    const rect = { left: x - w / 2, right: x + w / 2, top: y - h / 2, bottom: y + h / 2 };
    return !lots.some(lot => intersects(lot, rect));
  }
  trees(ctx, free);
  creek(ctx, hasMill);
  if (hasMill !== undefined) gardens(ctx, free, hasMill, buildings);
  for (const site of marketFrontages(buildings)) {
    const {left,right,top,bottom} = site.bounds;
    if (hasMill === undefined || free((left+right)/2, (top+bottom)/2, right-left, bottom-top))
      roof(ctx, site.x, site.y, site.width, 46, site.index%2 ? ink : clay);
  }
  for (const walk of walks) stroke(ctx, walk, paper, 17);
  streets(ctx);
  for (const b of buildings) building(ctx, b);
}

function viewport(ctx, footprint, tracked) {
  ctx.beginPath();
  footprint.forEach(({ x, y }, i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#173a37c9";
  ctx.lineWidth = 30;
  ctx.stroke();
  ctx.strokeStyle = "#fffbea";
  ctx.lineWidth = 15;
  ctx.stroke();
  ctx.rect(0, 0, W, H);
  ctx.fillStyle = "#122f3330";
  ctx.fill("evenodd");
  if (tracked) {
    const { x, y } = tracked;
    oval(ctx, x, y, 53, 53, ink);
    oval(ctx, x, y, 43, 43, "#fffbea");
    oval(ctx, x, y, 29, 29, "#ef7927");
  }
}

// Only name nearby places that still exist on the current town plan.
export function mapCaption(frame, sites) {
  if (frame.span >= 2150) return "Banwa";
  let closest = 148, caption = "Banwa";
  for (const {x, y, name} of sites) {
    const d = Math.hypot(x - frame.x, y - frame.y);
    if (d < closest) {
      closest = d;
      caption = name;
    }
  }
  return caption;
}

export function miniMap(jump, reset) {
  const button = document.querySelector("#miniMap"), tile = button?.querySelector("canvas");
  if (!tile) return;
  const ctx = tile.getContext("2d");
  const compass = document.querySelector("#compass");
  const locationLabel = document.querySelector("#mapLocation");
  const defaultTitle = button.title;
  let destinations = [];
  function location(e) {
    const b = tile.getBoundingClientRect();
    return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height];
  }
  button.addEventListener("click", e => {
    if (e.detail) jump(...location(e));
    else reset();
    document.querySelector(".map-options").open = false;
    document.querySelector("#worldCanvas")?.focus();
  });
  // On this small canvas the label is easier to read on demand.
  button.addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;
    const [x, y] = location(e);
    const lot = destinations.find(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
    const title = lot?.name ? "Go to " + lot.name : defaultTitle;
    if (button.title !== title) button.title = title;
  });
  button.addEventListener("pointerleave", () => { button.title = defaultTitle; });
  // Keep the paper map separate from the moving viewport and follow marker.
  const base = document.createElement("canvas");
  base.width = tile.width;
  base.height = tile.height;
  const map = base.getContext("2d");
  for (const layer of [ctx, map]) layer.setTransform(tile.width / W, 0, 0, tile.height / H, 0, 0);
  let lastLayout, lastView, lastCompass, points = [], lastLandmarks;
  return (buildings, footprint, tracked, hasMill, landmarks) => {
    const atlasVisible = tile.clientWidth > 0;
    const compassVisible = compass?.clientWidth > 0;
    if (!atlasVisible && !compassVisible) return;
    const layout = [String(hasMill), ...buildings.map(b => [b.type, b.name, b.x, b.y])].join(":");
    const view = [...footprint, ...(tracked ? [tracked] : [])]
      .map(p => Math.round(p.x) + "," + Math.round(p.y)).join(":");
    if (lastLayout !== layout || landmarks !== lastLandmarks) {
      if (lastLayout !== layout) plan(map, buildings, hasMill);
      destinations = buildings.map(b => ({ ...buildingBounds(b), name: b.name }));
      points = buildings.map(b => ({ ...toPixels(b), name:b.name }));
      for (const site of landmarks || []) points.push({x:site.x, y:site.z, name:site.name});
      lastLayout = layout;
      lastLandmarks = landmarks;
      lastCompass = lastView = null;
    }
    if (compassVisible && lastCompass !== view) {
      const frame = compassFrame(footprint);
      drawCompass(compass, base, frame, tracked);
      const label = mapCaption(frame, points);
      if (locationLabel.textContent !== label) locationLabel.textContent = label;
      lastCompass = view;
    }
    if (atlasVisible && lastView !== view) {
      ctx.drawImage(base, 0, 0, W, H);
      viewport(ctx, footprint, tracked);
      lastView = view;
    }
  };
}
