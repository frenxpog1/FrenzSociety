import { reactionFor } from '../moments.js';
import { speakerFor } from '../dialogue.js';
import { rounded, stroke } from "../paint.js";
import { buildingBounds, toPixels } from "../layout.js";
import { roomSize } from "../spaces.js";
import { residentActivity } from "../activities.js";

export function drawOverlay(
  ctx,
  {
    buildings,
    landmarks = [],
    state,
    screen,
    width,
    height,
    focused,
    hovered,
    hoveredPerson,
    people,
    labels,
    located,
    frameAt,
    scale,
  },
) {
  const anchors = [];
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  function tag(x, y, str, active = false) {
    ctx.font = "650 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(str).width + 18;
    x = Math.max(w / 2 + 5, Math.min(width - 5 - w / 2, x));
    const bg = active ? "#203648" : "#fff8ee",
      fg = active ? "#fff8ee" : "#203648";
    ctx.shadowColor = "#28251a61";
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    rounded(ctx, x - w / 2, y - 25, w, 25, 6, bg);
    ctx.shadowColor = "transparent";
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 1);
    ctx.lineTo(x, y + 5);
    ctx.lineTo(x + 5, y - 1);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.fillText(str, x, y - 12);
    return { x, y, w };
  }
  const follow = state.motion[state.followId];
  if (follow?.route?.length && !follow.waitingBus && follow.vehicle!=="passenger") {
    const route = [follow, ...follow.route].map((m) => {
      const p = toPixels(m),
        q = screen(p.x, p.y);
      return [q.x, q.y];
    });
    ctx.setLineDash([6, 8]);
    stroke(ctx, route, "#fffddeac", 3);
    ctx.setLineDash([]);
  }
  for (const { p, m, x, z, rideHeight=0 } of people) {
    const spot = screen(x, z, 1);
    const watching = p.id === state.followId || p.id === located;
    if (watching || hoveredPerson === p.id) {
      ctx.beginPath();
      ctx.ellipse(spot.x, spot.y, 8 * scale, 4.8 * scale, 0, 0, 2 * Math.PI);
      ctx.strokeStyle = "#ffb344";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      const head = screen(x, z, 24 + rideHeight);
      if (!speakerFor(state,p.id) && !reactionFor(state,p.id) && !m.waitingBus &&
          (m.vehicle!=='bus' || watching))
        tag(head.x, head.y - 7, watching ? p.name : p.name + " · " + residentActivity(state, p), true);
    }
  }
  for (const c of state.crimeEncounters || []) {
    if (c.phase==='respond' && state.motion[c.officerId] && !reactionFor(state,c.officerId)) {
      const point = toPixels(state.motion[c.officerId]);
      const q = screen(point.x,point.y,25);
      tag(q.x,q.y-12,"Police! Stop!",true);
    }
  }
  if (state.buildMode) {
    const mode = state.buildMode,
      { left: l, right: r, top: t, bottom: b } = buildingBounds(mode, 12);
    const points = [
      [l, t],
      [r, t],
      [r, b],
      [l, b],
      [l, t],
    ].map(([x, z]) => {
      const p = screen(x, z);
      return [p.x, p.y];
    });
    ctx.setLineDash([8, 4]);
    stroke(ctx, points, mode.issue ? "#ac3225" : "#f6ffb7", 3);
    ctx.setLineDash([]);
    ctx.fillStyle = mode.issue ? "#e548324d" : "#b7fd8a22";
    ctx.fill();
  } else if (!state.followId) {
    const tagged = new Set();
    for (const site of landmarks) {
      if (tagged.has(site.id) || site.id!==hovered && (!labels || focused)) continue;
      const q = screen(site.x,site.z+site.d/2+6,2);
      if (q.x < 12 || q.x > width - 12 || q.y < 40 || q.y > height - 16) continue;
      tagged.add(site.id);
      anchors.push({...tag(q.x,q.y,site.name,site.id===hovered),b:site});
    }
    for (const b of buildings) {
      const hot = b.id === hovered;
      if (!hot && (!labels || focused || (b.type === "home" && scale < 1.4))) continue;
      const p = toPixels(b),
        q = screen(p.x, p.y + roomSize(b)[1] / 2 + 23, 2);
      if (q.x < 12 || q.x > width - 12 || q.y < 40 || q.y > height - 16) continue;
      if (!hot && anchors.some((a) => Math.abs(a.x - q.x) < 112 && Math.abs(a.y - q.y) < 34)) continue;
      anchors.push({ ...tag(q.x, q.y, b.name, hot), b });
    }
  }
  ctx.restore();
  return anchors;
}
