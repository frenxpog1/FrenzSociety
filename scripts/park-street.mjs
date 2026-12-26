// node scripts/park-street.mjs [--day] [--quiet] [--legacy] > /tmp/park-street.json
// Import only into a separate browser profile. The game saves automatically.
import { pathToFileURL } from 'node:url';
import { buildings, jobs, names, skills, traits, genders } from '../src/constants.js';
import { assignHomes, assignJobs } from '../src/people.js';
import { state as defaults } from '../src/state.js';
import { isWorkHour } from '../src/simulation.js';
import { personTargets } from '../src/spaces.js';
import { advanceMovement } from '../src/movement.js';
import { BUS_STOPS, initialBusMotion } from '../src/transit.js';
import { staffRoute } from '../src/neighborhood.js';
import { toPercent } from '../src/layout.js';
import { suggestedPlacement } from '../src/construction.js';
import { startRobbery, advanceCrimes } from '../src/crime.js';
import { createSnapshot, decodeSnapshot } from '../src/persistence.js';

export function parkStreet({ day = false, quiet = false, legacy = false } = {}) {
  const town = structuredClone(defaults);
  const { x, y } = suggestedPlacement('home', buildings);
  const map = [...buildings, {
    id: 'house-11', type: 'home', name: 'House 11', x, y, beds: 1, capacity: 2,
  }];
  Object.assign(town, {
    day: 5, hour: day ? 12 : 1, activitySeconds: 2400, townTreasury: 179,
    pauseForStories: true, pauseForEvents: false, nextStreetEvent: 145,
  });
  // Fixed needs and occupations make the fixture independent of Math.random.
  const residents = names.slice(0, 15).map((name, i) => ({
    id: 'person-' + (i + 1), name, ageDays: (22 + i) * 365,
    hunger: 25 + i, energy: 80 - i, happiness: 55 + i, money: 107 + i,
    gender: genders[i % genders.length], skill: skills[i % skills.length],
    trait: traits[i % traits.length], alive: true, daysWorked: 3,
  }));
  town.people = assignJobs(assignHomes(residents));
  const [, , victim, , colleague, , , robber, driver] = town.people;
  // Cleo normally starts as an officer. The simulation checks for civilian
  // victims, so exchange shifts for this fixture rather than bypass that rule.
  [victim.job, colleague.job] = [colleague.job, victim.job];
  for (const p of town.people) {
    const working = isWorkHour(p, town.hour);
    p.status = working ? 'Working' : day ? 'At home' : 'Sleeping';
    p.locationId = working ? p.job.building : p.homeId;
  }
  town.selectedId = victim.id;
  for (const p of [victim, robber]) {
    p.locationId = 'town-square';
    p.status = 'Walking';
  }
  const targets = personTargets(town, map);
  for (const p of town.people) {
    const target = targets[p.id];
    town.motion[p.id] = {
      ...target, route: [], locationId: p.locationId, finalX: target.x, finalY: target.y,
    };
  }
  const stop = BUS_STOPS.find(s => s.name === 'Café');
  for (const p of [victim, robber]) {
    const position = toPercent(stop.curb.x + (p === victim ? 52 : 70), stop.curb.y);
    Object.assign(town.motion[p.id], position, {
      facing: p === victim ? 'east' : 'west', finalX: position.x, finalY: position.y,
    });
  }
  if (!quiet) {
    if (!startRobbery(town, robber.id, victim.id, map, () => .8))
      throw new Error('The Park Street test positions are no longer valid.');
    advanceCrimes(town, .05, map);
    advanceMovement(town, targets, 50);
    // Create a real, more recent routine item. The live report should outrank it.
    driver.job = null;
    staffRoute(town, jobs);
  }
  if (day) {
    driver.status = 'Driving the town bus';
    const pos = toPercent(stop.x, stop.y);
    const index = BUS_STOPS.indexOf(stop);
    town.motion[driver.id] = {
      ...initialBusMotion(), ...pos, finalX: pos.x, finalY: pos.y,
      busStop: index, busNext: index, facing: stop.facing,
    };
  }
  const save = createSnapshot(town, map, jobs, new Date('2026-12-26T00:00:00Z'));
  if (legacy) {
    for (const c of save.town.crimeEncounters) {
      delete c.startedDay;
      delete c.startedHour;
    }
    for (const item of [...save.town.moments, ...save.town.eventLog])
      delete item.incidentId;
  }
  decodeSnapshot(JSON.stringify(save));
  return save;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const has = flag => process.argv.includes('--' + flag);
  const save = parkStreet({ day: has('day'), quiet: has('quiet'), legacy: has('legacy') });
  console.log(JSON.stringify(save, null, 2));
}
