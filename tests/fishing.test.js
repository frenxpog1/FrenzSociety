import test from "node:test";
import assert from "node:assert/strict";
import { buildings, jobs } from "../src/constants.js";
import { toPixels, toPercent, placementIssue } from "../src/layout.js";
import { createPeople } from "../src/people.js";
import { personTargets } from "../src/spaces.js";
import { advanceMovement, hasArrived } from "../src/movement.js";
import { updatePerson } from "../src/simulation.js";
import { advanceActivities, residentActivity } from "../src/activities.js";
import { createSnapshot, decodeSnapshot } from "../src/persistence.js";
import {
  canFish, goFishing, atPier, advanceFishing, continueTrip, millAvailable,
  planFishing, landing, bank, biteAt, packAt, onLanding,
} from "../src/fishing.js";

function town() {
  const s = { day:1,hour:7,running:true,speed:1,people:createPeople(20),motion:{},
    relationships:{},moments:[],townTreasury:0,casinoBankroll:5000,deathAge:82,
    populationSize:20,resumeDelay:0,activitySeconds:0 };
  const targets = personTargets(s, buildings);
  for (const p of s.people) {
    Object.assign(p,{money:100,hunger:10,energy:80,happiness:88,gamblingAddiction:0,isCareerCriminal:false});
    const t=targets[p.id];
    s.motion[p.id]={...t,finalX:t.x,finalY:t.y,locationId:p.locationId,route:[]};
  }
  return s;
}
const backup = s => createSnapshot(s,buildings,jobs);
const reload = data => ({...decodeSnapshot(JSON.stringify(data)).state, running:true});
const house = {type:"home",id:"new-home",...toPercent(904,635)};
const replacement = [...buildings,house];

function walk(s,p) {
  const m = s.motion[p.id];
  let passedBank = false;
  for (let i=0; i<950; i++) {
    const arrived = advanceMovement(s,personTargets(s,buildings),100);
    const {x,y} = toPixels(m);
    if (Math.hypot(x-bank.x,y-bank.y) < 6) passedBank = true;
    // Crossing straight from the west sidewalk to the planks cuts through
    // the middle of the pond. Only the final wooden landing is over water.
    if (y > 750 && y < 810 && x > 875 && x < 975)
      assert.ok(x >= landing.x-1 && Math.abs(y-landing.y)<1, p.name+" walked into the pond");
    if (arrived.has(p.id)) {
      assert.ok(passedBank);
      assert.ok(hasArrived(s,p));
      return arrived;
    }
  }
  assert.fail(p.name+" did not arrive");
}

test("manual trips use the east bank in both directions from homes on either side of the mill", () => {
  for (const index of [0,7,12,15,19]) {
    const s=town(), p=s.people[index];
    p.job=null;
    assert.ok(goFishing(s,p,buildings));
    assert.equal(residentActivity(s,p),"Heading to the mill pond");
    const arrived=walk(s,p);
    assert.ok(onLanding(s.motion[p.id]));
    assert.equal(s.motion[p.id].stationFacing,"west");
    assert.equal(residentActivity(s,p),"Casting a line");
    advanceFishing(s,buildings,packAt,arrived,()=>1);
    assert.equal(p.fishing,undefined);
    assert.equal(p.locationId,p.homeId);
    advanceActivities(s,.1,walk(s,p));
    assert.equal(residentActivity(s,p),"At home");
  }
});

test("a square resident cannot cast from the fountain and must return along the landing", () => {
  const s=town(), p=s.people[4];
  Object.assign(p,{job:null,homeId:null,locationId:"town-square",status:"Relaxing"});
  const t=personTargets(s,buildings)[p.id];
  s.motion[p.id]={...t,finalX:t.x,finalY:t.y,locationId:p.locationId,route:[]};
  assert.ok(goFishing(s,p,buildings));
  assert.equal(residentActivity(s,p),"Heading to the mill pond");
  advanceFishing(s,buildings,25,new Set([p.id]),()=>0);
  assert.equal(p.fishing.elapsed,0);
  assert.equal(p.money,100);
  const arrived=walk(s,p);
  advanceFishing(s,buildings,packAt,arrived,()=>1);
  walk(s,p);
  assert.ok(!onLanding(s.motion[p.id]));
});

test("day and night shifts, health, paid activities and the single landing govern fishing availability", () => {
  const s=town(), [day,,night,,clerk]=s.people;
  assert.equal(canFish(s,day,buildings),false);
  assert.ok(canFish(s,night,buildings));
  s.hour=23;
  assert.ok(canFish(s,day,buildings));
  assert.equal(canFish(s,night,buildings),false);
  s.hour=3;
  assert.equal(canFish(s,night,buildings),false);
  s.hour=7;
  for (const reason of [{alive:false},{isChild:true},{sick:true},{energy:17},{hunger:80},
    {jailHoursRemaining:2},{mealOrder:{paid:true}},{casinoVisit:"regular"},{danceSpot:0},
    {status:"Mourning"},{status:"Attending Wedding"},{status:"Calling the police"}])
    assert.equal(canFish(s,{...clerk,...reason},buildings),false);
  s.activeChat={otherId:clerk.id};
  assert.ok(goFishing(s,clerk,buildings));
  assert.equal(s.activeChat,null);
  assert.ok(!goFishing(s,night,buildings));
  assert.ok(continueTrip(clerk,s,false));
  s.hour=9;
  assert.equal(continueTrip(clerk,s,false),false);
  assert.equal(clerk.fishing,undefined);
  assert.ok(goFishing(s,night,buildings));
  s.hour+=3;
  assert.ok(!continueTrip(night,s,false));
});

test("construction retires the landing, and pausing or skipping a cast cannot award money", () => {
  assert.equal(placementIssue(house,buildings),null);
  assert.ok(millAvailable(buildings));
  assert.ok(!millAvailable(replacement));
  const s=town(), p=s.people[5];
  assert.ok(!goFishing(s,p,replacement));
  assert.ok(goFishing(s,p,buildings));
  const arrived=walk(s,p);
  s.running=false;
  advanceFishing(s,buildings,15,arrived,()=>0);
  assert.equal(p.fishing.elapsed,0);
  s.running=true;
  advanceActivities(s,15,arrived,true);
  assert.equal(continueTrip(p,s,true),false);
  assert.equal(p.fishing,undefined);
  assert.ok(goFishing(s,p,buildings));
  advanceFishing(s,replacement,15,arrived,()=>0);
  assert.equal(p.fishing,undefined);
  assert.equal(p.money,100);
  assert.equal(s.moments.length,0);
});

for (const result of ["catch","miss"]) test("a "+result+" resolves once, even after reloading the trip before and after the bite", () => {
  const s=town(), p=s.people[7];
  assert.ok(goFishing(s,p,buildings));
  advanceMovement(s,personTargets(s,buildings),100);
  const trip=reload(backup(s)), angler=trip.people[7];
  const arrived=walk(trip,angler);
  let draws=0;
  const rng=()=>{ draws++; return result==="catch" ? .639 : .64; };
  advanceFishing(trip,buildings,biteAt-.1,arrived,rng);
  assert.equal(residentActivity(trip,angler),"Waiting for a bite");
  assert.equal(draws,0);
  const restored=reload(backup(trip)), resident=restored.people[7];
  advanceFishing(restored,buildings,.2,arrived,rng);
  assert.equal(resident.fishing.result,result);
  assert.match(residentActivity(restored,resident), result==="catch" ? /tilapia/ : /empty line/);
  const after=reload(backup(restored)), same=after.people[7];
  advanceFishing(after,buildings,packAt,arrived,rng);
  advanceFishing(after,buildings,packAt,arrived,rng);
  assert.equal(draws,1);
  assert.equal(same.fishing,undefined);
  assert.equal(same.money,result==="catch" ? 106 : 100);
  assert.equal(same.happiness,result==="catch" ? 97 : 91);
  assert.equal(same.energy,78);
  assert.equal(after.moments.length,1);
  assert.equal(after.moments[0].outcome,"fishing");
  assert.equal(after.moments[0].amount,result==="catch" ? 6 : 0);
});

test("a duplicate landing, impossible catch, or future trip cannot enter a saved town", () => {
  const s=town();
  assert.ok(goFishing(s,s.people[7],buildings));
  const invalid=structuredClone(backup(s));
  const [other]=invalid.town.people, p=invalid.town.people[7];
  p.fishing.result="catch";
  assert.throws(()=>reload(invalid),/fishing/);
  delete p.fishing.result;
  p.fishing.started++;
  assert.throws(()=>reload(invalid),/fishing/);
  p.fishing.started--;
  Object.assign(other,{status:p.status,locationId:p.locationId,fishing:{...p.fishing}});
  assert.throws(()=>reload(invalid),/Duplicate fishing/);
});

test("ordinary hourly routines send a free resident fishing at seven and seventeen without a scene override", () => {
  const original=Math.random;
  try {
    Math.random=()=>.55;
    for (const hour of [7,17]) {
      const s=town();
      s.hour=hour-1;
      planFishing(s,buildings);
      assert.ok(!s.people.some(atPier));
      s.hour=hour;
      s.people=s.people.map(p=>updatePerson(p,s,()=>{}));
      planFishing(s,buildings);
      const anglers=s.people.filter(atPier);
      assert.equal(anglers.length,1);
      const [p]=anglers;
      assert.notEqual(p.job?.starts,hour+1);
      const before=p.money;
      for (let tick=0;tick<840 && p.fishing;tick++) {
        if (tick && tick%280===0) {
          s.hour++;
          if (!continueTrip(p,s,false)) break;
        }
        const arrived=advanceMovement(s,personTargets(s,buildings),100);
        advanceActivities(s,.1,arrived);
      }
      assert.equal(p.money,before+6);
      assert.equal(p.fishing,undefined);
      assert.equal(s.moments.filter(m=>m.outcome==="fishing").length,1);
    }
  } finally { Math.random=original; }
});

test("a profile retained across an interaction checks and updates the current resident", () => {
  const s=town(), profile=s.people[4];
  s.people[4]={...profile,status:"Attending Wedding"};
  assert.ok(!goFishing(s,profile,buildings));
  s.people[4]={...profile,status:"Relaxing"};
  assert.ok(goFishing(s,profile,buildings));
  assert.ok(atPier(s.people[4]));
  assert.equal(profile.fishing,undefined);
});
