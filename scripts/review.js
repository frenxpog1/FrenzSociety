// Preview-only entry. Start the real game exclusively in no-storage practice
// mode. Stage a fresh threat after Follow, rather than restoring a paused one.
import { state, els } from './src/state.js';
import { renderStats } from './src/render.js';
import { buildings, jobs } from './src/constants.js';
import { decodeSnapshot, applySnapshot } from './src/persistence.js';
import { STREETS, toPercent } from './src/layout.js';
import { startRobbery, advanceCrimes } from './src/crime.js';
import { followResident, drawWorld } from './src/world.js';

if (new URLSearchParams(location.search).get('demo') !== '1') {
  location.replace('review-town.html?demo=1');
} else {
  const snapshot = decodeSnapshot(await (await fetch('park-street.json')).text());
  await import('./src/app.js');
  applySnapshot(snapshot,state,buildings,jobs);
  const id = name => state.people.find(p=>p.name===name).id;
  const ivan = id('Ivan');
  Object.assign(state.motion[ivan],toPercent(450,STREETS.horizontal[0]-44),{pose:"idle",locationId:"town-square"});
  Object.assign(state.people.find(p=>p.id===ivan),{status:"Walking",locationId:"town-square"});
  document.querySelector('#pauseForStories').checked = state.pauseForStories;
  state.running = true;
  state.selectedId = ivan;
  renderStats(state, els);
  followResident(ivan);
  drawWorld(performance.now());
  if (!startRobbery(state,id('Hana'),id('Cleo'),buildings,()=>.8))
    throw new Error('Park Street encounter could not start');
  advanceCrimes(state,.05,buildings);
  drawWorld(performance.now());
}
