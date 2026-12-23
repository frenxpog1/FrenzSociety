import { characterAppearance } from "../characters.js";
import { crimeDirective } from "../crime.js";
import { hasArrived } from "../movement.js";
import { toPixels } from "../layout.js";
import { reactionFor } from "../moments.js";
import { speakerFor } from "../dialogue.js";
import { turns, busStops, drawVehicle } from "./vehicles.js";
import { cafe } from "../spaces.js";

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

function figure(k, state, p, m, x, z, time, room, ride) {
  const bike = m.vehicle === "bike", driver = m.vehicle === "car" || m.vehicle === "bus";
  const a = characterAppearance(p), c = crimeDirective(state, p);
  const moving = !ride && !hasArrived(state, p) && m.moved && !["confront", "aftermath"].includes(c?.encounter.phase);
  const pose = ride ? "sitting" : c?.target.pose || (moving ? "walking" : m.pose);
  const onSofa = room?.b.type === "home" && !moving && pose === "idle" && x - room.x < 0 && z > room.z;
  const seated = onSofa || seats.has(pose),
    asleep = pose === "sleeping",
    prone = asleep || !p.alive || pose === "down";
  const step = moving ? Math.sin(m.gaitPhase || 0) : 0;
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
  } else if (m.waitingBus) {
    const ticket = m.route?.[0];
    if (ticket) {
      const stop = toPixels(ticket);
      angle = Math.atan2(stop.x - x, stop.y - z) + .25 * Math.sin(t * 1.5);
    }
  }
  const bounce = .55 * Math.abs(step) + (excited ? .6 * Math.abs(Math.sin(t * 7)) : 0);
  const waist = (bike ? 10.45 : seated ? 5.1 : 8) + bounce;
  const shoulder = waist + 5.3 - (scared ? .9 : sad ? .6 : 0);
  const nod = chat ? Math.sin(t * (chat.speaking ? 7 : 4)) * .35 : 0;
  const head = shoulder + 3.7 + nod + (sad ? -.55 : 0);
  const floor = bike ? .54 : ride ? ride.rideHeight + 5 * (.92 - a.scale) : room ? 1.55 : 1.05;
  if (!ride) {
    k.at(x, floor, z);
    k.shade(0, 0, 6, 5, .38, .1);
  }
  if (prone) k.at(x, asleep ? 8 : 2, z + 9, 0, a.scale, -Math.PI / 2);
  else k.at(x, floor, z, angle + (scared ? .065 * Math.sin(t * 24) : 0), a.scale);
  k.box(0, waist + 2.5, 0, 4.9, 6, 3.4, a.shirt);
  k.box(0, waist + 0.1, 0, 5, 1.2, 3.6, a.trousers);
  k.cylinder(0, shoulder + 0.4, 0, 1, 1.4, 1.4, a.skin, 8);
  k.ball(0, head, 0, 2.8, 3.1, 2.72, a.skin);
  k.ball(0, head + 1.35, -0.32, 3, 2.18, 2.87, a.hair);
  k.ball(0, head - 0.1, -1.65, 2.77, 2.85, 1.4, a.hair);
  if (a.hairstyle === 3) k.ball(0, head + 1.3, -3, 1.8, 1.8, 1.7, a.hair);
  if (a.hairstyle === 2) k.box(0, head - 1.5, -1.6, 5.65, 5.6, 2.6, a.hair);
  if (a.role === "cook") {
    k.cylinder(0, head + 3, 0, 2.9, 2.85, 2.4, "#fff7e5", 10);
    k.ball(0, head + 4.1, 0, 3.6, 1.6, 3.6, "#fff7e5");
  }
  if (a.role === "police" || a.role === "driver") {
    const cap = a.role === "driver" ? "#21665f" : "#253750";
    k.cylinder(0, head + 2.6, 0, 3.1, 3, 1.6, cap, 10);
    k.box(0, head + 2, 2.3, 5, 0.48, 3, "#253750");
    k.box(1.4, shoulder - 1.5, 1.8, 0.94, 1.32, 0.35, "#f4cb53");
    if (a.role === "driver") {
      k.cylinder(0, head + 2.5, 0, 3.15, 3.15, .45, "#eeb858", 10);
      k.box(0, waist + 3.6, 1.78, .9, 3.6, .3, "#183c42");
    }
  }
  if (a.role === "server" || a.role === "cook") k.box(0, waist + 1, 1.84, 4.1, 5, 0.35, "#f9f5e5");
  if (c?.masked) k.box(0, head - 1.1, 2.2, 4.4, 1.9, 0.8, "#25344a");
  if (!prone && !c?.masked) {
    const open = chat?.speaking ? .35 + .7 * Math.abs(Math.sin(t * 11)) : scared ? 1.1 : .31;
    k.box(0, head - 1.45, 2.35, scared ? .9 : 1.3, open, .37, "#814339");
  }
  for (const s of [-1, 1]) {
    const closed = prone || (t % 5.4 < .12);
    k.box(s * 1.04, head - .13, 2.55, .5, closed ? .16 : scared ? 1 : .76, .28, "#302b2a");
    if (a.glasses) k.box(s * 1.07, head, 2.64, 1.93, 1.36, .28, "#354856");
    if (angry || sad) k.box(s, head + .66, 2.5, 1.45, .33, .42, a.hair, 0, 0, s * (sad ? -.3 : .4));
    if ((happy || excited) && !c?.masked) k.box(s * .82, head - 1.23, 2.31, .57, .35, .35, "#814339", 0, 0, s * .52);
    const stride = 3 * step * s;
    if (bike) pedalLeg(k, s, m.gaitPhase || 0, waist, a.trousers);
    else {
      const x = s * 1.27;
      const kneeZ = seated ? 3.6 : stride * .55 + .2;
      const footZ = seated ? 3.9 : stride;
      const lift = seated ? .12 : Math.max(0, s * Math.cos(m.gaitPhase || 0) * Math.abs(step) * 1.8);
      k.beam(x, waist, 0, x, 4.4 + lift, kneeZ, 2.05, a.trousers);
      k.beam(x, 4.6 + lift, kneeZ, x, 1 + lift, footZ, 1.87, a.trousers);
      k.box(x, .72 + lift, footZ + .46, 2.1, 1.48, 3.14, "#373335");
    }
    const wave = Math.sin(t * 6 + s);
    let handZ = -stride, handY = waist + .2 + Math.abs(step), handX = 2.95;
    if (seated || ["serving", "cooking", "talking", "sweeping"].includes(pose) || p.mealOrder?.stage === "served") {
      handZ = 4.5 + wave * .45;
      handY = shoulder - 2.5 + wave * .54;
      if (pose === "eating") handY += 2 + 2 * wave;
    }
    if (chat?.speaking || (happy && s === 1)) {
      handX = 3.6 + 1.3 * Math.sin(t * 4 + s);
      handZ = 3.7 + wave;
      handY = shoulder + (s > 0 ? .4 : -2) + 1.6 * wave;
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
    const elbowY = (handY + shoulder) / 2 - 1;
    const elbowX = s * (3.2 + (angry ? .8 : 0));
    k.beam(s * 2.3, shoulder, 0, elbowX, elbowY, handZ * .28, 1.88, a.shirtShade);
    k.beam(elbowX, elbowY, handZ * .28, s * handX, handY, handZ, 1.42, a.skin);
    k.ball(s * handX, handY, handZ, .91, 1.06, .94, a.skin);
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
export function drawLife(k, state, rooms, visible, square, ponds = []) {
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
    if (m.vehicle && p.alive) {
      const seat = drawVehicle(k, m, x, z, characterAppearance(p));
      const drawRider = (rider, index) => {
        const motion = state.motion[rider.id], anchor = seat(index);
        figure(k, state, rider, motion, anchor.x, anchor.z, time, null, anchor);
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
    figure(k, state, p, m, x, z, time, room);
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
