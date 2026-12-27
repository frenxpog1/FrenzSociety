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
    const officer = officerId && state.people.find(p => p.id === officerId);
    const witness = c.witnessId && state.people.find(p => p.id === c.witnessId);
    let update = '';
    if (phase === 'threat' && witness)
      update = witness.name + (c.called ? ' called the police.' : ' is calling the police.');
    if (phase === 'respond' && officer)
      update = 'Officer ' + officer.name + ' is on the way.';
    if (phase === 'confront' && officer)
      update = c.shotBy ? 'Shots fired.' : c.outcome === 'surrendered'
        ? robber.name + ' is surrendering.' : 'Officer ' + officer.name + ' is on scene.';
    active.push({
      id, victimId, robberId, officerId, phase, x, y, placeId, placeName,
      day: c.startedDay ?? state.day, hour: c.startedHour ?? state.hour,
      title, detail: title + ' ' + near + '.' + (update ? ' ' + update : ''),
    });
  }
  return active;
}

// The Live button has a 76 × 44 CSS pixel tap target. Keep it directly over
// the incident and lift it past speech already painted in this frame.
export function incidentMarkerPosition(point) {
  const x = Math.round(point.x - 38);
  const normal = Math.round(point.y - 48);
  let y = normal;
  for (const box of point.bubbles) {
    if (x + 76 <= box.x || x >= box.x + box.width) continue;
    if (y < box.y + box.height && y + 44 > box.y)
      y = Math.floor(box.y - 48);
  }
  // A second bubble can occupy the new position. Leave the Journal and
  // alert available until the speech clears instead of obscuring a reply.
  const blocked = y !== normal && (y < 66 || point.bubbles.some(b =>
    x < b.x + b.width && x + 76 > b.x && y < b.y + b.height && y + 44 > b.y));
  return { x, y, hidden: blocked || x < -38 || x > point.width - 38 || normal < -35 || normal > point.height };
}
