// The east side of the mill pond has one public landing. Its planks are part
// of the mill lot, so the activity retires with that lot when a house replaces it.
import { buildingBounds, intersects, toPercent, toPixels } from "./layout.js";
import { recordMoment } from "./moments.js";
export const millLot = [904,700,178,350];
export const landing = {x:969,y:790};
export const bank = {x:996,y:790};
export const fishingStatus = "Fishing at the mill";
export const biteAt = 9, packAt = 15;
export function millAvailable(buildings) {
  const [x,y,w,d]=millLot;
  const lot={left:x-w/2,right:x+w/2,top:y-d/2,bottom:y+d/2};
  return !buildings.some(b=>intersects(lot,buildingBounds(b,3)));
}
export function atPier(p) {
  return !!p.fishing && p.alive && p.locationId==="town-square" && p.status===fishingStatus;
}
export function fishingTarget() {
  return {...toPercent(landing.x,landing.y),pose:"fishing",facing:"west",pier:true};
}
export function onLanding(motion) {
  if (!motion || motion.vehicle || motion.route?.length) return false;
  const pos = toPixels(motion);
  return Math.hypot(pos.x-landing.x,pos.y-landing.y) <= 1.51;
}
function onDuty(p,hour) {
  const j = p.job;
  return j && (j.starts < j.ends ? hour >= j.starts && hour < j.ends
    : hour >= j.starts || hour < j.ends);
}
export function canFish(state,p,buildings) {
  if (!p?.alive || p.isChild || p.sick || p.jailHoursRemaining || p.casinoVisit || p.mealOrder ||
      p.danceSpot!=null || p.hunger>=80 || p.energy<18 || state.motion?.[p.id]?.vehicle ||
      state.people.some(atPier) || !["At home","Relaxing","Socializing","Pandesal by the fountain","Heading home"].includes(p.status)) return false;
  return !onDuty(p,state.hour) && millAvailable(buildings);
}
export function goFishing(state,p,buildings) {
  // A conversation can replace a resident while the profile is still open.
  p=state.people.find(current=>current.id===p?.id);
  if (!canFish(state,p,buildings)) return false;
  if ([state.activeChat?.personId,state.activeChat?.otherId].includes(p.id)) state.activeChat=null;
  p.fishing={elapsed:0,started:state.day*24+state.hour};
  p.locationId="town-square";
  p.status=fishingStatus;
  return true;
}
function finish(p) {
  if (atPier(p)) {
    p.status="Heading home";
    p.locationId=p.homeId || "town-square";
  }
  delete p.fishing;
}
export function continueTrip(p,state,skip) {
  if (!p.fishing) return false;
  if (atPier(p) && !skip && state.day*24+state.hour-p.fishing.started<3 && !onDuty(p,state.hour))
    return true;
  finish(p);
  return false;
}
export function planFishing(state,buildings) {
  if (![7,17].includes(state.hour)) return;
  const free=state.people.filter(p=>canFish(state,p,buildings));
  // Prefer someone who can get there and cast before their next shift.
  const unhurried = free.filter(p => !onDuty(p,(state.hour+1)%24));
  const choices = unhurried.length ? unhurried : free;
  if (choices.length) goFishing(state,choices[state.day%choices.length],buildings);
}
export function advanceFishing(state,buildings,seconds,arrived,rng=Math.random) {
  if (!state.running || !(seconds>0)) return;
  for (const p of state.people) {
    if (!p.fishing) {
      if (p.status === "Heading home" && arrived.has(p.id)) p.status = p.homeId ? "At home" : "Relaxing";
      continue;
    }
    if (!atPier(p) || onDuty(p,state.hour) || !millAvailable(buildings)) {finish(p);continue;}
    if (!arrived.has(p.id) || !onLanding(state.motion?.[p.id])) continue;
    const trip=p.fishing;
    trip.elapsed+=seconds;
    if (trip.elapsed>=biteAt && !trip.result) {
      const caught=rng()<.64;
      trip.result=caught?"catch":"miss";
      p.happiness=Math.min(100,p.happiness+(caught?9:3));
      p.energy=Math.max(0,p.energy-2);
      if (caught) p.money+=6;
      recordMoment(state,{kind:"life",outcome:"fishing",personId:p.id,
        title:caught?"A tilapia at the mill":"The one that got away",
        detail:caught?p.name+" landed a tilapia and sold it to a neighbor for $6.":
          p.name+" lost the bait but enjoyed a quiet break at the pond.",
        amount:caught?6:0,mood:caught?"happy":"relieved",line:caught?"Got one!":"Just the bait, then."});
    }
    if (trip.elapsed>=packAt) finish(p);
  }
}
