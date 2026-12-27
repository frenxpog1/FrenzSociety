import { nightAmount, patrolBeam } from "./resident-behavior.js";
import { WORLD, roomSize } from "./spaces.js";
import { STREETS } from "./layout.js";
import { clubOpen } from "./nightlife.js";
import { oval, rounded } from "./paint.js";

// Both views share the same soft rise and fall. Hold the low light through
// the commute and ease it out before noon, independently of the lamps.
export function morningLight(hour) {
  const t = Math.max(0, Math.min(1, (hour - 5.25) / 2.5, (12 - hour) / 3));
  return t * t * (3 - 2 * t);
}

function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(246,222,167,0)");
  oval(ctx, x, y, r, r * 0.72, g);
}
export function drawLighting(ctx, state, buildings, roomResidents = null) {
  const hour = state.hour + (state.hourProgress || 0) / 28000;
  const dawn = morningLight(hour);
  if (dawn) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = dawn;
    const sun = ctx.createLinearGradient(0, WORLD.height, WORLD.width, 0);
    sun.addColorStop(0, "rgba(255,194,104,.15)");
    sun.addColorStop(1, "rgba(255,208,148,.02)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    ctx.restore();
  }
  const night = nightAmount(hour);
  if (!night) return;
  ctx.save();
  const tint = `rgba(29,47,77,${night * 0.43})`;
  const stage = clubOpen(state.hour) && buildings.find(b => b.type === "club");
  if (stage) {
    // Feather the town's blue wash out around the illuminated dance floor.
    const x = stage.x * WORLD.width / 100, y = stage.y * WORLD.height / 100 - 12;
    const wash = ctx.createRadialGradient(x, y, 49, x, y, 105);
    wash.addColorStop(0, "rgba(29,47,77,0)");
    wash.addColorStop(1, tint);
    ctx.fillStyle = wash;
  } else ctx.fillStyle = tint;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = night;
  for (const y of STREETS.horizontal)
    for (let x = 150; x < WORLD.width - 80; x += 270) {
      if (STREETS.vertical.some((v) => Math.abs(x - v) < 130)) continue;
      glow(ctx, x + 8, y - 60, 44, "rgba(244,222,175,.28)");
      oval(ctx, x + 8, y - 61, 4, 2, "#f6e8bd");
    }
  for (const b of buildings) {
    if (["square", "graveyard", "club"].includes(b.type)) continue;
    const [w, h] = roomSize(b),
      x = (b.x * WORLD.width) / 100,
      y = (b.y * WORLD.height) / 100;
    if (roomResidents && b.type === "home") {
      // Match the nightstand in drawRoomDecor and the right window in drawRoom.
      const occupants = roomResidents.get(b.id);
      if (occupants?.some(r => r.atStation && r.person.alive)) {
        const awake = occupants.some(r => r.atStation && r.person.alive && r.pose !== "sleeping");
        ctx.globalAlpha = night * (awake ? 1 : .52);
        glow(ctx, x - 46, y - 26, 13, "rgba(255,181,88,.46)");
        rounded(ctx, x - 53, y - 33, 8, 5, 2, "rgba(255,201,106,.72)");
        ctx.globalAlpha = night;
      }
      glow(ctx, x + w * .31, y - h / 2 - 6.5, 17, "rgba(155,201,242,.24)");
      continue;
    }
    for (const side of [-1, 1]) {
      const xx = x + side * w * 0.31;
      glow(ctx, xx, y - h / 2 + 2, 19, "rgba(248,215,145,.17)");
      oval(ctx, xx, y - h / 2 - 7, 12, 2.5, "#efd6a4");
    }
  }
  for (const p of state.people) {
    const beam=patrolBeam(p,state.motion[p.id],state,buildings);
    if(!beam)continue;
    const {origin,points}=beam;
    const g=ctx.createRadialGradient(origin.x,origin.y,0,origin.x,origin.y,105);
    g.addColorStop(0,'rgba(255,244,198,.7)');
    g.addColorStop(.35,'rgba(250,235,181,.25)');
    g.addColorStop(1,'rgba(250,235,181,0)');
    ctx.beginPath();ctx.moveTo(origin.x,origin.y);
    for(const p of points)ctx.lineTo(p.x,p.y);
    ctx.closePath();ctx.fillStyle=g;ctx.fill();
    oval(ctx,origin.x,origin.y,1.4,1.4,'#fff0c3');
  }
  ctx.restore();
}
