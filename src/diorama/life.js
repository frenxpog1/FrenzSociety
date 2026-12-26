import { characterAppearance } from "../characters.js";
import { crimeDirective } from "../crime.js";
import { hasArrived, strideRatio } from "../movement.js";
import { toPixels } from "../layout.js";
import { reactionFor } from "../moments.js";
import { speakerFor } from "../dialogue.js";
import { turns, busStops, drawVehicle } from "./vehicles.js";
import { cafe, homeBedSlots } from "../spaces.js";
import { quiltColor } from "./interiors.js";
import { travelMode } from "../resident-behavior.js";

import { stepPose, bodyPose, elbowPoint } from "./motion.js";
import * as form from "./anatomy.js";
import { face, garment } from "./wardrobe.js";

export { stepPose };
const sides = [-1, 1];
const seats = new Set(["typing", "studying", "eating", "sitting"]);
function pedalLeg(k, side, phase, waist, trousers) {
  // The pedal determines the ankle position. Bend a two-link knee forward
  // to keep the rider's shoes on the crank for an entire revolution.
  const x = 1.65 * side, z = side * Math.sin(phase) * 1.7;
  const ankle = 5.35 + side * Math.cos(phase) * 1.7;
  const rise = waist - ankle, d = Math.hypot(rise, z);
  const bend = Math.sqrt(Math.max(0, 3.8 ** 2 - d * d / 4)) / d;
  const knee = (waist + ankle) / 2 + z * bend, forward = z / 2 + rise * bend;
  k.limb(form.thigh, [x,waist,0], [x,knee,forward], .9, trousers);
  k.limb(form.calf, [x,knee,forward], [x,ankle,z], .93, trousers);
  k.model(form.shoe,x,ankle-.25,z,1,1,1,"#373335");
}

function leg(k, s, waist, shoe, a, lean, close, seated, prone) {
  const x = s * .95, ankle = .79 + shoe.lift, z = shoe.z;
  // Solve both segments in the plane of travel, keeping the same heel on
  // the ground as weight transfers across the pelvis.
  const rise = waist - ankle, distance = Math.hypot(rise, z);
  const bend = Math.sqrt(Math.max(0, 4.36 ** 2 - distance ** 2 / 4)) / distance;
  const kneeZ = seated ? 3.86 : z / 2 + rise * bend;
  const knee = seated ? 4.6 : (waist + ankle) / 2 + z * bend;
  const patella = [x - lean / 2, knee, kneeZ];
  const width = .88 + .03 * (a.seed % 6);
  k.limb(form.thigh,[x,waist,0],patella,width,a.trousers);
  k.limb(form.calf,patella,[x-lean,ankle,z],width,a.trousers);
  k.joint(x-lean,ankle,z,s*.068,shoe.pitch || 0);
  const boot = a.role === "resident" ? ["#724e37","#393331","#e0d8c3"][a.seed % 3] : "#2a2b31";
  k.model(form.shoe,0,-.79,0,1,1,1,boot);
  if (close) {
    k.model(form.shoe,0,-.79,0,1.029,.18,1.023,boot === "#e0d8c3" ? "#caba9a" : "#252828");
    k.model(form.detail,0,-.128,.84,.424,.047,.29,boot === "#e0d8c3" ? "#b9a58e" : "#57534b",0,.27);
  }
  k.endJoint();
  if (!seated && !prone) k.shade(x-lean,z+.47,1.95,2.7,.37-.1*shoe.lift,.09);
}

function between(a, b, f) {
  return [a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f, a[2]+(b[2]-a[2])*f];
}

function arm(k,a,from,elbow,to,s,close) {
  const layer = a.jacket ? a.shirtShade : a.shirt;
  const long = a.jacket || a.role === "cook" || (a.role === "resident" && a.seed % 2 === 0);
  const width = .89 + (a.seed % 6)*.034;
  if (!long) k.limb(form.upperArm,between(from,elbow,.49),elbow,width,a.skin);
  k.limb(form.sleeve,from,long ? elbow : between(from,elbow,.687),width,layer);
  const wrist = between(elbow,to,.804);
  k.limb(form.wrist,elbow,wrist,long ? width*1.12 : width,long ? layer : a.skin);
  k.limb(form.hand,wrist,between(elbow,to,1.109),1,a.skin);
  if (close) {
    k.model(form.detail,to[0]-.233*s,to[1]+.055,to[2]+.26,.147,.325,.162,a.skin,0,-.21,s*.24);
    if (long) k.limb(form.cuff,between(elbow,to,.67),wrist,width,a.shirtShade);
  }
}

// A neutral pose from the same mesh and wardrobe, including for former residents.
export function poseForPortrait(k, p, mood = null) {
  const person = { ...p, alive: true, mealOrder: null };
  const motion = { x: 0, y: 0, pose: "idle", stationFacing: "south" };
  figure(k, { motion: { [p.id]: motion } }, person, motion, 0, 0, 1, null, null, true, mood);
}

// Build outwards from the pillow. Shorter children keep their heads supported
// while the fold and the foot of the quilt move up the bed with them.
function tuckedIn(k, p, a, room, slot, time, close) {
  const x = room.x + slot.x, pillow = room.z + slot.y - 12;
  const s = a.scale, size = p.isChild ? 1.22 : 1;
  const side = a.seed % 3 - 1;
  const rise = .085 * Math.sin(time * (1.32 + .04 * (a.seed % 7)) + a.seed % 13);
  // A sleeping resident has put away their uniform cap and glasses.
  k.at(x, 7.55 + s * size, pillow, 0, s, -Math.PI / 2);
  k.joint(0, 0, 0, side * .85, .08, 0, size, size, size);
  face(k, {...a, role:"resident", glasses:false}, time, close, null, false, false, true, p);
  k.endJoint();
  k.model(form.neck, 0, -2.65, -.3, 1, 1, 1, a.skin);
  k.ball(0, -3.15, -.55, side ? 1.88 : 2.52, 1.36, 1.15, a.shirt);
  // Mold the duvet over hidden limbs instead of rendering shoes through it.
  k.at(x, 6.08, pillow, 0, s);
  k.ball(.45 * side, 0, 11.6, 4.5, 3.35 + rise, 9.2, quiltColor(room.b, slot.index));
  k.ball(0, .25, 5, 4.3, 2.98 + rise, 1.64, "#f5e9d3");
}

function figure(k, state, p, m, x, z, time, room, ride, close, portraitMood) {
  const bike = m.vehicle === "bike", driver = m.vehicle === "car" || m.vehicle === "bus";
  const a = characterAppearance(p), c = crimeDirective(state, p);
  const moving = !ride && !hasArrived(state, p) && m.moved && !["confront", "aftermath"].includes(c?.encounter.phase);
  // A ticket keeps the eventual destination pose in m.pose. Waiting riders
  // stand at the curb even when heading for a desk, pew or bed.
  const activity = m.waitingBus ? "idle" : m.pose;
  const pose = ride ? "sitting" : c?.target.pose || (moving ? "walking" : activity);
  const home = room?.b.type === "home";
  if (home && p.alive && pose === "sleeping" && hasArrived(state,p)) {
    const slot = homeBedSlots(room.b).find(b => Math.abs(x-room.x-b.x)<1.5 && Math.abs(z-room.z-b.y)<1.5);
    if (slot) {
      tuckedIn(k, p, a, room, slot, time, close);
      // Anchor the label to the chest but retain the full visible bed for picking.
      return { x: room.x + slot.x, z: room.z + slot.y, widthScale: slot.widthScale };
    }
  }
  const onSofa = home && homeBedSlots(room.b).length === 2 && !moving && pose === "idle" && x - room.x < 0 && z > room.z;
  const seated = onSofa || seats.has(pose),
    asleep = pose === "sleeping",
    prone = asleep || !p.alive || pose === "down";
  const running = moving && travelMode(p) === "run";
  const phase = (m.gaitPhase || 0) + (a.seed % 13) * Math.PI / 13;
  const chat = !moving && !prone && !ride && speakerFor(state, p.id);
  const partner = chat && state.motion[chat.partnerId];
  const mood = portraitMood || !ride && !prone && (reactionFor(state, p.id)?.mood || chat?.mood);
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
  const body = bodyPose({m, phase, time, seed:a.seed, angle, moving, running, seated, prone,
    ride:!!ride, chat, mood, pose, scale:a.scale});
  angle = body.angle;
  const { lean, compression, nod } = body;
  const waist = bike ? 10.45 : seated ? 5.1 : 9.34 - compression;
  const shoulder = waist + 6.1 + body.breath - (scared ? .57 : sad ? .38 : 0);
  const head = shoulder + 2.48 + nod + (sad ? -.27 : 0);
  const floor = bike ? .54 : ride ? ride.rideHeight + 5 * (.92 - a.scale) : room ? 1.55 : 1.05;
  if (!ride) {
    k.at(x, floor, z);
    k.shade(0, 0, 5.2, 4.6, .28, .06);
  }
  if (prone) k.at(x, asleep ? 8 : 2, z + 9, 0, a.scale, -Math.PI / 2);
  else k.at(x + Math.cos(angle) * lean * a.scale, floor, z - Math.sin(angle) * lean * a.scale,
    angle + (scared ? .036 * Math.sin(t * 18) : 0), a.scale);
  const width = .91 + (a.seed % 6) * .034;
  k.model(form.hips,0,waist,0,width,1,.94,a.trousers);
  for (const s of sides) {
    if (bike) pedalLeg(k, s, m.gaitPhase || 0, waist, a.trousers);
    else {
      const shoe = moving ? stepPose(phase,s,running,a.scale,strideRatio(p)) :
        { z: seated ? 3.96 : s * ((a.seed % 3) + 1) * .18, lift: 0 };
      leg(k,s,waist,shoe,a,lean,close,seated,prone);
    }
  }
  // Rotate around the waist. Keeping the lower body outside this transform
  // lets shoulders counter-rotate without dragging the planted foot.
  k.joint(0,waist,0,body.twist,body.pitch);
  k.joint(0,-waist,0);
  k.joint(0,waist,0,0,0,0,width,(shoulder-waist)/6.1,.95+.013*(a.seed%8));
  garment(k,a,close);
  k.endJoint();
  k.model(form.neck,0,shoulder,0,width,1,1,a.skinShade);
  const size = p.isChild ? 1.22 : 1;
  k.joint(0,head,.137,body.headYaw,body.headPitch,0,
    size*(.93+.028*(a.seed%7)),size*(.94+.021*((a.seed>>>5)%6)),size);
  face(k,a,t,close,scared ? "scared" : mood,chat?.speaking,c?.masked,prone,p);
  k.endJoint();
  for (const s of sides) {
    const wave = Math.sin(t * 6 + s), target = body.arm(s);
    let handZ = target.z, handY = shoulder + target.y, handX = target.x;
    if (seated || ["serving", "cooking", "talking", "sweeping"].includes(pose) || p.mealOrder?.stage === "served") {
      handZ = 4.5 + wave * .45;
      handY = shoulder - 2.5 + wave * .54;
      if (pose === "eating") handY += 2 + 2 * wave;
    }
    if (!chat && happy && s === 1) {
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
    const shoulderPoint = [s*2.025*width,shoulder-.28,0];
    const wristTarget = [s*handX,handY,handZ];
    // The elbow flexes away from the chest when the wrist rises. During a
    // running swing it trails the shoulder instead of passing through the ribs.
    const elbow = elbowPoint(shoulderPoint,wristTarget,s,angry);
    arm(k,a,shoulderPoint,elbow,wristTarget,s,close);
    if (c?.weapon && s === 1) k.box(3, handY + .65, handZ + 1, 1.3, 1.3, 4, "#293039");
  }
  k.endJoint();
  k.endJoint();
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
export function drawLife(k, state, rooms, visible, square, ponds = [], scale = 1, traffic = null) {
  const time = state.activitySeconds || 0,
    people = [];
  // When tracking a pedestrian, a passing bus and its occupants can cover
  // the whole body. Share the scenery sightline for that foreground layer.
  // Leave the entire vehicle solid when we're riding with someone instead.
  const walker = state.motion[state.followId];
  const street = traffic && walker && !walker.vehicle && scale > 2 ? traffic : k;
  if (traffic) traffic.group.visible = street === traffic;
  if (street !== k) street.start();
  k.start();
  busStops(street, visible);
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
      const seat = drawVehicle(street, m, x, z, characterAppearance(p));
      const drawRider = (rider, index) => {
        const motion = state.motion[rider.id], anchor = seat(index);
        figure(street, state, rider, motion, anchor.x, anchor.z, time, null, anchor, close || rider.id === state.followId);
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
    const bed = figure(k, state, p, m, x, z, time, room, null, close);
    people.push(bed ? { p, m, x: bed.x, z: bed.z - 7, bed } : { p, m, x, z });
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
  if (street !== k) street.finish();
  return people;
}
