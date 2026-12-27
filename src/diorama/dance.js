import { createDanceTransition } from "../dance-transition.js";
export const BPM = 112;

const pi = Math.PI;
const positive = x => Math.max(0, x);
const smooth = x => x * x * (3 - 2 * x);

// Both views sample the same eight-count phrase in local rig units. Stationary
// feet have fixed targets relative to the floor, independent of the hip sway.
// The seed changes the lead foot, stance, timing and intensity without drift.
export const dancePose = createDanceTransition(step, BPM);

function step(style, time, seed) {
  const beat = time * BPM / 60 + (seed >>> 8) % 8 + ((seed % 9) - 4) * .014;
  const bounce = .5 + .5 * Math.cos(2 * pi * (beat - .075));
  const step = Math.sin(pi * beat);
  const sway = Math.sin(pi * beat / 2);
  const phrase = Math.cos(pi * beat / 4);
  const energy = .84 + ((seed >>> 12) % 9) * .02;
  const angle = .08 + ((seed >>> 18) % 11 - 5) * .081;
  let lean, compression, twist, pitch, roll, arm, foot;

  if (style === 0) {
    // Step wide, touch the trailing foot beside the lead, then reverse.
    // The arms sweep across the chest and open on the opposite side.
    lean = 1.96 * Math.sin(pi * (beat + .27) / 2);
    compression = .61 + 1.24 * bounce * energy;
    twist = -.38 * sway;
    pitch = .07 + .065 * bounce;
    roll = .12 * sway;
    const sweep = energy * Math.sin(pi * (beat - .16) / 2);
    arm = s => ({
      x: 3.45 - 3.25 * s * sweep,
      y: -2.45 + 1.5 * sweep ** 2 + .83 * phrase,
      z: 3.6 + 1.55 * s * sweep,
    });
    foot = s => {
      const close = positive(-s * sway) ** 2;
      const lift = -s * sway > 0 ? step ** 2 : 0;
      return { x: s * (1.81 - 3.38 * close), z: .68 * close, lift: 1.21 * lift, pitch: .27 * lift };
    };
  } else if (style === 1) {
    // Trade a diagonal point and a low cross-body reach every other beat,
    // changing the pointing hand after each pair of counts.
    const point = Math.cos(pi * beat / 2);
    lean = -1.22 * point;
    compression = .26 + 1.28 * (1 - point ** 2) + .31 * bounce;
    twist = .38 * point;
    pitch = .083 - .14 * point ** 2;
    roll = .17 * point;
    arm = s => {
      const reach = positive(s * point) ** 2;
      const low = (1 - point ** 2) * (.5 + .5 * s * sway);
      return {
        x: 3.19 + 1.95 * reach - 3.3 * low,
        y: -4.52 + 9.12 * reach + 1.48 * low,
        z: 1.18 + .54 * reach + 3.23 * low + 2.3 * reach * (1 - reach),
        point: reach,
      };
    };
    foot = s => {
      const tap = s * point > 0 ? step ** 2 : 0;
      return { x: s * (.91 + .63 * tap), z: 1.12 * tap, lift: .91 * tap, pitch: .33 * tap };
    };
  } else if (style === 2) {
    // A running shuffle. Lift the free knee and tuck its heel back, then
    // kick forward before landing. The opposite elbow drives the next step.
    lean = -.96 * step;
    compression = .41 + 1.47 * bounce * energy;
    twist = -.32 * step;
    pitch = .19 + .085 * bounce;
    roll = .088 * step;
    const pump = Math.sin(pi * (beat + .07));
    arm = s => ({ x: 3.1 + .4 * phrase, y: -2.68 - 2.63 * s * pump, z: 1.46 - 3.54 * s * pump });
    foot = s => {
      const lift = positive(s * step) ** 2;
      return {
        x: s * (.32 + .48 * lift),
        z: lift * (.95 - 5.3 * s * Math.cos(pi * beat)),
        lift: lift * energy * (3.14 + .58 * phrase),
        pitch: lift * (.22 + .8 * s * Math.cos(pi * beat)),
      };
    };
  } else {
    // Open both arms in a V, then meet above the head on the backbeat.
    // The feet rock in place with alternate heel flicks.
    const clap = smooth((.5 - .5 * Math.cos(pi * beat)) ** 2);
    lean = -1.15 * step;
    compression = .26 + 1.97 * energy * bounce * (1 - .8 * clap);
    twist = .28 * sway;
    pitch = .087 * bounce - .12 * clap;
    roll = .138 * step;
    arm = s => ({
      x: 6.56 - 6.09 * clap,
      y: 2.05 + 3.18 * clap + .62 * s * step * (1 - clap),
      z: 1.18 + .91 * clap,
    });
    foot = s => {
      const flick = positive(s * step) ** 2;
      return { x: s * (.78 + .6 * flick), z: -1.68 * flick, lift: 1.75 * flick, pitch: .56 * flick };
    };
  }
  return {
    phase: beat, angle, lean, compression, twist, pitch, roll, arm, foot,
    breath: .09 * phrase,
    headYaw: .21 * phrase - .58 * twist,
    headPitch: -.75 * pitch + .14 * bounce - .07,
    nod: -.12 * bounce,
  };
}

// Work both faders, bringing one hand to an ear cup once per eight counts.
// Invert the torso tilt and scale so different residents can reach the same
// surface at y=12 from the deck at y=1.05, even at the bottom of a bob.
export function djPose(time, seed, scale = 1) {
  const beat = time * BPM / 60;
  const beatNod = Math.sin(2 * pi * (beat - .15));
  const scan = Math.sin(pi * beat / 4);
  const cue = smooth(Math.min(1, positive(Math.cos(pi * beat / 4)) ** 2 * 1.1));
  const hand = seed % 2 ? 1 : -1;
  const lean = .51 * scan, compression = .61 + .44 * beatNod;
  const pitch = .185 + .046 * beatNod - .065 * cue;
  function arm(s) {
    const hold = s === hand ? cue : 0;
    const y = 11.69 / scale - (9.34 - compression);
    const z = (5 + .44 * Math.sin(pi * beat + s)) / scale;
    const height = y * Math.cos(pitch) + z * Math.sin(pitch) - 6.1;
    const reach = z * Math.cos(pitch) - y * Math.sin(pitch);
    const slide = (2.45 + .95 * Math.cos(pi * beat / 2 + s)) / scale - s * lean;
    return {
      x: (1 - hold) * slide + hold * 1.88 + 4.7 * hold * (1 - hold),
      y: (1 - hold) * height + hold * 2.54,
      z: (1 - hold) * reach + hold * .18,
    };
  }
  return {
    angle: 0, lean, compression, pitch, twist: 0, roll: 0, breath: 0,
    headYaw: .37 * scan * (1 - cue), headPitch: .115 + .14 * beatNod - .24 * cue,
    nod: -.11 * beatNod, arm,
    foot: s => ({ x: s * .6, z: s * .45, lift: 0, pitch: 0 }),
  };
}
