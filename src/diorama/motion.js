import { toPixels } from "../layout.js";
import { gaitCycle } from "../movement.js";
import { dancePose, djPose } from "./dance.js";

const PI = Math.PI;
const wrap = n => n - Math.floor(n);
const clamp = (x, low, high) => Math.max(low, Math.min(x, high));
const smooth = t => t * t * (3 - 2 * t);
const arc = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

// Durations are fractions of a same-foot stride. Brief double support in a
// walk gives way to two flight intervals in a run. The phase origin is foot
// flat, just after initial contact. Travel is the root motion, never the mesh.
// https://now.aapmr.org/biomechanics-normal-gait/
// https://doi.org/10.1152/jn.00081.2006
const walk = { contact: .59, flat: .055, roll: .35, reach: .253, heel: -.19, toe: .55, clearance: .96 };
const run = { contact: .385, flat: .03, roll: .285, reach: .145, heel: -.11, toe: .74, clearance: 2.45 };

// Rotate the *ankle* around a fixed point on the sole at landing / push-off.
// These offsets match the shoe mesh in life.js, in the figure's local units.
const ankleRise = pitch => .79 * (Math.cos(pitch) - 1) + (pitch < 0 ? -.78 : 1.96) * Math.sin(pitch);
export function stepPose(phase, side, running, scale, ratio = 1) {
  const g = running ? run : walk;
  const u = wrap(phase / PI + (side < 0 ? .5 : 0) + g.flat);
  const stride = gaitCycle(running) * ratio / (2 * scale);
  let advance = 0, pitch = 0, lift = 0;
  if (u < g.flat) {
    pitch = g.heel * (1 - smooth(u / g.flat));
    lift = ankleRise(pitch);
  } else if (u > g.roll && u <= g.contact) {
    pitch = g.toe * smooth((u - g.roll) / (g.contact - g.roll));
    lift = ankleRise(pitch);
  } else if (u > g.contact) {
    // In world space the shoe starts and ends the swing at zero speed.
    // Ease over the toe, clear the pavement, then reach with the heel.
    const swing = (u - g.contact) / (1 - g.contact);
    advance = smooth(swing);
    pitch = g.toe + (g.heel - g.toe) * advance;
    lift = ankleRise(g.toe) * (1 - advance) + ankleRise(g.heel) * advance
      + g.clearance * Math.sin(PI * swing) ** 2;
  }
  const pivot = pitch < 0 ? -.78 : 1.96;
  const z = stride * (g.reach - u + advance) + pivot * (1 - Math.cos(pitch)) + .79 * Math.sin(pitch);
  return { z, lift, pitch };
}

// A short visual history lets hips turn through a corner instead of snapping
// between waypoints. No animation state in saves, pathfinding or portraits.
const headings = new WeakMap();
function steering(m, angle, time, running) {
  let preview = 0;
  const corner = m.route?.[0], next = m.route?.[1];
  if (corner && next && next.board == null && !next.vehicle) {
    const a = toPixels(m), b = toPixels(corner);
    const distance = Math.hypot(b.x - a.x, b.y - a.y);
    const radius = running ? 27 : 19;
    if (distance < radius) {
      const c = toPixels(next);
      if (Math.hypot(c.x - b.x, c.y - b.y) > .1) {
        const turn = arc(Math.atan2(c.x - b.x, c.y - b.y) - angle);
        preview = clamp(turn, -1.65, 1.65) * smooth(1 - distance / radius);
      }
    }
  }
  // The gaze leads the next change of direction, then the torso follows.
  // https://pubmed.ncbi.nlm.nih.gov/9774163/
  const target = angle + .32 * preview;
  const last = headings.get(m);
  const dt = last && time - last.time;
  let heading = target;
  if (dt >= 0 && dt < .35) {
    const delta = arc(target - last.angle) * (1 - Math.exp(-16 * dt));
    heading = last.angle + clamp(delta, -11 * dt, 11 * dt);
  }
  const look = clamp(arc(angle + .74 * preview - heading), -.86, .86);
  headings.set(m, { time, angle: heading });
  return { heading, look };
}

// Return to rest between brief glances and speech accents. Periods and
// handedness are stable per resident and evaluated on the pausable clock.
function accent(t) {
  const u = wrap(t);
  return u < .38 ? Math.sin(PI * u / .38) ** 2 : 0;
}

// The shoulder and palm are targets. Their midpoint and an outward bend
// perpendicular to the reach give two fixed lengths, including on recovery.
export function elbowPoint(shoulder, palm, side, angry, grip) {
  const dx = palm[0] - shoulder[0], dy = palm[1] - shoulder[1], dz = palm[2] - shoulder[2];
  const length2 = dx * dx + dy * dy + dz * dz;
  // Keep elbows behind a swinging wrist, below a reaching one and wide of
  // the ribs when hands are raised. Remove the component along the reach.
  const nearFace = grip==="phone" || grip==="handkerchief";
  const out = grip==="cuff" ? side*1.4 : nearFace ? side*.84 : side * ((angry ? .64 : .31) + .45 * Math.max(0, dy));
  const down = nearFace ? -2.04 : -Math.max(0, dz) * .28;
  const back = nearFace ? 1.56 : grip==="cuff" ? -1.68 : -Math.max(.28, -dy * .18);
  const along = (dx * out + dy * down + dz * back) / (length2 || 1);
  const x = out - dx * along, y = down - dy * along, z = back - dz * along;
  const bend = Math.sqrt(Math.max(0, 3.22 ** 2 - length2 / 4)) / (Math.hypot(x, y, z) || 1);
  return [
    shoulder[0] + dx / 2 + x * bend,
    shoulder[1] + dy / 2 + y * bend,
    shoulder[2] + dz / 2 + z * bend,
  ];
}

export function bodyPose({ m, phase = 0, time, seed, angle, moving, running,
  seated, prone, ride, chat, mood, pose, style = 0, scale = 1 }) {
  const travel = moving && !ride && !prone && !seated;
  let look = 0;
  if (travel) {
    const turn = steering(m, angle, time, running);
    angle = turn.heading;
    look = turn.look;
  } else {
    headings.delete(m);
    if (!ride && !prone && !seated) {
      if (pose === "dance") return dancePose(style, time, seed, m?.danceChange);
      if (pose === "dj") return djPose(time, seed, scale);
    }
  }

  const cycle = 2 * phase;
  const shift = Math.sin(cycle);
  const swing = Math.cos(cycle + .21);
  const t = time + (seed % 193) * .081;
  const inhale = Math.sin(t * (1.35 + (seed % 9) * .036));
  const still = prone || ride;
  const idle = !travel && !still;
  const glance = idle && !chat && !seated && (pose === "idle" || m.waitingBus)
    ? accent(t / (5.8 + seed % 4)) * Math.sin(.51 * t + seed % 7) : 0;
  const beat = chat && !still ? accent(t * (chat.speaking ? .76 : .48)) : 0;
  const resting = (seed & 1) ? 1 : -1;
  const lean = travel ? (running ? .21 : .38) * shift
    : idle && !seated ? (m.waitingBus ? .42 : .23) * Math.tanh(1.6 * Math.sin(t * .86)) : 0;
  // Drop during load transfer in a walk, and during single support in a run.
  // Slightly flatter at contact keeps the knees bent through both rockers.
  const compression = !travel ? 0 : running
    ? .66 + 1.05 * Math.cos(cycle - .29 * PI) ** 2
    : .29 + .93 * (1 - shift ** 4);
  const breath = still ? 0 : inhale * (travel ? .035 : .09);
  const twist = travel ? (running ? .17 : .115) * swing + .22 * look
    : idle ? .11 * glance + .056 * resting * beat + .02 * inhale : 0;
  const pitch = travel ? (running ? .205 : .054) + .017 * Math.sin(cycle * 2)
    : idle ? (mood === "sad" ? .09 : .017) + .026 * beat - .011 * inhale : 0;
  const headYaw = travel ? .92 * look - .77 * twist : .43 * glance - .4 * twist;
  const headPitch = -.64 * pitch + (idle && mood === "sad" ? .21 : 0)
    + beat * (chat?.speaking ? .115 : .19);
  const nod = -.1 * beat;

  function arm(side) {
    if (travel) {
      // Hands describe arcs, with the elbow ahead of the wrist on recovery.
      const drive = -side * Math.cos(cycle + .08);
      const reach = running ? 3.02 : 2.16 + (seed % 7) * .082;
      return {
        x: (running ? 2.86 : 2.98) - .33 * Math.max(0, drive),
        y: running ? -3.9 + 1.32 * drive + .57 * drive * drive
          : -6.38 + .62 * drive * drive + .19 * drive,
        z: (running ? 1.43 : .33) + reach * drive,
      };
    }
    const voice = chat?.speaking && !still ? (side === resting ? 1 : .33) * (.44 + .56 * beat) : 0;
    const sway = still ? 0 : Math.sin(t * 1.14 + side) * .105;
    return { x: 2.91 + .67 * voice + sway, y: -6.38 + 4.76 * voice, z: .41 + 3.63 * voice - sway };
  }
  return { angle, lean, compression, breath, twist, pitch, headYaw, headPitch, nod, arm };
}
