// Preview-only entry. Start the real game exclusively in no-storage practice
// mode. Stage a fresh event after Follow, rather than restoring a paused one.
import { recordMoment } from './src/moments.js';
import { openPanel } from './src/ui.js';
import { state, els } from './src/state.js';
import { renderStats } from './src/render.js';
import { buildings, jobs } from './src/constants.js';
import { decodeSnapshot, applySnapshot } from './src/persistence.js';
import { STREETS, toPercent } from './src/layout.js';
import { startRobbery, advanceCrimes } from './src/crime.js';
import { advanceCasinoVisits } from './src/simulation.js';
import { personTargets } from './src/spaces.js';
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
  const params = new URLSearchParams(location.search);
  if (params.has('night')) {
    document.querySelector('#toggleRun').click();
    state.selectedId = id('Faye');
    followResident(state.selectedId);
  } else if (params.has('journal')) {
    openPanel('journal');
    recordMoment(state,{
      kind:'chat', personId:id('Eli'), otherId:id('Faye'), title:'Eli and Faye chatted',
      detail:'At the Café stop, Faye saved Eli a seat.',
      lines:[
        {speaker:'Eli', text:'You waited? I thought I’d missed the last bus.'},
        {speaker:'Faye', text:'Move my bag. The window’s yours.'},
      ],
    });
    document.querySelector('#storyFilter').value = 'casino';
  } else followResident(ivan);
  drawWorld(performance.now());
  if (params.has('casino') || params.has('journal')) {
    const cleo = state.people.find(p=>p.name==='Cleo');
    Object.assign(cleo,{money:120, gamblingAddiction:0, casinoVisit:'regular', locationId:'casino-1'});
    const seat = personTargets(state,buildings)[cleo.id];
    state.motion[cleo.id] = {...seat,locationId:cleo.locationId,route:[],finalX:seat.x,finalY:seat.y};
    Object.assign(state.motion[ivan],{moved:true, facing:'east', stationFacing:'south', gaitPhase:3.854});
    // Fix only the synchronous preview settlement, then restore normal play.
    const random = Math.random;
    try {
      Math.random = () => .8;
      advanceCasinoVisits(state,new Set([cleo.id]));
    } finally { Math.random = random; }
    renderStats(state,els);
  } else if (!params.has('night')) {
    if (!startRobbery(state,id('Hana'),id('Cleo'),buildings,()=>.8))
      throw new Error('Park Street encounter could not start');
    advanceCrimes(state,.05,buildings);
  }
  drawWorld(performance.now());
}
