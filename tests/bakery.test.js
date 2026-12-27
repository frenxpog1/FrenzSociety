import test from "node:test";
import assert from "node:assert/strict";
import { buildings, gameConfig, jobs } from "../src/constants.js";
import { createPeople } from "../src/people.js";
import { personTargets } from "../src/spaces.js";
import { toPixels, toPercent } from "../src/layout.js";
import { updatePerson } from "../src/simulation.js";
import { planBakeryVisits, havingBread, orderingBread } from "../src/bakery.js";
import { advanceActivities, residentActivity } from "../src/activities.js";
import { advanceMovement, hasArrived } from "../src/movement.js";
import { createSnapshot, decodeSnapshot } from "../src/persistence.js";

function morning(hour = 9) {
  const state = { people:createPeople(15), day:2, hour, running:true, motion:{}, speed:1,
    deathAge:82, populationSize:15, townTreasury:0, casinoBankroll:5000, resumeDelay:0,
    relationships:{}, moments:[] };
  for (const p of state.people)
    Object.assign(p, {money:180, hunger:38, happiness:75, energy:85});
  if (hour !== 9) place(state);
  planBakeryVisits(state, buildings, gameConfig, hour === 9);
  if (hour === 9) place(state);
  return state;
}
function place(state) {
  const targets = personTargets(state, buildings);
  for (const p of state.people) {
    const t = targets[p.id];
    state.motion[p.id] = {...t, locationId:p.locationId, finalX:t.x, finalY:t.y, route:[]};
  }
}
function walk(state, ticks) {
  for (let i=0; i<ticks; i++) {
    const arrived = advanceMovement(state, personTargets(state, buildings), 100);
    advanceActivities(state, .1, arrived);
  }
}
const queue = s => s.people.filter(p => p.status === orderingBread);

test("two bakery lines advance from real counters to paired places beside the fountain", () => {
  const s = morning(), visitors = queue(s);
  assert.equal(visitors.length, 4);
  assert.deepEqual(visitors.map(p => {
    const {x,y} = toPixels(s.motion[p.id]);
    return [Math.round(x), Math.round(y)];
  }), [[1056,584],[1015,584],[1057,595],[1009,592]]);
  s.running = false;
  walk(s, 40);
  assert.ok(visitors.every(p => p.money === 180));
  s.running = true;
  walk(s, 31);
  assert.deepEqual(queue(s), visitors.slice(2));
  assert.ok(visitors.slice(2).every(p => p.money === 180 && !hasArrived(s,p)));
  walk(s, 50);
  for (const p of visitors) {
    assert.equal(p.status, havingBread);
    assert.ok(hasArrived(s,p));
    assert.equal(p.money, 178);
    assert.equal(p.hunger, 28);
    assert.equal(p.happiness, 78);
  }
  assert.equal(s.moments.length, 1);
  assert.equal(s.moments[0].personId, visitors[0].id);
  const saved = decodeSnapshot(JSON.stringify(createSnapshot(s, buildings, jobs))).state;
  saved.running = true;
  walk(saved, 50);
  assert.equal(saved.people.find(p => p.id === visitors[0].id).money, 178);
  assert.equal(saved.moments.length, 1);
});

test("the 8:42 market includes actual commuters and the next shift still pays normally", () => {
  const s = morning(8), visitors = queue(s);
  assert.equal(visitors.length, 4);
  walk(s, 10);
  assert.ok(visitors.every(p => !hasArrived(s,p) && p.money === 180));
  assert.match(residentActivity(s,visitors[0]), /bakery/);
  walk(s, 186);
  assert.ok(visitors.some(p => p.status === havingBread && hasArrived(s,p)));
  assert.ok(visitors.some(p => p.status === orderingBread && !hasArrived(s,p)));
  s.hour = 9;
  const clerk = visitors.find(p => p.job.starts === 9);
  const working = updatePerson(clerk, s, () => {});
  assert.equal(working.status, "Working");
  assert.equal(working.locationId, clerk.job.building);
  assert.ok(working.money > clerk.money);
});

test("visits respect urgent needs, existing activities and construction in the market", () => {
  const s = morning();
  const [a,b,c,d] = queue(s);
  for (const p of [a,b,c,d]) Object.assign(p, {locationId:p.homeId,status:"At home"});
  a.sick = true;
  b.mealOrder = {stage:"walking"};
  c.money = gameConfig.mealCost;
  d.status = "Working overtime";
  planBakeryVisits(s, buildings, gameConfig, true);
  assert.equal(queue(s).length, 0);
  d.status = "At home";
  const full = [...buildings, {id:"new", type:"home", ...toPercent(1036,548)}];
  planBakeryVisits(s, full, gameConfig, true);
  assert.equal(queue(s).length, 0);
  s.hour = 12;
  const clerk = s.people.find(p => p.job?.building === "office-1");
  Object.assign(clerk, {locationId:"restaurant",status:"Socializing"});
  planBakeryVisits(s, buildings, gameConfig);
  assert.deepEqual(queue(s), [clerk]);
  clerk.money = gameConfig.mealCost;
  advanceActivities(s, 6, new Set([clerk.id]), true);
  assert.equal(clerk.money, gameConfig.mealCost);
  assert.equal(s.moments.length, 0);
});
