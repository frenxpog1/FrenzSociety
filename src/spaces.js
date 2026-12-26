// Shared dimensions and interaction points keep furniture, navigation and poses aligned.
export const WORLD = { width: 2300, height: 1600 };
export function roomSize(building) {
  return (
    {
      home: [120, 88],
      office: [190, 132],
      restaurant: [232, 148],
      school: [164, 110],
      police: [150, 112],
      jail: [142, 110],
      hospital: [164, 118],
      casino: [150, 112],
      church: [144, 110],
      square: [152, 100],
      graveyard: [134, 100],
    }[building.type] || [150, 110]
  );
}
export function deskSlots(building) {
  const [w] = roomSize(building);
  if (building.type === "office")
    return [-w * 0.32, 0, w * 0.32].flatMap((x) =>
      [-12, 42].map((y) => ({ x, y, facing: "north", pose: "typing" })),
    );
  if (building.type === "school")
    return [-48, 0, 48].flatMap((x) =>
      [-7, 32].map((y) => ({ x, y, facing: "north", pose: "studying" })),
    );
  return [
    { x: -35, y: -6, facing: "north", pose: "typing" },
    { x: 28, y: -6, facing: "north", pose: "typing" },
  ];
}
export const cafe = {
  stove: { x: -77, y: -23, facing: "north", pose: "cooking" },
  counter: { x: 57, y: -32, facing: "south", pose: "serving" },
  kitchen: { x: -34, y: -23, facing: "north", pose: "cooking" },
  queue: [
    { x: 62, y: 9 },
    { x: 86, y: 28 },
    { x: 87, y: 54 },
    { x: 60, y: 55 },
  ],
  tables: [
    { x: -75, y: 40 },
    { x: -20, y: 40 },
    { x: 30, y: 40 },
  ],
  seats: [
    { x: -92, y: 40, facing: "east" },
    { x: -58, y: 40, facing: "west" },
    { x: -37, y: 40, facing: "east" },
    { x: -3, y: 40, facing: "west" },
    { x: 13, y: 40, facing: "east" },
    { x: 47, y: 40, facing: "west" },
  ],
};
export function workKind(person, building) {
  if (!person.alive) return "dead";
  if (person.mealOrder) return "meal";
  const status = person.status.toLowerCase();
  if (status === 'working to maintain the square') return 'sweeping';
  if (status === 'resting before the next shift' && building.type === 'home') return 'sleeping';
  if (status.includes("sleep") || status.includes("bed")) return "sleeping";
  if (status.includes("eating")) return "eating";
  if (
    status.includes("talk") ||
    status.includes("social") ||
    status.includes("argu")
  )
    return "talking";
  if (status.includes("school")) return "studying";
  if (status.includes("treatment")) return "resting";
  if (status.includes("work") || status.includes("police station")) {
    if (building.type === "restaurant")
      return person.job?.title.startsWith("Cook") ? "cooking" : "serving";
    return "typing";
  }
  return "idle";
}
export function cafeQueue(occupants) {
  // People already at the counter get positions before customers still travelling.
  return ['queued','walking'].flatMap(stage=>occupants.filter(p=>p.alive && p.mealOrder?.stage===stage));
}
// Bed order belongs to the household, including members who are out at work.
// Reuse these plans in both renderers and in the per-frame movement loop.
const bedPlans = [
  [[-35,-9], 1, 1],
  [[-35,-9], 2, 1],
  [[-48,-28,-8], 2, .8],
  [[-50,-35,-20,-5], 2, .6],
  [[-52,-40,-28,-16,-4], 2, .5],
  [[-53,-43,-33,-23,-13,-3], 2, .4],
].map(([columns, rows, widthScale]) =>
  Array.from({length: columns.length * rows}, (_,index) => ({
    x: columns[index % columns.length], y: index < columns.length ? -20 : 20,
    index, widthScale, compact: rows > 1,
  }))
);
export function homeBedSlots(home) {
  // Bound geometry even when an imported town declares thousands of spaces.
  const pairs = Math.ceil((home.capacity || 2) / 2);
  return bedPlans[Math.min(pairs, bedPlans.length) - 1];
}
export function getLocalTarget(person, building, occupants, household = occupants) {
  const kind = workKind(person, building);
  if (kind === "sleeping" && building.type === "home") {
    const beds = homeBedSlots(building);
    const rank = household.findIndex(p => p.id === person.id);
    const slot = rank < 0 ? occupants.indexOf(person) : rank;
    const {x,y} = beds[Math.max(slot,0) % beds.length];
    return {x,y,facing:"south",pose:"sleeping"};
  }
  const peers = occupants.filter((p) => workKind(p, building) === kind);
  const index = Math.max(
    0,
    peers.findIndex((p) => p.id === person.id),
  );
  const [w, h] = roomSize(building);
  if (kind === "meal") {
    const order = person.mealOrder;
    if (["served", "eating"].includes(order.stage))
      return {
        ...cafe.seats[order.seat],
        pose: order.stage === "eating" ? "eating" : "idle",
      };
    if(['cooking','ready'].includes(order.stage)){
      const waiting=occupants.filter(p=>p.mealOrder&&['cooking','ready'].includes(p.mealOrder.stage));
      const slot=Math.max(0,waiting.findIndex(p=>p.id===person.id));
      return slot<6?{x:-96+slot*24,y:15,facing:'north',pose:'waiting'}:{x:-82+(slot-6)%3*26,y:h/2+28+Math.floor((slot-6)/3)*32,facing:'north',pose:'waiting'};
    }
    const waiting=cafeQueue(occupants);
    const q = Math.max(
      0,
      waiting.findIndex((p) => p.id === person.id),
    );
    return {
      ...(cafe.queue[q] || { x: 87, y: h / 2 + 18 + (q - 4) * 18 }),
      facing: "north",
      pose: "waiting",
    };
  }
  if (building.type === "restaurant" && ['idle', 'talking'].includes(kind)) {
    const guests = occupants.filter(p => ['idle','talking'].includes(workKind(p,building)));
    const slot = Math.max(0,guests.findIndex(p => p.id === person.id));
    return {x:[-82,-56,-30,30,56,82][slot%6], y:h/2+28+Math.floor(slot/6)*32,
      facing:'south',pose:kind};
  }
  if (kind === "typing" || kind === "studying") {
    const slots = deskSlots(building);
    if (index < slots.length) return slots[index];
    return {
      x: w / 2 - 18,
      y: -h / 2 + 34 + (index - slots.length) * 18,
      facing: "west",
      pose: "reading",
    };
  }
  if (kind === "cooking")
    return {
      ...(index % 2 === 0 ? cafe.stove : cafe.kitchen),
      x:
        (index % 2 === 0 ? cafe.stove : cafe.kitchen).x +
        Math.floor(index / 2) * 18,
    };
  if (kind === "serving")
    return { ...cafe.counter, x: cafe.counter.x - index * 22 };
  if(kind==='eating'&&building.type==='restaurant'&&person.job?.building==='restaurant')return {x:-16+index*18,y:-23,facing:'east',pose:'eating'};
  if (kind === "eating" && building.type === "home")
    return {
      x: 25 + (index % 2) * 20,
      y: 23,
      facing: index % 2 ? "west" : "east",
      pose: "eating",
    };
  if (kind === "resting" && building.type === "hospital")
    return {
      x: -49 + (index % 3) * 49,
      y: -17,
      facing: "south",
      pose: "sleeping",
    };
  if (building.type === "square") {
    // Paired standing places around the fountain, clear of the water and benches.
    const guests = occupants.filter(p=>!['Driving the town bus','On Patrol'].includes(p.status));
    const slot = Math.max(0,guests.findIndex(p=>p.id===person.id));
    const pairs = [[-11,39],[11,39],[-43,13],[-44,-9],[44,-9],[43,13],[-11,-40],[11,-40]];
    const [x,y] = pairs[slot%8];
    const ring = 1 + Math.floor(slot/8)*0.26;
    return {x:x*ring,y:y*ring,facing:'south',pose:kind};
  }
  if (building.type === "casino") {
    // Four real chairs at the card tables. The next visitors use the machines.
    const seat = occupants.filter(p=>p.alive).findIndex(p=>p.id===person.id);
    if (seat >= 0 && seat < 4) return {
      x:[-7,7,-61,61][seat], y:-4, facing:['west','east','east','west'][seat], pose:'sitting',
    };
    if (seat >= 4 && seat < 10)
      return {x:[-32,32,-47,47,-62,62][seat-4], y:-29, facing:'north', pose:'idle'};
    return {x:-50+(seat%6)*18,y:27+Math.floor((seat-10)/6)*11,facing:'north',pose:'idle'};
  }
  if (building.type === "jail")
    return {
      x: -42 + (index % 3) * 41,
      y: 8 + Math.floor(index / 3) * 16,
      facing: "south",
      pose: "idle",
    };
  if (building.type === "church")
    return {
      x: -44 + (index % 5) * 22,
      y: -7 + Math.floor(index / 5) * 24,
      facing: "north",
      pose: "sitting",
    };
  if (building.type === "home" && homeBedSlots(building)[0].compact) {
    // Extra beds occupy the former sofa area. Keep awake residents in the aisle.
    return {x: 9 + (index % 3) * 15, y: -8 + Math.floor(index / 3) * 7,
      facing: "south", pose: kind};
  }
  return {
    x: -w * 0.25 + (index % 4) * 18,
    y: h * 0.25 + Math.floor(index / 4) * 17,
    facing: "south",
    pose: kind,
  };
}
export function personTargets(state, buildings) {
  const groups = new Map();
  const households = new Map();
  for (const p of state.people) {
    if (p.alive && p.homeId) {
      const family = households.get(p.homeId) || [];
      family.push(p);
      households.set(p.homeId, family);
    }
    const g = groups.get(p.locationId) || [];
    g.push(p);
    groups.set(p.locationId, g);
  }
  const result = {};
  for (const b of buildings)
    for (const p of groups.get(b.id) || []) {
      const point = getLocalTarget(p, b, groups.get(b.id), households.get(b.id));
      result[p.id] = {
        ...point,
        x: Math.min(98,Math.max(2,b.x + (point.x / WORLD.width) * 100)),
        y: Math.min(98,Math.max(2,b.y + (point.y / WORLD.height) * 100)),
      };
    }
  return result;
}
