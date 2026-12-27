import test from "node:test";
import assert from "node:assert/strict";
import { buildings, jobs } from "../src/constants.js";
import { createPeople } from "../src/people.js";
import { getRelationship } from "../src/relationships.js";
import { updateRelationship } from "../src/interactions.js";
import { personTargets } from "../src/spaces.js";
import { advanceMovement, hasArrived } from "../src/movement.js";
import { startWedding, startMemorial, advanceGatherings } from "../src/gatherings.js";
import { createSnapshot, decodeSnapshot } from "../src/persistence.js";
import { toPixels } from "../src/layout.js";
import { staffRoute } from "../src/neighborhood.js";

function town() {
  const state = { people:createPeople(15), day:3, hour:12, speed:1, running:true, motion:{},
    relationships:{}, moments:[], deathAge:82, populationSize:15, resumeDelay:0,
    townTreasury:0, casinoBankroll:5000, activitySeconds:0 };
  const origins = personTargets(state, buildings);
  for (const p of state.people) {
    Object.assign(p,{money:100, happiness:60, job:null, status:"At home", isCareerCriminal:false});
    const t = origins[p.id];
    state.motion[p.id] = {...t, locationId:p.locationId, finalX:t.x, finalY:t.y, route:[]};
  }
  return state;
}
function walk(state, ticks) {
  for (let i=0; i<ticks; i++) {
    advanceMovement(state, personTargets(state,buildings), 100);
    advanceGatherings(state,.1);
  }
}
function untilTogether(state) {
  for (let i=0; i<1121 && state.gatherings[0]?.phase === "travelling"; i++) walk(state,1);
  assert.equal(state.gatherings[0]?.phase, "ceremony");
}
const friend = (s,a,b) => { getRelationship(s.relationships,a.id,b.id).friendship = 30; };
const restore = s => decodeSnapshot(JSON.stringify(createSnapshot(s, buildings, jobs))).state;
function local(state,id) {
  const m = state.motion[id];
  const p = toPixels(m), b = toPixels(buildings.find(b => b.id === m.locationId));
  return [Math.round(p.x-b.x),Math.round(p.y-b.y)];
}

test("both partners' friends walk to pews, then vows and costs happen once across save and restore", () => {
  const s = town(), [a,b,left,right,mutual] = s.people;
  friend(s,a,left); friend(s,b,right); friend(s,a,mutual); friend(s,b,mutual);
  friend(s,a,b);
  const original = Math.random;
  try {
    Math.random = () => .1;
    const {event,relation} = updateRelationship(a,b,{id:"town-square",type:"square"},false,s.relationships,s.people,()=>{});
    assert.equal(event.title,"Wedding invitation");
    assert.equal(relation.couple,false);
  } finally { Math.random = original; }
  const visit = startWedding(s,a,b,buildings);
  assert.deepEqual(visit.guestIds, [left.id,right.id,mutual.id]);
  assert.equal(startWedding(s,s.people[6],s.people[7],buildings),null);
  walk(s, 5);
  assert.equal(s.moments.length,0);
  assert.equal(a.money,100);
  assert.equal(a.partnerId,null);
  assert.ok(s.motion[left.id].route.length);
  const resumed = restore(s);
  resumed.running = false;
  const elapsed = resumed.gatherings[0].elapsed;
  advanceGatherings(resumed,50);
  assert.equal(resumed.gatherings[0].elapsed,elapsed);
  resumed.running = true;
  untilTogether(resumed);
  for (const p of resumed.people.slice(0,5)) assert.ok(hasArrived(resumed,p));
  assert.deepEqual(local(resumed,a.id),[-9,-20]);
  assert.deepEqual(local(resumed,b.id),[9,-20]);
  assert.deepEqual(local(resumed,left.id),[-26,-7]);
  assert.deepEqual(local(resumed,right.id),[26,-7]);
  assert.equal(resumed.people[0].partnerId,b.id);
  assert.equal(resumed.people[1].partnerId,a.id);
  assert.equal(resumed.people[2].happiness,95);
  assert.equal(resumed.moments[0].placeId,"church-1");
  for (const p of [left,right,mutual]) assert.ok(resumed.moments[0].detail.includes(p.name));
  const after = restore(resumed);
  after.running = true;
  walk(after, 210);
  assert.equal(after.gatherings.length,0);
  assert.equal(after.people[0].money,80);
  assert.equal(after.people[1].money,80);
  assert.equal(after.people[2].locationId,left.homeId);
  assert.equal(after.moments.length,1);
});

test("surviving partner, parents, siblings, children and friends gather at the grave before grieving", () => {
  const s = town(), [dead,widow,parent,sibling,child,neighbor,unrelated] = s.people;
  Object.assign(dead,{alive:false, deathDay:3,status:"Murdered during robbery", partnerId:widow.id,parentAId:parent.id});
  sibling.parentAId = parent.id;
  Object.assign(child,{isChild:true,parentBId:dead.id});
  friend(s,dead,neighbor);
  assert.equal(widow.partnerId,null);
  const g = startMemorial(s,dead,buildings);
  assert.deepEqual(g.guestIds,[widow.id,parent.id,sibling.id,child.id,neighbor.id]);
  assert.equal(unrelated.status,"At home");
  assert.equal(widow.happiness,60);
  assert.equal(s.moments.length,0);
  const group = restore(s);
  group.running = true;
  untilTogether(group);
  const mourners = group.people.slice(1,6);
  for (const p of mourners) {
    assert.ok(hasArrived(group,p));
    assert.equal(p.status,"Mourning");
    assert.equal(p.happiness,30);
    assert.ok(group.moments[0].detail.includes(p.name));
  }
  assert.deepEqual(local(group,widow.id),[-12,-7]);
  const positions = mourners.map(p => local(group,p.id).join(","));
  assert.equal(new Set(positions).size,5);
  assert.equal(group.moments[0].otherId,dead.id);
  assert.equal(group.moments[0].placeId,"graveyard-1");
  assert.equal(group.moments[0].outcome,"memorial");
  walk(group,210);
  assert.equal(group.gatherings.length,0);
  assert.equal(mourners[0].happiness,30);
});

test("meal service and crime witnesses finish first, fishing stops and occupied guests cannot take a new route", () => {
  const s = town(), [a,b,witness,customer,fisher,prisoner] = s.people;
  for (const p of [witness,customer,fisher,prisoner]) friend(s,a,p);
  s.crimeEncounters = [{witnessId:witness.id}];
  customer.mealOrder = {stage:"cooking", paid:true};
  prisoner.jailHoursRemaining = 4;
  fisher.fishing = {elapsed:2};
  const g = startWedding(s,a,b,buildings);
  assert.deepEqual(g.guestIds,[fisher.id]);
  assert.deepEqual(g.pendingIds,[witness.id,customer.id]);
  assert.equal(fisher.fishing,undefined);
  assert.equal(customer.mealOrder.paid,true);
  assert.equal(witness.locationId,witness.homeId);
  assert.equal(prisoner.locationId,prisoner.homeId);
  staffRoute(s,jobs);
  assert.equal(fisher.job,null);
  s.crimeEncounters = [];
  delete customer.mealOrder;
  advanceGatherings(s,.1);
  assert.equal(g.pendingIds.length,0);
  assert.equal(g.guestIds.length,3);
  assert.equal(witness.status,"Attending Wedding");
  assert.equal(customer.status,"Attending Wedding");
});

test("an unreachable wedding never records fictitious vows, malformed and legacy snapshots stay safe", () => {
  const s = town(), [a,b,c] = s.people;
  friend(s,a,c);
  startWedding(s,a,b,buildings);
  const snapshot = structuredClone(createSnapshot(s, buildings, jobs));
  snapshot.town.gatherings[0].guestIds.push(c.id);
  assert.throws(() => decodeSnapshot(JSON.stringify(snapshot)), /gathering/);
  advanceGatherings(s,113);
  assert.equal(s.moments.length,0);
  assert.equal(a.money,100);
  assert.equal(a.partnerId,null);
  assert.equal(s.gatherings.length,0);
  const legacy = createSnapshot(s,buildings,jobs);
  delete legacy.town.gatherings;
  assert.deepEqual(decodeSnapshot(JSON.stringify(legacy)).state.gatherings,[]);
});

test("the only mourner can finish the jeepney shift before traveling", () => {
  const s = town(), [dead,driver] = s.people;
  Object.assign(dead,{alive:false,deathDay:3,partnerId:driver.id});
  driver.status = "Driving the town bus";
  const g = startMemorial(s,dead,buildings);
  assert.deepEqual(g.pendingIds,[driver.id]);
  advanceGatherings(s,120);
  assert.equal(s.gatherings.length,1);
  assert.equal(s.moments.length,0);
  driver.status = "At home";
  advanceGatherings(s,.1);
  assert.deepEqual(g.guestIds,[driver.id]);
  untilTogether(s);
  assert.equal(s.moments[0].personId,driver.id);
});
