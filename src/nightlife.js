import { LINE_SECONDS } from "./dialogue.js";
import { BPM, dancePose } from "./diorama/dance.js";
import { residentSeed } from "./utils.js";

// Footsteps, conversations and music all stop on the same town clock.
export { BPM };
export const CLUB_ID = "moonrise";
export const clubOpen = hour => hour >= 18 && hour < 24;
export const styles = ["Side Step", "Disco Point", "Shuffle", "Overhead Clap"];

// Preserve the original floor & DJ indices in saves. New places come in
// facing pairs around each terrace table, away from the speakers and palms.
export const floorSpots = [
  [-14, 11], [6, 4], [-31, -14], [21, 31],
  [33, -11], [-30, 34], [0, -16], [41, 9], [-42, 5], [7, 36],
];
export const booth = floorSpots.length;
export const loungeSpots = [-1, 1].flatMap(s => [[s*64,17], [s*51,30]]);
const left = booth + 1, right = left + 2;
// Even a quiet night with four residents has a dancer, a DJ and a pair
// sharing the first table. Keep the next pair together as the crowd grows.
const order = [0, left, booth, left+1, 1, 2, 3, right, right+1, 4, 5, 6, 7, 8, 9];
export const doorGuard = { x:-8, y:55, facing:"east" };
export const lineSpots = [[8,55], [24,55], [40,55], [56,55]];
export const lineEntry = { x:66, y:55 };
export const checkSeconds = 7;
const visiting = p => p.alive && p.locationId === CLUB_ID;
export const atLounge = p => visiting(p) && p.doorSeconds == null && p.danceSpot > booth;
const partnerSpot = p => left + ((p.danceSpot - left) ^ 1);
export function loungePartner(p, people) {
  const spot = partnerSpot(p);
  return people.find(other => atLounge(other) && other.danceSpot === spot);
}
export function loungeAngle(p) {
  if (!loungeSpots[p.danceSpot - left]) return 0;
  const [x,y] = loungeSpots[p.danceSpot - left];
  const [u,v] = loungeSpots[partnerSpot(p) - left];
  return Math.atan2(u-x,v-y);
}

// Between journaled conversations, one guest talks and the other listens.
// Each table has its own rhythm. Leave time to lower the glass before replying.
export function loungeBeat(p, time, speaking) {
  const seat = p.danceSpot - left;
  const beat = time / LINE_SECONDS + (seat >= 2 ? .57 : 0);
  speaking ??= Math.floor(beat) % 2 === (seat % 2);
  const phase = beat % 1;
  const sipping = !speaking && (Math.floor(beat / 2) + seat) % 3 !== 2;
  const u = Math.max(0, Math.min(1, (phase - .08) / .77));
  const sip = sipping && u > 0 && u < 1 ? Math.min(1, 1.45 * Math.sin(Math.PI*u) ** 2) : 0;
  return {speaking, sip};
}

export const danceStyle = p => p.danceMove ?? (p.danceSpot ?? 0) % styles.length;
export function changeMove(p, motion, at) {
  if (p?.locationId !== CLUB_ID || p.danceSpot == null || p.danceSpot >= booth || p.doorSeconds != null) return;
  const from = danceStyle(p);
  p.danceMove = (from + 1) % styles.length;
  if (motion) motion.danceChange = Number.isFinite(at)
    ? dancePose.begin(from, p.danceMove, at, residentSeed(p.id), motion.danceChange) : null;
  p.status = "Dancing · " + styles[p.danceMove];
}
export function clubTarget(p) {
  if (p.doorSeconds != null) {
    if (p.lineIndex == null) return {...lineEntry, facing:"west", pose:"queue"};
    const [x,y] = lineSpots[p.lineIndex];
    return {x,y, facing:"west", pose:"queue"};
  }
  if (p.danceSpot === booth) return { x:0, y:-49, facing:"south", pose:"dj" };
  if (p.danceSpot > booth) {
    const [x,y] = loungeSpots[p.danceSpot - left];
    return {x,y, facing:loungeAngle(p) > 0 ? "east" : "west", pose:"lounge"};
  }
  const [x,y] = floorSpots[p.danceSpot] ?? floorSpots[0];
  return { x,y, facing:"south", pose:"dance" };
}

function admit(p) {
  delete p.doorSeconds;
  delete p.lineIndex;
  p.status = p.danceSpot === booth ? "Mixing at Moonrise" :
    atLounge(p) ? "Drinks on the terrace" : "Dancing · " + styles[danceStyle(p)];
}
export function leaveParty(p) {
  delete p.danceSpot;
  delete p.danceMove;
  delete p.partySeconds;
  delete p.lineIndex;
  delete p.doorSeconds;
}

// Reserve a destination up front, but join the actual line in arrival order.
// Practice mode can also start guests already inside or standing at the rope.
export function joinParty(p, people, {queue = false, enRoute = false} = {}) {
  const guests = people.filter(other => other.id !== p.id && visiting(other));
  const waiting = guests.filter(other => other.doorSeconds != null);
  if (queue && waiting.length >= lineSpots.length) return false;
  const taken = new Set(guests.map(other => other.danceSpot));
  const spot = order.find(i => !taken.has(i));
  if (spot === undefined) return false;
  leaveParty(p);
  p.danceSpot = spot;
  p.partySeconds = 0;
  p.locationId = CLUB_ID;
  if (queue) {
    p.doorSeconds = 0;
    if (!enRoute) p.lineIndex = waiting.filter(other => other.lineIndex != null).length;
    p.status = "In line at Moonrise";
  } else admit(p);
  return true;
}

export function checkProgress(people) {
  const first = people.find(p => visiting(p) && p.lineIndex === 0);
  return (first?.doorSeconds || 0) / checkSeconds;
}

function advanceLine(waiting, seconds, arrived) {
  const line = waiting.filter(p => p.lineIndex != null).sort((a,b) => a.lineIndex-b.lineIndex);
  const arrivals = waiting.filter(p => p.lineIndex == null && arrived.has(p.id));
  const first = line[0];
  if (first?.lineIndex === 0 && arrived.has(first.id)) {
    first.doorSeconds += seconds;
    first.status = "Checking in with the guard";
    if (first.doorSeconds >= checkSeconds) admit(line.shift());
  }
  line.push(...arrivals);
  line.forEach((p,i) => { p.lineIndex = i; });
}

// Only time spent at the reserved spot counts toward the one-time mood lift.
// Process the line last so the check-in frame cannot count as dancing.
export const phrase = 16 * 60 / BPM;
export function advanceParty(state, seconds, arrived) {
  if (!clubOpen(state.hour)) return;
  const waiting = [];
  for (const p of state.people) {
    if (!visiting(p)) continue;
    if (p.doorSeconds != null) {
      waiting.push(p);
      continue;
    }
    if (!arrived.has(p.id) || p.danceSpot == null || p.partySeconds >= phrase) continue;
    p.partySeconds = Math.min(phrase, (p.partySeconds || 0) + seconds);
    if (p.partySeconds === phrase) {
      p.happiness = Math.min(100, p.happiness + 12);
      if (!atLounge(p)) p.energy = Math.max(0, p.energy - (p.danceSpot === booth ? 2 : 4));
    }
  }
  if (waiting.length) advanceLine(waiting, seconds, arrived);
}
