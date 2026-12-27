// The fishing visit as one continuous performance. Everything is a function
// of the trip clock, so pausing, saving and rewinding all land on one frame.
//
//   0.0 wind up    0.6 whip    1.75 splash    4.2 a fish circles
//   6.3, 7.4 nibbles    9.0 strike    9.0-11.6 fight    12+ show or shrug
import { biteAt } from "../fishing.js";
import { BufferGeometry, Float32BufferAttribute } from "../vendor/three.module.min.js";

const TAU = Math.PI * 2, water = -2.28;
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const ease = n => { const u = clamp(n); return u * u * (3 - 2 * u); };
const mix = (a, b, t) => a + (b - a) * t;
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
// Rises to one at the middle of a window and returns to rest.
const pulse = (t, from, to) => t <= from || t >= to ? 0 : Math.sin(Math.PI * (t - from) / (to - from)) ** 2;
// Fast attack, springy decay. Used for the rod after a sudden load.
const twang = (t, at, speed = 17, damp = 3.2) => t < at ? 0 : Math.exp(-damp * (t - at)) * Math.sin(speed * (t - at));

const whip = .62, land = 1.75, liftAt = biteAt + 2.5, handAt = biteAt + 3.35;

export function fishingMotion(trip, scale = 1) {
  const t = trip.elapsed, caught = trip.result === "catch", missed = trip.result === "miss";
  const back = pulse(t, .02, 1.16) * (t < whip ? 1 : clamp(1 - (t - whip) / .18));
  const windup = t < whip ? ease(t / .5) : 1 - ease((t - whip) / .27);
  const nibble = pulse(t, 6.3, 6.62) + pulse(t, 6.74, 6.98) * .7 + pulse(t, 7.4, 7.72) + pulse(t, 8.3, 8.5) * .6;
  const strike = ease((t - biteAt + .14) / .3);
  const snap = biteAt + 1.05;
  // Both results fight. A lost fish runs harder, then the line goes slack.
  const fight = strike * (caught ? 1 - ease((t - liftAt) / .5) : missed ? 1 - ease((t - snap) / .07) : 1);
  // The line parts at once. A person needs a moment to catch their balance.
  const brace = missed ? strike * (1 - ease((t - snap) / .38)) : fight;
  const lift = caught ? ease((t - liftAt) / .85) : missed ? ease((t - snap - .5) / 1.6) : 0;
  const show = caught ? ease((t - handAt + .25) / .6) : 0;
  const shrug = missed ? ease((t - snap - .25) / .5) : 0;
  const surge = fight * (.5 + .5 * Math.sin(t * 5.3) * Math.cos(t * 2.1));

  const idle = Math.sin(t * 1.55), breathe = Math.sin(t * 1.9);
  let pitch = .34 + .025 * idle;
  pitch = mix(pitch, 2.18, windup);
  pitch -= .3 * pulse(t, whip, whip + .42);
  pitch += .1 * nibble + .62 * fight + .16 * surge + .5 * lift * (1 - show) + .34 * show;
  const load = .1 + .05 * idle - .62 * pulse(t, whip - .12, whip + .2) + .5 * twang(t, whip + .22, 19, 4.5)
    + .22 * nibble + 1.02 * fight + .34 * surge + .3 * lift * (caught ? 1 : .15) - .22 * show
    + (missed ? -1.05 * twang(t, snap, 24, 4) : 0);
  const handle = [
    .72 + .5 * windup - .2 * fight, 12.05 + 2.2 * windup + .1 * breathe + .75 * fight + .35 * surge + .6 * lift - .5 * shrug,
    3.7 - 2.1 * windup + .8 * pulse(t, whip, whip + .5) - .95 * fight - .4 * surge,
  ];
  const swing = fight * .24 * Math.sin(t * 3.1) + .02 * idle;
  function rod(n) {
    const theta = pitch - load * Math.max(0, n) ** 2;
    const out = Math.cos(theta) * n * 21;
    return [handle[0] + out * Math.sin(swing) * n, handle[1] + Math.sin(theta) * n * 21, handle[2] + out];
  }
  const tip = rod(1), level = water / scale;

  // Where the tackle is: hanging, flying, floating, running, then in hand.
  const spot = [1.6, level, 34.5];
  const run = [1.6 + 7.2 * Math.sin(t * 2.6) * fight, level, 34.5 - 5.5 * ease((t - biteAt) / 2.4) * strike + 2.4 * Math.sin(t * 4.1) * fight];
  const hanging = [tip[0] + .5 * Math.sin(t * 6), tip[1] - 6.4, tip[2] - 1.2 * Math.sin(t * 5)];
  const flight = clamp((t - whip - .2) / (land - whip - .2));
  let end;
  if (flight < 1) {
    end = blend(hanging, spot, flight ** .82);
    end[1] += 11 * Math.sin(Math.PI * flight) * (1 - .3 * flight);
  } else {
    end = [run[0], level + .13 * Math.sin(t * 2.3) - .75 * nibble - 1.9 * fight - .3 * surge, run[2]];
  }
  const palm = [-2.5, 15.9 + .12 * breathe, 5.1];
  if (lift) {
    const air = [tip[0] + 2.4 * Math.sin(t * 4.4) * (1 - show), tip[1] - 10.5 + 1.5 * (1 - lift), mix(run[2], tip[2] - 5, .5 + .5 * lift)];
    end = blend(end, air, lift);
    if (caught) end = blend(end, [palm[0], palm[1] - .3, palm[2]], show);
  }
  return { t, caught, missed, windup, nibble, fight, brace, surge, lift, show, shrug, strike, snap, handle, rod, tip, end, level, flight, palm, spot };
}

// Weight, hips and gaze follow the same clock as the rod.
export function anglerBody(trip) {
  const m = fishingMotion(trip), { t } = m;
  const follow = pulse(t, whip, whip + .75);
  return {
    pitch: -.08 * m.windup + .15 * follow - .19 * m.brace - .05 * Math.min(m.surge, m.brace) + .07 * m.nibble - .05 * m.show + .1 * m.shrug,
    twist: .3 * m.windup - .26 * follow + .13 * m.brace * Math.sin(t * 3.1) - .12 * m.show,
    lean: .35 * m.windup - .3 * follow + .42 * m.brace * Math.sin(t * 2.4) + .13 * Math.sin(t * .8),
    compression: .12 + .75 * m.brace + .3 * Math.min(m.surge, m.brace) + .35 * follow - .05 * m.show,
    headPitch: .15 - .16 * m.windup + .1 * m.nibble + .06 * m.brace - .1 * m.show + .36 * m.shrug,
    headYaw: -.34 * m.windup + .22 * m.brace * Math.sin(t * 2.6) + .3 * m.show
      + (m.shrug ? .3 * m.shrug * Math.sin((t - m.snap) * 5) * Math.exp(-.8 * (t - m.snap)) : 0),
  };
}

// A deep-bodied tilapia, nose along +z. Rings of [z, half height, half width, lift].
function fishBody() {
  const rings = [[1, .03, .02, -.02], [.86, .17, .11, -.02], [.62, .33, .17, .01], [.3, .43, .2, .03], [-.05, .4, .18, .03],
    [-.4, .26, .12, .02], [-.66, .12, .06, 0], [-.76, .11, .04, 0]];
  const n = 12, points = [], faces = [];
  for (const [z, h, w, lift] of rings) for (let i = 0; i < n; i++) {
    const a = i * TAU / n;
    points.push(Math.sin(a) * w, Math.cos(a) * h + lift, z);
  }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) {
    const a = r * n + i, b = r * n + (i + 1) % n;
    faces.push(a, a + n, b, b, a + n, b + n);
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(points, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}
function fin(points) {
  // Both faces, so a thin fin is visible as the fish turns over.
  const flat = points.flatMap(([y, z]) => [0, y, z]), faces = [];
  for (let i = 1; i < points.length - 1; i++) faces.push(0, i, i + 1, 0, i + 1, i);
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(flat, 3));
  shape.setAttribute("normal", new Float32BufferAttribute(points.flatMap(() => [.8, .6, 0]), 3));
  shape.setIndex(faces);
  return shape;
}
const body = fishBody();
const tail = fin([[0, 0], [.4, -.4], [.32, -.52], [.05, -.44], [-.3, -.52], [-.38, -.4]]);
const dorsal = fin([[0, .42], [.2, .34], [.24, .05], [.2, -.3], [.02, -.52], [-.04, 0]]);

export function tilapia(k, size, flap) {
  k.model(body, 0, 0, 0, size, size, size, "#8fa3a0");
  k.model(body, 0, -.05 * size, .05 * size, size * .9, size * .86, size * .9, "#d3d6c6");
  for (let i = 0; i < 5; i++) for (const s of [-1, 1])
    k.box(s * size * (.17 - Math.abs(i - 1.4) * .018), .1 * size, (.42 - i * .19) * size, .05 * size, .34 * size, .045 * size, "#5f7674");
  k.joint(0, 0, -.7 * size, flap);
  k.model(tail, 0, 0, 0, size, size, size, "#a5655a");
  k.endJoint();
  k.model(dorsal, 0, .36 * size, 0, size, size, size, "#6f8583");
  for (const s of [-1, 1]) {
    k.ball(s * .115 * size, .09 * size, .72 * size, .035 * size, .062 * size, .062 * size, "#e8dfb6");
    k.ball(s * .14 * size, .09 * size, .72 * size, .022 * size, .038 * size, .038 * size, "#141b1d");
    k.joint(s * .17 * size, -.08 * size, .4 * size, s * .5, 0, s * (.7 + .35 * flap));
    k.model(tail, 0, 0, 0, size * .5, size * .5, size * .5, "#b98474");
    k.endJoint();
  }
  k.box(0, -.03 * size, .97 * size, .07 * size, .025 * size, .07 * size, "#6b3f3c");
}

function ripple(k, x, y, z, radius, strength) {
  if (radius <= 0 || strength <= .02) return;
  const n = 20;
  for (let i = 0; i < n; i++) {
    const a = i * TAU / n, b = (i + 1) * TAU / n;
    k.beam(x + radius * Math.sin(a), y, z + radius * Math.cos(a), x + radius * Math.sin(b), y, z + radius * Math.cos(b), .13 * strength, "#bfe3da");
  }
}

// Droplets leave together, arc under gravity and vanish at the surface.
function splash(k, x, y, z, age, force, seed = 0) {
  if (age < 0 || age > 1.15) return;
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4 + seed, up = (6.5 + 5.5 * Math.abs(Math.sin(i * 3.7 + seed))) * force, out = (2 + 2.6 * Math.abs(Math.cos(i * 5.1))) * force;
    const h = up * age - 13 * age * age;
    if (h < 0) continue;
    const r = (.27 - .16 * age) * Math.min(1.25, .45 + force * .75);
    k.ball(x + Math.sin(a) * out * age, y + h, z + Math.cos(a) * out * age, r * .8, r * 1.35, r * .8, i % 3 ? "#d8f3ee" : "#ffffff");
  }
  for (let i = 0; i < 3; i++) ripple(k, x, y + .1, z, (age - i * .16) * 7.5 * force, 1 - age / 1.15);
}

export function anglingPose(k, p, a) {
  const m = fishingMotion(p.fishing, a.scale), { t, rod, tip, end, handle, level } = m;
  // Cork grip, tapered blank and guides.
  k.beam(...rod(-.17), ...rod(.13), .52, "#b98d5a");
  k.beam(...rod(-.19), ...rod(-.16), .62, "#2b3437");
  const parts = 14;
  for (let i = 1; i <= parts; i++) {
    k.beam(...rod(.12 + .88 * (i - 1) / parts), ...rod(.12 + .88 * i / parts), .33 - i * .017, i % 5 === 0 ? "#c9743a" : "#1f3238");
    if (i % 3 === 0) k.ball(...rod(.12 + .88 * i / parts), .15, .17, .12, "#c8a868");
  }
  // The reel turns while the line comes in. Its handle drives the left hand.
  const crank = (m.fight + (m.missed ? m.lift * (1 - ease((t - 13.4) / .5)) : 0) + (m.caught ? m.lift * (1 - m.show) : 0)) * t * 11 + .3 * Math.sin(t);
  const [u, h, z] = handle;
  k.cylinder(u, h - .75, z - .2, .62, .62, .72, "#39474a", 14, 0, 0, Math.PI / 2);
  k.cylinder(u - .46, h - .75, z - .2, .5, .5, .2, "#c99c58", 14, 0, 0, Math.PI / 2);
  const knob = [u - 1.15, h - .75 + .72 * Math.sin(crank), z - .2 + .72 * Math.cos(crank)];
  k.beam(u - .6, h - .75, z - .2, u - .75, knob[1], knob[2], .19, "#aeb4b0");
  k.beam(u - .75, knob[1], knob[2], ...knob, .26, "#23292b");

  // Line: taut under load, otherwise it sags or billows during the cast.
  const slack = m.flight < 1 ? -4.5 * Math.sin(Math.PI * m.flight) : (2.6 + .5 * Math.sin(t * 1.3)) * (1 - m.fight) * (1 - m.lift) + (m.missed ? 5 * pulse(t, m.snap, m.snap + 1) : 0);
  let last = tip;
  for (let i = 1; i <= 12; i++) {
    const n = i / 12, at = blend(tip, end, n);
    at[1] -= slack * 4 * n * (1 - n);
    k.beam(...last, ...at, .06 + .03 * m.fight, "#eceadb");
    last = at;
  }

  const [x, y, v] = end;
  const floating = !m.lift && m.flight >= 1;
  if (!m.show) {
    k.joint(x, y, v, 0, .25 * m.nibble + .5 * m.fight, .12 * Math.sin(t * 2));
    k.ball(0, .42, 0, .56, .8, .56, "#d9482d");
    k.ball(0, -.1, 0, .55, .62, .55, "#f5eed6");
    k.cylinder(0, 1.5, 0, .09, .12, 1.1, "#f2c14b", 8);
    k.endJoint();
  }
  if (m.flight >= 1) splash(k, m.spot[0], level, m.spot[2], t - land, .62);
  if (floating) {
    const beat = (t * .42) % 1;
    if (!m.fight) ripple(k, x, level + .1, v, .8 + beat * 3.4, (1 - beat) * .55);
    for (const at of [6.38, 6.8, 7.48, 8.36]) if (t > at) ripple(k, x, level + .1, v, (t - at) * 4.6, 1 - (t - at) / .9);
  }
  // A dark shape noses around the bait before it commits.
  if (t > 4.1 && t < biteAt + .3) {
    const near = ease((t - 4.1) / 4.4), r = mix(11, 1.7, near), turn = t * (1.1 + .55 * near) + 2;
    const fx = m.spot[0] + r * Math.sin(turn), fz = m.spot[2] + r * .75 * Math.cos(turn);
    k.shade(fx, fz, 1.15, 2.7, .42, level + .07);
    k.shade(fx - 1.4 * Math.cos(turn), fz + 1.1 * Math.sin(turn), .9, 1.3, .36, level + .08);
  }
  if (t > biteAt - .14) {
    splash(k, m.spot[0], level, m.spot[2], t - biteAt + .1, .95, 2);
    if (m.fight > .1) {
      for (let i = 0; i < 3; i++) {
        const age = (t * 1.7 + i / 3) % 1, seed = Math.floor(t * 1.7 + i / 3) + i * 4;
        splash(k, x + 1.6 * Math.sin(seed * 2.1), level, v + 1.4 * Math.cos(seed * 1.7), age, .5 * m.fight * (.7 + .5 * m.surge), seed);
      }
      ripple(k, x, level + .1, v, 1.6 + (t * 6) % 3, .9);
    }
    if (m.caught) splash(k, x * (1 - m.lift) + m.lift * m.spot[0], level, mix(v, 29, .7), t - liftAt - .1, 1.15, 5);
    if (m.missed) splash(k, m.spot[0] + 3, level, m.spot[2] + 2, t - m.snap, .8, 7);
  }
  if (m.caught && m.lift > .02) {
    // Tail beats hard in the air and tires once the fish is held up.
    const tired = 1 - .72 * m.show * ease((t - handAt) / 2);
    const flap = .75 * tired * Math.sin(t * 19), size = 3.55;
    k.joint(x, y - .4, v, mix(.4 + .7 * Math.sin(t * 5) * (1 - m.show), -.16, m.show),
      mix(-1.45, -.1, m.show), .16 * flap);
    k.joint(0, 0, mix(-size, 0, m.show), .12 * flap);
    tilapia(k, size, flap);
    k.endJoint();
    k.endJoint();
    if (t < handAt + 1.2) for (let i = 0; i < 7; i++) {
      const f = (t * 1.9 + i / 7) % 1;
      k.ball(x + .7 * Math.sin(i * 2.6), y - 2.2 - 8 * f * f, v + .7 * Math.cos(i * 2.2), .13, .24, .13, "#def5f0");
    }
  }
  // Bucket, tackle box and folded towel stay put on the boards.
  k.cylinder(-4.1, 1.75, -1.6, 1.95, 1.5, 3.5, "#3f7477", 18);
  k.cylinder(-4.1, 3.52, -1.6, 2.05, 2.05, .26, "#c9cdc0", 18);
  k.cylinder(-4.1, 3.3, -1.6, 1.75, 1.75, .1, "#2a4f55", 18);
  k.box(4.6, 1.1, -2.2, 4.4, 2.2, 2.6, "#8f3f2d", .18);
  k.box(4.6, 2.3, -2.2, 4.5, .3, 2.7, "#6d2f22", .18);
  k.beam(3.5, 2.5, -2.4, 5.7, 2.5, -2, .4, "#c9a35a");

  // One hand on the cork, the other on the reel, then under the fish.
  const resting = [u - 1, h - .5, z - .1];
  const reeling = m.fight || m.lift ? knob : resting;
  const left = m.show ? blend(reeling, [m.palm[0] - .1, m.palm[1] - 1.45, m.palm[2]], m.show) : reeling;
  return { left: { at: left }, right: { at: handle } };
}
