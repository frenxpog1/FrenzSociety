import { WORLD, roomSize } from "../spaces.js";
import { STREETS, toPixels } from "../layout.js";

export function miniMap(jump, reset) {
  const button = document.querySelector("#miniMap"),
    tile = button?.querySelector("canvas");
  if (!tile) return;
  const ctx = tile.getContext("2d");
  const { width: w, height: h } = WORLD;
  button.addEventListener("click", (e) => {
    if (!e.detail) {
      reset();
      return;
    }
    const b = tile.getBoundingClientRect();
    jump(((e.clientX - b.left) * w) / b.width, ((e.clientY - b.top) * h) / b.height);
  });
  let last = "";
  return (buildings, footprint, tracked) => {
    const key = [
      ...footprint.flatMap((p) => [Math.round(p.x), Math.round(p.y)]),
      ...buildings.map((b) => b.id + b.x + b.y),
      tracked?.x,
      tracked?.y,
    ].join(":");
    if (last === key || !tile.clientWidth) return;
    last = key;
    ctx.setTransform(tile.width / w, 0, 0, tile.height / h, 0, 0);
    ctx.fillStyle = "#93b879";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#6aa566";
    for (let i = 1; i < 300; i++) {
      const x = (i * 473) % w,
        z = (i * 32123) % h;
      if (x > 300 && x < w - 430 && z > 120 && z < h - 290) continue;
      ctx.beginPath();
      ctx.arc(x, z, 22 + ((i * 43) % 63), 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.fillStyle = "#6bb8ca";
    ctx.fillRect(0, 0, 113, h);
    ctx.fillStyle = "#f5e7bc";
    for (const y of STREETS.horizontal) ctx.fillRect(0, y - 28, w, 56);
    for (const x of STREETS.vertical) ctx.fillRect(x - 28, 0, 56, h);
    for (const b of buildings) {
      const [a, d] = roomSize(b),
        p = toPixels(b);
      ctx.fillStyle = "#4b5c4d";
      ctx.fillRect(p.x - a / 2 - 5, p.y - d / 2 - 4, a + 10, d + 18);
      ctx.fillStyle = b.type === "home" ? "#e3824e" : b.type === "square" ? "#f9d775" : "#527881";
      ctx.fillRect(p.x - a / 2, p.y - d / 2, a, d);
    }
    ctx.beginPath();
    footprint.forEach(({ x, y }, i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = "#fffdeb28";
    ctx.fill();
    ctx.strokeStyle = "#32493c98";
    ctx.lineWidth = 44;
    ctx.stroke();
    ctx.strokeStyle = "#fffdf0";
    ctx.lineWidth = 23;
    ctx.stroke();
    if (tracked) {
      ctx.fillStyle = "#ffbf5d";
      ctx.beginPath();
      ctx.arc(tracked.x, tracked.y, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  };
}
