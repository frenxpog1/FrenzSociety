import { parkStreet } from "../diorama/scene.js";
import { buildingDoor, toPercent, toPixels } from "../layout.js";
import { commuteRoute } from "../navigation.js";
import { personTargets } from "../spaces.js";
import { isWorkHour } from "../simulation.js";
import { saveTranscript } from "../dialogue.js";
import { recordMoment } from "../moments.js";

// A practice-only starting situation. Replay keeps the original actors and
// never rewinds the simulation or inserts another transcript.
export function eveningOpening(state, buildings) {
  const pair = ["person-5","person-6"].map(id => state.people.find(p => p.id === id));
  if (!pair.every(p => p?.alive)) return null;
  state.hour = 18;
  state.hourProgress = 19600;
  state.running = false;
  state.motion = {};
  for (const p of state.people) {
    const working = isWorkHour(p,state.hour);
    p.locationId = working ? p.job.building : p.homeId ?? "town-square";
    p.status = working ? "Working" : "At home";
    if (working && p.job.title.includes("Police")) p.status = "At Police Station";
  }
  const targets = personTargets(state,buildings);
  for (const p of state.people) {
    const target = targets[p.id];
    state.motion[p.id] = { ...target, finalX:target.x, finalY:target.y, route:[],
      stationFacing:target.facing, locationId:p.locationId };
  }
  for (const [i,p] of pair.entries()) {
    // Seed a walking route for both. The regular commute dispatcher could
    // otherwise hand one of the walkers a car immediately after the scene.
    const pos = toPercent(parkStreet.x + (i ? 7 : -7),parkStreet.y);
    const home = buildings.find(b => b.id === p.locationId);
    const route = commuteRoute(toPixels(pos),buildingDoor(home),buildings);
    const {x,y} = targets[p.id];
    route.push({x:home.x,y},{x,y});
    state.motion[p.id] = { ...pos, finalX:x, finalY:y, route, pose:"idle",
      stationFacing:i ? "west" : "east", locationId:home.id };
  }
  const lines = [
    "The last jeepney left at six.",
    "I know. I watched it go.",
    "Then what are you waiting for?",
    "You. I figured we could walk home together.",
  ].map((text,i) => ({ speaker:pair[i%2].name,text }));
  saveTranscript(state,...pair,lines);
  const entry = recordMoment(state,{
    kind:"chat", personId:pair[0].id, otherId:pair[1].id, placeId:"town-square",
    title:"Last trip", detail:"Park Street · " + pair[1].name + " waited for " + pair[0].name + ".",
    ...toPercent(parkStreet.x,parkStreet.y), lines, mood:"happy",
  });
  state.selectedId = pair[0].id;
  state.nextConversationAt = 12;
  return { pair:structuredClone(pair), lines:entry.lines };
}
