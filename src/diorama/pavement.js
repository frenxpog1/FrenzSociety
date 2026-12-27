// All marks are baked once at startup. Coordinates follow the road, with
// one texture repeat across its width, so the wheel tracks turn with it.
function fissure(ctx, random, x, y, bearing, length, width) {
  const pieces = Math.ceil(length / 4);
  let fork;
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let i = 1; i <= pieces; i++) {
    const angle = bearing + (random() - .5) * 1.7;
    x += Math.cos(angle) * length / pieces;
    y += Math.sin(angle) * length / pieces;
    ctx.lineTo(x, y);
    if (i === Math.ceil(.6 * pieces)) fork = [x,y];
  }
  ctx.strokeStyle = "#1b222678";
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.translate(0, width);
  ctx.strokeStyle = "#ffedcd2d";
  ctx.lineWidth = width * .6;
  ctx.stroke();
  ctx.translate(0, -width);
  if (length > 28) fissure(ctx, random, ...fork, bearing + 1.25, length * .4, width * .65);
}

export function asphalt(ctx, random, w, h) {
  // Four burnished tyre tracks with darker strips between them. The specks
  // of flint sit below this glaze and disappear into the wet gutter.
  for (let i = 0; i < 5400; i++) {
    const x = random() * w, y = random() * h;
    ctx.fillStyle = i % 3 ? "#161d2780" : "#efe0c540";
    ctx.fillRect(x, y, .65 + random() * 1.55, .65 + random() * 1.25);
  }
  const wear = ctx.createLinearGradient(0, 0, 0, h);
  for (const edge of [0,1]) {
    const stop = (pos, color) => wear.addColorStop(Math.abs(edge - pos), color);
    stop(0, "#17171ab8");
    stop(.055, "#20202030");
    stop(.145, "#dcd8d012");
    stop(.26, "#1213141d");
    stop(.365, "#d8d4cc12");
    stop(.45, "#20202212");
  }
  ctx.fillStyle = wear;
  ctx.fillRect(0, 0, w, h);
  // Trenches dug for pipes and filled with newer, darker asphalt. The edges
  // are sealed with a bead of tar.
  for (const [x, y, u, v] of [[.08,.13,.19,.2], [.58,.57,.1,.29]]) {
    ctx.fillStyle = "#1d1d1f3c";
    ctx.fillRect(x * w, y * h, u * w, v * h);
    ctx.strokeStyle = "#0f0f1078";
    ctx.lineWidth = 2.2;
    ctx.strokeRect(x * w, y * h, u * w, v * h);
  }
  for (let i = 0; i < 9; i++) {
    fissure(ctx, random, 60 + random()*(w-120), 55 + random()*(h-110),
      .4 + random() * 2, 18 + random() * 42, 1 + random());
  }
}

// The outer 1/8th on either side is cut from shorter kerbstones. The top
// course is also sampled on the raised lip above the face of the kerb.
export function paving(ctx, random, w, h) {
  const tints = ["#84422622","#f7dab620","#efcba40a","#402d271e","#8d65451f","#28435319"];
  let y = 0;
  for (const row of [1,2,2,2,1]) {
    const kerb = row === 1, depth = h * row / 8;
    const width = w / (kerb ? 16 : 10);
    const offset = y === h * 3/8 ? width / 2 : 0;
    // Repeat the same end slab on both halves of the staggered row.
    for (let i = 0; i < Math.round(w / width); i++) {
      const x = i * width - offset;
      const tint = tints[Math.floor(random()*tints.length)];
      const corner = 1.25 + random() * 2.1;
      ctx.beginPath();
      for (let u = x; u < w; u += w) {
        ctx.moveTo(u + 1, y + corner);
        ctx.lineTo(u + corner, y + 1);
        ctx.lineTo(u + width - 1, y + 1);
        ctx.lineTo(u + width - 1, y + depth - corner);
        ctx.lineTo(u + width - corner, y + depth - 1);
        ctx.lineTo(u + 1, y + depth - 1);
        ctx.closePath();
      }
      ctx.fillStyle = tint;
      ctx.fill();
      ctx.lineWidth = 1.9;
      ctx.strokeStyle = kerb ? "#271f20a0" : "#392e2b88";
      ctx.stroke();
      for (let u = x; u < w; u += w) {
        ctx.fillStyle = kerb ? "#fff0cb5e" : "#ffecc542";
        ctx.fillRect(u + corner, y + 2, width - corner - 3, 1.25);
        ctx.fillRect(u + 2, y + corner, 1, depth - corner - 3);
        ctx.fillStyle = "#48302330";
        ctx.fillRect(u + 2, y + depth - 4, width - corner - 3, 2);
      }
      if (!kerb && x > 0 && random() < .17)
        fissure(ctx, random, x + 1, y + depth * .45, random() - .5, 37, 1.4);
    }
    y += depth;
  }
  for (let i = 0; i < 1100; i++) {
    ctx.fillStyle = i % 2 ? "#342a273b" : "#fff6dc40";
    ctx.fillRect(random()*w, random()*h, 1 + random()*2.1, .8 + random());
  }
}

// Worn thermoplastic paint. Cutouts expose the actual road below, so grain,
// tyre tracks and reflections continue through a chip in a crossing stripe.
export function weatherPaint(ctx, random, w, h) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 1200; i++) {
    const x = random() * w, y = random() * h;
    const flake = random() ** 3;
    ctx.fillStyle = flake > .68 ? "#000d" : "#0005";
    ctx.fillRect(x, y, 1 + flake * 4, .8 + random() * 2.4);
  }
  for (let x = 0; x < w; x += 3) {
    ctx.fillStyle = "#000";
    ctx.fillRect(x, 0, 3, 1 + random() ** 2 * 6);
    ctx.fillRect(x, h, 3, -1 - random() ** 2 * 6);
  }
  ctx.restore();
  for (let i = 0; i < 5; i++)
    fissure(ctx, random, 40 + random() * (w - 80), 5, 1.1 + random(), 30 + random() * 64, 2.2);
}
