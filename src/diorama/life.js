import { characterAppearance } from "../characters.js";
import { crimeDirective } from "../crime.js";
import { hasArrived } from "../movement.js";
import { toPixels } from "../layout.js";
import { reactionFor } from "../moments.js";
import { speakerFor } from "../dialogue.js";
import { turns, busStops, drawVehicle } from "./vehicles.js";
import { cafe } from "../spaces.js";
import { travelMode } from "../resident-behavior.js";

const seats = new Set(["typing", "studying", "eating", "sitting"]);
function pedalLeg(k, side, phase, waist, trousers) {
  // The pedal determines the ankle position. Bend a two-link knee forward
  // to keep the rider's shoes on the crank for an entire revolution.
  const x = 1.65 * side, z = side * Math.sin(phase) * 1.7;
  const ankle = 5.35 + side * Math.cos(phase) * 1.7;
  const rise = waist - ankle, d = Math.hypot(rise, z);
  const bend = Math.sqrt(Math.max(0, 3.8 ** 2 - d * d / 4)) / d;
  const knee = (waist + ankle) / 2 + z * bend, forward = z / 2 + rise * bend;
  k.beam(x, waist, 0, x, knee, forward, 1.92, trousers);
  k.beam(x, knee, forward, x, ankle, z, 1.68, trousers);
  k.box(x, ankle, z + .32, 1.93, 1.47, 3.15, "#373335");
}

const ink = "#2c2c2c", brass = "#e7b867", ivory = "#fff5db";
const sides = [-1, 1];

// The head is just over one fifth of a standing figure. Keep hair, hats and
// coats recognizable from above, adding the small features only at close range.
function face(k, a, y, t, close, mood, speaking, masked, prone) {
  const cap = a.role === "police" || a.role === "driver";
  const cook = a.role === "cook";
  k.ball(0, y, 0, 1.56 + (a.seed % 7) * .035, 2.09, 1.78, a.skin);
  k.ball(0, y + 1.19, -.27, 1.88, 1.17, 1.87, a.hair);
  k.ball(0, y + .37, -.99, 1.71, 1.74, 1.08, a.hair);
  if (a.hairstyle === 3) k.ball(0, y + .96, -2.05, 1.25, 1.23, 1.1, a.hair);
  if (a.hairstyle === 2) {
    k.ball(0, y - .92, -1.34, 1.85, 2.7, .98, a.hair);
    for (const s of sides) k.ball(s * 1.55, y - .52, -.48, .42, 2.36, .93, a.hair);
  }
  if (cap) {
    const band = a.role === "driver" ? "#175d53" : "#253750";
    k.cylinder(0, y + 1.84, 0, 2.08, 1.92, 1.17, band, 12);
    k.cylinder(0, y + 1.35, 0, 1.97, 1.97, .21, a.role === "driver" ? brass : "#142035", 12);
    k.box(0, y + 1.15, 1.71, 3.12, .21, 1.77, "#1d3042", 0, .1);
    k.ball(0, y + 1.87, 2.01, .35, .4, .13, brass);
  } else if (cook) {
    k.cylinder(0, y + 1.94, 0, 1.99, 1.99, 1.43, "#edeada", 12);
    k.ball(0, y + 2.84, 0, 2.43, 1.13, 2.48, "#fff9e9");
    for (const s of sides) k.ball(s * 1.03, y + 2.72, .87, 1.37, 1.21, 1.44, "#fff9e9");
  } else {
    if (a.hairstyle === 1) k.ball(.25, y + 1.96, .26, 1.61, 1.01, 1.58, a.hair);
    if (a.hairstyle === 4) k.ball(.28, y + 1.02, 1.16, 1.41, .59, .67, a.hair);
    else k.ball(-.65, y + 1.19, .99, 1.01, .66, .78, a.hair);
  }
  if (masked) k.box(0, y - .91, 1.43, 2.76, 1.46, .86, "#25344a");
  if (!close) return;
  const alarm = mood === "scared", smile = ["happy", "excited", "relieved"].includes(mood);
  const brow = mood === "angry" ? .35 : mood === "sad" || alarm ? -.31 : -.07;
  for (const s of sides) {
    k.ball(1.59 * s, y - .15, .04, .29, .48, .29, a.skin);
    k.ball(1.53 * s, y + .75, .43, .29, .75, .58, a.hair);
    const blink = prone || t % 5.4 < .12;
    k.ball(.68 * s, y - .09, 1.6, .15, blink ? .042 : alarm ? .29 : .21, .16, ink);
    if (!blink) k.ball(.68 * s - .044, y - .041, 1.744, .043, .044, .037, ivory);
    k.box(.69 * s, y + .39, 1.56, .65, .12, .16, a.hair, s * .45, 0, s * brow);
    if (a.glasses) {
      for (const d of sides) {
        k.box(.69 * s, y - .08 + d * .42, 1.82, 1.14, .075, .09, ink);
        k.box(.69 * s + d * .55, y - .08, 1.82, .08, .86, .09, ink);
      }
      k.beam(s * 1.27, y + .24, 1.82, s * 1.73, y + .24, .09, .1, ink);
    }
  }
  if (!masked) {
    k.ball(0, y - .44, 1.68, .21, .29, .23, a.skin);
    const open = speaking ? .1 + .14 * Math.abs(Math.sin(t * 11)) : alarm ? .31 : .071;
    k.ball(0, y - .97, 1.5, alarm ? .25 : .39, open, .1, "#622f27");
    if (!alarm && !speaking) {
      const curve = smile ? .13 : mood === "sad" || mood === "angry" ? -.06 : .046;
      for (const s of sides) k.beam(.21 * s, y - .97, 1.54, .46 * s, y - .97 + curve, 1.49, .105, "#622f27");
    }
  }
  if (a.glasses) k.box(0, y + .11, 1.82, .28, .08, .1, ink);
}

function clothing(k, a, waist, shoulder, close) {
  const width = 4.08 + (a.seed % 7) * .09;
  const uniform = a.role === "driver" || a.role === "police";
  const apron = a.role === "cook" || a.role === "server";
  k.box(0, waist + .02, 0, 4, 1.44, 2.94, a.trousers);
  k.box(0, (waist + shoulder) / 2 + .28, 0, width - .51, shoulder - waist -.24, 2.68, a.shirt);
  k.ball(0, shoulder - .27, 0, width * .61, 1.2, 1.52, a.shirt);
  k.cylinder(0, shoulder + 1.05, 0, .81, .83, 1.78, a.skinShade, 8);
  k.cylinder(0, shoulder + .85, 0, .99, 1.15, .42, a.shirtShade, 8);
  if (a.jacket) {
    k.box(0, waist + 2.3, -.97, width + .38, 6.69, 1.32, a.shirtShade);
    for (const s of sides) {
      k.box(s * 1.51, waist + 2.34, .28, 1.45, 6.75, 2.53, a.shirtShade, 0, 0, -s * .037);
      k.beam(s * 1.36, shoulder + .23, 1.48, s * .76, shoulder - 2.19, 1.48, .39, a.shirt);
    }
  }
  if (apron) {
    k.box(0, waist + .73, 1.52, 3.82, 4.19, .28, "#ede7d2");
    k.box(0, waist + 3.49, 1.46, 2.99, 2.23, .25, "#f6efd9");
    k.box(0, waist + 2.22, 1.71, 3.87, .34, .14, "#b3835c");
  }
  if (uniform) {
    k.box(0, waist + .61, 0, 4.15, .54, 3.08, "#293544");
    k.box(0, shoulder - 1.8, 1.51, .48, 3.58, .17, "#203540");
    k.ball(1.15, shoulder - .98, 1.39, .38, .52, .11, brass);
    for (const s of sides) k.box(1.97 * s, shoulder + .35, 0, 1.21, .22, 1.26, a.shirtShade);
  }
  if (!close) return;
  const trim = uniform ? ivory : a.shirtShade;
  for (const s of sides) {
    k.beam(.93 * s, shoulder + .53, 1.21, .38 * s, shoulder - .45, 1.53, .42, trim);
    if (apron) k.box(1.12 * s, shoulder - .42, 1.41, .28, 1.68, .21, ivory);
    if (uniform) k.box(1.16 * s, shoulder - 1.84, 1.37, 1.1, .18, .17, a.shirtShade);
    // Two creases where the tucked shirt gathers against the belt.
    if (!apron) k.box(1.1 * s, waist + 1.33, 1.36, 1.41, .14, .09, a.shirtShade, 0, 0, s * .2);
  }
}

// A movement cycle covers 32 map units on foot (42 running). Two strides per
// cycle plant each shoe for eight units, then swing it through above ground.
export function stepPose(phase, side, running, scale) {
  const turn = (phase / Math.PI + (side > 0 ? 0 : .5)) % 1;
  const half = (running ? 5.25 : 4) / scale;
  if (turn < .5) return { z: half * (1 - 4 * turn), lift: 0 };
  const progress = 2 * turn - 1;
  return { z: -half * Math.cos(Math.PI * progress),
    lift: (running ? 2.3 : 1.35) * Math.sin(Math.PI * progress) };
}

function leg(k, s, waist, shoe, trousers, lean, close, seated, prone) {
  const x = s * 1.03;
  const ankle = .79 + shoe.lift, z = shoe.z;
  // Solve the knee from the ankle and hip. Fixed ankles let a waiting rider
  // transfer weight without sliding across the sidewalk.
  const rise = waist - ankle, distance = Math.hypot(rise, z);
  const bend = Math.sqrt(Math.max(0, 4.36 ** 2 - distance ** 2 / 4)) / distance;
  const kneeZ = seated ? 3.86 : z / 2 + rise * bend;
  const knee = seated ? 4.6 : (waist + ankle) / 2 + z * bend;
  k.beam(x, waist, 0, x - lean / 2, knee, kneeZ, 1.72, trousers);
  k.beam(x - lean / 2, knee, kneeZ, x - lean, ankle, z, 1.46, trousers);
  k.box(x - lean, .52 + shoe.lift, z + .56, 1.64, 1.05, 2.97, "#393331");
  if (close) {
    k.ball(x - lean / 2, knee, kneeZ, .86, .91, .83, trousers);
    k.box(x - lean, .13 + shoe.lift, z + .56, 1.69, .25, 3, "#252828");
  }
  if (!seated && !prone) k.shade(x - lean, z + .47, 1.95, 2.7, .37 - .1 * shoe.lift, .09);
}

// A neutral pose from the same mesh and wardrobe, including for former residents.
export function poseForPortrait(k, p) {
  const person = { ...p, alive: true, mealOrder: null };
  const motion = { x: 0, y: 0, pose: "idle", stationFacing: "south" };
  figure(k, { motion: { [p.id]: motion } }, person, motion, 0, 0, 1, null, null, true);
}

function figure(k, state, p, m, x, z, time, room, ride, close) {
  const bike = m.vehicle === "bike", driver = m.vehicle === "car" || m.vehicle === "bus";
  const a = characterAppearance(p), c = crimeDirective(state, p);
  const moving = !ride && !hasArrived(state, p) && m.moved && !["confront", "aftermath"].includes(c?.encounter.phase);
  const pose = ride ? "sitting" : c?.target.pose || (moving ? "walking" : m.pose);
  const onSofa = room?.b.type === "home" && !moving && pose === "idle" && x - room.x < 0 && z > room.z;
  const seated = onSofa || seats.has(pose),
    asleep = pose === "sleeping",
    prone = asleep || !p.alive || pose === "down";
  const running = moving && travelMode(p) === "run";
  const phase = (m.gaitPhase || 0) + (a.seed % 13) * Math.PI / 13;
  const step = moving ? Math.cos(2 * phase) : 0;
  const swing = 1.92 + (a.seed % 5) * .22 + (running ? .77 : 0);
  const chat = !moving && !prone && !ride && speakerFor(state, p.id);
  const partner = chat && state.motion[chat.partnerId];
  const mood = !ride && !prone && (reactionFor(state, p.id)?.mood || chat?.mood);
  const scared = mood === "scared" || pose === "frightened";
  const nervous = mood === "nervous", angry = mood === "angry", sad = mood === "sad";
  const excited = mood === "excited", happy = mood === "happy" || mood === "relieved";
  const t = time + (a.seed % 131) * .01;
  let angle = ride?.angle ?? turns[moving || m.waitingBus ? m.facing : c?.target.facing || m.stationFacing] ?? 0;
  if (partner && !c?.weapon) {
    const point = toPixels(partner);
    angle = Math.atan2(point.x - x, point.y - z);
  } else if (moving && m.targetX != null && m.targetY != null) {
    const target = toPixels({ x: m.targetX, y: m.targetY });
    if (Math.hypot(target.x - x, target.y - z) > .1) angle = Math.atan2(target.x - x, target.y - z);
  } else if (m.waitingBus) {
    const ticket = m.route?.[0];
    if (ticket) {
      const stop = toPixels(ticket);
      angle = Math.atan2(stop.x - x, stop.y - z);
    }
  }
  const lean = m.waitingBus ? .46 * Math.sin(t * 1.17) : 0;
  const compression = (running ? 1.28 : .84) * step ** 2;
  const waist = bike ? 10.45 : seated ? 5.1 : 9.34 - compression;
  const shoulder = waist + 5.54 - (scared ? .57 : sad ? .38 : 0);
  const nod = chat ? Math.sin(t * (chat.speaking ? 7 : 4)) * .2 : 0;
  const head = shoulder + 3.08 + nod + (sad ? -.27 : 0);
  const floor = bike ? .54 : ride ? ride.rideHeight + 5 * (.92 - a.scale) : room ? 1.55 : 1.05;
  if (!ride) {
    k.at(x, floor, z);
    k.shade(0, 0, 5.2, 4.6, .28, .06);
  }
  if (prone) k.at(x, asleep ? 8 : 2, z + 9, 0, a.scale, -Math.PI / 2);
  else k.at(x + Math.cos(angle) * lean * a.scale, floor, z - Math.sin(angle) * lean * a.scale,
    angle + (scared ? .036 * Math.sin(t * 18) : 0), a.scale);
  clothing(k, a, waist, shoulder, close);
  face(k, a, head, t, close, scared ? "scared" : mood, chat?.speaking, c?.masked, prone);
  for (const s of sides) {
    const stride = swing * step * s;
    if (bike) pedalLeg(k, s, m.gaitPhase || 0, waist, a.trousers);
    else {
      const shoe = moving ? stepPose(phase, s, running, a.scale) :
        { z: seated ? 3.96 : s * ((a.seed % 3) + 1) * .18, lift: 0 };
      leg(k, s, waist, shoe, a.trousers, lean, close, seated, prone);
    }
    const wave = Math.sin(t * 6 + s);
    let handZ = .24 - stride, handY = waist - .52 + Math.abs(step) + (running ? 1.23 : 0), handX = 2.97;
    if (seated || ["serving", "cooking", "talking", "sweeping"].includes(pose) || p.mealOrder?.stage === "served") {
      handZ = 4.5 + wave * .45;
      handY = shoulder - 2.5 + wave * .54;
      if (pose === "eating") handY += 2 + 2 * wave;
    }
    if (chat?.speaking || (!chat && happy && s === 1)) {
      handX = 3.2 + .85 * Math.sin(t * 3 + s);
      handZ = 3.7 + wave;
      handY = shoulder + (s > 0 ? -.54 : -2) + .95 * wave;
    }
    if (excited) {
      handX = 4.8 + .6 * wave; handY = shoulder + 4.6 + wave; handZ = 1;
    } else if (angry) {
      handX = s > 0 ? 2 : 3.3; handZ = s > 0 ? 5 + wave : 1.3;
      handY = shoulder + (s > 0 ? wave : -3.3);
    } else if (scared || nervous) {
      handX = scared ? 3 : 1.1;
      handZ = scared ? 2.5 : 3.1;
      handY = shoulder + (scared ? 2.2 : -.8) + .42 * Math.sin(t * 20 + s);
    } else if (sad) {
      handX = s > 0 ? 1 : 3; handZ = s > 0 ? 2.7 : 1;
      handY = shoulder + (s > 0 ? 2.7 + wave * .4 : -4.7);
    }
    if (c?.weapon) {
      handZ = 5; handY = shoulder;
    }
    if (pose === "surrender") {
      handZ = 1; handY = shoulder + 4;
    }
    if (bike || driver) {
      handX = bike ? 3.1 : 2.45; handY = bike ? 13 : 8.25; handZ = bike ? 4.55 : 4.45;
    }
    const elbowY = (handY + shoulder) / 2 - .64;
    const elbowX = s * (3.01 + (angry ? .62 : 0));
    const elbowZ = handZ * .42 - (running ? 1.34 : .5);
    const sleeve = a.jacket ? a.shirtShade : a.shirt;
    k.beam(s * 2.05, shoulder, 0, elbowX, elbowY, elbowZ, 1.44, sleeve);
    k.beam(elbowX, elbowY, elbowZ, s * handX, handY, handZ, 1.06, a.jacket ? sleeve : a.skin);
    k.ball(s * handX, handY, handZ, .62, .72, .64, a.skin);
    if (close) {
      k.ball(s * 1.95, shoulder - .28, 0, .98, .78, 1.09, sleeve);
      k.ball(elbowX, elbowY + .17, elbowZ, .81, .54, .83, a.jacket ? a.shirt : a.shirtShade);
    }
    if (c?.weapon && s === 1) k.box(3, handY + .65, handZ + 1, 1.3, 1.3, 4, "#293039");
  }
  if (p.mealOrder?.stage === "served") plate(k, 0, 11, 5);
  if (pose === "sweeping") {
    const reach = 6 + 2 * Math.sin(time * 3);
    k.beam(2.9, 14, 3, 3, 1, reach, 0.74, "#94653c");
    k.box(3, 1, reach, 7, 2, 1.6, "#daa454");
  }
}
function plate(k, x, y, z) {
  k.cylinder(x, y, z, 5.2, 4.4, 0.8, "#fff9ec", 14);
  k.ball(x, y + 0.63, z, 3.9, 0.9, 3, "#d38848");
  k.ball(x + 2, y + 1.1, z, 1.7, 0.8, 1.8, "#79a751");
}
// Moving highlights track the eight falling streams between the fountain tiers.
function fountain(k, time, square) {
  const { x, y } = toPixels(square);
  k.at(x, 0, y - 5);
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 + 0.2,
      s = Math.sin(angle),
      c = Math.cos(angle);
    const f = (time * 1.5 + i * 0.37) % 1,
      radius = 11 + 7 * f;
    k.ball(c * radius, 20.6 + f - 13.6 * f * f, s * radius, 0.78, 1.45, 0.78, "#f1fff9");
    const h = 36 + 8 * f * (1 - f);
    k.ball(c * 4 * f, h, s * 4 * f, 0.72, 0.9, 0.72, "#d9f8f7");
  }
}
function clockHands(k, room, hour) {
  k.at(room.x, 0, room.z);
  const a = (hour * Math.PI) / 6,
    u = 4.7 * Math.sin(a),
    v = 4.7 * Math.cos(a);
  for (const east of [true, false]) {
    const pt = (i, j) => (east ? [18.3, 87 + j, 27 - i] : [i, 87 + j, 45.3]);
    k.beam(...pt(0, 0), ...pt(u, v), 1.6, "#344854");
    k.beam(...pt(0, 0), ...pt(0, 7), 1.15, "#344854");
  }
}
// A shallow elliptical wake and a slight bob keep the ducks on the water.
function ducks(k, pond, time) {
  for (let i = 0; i < 3; i++) {
    const t = pond.x + time * 0.33 - i * 0.61;
    const x = pond.x + 24 * Math.sin(t),
      z = pond.z + 14 * Math.cos(t) + i * 2;
    k.at(x, 1.16, z, Math.atan2(24 * Math.cos(t), -14 * Math.sin(t)), i ? 0.67 : 1);
    const bob = 0.24 * Math.sin(t * 11);
    k.ball(0, 1.95 + bob, 0, 2.7, 2.5, 4.2, i ? "#ecbb56" : "#fff8dc");
    k.ball(0, 4.4 + bob, 2.8, 2.05, 2.15, 2.1, i ? "#ffcf69" : "#387867");
    k.box(0, 4 + bob, 5, 2.4, 0.85, 2, "#ffad2e");
    for (const side of [-1, 1]) {
      k.ball(1.59 * side, 4.78 + bob, 3.92, 0.38, 0.38, 0.38, "#302e25");
      k.beam(2.8 * side, 0.1, -2, 5.6 * side, 0.1, -7 - bob, 0.36, "#aae1d6");
    }
  }
}
export function drawLife(k, state, rooms, visible, square, ponds = [], scale = 1) {
  const time = state.activitySeconds || 0,
    people = [];
  k.start();
  busStops(k, visible);
  for (const room of rooms) {
    if (room.b.type === "school" && !room.open) clockHands(k, room, state.hour);
  }
  if (square) fountain(k, time, square);
  for (const pond of ponds) if (visible(pond.x, pond.z, 50)) ducks(k, pond, time);
  let ready = 0;
  for (const p of state.people) {
    const m = state.motion[p.id];
    if (!m || m.vehicle === "passenger") continue;
    if (p.mealOrder?.stage === "ready") ready++;
    const { x, y: z } = toPixels(m);
    if (!visible(x, z, m.vehicle === "bus" ? 62 : 36)) continue;
    const close = scale >= 2 || p.id === state.followId;
    if (m.vehicle && p.alive) {
      const seat = drawVehicle(k, m, x, z, characterAppearance(p));
      const drawRider = (rider, index) => {
        const motion = state.motion[rider.id], anchor = seat(index);
        figure(k, state, rider, motion, anchor.x, anchor.z, time, null, anchor, close || rider.id === state.followId);
        people.push({ p: rider, m: motion, ...anchor });
      };
      drawRider(p, -1);
      if (m.vehicle === "bus") {
        let index = 0;
        for (const rider of state.people)
          if (state.motion[rider.id]?.vehicle === "passenger" && rider.alive) drawRider(rider, index++);
      }
      continue;
    }
    const room = rooms.find((r) => Math.abs(r.x - x) < r.w / 2 && Math.abs(r.z - z) < r.h / 2);
    if (room && !room.open) continue;
    figure(k, state, p, m, x, z, time, room, null, close);
    people.push({ p, m, x, z });
    if (room?.b.type === "restaurant" && p.mealOrder?.stage === "eating") {
      const table = cafe.tables[Math.floor(p.mealOrder.seat / 2)];
      k.at(room.x, 0, room.z);
      plate(k, table.x + (p.mealOrder.seat % 2 ? 5 : -5), 9.6, table.y);
    }
  }
  const shop = rooms.find((r) => r.b.type === "restaurant");
  if (shop?.open) {
    k.at(shop.x, 0, shop.z);
    for (let i = 0; i < Math.min(ready, 6); i++) plate(k, -35 + 13 * i, 11.6, -9);
    if (state.people.some((p) => p.serviceTask?.startsWith("Cooking")))
      for (let i = 0; i < 3; i++) {
        const f = (time + i / 3) % 1;
        k.ball(-69 + Math.sin(i + time) * 2, 13 + 15 * f, -42, 1 + f, 1.6 + f, 1 + f, "#efe9d6");
      }
  }
  k.finish();
  return people;
}
