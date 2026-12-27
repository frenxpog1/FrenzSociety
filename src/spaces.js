import { atPier, fishingTarget } from "./fishing.js";
import { clubTarget } from "./nightlife.js";
import { bakeryTarget, havingBread, orderingBread } from "./bakery.js";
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
      club: [172, 124],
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
  // Escorting officers do not occupy or reshuffle the prisoners' places.
  if (building.type === "jail" && person.jailHoursRemaining) return "detainee";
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
export function getLocalTarget(person, building, occupants, gathering) {
  if (building.type === "club") return clubTarget(person);
  const kind = workKind(person, building);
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
  if (kind === "sleeping" && building.type === "home")
    return {
      x: -35 + (index % 2) * 26,
      y: -h / 2 + 24,
      facing: "south",
      pose: "sleeping",
    };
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
    const point = bakeryTarget(person, occupants);
    if (point) return point;
    // Paired standing places around the fountain, clear of the water and benches.
    const guests = occupants.filter(p=>!p.fishing && !['Driving the town bus','On Patrol',orderingBread,havingBread].includes(p.status));
    const slot = Math.max(0,guests.findIndex(p=>p.id===person.id));
    const pairs = [[-11,39],[11,39],[44,-9],[43,13],[-43,13],[-44,-9],[-11,-40],[11,-40]];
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
  if (building.type === "church") {
    const couple = gathering?.subjectIds.indexOf(person.id) ?? -1;
    if (couple !== -1) return {x:couple ? 9 : -9, y:-20, facing:couple ? "west" : "east", pose:"idle"};
    // Keep the runner clear. Fill the two real pews in each row before
    // offering standing room by the windows.
    const invited = gathering?.guestIds.indexOf(person.id) ?? -1;
    const others = occupants.filter(p => !gathering?.guestIds.includes(p.id) && !gathering?.subjectIds.includes(p.id));
    const seat = invited >= 0 ? invited : (gathering?.guestIds.length || 0) + others.indexOf(person);
    if (seat < 12) return {x:[-26,26,-44,44][seat%4], y:-7 + Math.floor(seat/4)*24, facing:"north", pose:"sitting"};
    if (seat < 18) return {x:seat%2 ? 61 : -61, y:-4 + Math.floor((seat-12)/2)*21, facing:"north",pose:"idle"};
    return {x:-45+18*((seat-18)%6), y:65 + Math.floor((seat-18)/6)*13, facing:"north",pose:"idle"};
  }
  if (building.type === "graveyard" && person.status === "Mourning") {
    // The middle west grave is at (-27,-3). Stand in the paths on either
    // side of the slab, with additional mourners along the central walk.
    // Keep the spot behind the next headstone free until the paths fill up.
    const spots = [[-12,-7,"west"],[1,6,"west"],[-39,0,"east"],[-12,7,"west"],
      [-39,-12,"east"],[0,-8,"west"],[-27,12,"north"],[-50,12,"north"],[-12,-21,"west"],
      [1,-22,"west"],[-11,22,"north"],[1,20,"north"],[-9,36,"north"],[4,36,"north"]];
    const [x,y,facing] = spots[gathering?.guestIds.indexOf(person.id) ?? index] || spots[0];
    return {x,y,facing,pose:"idle"};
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
  for (const p of state.people) {
    const g = groups.get(p.locationId) || [];
    g.push(p);
    groups.set(p.locationId, g);
  }
  const result = {};
  for (const b of buildings)
    for (const p of groups.get(b.id) || []) {
      if (atPier(p)) {
        result[p.id] = fishingTarget();
        continue;
      }
      const point = getLocalTarget(p, b, groups.get(b.id), state.gatherings?.find(g => g.placeId === b.id));
      result[p.id] = {
        ...point,
        x: Math.min(98,Math.max(2,b.x + (point.x / WORLD.width) * 100)),
        y: Math.min(98,Math.max(2,b.y + (point.y / WORLD.height) * 100)),
      };
    }
  return result;
}
