import { toPixels } from './layout.js';
import { BUS_STOPS, nearestStop } from './transit.js';

// Street encounters happen in world space. The residents' locationIds can be
// destinations across town, and are unsuitable for either framing or captions.
export function incidentLocation(scene, buildings) {
  const { x, y } = toPixels(scene);
  const distance = p => Math.hypot(x - p.x, y - p.y);
  const stop = BUS_STOPS[nearestStop({ x, y })];
  let nearest, closest = Infinity;
  for (const b of buildings) {
    const d = distance(toPixels(b));
    if (d < closest) {
      nearest = b;
      closest = d;
    }
  }
  let placeName = nearest?.name || 'the town center';
  const atStop = distance(stop.curb) < Math.min(80, closest);
  if (atStop) {
    const street = { north: 'Park Street', south: 'Willow Avenue' }[stop.side];
    placeName = (street || stop.name) + ' bus stop';
  }
  return { placeId: nearest?.id, placeName, near: (atStop ? 'near the ' : 'near ') + placeName };
}

// Only the running encounter can assert a live threat. A speech bubble can
// outlast the incident, and the log can contain older reports for the same pair.
export function liveIncidents(state, buildings) {
  const active = [];
  for (const c of state.crimeEncounters || []) {
    if (!['threat', 'respond', 'confront'].includes(c.phase)) continue;
    const victim = state.people.find(p => p.id === c.victimId);
    const robber = state.people.find(p => p.id === c.robberId);
    if (!victim?.alive || !robber?.alive || robber.jailHoursRemaining || victim.jailHoursRemaining)
      continue;
    const { id, victimId, robberId, officerId, phase, x, y } = c;
    const { placeId, placeName, near } = incidentLocation(c, buildings);
    const title = victim.name + ' is being robbed';
    active.push({
      id, victimId, robberId, officerId, phase, x, y, placeId, placeName,
      day: c.startedDay ?? state.day, hour: c.startedHour ?? state.hour,
      title, detail: title + ' ' + near + '.',
    });
  }
  return active;
}
