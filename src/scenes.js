// Only a fresh practice town calls this module. It arranges the first frame,
// then hands control to the same simulation that runs a player's saved town.
import { goFishing } from "./fishing.js";
import { startWedding, startMemorial, advanceGatherings } from "./gatherings.js";
import { stageRobbery, advanceCrimes } from "./crime.js";
import { getRelationship } from "./relationships.js";
import { personTargets } from "./spaces.js";
import { toPercent } from "./layout.js";
import { isWorkHour } from "./simulation.js";
import { initialBusMotion } from "./transit.js";

const hours = {call:19,transport:9,patrol:21,wedding:17,memorial:17,fishing:17,kitchen:12,home:18};
export const isScene = key => Object.hasOwn(hours,key);
function place(s,p,x,y,facing) {
  const spot=toPercent(x,y);
  s.motion[p.id]={...spot,finalX:spot.x,finalY:spot.y,route:[],pose:"idle",facing,stationFacing:facing,
    locationId:p.locationId};
}
function bond(state,a,b) {
  Object.assign(getRelationship(state.relationships,a.id,b.id),{friendship:68,close:true});
}

export function setScene(s,buildings,key,notify) {
  if (!isScene(key)) return;
  s.hour=hours[key];
  s.motion={};
  s.nextStreetEvent=s.day*24+s.hour+1;
  s.nextConversationAt=22;
  const [ari,bea,cleo,dani,eli,faye,gio,hana,ivan,jia,kai,lina,mika,nico,ola]=s.people;
  for(const p of s.people) {
    const working=isWorkHour(p,s.hour);
    p.status=working ? p.job.title.includes("Police")?"At Police Station":
      p.job.title==="Bus Driver"?"Driving the town bus":"Working" : "At home";
    p.locationId=working?p.job.building:p.homeId;
  }
  let g, focus;
  if (key==="wedding") {
    for(const p of [ari,gio,jia,mika]) bond(s,eli,p);
    for(const p of [bea,hana,kai,ola]) bond(s,faye,p);
    Object.assign(getRelationship(s.relationships,eli.id,faye.id),{friendship:92,romance:85,close:true,crush:true});
    g=startWedding(s,eli,faye,buildings);
    focus={subject:eli,span:107,height:68};
  } else if (key==="memorial") {
    // One household and two close friends. Parents and children are invited
    // even when they have never built up a friendship score.
    Object.assign(ola,{alive:false,deathDay:s.day,ageDays:84*365,status:"Died of old age",
      locationId:"graveyard-1",partnerId:jia.id});
    jia.ageDays=76*365;
    eli.parentAId=ola.id;
    faye.parentAId=ola.id;
    bond(s,ola,bea);
    bond(s,ola,ari);
    g=startMemorial(s,ola,buildings);
    focus={subject:jia,span:78,height:58};
  } else if (key==="fishing") {
    goFishing(s,faye,buildings);
    focus={subject:faye,span:87,height:66,regular:true};
  } else if (key==="kitchen") {
    for(const customer of [ari,bea]) {
      customer.locationId="restaurant";
      customer.status="Ordering lunch";
      customer.hunger=69;
      customer.mealOrder={stage:"queued",elapsed:0,paid:false,seat:null};
    }
    focus={subject:hana,span:86,height:62};
  } else if (key==="home") {
    focus={building:"house-1"};
  }
  const targets=personTargets(s,buildings);
  for(const p of s.people) {
    const v=targets[p.id];
    s.motion[p.id]={...v,finalX:v.x,finalY:v.y,stationFacing:v.facing,locationId:p.locationId,route:[]};
    if (p===ivan && isWorkHour(p,s.hour)) s.motion[p.id]=initialBusMotion();
  }
  if(g) advanceGatherings(s,0,notify);
  if (key==="transport") {
    Object.assign(ari,{status:"On Patrol",locationId:"town-square"});
    place(s,ari,1303,975,"east");
    place(s,hana,1312,975,"east");
    place(s,eli,1330,975,"west");
    // Resolve the surrender before the first frame. From the arrest onward
    // the normal case, car, traffic and jail admission run in real time.
    if (stageRobbery(s,hana,eli,buildings,()=>.6)) {
      for (const dt of [.015,.7,.02,1.1]) advanceCrimes(s,dt,buildings,()=>.2);
    }
    focus={subject:hana,span:115,height:78,regular:true};
  }
  if (key==="call" || key==="patrol") {
    Object.assign(cleo,{status:"On Patrol",locationId:"town-square"});
    // This stretch of pavement runs past the school, east of the crossing.
    place(s,cleo,832,426,"east");
    s.motion[cleo.id].patrolIndex=1;
    if (key==="call") {
      // These ties also drive the guest list if the incident ends in a loss.
      bond(s,jia,hana);
      bond(s,jia,nico);
      bond(s,cleo,ari);
      bond(s,cleo,bea);
      bond(s,eli,mika);
      place(s,jia,1096,426,"east");
      place(s,eli,1114,426,"west");
      place(s,faye,1131,418,"west");
      // Stage a pistol encounter. The call, dispatch, travel and resolution
      // are live, and replaying it can lead to a different outcome.
      if (stageRobbery(s,jia,eli,buildings,()=>.12)) advanceCrimes(s,.015,buildings);
      focus={subject:jia,span:90,height:64};
    } else focus={subject:cleo,span:64,height:51};
  }
  s.selectedId=focus.subject?.id ?? null;
  return focus;
}
