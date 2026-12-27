import { drawNeighbors } from "./neighbors.js";
import { mourningMotion, drawTears } from "./grief.js";
import { occasion, dressVenue, formalDetails, ritualPose } from "./rituals.js";
import { drawAmbience, waterfowl } from "./ambience.js";
import { anglerBody, anglingPose } from "./angling.js";
import { havingBread } from "../bakery.js";
import { stationTime } from "../utils.js";
import { characterAppearance } from "../characters.js";
import { handProp, gripPose } from "./props.js";
import { onLanding } from "../fishing.js";
import { crimeDirective, encounterFor, shotAge } from "../crime.js";
import { hasArrived, strideRatio } from "../movement.js";
import { toPixels } from "../layout.js";
import { reactionFor } from "../moments.js";
import { speakerFor } from "../dialogue.js";
import { turns, busStops, drawVehicle } from "./vehicles.js";
import { patrolView } from "../police-transport.js";
import { cafe } from "../spaces.js";
import { travelMode } from "../resident-behavior.js";
import { clubOpen, danceStyle, doorGuard } from "../nightlife.js";
import { checkList, entryPass, guard, guardGear, guestList, mingle, tumbler, waitInLine } from "./club-poses.js";

import { stepPose, bodyPose, elbowPoint } from "./motion.js";
import * as form from "./anatomy.js";
import { face, garment } from "./wardrobe.js";
import { dressFor } from "./outfits.js";
import { celebration, priest, priestRole, vestments, weddingAt, weddingRole } from "./ceremony.js";
import { headlights } from "./jeepney.js";
import { casinoRole, dealerRole, dealers } from "./gaming.js";
import { turnMill } from "./mill.js";
import { BUS_STOPS } from "../transit.js";
import { spray } from "./foliage.js";

const parkCurb = BUS_STOPS.find(stop => stop.side === "north").curb;
const lampX = parkCurb.x - 71, lampZ = parkCurb.y + 6;

// Slow spirals falling through the cone of light. Leaves settle by the
// gutter and only respawn above the tree when they have shrunk from view.
function driftingLeaves(k, seconds) {
  for (let i=0;i<5;i++) {
    const progress = (seconds / (10.5 + i*.97) + i*.382) % 1;
    const phase = progress * 26 + i*7;
    const x = lampX - 13 + i*4.25 + progress*(15+i*3.1) + Math.sin(phase)*2.4;
    const y = 1.09 + 47*(1-progress) + .58 * Math.sin(phase*1.72) * (1-progress);
    const z = lampZ - 11 + i*1.77 + progress*10 + Math.cos(phase)*1.6;
    const size = .54*Math.min(1,progress*13,(1-progress)*18);
    if (size > .02) k.model(spray,x,y,z,size,.4*size,size*1.49,
      ["#b46827","#dc9f44","#99502a","#cc732a","#ebc36f"][i], phase, .52*Math.sin(phase),Math.cos(phase*.5));
  }
}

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
  // The bend is perpendicular to the hip-to-ankle line even for lateral
  // steps. Both links keep their length as the pelvis moves across a foot.
  const dx = (shoe.x || 0) - lean, rise = waist - ankle;
  const span = Math.hypot(dx, rise), distance = Math.hypot(span, z);
  const bend = Math.sqrt(Math.max(0, 4.36 ** 2 - distance ** 2 / 4)) / distance;
  const patella = seated ? [x + dx / 2, 4.6, 3.86] : [
    x + dx / 2 - z * bend * dx / span,
    (waist + ankle) / 2 + z * bend * rise / span,
    z / 2 + span * bend,
  ];
  const width = .88 + .03 * (a.seed % 6);
  k.limb(form.thigh,[x,waist,0],patella,width,a.trousers);
  k.limb(form.calf,patella,[x+dx,ankle,z],width,a.trousers);
  k.joint(x+dx,ankle,z,s*.068,shoe.pitch || 0);
  const boot = a.coat ? "#342720" : a.role === "resident" ? ["#724e37","#393331","#e0d8c3"][a.seed % 3] : "#2a2b31";
  k.model(form.shoe,0,-.79,0,1,1,1,boot);
  if (close) {
    k.model(form.shoe,0,-.79,0,1.029,.18,1.023,boot === "#e0d8c3" ? "#caba9a" : "#252828");
    k.model(form.detail,0,-.128,.84,.424,.047,.29,boot === "#e0d8c3" ? "#b9a58e" : "#57534b",0,.27);
  }
  k.endJoint();
  if (!seated && !prone) k.shade(x+dx,z+.47,1.95,2.7,.37-.1*shoe.lift,.09);
}

function headphones(k) {
  for (const s of sides) {
    k.beam(0,1.98,-.18,s*1.23,1.59,-.18,.31,"#262237");
    k.beam(s*1.23,1.59,-.18,s*1.42,.05,0,.31,"#262237");
    k.model(form.detail,s*1.31,0,0,.46,.81,.74,"#252136");
    k.model(form.detail,s*1.63,0,0,.18,.61,.52,"#5ed8d7");
    k.model(form.detail,s*1.73,0,0,.14,.44,.35,"#282739");
  }
}

function between(a, b, f) {
  return [a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f, a[2]+(b[2]-a[2])*f];
}

function arm(k,a,from,elbow,to,s,close,holding) {
  const layer = a.jacket ? a.shirtShade : a.shirt;
  const long = a.jacket || a.role === "cook" || (a.role === "resident" && a.seed % 2 === 0);
  const width = .89 + (a.seed % 6)*.034;
  if (!long) k.limb(form.upperArm,between(from,elbow,.49),elbow,width,a.skin);
  k.limb(form.sleeve,from,long ? elbow : between(from,elbow,.687),width,layer);
  if (a === guard) k.limb(form.cuff,between(from,elbow,.4),between(from,elbow,.58),1.61,"#ffd061");
  const wrist = between(elbow,to,.804);
  k.limb(form.wrist,elbow,wrist,long ? width*1.12 : width,long ? layer : a.skin);
  k.limb(form.hand,wrist,between(elbow,to,1.109),1,a.skin);
  if (close) {
    if (!holding) k.model(form.detail,to[0]-.233*s,to[1]+.055,to[2]+.26,.147,.325,.162,a.skin,0,-.21,s*.24);
    if (long) k.limb(form.cuff,between(elbow,to,.67),wrist,width,a.shirtShade);
  }
}

// A neutral pose from the same mesh and wardrobe, including for former residents.
export function poseForPortrait(k, p, mood = null, appearance = null) {
  const person = { ...p, alive: true, mealOrder: null };
  const motion = { x: 0, y: 0, pose: "idle", stationFacing: "south", portraitLook: appearance };
  figure(k, { motion: { [p.id]: motion } }, person, motion, 0, 0, 1, null, null, true, mood);
}

// The street insert uses the same rig, speech gestures and clothing as the map.
export function poseAtStop(k, state, p, x, time) {
  figure(k, state, p, state.motion[p.id], x, 0, time, null, null, true);
}

// Moving figures don't enter the cached scenery shadow map. Project their
// silhouette along the actual sun ray using the existing contact-shade batch.
function castWalker(k, light, x, z, floor, height, scale) {
  const { dx, dz, rooms } = light;
  let reach = height * scale;
  for (const room of rooms) {
    if (room.b.type === "club") continue;
    // Intersect the ray with the walls, leaving space for the soft edge.
    const tx = (room.x - x) / dx, tz = (room.z - z) / dz;
    const rx = (room.w / 2 + 3) / Math.abs(dx), rz = (room.h / 2 + 3) / Math.abs(dz);
    const near = Math.max(tx - rx, tz - rz), far = Math.min(tx + rx, tz + rz);
    if (far < near || far < -42) continue;
    if (far < 0 && room.open) continue;
    // A walker behind a closed building is already in its shadow.
    if (near <= 0) return;
    reach = Math.min(reach, near);
  }
  k.at(x, floor, z, Math.atan2(dx, dz));
  const slope = Math.hypot(dx, dz);
  function section(from, to, radius) {
    const start = from * height * scale, end = Math.min(reach, to * height * scale);
    if (end > start) k.shade(0, (start + end) * slope / 2, radius * scale, (end - start) * slope / 2, .36, .05);
  }
  section(0, .66, 2.65);
  section(.33, .98, 4);
  section(.82, 1, 2.8);
}

function figure(k, state, p, m, x, z, time, room, ride, close, portraitMood, daylight, entry, act = null) {
  const bike = m.vehicle === "bike", driver = ride?.policeDriver || m.vehicle === "car" || m.vehicle === "bus";
  const security = p === guard;
  // The guard and the priest belong to their buildings, not to the census.
  const clergy = p === priest, staff = security || clergy || !!p.staff;
  const c = staff ? null : crimeDirective(state,p), arrived = staff || hasArrived(state,p);
  const caseFile = c?.encounter;
  const moving = !ride && !arrived && m.moved && (c?.secure || !["confront", "aftermath"].includes(caseFile?.phase));
  // A ticket keeps the eventual destination pose in m.pose. Waiting riders
  // stand at the curb even when heading for a desk, pew or bed.
  const onWay = !arrived && (m.pose === "dance" || m.pose === "dj" || m.pose === "lounge" || m.pose === "queue");
  const inTransit = !arrived && (m.route?.length || m.moved || m.vehicle || onWay);
  const activity = m.waitingBus || inTransit ? "idle" : m.pose;
  const pose = ride ? "sitting" : c?.target.pose || (moving ? "walking" : activity);
  const performing = pose === "dance" || pose === "dj";
  const social = pose === "lounge" || pose === "queue";
  // Keep the party outfit while stepping up in line or crossing the floor.
  const festive = performing || social || (onWay && moving && !m.vehicle);
  const usual = staff ? p : m.portraitLook ?? characterAppearance(p, festive);
  const ordinary = staff || festive || (m.portraitLook && p.danceSpot != null) ? usual : dressFor(usual, p, state, pose === "sleeping");
  const formal = !staff && !c && occasion(p,ordinary);
  const a = formal || ordinary;
  const fishing = pose==="fishing" && arrived && p.fishing && p.alive && onLanding(m);
  const celebrating = formal && arrived && state.gatherings?.some(g=>g.phase==="ceremony" && g.placeId===p.locationId);
  if (performing || social || security) time = state.activitySeconds || 0;
  const onSofa = room?.b.type === "home" && !moving && pose === "idle" && x - room.x < 0 && z > room.z;
  const seated = !act?.stand && (act?.sit || onSofa || seats.has(pose)),
    asleep = pose === "sleeping",
    prone = asleep || !p.alive || pose === "down";
  const running = moving && travelMode(p) === "run";
  const phase = (m.gaitPhase || 0) + (a.seed % 13) * Math.PI / 13;
  const chat = !staff && !act && !moving && !prone && !ride && speakerFor(state, p.id);
  const partner = chat && state.motion[chat.partnerId];
  const mood = portraitMood || act?.mood || (formal && p.alive ? formal.mourner ? "sad" : "happy" : null) || !staff && !ride && !prone && (reactionFor(state, p.id)?.mood || chat?.mood);
  const scared = mood === "scared" || pose === "frightened";
  const nervous = mood === "nervous", angry = mood === "angry", sad = mood === "sad";
  const excited = mood === "excited", happy = mood === "happy" || mood === "relieved";
  const t = time + (a.seed % 131) * .01;
  let angle = ride?.angle ?? turns[moving || m.waitingBus ? m.facing : c?.target.facing || m.stationFacing] ?? 0;
  if (c && !moving && !ride) {
    // The officer and suspect can meet at any angle to the street grid.
    const event=c.encounter;
    const opponent=p.id===event.robberId
      ? (event.officerId && ["confront","aftermath"].includes(event.phase) ? event.officerId : event.victimId)
      : event.robberId;
    if (state.motion[opponent]) {
      const target=toPixels(state.motion[opponent]);
      angle=Math.atan2(target.x-x,target.y-z);
    }
  } else if (partner && !c?.weapon) {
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
  if (!moving && pose==="cooking" && room) angle += x-room.x < -58 ? -.85 : .78;
  // Face the hinged rear door and guide the passenger through the opening.
  if (entry?.guide) angle=entry.angle + .41 - .6*entry.guide;
  const body = bodyPose({m, phase, time, seed:a.seed, angle, moving, running, seated, prone,
    ride:!!ride, chat, mood, pose, scale:a.scale, style: pose === "dance" ? danceStyle(p) : 0});
  if (fishing) {
    Object.assign(body, anglerBody(p.fishing));
  }
  const grief = formal?.mourner && arrived && !ride && !prone && !m.vehicle
    ? mourningMotion(a.seed, state.activitySeconds || 0) : null;
  if (grief) {
    Object.assign(body, grief.body);
    // The two sides of the grave turn slightly inwards to the flowers.
    if (m.stationFacing === "west") body.angle += .41;
    if (m.stationFacing === "east") body.angle -= .36;
  }
  if (act) {
    body.angle = act.angle ?? body.angle;
    body.pitch += act.pitch || 0;
    body.twist += act.twist || 0;
    body.headPitch += act.headPitch || 0;
    if (act.angle != null) body.headYaw *= .3;
    body.headYaw += act.headYaw || 0;
    if (act.foot) body.foot = act.foot;
  }
  if (c?.weapon && !moving) {
    body.twist=0;
    body.pitch=.048;
    body.headYaw=0;
    body.headPitch=-.025;
    body.foot = side => ({x: .53*side,z:-1.12*side,lift:0});
  }
  if (security) checkList(body,state.people);
  else if (pose === "lounge") mingle(body,state,p,chat,t);
  else if (pose === "queue" && !chat) waitInLine(body,t,a.seed,p);
  const atStop = !ride && !moving && pose === "idle" && Math.abs(z-parkCurb.y)<1 &&
    Math.abs(x-parkCurb.x+46)<10 && (m.stationFacing==="east" || m.stationFacing==="west");
  const quarterTurn = atStop ? (m.stationFacing === "east" ? -.45 : .25) : 0;
  angle = body.angle + quarterTurn;
  const { lean, compression, nod } = body;
  const duck=entry?.duck || 0;
  body.pitch += duck*.38 + (entry?.guide || 0)*.14;
  body.headPitch += duck*.21;
  const waist = bike ? 10.45 : seated ? 5.1 : atStop ? 9.45 : 9.34 - compression - duck*2.55 - 3.6*(1-(act?.rise ?? 1));
  const shoulder = waist + 6.1 + body.breath - (scared ? .57 : sad ? .38 : 0);
  const head = shoulder + 2.48 + nod + (sad ? -.27 : 0);
  let lamp;
  let grips = !ride && !prone && !m.vehicle && !staff && !act && gripPose({
    p,c,shot:c && c.encounter.shotBy===p.id ? shotAge(c.encounter) : Infinity,pose,moving,t,shoulder,head,
    hour:state.hour,inside:!!room,detainee:p.jailHoursRemaining>0 && (m.route?.length || m.mode==="escort"),service:p.serviceTask,
  });
  const floor = act?.floor ?? (fishing ? 3.04 : bike ? .54 : ride ? ride.rideHeight + 5 * (.92 - a.scale) : room ? 1.55 : 1.05);
  if (!ride) {
    k.at(x, floor, z);
    k.shade(0, 0, 5.2, 4.6, .28, .06);
    if (daylight && !room && !prone && !seated)
      castWalker(k, daylight, x, z, floor, head + 1.8, a.scale);
    if (!room && close && (state.hour>=18 || state.hour<6)) {
      const dx = x-lampX, dz = z-lampZ, range = Math.hypot(dx,dz);
      if (range>2 && range<56 && Math.abs(z-parkCurb.y)<10) {
        const length = range*.47*a.scale;
        k.at(x + dx*.24*a.scale, floor, z + dz*.24*a.scale, Math.atan2(dx,dz));
        k.shade(0, 0, 3.45, length*.77, .29, .088);
        k.shade(0, length*.45, 2.8, 3.4, .18, .084);
      }
    }
  }
  if (prone) k.at(x, asleep ? 8 : 2, z + 9, 0, a.scale, -Math.PI / 2);
  else k.at(x + Math.cos(angle) * lean * a.scale, floor + (act?.lift || 0), z - Math.sin(angle) * lean * a.scale,
    angle + (scared ? .036 * Math.sin(t * 18) : 0), a.scale);
  const width = security ? 1.21 : .91 + (a.seed % 6) * .034;
  k.model(form.hips,0,waist,0,width,1,.94,a.trousers);
  for (const s of sides) {
    if (bike) pedalLeg(k, s, m.gaitPhase || 0, waist, a.trousers);
    else {
      const shoe = body.foot ? body.foot(s) : moving ? stepPose(phase,s,running,a.scale,strideRatio(p)) :
        { z: seated ? 3.96 : atStop ? s * 1.21 : s * ((a.seed % 3) + 1) * .18, lift: 0 };
      leg(k,s,waist,shoe,a,lean,close,seated,prone);
    }
  }
  // Rotate around the waist. Keeping the lower body outside this transform
  // lets shoulders counter-rotate without dragging the planted foot.
  k.joint(0,waist,0,body.twist,body.pitch,body.roll);
  k.joint(0,-waist,0);
  k.joint(0,waist,0,0,0,0,width,(shoulder-waist)/6.1,.95+.013*(a.seed%8));
  garment(k,a,close);
  if (security) guardGear(k,close);
  if (formal) formalDetails(k,a,close,seated);
  if (clergy) vestments(k,close);
  k.endJoint();
  k.model(form.neck,0,shoulder,0,width,1,1,a.skinShade);
  const size = p.isChild ? 1.22 : 1;
  k.joint(0,head,.137,body.headYaw - .46 * quarterTurn,body.headPitch,act?.headRoll || 0,
    size*(.93+.028*(a.seed%7)),size*(.94+.021*((a.seed>>>5)%6)),size);
  face(k,a,t,close,scared ? "scared" : mood || ((performing || social) && "happy"),
    grief ? grief.catchBreath > .62 : body.speaking ?? chat?.speaking,c?.masked,
    prone || !!act?.closed || !!grief && (grief.catchBreath > .4 || grief.wipe > .1),p);
  if (grief && close) drawTears(k, a, grief);
  if (security) k.model(form.brim,0,1.08,.04,1.23,1.23,1.53,"#ffd061",0,-.085);
  if (pose === "dj") headphones(k);
  k.endJoint();
  if (fishing) grips = anglingPose(k,p,a);
  if (act) grips = act.grips(k,a,shoulder);
  else if (!prone && !ride && !m.vehicle && formal && arrived && (formal.mourner || formal.wedding || celebrating))
    grips = ritualPose(k,a,shoulder,t,grief,head,size);
  for (const s of sides) {
    const wave = Math.sin(t * 6 + s), target = body.arm(s);
    let handZ = target.z, handY = shoulder + target.y, handX = target.x;
    if (seated || ["serving", "cooking", "talking", "sweeping"].includes(pose) || p.mealOrder?.stage === "served") {
      handZ = 4.5 + wave * .45;
      handY = shoulder - 2.5 + wave * .54;
      if (pose === "eating") handY += 2 + 2 * wave;
    }
    if (!performing && !social && !chat && happy && s === 1) {
      handX = 3.2 + .85 * Math.sin(t * 3 + s);
      handZ = 3.7 + wave;
      handY = shoulder + (s > 0 ? -.54 : -2) + .95 * wave;
    }
    if (target.glass != null) {
      tumbler(k,[s*handX,handY,handZ],s,target.glass,a.seed,close);
    } else if (target.list) {
      guestList(k,[s*handX,handY,handZ],close);
    } else if (target.pass != null) {
      entryPass(k,[s*handX,handY,handZ],target.pass);
    } else if (!performing && excited) {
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
    if (bike || driver) {
      handX = bike ? 3.1 : 2.45; handY = bike ? 13 : 8.25; handZ = bike ? 4.55 : 4.45;
    } else if (ride?.policePassenger) {
      handX=.53; handY=waist+.8; handZ=-1.95;
    } else if (entry?.guide && s<0) {
      const reach=entry.guide;
      handX=1.7; handY=shoulder-5.9+3.4*reach; handZ=1+reach*4.85;
    }
    // Only a paying visitor carries a paper bag. The free hand lifts a
    // roll between lines of conversation once the walker reaches the plaza.
    if (p.status === havingBread && !c && !ride && !m.vehicle && !prone && !seated && !portraitMood) {
      if (s === -1) {
        handX = 3.74;
        handY = shoulder - 4.1 + .16*Math.cos(phase*2);
        handZ = 1.95 + (moving ? .85*Math.sin(phase*2) : 0);
        k.box(-handX,handY-1.68,handZ,2.83,3.65,1.86,"#c08043");
        k.box(-handX,handY+.14,handZ,2.96,.65,1.4,"#f1bc70");
        k.box(-handX,handY-1.52,handZ+.96,1.61,.84,.14,"#aa452c");
      } else if (arrived && !chat) {
        const bite = Math.pow(.5+.5*Math.sin(t*1.4),4);
        handX = 2.17 - 1.66*bite;
        handY = shoulder - 2.8 + 3.5*bite;
        handZ = 3.18 - 1.2*bite;
        k.ball(handX,handY+.59,handZ,.94,.68,.85,"#e79844");
        k.ball(handX-.29,handY+1.1,handZ,.23,.18,.67,"#ffde91");
      }
    }
    const shoulderPoint = [s*2.025*width,shoulder-.28,0];
    const grip = s>0 ? grips?.right : grips?.left;
    const wristTarget = grip?.at || [s*handX,handY,handZ];
    // The elbow flexes away from the chest when the wrist rises. During a
    // running swing it trails the shoulder instead of passing through the ribs.
    const elbow = elbowPoint(shoulderPoint,wristTarget,s,angry,
      grief?.side === s ? "handkerchief" : grip?.prop);
    arm(k,a,shoulderPoint,elbow,wristTarget,s,close,grip?.prop);
    if (grip) lamp = handProp(k,grip,s>0?grips.left:grips.right,a,s,t,close) || lamp;
    if (close && target.point > .1) {
      const reach = target.point;
      k.model(form.detail,s*(handX+.22*reach),handY+.53*reach,handZ+.17*reach,
        .124,.61*reach,.132,a.skin,0,.22,-s*.38);
    }
  }
  k.endJoint();
  k.endJoint();
  if (p.mealOrder?.stage === "served") plate(k, 0, 11, 5);
  return lamp;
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
    const top = 5 + 4.6 * f;
    k.ball(c * top, 30 + f - 10 * f * f, s * top, 0.72, 0.9, 0.72, "#d9f8f7");
  }
}
function clockHands(k, room, {shortHand, longHand}) {
  k.at(room.x, 0, room.z);
  for (const east of [true, false]) {
    const pt = (i, j) => (east ? [18.3, 87 + j, 27 - i] : [i, 87 + j, 45.3]);
    k.beam(...pt(0, 0), ...pt(4.7 * Math.sin(shortHand), 4.7 * Math.cos(shortHand)), 1.6, "#344854");
    k.beam(...pt(0, 0), ...pt(7 * Math.sin(longHand), 7 * Math.cos(longHand)), 1.15, "#344854");
  }
}
// A shallow elliptical wake and a slight bob keep the ducks on the water.
export function drawLife(k, state, rooms, visible, square, ponds = [], scale = 1, traffic = null, poseClock = state.activitySeconds || 0, sun = null, landmarks = []) {
  const time = state.activitySeconds || 0,
    people = [];
  const daylight = sun && state.hour >= 7 && state.hour < 18 ? {
    dx: (sun.target.position.x - sun.position.x) / sun.position.y,
    dz: (sun.target.position.z - sun.position.z) / sun.position.y,
    rooms,
  } : null;
  // When tracking a pedestrian, a passing bus and its occupants can cover
  // the whole body. Share the scenery sightline for that foreground layer.
  // Leave the entire vehicle solid when we're riding with someone instead.
  const walker = state.motion[state.followId];
  const street = traffic && walker && !walker.vehicle && scale > 2 ? traffic : k;
  if (traffic) traffic.group.visible = street === traffic;
  if (street !== k) street.start();
  k.start();
  busStops(street, visible);
  if (scale > 2.5 && visible(lampX,lampZ,62)) driftingLeaves(k,poseClock);
  for (const room of rooms) {
    if (room.b.type === "school" && !room.open) clockHands(k, room, stationTime(state));
    if (room.b.type === "club" && clubOpen(state.hour)) {
      const x = room.x + doorGuard.x, z = room.z + doorGuard.y;
      if (visible(x,z,36)) figure(k,state,guard,{pose:"guard",stationFacing:doorGuard.facing},x,z,time,null,null,scale>=2);
    }
  }
  if (square) fountain(k, time, square);
  dressVenue(k,state,rooms,visible);
  for (const room of rooms) {
    if (room.b.type === "casino" && room.open && room.group?.visible !== false && visible(room.x,room.z,115))
      for (const dealer of dealers) {
        const role = dealerRole(dealer,room,time);
        figure(k,state,dealer,{pose:"idle",stationFacing:"south"},role.x,role.z,time,room,null,scale>=2,null,null,null,role);
      }
    if (room.b.type !== "church" || !room.open || room.group?.visible === false || !visible(room.x,room.z,115)) continue;
    const role = priestRole(state,room,time);
    figure(k,state,priest,{pose:"idle",stationFacing:"south"},role.x,role.z,time,room,null,scale>=2,null,null,null,role);
    const wedding = weddingAt(state,room.b.id);
    if (wedding?.phase === "ceremony") celebration(k,room,wedding.elapsed);
  }
  const at = square && toPixels(square), plaza = at && { x: at.x, z: at.y - 5 };
  drawAmbience(k, state, rooms, visible, plaza, ponds, scale, time);
  for (const pond of ponds) {
    if (pond.mill && visible(904, 700, 240)) turnMill(k, time);
    if (visible(pond.x, pond.z, 50)) waterfowl(k, pond, time);
  }
  // Use the car's local seat transforms even on bends. Each occupant stays
  // selectable and is drawn exactly once, including during a door transition.
  const seatedIds = new Set(), entering = new Map();
  for (const encounter of state.crimeEncounters || []) {
    const car=patrolView(state,encounter);
    if (!car) continue;
    const {x,y:z}=toPixels(car);
    const seat=visible(x,z,45) && drawVehicle(k,car,x,z);
    if (seat && (state.hour>=18 || state.hour<6)) headlights(k,x,z,car.angle,19.8,6.7);
    for (const driver of [true,false]) {
      const id=driver ? encounter.officerId : encounter.robberId;
      if (!(driver ? car.driverSeated : car.prisonerSeated)) {
        entering.set(id,driver ? {duck:car.driverDuck,guide:car.door,angle:car.angle} : {duck:car.prisonerDuck});
        continue;
      }
      seatedIds.add(id);
      if (!seat) continue;
      const p=state.people.find(person=>person.id===id), m=state.motion[id];
      const anchor=seat(driver ? -1 : 0);
      figure(k,state,p,m,anchor.x,anchor.z,time,null,
        {...anchor,policeDriver:driver,policePassenger:!driver},scale>=2 || id===state.followId);
      people.push({p,m,...anchor});
    }
  }
  let ready = 0;
  for (const p of state.people) {
    if (seatedIds.has(p.id)) continue;
    const m = state.motion[p.id];
    // Keep the immediate aftermath visible, then leave the grave to the family.
    if (!m || m.vehicle === "passenger" || (!p.alive && !encounterFor(state,p.id))) continue;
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
      const dusk = state.hour >= 18 || state.hour < 6;
      if (dusk && m.vehicle === "car") headlights(street,x,z,turns[m.facing] ?? 0,19.6,6.6);
      if (m.vehicle === "bus") {
        if (dusk) headlights(street,x,z,turns[m.facing] ?? 0);
        let index = 0;
        for (const rider of state.people)
          if (state.motion[rider.id]?.vehicle === "passenger" && rider.alive) drawRider(rider, index++);
      }
      continue;
    }
    // The club is an open-air deck at pavement height, with no roof to hide guests.
    const room = rooms.find((r) => r.b.type !== "club" && Math.abs(r.x - x) < r.w / 2 && Math.abs(r.z - z) < r.h / 2);
    if (room && (!room.open || room.group?.visible === false)) continue;
    const act = room?.b.type === "church" && p.alive && hasArrived(state,p)
      ? weddingRole(state,p,m,room,x,z,time,characterAppearance(p).seed)
      : room?.b.type === "casino" && p.alive && hasArrived(state,p) && !crimeDirective(state,p)
        ? casinoRole(m,room,x,z,time,characterAppearance(p).seed) : null;
    const px = act?.x ?? x, pz = act?.z ?? z;
    const lamp = figure(k, state, p, m, px, pz, poseClock, room, null, close, null, daylight, entering.get(p.id), act);
    people.push({ p, m, x:px, z:pz, lamp });
    if (room?.b.type === "restaurant" && p.mealOrder?.stage === "eating") {
      const table = cafe.tables[Math.floor(p.mealOrder.seat / 2)];
      k.at(room.x, 0, room.z);
      plate(k, table.x + (p.mealOrder.seat % 2 ? 5 : -5), 9.6, table.y);
    }
  }
  const shop = rooms.find((r) => r.b.type === "restaurant");
  if (shop?.open && shop.group?.visible !== false) {
    k.at(shop.x, 0, shop.z);
    for (let i = 0; i < Math.min(ready, 6); i++) plate(k, -35 + 13 * i, 11.6, -9);
    if (state.people.some((p) => p.serviceTask?.startsWith("Cooking")))
      for (let i = 0; i < 3; i++) {
        const f = (time + i / 3) % 1;
        k.puff(-69 + Math.sin(i + time) * 2, 13 + 15 * f, -42, 5 + 5 * f, "#efe9d6");
      }
  }
  drawNeighbors(k,landmarks,visible,time,state.hour,scale);
  k.finish();
  if (street !== k) street.finish();
  return people;
}
