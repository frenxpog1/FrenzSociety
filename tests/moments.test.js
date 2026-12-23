import test from "node:test";
import assert from "node:assert/strict";
import { buildings } from "../src/constants.js";
import { createPeople } from "../src/people.js";
import { toPercent } from "../src/layout.js";
import { advanceCasinoVisits, updatePerson } from "../src/simulation.js";
import { settleFinances } from "../src/economy.js";
import { recordMoment, reactionFor } from "../src/moments.js";
import { nearbyVictim, startRobbery, advanceCrimes, respondingOfficer } from "../src/crime.js";
import { advanceMovement } from "../src/movement.js";
import { personTargets } from "../src/spaces.js";

function fixture(n = 1) {
  const people = createPeople(n);
  for (const p of people) Object.assign(p, {
    job: null, energy: 80, hunger: 0, happiness: 50, money: 100, gamblingAddiction: 0,
  });
  return {
    people, motion: {}, running: true, speed: 1, activitySeconds: 2, day: 7, hour: 19,
    deathAge: 82, casinoBankroll: 5000, townTreasury: 0, relationships: {},
  };
}

const quiet = () => {};
function roll(value, fn) {
  const original = Math.random;
  try { Math.random = () => value; return fn(); }
  finally { Math.random = original; }
}

test("the journal keeps 60 distinct, newest-first snapshots, including chat lines", () => {
  const s = fixture(), lines = [{ speaker: "Ari", text: "Coffee?" }];
  for (let i = 0; i < 70; i++)
    recordMoment(s, { kind: "chat", title: String(i), personId: "person-1", lines });
  lines[0].text = "Changed";
  assert.equal(s.moments.length, 60);
  assert.equal(new Set(s.moments.map(m => m.id)).size, 60);
  assert.equal(s.moments.at(-1).title, "10");
  const latest = s.moments[0];
  assert.equal(latest.title, "69");
  assert.equal(latest.read, false);
  assert.deepEqual([latest.day, latest.hour], [7, 19]);
  assert.equal(latest.lines[0].text, "Coffee?");
  const restored = structuredClone(s);
  assert.notEqual(recordMoment(restored, { kind: "ride", title: "Boarded" }).id, latest.id);
});

test("a long casino walk keeps the initial decision until physical arrival and settles once", () => {
  const s = fixture(), p = s.people[0];
  p.locationId = "office-2";
  s.motion[p.id] = { ...personTargets(s, buildings)[p.id], locationId: p.locationId, route: [] };
  s.people[0] = roll(.2, () => updatePerson(p, s, quiet));
  assert.equal(s.people[0].casinoVisit, "regular");
  s.hour++;
  s.activitySeconds += 25;
  s.people[0] = updatePerson(s.people[0], s, quiet);
  const visitor = s.people[0];
  assert.equal(visitor.money, 100);
  assert.equal(reactionFor(s, p.id), null);
  let arrived = new Set();
  for (let i = 0; i < 180 && !arrived.has(p.id); i++) {
    arrived = advanceMovement(s, personTargets(s, buildings), 500);
    s.activitySeconds += .5;
    if (!arrived.has(p.id)) advanceCasinoVisits(s, arrived);
  }
  assert.ok(arrived.has(p.id));
  assert.equal(s.moments, undefined);
  s.running = false;
  advanceCasinoVisits(s, arrived);
  assert.equal(visitor.money, 100);
  s.running = true;
  roll(.1, () => advanceCasinoVisits(s, arrived));
  advanceCasinoVisits(s, arrived);
  assert.equal(visitor.casinoVisit, undefined);
  assert.equal(visitor.money, 124);
  assert.equal(s.casinoBankroll + s.townTreasury + visitor.money, 5100);
  assert.equal(s.moments.length, 1);
  const event = s.moments[0];
  assert.equal(event.placeId, "casino-1");
  assert.equal(event.amount, 24);
  assert.equal(event.hour, 20);
  assert.match(event.detail, /\$40.*\$80.*\$16/);
  assert.equal(reactionFor(s, p.id).mood, "excited");
  assert.equal(updatePerson(visitor, s, quiet).money, 124);
  s.running = false;
  assert.match(reactionFor(s, p.id).line, /\$24/);
  s.activitySeconds += 7;
  assert.equal(reactionFor(s, p.id), null);
});

test("casino outcomes distinguish ordinary losses, all-in losses, and a payout capped below the stake after tax", () => {
  for (const [visit, money, bankroll, rng, outcome, net] of [
    ["regular", 100, 5000, .8, "loss", -40],
    ["allIn", 100, 5000, .8, "broke", -100],
    ["desperate", 50, 5000, .9, "loss", -40],
    ["allIn", 1000, 100, .1, "loss", -120],
    ["regular", 100, 0, .1, "closed", 0],
    ["regular", 0, 5000, .1, "broke", 0],
  ]) {
    const s = fixture(), p = s.people[0], events = [];
    s.casinoBankroll = bankroll;
    Object.assign(p, { money, casinoVisit: visit, locationId: "casino-1" });
    roll(rng, () => advanceCasinoVisits(s, new Set([p.id]), event => events.push(event)));
    assert.equal(p.money - money, net);
    assert.equal(s.casinoBankroll + s.townTreasury + p.money, bankroll + money);
    assert.equal(s.moments[0].amount, net);
    assert.equal(s.moments[0].outcome, outcome);
    if (visit === "allIn") assert.equal(events[0].kind, "casino");
  }
});

test("a skip settles the existing casino visit and a cancelled journey never spends money", () => {
  const s = fixture(), p = s.people[0];
  s.motion[p.id] = { locationId: p.homeId };
  const visit = roll(.2, () => updatePerson(p, s, quiet));
  const skipped = roll(.8, () => updatePerson(visit, s, quiet, { skipTravel: true }));
  assert.equal(settleFinances(skipped, s).money, 60);
  assert.equal(s.moments.length, 1);
  s.people[0] = { ...visit, locationId: p.homeId };
  advanceCasinoVisits(s, new Set([p.id]));
  assert.equal(s.people[0].casinoVisit, undefined);
  assert.equal(s.people[0].money, 100);
  assert.equal(s.moments.length, 1);
});

test("an actual threat, police intervention, and surrender identify the people and street", () => {
  const s = fixture(4), [r, v, o, witness] = s.people;
  s.hour = 10;
  o.job = { title: "Police Officer (Day)", starts: 6, ends: 18 };
  for (const [i, p] of s.people.entries()) s.motion[p.id] = toPercent(655 + 18 * i, 426);
  s.motion[v.id].vehicle = "bus";
  assert.equal(nearbyVictim(s, r, v, buildings), false);
  delete s.motion[v.id].vehicle;
  r.status = "Driving the town bus";
  assert.equal(nearbyVictim(s, r, v, buildings), false);
  r.status = "Walking";
  assert.ok(startRobbery(s, r.id, v.id, buildings, () => .9));
  assert.equal(s.moments, undefined);
  advanceCrimes(s, .1, buildings);
  const first = s.moments[0];
  assert.equal(first.urgent, true);
  assert.deepEqual([first.personId,first.otherId], [v.id,r.id]);
  assert.equal(first.x, s.motion[v.id].x);
  assert.equal(first.y, s.motion[v.id].y);
  assert.ok(first.placeId);
  assert.equal(reactionFor(s, witness.id).mood, "scared");
  assert.equal(reactionFor(s, v.id).mood, "scared");
  s.motion[o.id].vehicle = "car";
  assert.equal(respondingOfficer(s, s.crimeEncounters[0], buildings), null);
  delete s.motion[o.id].vehicle;
  for (const seconds of [.7, .2, 1.1, 3]) advanceCrimes(s, seconds, buildings, () => 0);
  assert.equal(s.moments.length, 2);
  assert.equal(s.moments[0].officerId, o.id);
  assert.equal(s.moments[0].outcome, "surrendered");
  assert.equal(reactionFor(s, v.id).mood, "relieved");
  assert.equal(reactionFor(s, r.id).mood, "nervous");
  assert.equal(r.locationId, "jail-1");
});
