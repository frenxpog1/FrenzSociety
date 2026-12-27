import test from 'node:test';
import assert from 'node:assert/strict';
import { parkStreet } from '../scripts/park-street.mjs';
import { incidentMarkerPosition, liveIncidents } from '../src/incidents.js';
import { advanceCrimes, skipCrimeScenes, startRobbery } from '../src/crime.js';
import { applySnapshot, createSnapshot, decodeSnapshot } from '../src/persistence.js';
import { toPercent } from '../src/layout.js';
import { BUS_STOPS } from '../src/transit.js';

function load(save) {
  const state = {}, buildings = [], jobs = [];
  applySnapshot(decodeSnapshot(JSON.stringify(save)), state, buildings, jobs);
  return { state, buildings, jobs };
}

test('Park Street is repeatable and one live report outranks a newer bus notice', () => {
  const save = parkStreet();
  assert.deepEqual(save, parkStreet());
  const { state, buildings, jobs } = load(save);
  assert.match(state.moments[0].title, /joined Route 01/);
  const alerts = liveIncidents(state, buildings);
  assert.equal(alerts.length, 1);
  const [incident] = alerts;
  assert.equal(incident.detail, 'Cleo is being robbed near the Park Street bus stop.');
  assert.deepEqual([incident.day, incident.hour], [5, 1]);
  assert.equal(incident.id, state.eventLog[0].incidentId);
  assert.equal(incident.id, state.moments[1].incidentId);
  assert.equal(incident.x, state.motion[incident.victimId].x);
  assert.equal(incident.y, state.motion[incident.victimId].y);
  assert.equal(state.running, false);
  assert.deepEqual(advanceCrimes(state, 120, buildings), []);
  const reloaded = load(createSnapshot(state, buildings, jobs));
  assert.deepEqual(liveIncidents(reloaded.state, reloaded.buildings), alerts);
  assert.equal(reloaded.state.pauseForStories, true);
  assert.equal(reloaded.state.pauseForEvents, false);
});

test('resolution clears the marker immediately and settles the same ID exactly once', () => {
  const { state, buildings, jobs } = load(parkStreet());
  const [c] = state.crimeEncounters;
  const victim = state.people.find(p => p.id === c.victimId);
  const before = victim.money;
  state.running = true;
  state.hour++;
  advanceCrimes(state, 4, buildings, () => .8);
  assert.equal(c.phase, 'confront');
  assert.equal(liveIncidents(state, buildings)[0].hour, 1, 'keep original report clock');
  const [event] = advanceCrimes(state, 1.1, buildings, () => .8);
  assert.equal(event.incidentId, c.id);
  assert.ok(victim.money < before);
  assert.equal(c.phase, 'aftermath');
  assert.deepEqual(liveIncidents(state, buildings), []);
  const { state: replay } = load(createSnapshot(state, buildings, jobs));
  replay.running = true;
  assert.deepEqual(advanceCrimes(replay, 4, buildings), []);
  assert.deepEqual(liveIncidents(replay, buildings), []);
  assert.equal(replay.people.find(p => p.id === c.victimId).money, victim.money);
  const records = replay.moments.filter(m => m.incidentId === c.id);
  assert.deepEqual(records.map(m => m.outcome), ['escaped', 'threat']);
  assert.equal(records[0].hour, 2);
});

test('legacy v1 restore preserves population, money, placed lots and clock without linking stale cases', () => {
  const save = parkStreet({ legacy: true });
  const { town } = save;
  const old = load(save);
  const [alert] = liveIncidents(old.state, old.buildings);
  assert.equal(old.state.moments[1].incidentId, alert.id);
  assert.equal(old.state.running, false);
  assert.deepEqual([old.state.day,old.state.hour], [town.day,town.hour]);
  assert.equal(old.state.townTreasury, town.townTreasury);
  assert.equal(old.state.casinoBankroll, town.casinoBankroll);
  const balances = s => s.people.map(p => [p.id, p.name, p.money]);
  assert.deepEqual(balances(old.state), balances(town));
  assert.deepEqual(old.buildings, town.buildings);
  assert.ok(old.buildings.some(b => b.id === 'house-11'));
  // A matching pair and place 30 hours earlier do not identify this incident.
  Object.assign(town.moments[1], { day:3, hour:19 });
  const stale = load(save).state;
  assert.equal(stale.moments[1].incidentId, undefined);
  const [current] = liveIncidents(stale, old.buildings);
  assert.deepEqual([current.day,current.hour], [5,1]);
  stale.crimeEncounters = [];
  assert.deepEqual(liveIncidents(stale, old.buildings), [], 'reactions are never live evidence');
});

test('location and victim come from the scene, including the other bus stops', () => {
  const { state, buildings } = load(parkStreet());
  const [scene] = state.crimeEncounters;
  state.people.find(p => p.id === scene.victimId).name = 'Alma';
  const stop = BUS_STOPS[0];
  Object.assign(scene, toPercent(stop.curb.x, stop.curb.y));
  const [report] = liveIncidents(state, buildings);
  assert.equal(report.detail, 'Alma is being robbed near the Willow Avenue bus stop.');
  Object.assign(scene, toPercent(1040, 660));
  assert.equal(liveIncidents(state, buildings)[0].placeName, 'Town Square');
});

test('time skips close an active threat without moving money or replaying a prior alert', () => {
  const { state, buildings } = load(parkStreet());
  const [scene] = state.crimeEncounters;
  const balances = state.people.map(p => p.money);
  const [result] = skipCrimeScenes(state);
  assert.equal(result.incidentId, scene.id);
  assert.deepEqual(state.people.map(p => p.money), balances);
  assert.equal(state.moments[0].outcome, 'interrupted');
  assert.deepEqual(liveIncidents(state, buildings), []);
  assert.deepEqual(skipCrimeScenes(state), []);
  assert.ok(startRobbery(state,scene.robberId,scene.victimId,buildings));
  assert.notEqual(state.crimeEncounters[0].id, scene.id);
  assert.deepEqual(liveIncidents(state, buildings), [], 'an approach is not yet a threat');
});

test('quiet daytime fixture has no active incidents and malformed references are refused', () => {
  const { state, buildings } = load(parkStreet({ day:true, quiet:true }));
  assert.equal(state.hour, 12);
  assert.equal(state.moments.length, 0);
  assert.deepEqual(liveIncidents(state, buildings), []);
  const testSave = parkStreet();
  testSave.town.moments[1].incidentId = '<invalid>';
  assert.throws(() => load(testSave), /incident/);
  const future = parkStreet();
  future.town.crimeEncounters[0].startedHour = 2;
  assert.throws(() => load(future), /incident/);
});

test('Live leaves the phone speech and tap area clear and returns when the reaction ends', () => {
  const point = {x:211, y:522, width:390, height:844, bubbles:[]};
  const normal = incidentMarkerPosition(point);
  assert.deepEqual(normal, {x:173, y:474, hidden:false});
  const reaction = {x:65, y:467, width:190, height:46};
  point.bubbles.push(reaction);
  const lifted = incidentMarkerPosition(point);
  assert.equal(lifted.x,normal.x);
  assert.equal(lifted.hidden,false);
  assert.ok(lifted.y + 44 < reaction.y);
  assert.ok(incidentMarkerPosition({...point,y:144,bubbles:[{...reaction,y:90}]}).hidden);
  assert.ok(incidentMarkerPosition({...point,y:920}).hidden);
  point.bubbles.length = 0;
  assert.deepEqual(incidentMarkerPosition(point),normal);
});
