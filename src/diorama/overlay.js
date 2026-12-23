import { reactionFor } from '../moments.js';
import { speakerFor } from '../dialogue.js';
import { rounded, oval, stroke } from "../paint.js";
import { buildingBounds, toPixels } from "../layout.js";
import { roomSize } from "../spaces.js";
import { residentActivity } from "../activities.js";
import { patrolBeam } from "../resident-behavior.js";
import { shotPulse } from "../crime-art.js";

export function drawOverlay(
  ctx,
  {
    buildings,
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
    const w = ctx.measureText(str).width + 23;
    x = Math.max(w / 2 + 5, Math.min(width - 5 - w / 2, x));
    const bg = active ? "#203e3a" : "#fffbeb",
      fg = active ? "#fffdf5" : "#243f3c";
    ctx.shadowColor = "#28251a61";
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    rounded(ctx, x - w / 2, y - 25, w, 25, 11, bg);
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
    const beam = patrolBeam(p, m, state, buildings);
    if (beam) {
      const g = ctx.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, scale * 100);
      g.addColorStop(0, "#fff2b68b");
      g.addColorStop(1, "#fff5cc00");
      ctx.beginPath();
      ctx.moveTo(spot.x, spot.y);
      for (const pt of beam.points) {
        const end = screen(pt.x, pt.y);
        ctx.lineTo(end.x, end.y);
      }
      ctx.fillStyle = g;
      ctx.fill();
    }
    const watching = p.id === state.followId || p.id === located;
    if (watching || hoveredPerson === p.id) {
      ctx.beginPath();
      ctx.ellipse(spot.x, spot.y, 8 * scale, 4.8 * scale, 0, 0, 2 * Math.PI);
      ctx.strokeStyle = "#fff1b4";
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
    if (shotPulse(c) && state.motion[c.shotBy] && state.motion[c.shotTarget]) {
      const [a, b] = [c.shotBy, c.shotTarget].map((id) => {
        const p = toPixels(state.motion[id]);
        return screen(p.x, p.y, 13);
      });
      stroke(
        ctx,
        [
          [a.x, a.y],
          [b.x, b.y],
        ],
        "#ffe0a3",
        2,
      );
      oval(ctx, a.x, a.y, 5, 5, "#fff1a0");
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
