import { buildings, jobs } from './src/constants.js';
import { state } from './src/state.js';
import { decodeSnapshot, applySnapshot } from './src/persistence.js';
import { personTargets } from './src/spaces.js';
import { drawWorld } from './src/world.js';

// Start the actual app only when its no-storage practice guard is active.
if (new URLSearchParams(location.search).get('demo') !== '1') {
  location.replace('family-town.html?demo=1');
} else {
  const snapshot = decodeSnapshot(await (await fetch('family-town.json')).text());
  await import('./src/app.js');
  applySnapshot(snapshot, state, buildings, jobs);
  const home = buildings.find(b => b.id === 'house-3');
  const [eli, faye] = state.people.filter(p => p.homeId === home.id);
  Object.assign(home, { capacity: 4, beds: 2 });
  Object.assign(eli, { status: 'Sleeping', locationId: home.id });
  const children = ['Pia', 'Quin'].map((name, i) => ({
    id: 'person-' + (16 + i), name, ageDays: (6 + i) * 365, isChild: true,
    alive: true, gender: i ? 'Male' : 'Female', trait: 'Calm', skill: 'Repair',
    parentAId: eli.id, parentBId: faye.id, homeId: home.id, locationId: home.id,
    status: 'Sleeping', hunger: 20, energy: 70, happiness: 75, money: 0, daysWorked: 0,
  }));
  state.people.push(...children);
  const targets = personTargets(state, buildings);
  for (const p of [eli, faye, ...children]) {
    const t = targets[p.id];
    state.motion[p.id] = { ...t, finalX: t.x, finalY: t.y, stationFacing: t.facing,
      route: [], locationId: home.id };
  }
  // Run the ordinary selection and pause handlers to refresh every drawer.
  const watch = document.querySelector('#watchStreet');
  watch.dataset.person = faye.id;
  watch.click();
  if (state.running) document.querySelector('#toggleRun').click();
  drawWorld(performance.now());
}
