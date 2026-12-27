// What a wedding looks like, minute by minute. The simulation only stores how
// long the couple have been together at the altar. Everything here is read
// from that clock, so it pauses, saves and replays with the town.
//
//   0 step together   1 vows, hands joined   5.2 lean in   6 kiss
//   8 turn to the pews, and everyone gets up to cheer until it ends
import { LatheGeometry, Vector2 } from "../vendor/three.module.min.js";
import { cushion } from "./furnishings.js";
import { flowers } from "./rituals.js";

const sides = [-1, 1], TAU = Math.PI * 2;
const alb = "#f6f1e4", vestment = "#fbf4df", gold = "#d9a441", bright = "#efc766", leather = "#6d2a26";
const mix = (a, b, f) => a + (b - a) * f;
const ease = (t, a, b) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };

export const priest = {
  id: "parish-priest", name: "Father Ben", alive: true, gender: "Male", role: "resident", seed: 90, scale: .93,
  skin: "#b87f5a", skinShade: "#8f5a40", hair: "#8d8782", hairstyle: 0, glasses: true,
  shirt: alb, shirtShade: alb, trousers: alb, jacket: true,
};

export function weddingAt(state, placeId) {
  return state.gatherings?.find(g => g.kind === "wedding" && g.placeId === placeId);
}

const hands = (left, right) => ({ left: { at: left }, right: { at: right } });

// The couple close the gap, kiss, then turn to their guests hand in hand.
function couple(first, e, t, room) {
  const s = first ? -1 : 1, kiss = ease(e, 5.2, 6) * (1 - ease(e, 7.7, 8.3)), open = ease(e, 8, 8.8);
  const gap = mix(mix(mix(9, 4.9, ease(e, 0, 1.1)), 2.75, ease(e, 5.2, 6)), 3.4, open);
  const facing = first ? Math.PI / 2 : -Math.PI / 2;
  return {
    x: room.x + s * gap, z: room.z - 20 + 1.5 * open, angle: facing * (1 - open), mood: open > .5 ? "excited" : "happy",
    pitch: .13 * kiss, headPitch: (first ? .06 : -.1) * kiss, headRoll: s * .16 * kiss, closed: kiss > .6,
    lift: open > .9 ? .75 * Math.abs(Math.sin(t * 5.2)) : 0,
    grips(k, a, h) {
      if (open > .4) {
        // Inner hands meet high in the middle. The outer hands wave.
        const wave = .7 * Math.sin(t * 7 + s), inner = [-s * 3.3, h + 3.1, 1.3], outer = [s * (4.1 + wave), h + 3.7, 1.2];
        if (a.dress) flowers(k, outer[0], outer[1] + 1.6, outer[2], 11);
        return first ? hands(outer, inner) : hands(inner, outer);
      }
      if (kiss > .05) return a.dress
        ? hands([-1.7, mix(h - 2.6, h + .1, kiss), 4.1], [1.7, mix(h - 2.6, h + .1, kiss), 4.1])
        : hands([-2, mix(h - 2.6, h - 4.7, kiss), 3.9], [2, mix(h - 2.6, h - 4.7, kiss), 3.9]);
      const near = ease(e, .4, 1.3), y = h - 3 + .05 * Math.sin(t * 2);
      if (near < .3 && a.dress) flowers(k, 0, h - 2, 2.8, 11);
      return hands([-.75, y, mix(2.8, 4.9, near)], [.75, y, mix(2.8, 4.9, near)]);
    },
  };
}

// Guests listen, clap for the kiss, then jump up in the pews.
function guest(seed, e, t, x, z, seated) {
  const start = 7.9 + (seed % 7) * .11, rise = ease(e, start, start + .55), late = seed * .37;
  return {
    x, z: seated ? z - 6.6 * rise : z, stand: rise > .02, rise, mood: e > 6 ? "excited" : "happy",
    lift: rise > .95 ? (.55 + (seed % 4) * .22) * Math.abs(Math.sin(t * (4.6 + seed % 3 * .4) + late)) : 0,
    twist: rise > .9 ? .12 * Math.sin(t * 3.1 + late) : 0,
    grips(k, a, h) {
      if (rise > .5) {
        if (seed % 3 === 0) { const c = .4 + 1.5 * Math.sin(t * 6.4 + late) ** 2; return hands([-c, h + 5, 2.3], [c, h + 4.9, 2.3]); }
        // Arms up, scattering petals for the first few seconds.
        const w = .8 * Math.sin(t * 6 + late);
        return hands([-4 - .6 * w, h + 4.9 + .3 * w, 1.5], [4 - .6 * w, h + 4.9 - .3 * w, 1.5]);
      }
      if (e > 6) { const c = .38 + 1.5 * Math.sin(5.85 * t + late) ** 2; return hands([-c, h - 1.3, 3.8], [c, h - 1.5, 3.8]); }
      return seated ? hands([-.55, h - 4.6, 3.5], [.5, h - 4.4, 3.7]) : hands([-.5, h - 4.4, 2.3], [.45, h - 4.2, 2.5]);
    },
  };
}

// Null when this resident has no part in a ceremony that is under way.
export function weddingRole(state, p, m, room, x, z, t, seed) {
  if (room?.b.type !== "church") return null;
  const g = weddingAt(state, room.b.id);
  if (g?.phase !== "ceremony") return null;
  const place = g.subjectIds.indexOf(p.id);
  if (place >= 0) return couple(place === 0, g.elapsed, t, room);
  if (g.guestIds.includes(p.id)) return guest(seed, g.elapsed, t, x, z, m.pose === "sitting");
  return null;
}

export function priestRole(state, room, t) {
  const g = weddingAt(state, room.b.id), e = g?.phase === "ceremony" ? g.elapsed : -1;
  // Reads from the ambo on quiet days, and waits at the altar for a wedding.
  const party = ease(e, 8, 8.6), blessing = ease(e, 1.2, 2) * (1 - ease(e, 5, 5.6));
  return {
    x: room.x + (g ? 0 : -32), z: room.z - (g ? 30.6 : 38.8), floor: 5.15, angle: 0, mood: party > .5 ? "excited" : e > 5.5 ? "happy" : null,
    headPitch: g ? .07 : .22 + .05 * Math.sin(t * .8), lift: 0,
    grips(k, a, h) {
      if (party > .5) { const c = .4 + 1.4 * Math.sin(t * 5.4) ** 2; return hands([-c, h - .6, 3.7], [c, h - .8, 3.7]); }
      if (e > 5.6) return hands([-.35, h - 2.9, 3.1], [.35, h - 2.9, 3.1]);
      if (!g) { const turn = Math.max(0, Math.sin(t * .5)) ** 12; return hands([-1.7, h - 3.9, 3.7], [1.7 - 2.4 * turn, h - 3.9 + 1.1 * turn, 3.7]); }
      // An open book in the left hand, the right raised over the couple.
      const at = [-.9, h - 3.3, 3.4];
      k.model(cushion, at[0], at[1] + .5, at[2] + .3, 3.1, .5, 2.3, leather, 0, .5);
      for (const s of sides) k.model(cushion, at[0] + s * .72, at[1] + .78, at[2] + .2, 1.45, .42, 2, "#fffbee", 0, .5, s * .12);
      return hands(at, [mix(1.2, 2.5, blessing), mix(h - 3.2, h + 2.3 + .35 * Math.sin(t * 1.9), blessing), mix(3.2, 3, blessing)]);
    },
  };
}

const lathe = (points, n = 28) => new LatheGeometry(points.map(p => new Vector2(...p)), n);
const chasuble = lathe([[3.45, -3.5], [3.5, -3.3], [3.3, -.6], [3, 2.2], [2.72, 4.6], [2.45, 5.75], [1.7, 6.35], [.82, 6.62], [.7, 6.6]]);
const cassock = lathe([[2.95, -8.65], [2.98, -8.4], [2.5, -4.5], [2.05, -.5], [1.9, .6]]);
const rim = (y, side) => { const p = [[3.45, -3.4], [3.3, -.6], [3, 2.2], [2.72, 4.6], [2.45, 5.6]]; let i = 1; while (i < p.length - 1 && y > p[i][1]) i++; const [a, b] = [p[i - 1], p[i]]; return side * .72 * mix(a[0], b[0], (y - a[1]) / (b[1] - a[1])); };

export function vestments(k, close) {
  k.model(cassock, 0, 0, 0, 1, 1, .8, alb);
  k.model(chasuble, 0, 0, 0, 1, 1, .72, vestment);
  // Gold orphreys run front and back, with a cross on the breast.
  for (const s of sides) for (let i = 0; i < 6; i++) {
    const a = -3.3 + i * 1.45, b = Math.min(5.5, a + 1.45);
    k.beam(0, a, rim(a, s) + s * .02, 0, b, rim(b, s) + s * .02, .72, gold);
    k.beam(0, a, rim(a, s) + s * .16, 0, b, rim(b, s) + s * .16, .32, bright);
  }
  k.beam(-1.1, 3.1, rim(3.1, 1) - .06, 1.1, 3.1, rim(3.1, 1) - .06, .6, gold);
  for (const s of sides) k.box(s * .85, -4.6, 2.35, .62, 2.6, .2, gold, 0, .05);
  if (close) for (let i = 0; i < 20; i++) { const a = i * TAU / 20; k.model(cushion, Math.sin(a) * 3.46, -3.35, Math.cos(a) * 2.5, .5, .32, .5, gold); }
}

// Petals and paper: a first burst from the pews, then a slow shower.
const paper = ["#fff8ea", "#f3b9b2", "#f0c65f", "#fbe3da", "#e88f86", "#fff8ea", "#a9cbb4"];
export function celebration(k, room, e) {
  if (e < 8) return;
  k.at(room.x, 0, room.z);
  for (let i = 0; i < 260; i++) {
    const r = n => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
    let x, y, z, spin;
    const burst = i < 110, begin = burst ? 8.05 + r(1) * .9 : 8.6 + r(1) * 9, age = e - begin;
    if (age < 0) continue;
    if (burst) {
      const s = i % 2 ? 1 : -1, drag = (1 - Math.exp(-2.4 * age)) / 2.4;
      x = s * (18 + r(2) * 34) - s * (26 + r(3) * 34) * drag;
      z = -13 + (i % 3) * 24 - (10 + r(4) * 34) * drag;
      y = 19 + (46 + r(5) * 26) * drag - 6.4 * age;
    } else {
      x = (r(2) - .5) * 62; z = -34 + r(3) * 76; y = 46 - (7.2 + r(5) * 2.6) * age;
    }
    const floor = Math.abs(x) < 12.4 ? 2.12 : z < -29 ? 5.2 : z < -24.6 ? 3.55 : 1.86;
    const air = y > floor;
    if (air) { x += Math.sin(age * 3 + i) * 1.3; z += Math.cos(age * 2.3 + i) * 1.1; spin = age * (3 + r(6) * 4); } else spin = 0;
    const size = .74 + r(7) * .55;
    k.model(cushion, x, Math.max(floor, y), z, 1.5 * size, .16, 1.05 * size, paper[i % paper.length], i * 1.7 + spin * .4, air ? spin : 0, air ? .6 * Math.sin(spin) : 0);
  }
}
