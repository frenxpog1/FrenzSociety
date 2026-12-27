import { isGatheringGuest } from "./gatherings.js";
import { BUS_STOPS } from './transit.js';
import { buildings, busJob } from './constants.js';
import { encounterFor, nearbyVictim, stageRobbery } from './crime.js';
import { recordMoment } from './moments.js';
import { boardingLines, LINE_SECONDS, saveTranscript, speakerFor } from './dialogue.js';

// Older towns can staff the new route from an open job seeker or a duplicate
// position. Preserve unique staff, active encounters, shifts in progress and meals.
export function staffRoute(state, jobs) {
  if (!jobs.some(j => j.name === busJob.name)) jobs.push({...busJob});
  const adults = state.people.filter(p => p.alive && !p.isChild);
  if (adults.some(p => p.job?.title === busJob.name)) return;
  const available = adults.filter(p => !p.fishing && !isGatheringGuest(p) && !p.jailHoursRemaining && !p.sick && !p.mealOrder &&
    !p.casinoVisit && !encounterFor(state, p.id) && !state.motion[p.id]?.vehicle);
  const driver = available.find(p => !p.job) || [...available].reverse().find(p =>
    p.job?.title === 'Police Officer (Day)' &&
    adults.filter(a => a.job?.title === p.job.title).length > 2) ||
    available.find(p => ['Office Clerk I','Analyst I'].includes(p.job?.title) &&
      adults.some(a => a!==p && a.job?.building===p.job.building));
  if (!driver) return;
  if (state.activeChat && [state.activeChat.personId,state.activeChat.otherId].includes(driver.id))
    state.activeChat = null;
  driver.job = {...busJob, title:busJob.name};
  driver.daysWorked = 0;
  if (state.hour >= busJob.starts && state.hour < busJob.ends) {
    driver.locationId = busJob.building;
    driver.status = 'Driving the town bus';
  }
  recordMoment(state, {kind:'life', personId:driver.id, title:driver.name + ' joined Route 01',
    detail:'The jeepney runs from 06:00 to 18:00. Follow the driver to see who boards.'});
}

// Check for encounters on foot between hourly decisions, while the two people
// really are within range. Each potential offender gets one opportunity per hour.
export function streetEncounters(state, rng = Math.random) {
  if (state.crimeEncounters?.length || state.hour < 7 || state.hour > 22) return;
  const now = state.day * 24 + state.hour;
  if (now < (state.nextStreetEvent || 0)) return;
  const eligible = p => p.alive && !p.isChild && !p.jailHoursRemaining && !p.casinoVisit &&
    !p.mealOrder && !p.job?.title?.includes('Police') && !speakerFor(state,p.id) &&
    !state.motion[p.id]?.vehicle && !state.motion[p.id]?.waitingBus;
  for (const p of state.people) {
    if (!p.isCareerCriminal || !eligible(p) || p.lastOpportunity === now) continue;
    const other = state.people.find(v => v.money > 50 && eligible(v) && nearbyVictim(state,p,v,buildings));
    if (!other) continue;
    p.lastOpportunity = now;
    if (rng() < .4 && stageRobbery(state,p,other,buildings,rng)) {
      state.nextStreetEvent = now + 4;
      return;
    }
  }
}

export function noteRides(state) {
  const hour = state.day * 24 + state.hour;
  for (const p of state.people) {
    const mode = state.motion[p.id]?.vehicle;
    if (!mode || !p.alive) continue;
    const key = mode + (mode === 'bus' ? state.day : hour);
    // Highlight a few journeys instead of competing with major town events.
    if (state.rideHighlights?.[mode] === key) continue;
    const place = buildings.find(b => b.id === p.locationId)?.name || 'town';
    const driver = state.people.find(d => state.motion[d.id]?.vehicle === 'bus');
    const trip = {
      bus: [p.name + ' is driving the jeepney', 'Route 01 is picking up riders until 18:00.'],
      passenger: [p.name + ' boarded the jeepney', 'On the way to ' + place + (driver ? ' with ' + driver.name + ' at the wheel.' : '.')],
      car: [p.name + ' is driving', 'Heading to ' + place + ' by car.'],
      bike: [p.name + ' is cycling', 'Riding a bicycle to ' + place + '.'],
    }[mode];
    if (!trip) continue;
    (state.rideHighlights ??= {})[mode] = key;
    // Save room for stories. Always announce the first of each type each day.
    const seenToday = state.moments?.some(m => m.day === state.day && m.vehicle === mode);
    if (seenToday && (mode !== 'passenger' || state.moments.some(m => m.hour === state.hour && m.day === state.day && m.vehicle === mode))) continue;
    const stop = BUS_STOPS[state.motion[p.id].route?.[0]?.exit];
    const lines = mode === 'passenger' && driver && stop && !state.activeChat &&
      boardingLines(state, p, driver, stop);
    const entry = recordMoment(state, {
      kind:'ride', personId:p.id, vehicle:mode, placeId:p.locationId, title:trip[0], detail:trip[1],
      otherId:mode === 'passenger' ? driver?.id : undefined,
      ...(lines ? {mood:'happy', lines} : {}),
    });
    if (lines) {
      saveTranscript(state, p, driver, lines);
      state.activeChat = {...entry, startedAt:state.activitySeconds};
      state.nextConversationAt = state.activitySeconds + 2*LINE_SECONDS + 2;
    }
  }
}
