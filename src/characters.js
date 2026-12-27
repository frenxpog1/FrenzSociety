import { rounded, oval, stroke, gradient } from "./paint.js";
import { dancePose, djPose } from "./diorama/dance.js";
import { castAt } from "./diorama/angling.js";
import { elbowPoint } from "./diorama/motion.js";
import { danceStyle, loungeBeat } from "./nightlife.js";
import { patrolTorch } from "./resident-behavior.js";

import { residentSeed } from "./utils.js";
import { createLoungeGesture } from "./lounge-gesture.js";

const loungeGesture = createLoungeGesture();
const skins = [
  ["#e7b18b", "#bc7956"], ["#c68860", "#99543f"],
  ["#a86e4b", "#7e4534"], ["#f0c4a3", "#ce8c6b"],
  ["#824e38", "#592f29"], ["#d59a70", "#a96048"],
];
const outfits = [
  ["#50958c", "#225e62", "#32404c"],
  ["#d56643", "#a74432", "#37495b"],
  ["#679bc1", "#3a5b84", "#293644"],
  ["#e7b34d", "#a6702e", "#374744"],
  ["#b484a9", "#71405f", "#3c3754"],
  ["#f1ddbc", "#b88457", "#45526b"],
  ["#416d89", "#26415f", "#b39669"],
  ["#91a24f", "#616f37", "#374356"],
];
const partyColors = [
  ["#ffe6ac","#c18754","#342838"], ["#ef5f71","#b54761","#463248"],
  ["#5ac3bc","#337e83","#272f44"], ["#e8bcf9","#945d9f","#423864"],
  ["#f3a15e","#984f45","#233247"], ["#a8d7f5","#6088b2","#39304c"],
];
const hairColors = ["#28242a", "#57322a", "#753e2a", "#392629", "#382524", "#25232c"];
const seatedPoses = new Set(["typing", "studying", "eating", "sitting"]);
// Signature silhouettes for the neighbors at Park Street. A change into a
// work uniform still takes precedence over their everyday clothes.
const streetwear = new Map([
  ["person-1", { hair: "#30212a", hairstyle: 3 }],
  ["person-2", { hair: "#55352b", hairstyle: 0 }],
  ["person-4", { hair: "#62575a", hairstyle: 0, glasses: true }],
  ["person-5", { coat: "raincoat", hair: "#2c211e", hairstyle: 2, colors: ["#e6a329", "#c68218", "#353333"] }],
  ["person-6", { coat: "denim", hair: "#33251e", hairstyle: 4, colors: ["#507498", "#345475", "#302e30"] }],
  ["person-7", { hair: "#6e3224", hairstyle: 3 }],
  ["person-8", { hair: "#342526", hairstyle: 0 }],
  ["person-9", { hair: "#24212a", hairstyle: 2 }],
  ["person-10", { hair: "#392522", hairstyle: 0, glasses: true }],
  ["person-11", { hair: "#713d2d", hairstyle: 2 }],
  ["person-13", { hair: "#302329", hairstyle: 3 }],
  ["person-14", { hair: "#392522", hairstyle: 0 }],
]);

// People take their work clothes off at home. Hair, face and everyday
// clothes are stable across scene changes and saves.
const offDuty = new Set(["At home","Heading home","Sleeping","Relaxing","Fishing at the mill",
  "Mourning","Getting Married","Attending Wedding","In jail","Arrested"]);
export function characterAppearance(person, performing = false) {
  const seed = residentSeed(person.id);
  const skin = skins[(seed >>> 4) % skins.length];
  const outfit = performing ? partyColors[seed % partyColors.length] : outfits[(seed >>> 10) % outfits.length];
  const title = performing || offDuty.has(person.status) ? "" : person.job?.title || "";
  const role = title.startsWith("Cook") ? "cook"
    : title.startsWith("Server") ? "server"
    : title.includes("Police") ? "police" : title === "Bus Driver" ? "driver" : "resident";
  const style = streetwear.get(person.id);
  const coat = role === "resident" && !person.isChild ? style?.coat : undefined;
  const uniform = {
    cook: ["#fff6df", "#d4c8ad", "#374051"],
    server: ["#328779", "#185154", "#293e47"],
    driver: ["#197f87", "#114c61", "#2c394e"],
    police: ["#426b90", "#243a5b", "#26364c"],
  }[role] || (coat ? style.colors : outfit);
  const senior = !person.isChild && person.ageDays >= 70*365;
  return {
    seed, role, skin: skin[0], skinShade: skin[1],
    hair: senior ? ["#98908b","#b7b1a6","#746d68"][seed%3] : style?.hair ?? hairColors[(seed >>> 19) % hairColors.length],
    hairstyle: style?.hairstyle ?? (seed >>> 24) % 5,
    shirt: uniform[0], shirtShade: uniform[1], trousers: uniform[2],
    coat, jacket: !!coat || (role === "resident" && (seed >>> 7) % 3 === 0),
    glasses: style?.glasses ?? ((seed >>> 16) % 5 === 0),
    scale: person.isChild ? .65 : .88 + (seed % 5) * .015,
  };
}

// Foot-anchored visual bounds are shared with pointer picking.
export function characterBounds(person, pose = "idle") {
  const s = characterAppearance(person).scale;
  if (!person.alive) return {left: -11 * s, right: 11 * s, top: -6 * s, bottom: 3 * s};
  if (pose === "sleeping") return {left: -7 * s, right: 7 * s, top: -23 * s, bottom: 8 * s};
  if (pose === "dance") return {left: -16*s, right: 16*s, top: -42*s, bottom: 5*s};
  return { left: -10 * s, right: 10 * s,
    top: (seatedPoses.has(pose) ? -35 : -38) * s, bottom: 8 * s };
}
function shape(ctx, points, fill) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function head(ctx, a, y, facing, time, portrait = false, eyesClosed = false, mood = null) {
  const side = facing === "east" || facing === "west";
  ctx.save();
  ctx.translate(0, y);
  if (facing === "west") ctx.scale(-1, 1);
  // Hair behind the neck; five silhouettes stay distinct from every direction.
  if (a.hairstyle === 2) {
    rounded(ctx, -4.1, -3, 1.9, 11, 1, a.hair);
    rounded(ctx, 2.2, -3, 1.9, 11, 1, a.hair);
    stroke(ctx, [[-2.5, 0], [-2.9, 6]], "#ffffff14", .65);
  }
  if (a.hairstyle === 3) oval(ctx, side ? -3.5 : 3.2, -1, 2.2, 3.1, a.hair);
  oval(ctx, side ? -.4 : 0, -.7, 3.75, 4.45, a.hair);
  // Tapered jaw and small ears, with no oversized eye whites.
  ctx.beginPath();
  ctx.moveTo(-3.25, -2.4);
  ctx.bezierCurveTo(-3.6, -.7, -2.8, 3.2, -1.6, 3.85);
  ctx.quadraticCurveTo(0, 4.7, 1.8, 3.6);
  ctx.bezierCurveTo(3.2, 2.4, 3.6, -.8, 3.1, -2.5);
  ctx.closePath();
  ctx.fillStyle = gradient(ctx, -3, -3, 6, 8, a.skin, a.skinShade);
  ctx.fill();
  if (side) {
    oval(ctx, -2.4, .6, .7, 1.1, a.skin);
    shape(ctx, [[2.7, -.2], [4.1, 1.2], [2.6, 1.5]], a.skin);
  } else {
    oval(ctx, -3.25, .5, .65, 1.05, a.skin);
    oval(ctx, 3.25, .5, .65, 1.05, a.skin);
  }
  // Back of head is a complete hair mass, not a front face with eyes removed.
  if (facing === "north") {
    oval(ctx, 0, -1.1, 3.8, 4.25, a.hair);
    if (a.hairstyle === 2) rounded(ctx, -3.7, -1, 7.4, 8.8, 2.8, a.hair);
    if (a.hairstyle === 1) oval(ctx, -.5, -4.5, 2.5, 1.6, a.hair);
    if (a.hairstyle === 3) {
      oval(ctx, 0, -1, 2, 2.4, "#ffffff0d");
      oval(ctx, 0, 4, 1.7, 2.5, a.hair);
    }
    stroke(ctx, [[-1.8, -4], [.2, -4.3], [1.7, -3.6]], "#ffffff18", .6);
  } else {
    ctx.beginPath();
    ctx.moveTo(-3.7, .1);
    ctx.bezierCurveTo(-4.4, -6.5, 3.2, -6.6, 3.7, -1.8);
    if (a.hairstyle === 1) {
      ctx.lineTo(1.2, -3.3); ctx.lineTo(-1, -1.4); ctx.lineTo(-2.7, -1.5);
    } else if (a.hairstyle === 4) {
      ctx.lineTo(2.1, -2.8); ctx.lineTo(-1.8, -2.5);
    } else {
      ctx.quadraticCurveTo(.2, -1.4, -2.3, -2.1);
    }
    ctx.closePath(); ctx.fillStyle = a.hair; ctx.fill();
    stroke(ctx, [[-2.5, -3.3], [-.7, -4.1], [1.6, -3.7]], "#ffffff1c", .55);
    if (a.hairstyle === 2) rounded(ctx, -3.8, -1, 1.4, 6.8, .8, a.hair);
    const blink = eyesClosed || !portrait && (time + (a.seed % 101)) % 6.3 < .11;
    const eyeXs = side ? [2] : [-1.45, 1.45];
    const wide = mood==='scared' || mood==='nervous';
    const down = wide || mood==='angry' || mood==='sad';
    const smile = ['happy','excited','relieved'].includes(mood);
    for (const x of eyeXs) {
      const slope = (mood==='angry' ? -.44 : down ? .32 : 0) * Math.sign(x);
      stroke(ctx, [[x - .5, -.69-slope], [x + .5, -.69+slope]], a.hair, .39);
      if (blink) stroke(ctx, [[x - .35, .35], [x + .35, .35]], "#3e3933", .45);
      else if(mood==='excited'||mood==='relieved') stroke(ctx,[[x-.49,.47],[x,.14],[x+.49,.47]],'#402c23',.36);
      else {
        if(wide) oval(ctx,x,.33,.68,.81,'#fffaeb');
        oval(ctx, x, .35, .28, .38, "#34352f");
      }
      if(mood==='sad' && x>0) oval(ctx,x+.26,1.45,.25,.45,'#91cce6');
    }
    if (!side) stroke(ctx, [[.15, .8], [.4, 1.8], [-.15, 2]], a.skinShade, .45);
    if (mood==='scared') oval(ctx,0,2.9,.6,.72,'#592e2a');
    else if (down || smile) {
      const y = down ? 3 : 2.45;
      ctx.beginPath();ctx.moveTo(-1.12,y);
      ctx.quadraticCurveTo(0,down?1.98:4.1,1.12,y);
      ctx.strokeStyle='#652f27';ctx.lineWidth=.35;ctx.stroke();
      if(mood==='excited'){ctx.fillStyle='#783329';ctx.fill();}
    } else stroke(ctx, [[side ? 2.2 : -.65, 2.8], [side ? 2.9 : .7, 2.85]], "#8e5d4d", .42);
    if (a.glasses) {
      for (const x of eyeXs) rounded(ctx, x - 1, -.5, 2.1, 1.7, .55, "#d0e0d315", "#455458", .35);
      if (!side) stroke(ctx, [[-.4, .1], [.4, .1]], "#455458", .35);
    }
  }
  if (a.role === "cook") {
    rounded(ctx, -4, -5, 8, 2.5, .8, "#d5ded6");
    rounded(ctx, -3.6, -8, 7.2, 4.2, 1.4, "#f7f5eb");
    stroke(ctx, [[-1.6, -7], [-1.6, -4.5]], "#dce3db", .5);
  } else if (a.role === "guard") {
    rounded(ctx,-4.4,-6.2,8.5,3.8,1.6,"#25374d");
    stroke(ctx,[[-4,-3.1],[3.6,-3.1]],"#f1c468",.72);
    rounded(ctx,1,-2.8,5.1,1.05,.46,"#0e1627");
    oval(ctx,2,-4.5,.74,.98,"#ffda82");
  } else if (a.role === "police" || a.role === "driver") {
    rounded(ctx, -3.9, -5.5, 7.8, 3, 1.3, a.role === "driver" ? "#21665f" : "#3f6179");
    rounded(ctx, side ? 1 : -4, -3, side ? 4.7 : 8, 1, .4, "#2b465b");
    if (facing !== "north") oval(ctx, side ? 2.3 : 0, -4.1, .6, .7, "#d1bc7d");
  }
  ctx.restore();
}
function arm(ctx, a, shoulder, elbow, hand, sleeveLong = true) {
  stroke(ctx, [shoulder, elbow, hand], a.skinShade, 2.2);
  stroke(ctx, [shoulder, elbow, hand], a.skin, 1.8);
  const end = sleeveLong ? [.4 * elbow[0] + .6 * hand[0], .4 * elbow[1] + .6 * hand[1]] : elbow;
  stroke(ctx, [shoulder, elbow, ...(sleeveLong ? [end] : [])], a.shirtShade, 2.65);
  stroke(ctx, [shoulder, elbow, ...(sleeveLong ? [end] : [])], a.shirt, 2.05);
  oval(ctx, hand[0], hand[1], 1, 1.2, a.skin);
}

// Rotate the glass about the fingers, keeping the near rim at the lips.
function drink(ctx, a, [x,y], sign, sip) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(sign,1);
  ctx.rotate(-.37*sip);
  const soda = a.seed%2 ? "#43e2bc" : "#ff8e39";
  shape(ctx,[[-1.96,-2.7],[1.96,-2.7],[1.5,1.83],[-1.5,1.83]],"#ffefcf");
  shape(ctx,[[-1.6,-2],[1.6,-2.3],[1.22,1.46],[-1.22,1.46]],soda);
  oval(ctx,0,-2.52,1.92,.52,"#fff7d8");
  oval(ctx,0,-2.45,1.53,.35,soda);
  stroke(ctx,[[.8,-1.7],[.64,.56]],"#ffffffa6",.43);
  oval(ctx,1.67,-2.78,1.14,1.14,"#81aa40");
  oval(ctx,1.67,-2.78,.84,.84,"#ebf797");
  stroke(ctx,[[1.22,-3.34],[1.62,-2.75],[2.3,-2.49]],"#fff7d8",.29);
  oval(ctx,-1.04,.32,.9,.85,a.skin);
  ctx.restore();
}

// Project the shared rig's hand targets into the classic view. Hands in
// front of the body sit a little lower than hands lifted straight up.
function danceArms(body, hands, elbows, shoulderY, atDecks) {
  const turn = body.angle + body.twist;
  const project = ([x, y, z]) => [
    2.2 * (x * Math.cos(turn) + z * Math.sin(turn)),
    shoulderY + 1 - 2.76 * y + (atDecks ? 2.02 : .57) * z,
  ];
  for (const s of [-1,1]) {
    const wrist = body.arm(s);
    const target = [s*wrist.x, wrist.y, wrist.z];
    const elbow = elbowPoint([s*2.025,-.28,0],target,s,false);
    hands[s<0 ? 0 : 1] = project(target);
    elbows[s<0 ? 0 : 1] = project(elbow);
  }
}

export function weaponGrip(facing) {
  return {x:facing==='west'?-8:facing==='east'?8:facing==='north'?3:5,
    y:facing==='north'?-25:facing==='south'?-16:-18,
    angle:{east:0,west:Math.PI,north:-Math.PI/2,south:Math.PI/2}[facing] ?? Math.PI/2};
}
// The profile view uses the same grip, bending rod, line and catch as 3D.
// The float touches the pond a little below the raised planks.
function fishingPose(trip, scale, sign) {
  const cast = castAt(trip,scale);
  const project = ([u,h,z]) => [sign*(2.4+1.3*z), -2.3-1.29*h+.6*(u-cast.handle[0])];
  const [x,y] = project(cast.handle);
  const wind = trip.elapsed*7;
  return { ...cast, project, hands:[
    [x,y], [x-sign*(1.2+.68*Math.cos(wind)),y+1.9+.68*Math.sin(wind)],
  ] };
}
function drawFishingGear(ctx, a, trip, tackle, sign) {
  const {rod,tip,knot,end,project,hands,travel,pull} = tackle;
  const t = trip.elapsed, [x,y] = project(end);
  const line = [project(tip),project(knot),[x,y]];
  stroke(ctx,line,"#26474b9d",.96);
  stroke(ctx,line,"#ffefc9",.49);
  if (travel===1 && !pull) {
    const r=1.4+(t*2.4)%4.5;
    ctx.beginPath(); ctx.ellipse(x,y+.5,r,r*.46,0,0,Math.PI*2);
    ctx.lineWidth=.54; ctx.strokeStyle="#b9f5e3"; ctx.stroke();
  }
  if (trip.result==="catch" && pull>.08) {
    ctx.save(); ctx.translate(x,y); ctx.rotate(.53*Math.sin(t*7));
    shape(ctx,[[0,4.2],[-1.9,7.3],[0,6.8],[1.9,7.3]],"#355465");
    shape(ctx,[[-.8,1],[-2.4,3.4],[-.8,4.6]],"#477886");
    oval(ctx,0,2.9,1.65,2.82,"#375c67");
    oval(ctx,.35,2.72,1.2,2.45,"#b5d5bd");
    for (let i=0;i<3;i++) stroke(ctx,[[-1.1,2.5+i*.7],[.43,2.85+i*.7]],"#598e8d",.4);
    oval(ctx,.56,1.57,.45,.46,"#132a37");
    ctx.restore();
  }
  oval(ctx,x,y-.65,1.19,1.9,"#e84b30");
  rounded(ctx,x-1.2,y-1.16,2.4,.91,.27,"#fff4d4");

  stroke(ctx,[project(rod(-.17)),project(rod(.13))],"#774528",1.95);
  for (let i=1;i<=8;i++) {
    const to=project(rod(i/8));
    stroke(ctx,[project(rod((i-1)/8)),to],i%3 ? "#183541" : "#dc7c36",1.38-.085*i);
    if (i%2===0) oval(ctx,...to,.49,.49,"#ffcb75");
  }
  const [u,v]=hands[0];
  oval(ctx,u-sign*1.2,v+1.9,1.62,1.62,"#2a3843");
  oval(ctx,u-sign*1.2,v+1.9,1.21,1.21,"#ecae54");
  for (const hand of hands) oval(ctx,...hand,.96,.95,a.skin);
  ctx.save(); ctx.translate(-sign*7.2,2);
  shape(ctx,[[-3,-5],[-2.4,0],[2.4,0],[3,-5]],"#317377");
  oval(ctx,0,-5,3.22,1.22,"#e9dbc1");
  oval(ctx,0,-5,2.59,.88,"#233f47");
  stroke(ctx,[[-2.9,-4],[-1.7,-2],[1.7,-2],[2.9,-4]],"#cbc3a0",.55);
  ctx.restore();
}
export function drawCharacter(ctx, person, x, y, options = {}) {
  const { pose = "idle", facing = pose === "fishing" ? "west" : "south", moving = false, time = 0, selected = false, running = false, flashlight = false, masked = false, weapon = null, firing = false, gaitPhase, check = 0 } = options;
  const performing = !moving && (pose === "dance" || pose === "dj");
  const lounge = !moving && pose === "lounge";
  const waiting = !moving && pose === "queue", guard = pose === "guard";
  const { speaking, sip } = lounge ? loungeBeat(person,time,options.chat?.speaking) : {};
  let a = characterAppearance(person, performing || lounge || waiting || (moving && person.danceSpot != null));
  if (guard) a = {...a,role:"guard",scale:1,shirt:"#283f58",shirtShade:"#111d32",
    trousers:"#182335",hair:"#291e1b",hairstyle:0,jacket:false,glasses:false};
  if(masked) a = {...a,role:'robber',shirt:'#46535b',shirtShade:'#2b3b46',trousers:'#35414b',coat:undefined,jacket:false,glasses:false};
  const side = facing === "east" || facing === "west", sign = facing === "west" ? -1 : 1;
  const seated = seatedPoses.has(pose);
  const phase = (gaitPhase ?? time * (running ? 13 : 8.5)) + (a.seed % 11);
  const stride = moving ? Math.sin(phase) * (running ? 1.55 : 1) : 0;
  const bob = moving ? Math.cos(phase * 2) * (running ? .7 : .48) : Math.sin(time * 1.5 + a.seed % 7) * .12;
  ctx.save(); ctx.translate(x + (pose==='frightened'?Math.sin(time*18)*.3:0), y); ctx.scale(a.scale, a.scale);
  oval(ctx, 1.5, 2, 7.5, 2.6, "#253c4826");
  if (selected) {
    ctx.strokeStyle = "#e5bb6b"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(0, 1.5, 9.5, 4, 0, 0, Math.PI * 2); ctx.stroke();
  }
  if (!person.alive) {
    rounded(ctx, -10, -4, 20, 5, 3, "#93a396"); ctx.restore(); return;
  }
  if (pose === "sleeping") {
    rounded(ctx, -6, -9, 12, 15, 2.5, "#b0c6c2");
    head(ctx, a, -13, "south", time, false, true);
    ctx.restore(); return;
  }
  const dance = !performing ? null : pose === "dance" ? dancePose(danceStyle(person), time, a.seed, options.danceChange)
    : djPose(time, a.seed, a.scale);
  const tackle = !moving && pose==="fishing" && person.fishing && fishingPose(person.fishing,a.scale,sign);
  const hipX = dance ? 1.94 * dance.lean : 0;
  const hipY = seated ? -9 : dance ? -12 + 1.38 * dance.compression : -12;
  const shoulderY = dance ? hipY - 12 - dance.breath : (seated ? -23 : -24) - bob;
  const neckY = shoulderY - 2.5;
  const nod = lounge ? .4*Math.sin(time*(speaking ? 7 : 3))*(1-sip)
    : guard ? .58*Math.sin(Math.PI * Math.min(1, check/.65)) : 0;
  const headY = shoulderY - 6.5 + nod + (tackle ? .75*(tackle.cast-tackle.pull) : 0);
  // Side poses are narrower and use bent knees and alternating arm/leg swings.
  const shoulderW = guard ? 5.7 : side ? 3.7 : 5.6;
  for (const i of [-1, 1]) {
    const sx = side && !guard ? i * 1.5 : i * 2.7;
    const swing = i * stride;
    const lift = moving ? Math.max(0, i * Math.cos(phase)) * (running ? 3.4 : 2.1) : 0;
    const knee = seated ? [sx + (side ? sign * 3.5 : i * .8), -1]
      : [sx + (side ? sign * (swing * 2.9 + lift * .45) : i * .35), -8.4 - lift * .5];
    const ankle = seated ? [sx + (side ? sign * 5 : i * .5), 6]
      : [sx + (side ? sign * swing * 4.7 : i * .5), (side ? 0 : swing * 1.9) - lift];
    if (tackle) {
      ankle[0] = i*3;
      knee[0] = sx + sign*(2.1-1.35*tackle.pull);
    } else if (dance) {
      const foot = dance.foot(i);
      ankle[0] = i*2.1 + 1.96*foot.x + 1.7*Math.sin(dance.angle)*foot.z;
      ankle[1] = .62*foot.z - 1.85*foot.lift;
      knee[0] = (sx + hipX + ankle[0]) / 2 + i * (.64*dance.compression + .54*foot.lift);
      knee[1] = (hipY + ankle[1]) / 2 - .72*foot.lift;
    }
    stroke(ctx, [[sx+hipX, hipY - 1], knee, ankle], a.trousers, 3.1);
    stroke(ctx, [[sx+hipX - .6, hipY + 1], [knee[0] - .5, knee[1]]], "#ffffff13", .65);
    oval(ctx, ankle[0] + (side ? sign * .9 : .3), ankle[1] + .5, side ? 2.7 : 2.1, 1.25, "#2e3c42");
    stroke(ctx, [[ankle[0] - 1, ankle[1] + 1.1], [ankle[0] + 1.6, ankle[1] + 1.1]], "#bec9c145", .5);
  }
  if (dance) {
    ctx.translate(hipX, hipY);
    ctx.rotate(-dance.roll);
    ctx.translate(0, -hipY);
  }
  const active = ["typing", "studying", "cooking", "serving"].includes(pose);
  const cuffed = pose === "cuffed" || (moving && person.jailHoursRemaining > 0);
  const torch = flashlight && (flashlight.grip || patrolTorch(facing, time));
  const cooking = pose === "cooking" && person.serviceTask?.startsWith("Cooking");
  const gesture = Math.sin(time * (pose === "cooking" ? 5 : 9) + a.seed % 17) * .7;
  let hands = [[-6.2, hipY + 1 - stride], [6.2, hipY + 1 + stride]];
  let elbows = [[-6, shoulderY + 7], [6, shoulderY + 7]];
  if (pose === 'frightened' || pose === 'surrender') {
    const tremble = pose === 'frightened' ? Math.sin(time*18)*.35 : 0;
    hands = [[-8,headY-1+tremble],[8,headY-1-tremble]];
    elbows = [[-10,shoulderY+3],[10,shoulderY+3]];
  } else if (pose === 'threaten' || pose === 'aim') {
    const grip = weaponGrip(facing), recoil = firing ? 1 : 0;
    hands[1] = [grip.x-Math.cos(grip.angle)*recoil,grip.y-Math.sin(grip.angle)*recoil];
    elbows[1] = [side?sign*5:7,shoulderY+7];
    if(pose==='aim') { hands[0]=[hands[1][0]-1,hands[1][1]+1]; elbows[0]=[-4,shoulderY+7]; }
  } else if (cooking) {
    hands[1] = [sign * 6.8, shoulderY + 5 + gesture];
    elbows[1] = [sign * 5.3, shoulderY + 8];
  } else if (pose === "serving") {
    hands = [[side ? sign * 6.8 : -5.9, shoulderY + 6 + .3 * gesture], [4.5, shoulderY + 8]];
    elbows[0] = [side ? sign * 3.8 : -7.4, shoulderY + 8.5];
  } else if (active && facing === "north") {
    hands = [[-4.5, shoulderY + 2 + gesture], [4.8, shoulderY + 2 - gesture]];
    elbows = [[-7.5, shoulderY + 8], [7.5, shoulderY + 8]];
  } else if (pose === "eating") {
    hands = [[side ? sign * 6 : -5, shoulderY + 7], [side ? sign * 5 : 3, headY + 3 + gesture]];
    elbows = [[side ? sign * 5 : -6, shoulderY + 5], [side ? sign * 8 : 7, shoulderY + 5]];
  } else if (["reading", "studying", "waiting"].includes(pose)) {
    hands = [[-2, shoulderY + 9], [2.5, shoulderY + 9]];
    elbows = [[-6.5, shoulderY + 8], [6.5, shoulderY + 8]];
  } else if (pose === "talking") {
    hands[1] = [8, shoulderY + 4 + Math.sin(time * 3) * 1.8];
    elbows[1] = [6.7, shoulderY + 8];
  }
  if (side && !active && !["eating", "reading", "waiting", "talking", "frightened", "surrender", "threaten", "aim"].includes(pose)) {
    const armSwing = sign * stride * (running ? 4.1 : 3.4);
    const handY = hipY - (running && moving ? 3 : 0);
    hands = [[armSwing, handY], [-armSwing + sign, handY]];
    elbows = [[armSwing * .45, shoulderY + 7], [-armSwing * .45 + sign, shoulderY + 7]];
  }
  if (pose === 'sweeping') {
    const sweep = Math.sin(time * 4) * 2.8;
    hands = [[-3 + sweep, shoulderY + 6], [4 + sweep, shoulderY + 11]];
    elbows = [[-6, shoulderY + 7], [7, shoulderY + 9]];
  }
  if (pose === "calling") {
    hands[1] = [side ? -sign * 1.65 : 4.25, headY + 1];
    elbows[1] = [side ? sign * 5.1 : 8.25, shoulderY + 1.2];
  } else if (cuffed) {
    const cx = side ? -sign * 5.2 : 0;
    hands = [[cx-1.35, hipY-1.2], [cx+1.35, hipY-1.2]];
    elbows = [[cx-3.85, shoulderY+7], [cx+3.85, shoulderY+7]];
  } else if (pose === "arrest") {
    const cx = side ? sign * 6.3 : 0;
    hands = [[cx-3.6, shoulderY+7], [cx+3.6, shoulderY+7]];
    elbows = [[cx-5.7, shoulderY+8], [cx+4.8, shoulderY+8]];
  }
  if (tackle) {
    hands = tackle.hands;
    elbows = [[sign*7.5,shoulderY+6-tackle.pull],[sign*1.4,shoulderY+9-tackle.pull]];
  } else if (torch) {
    hands[1] = [torch.x / a.scale, torch.y / a.scale];
    elbows[1] = [side ? sign * 4 : 7, shoulderY + 8];
  }
  if (dance) danceArms(dance, hands, elbows, shoulderY, pose === "dj");
  if (lounge) {
    loungeGesture(person, speaking, time, sign, shoulderY, a.seed, hands[0], elbows[0]);
    hands[1] = [sign*(6.8-1.34*sip), shoulderY+5.8-6.5*sip];
    elbows[1] = [sign*(3.2+1.1*sip),shoulderY+7.4-1.9*sip];
  } else if (waiting) {
    const shift = Math.sin(time*2.1 + a.seed%17);
    hands = [[sign*4,hipY-2], a.seed%2 ? [sign*4,hipY-2+shift] : [sign*(1+shift),hipY]];
    elbows = [[sign*3.3,shoulderY+7],[-sign*2,shoulderY+7]];
  } else if (guard) {
    const wave = Math.sin(Math.PI*Math.max(0, (check-.65)/.35));
    hands = [[5,hipY-3],[4.2+5*wave,shoulderY+6.5-9*wave]];
    elbows = [[-4,hipY-2],[5.5+1.9*wave,shoulderY+7.3-3.4*wave]];
  }
  // Far arm, shaped torso, then near arm gives real depth instead of a flat doll.
  arm(ctx, a, [-shoulderW, shoulderY + 2], elbows[0], hands[0], a.role !== "server");
  shape(ctx, [[-shoulderW + .6, shoulderY], [-2, shoulderY - .6], [2, shoulderY - .6],
    [shoulderW - .6, shoulderY], [shoulderW, shoulderY + 4], [3.6, hipY],
    [-3.6, hipY], [-shoulderW, shoulderY + 4]],
  gradient(ctx, -5, shoulderY, 10, hipY - shoulderY, a.shirt, a.shirtShade));
  stroke(ctx, [[-3.2, hipY - .4], [3.2, hipY - .4]], a.shirtShade, .7);
  if (a.coat === "raincoat") {
    const hem = hipY + (seated ? 1 : 3.8);
    shape(ctx, [[-3.6,hipY-3],[3.6,hipY-3],[4.45,hem],[-4.45,hem]], a.shirt);
    stroke(ctx, [[-3.65,hipY-3],[3.65,hipY-3]], "#885126", 1);
    if (facing !== "west") {
      const bag = facing === "north" ? 4 : -4;
      stroke(ctx, [[-bag*.65,shoulderY],[bag,hipY-1]], "#502f22", .84);
      rounded(ctx,bag-2.4,hipY-2,4.8,4.1,1,"#5c3423");
      rounded(ctx,bag-2.4,hipY-2,4.8,1.9,.8,"#8a4d2c");
    }
  } else if (a.jacket && !(a.coat && side)) {
    const inner = facing === "north" ? "#ffffff12" : "#e5e4d7";
    shape(ctx, [[-1.8, shoulderY], [1.8, shoulderY], [1.5, hipY - 1], [-1.5, hipY - 1]], inner);
    stroke(ctx, [[-2.5, shoulderY], [-1, shoulderY + 4]], a.shirtShade, .7);
    stroke(ctx, [[2.5, shoulderY], [1, shoulderY + 4]], a.shirtShade, .7);
  }
  if (a.role === "cook" || a.role === "server") {
    if (facing === "north") {
      stroke(ctx, [[-4, hipY - 5], [4, hipY - 5]], "#d4d9c9", .8);
      stroke(ctx, [[0, hipY - 5], [-1.5, hipY - 2.5]], "#c3cebf", .7);
      stroke(ctx, [[0, hipY - 5], [1.5, hipY - 2.5]], "#c3cebf", .7);
    } else {
      rounded(ctx, -3.2, shoulderY + 5, 6.4, hipY - shoulderY - 4, .6, a.role === "cook" ? "#7e9790" : "#d8c9aa");
      stroke(ctx, [[-3.2, shoulderY + 7], [3.2, shoulderY + 7]], "#ffffff50", .6);
      rounded(ctx, -.6, hipY - 3.5, 2.5, 2, .3, "#ffffff25");
    }
  }
  if (a.role === "police") {
    stroke(ctx, [[-4, hipY - 1.5], [4, hipY - 1.5]], "#273d50", 1.4);
    if (facing !== "north") oval(ctx, 2.6, shoulderY + 4, .8, 1.1, "#dac588");
    rounded(ctx, -4.8, shoulderY + 6, 2.2, 3.2, .4, "#304556");
  }
  if (guard) {
    stroke(ctx,[[-3.8,hipY-1.3],[3.8,hipY-1.3]],"#0e1627",1.7);
    rounded(ctx,-4.5,shoulderY+1.6,2.4,3.4,.43,"#0f1824");
    stroke(ctx,[[-4,shoulderY+2],[-4,shoulderY-.58]],"#0f1824",.47);
    stroke(ctx,[[-4,shoulderY+2.6],[-2.7,shoulderY+2.6]],"#85aaa7",.61);
    shape(ctx,[[1,shoulderY+3],[3.5,shoulderY+3],[3.16,shoulderY+4.87],
      [2.25,shoulderY+5.6],[1.33,shoulderY+4.87]],"#f4c468");
    for(const s of [-1,1]) stroke(ctx,[[3*s,shoulderY],[5.3*s,shoulderY+.25]],"#ffda82",1);
    ctx.save();
    ctx.translate(...hands[0]); ctx.rotate(.36);
    rounded(ctx,-1.62,-4.4,4.3,6,.45,"#8e5c37","#e7c587",.28);
    rounded(ctx,-1.25,-4,3.5,5,.16,"#f2e5ba");
    rounded(ctx,-.44,-4.52,1.9,.99,.16,"#93afb0");
    for (let i=0; i<3; i++) stroke(ctx,[[-.7,-2.6+i],[1.6,-2.6+i]],"#6a6864",.32);
    oval(ctx,-1.55,.3,.92,.8,a.skin);
    ctx.restore();
  }
  rounded(ctx, -1.2, neckY, 2.4, 3.3, .7, a.skinShade);
  if (facing !== "north") {
    stroke(ctx, [[-2.5, shoulderY], [0, shoulderY + 1.8], [2.5, shoulderY]], "#e5e5da9c", .7);
    if (!side && !a.jacket && a.role === "resident")
      stroke(ctx, [[0, shoulderY + 2], [0, hipY - 1.5]], "#ffffff22", .45);
  }
  arm(ctx, a, [shoulderW, shoulderY + 2], elbows[1], hands[1], a.role !== "server");
  if (tackle) drawFishingGear(ctx,a,person.fishing,tackle,sign);
  if (pose === "reading" || pose === "studying" && facing !== "north") {
    shape(ctx, [[-5, shoulderY + 6], [0, shoulderY + 7], [5, shoulderY + 6], [5, shoulderY + 11], [0, shoulderY + 12], [-5, shoulderY + 11]], "#e7e5d4");
    stroke(ctx, [[0, shoulderY + 7], [0, shoulderY + 12]], "#b3bba7", .5);
  }
  if (person.mealOrder?.stage === "served") {
    oval(ctx, side ? sign * 6 : 0, shoulderY + 10, 6, 2.4, "#f2eee0");
    oval(ctx, side ? sign * 6 : 0, shoulderY + 9.5, 3.7, 1.5, "#b79865");
  }
  if (cooking) {
    ctx.save();
    ctx.translate(...hands[1]); ctx.scale(sign, 1);
    ctx.rotate(-.14 + .12 * Math.cos(time*3));
    stroke(ctx,[[-.65,0],[5.3,0]],"#663d2d",1.45);
    stroke(ctx,[[3.5,0],[5.7,0]],"#b7bcba",.95);
    oval(ctx,8.4,.2,4.2,2.3,"#22313d");
    oval(ctx,8.4,-.6,4.6,2.1,"#a9bab8");
    oval(ctx,8.4,-.6,4.1,1.78,"#39444b");
    for (let i=0; i<6; i++) {
      const lift = Math.max(0,Math.sin(3*time-i*.16))**5;
      oval(ctx, 8.4 + 2.5*Math.sin(i*2.4), -.6 + Math.cos(2*i)*.78 - lift*3.1,
        .86,.6,["#ecaa46","#da623c","#92bb62"][i%3]);
    }
    oval(ctx,0,.3,1,.86,a.skin);
    ctx.restore();
  }
  if (pose === "serving") {
    ctx.save(); ctx.translate(...hands[0]);
    oval(ctx,0,-.45,6.55,2.15,"#653a2e");
    oval(ctx,0,-1.1,6.55,2.15,"#b87b4e");
    if (person.serviceTask?.startsWith("Serving")) {
      for (const s of [-1,1]) {
        const u = s * 2.65, v = s * .4 - 1.4;
        oval(ctx,u,v,2.36,.94,"#f7ecdb");
        rounded(ctx,u-1.5,v-2.9,3,2.94,.7,s===1?"#efb04a":"#fffcf1");
        oval(ctx,u,v-2.82,1.5,.67,"#e9e3d0");
        oval(ctx,u,v-2.82,1.21,.49,"#724632");
      }
    }
    oval(ctx,0,.68,1.18,.7,a.skin);
    ctx.restore();
  }
  if (torch) {
    ctx.save(); ctx.translate(...hands[1]);
    ctx.scale(1/a.scale,1/a.scale); ctx.rotate(torch.angle);
    rounded(ctx,-1.68,-.87,5.65,1.74,.45,"#1a2530");
    shape(ctx,[[2,-.75],[3.3,-1.45],[torch.length,-1.45],[torch.length,1.45],[3.3,1.45],[2,.75]],"#415566");
    stroke(ctx,[[3.55,-1.4],[3.55,1.4]],"#9ab0bb",.43);
    oval(ctx,1.55,-.86,.41,.26,"#f3a34a");
    oval(ctx,torch.length,0,.52,1.23,"#fff5cc");
    oval(ctx,0,.36,.88,.76,a.skin);
    ctx.restore();
  }
  if (cuffed) {
    stroke(ctx,hands,"#334454",1.32);
    stroke(ctx,hands,"#c1ccd1",.56);
    for (const [x,y] of hands) {
      oval(ctx,x,y+.45,1.03,1.15,a.skin);
      rounded(ctx,x-1.19,y-1.05,2.38,1.14,.42,"#acbfca","#324452",.3);
    }
  } else if (pose === "arrest") {
    ctx.save(); ctx.translate((hands[0][0]+hands[1][0])/2,hands[0][1]);
    rounded(ctx,-3.95,-3.5,7.9,6,.45,"#c09a66","#815938",.41);
    rounded(ctx,-3.95,-3.1,7.9,.92,.15,"#ae4930");
    rounded(ctx,-2.5,-1.5,5,3.2,.2,"#f1e2c6");
    for (const y of [-.91,-.09,.73]) stroke(ctx,[[-1.7,y],[1.46,y]],"#303d4a",.24);
    for (const s of [-1,1]) oval(ctx,s*3.6,0,.82,.92,a.skin);
    ctx.restore();
  }
  if (pose === 'sweeping') {
    const [gripX, gripY] = hands[1];
    const brushX = gripX + 5 + Math.sin(time * 4) * 2;
    stroke(ctx, [[gripX - 4, gripY - 9], [brushX, 1]], '#8f6f48', 1.35);
    rounded(ctx, brushX - 3.7, 0, 7.4, 2.5, .8, '#bd9860');
    stroke(ctx, [[brushX - 2.6, 2.2], [brushX + 2.7, 2.2]], '#826443', .65);
  }
  if(weapon && !['surrender','frightened'].includes(pose)) {
    ctx.save();ctx.translate(...hands[1]);ctx.rotate(weaponGrip(facing).angle);
    if(weapon==='pistol') {
      if(facing==='west') ctx.scale(1,-1);
      shape(ctx,[[-.7,-.32],[1.91,-.32],[1,3.23],[-1.15,3.23]],"#18242c");
      rounded(ctx,1.04,-.69,2.57,2.02,.55,"#243c4422","#24303b",.46);
      rounded(ctx,-1.15,-1.66,8.15,1.88,.38,"#26343e");
      stroke(ctx,[[-.6,-1.38],[6.54,-1.38]],"#9daeb7",.36);
      stroke(ctx,[[6.13,-1.5],[6.13,-2.1]],"#1b2c39",.47);
      for(let i=0;i<3;i++)stroke(ctx,[[.12+i*.49,-1.14],[-.11+i*.49,-.21]],"#65808e",.23);
      oval(ctx,0,.65,.98,.92,a.skin);
    } else {
      rounded(ctx,-1,-1,4,2, .5,'#635545');
      shape(ctx,[[3,-1.1],[9,-.6],[8,1.1],[3,1.3]],'#d2e0df');
      stroke(ctx,[[3,-1.2],[3,1.5]],'#a4b6b7',.8);
    }
    ctx.restore();
  }
  if (dance) {
    ctx.save();
    ctx.translate(1.1 * dance.headYaw, headY + 2.4 * dance.headPitch - dance.nod);
    ctx.rotate(.42*dance.roll);
    head(ctx, a, 0, "south", time, false, false, "happy");
    if (pose === "dj") {
      stroke(ctx, [[-4,0],[-4,-4],[-2,-5.7],[2,-5.7],[4,-4],[4,0]], "#182538", 1.1);
      for (const side of [-1,1]) oval(ctx, 4*side, 0, 1.25, 2.1, "#e7b26b");
    }
    ctx.restore();
  } else {
    const glance = waiting && Math.sin(time*1.28 + a.seed%17) > .87;
    head(ctx, a, headY, glance ? "south" : facing, time);
    if (lounge) {
      if (speaking) {
        oval(ctx,sign*2.38,headY+2.75,.48,.48+.26*Math.sin(time*14),"#653024");
        for (const s of [-1,1]) stroke(ctx,[[sign*5,headY+2.64+s*.66],
          [sign*6.7,headY+2.64+s*1.4]],"#ffe5a2",.39);
      }
      drink(ctx,a,hands[1],sign,sip);
    }
  }
  if(masked) {
    // A temporary hood and face covering replace work headwear only during the incident.
    ctx.save();ctx.translate(0,headY);
    if(facing==='north') oval(ctx,0,-.8,4.6,5.4,'#2e3d47');
    else {
      stroke(ctx,[[-4,2],[-4.1,-3],[-2,-5.2],[1.6,-5.4],[4,-3],[4,2]],'#2e3d47',2);
      rounded(ctx,-3.5,1,7,3.7,1.4,'#334650');
      stroke(ctx,[[-2.2,2],[2.2,2]],'#6f838a',.45);
    }
    ctx.restore();
  }
  if (pose === "calling") {
    // The phone and fingers overlap the visible ear in profile.
    ctx.save(); ctx.translate(...hands[1]); ctx.rotate(sign*.19);
    rounded(ctx,-1.33,-3.06,2.66,5.04,.54,"#1c2b38","#8097ab",.33);
    rounded(ctx,-1.05,-2.54,2.1,3.7,.36,"#40687c");
    oval(ctx,-.49,-2.17,.32,.32,"#bcdddf");
    oval(ctx,.2,1.07,1.17,1.14,a.skin);
    ctx.restore();
  }
  if (pose === "talking") {
    rounded(ctx, 7, headY - 10, 11, 6, 2, "#f5f4e9");
    for (let i = 0; i < 3; i++) oval(ctx, 9.5 + i * 2.7, headY - 7, .5, .5, "#6a8780");
  }
  ctx.restore();
}

// Portraits use the same face, hair and uniform as the resident on the map.
export function drawPortrait(canvas, person, mood = null, a = characterAppearance(person)) {
  const ctx = canvas.getContext("2d");
  canvas.width = 144; canvas.height = 144;
  ctx.clearRect(0, 0, 144, 144);
  const bg = ctx.createLinearGradient(0, 0, 144, 144);
  const tint = ({scared:'#a7cee4',nervous:'#cad4e6',excited:'#fbc864',happy:'#f9d888',angry:'#e78c70',sad:'#abbfd4',relieved:'#a9d5b8'})[mood];
  bg.addColorStop(0, tint ? "#fff7db" : "#e7eee2"); bg.addColorStop(1, tint || "#cadbd2");
  rounded(ctx, 0, 0, 144, 144, 24, bg);
  ctx.save(); ctx.translate(72, 119); ctx.scale(6.2, 6.2);
  shape(ctx, [[-8, 6], [-6, -3], [-3, -4], [3, -4], [6, -3], [8, 6]], a.shirt);
  rounded(ctx, -1.2, -6, 2.4, 3.5, .7, a.skinShade);
  stroke(ctx, [[-2.5, -3.8], [0, -2.2], [2.5, -3.8]], "#ecede291", .6);
  if (a.role === "server" || a.role === "cook") rounded(ctx, -3.5, 0, 7, 6, .5, "#d8c9aa");
  head(ctx, a, -10, "south", 1, true, false, mood);
  ctx.restore();
}
