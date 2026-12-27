import { marketFrontages } from "./market-plan.js";
import { recordMoment } from "./moments.js";
import { clamp } from "./utils.js";

// The two takeaway windows belong to Town Square. Keep the activity in the
// ordinary saved status so a restored customer cannot pay twice for a roll.
export const orderingBread = "Waiting for pandesal";
export const havingBread = "Pandesal by the fountain";
const price = config => Math.ceil(config.mealCost / 4);
const hasBakery = buildings => marketFrontages(buildings)
  .some(site => site.square.id === "town-square" && site.index === 0);

export function planBakeryVisits(state, buildings, config, opening = false) {
  const { hour } = state;
  if (![8, 9, 12, 16].includes(hour) || !hasBakery(buildings)) return;
  let visitors = 0;
  for (const person of state.people) {
    if (!person.alive || person.isChild || person.sick || person.jailHoursRemaining ||
        person.mealOrder || person.casinoVisit || person.energy < 24 ||
        person.money < config.lowMoneyLine + price(config)) continue;
    // Clerks and servers stop before the morning rush. Cooks come later.
    // Only an actual lunch break or end of shift qualifies in the afternoon.
    const job = person.job;
    const free = person.status === "At home";
    const beforeShift = free && (hour === 8 && [9,10].includes(job?.starts) ||
      hour === 9 && (job?.starts === 11 || opening && job?.starts === 10));
    const lunch = hour === 12 && person.status === "Socializing" &&
      person.locationId === "restaurant" && job?.building !== "restaurant";
    const merienda = hour === 16 && free && (!job || job.ends === hour);
    if (!beforeShift && !lunch && !merienda) continue;
    person.status = orderingBread;
    person.locationId = "town-square";
    if (++visitors === 4) break;
  }
}

const isVisitor = p => p.alive && p.locationId === "town-square" &&
  (p.status === orderingBread || p.status === havingBread);

// Coordinates relative to the square, with two places at each window.
// The customers move up when the previous pair leaves for the fountain.
export function bakeryTarget(person, guests) {
  if (person.status !== orderingBread && person.status !== havingBread) return;
  const visitors = guests.filter(isVisitor);
  const index = visitors.findIndex(p => p.id === person.id);
  const waiting = person.status === orderingBread;
  const slot = waiting && index >= 2 && visitors[index-2].status === havingBread ? index-2 : index;
  const points = waiting
    ? [[-24,-66,"north"],[-65,-66,"north"],[-23,-55,"north"],[-71,-58,"north"]]
    : [[-15,-41,"west"],[-34,-41,"east"],[-44,-14,"south"],[-44,7,"north"]];
  if (!points[slot]) return;
  const [x,y,facing] = points[slot];
  return {x,y,facing,pose:waiting ? "waiting" : "idle", bakery:true};
}

export function advanceBakery(state, buildings, config, seconds, arrived, force) {
  const visitors = state.people.filter(isVisitor);
  // Snapshot the two lines first. A customer at the rear must physically
  // step up on the next frame before the next sale can begin.
  const queue = visitors.filter((p,i) => p.status === orderingBread && arrived.has(p.id) &&
    (force || i < 2 || visitors[i-2].status === havingBread));
  for (const p of queue) {
    const motion = state.motion?.[p.id];
    if (!force) {
      if (!motion) continue;
      motion.bakeryWait = (motion.bakeryWait || 0) + seconds;
      if (motion.bakeryWait < 3) continue;
      delete motion.bakeryWait;
    }
    // A new building can replace the bakery while someone is on the way.
    const cost = price(config);
    if (!hasBakery(buildings) || p.money < cost + config.mealCost) {
      p.status = "Socializing";
      continue;
    }
    p.money -= cost;
    p.hunger = clamp(p.hunger - 10, 0, 100);
    p.happiness = clamp(p.happiness + 3, 0, 100);
    p.status = havingBread;
    if (!state.moments?.some(m => m.day === state.day && m.outcome === "pandesal")) {
      recordMoment(state, {
        kind:"life", outcome:"pandesal", title:"Warm pandesal", personId:p.id, placeId:p.locationId,
        detail:`${p.name} picked up a roll at the bakery for $${cost}.`,
        mood:"happy", line:"Init pa!",
      });
    }
  }
}
