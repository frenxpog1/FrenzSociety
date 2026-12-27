// Park Street's furniture is assembled once, in the town's shared mesh pools.
// All heights are measured from street level. Positive z faces the road.
const iron = "#223535", black = "#182427", patina = "#416159",
  brass = "#ba925a", paper = "#f1e1be";

export function swanNeckLamp(k, x, z) {
  // Fluted cast-iron plinth, tapering post and turned ferrules.
  k.shade(x, z, 6, 5, .39, 1.06);
  k.cylinder(x, 1.7, z, 3.1, 3.1, 1.4, black);
  k.cylinder(x, 3.3, z, 1.75, 2.8, 1.8, iron);
  k.cylinder(x, 8.2, z, 1.52, 1.52, 8, black);
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    k.box(x + 1.5 * Math.sin(a), 8, z + 1.5 * Math.cos(a), .24, 7.5, .26, iron, a);
  }
  k.cylinder(x, 30.2, z, .58, 1.02, 36.4, black);
  for (const [y, r] of [[2.5, 2.95], [4.5, 2.1], [11.8, 1.9], [13, 1.45], [39, 1.08], [47.8, .95]]) {
    k.cylinder(x, y, z, r, r, .74, iron);
    k.cylinder(x, y + .4, z, r, r, .15, brass);
  }
  k.ball(x, 48.7, z, .8, .94, .8, iron);
  let p = [x, 46.5, z];
  for (let i = 1; i <= 12; i++) {
    const a = Math.PI * i / 12;
    const q = [x + 4.5 * (1 - Math.cos(a)), 46.5 + 4.5 * Math.sin(a), z];
    k.beam(...p, ...q, .88, black);
    p = q;
  }
  // The scene's point light shares this bulb centre. One emissive core
  // supplies the halo, with smaller crossed facets rounding the lower edge.
  const u = x + 9;
  k.cylinder(u, 46.1, z, .7, 1.2, 1.2, iron);
  k.cylinder(u, 44.9, z, 1.6, 3.8, 2.2, black);
  k.cylinder(u, 43.9, z, 4.05, 4.05, .53, iron);
  k.cylinder(u, 43.64, z, 4.08, 4.08, .18, brass);
  k.glass(u, 43, z, 3.2, 2.4, 3.2, "#fff0ba");
  k.glass(u, 42.93, z, 3.25, 2.45, 3.25, "#fff1be", Math.PI / 4);
  k.glass(u, 41.85, z, 2.7, 1.25, 2.7, "#ffdc97");
  k.halo(u, 42.8, z + 1, 12, "#ffcc78");
  k.poolOfLight(u + 4, z - 5, 78, 48, 1.44, "#ffc56f");
}

function slattedSeat(k, x, z) {
  const oak = ["#c47844", "#b35e30", "#ce8654", "#c67a40"];
  k.shade(x, z + 1, 14, 8, .4, 1.34);
  for (const side of [-1, 1]) {
    const u = x + 7.5 * side;
    k.box(u, 6.7, z, 1.25, .85, 7.3, iron);
    for (const dz of [-2.4, 2.4]) {
      k.beam(u, 1.65, z + dz * 1.24, u, 6.5, z + dz, 1.02, black);
      k.box(u, 1.58, z + dz * 1.24, 1.66, .49, 1.94, iron);
    }
    k.beam(u, 6.5, z - 2.8, u, 14, z - 4, .94, iron);
    // Cast end loops with a worn wood grip above the slats.
    const end = x + 9 * side;
    k.beam(end, 7.8, z + 2.4, end, 10.1, z + 2.4, .48, black);
    k.beam(end, 10.1, z + 2.4, end, 10.9, z + 1.6, .48, black);
    k.box(end, 10.92, z - .53, .56, .52, 4.58, iron);
    k.box(end, 11.24, z - .61, .82, .32, 4.15, "#925532");
    k.ball(end, 10.03, z + 2.6, .17, .17, .13, brass);
  }
  for (let i = 0; i < 4; i++) {
    const v = z - 2.5 + i * 1.78;
    k.box(x, 7.48, v, 19.1, .81, 1.56, oak[i]);
    k.box(x, 7.81, v + .78, 19, .13, .12, "#df9f68");
  }
  for (let i = 0; i < 3; i++) {
    const y = 10.36 + i * 1.75, v = z - 2.61 - i * .28;
    k.box(x, y, v, 19.1, 1.55, .87, oak[(i + 1) % 4], 0, -.15);
    k.box(x, y + .77, v + .29, 19.1, .12, .24, "#d88f57");
    for (let j = 0; j < 4; j++) {
      const u = (i * 7 + j * 5) % 15 - 7, dy = .29 * ((i + j) % 4) - .45;
      k.box(x + u, y + dy, v + .44 - dy * .15, 1.1 + (i + j) % 4, .09, .06,
        j % 2 ? "#af6439" : "#d18b52", 0, -.15, .018 * (j - 2));
    }
    for (const dx of [-7.5, 7.5]) k.ball(x + dx, y, v + .47, .18, .18, .12, brass);
  }
  // A folded paper left on the seat, turned slightly across the grain.
  k.at(x + 4.6, 7.9, z + .45, -.21);
  k.box(0, .05, 0, 4.55, .14, 3.7, "#8d7257");
  k.box(-.08, .17, 0, 4.48, .13, 3.59, "#eee0c4", .04);
  k.box(0, .25, -1.12, 3.97, .05, .53, "#424641");
  k.box(-1.03, .25, .35, 1.75, .05, 1.82, "#707f78");
  for (let i = 0; i < 5; i++)
    k.box(.99, .25, i * .45 - .48, i === 4 ? 1.4 : 1.93, .05, .16, "#98866f");
  k.resetOrigin();
}

function pillarBox(k, x, z) {
  const enamel = "#b3352a", red = "#8c251f", rim = "#d35439";
  k.shade(x, z, 6, 5, .4, 1.34);
  k.cylinder(x, 3.36, z, 3.78, 3.78, 4.12, black, 16);
  k.cylinder(x, 11.94, z, 3.45, 3.45, 13.2, enamel, 16);
  for (const [y, r, h, paint] of [
    [1.7, 3.95, .52, iron], [5.4, 3.9, .59, iron], [6, 3.6, .27, red],
    [17.6, 3.72, .57, red], [18.5, 4.19, .84, enamel], [18.93, 4.2, .15, rim],
  ]) k.cylinder(x, y, z, r, r, h, paint, 16);
  k.ball(x, 18.9, z, 4.06, 1.13, 4.06, enamel);
  k.box(x, 15.74, z + 3.41, 4.2, 1.09, .49, black);
  k.box(x, 16.49, z + 3.66, 4.54, .39, .9, red, 0, .18);
  k.box(x, 12.08, z + 3.32, 3.18, 4.3, .45, red);
  k.box(x, 12.08, z + 3.59, 2.57, 3.64, .17, paper);
  for (let i = 0; i < 4; i++) k.box(x, 13.16 - i * .69, z + 3.7, i % 2 ? 1.34 : 1.98, .16, .1, iron);
  k.ball(x, 8.85, z + 3.44, .39, .39, .2, brass);
}

function noticeBoard(k, x, z) {
  k.box(x, 17.8, z, 10.5, 11.8, .76, black);
  k.box(x, 17.8, z + .44, 9.75, 11.1, .29, "#b6946b");
  k.box(x, 17.8, z + .65, 9.15, 10.54, .21, paper);
  k.box(x, 22.05, z + .81, 8.48, .94, .12, iron);
  // A four-stop loop above the times. The red pin marks the south stop.
  for (const side of [-1, 1]) {
    k.box(x, 18.63 + side * 1.77, z + .84, 6.2, .3, .12, patina);
    k.box(x + side * 2.95, 18.63, z + .84, .3, 3.55, .12, patina);
  }
  for (const [dx, dy] of [[0, 1.77], [2.95, 0], [0, -1.77], [-2.95, 0]]) {
    const r = dy < 0 ? .68 : .48;
    k.ball(x + dx, 18.63 + dy, z + .98, r, r, .15, dy < 0 ? "#bf402b" : iron);
    k.ball(x + dx, 18.63 + dy, z + 1.1, .24, .24, .08, paper);
  }
  for (let i = 0; i < 3; i++) {
    k.box(x, 15.7 - i * .96, z + .83, 8.39, .12, .11, "#9d8876");
    for (let col = 0; col < 4; col++)
      k.box(x - 3.15 + col * 2.1, 15.23 - i * .96, z + .82, 1 + (i + col) % 2 * .5, .21, .08, col ? "#696353" : "#a4533c");
  }
}

function downpipe(k, x, z) {
  // Tucked against the street-facing post, discharging into a slotted grate.
  k.box(x, 27.18, z, 2, 1.04, 1.57, black);
  k.cylinder(x, 15, z, .52, .52, 23.8, patina);
  for (const y of [4.2, 13.4, 24.6]) {
    k.box(x - .76, y, z - .14, 1.66, .43, .65, iron);
    k.cylinder(x, y, z, .67, .67, .72, black);
    k.cylinder(x, y + .33, z, .68, .68, .13, brass);
  }
  k.beam(x, 3.37, z, x, 2.19, z + 1.01, .93, patina);
  k.box(x, 1.34, z + 1.57, 3.8, .11, 2.9, black);
  for (let i = -3; i <= 3; i++)
    k.box(x + i * .5, 1.42, z + 1.57, .23, .09, 2.9, "#616866");
}

export function shelter(k, x, z, noise) {
  // Stone sett courses end flush with the public footpath. The right-hand
  // strip of this same reserved parcel holds the pillar box.
  const paving = ["#b5aa96", "#bfb4a1", "#b3a48f", "#c6b79e", "#bcab93"];
  k.box(x + 4, .58, z, 66, 1.16, 30, "#8e836f");
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 8; i++) {
      k.box(x - 24.875 + i * 8.25, 1.19, z - 11.25 + 7.5 * row, 8.12, .24, 7.38,
        paving[Math.floor(noise(i, row, 9) * 5)]);
    }
  }

  // Tinted panes keep the masonry and the planting behind them visible.
  // A few uneven strips pick up the sky along the edges of the glass.
  k.pane(x,16,z-10,47.5,19.6,"#4b8991");
  for (const dx of [-23.5, -11.5, 1.5, 13.5]) {
    k.pane(x+dx,16,z-9.91,.24,19.3,"#d9f5f3");
    for(let i=0;i<6;i++) {
      const n = noise(dx,i);
      k.pane(x+dx+1.35+i*1.46,24.9-n*2,z-9.88,.09,.6+4*n,"#94bfc6");
    }
  }
  for (const dx of [-7.6,6.2]) {
    k.pane(x+dx,16,z-9.92,1.34,19.7,"#83abae",0,-.29);
    k.pane(x+dx+1.44,16,z-9.92,.26,19.8,"#b4d5d2",0,-.29);
  }
  k.shade(x-7,z-1,29,14,.36,1.33);
  for (const dx of [-24, -12, 1, 13, 24]) {
    k.box(x + dx, 14.8, z - 10, .9, 27.1, 1.06, iron);
    k.box(x + dx, 2.5, z - 10, 1.52, 2.5, 1.54, black);
  }
  k.box(x, 4.3, z - 10.5, 47.8, 3.5, .26, patina);
  for (const h of [2.6, 6.2, 26, 28.4]) k.box(x, h, z - 10, 48.8, .74, 1.2, black);
  for (const side of [-1, 1]) {
    const u = x + 24 * side;
    k.pane(u,17.22,z,19.6,17.5,"#477783",Math.PI/2);
    k.pane(u,17.23,z+4,1.51,17.6,"#a4c4c1",Math.PI/2,.22);
    k.box(u, 14.67, z + 10, 1.2, 26.78, 1.22, iron);
    k.box(u, 14.65, z + 10.65, .89, 26, .1, patina);
    for (const y of [1.65, 2.15, 26.25, 27.46]) k.box(u, y, z + 10, 1.76, .48, 1.75, black);
    for (const y of [4, 12, 20, 25]) k.ball(u, y, z + 10.74, .21, .2, .12, brass);
    k.beam(u, 21, z + 10, u, 27.3, z + 3.6, .63, iron);
    k.beam(u, 22, z + 10, u - side * 5, 26.9, z + 10, .49, iron);
    k.box(u, 8.1, z, .7, .7, 20, iron);
    k.box(u, 27.94, z, .8, 1, 21.3, iron, 0, .075);
  }

  // The folded zinc sheets have raised seams, oxidised run-off and
  // short chips of exposed metal. The pitch drains toward the street.
  const colors = ["#3f6572", "#527680", "#466f79", "#416675", "#486e7a"];
  const tilt = .075, cos = Math.cos(tilt), sin = Math.sin(tilt);
  for (let i = 0; i < 15; i++) {
    const left = x - 27 + i * 3.6;
    k.box(left + 1.8, 28.7, z, 3.61, .57, 22.8, colors[(i * 3) % 5], 0, tilt);
    k.box(left, 29.08, z, .24, .55, 22.85, iron, 0, tilt);
    k.box(left + .12, 29.37, z, .14, .1, 22.84, "#799598", 0, tilt);
    const len = 1.1 + noise(i, z) * 5.4;
    k.box(left + .36, 29.06 - (11.1 - len / 2) * sin, z + (11.1 - len / 2) * cos,
      .24, .1, len, i % 4 ? "#688584" : "#936545", 0, tilt);
    k.ball(left + 1.8, 28.25, z + 10.1, .16, .16, .16, brass);
  }
  for (const dx of [-27, 27]) k.box(x + dx, 28.78, z, .44, 1.09, 22.84, iron, 0, tilt);
  k.box(x, 29.68, z - 11.34, 54.45, .81, .55, "#719096");
  k.box(x, 27.5, z + 11.3, 54.46, 1.1, .89, iron);
  k.box(x, 28.04, z + 11.78, 54.46, .13, .18, "#9b7851");
  downpipe(k, x + 25.56, z + 11.25);
  // The fixture beneath the sign sits at the scene's eaves light.
  for (const side of [-1, 1]) k.box(x + side * 4, 25.23, z + 7, .24, 5.3, .24, black);
  k.box(x, 22.6, z + 7, 10.8, .63, 2.15, iron);
  k.glass(x, 21.96, z + 7, 9.98, .81, 1.66, "#f0d59b");
  k.halo(x, 21.68, z + 7.6, 9, "#ffd594");
  k.box(x, 26.76, z + 11.73, 22.3, 4.09, .84, black);
  k.sign(x, 26.76, z + 12.2, 21.8, 3.9, "PARK STREET", "#203c3a", paper, 0, true);
  // Lower the timetable below the eaves for a clear view from the kerb.
  k.at(x + 18.36, -1.4, z - 9.2, 0, .86);
  noticeBoard(k, 0, 0);
  k.resetOrigin();
  slattedSeat(k, x - 12.15, z - 4.6);
  pillarBox(k, x + 32.45, z + 9.5);
  // Fallen willow leaves collect against the feet and at the drain.
  const leaf = ["#c18643", "#9b6534", "#958335", "#8b532d"];
  for (const [dx, dz] of [[-22, 6], [-6, -.2], [24, 13.1]]) {
    for (let i = 0; i < 8; i++) {
      const angle = 6.28 * noise(i, dx), reach = .52 * i;
      const u = x + dx + Math.cos(angle) * reach, v = z + dz + Math.sin(angle) * reach * .46;
      k.box(u, 1.4 + i * .013, v, .43, .08, 1.49, leaf[i % 4], angle, .08, -.2);
    }
  }
}
