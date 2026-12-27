// Both instruments are drawn on a 100-unit dial for any device pixel ratio.
import { oval, stroke } from "../paint.js";
import { WORLD } from "../spaces.js";

const tau = 2 * Math.PI;
const ink = "#203648", paper = "#fff8ee", orange = "#bd4528";

function dial(canvas) {
  const ctx = canvas.getContext("2d");
  const size = canvas.width;
  ctx.setTransform(size / 100, 0, 0, size / 100, size / 2, size / 2);
  ctx.clearRect(-50, -50, 100, 100);
  oval(ctx, 0, 0, 49, 49, ink);
  return ctx;
}

export function drawClock(canvas, time) {
  const ctx = dial(canvas);
  oval(ctx, 0, 0, 44, 44, "#ffdf9a");
  ctx.save();
  for (let i = 0; i < 12; i++) {
    const quarter = i % 3 === 0;
    stroke(ctx, [[0,-37],[0,quarter ? -30 : -35]], ink, quarter ? 4 : 3);
    ctx.rotate(tau / 12);
  }
  ctx.restore();
  for (const [angle,length,width,color] of [[time.shortHand,19,7,ink],[time.longHand,30,5,orange]]) {
    ctx.save();
    ctx.rotate(angle);
    stroke(ctx, [[0,3],[0,-length]], color, width);
    ctx.restore();
  }
  oval(ctx, 0, 0, 5, 5, ink);
}

// The top edge of the inverse-projected viewport gives the direction of
// screen right on the ground. The flat map is already north-up.
export function compassFrame([nw, ne, se]) {
  const dx = ne.x - nw.x, dy = ne.y - nw.y;
  return {
    x: (nw.x + se.x) / 2,
    y: (nw.y + se.y) / 2,
    angle: -Math.atan2(dy, dx),
    span: Math.min(2180, Math.max(615, Math.hypot(dx, dy) * 1.25)),
  };
}

export function drawCompass(canvas, plan, {x, y, angle, span}, tracked) {
  const ctx = dial(canvas);
  const scale = 91 / span;
  ctx.save();
  ctx.rotate(angle);

  ctx.beginPath();
  ctx.arc(0,0,45.5,0,tau);
  ctx.clip();
  ctx.fillStyle = "#b6b785";
  ctx.fillRect(-46,-46,92,92);
  ctx.fillStyle = "#508d92";
  if (x < span / 2) ctx.fillRect(-46,-46,46 - x * scale,92);
  ctx.drawImage(plan, -x * scale, -y * scale, WORLD.width * scale, WORLD.height * scale);
  // Show the actual walker if the camera offsets them for the profile drawer.
  const cx = tracked ? (tracked.x - x) * scale : 0;
  const cy = tracked ? (tracked.y - y) * scale : 0;
  oval(ctx,cx,cy,9,9,paper);
  oval(ctx,cx,cy,6,6,orange);
  ctx.restore();
  const nx = 36 * Math.sin(angle), ny = -36 * Math.cos(angle);
  oval(ctx,nx,ny,12,12,ink);
  ctx.fillStyle = paper;
  ctx.font = "800 16px system-ui";
  ctx.textAlign = "center";
  ctx.fillText("N",nx,ny+5.5);
}
