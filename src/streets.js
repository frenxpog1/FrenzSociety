import { publicWalks } from "./lanes.js";
import { marketFrontages, shopNames } from "./market-plan.js";
import { landscapePlots, plotBounds, drawLandscapePlots, drawRiverDetails, drawStreetDetails } from "./map-details.js";
import { BUS_STOPS } from "./transit.js";
import { characterAppearance } from "./characters.js";
import { bank, landing, millAvailable, millLot } from "./fishing.js";
import { WORLD, roomSize } from "./spaces.js";
import { STREETS, buildingBounds, intersects, streetDistance, toPixels } from "./layout.js";
import { entrancePaths } from "./navigation.js";
import { rounded, oval, stroke, gradient, shadow, text } from "./paint.js";
const { width: W, height: H } = WORLD;
function noise(n) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}
export function drawTree(ctx, x, y, r = 20) {
  oval(ctx, x + 9, y + 12, r * 1.1, r * 0.65, "#294d3b20");
  stroke(
    ctx,
    [
      [x, y + 10],
      [x, y - 8],
    ],
    "#817966",
    3,
  );
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, 2, x, y, r);
  g.addColorStop(0, "#8fb686");
  g.addColorStop(0.55, "#65996f");
  g.addColorStop(1, "#4c7c62");
  shadow(ctx, () => {
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const a = i / 16 * Math.PI * 2;
      const radius = r * (.92 + .09 * Math.sin(i * 2.4 + x * .02));
      const px = x + Math.cos(a) * radius, py = y - 6 + Math.sin(a) * radius * .88;
      if (i === 0) ctx.moveTo(px, py);
      else {
        const mid = a - Math.PI / 16;
        ctx.quadraticCurveTo(x + Math.cos(mid) * r * 1.06, y - 6 + Math.sin(mid) * r * .98, px, py);
      }
    }
    ctx.closePath(); ctx.fillStyle = g; ctx.fill();
  }, 5, 3, .13);
  stroke(ctx, [[x, y + 7], [x - 3, y + 1], [x - 7, y - 2]], '#5c785744', 1.2);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7;
    oval(
      ctx,
      x + Math.cos(a) * r * 0.42,
      y - 8 + Math.sin(a) * r * 0.32,
      r * 0.42,
      r * 0.35,
      i % 2 ? "#78a17b33" : "#a6c59a33",
    );
  }
}
const teal = "#147e7a", gold = "#f7b747", cream = "#fff1cf", tires = "#263239";
const carColors = ["#d75540", "#478882", "#edb245", "#f0e8cd", "#698cae", "#8d3a35", "#699d84", "#374962"];
const roadAngle = { north: 0, south: Math.PI, east: Math.PI / 2, west: -Math.PI / 2 };

function busStops(ctx) {
  for (const { curb, facing } of BUS_STOPS) {
    const a = roadAngle[facing];
    ctx.save();
    ctx.translate(curb.x, curb.y);
    ctx.rotate(a);
    rounded(ctx, -8, -24, 2.5, 48, 1, gold);
    for (let i = -2; i <= 2; i++) rounded(ctx, -5, i * 9, 3, 1.6, .5, cream);
    ctx.translate(-7, -14);
    ctx.rotate(-a);
    oval(ctx, 0, 1, 8.6, 8.6, "#23323148");
    oval(ctx, 0, 0, 8, 8, gold);
    oval(ctx, 0, 0, 6.7, 6.7, teal);
    rounded(ctx, -4, -4.5, 8, 8, 1.6, cream);
    rounded(ctx, -3, -3, 6, 3.2, 1, teal);
    for (const s of [-1, 1]) {
      oval(ctx, s * 2.35, 1.8, .7, .7, gold);
      rounded(ctx, s * 2.6 - .8, 2.9, 1.6, 1.8, .5, cream);
    }
    ctx.restore();
  }
}

function steeringWheel(ctx, x, y) {
  oval(ctx, x, y, 2.85, 2.5, tires);
  oval(ctx, x, y, 1, 1, "#98b0b2");
}

// A roofless cabin lets the actual driver and riders stay visible from above.
function occupant(ctx, a, x, y, steering = false) {
  ctx.save();
  ctx.translate(x, y);
  if (steering) {
    steeringWheel(ctx, 0, -4.2);
    for (const s of [-1, 1]) stroke(ctx, [[s * 3, 0], [s * 2.5, -4.3]], a.skin, 1.5);
  }
  rounded(ctx, -3.65, -1.7, 7.3, 4, 2, a.shirt);
  oval(ctx, 0, -.95, 2.65, 2.9, a.skin);
  oval(ctx, 0, -.35, 2.8, 2.9, a.hair);
  if (a.role === "driver" || a.role === "police") {
    rounded(ctx, -2.6, -4.2, 5.2, 2.4, 1, tires);
    oval(ctx, 0, -.4, 3.2, 3, a.shirtShade);
    rounded(ctx, -2.3, -2.8, 4.6, .7, .3, gold);
  }
  ctx.restore();
}

// The patrol sedan faces north in this canvas, south in the simulation.
const patrolAngle = car => Number.isFinite(car.angle) ? Math.PI - car.angle : roadAngle[car.facing] ?? 0;

// Inverse of the canvas transform. Picking the rear bench follows the detainee
// even when their normal standing hitbox would overlap the driver's seat.
export function patrolRiderAt(car, point) {
  const angle = patrolAngle(car), c = Math.cos(angle), s = Math.sin(angle);
  const dx = point.x - car.x, dy = point.y - car.y;
  const across = c * dx + s * dy, along = -s * dx + c * dy;
  if (Math.abs(across) > 10 || Math.abs(along) > 20) return;
  return along > 0 ? car.prisoner : car.driver;
}

// Keep both seats visible from above, as in the jeepney. The officer can be
// standing outside the rear door while the suspect is already in the car.
export function drawPatrolCar(ctx, car, time, followedId) {
  const navy = "#163858", white = "#f5f4e9", stripe = "#efb83d";
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(patrolAngle(car));
  shadow(ctx, () => rounded(ctx, -10, -20, 20, 40, 4, navy, tires, .65), 5, 3, .27);
  for (const s of [-1, 1]) {
    for (const y of [-12, 12]) rounded(ctx, s * 9.7 - .8, y - 3, 1.6, 6, .7, tires);
    rounded(ctx, s * 6.5 - 2, -19.5, 4, 1.65, .65, "#fff6c4");
    rounded(ctx, s * 6.5 - 2, 17.8, 4, 1.8, .65, "#df4036");
    rounded(ctx, s * 10 - 1.55, -9, 3.1, 2.2, .7, white, navy, .4);
  }
  rounded(ctx, -4.4, -19.6, 8.8, 1.7, .5, tires);
  rounded(ctx, -3, 17.5, 6, 1.8, .4, cream);
  text(ctx, "POLICE", 0, -13.8, 3.8, white, 850);
  const glass = gradient(ctx, -8, -13, 16, 4, "#bddbe3", "#4a7389");
  rounded(ctx, -8.7, -12.6, 17.4, 26, 2, glass);
  rounded(ctx, -9.6, -10, 19.2, 20.3, 1, "#192b3a");
  for (const s of [-1, 1]) {
    for (const y of [-4.8, 5.2]) {
      rounded(ctx, s * 4.4 - 3.85, y - 3.6, 7.7, 7.2, 1.6, "#4b6676");
      rounded(ctx, s * 4.4 - 3.3, y + 2.2, 6.6, 1.4, .65, "#76909a");
    }
    for (const y of [-9.8, .15]) {
      ctx.save();
      ctx.translate(s * 9.45, y);
      if (s === 1 && y > 0) ctx.rotate(-1.15 * car.door);
      if (s === -1 && y < 0) ctx.rotate(1.15 * (car.driverDoor || 0));
      rounded(ctx, -1, 0, 2, 9.65, .35, white, navy, .24);
      rounded(ctx, s * .72 - .18, .15, .36, 9.35, .18, stripe);
      rounded(ctx, -.38, 7.2, .76, 1.75, .32, navy);
      ctx.restore();
    }
  }
  if (!car.driver) steeringWheel(ctx, -4.4, -9);
  for (const [person, x, y] of [[car.driver,-4.4,-4.8],[car.prisoner,4.4,5.2]]) {
    if (!person) continue;
    if (person.id === followedId) oval(ctx, x, y - .6, 4.4, 4.4, "#ffb344");
    occupant(ctx, characterAppearance(person), x, y, person === car.driver);
  }
  // Freeze the alternating lamps with the simulation when paused.
  const red = Math.cos(time * Math.PI * 3) > 0;
  rounded(ctx, -8.25, -1.7, 16.5, 3.4, .8, tires);
  rounded(ctx, -7.5, -1.4, 15, 2.8, .6, white);
  for (const s of [-1, 1]) {
    const bright = s < 0 ? red : !red;
    const color = s < 0 ? (bright ? "#ff4742" : "#a4202b") : (bright ? "#3bafff" : "#14539b");
    ctx.shadowBlur = bright ? 7 : 0;
    ctx.shadowColor = color;
    rounded(ctx, s * 4.5 - 3, -1.4, 6, 2.8, .6, color);
    if (bright) rounded(ctx, s * 4.5 - 1.9, -.6, 3.8, .85, .4, "#ffffffce");
  }
  ctx.restore();
}

function cycle(ctx, m, a, color, time) {
  const phase = m.gaitPhase ?? time * 8;
  const side = m.facing === "west" || m.facing === "east";
  const scale = a.scale;
  ctx.scale(scale, scale);
  if (side) {
    if (m.facing === "west") ctx.scale(-1, 1);
    oval(ctx, 1, 1.5, 20, 3, "#14222945");
    for (const x of [-10, 10]) {
      for (let i = 0; i < 8; i++) {
        const angle = phase * 2 + i * Math.PI / 4;
        stroke(ctx, [[x, -6], [x + 6 * Math.cos(angle), -6 + 6 * Math.sin(angle)]], "#c9d4cf", .55);
      }
      ctx.beginPath();
      ctx.arc(x, -6, 6.4, 0, Math.PI * 2);
      ctx.lineWidth = 1.9;
      ctx.strokeStyle = tires;
      ctx.stroke();
    }
    stroke(ctx, [[-10, -6], [-3, -14], [0, -5], [-10, -6]], color, 1.65);
    stroke(ctx, [[-3, -14], [7, -14], [0, -5]], color, 1.65);
    stroke(ctx, [[10, -6], [6, -19], [4, -19]], color, 1.65);
    rounded(ctx, -7, -16, 7, 2.2, 1, tires);
    rounded(ctx, 8, -18, 7.5, 5, 1.2, "#cd9558");
    stroke(ctx, [[8, -18], [15, -18]], cream, 1.2);
    for (const s of [-1, 1]) {
      const fx = s * 3.1 * Math.sin(phase), fy = -6 - s * 3.1 * Math.cos(phase);
      stroke(ctx, [[-4, -16], [3 + fx * .6, -13 + fy * .21], [fx, fy]], s === 1 ? a.trousers : tires, 3.2);
      stroke(ctx, [[fx - 1, fy], [fx + 2.2, fy]], tires, 2);
    }
    stroke(ctx, [[-4, -17], [-1, -25]], a.shirt, 7);
    stroke(ctx, [[-1, -25], [1, -20], [5, -19]], a.skin, 2.4);
    stroke(ctx, [[-1, -25], [0, -22]], a.shirtShade, 3.5);
    oval(ctx, .3, -29.5, 3.8, 4.7, a.skin);
    oval(ctx, -.9, -31, 4, 4.1, a.hair);
    oval(ctx, 3, -29.2, .55, .7, tires);
    oval(ctx, 0, -33, 4.9, 3.3, color);
    rounded(ctx, -4.7, -32.7, 10.7, 1.3, .6, cream);
  } else {
    ctx.rotate(roadAngle[m.facing] ?? 0);
    oval(ctx, 1.5, 1, 7, 17, "#14222945");
    for (const s of [-1, 1]) {
      rounded(ctx, -1.2, s * 10 - 6, 2.4, 12, 1.2, tires);
      rounded(ctx, -1.5, s * 10 - 3.8, 3, 7.6, 1.5, color);
      stroke(ctx, [[s * 2, 3], [s * 4, s * 3.5 * Math.sin(phase)]], a.trousers, 3);
    }
    rounded(ctx, -4.1, -13, 8.2, 5, .9, "#cc9154", cream, .7);
    stroke(ctx, [[-7, -6], [7, -6]], tires, 1.5);
    for (const s of [-1, 1]) stroke(ctx, [[s * 4, 0], [s * 5.7, -6]], a.skin, 2.3);
    rounded(ctx, -5, -2, 10, 10, 3, a.shirt);
    oval(ctx, 0, -2, 4.6, 4.6, a.hair);
    oval(ctx, 0, -2.7, 4.7, 4.4, color);
    rounded(ctx, -3.8, -2, 7.6, 1.4, .7, cream);
  }
}

export function drawVehicle(ctx, p, m, x, y, time, riders = []) {
  if (!p.alive || !m.vehicle || m.vehicle === "passenger") return;
  const a = characterAppearance(p), color = carColors[a.seed % carColors.length];
  ctx.save();
  ctx.translate(x, y);
  if (m.vehicle === "bike") {
    cycle(ctx, m, a, color, time);
    ctx.restore();
    return;
  }
  ctx.rotate(roadAngle[m.facing] ?? 0);
  const bus = m.vehicle === "bus", w = bus ? 12 : 10.7, h = bus ? 32 : 22;
  const paint = bus ? "#295c89" : color;
  shadow(ctx, () => rounded(ctx, -w, -h, w * 2, h * 2, 5, paint, tires, .65), 5, 3, .27);
  rounded(ctx, -w + 1.8, -h + 4, 2 * w - 3.6, 2 * h - 9, 3, bus ? cream : "#374955");
  rounded(ctx, -w + 2.7, -h + 5, 2 * w - 5.4, 2 * h - 11, 2, bus ? "#bb8554" : "#27363b");
  for (const s of [-1, 1]) {
    rounded(ctx, s * (w - 4.4) - 2, -h + .9, 4, 2, .9, "#fff8cb");
    rounded(ctx, s * (w - 4.4) - 2, h - 3, 4, 2.2, .9, "#bd3939");
    rounded(ctx, s * w - 1.65, -h + 8, 3.3, 3, 1, paint);
  }
  if (bus) {
    rounded(ctx, -10, -31.5, 20, 4, 1.5, "#c64130");
    for (const side of [-1,1]) {
      rounded(ctx,side*10.5-1,-26,2,50,.75,gold);
      rounded(ctx,side*7-1.6,-31.5,3.2,1.4,.65,cream);
    }
    rounded(ctx, -9.4, -28, 18.8, 3, 1, "#8ebac0");
    rounded(ctx, -8.5, -22, 8, 6, 2, "#794331");
    occupant(ctx, a, -4.6, -20, true);
    for (let i = 0; i < 8; i++) {
      const sx = i % 2 ? -5 : 5, sy = -9 + Math.floor(i / 2) * 10;
      rounded(ctx, sx - 3.8, sy - 3, 7.6, 6.7, 1.6, "#7c4532");
      rounded(ctx, sx - 3.8, sy + 2, 7.6, 1.8, .8, "#dfa769");
      if (riders[i]) occupant(ctx, characterAppearance(riders[i]), sx, sy);
    }
    rounded(ctx, -11, 25, 22, 6.5, 2, "#214f78");
    text(ctx, "01", 0, 30, 5.5, cream, 850);
    if (Number.isInteger(m.busStop)) rounded(ctx, 8, -25, 7, 10, .8, gold);
  } else {
    rounded(ctx, -9, -18, 18, 10, 3, color);
    rounded(ctx, -8.5, -12, 17, 6, 1.9, gradient(ctx, -8, -12, 17, 6, "#cbdfdc", "#628e9e"));
    rounded(ctx, -9, 8, 18, 11, 3, color);
    rounded(ctx, -8, 8, 16, 3.6, 1.2, cream);
    for (const s of [-1, 1]) rounded(ctx, s * 4.2 - 3.8, -1, 7.6, 7, 2.3, "#a25d3d");
    occupant(ctx, a, -4.2, 1, true);
    rounded(ctx, -3, 19, 6, 2, .5, cream);
  }
  ctx.restore();
}

function intersectionNear(x, y, margin) {
  return (
    STREETS.vertical.some((v) => Math.abs(x - v) < margin) &&
    STREETS.horizontal.some((h) => Math.abs(y - h) < margin)
  );
}
function roadSurface(ctx) {
  // Union all pavement first, then curbs, then asphalt. Intersections remain open.
  for (const [width, color] of [
    [108, "#d6ddda"],
    [70, "#edf0e8"],
    [60, "#56626c"],
  ]) {
    for (const y of STREETS.horizontal)
      rounded(ctx, 0, y - width / 2, W, width, 0, color);
    for (const x of STREETS.vertical)
      rounded(ctx, x - width / 2, 0, width, H, 0, color);
  }
  // Fine aggregate is deliberately subtle, rather than a visible pixel texture.
  for (let i = 0; i < 3000; i++) {
    const x = noise(i * 3) * W,
      y = noise(i * 3 + 1) * H;
    if (streetDistance(x, y) < 29)
      oval(ctx, x, y, 0.35, 0.35, i % 2 ? "#ffffff0a" : "#15283510");
  }
  for (const y of STREETS.horizontal) {
    for (let x = 14; x < W; x += 28) {
      if (STREETS.vertical.some((v) => Math.abs(x - v) < 104)) continue;
      stroke(
        ctx,
        [
          [x, y],
          [x + 12, y],
        ],
        "#ded7b2",
        1.1,
      );
    }
    for (let x = 0; x < W; x += 24) {
      if (STREETS.vertical.some((v) => Math.abs(x - v) < 56)) continue;
      for (const d of [-1, 1])
        stroke(
          ctx,
          [
            [x, y + d * 36],
            [x, y + d * 53],
          ],
          "#aab9b544",
          0.6,
        );
    }
    for (const d of [-1, 1])
      for (let x = 6; x < W; x += 28) {
        if (STREETS.vertical.some((v) => Math.abs(x - v) < 105)) continue;
        stroke(
          ctx,
          [
            [x, y + d * 27],
            [x + 23, y + d * 27],
          ],
          "#e8ede680",
          0.8,
        );
      }
  }
  for (const x of STREETS.vertical) {
    for (let y = 10; y < H; y += 28) {
      if (STREETS.horizontal.some((v) => Math.abs(y - v) < 104)) continue;
      stroke(
        ctx,
        [
          [x, y],
          [x, y + 12],
        ],
        "#ded7b2",
        1.1,
      );
    }
    for (let y = 0; y < H; y += 24) {
      if (STREETS.horizontal.some((v) => Math.abs(y - v) < 56)) continue;
      for (const d of [-1, 1])
        stroke(
          ctx,
          [
            [x + d * 36, y],
            [x + d * 53, y],
          ],
          "#aab9b544",
          0.6,
        );
    }
    for (const d of [-1, 1])
      for (let y = 4; y < H; y += 28) {
        if (STREETS.horizontal.some((v) => Math.abs(y - v) < 105)) continue;
        stroke(
          ctx,
          [
            [x + d * 27, y],
            [x + d * 27, y + 23],
          ],
          "#e8ede680",
          0.8,
        );
      }
  }
  for (const x of STREETS.vertical)
    for (const y of STREETS.horizontal) {
      // Zebra crossings sit outside the junction, aligned with pedestrian routes.
      for (const side of [-1, 1]) {
        const xx = x + side * STREETS.crosswalkOffset,
          yy = y + side * STREETS.crosswalkOffset;
        for (let k = -24; k <= 24; k += 8) {
          rounded(ctx, xx - 10, y + k - 2, 20, 4, 1, "#f5f5ea");
          rounded(ctx, x + k - 2, yy - 10, 4, 20, 1, "#f5f5ea");
        }
        stroke(
          ctx,
          [
            [x - 25, yy + side * STREETS.stopGap],
            [x + 25, yy + side * STREETS.stopGap],
          ],
          "#d4ded4",
          2,
        );
        stroke(
          ctx,
          [
            [xx + side * STREETS.stopGap, y - 25],
            [xx + side * STREETS.stopGap, y + 25],
          ],
          "#d4ded4",
          2,
        );
      }
      for (const dx of [-1, 1])
        for (const dy of [-1, 1]) {
          // Rounded corner planting replaces square junction edges.
          rounded(ctx, x + dx * 44 - 6, y + dy * 44 - 6, 12, 12, 4, "#afbca8");
          rounded(ctx, x + dx * 44 - 3, y + dy * 44 - 3, 6, 6, 2, "#688d74");
          const px = x + dx * 51,
            py = y + dy * 51;
          oval(ctx, px + 2, py + 3, 3, 2, "#263e4d22");
          stroke(
            ctx,
            [
              [px, py + 3],
              [px, py - 12],
            ],
            "#50626a",
            1.6,
          );
          rounded(ctx, px - 2, py - 14, 4, 9, 1.3, "#34464e");
          oval(ctx, px, py - 11, 1, 1, dx === dy ? "#8dc5a0" : "#dd9a8b");
        }
    }
}
function drawShop(ctx, {index, x, y, width:w}) {
  const left = x - w/2;
  const paint = ["#35605c","#b38347","#984439","#23635d"][index];
  const [top, bottom] = index%2 ? ["#576d7c","#344655"] : ["#ca714f","#9b4b37"];
  rounded(ctx,left,y+12,w,34,1,"#d3c4a6");
  rounded(ctx,left+1,y-20,w-2,40,2,bottom,"#fff0d0",1.5);
  rounded(ctx,left+2,y-19,w-4,17,1,top);
  stroke(ctx,[[left+2,y-2],[left+w-2,y-2]],"#edd1ad",1.3);
  for (const dir of [-1,1]) {
    const u=x+dir*(w/2-11);
    rounded(ctx,u-5,y+2,10,9,1,"#f7dfb7");
    rounded(ctx,u-3,y+3,6,6,1,"#455957");
  }
  rounded(ctx,x-18,y+7,36,10,1,paint,"#f1dfae");
  text(ctx,shopNames[index],x,y+14,6,"#fff5d6",700);
  const stripe=(w-4)/11;
  for (let j=0;j<11;j++)
    rounded(ctx,left+2+j*stripe,y+18,stripe+.25,13,1.5,j%2 ? "#fff0ce" : paint);
  if (index===3) {
    oval(ctx,left+w-4,y+5,11,11,"#f2d49a");
    oval(ctx,left+w-4,y+5,9,9,"#3b7572");
    oval(ctx,left+w-4,y+5,2,2,"#ecc376");
  }
}
// Follow the bends of the race between the two road culverts. This layer
// is cached with the streets. The moving tackle belongs to the angler.
function drawMillPond(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(926, 524);
  ctx.bezierCurveTo(922, 568, 944, 612, 879, 631);
  ctx.bezierCurveTo(837, 668, 912, 705, 862, 749);
  ctx.bezierCurveTo(835, 807, 910, 830, 919, 848);
  ctx.lineTo(925, 876);
  ctx.lineTo(964, 876);
  ctx.bezierCurveTo(926, 829, 991, 829, 986, 784);
  ctx.bezierCurveTo(977, 726, 935, 753, 923, 699);
  ctx.bezierCurveTo(921, 634, 976, 636, 968, 524);
  ctx.closePath();
  for (const [size, color] of [[10,"#a6a47c"], [5,"#83ad8c"]]) {
    ctx.lineWidth = size; ctx.strokeStyle = color; ctx.stroke();
  }
  ctx.fillStyle = gradient(ctx, 850, 526, 120, 350, "#70b9af", "#408897");
  ctx.fill();
  ctx.clip();
  for (let i = 0; i < 260; i++) {
    const x = 850 + noise(i) * 135, y = 526 + noise(i + 22) * 350;
    stroke(ctx, [[x,y], [x+3+noise(i+3)*10,y-.5]], i%3 ? "#e0fff035" : "#2a686b40", 1);
  }
  for (const [x,y] of [[868,762], [949,811], [885,798], [936,747]]) {
    for (let i = 1; i <= 6; i++) {
      const xx = x + Math.sin(i*2.4)*i*1.9, yy = y + Math.cos(i*2.4)*i*1.45;
      oval(ctx, xx, yy+1, 3.6, 2.5, "#24585d63");
      oval(ctx, xx, yy, 3.4, 2.4, i%2 ? "#85ac61" : "#a5bd70");
    }
    oval(ctx,x,y,2.1,1.6,"#ffd1b9");
    oval(ctx,x,y,.9,.8,"#f9ac5f");
  }
  ctx.restore();
  const trail = [[814,690],[847,697],[967,697],[987,721],[bank.x,748],[bank.x,807],[977,842],[977,876]];
  stroke(ctx,trail,"#ae9573",12);
  stroke(ctx,trail,"#ddc6a0",10);
  // Red footbridge, clay tiles and paddle wheel above the landing.
  rounded(ctx,858,687,82,25,2,"#653d31");
  for (let i=0; i<16; i++) rounded(ctx,859+5*i,686,4.7,22,.5,i%3 ? "#bf8657" : "#d79e6d");
  for (const y of [684,706]) {
    stroke(ctx,[[859,y],[939,y]],"#a63f31",2.7);
    for (let x=859; x<=939; x+=10) oval(ctx,x,y,1.5,1.5,"#f0c675");
  }
  shadow(ctx,()=>rounded(ctx,825,560,91,70,2,"#f2cea3","#684536",2));
  for (const x of [841,871,901]) rounded(ctx,x-6,609,12,12,1,"#45625e","#98603d",1.4);
  rounded(ctx,821,553,99,54,2,"#994336");
  rounded(ctx,821,553,99,25,2,"#ce7049");
  for (let x=824; x<919; x+=5) stroke(ctx,[[x,555],[x,605]],"#ec9b6355",1.3);
  stroke(ctx,[[822,579],[919,579]],"#f7ae72",3);
  rounded(ctx,886,617,24,39,3,"#54362e");
  for (let i=0; i<8; i++) rounded(ctx,884,618+i*4.8,28,3,1,"#bc7d43");
  stroke(ctx,[[882,637],[914,637]],"#453e35",3);

  // Align the open side of the pier with the final westward step.
  const {x,y} = landing;
  shadow(ctx,()=>rounded(ctx,x-6,y-42,34,55,1,"#6c4030"),5,3,.28);
  for (let i=0; i<11; i++) {
    const v = y-42+i*5;
    rounded(ctx,x-6,v,34,4.6,.4,i%3 ? "#b77f52" : "#d19a68");
    stroke(ctx,[[x-5,v+.4],[x+27,v+.4]],"#efc58e",.5);
    for (const u of [x-4,x+25]) oval(ctx,u,v+2,.44,.44,"#704131");
  }
  for (const u of [x-4,x+25]) for (const v of [y-40,y-16,y+10]) {
    oval(ctx,u,v,2.1,2.6,"#613f30");
    oval(ctx,u,v-1.4,2.1,1.8,"#e5c894");
  }
  // A skiff tied up north of the free casting lane.
  stroke(ctx,[[x-4,y-41],[x-16,y-34]],"#705639",.9);
  ctx.save(); ctx.translate(x-19,y-18); ctx.rotate(.18);
  oval(ctx,1,2,8.5,17,"#204b5e66");
  oval(ctx,0,0,8,17,"#f6e8cb");
  oval(ctx,0,0,6.6,15.4,"#144f58");
  oval(ctx,0,0,5.5,14,"#965437");
  for (const v of [-6,6]) rounded(ctx,-5.5,v-1.5,11,3,.5,"#d0b995");
  stroke(ctx,[[-4,-12],[7,8]],"#f4ce92",1.1);
  ctx.restore();
}
export function drawEnvironment(ctx, buildings) {
  rounded(ctx, 0, 0, W, H, 0, gradient(ctx, 0, 0, W, H, "#aec4a0", "#91b497"));
  for (let i = 0; i < 60; i++) {
    const x = noise(i * 4) * W,
      y = noise(i * 4 + 1) * H;
    oval(
      ctx,
      x,
      y,
      40 + noise(i * 4 + 2) * 80,
      22 + noise(i * 4 + 3) * 60,
      "#d0dcc41a",
    );
  }
  // Soft riverbank and water, with smooth bezier banks.
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(76, 0);
  ctx.bezierCurveTo(95, 300, 55, 370, 73, 600);
  ctx.bezierCurveTo(104, 900, 46, 1110, 77, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fillStyle = "#d0d7b3";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(65, 0);
  ctx.bezierCurveTo(84, 300, 44, 370, 62, 600);
  ctx.bezierCurveTo(93, 900, 35, 1110, 66, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fillStyle = gradient(ctx, 0, 0, 70, H, "#78b5bd", "#649da8");
  ctx.fill();
  for (let i = 0; i < 30; i++) {
    const x = 12 + noise(i) * 30,
      y = i * 49;
    stroke(
      ctx,
      [
        [x, y],
        [x + 19, y],
      ],
      "#d9f0e533",
      1,
    );
  }
  drawRiverDetails(ctx);
  const entrances = entrancePaths(buildings);
  const shops = marketFrontages(buildings);
  const [mx,my,mw,mh] = millLot;
  const mill = millAvailable(buildings) && {left:mx-mw/2, right:mx+mw/2, top:my-mh/2, bottom:my+mh/2};
  if (mill) drawMillPond(ctx);
  const plots = landscapePlots(buildings, entrances).filter(plot =>
    !(mill && intersects(plotBounds(plot),mill)) &&
    !shops.some(({bounds})=>intersects(plotBounds(plot),bounds)));
  drawLandscapePlots(ctx, plots);
  // Door-to-sidewalk routes use the same obstacle-aware planner as residents.
  for (const { building, points } of entrances) {
    if (!points.length) continue;
    const b = toPixels(building),
      edgeY = b.y + roomSize(building)[1] / 2;
    const path = [[b.x, edgeY], ...points.map((p) => [p.x, p.y])];
    stroke(ctx, path, "#7f9f8544", 16);
    stroke(ctx, path, "#d4d7ca", 12);
    stroke(ctx, path, "#e6e6db80", 9);
  }
  for (const route of publicWalks(buildings)) {
    stroke(ctx,route,"#9c7659",20);
    stroke(ctx,route,"#d4c6ae",16);
  }
  for (const site of shops) {
    if (site.index !== 0 || !shops.some(other => other.index === 1 && other.square === site.square)) continue;
    const {x,y} = toPixels(site.square);
    rounded(ctx,x-6,y-128,32,74,1,"#d3c4a6");
    for (let i=0;i<9;i++) stroke(ctx,[[x-5,y-126+i*8],[x+25,y-126+i*8]],"#ab977f",.7);
  }
  roadSurface(ctx);
  drawStreetDetails(ctx);
  for (const shop of shops) drawShop(ctx, shop);
  for (const y of STREETS.horizontal) {
    for (const dy of [-1, 1]) {
      stroke(
        ctx,
        [
          [0, y + dy * 40],
          [70, y + dy * 40],
        ],
        "#eef0de",
        2,
      );
      stroke(
        ctx,
        [
          [0, y + dy * 47],
          [70, y + dy * 47],
        ],
        "#637e7b",
        2,
      );
    }
  }
  // Street furniture and planted canopies are excluded from building footprints.
  for (let i = 0; i < 190; i++) {
    const x = 110 + noise(i * 5) * (W - 140),
      y = 45 + noise(i * 5 + 1) * (H - 90),
      r = 12 + noise(i * 5 + 2) * 11;
    if (
      streetDistance(x, y) < 68 ||
      (mill && intersects({left:x-r,right:x+r,top:y-r,bottom:y+r},mill)) ||
      shops.some(({bounds})=>intersects({left:x-r,right:x+r,top:y-r,bottom:y+r},bounds)) ||
      plots.some(plot => { const p = plotBounds(plot); return x+r > p.left && x-r < p.right && y+r > p.top && y-r < p.bottom; }) ||
      buildings.some((b) => {
        const p = buildingBounds(b, 30);
        return x > p.left && x < p.right && y > p.top && y < p.bottom;
      })
    )
      continue;
    drawTree(ctx, x, y, r);
  }
  for (const y of STREETS.horizontal)
    for (let x = 150; x < W - 80; x += 270) {
      if (intersectionNear(x, y, 130)) continue;
      const yy = y - 45;
      stroke(
        ctx,
        [
          [x, yy + 4],
          [x, yy - 15],
          [x + 9, yy - 15],
        ],
        "#5c7175",
        1.5,
      );
      rounded(ctx, x + 5, yy - 17, 10, 3, 1.4, "#e4e8df");
      oval(ctx, x + 8, yy + 3, 9, 3, "#3e5b4730");
      rounded(ctx, x + 44, y + 40, 20, 8, 2, "#8b9d93");
      stroke(
        ctx,
        [
          [x + 45, y + 42],
          [x + 63, y + 42],
        ],
        "#c2cbc0",
        1,
      );
    }
  busStops(ctx);
  text(
    ctx,
    "WILLOW AVENUE",
    1190,
    STREETS.horizontal[0] + 4,
    6.5,
    "#dde4dd70",
    500,
  );
  text(
    ctx,
    "PARK STREET",
    560,
    STREETS.horizontal[1] + 4,
    6.5,
    "#dde4dd70",
    500,
  );
}
