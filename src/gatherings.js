import { gameConfig } from "./constants.js";
import { getRelationship } from "./relationships.js";
import { hasArrived } from "./movement.js";
import { leaveParty } from "./nightlife.js";
import { recordMoment } from "./moments.js";
import { clamp } from "./utils.js";

// Travel and the time spent together have separate clocks. Even a long journey
// by jeepney can span several hourly decisions before the gathering begins.
const travelLimit = 112, ceremonySeconds = 20;
const roles = ["Getting Married", "Attending Wedding", "Mourning"];
export const isGatheringGuest = person => roles.includes(person?.status);
const personById = (state, id) => state.people.find(p => p.id === id);
const relatives = (a, b) => {
  const parents = [a.parentAId, a.parentBId].filter(Boolean);
  return parents.includes(b.id) || [b.parentAId, b.parentBId].some(id => id === a.id || parents.includes(id));
};

function available(state, p) {
  return p?.alive && !p.jailHoursRemaining && !p.mealOrder && !p.casinoVisit &&
    !isGatheringGuest(p) && p.status !== "Driving the town bus" &&
    !state.crimeEncounters?.some(c => [c.robberId,c.victimId,c.officerId,c.witnessId].includes(p.id));
}

// A surviving partner's pointer may already have been cleared at a crime
// scene. The deceased's record still supplies the other half of the bond.
function invitations(state, host, excluded) {
  const list = [];
  for (const p of state.people) {
    if (!p.alive || p.jailHoursRemaining || excluded.includes(p.id)) continue;
    const r = state.relationships?.[host.id+"|"+p.id] || state.relationships?.[p.id+"|"+host.id];
    const partner = host.partnerId === p.id || p.partnerId === host.id || r?.couple;
    const family = relatives(host, p);
    if (partner || family || r?.close || r?.friendship >= gameConfig.friendThreshold)
      list.push({id:p.id, priority:partner ? 300 : family ? 200 : r?.friendship || 0});
  }
  return list.sort((a,b) => b.priority-a.priority).map(item => item.id);
}

function direct(state, p, gathering, role) {
  if (p.danceSpot != null) leaveParty(p);
  delete p.fishing;
  if ([state.activeChat?.personId, state.activeChat?.otherId].includes(p.id)) state.activeChat = null;
  p.status = role;
  p.locationId = gathering.placeId;
}

function admitGuests(state, gathering) {
  gathering.pendingIds = gathering.pendingIds.filter(id => {
    const p = personById(state, id);
    if (!p?.alive || p.jailHoursRemaining) return false;
    // Never cancel a paid meal, ongoing investigation, or another ceremony.
    if (!available(state,p)) return true;
    direct(state, p, gathering, gathering.kind === "wedding" ? roles[1] : roles[2]);
    gathering.guestIds.push(id);
    return false;
  });
}

function begin(state, kind, place, subjectIds, pendingIds) {
  const gathering = {kind, placeId:place.id, subjectIds, pendingIds, guestIds:[], phase:"travelling", elapsed:0};
  (state.gatherings ??= []).push(gathering);
  admitGuests(state, gathering);
  return gathering;
}

export function startWedding(state, a, b, buildings) {
  const church = buildings.find(p => p.type === "church");
  if (!church || state.gatherings?.some(g => g.placeId === church.id) ||
      !available(state,a) || !available(state,b) || a.id === b.id || relatives(a,b) ||
      [a,b].some(p => p.isChild || p.partnerId || p.money < 20)) return null;
  const subjectIds = [a.id,b.id];
  const left = invitations(state,a,subjectIds), right = invitations(state,b,subjectIds);
  // Alternate the two lists so one partner's friends cannot fill every pew.
  const guests = new Set();
  for (let i=0; i<Math.max(left.length,right.length); i++) {
    if (left[i]) guests.add(left[i]);
    if (right[i]) guests.add(right[i]);
  }
  const g = begin(state, "wedding", church, subjectIds, [...guests].slice(0,18));
  for (const p of [a,b]) direct(state,p,g,roles[0]);
  return g;
}

export function startMemorial(state, deceased, buildings) {
  const cemetery = buildings.find(p => p.type === "graveyard");
  if (!cemetery || !deceased || deceased.alive) return null;
  const invited = invitations(state,deceased,[deceased.id]).slice(0,14);
  if (!invited.length) return null;
  // Share the cemetery for losses in the same hour. Do not move one
  // family into another family's places or apply grief a second time.
  const gathering = state.gatherings?.find(g => g.placeId === cemetery.id);
  if (!gathering) return begin(state,"memorial",cemetery,[deceased.id],invited);
  if (gathering.subjectIds.includes(deceased.id)) return gathering;
  if (gathering.phase === "ceremony") {
    // The earlier group already paid their respects. A later loss has its
    // own guests, instead of charging the same grief to unrelated visitors.
    for (const id of gathering.guestIds) release(personById(state,id),gathering);
    state.gatherings.splice(state.gatherings.indexOf(gathering),1);
    return begin(state,"memorial",cemetery,[deceased.id],invited);
  }
  gathering.subjectIds.push(deceased.id);
  gathering.pendingIds = [...new Set([...gathering.pendingIds,...invited])]
    .filter(id => !gathering.guestIds.includes(id)).slice(0,14-gathering.guestIds.length);
  gathering.phase = "travelling";
  gathering.elapsed = 0;
  admitGuests(state,gathering);
  return gathering;
}

function release(p, g) {
  if (!p?.alive || p.locationId !== g.placeId || !isGatheringGuest(p)) return;
  p.status = p.homeId ? "At home" : "Relaxing";
  p.locationId = p.homeId ?? "town-square";
}

function celebrate(state, g, subjects, guests, notify) {
  const names = guests.map(p => p.name).join(", ");
  const info = {placeId:g.placeId, outcome:g.kind};
  if (g.kind === "wedding") {
    const [a,b] = subjects;
    if (!a?.alive || !b?.alive || a.money < 20 || b.money < 20) return false;
    getRelationship(state.relationships,a.id,b.id).couple = true;
    a.partnerId = b.id;
    b.partnerId = a.id;
    b.homeId = a.homeId ?? b.homeId;
    for (const p of subjects) { p.money -= 20; p.happiness = 100; }
    for (const p of guests) p.happiness = clamp(p.happiness + 35,0,100);
    notify("Wedding Bells!", `${a.name} and ${b.name} exchanged vows at the church.` +
      (names ? ` ${names} came to celebrate.` : ""), {
        ...info, personId:a.id, otherId:b.id, mood:"excited", line:"I do.",
      });
  } else {
    if (!guests.length) return false;
    const loved = subjects.map(p => p.name).join(" and ");
    for (const p of guests) p.happiness = clamp(p.happiness - 30,0,100);
    notify("Town Mourns", `${names} gathered at the cemetery to remember ${loved}.`, {
      ...info, personId:guests[0].id, otherId:subjects[0].id, mood:"sad", line:"We miss you.",
    });
  }
  return true;
}

// Only explicit time skips abstract a journey. Live events wait for the
// actual people to arrive and name only those standing at the venue.
export function advanceGatherings(state, seconds, notify = (title, detail, info) =>
  recordMoment(state, {kind:"life", title, detail, ...info}), skipTravel = false) {
  if (!state.gatherings?.length || (!skipTravel && state.running === false)) return false;
  let changed = false;
  for (const g of [...state.gatherings]) {
    g.elapsed += seconds;
    const wedding = g.kind === "wedding";
    const subjects = g.subjectIds.map(id => personById(state,id));
    const participating = p => p?.alive && p.locationId === g.placeId && isGatheringGuest(p);
    const arrived = p => skipTravel || hasArrived(state,p);
    const valid = wedding ? subjects.every(participating) : subjects.every(p => p && !p.alive);
    if (valid && g.phase === "travelling") {
      if (g.pendingIds.length) {
        const count = g.guestIds.length;
        admitGuests(state,g);
        if (count !== g.guestIds.length) changed = true;
      }
      const guests = g.guestIds.map(id => personById(state,id)).filter(participating);
      // A family's only available mourner might be driving the jeepney
      // until evening. Start the journey clock once someone can leave.
      if (!wedding && !guests.length && g.pendingIds.length) {
        g.elapsed = 0;
        continue;
      }
      const present = guests.filter(arrived);
      const ready = !wedding || subjects.every(arrived);
      if (!skipTravel && g.elapsed < travelLimit && (!ready || present.length < guests.length ||
          (g.pendingIds.length && g.elapsed < 30))) continue;
      if (ready && celebrate(state,g,subjects,present,notify)) {
        for (const p of guests) if (!present.includes(p)) release(p,g);
        g.guestIds = present.map(p => p.id);
        g.pendingIds = [];
        g.phase = "ceremony";
        g.elapsed = 0;
        changed = true;
        continue;
      }
    } else if (valid && !skipTravel && g.elapsed < ceremonySeconds) continue;
    if (wedding) for (const p of subjects) release(p,g);
    for (const id of g.guestIds) release(personById(state,id),g);
    state.gatherings.splice(state.gatherings.indexOf(g),1);
    changed = true;
  }
  return changed;
}
