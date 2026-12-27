import { BPM, checkProgress, clubOpen, doorGuard } from "./nightlife.js";
import { drawCharacter } from "./characters.js";
import { gradient, oval, plant, rounded, shadow, stroke } from "./paint.js";

const brass = "#d49c5b", ink = "#112434", velvet = "#105154";
const pink = "#ff8977", mint = "#65fce1", violet = "#bc90ff", gold = "#ffdf96";

function stage(ctx, open, beat) {
  rounded(ctx, -73, -69, 146, 44, 6, gradient(ctx, 0, -69, 0, 44, velvet, ink), brass);
  // Stepped marquee, brass rays and a sun sinking into the river.
  for (let i = 0; i < 3; ++i)
    rounded(ctx, -45 + 4*i, -69 - 3*i, 90 - 8*i, 35 + 3*i, 2, ink, brass, .65);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; ++i)
      stroke(ctx, [[side*9, -65], [side*(34 + i*2), -70 + i*5]], brass, .6);
    rounded(ctx, side*57 - 8, -56, 16, 28, 2, "#17202b", "#52646e");
    for (const [y, r] of [[-49, 4], [-37, 6]]) {
      oval(ctx, side*57, y, r, r, "#594353");
      oval(ctx, side*57, y, r-.6, r-.6, "#090f23");
      oval(ctx, side*57, y, r*.52, r*.52, "#30405b");
      oval(ctx, side*57, y, r*.23, r*.23, brass);
    }
    for (let i = 0; i < 7; i++) {
      const h = open ? 2 + 8 * Math.sin(beat*.91 + i*.47 + side)**2 : 2;
      rounded(ctx, side*(34+i*2.1)-.8, -30-h, 1.6, h, .4, open ? [pink,gold,mint][i%3] : velvet);
    }
  }
  oval(ctx, 0, -72, 12, 12, open ? pink : "#c76349");
  for (let y = -72; y < -60; y += 2.4) stroke(ctx, [[-12,y],[12,y]], ink, .7);
}

// Paint the console lip over the DJ's legs, and behind the first dancers.
export function drawClubDecks(ctx, state) {
  const open = clubOpen(state.hour);
  ctx.save();
  rounded(ctx, -31, -45, 62, 13, 2, ink, open ? mint : brass, .7);
  for (let i = -4; i < 5; ++i)
    stroke(ctx, [[6*i-3,-42],[6*i,-35],[6*i+3,-42]], open ? pink : brass, 1.35);
  // Twin decks and a small bank of mixer faders.
  ctx.translate(0,-15);
  rounded(ctx, -31, -42, 62, 12, 2, "#653d31", brass, .7);
  for (const x of [-13,13]) {
    oval(ctx, x, -35, 6.5, 5, ink);
    oval(ctx, x, -35, 2.5, 2, x < 0 ? pink : mint);
    const angle = open ? (state.activitySeconds || 0) * 3.49 + x : 0;
    oval(ctx, x + 1.5*Math.cos(angle), -35 + 1.2*Math.sin(angle), .44, .4, ink);
    stroke(ctx, [[x+6,-40],[x+4,-36]], gold, .65);
  }
  for (let i = -1; i <= 1; ++i) {
    stroke(ctx, [[i*3,-40],[i*3,-31]], ink, 1);
    stroke(ctx, [[i*3-1,-35+i*2],[i*3+1,-35+i*2]], gold, 1.2);
  }
  ctx.restore();
}

function terrace(ctx, open) {
  for (const side of [-1,1]) {
    const x = side * 74;
    for (const y of [-29,41]) plant(ctx,x,y,1.15);
    // Banquettes and round café tables behind a low brass rail.
    rounded(ctx, x-8, -16, 16, 45, 4, "#8c564f", brass, .75);
    for (const y of [-6,18]) {
      rounded(ctx, x-6, y-8, 12, 16, 3, "#b5675b", "#703938", .5);
      oval(ctx, x-4*side, y+1, 7, 6, "#452d37");
      oval(ctx, x-4*side, y, 7, 6, brass);
      oval(ctx, x-4*side, y, 6.4, 5.4, velvet);
      oval(ctx, x-4*side, y, 1.8, 1.8, open ? gold : brass);
    }
    stroke(ctx, [[side*81,51], [side*81,56], [side*74,56]], brass, 1.4);
    oval(ctx,side*78,56,1.4,1.4,open ? gold : "#8f704b");
  }
  // The floor inlay sits to the left of the entrance.
  rounded(ctx, -74, 49.5, 54, 11, 2, ink, open ? mint : brass, .7);
  ctx.font = "bold 7px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = open ? "#fff5cd" : brass;
  ctx.fillText("M O O N R I S E", -47, 55, 48);
}

const staff = {id:"moonrise-door", alive:true};
// This layer sits in front of the guests' feet, just like the lip of the decks.
export function drawClubEntrance(ctx, state) {
  if (!clubOpen(state.hour)) return;
  drawCharacter(ctx, staff, doorGuard.x, doorGuard.y, {
    pose:"guard", facing:doorGuard.facing, time:state.activitySeconds || 0,
    check:checkProgress(state.people || []),
  });
  for (const x of [2, 33, 64]) {
    if (x < 64) {
      ctx.beginPath();
      ctx.moveTo(x, 52);
      ctx.quadraticCurveTo(x+15.5, 58, x+31, 52);
      ctx.strokeStyle = "#731e39"; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.strokeStyle = "#eb6572"; ctx.lineWidth = .78; ctx.stroke();
    }
    oval(ctx,x,61,2.3,.8,brass);
    stroke(ctx,[[x,52],[x,60.5]],brass,1.24);
    stroke(ctx,[[x-.25,52],[x-.25,60.5]],gold,.44);
    oval(ctx,x,51,1.4,1.4,gold);
    oval(ctx,x-.42,50.45,.49,.49,"#fffadc");
  }
}

function spot(ctx, side, beat) {
  const x = 67*side, y = -57;
  const u = side*(8 + 33*Math.sin(beat*.37 + side)), v = 16 + 17*Math.cos(beat*.51 + side);
  const color = side > 0 ? pink : mint;
  const light = ctx.createLinearGradient(x, y, u, v);
  light.addColorStop(0, color+"bf");
  light.addColorStop(1, color+"12");
  ctx.beginPath();
  ctx.moveTo(x-1.5,y);
  ctx.lineTo(u-14,v);
  ctx.quadraticCurveTo(u,v+11,u+14,v);
  ctx.lineTo(x+1.5,y);
  ctx.fillStyle = light;
  ctx.fill();
  const pool = ctx.createRadialGradient(u,v,0,u,v,21);
  pool.addColorStop(0,color+"af");
  pool.addColorStop(1,color+"00");
  oval(ctx,u,v,21,14,pool);
  oval(ctx,x,y,2.7,2.7,"#fffadf");
}

// The floor and the dancers use exactly the same pausable town clock.
export function drawClub(ctx, state, bass = null) {
  const open = clubOpen(state.hour);
  const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const beat = reduced ? 0 : (state.activitySeconds || 0) * BPM / 60;
  ctx.save();
  shadow(ctx, () => rounded(ctx, -86, -62, 172, 124, 7, "#18323c", brass, 1.3), 8);
  rounded(ctx, -62, -26, 124, 74, 2, ink, open ? mint : brass, .8);
  for (let i=0;i<10;i++) for (let j=0;j<6;j++) {
    const ring = Math.hypot(i-4.5,j-2.5);
    const wave = Math.sin(beat*Math.PI/2 - ring*.95);
    const color = i+j < 6 ? mint : i+j > 9 ? pink : violet;
    ctx.globalAlpha = open ? .38 + .2*wave + (reduced ? 0 : .18*bass) : .72;
    ctx.fillStyle = open ? color : ((i+j)%2 ? "#915750" : "#ba7856");
    ctx.fillRect(-59.6+i*12,-23.6+j*11.66,11.3,11);
  }
  ctx.globalAlpha = 1;
  stage(ctx, open, beat);
  terrace(ctx, open);
  if (open) {
    ctx.globalCompositeOperation = "screen";
    spot(ctx, -1, beat);
    spot(ctx, 1, beat);
  }
  ctx.restore();
}
