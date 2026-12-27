// How people play in the casino. Everyone sits: four at the card tables, six
// on stools at the slot machines. Each player runs a short round on the town
// clock, offset by their seed, so a full room never moves in step.
const mix = (a, b, f) => a + (b - a) * f;
const ease = (t, a, b) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const window = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d));
const hands = (left, right) => ({ left: { at: left }, right: { at: right } });
export const stoolZ = -32.4;

export const dealers = [-34, 34].map((x, i) => ({
  id: "dealer-" + i, name: i ? "Marites" : "Ramon", alive: true, staff: true, gender: i ? "Female" : "Male", role: "resident", seed: i ? 43 : 60, scale: .93,
  skin: i ? "#d59a70" : "#a86e4b", skinShade: i ? "#a96048" : "#7e4534", hair: "#28242a", hairstyle: i ? 3 : 0,
  shirt: "#f4efe2", shirtShade: "#3a1622", trousers: "#23252b", jacket: true, x,
}));

function playingCard(k, x, y, z, turn, face, tilt = -.95) {
  k.box(x, y, z, 1.05, 1.5, .07, "#fbf7ec", turn, tilt);
  k.box(x, y + .02, z + .05, .34, .36, .05, face, turn, tilt, Math.PI / 4);
}
function chip(k, x, y, z, color, n = 1) {
  for (let i = 0; i < n; i++) k.cylinder(x, y + i * .28, z, .62, .62, .24, color, 14);
}

// Lean in for the cards, stack a bet, then wait on folded arms for the turn.
function cards(seed, t, x, z, room) {
  const cycle = 12, u = (t + seed * 1.7) % cycle, round = Math.floor((t + seed * 1.7) / cycle);
  const won = (round * 7 + seed) % 3 === 0;
  const peek = window(u, .3, .9, 3, 3.6), bet = window(u, 3.7, 4.3, 5.2, 5.8), push = ease(u, 4.3, 5);
  const think = window(u, 6, 6.6, 8.6, 9), end = window(u, 9.1, 9.6, 11.2, 11.8), side = Math.sign(room.x - x) || 1;
  // Scoot up to the rail. The chair's own anchor leaves a gap to the table.
  const toTable = Math.abs(x - room.x) < 30 ? Math.sign(x - room.x) : side;
  return {
    x: x + toTable * 2.2, z, sit: true, foot: s => ({ x: .25 * s, z: 3.5 + (s > 0 ? .5 : -.4), lift: -1.5 }),
    pitch: .1 + .1 * peek + .06 * bet - .16 * (won ? end : 0) + .05 * (won ? 0 : end), twist: .05 * Math.sin(t * .7 + seed),
    headPitch: .16 * peek + .1 * bet - (won ? .12 : -.22) * end, headYaw: .22 * think * Math.sin(t * 1.1 + seed),
    lift: 1.5 + (won ? .35 * end * Math.abs(Math.sin(t * 7)) : 0), mood: end > .4 ? won ? "excited" : "sad" : "neutral",
    grips(k, a, h) {
      const rail = h - 1.95, drum = .16 * Math.max(0, Math.sin(t * 9 + seed)) * think;
      let left = [-1.25, rail, 4.7], right = [1.35, rail + drum, 4.8];
      if (peek > .02) {
        // Fan two cards just above the felt.
        left = [-.62, mix(rail, h - 1.1, peek), mix(4.7, 4.15, peek)]; right = [mix(1.35, .75, peek), mix(rail, h - 1.3, peek), mix(4.8, 4.2, peek)];
        if (peek > .5) { playingCard(k, -.35, left[1] + .85, left[2] + .35, .22, "#a02d35", -.55); playingCard(k, .38, left[1] + .9, left[2] + .42, -.16, "#22262c", -.55); }
      } else if (bet > .02) {
        right = [mix(1.35, .9, bet), rail + .55 * bet * (1 - push), mix(4.8, 5.9, bet * push)];
        chip(k, right[0] - .1, rail + .12, right[2] + .75, ["#a02d35", "#2b4c71", "#2f6b4c"][seed % 3], 3);
      } else if (think > .02) left = [mix(-1.25, -.35, think), mix(rail, h + .95, think), mix(4.7, 2.75, think)];
      else if (end > .02) {
        if (won) { const w = .5 * Math.sin(t * 9); left = [mix(-1.25, -3.4 - w, end), mix(rail, h + 4.1, end), mix(4.7, 1.8, end)]; right = [mix(1.35, 3.4 - w, end), mix(rail, h + 4.1, end), mix(4.8, 1.8, end)]; }
        else { left = [mix(-1.25, -.55, end), mix(rail, h + 1.55, end), mix(4.7, 2.45, end)]; right = [mix(1.35, 1.7, end), rail, 4.6]; }
      }
      // A small stack stays by the free hand.
      chip(k, -2.3, rail - .15, 5.6, "#e3b45b", 2 + seed % 4); chip(k, 2.5, rail - .15, 5.5, "#a02d35", 1 + (seed + round) % 4);
      return hands(left, right);
    },
  };
}

// Press the deck, pull the lever, follow the reels, then react.
function machine(seed, t, x, room) {
  const cycle = 7.5, u = (t + seed * 1.31) % cycle, round = Math.floor((t + seed * 1.31) / cycle);
  const won = (round * 5 + seed) % 4 === 0, pull = window(u, .4, 1, 1.5, 2.1), watch = window(u, 2, 2.4, 4.8, 5.2), end = window(u, 5.2, 5.6, 6.8, 7.3);
  return {
    x, z: room.z + stoolZ, sit: true, angle: Math.PI, mood: end > .4 ? won ? "excited" : "nervous" : "neutral",
    foot: s => ({ x: .1 * s, z: 2.7, lift: .75 }),
    pitch: .07 + .05 * watch - (won ? .12 * end : -.06 * end), twist: -.16 * pull, headPitch: -.03 + (won ? -.06 : .24) * end,
    lift: 1.15 + (won ? .4 * end * Math.abs(Math.sin(t * 7)) : 0), sway: .03 * Math.sin(t * 1.3 + seed),
    grips(k, a, h) {
      const tap = .28 * Math.max(0, Math.sin(t * 7 + seed)) * (1 - watch), deck = h - 2.55;
      let left = [-1.2, deck + tap, 5.1], right = [1.2, deck + .1 - tap * .5, 5.1];
      if (pull > .02) right = [mix(1.2, 4.1, pull), mix(deck, h + 1.7 - 2 * ease(u, 1, 1.5), pull), mix(5.1, 4.2, pull)];
      if (watch > .02) { left = [mix(-1.2, -.5, watch), mix(deck, h - 3.6, watch), mix(5.1, 3.2, watch)]; right = [mix(1.2, .5, watch), mix(deck, h - 3.7, watch), mix(5.1, 3.3, watch)]; }
      if (end > .02) {
        if (won) { left = [mix(-1.2, -3.5, end), mix(deck, h + 4.2, end), mix(5.1, 1.6, end)]; right = [mix(1.2, 3.5, end), mix(deck, h + 4.2, end), mix(5.1, 1.6, end)]; }
        else right = [mix(1.2, .9, end), mix(deck, h + 1.9, end), mix(5.1, 2.3, end)];
      }
      return hands(left, right);
    },
  };
}

export function casinoRole(m, room, x, z, t, seed) {
  if (room?.b.type !== "casino") return null;
  const dx = x - room.x, dz = z - room.z;
  if (m.pose === "sitting") return cards(seed, t, x, z, room);
  if (Math.abs(dz + 29) < 2.5 && m.pose === "idle") return machine(seed, t, x, room);
  return null;
}

// A dealer stands behind each table and slides cards out of the shoe.
export function dealerRole(d, room, t) {
  const u = (t + d.seed) % 5.2, side = Math.floor((t + d.seed) / 5.2) % 2 ? 1 : -1;
  const draw = window(u, .2, .7, 1, 1.4), deal = window(u, 1, 1.6, 2.4, 3), sweep = window(u, 3.4, 3.9, 4.4, 5);
  return {
    x: room.x + d.x * 1.17, z: room.z - 27, angle: -.2 * Math.sign(d.x), mood: "happy", lift: 0, pitch: .08 + .06 * deal, headPitch: .13, headYaw: .28 * side * deal, twist: .1 * side * deal,
    grips(k, a, h) {
      const y = h - 3.4, left = [mix(-1.5, -2.4, sweep), y, mix(3.6, 5, sweep)];
      const right = [mix(mix(1.5, 3.1, draw), side * 2.6, deal), y + .3 * deal, mix(mix(3.6, 3.9, draw), 5.4, deal)];
      if (deal > .1 || draw > .6) k.box(right[0], y - .2, right[2] + 1, 1.1, .07, 1.6, "#fbf7ec", side * .3 * deal);
      return hands(left, right);
    },
  };
}
export function stool(k, x, z, color, brass, walnut) {
  k.shade(x, z, 6, 6, .36, 1.7);
  k.cylinder(x, 1.95, z, 3.2, 3.7, .6, brass, 24);
  k.cylinder(x, 4, z, .55, .7, 4.2, brass, 12);
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, b = a + Math.PI / 5; k.beam(x + 2.5 * Math.sin(a), 3.4, z + 2.5 * Math.cos(a), x + 2.5 * Math.sin(b), 3.4, z + 2.5 * Math.cos(b), .34, brass); }
  k.cylinder(x, 6.1, z, 4, 3.4, .5, walnut, 24);
  return [x, 6.8, z, 8, 1.7, 8, color];
}
