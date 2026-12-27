import test from "node:test";
import assert from "node:assert/strict";
import { MeshBasicMaterial } from "../src/vendor/three.module.min.js";
import { buildings, jobs } from "../src/constants.js";
import { state as template } from "../src/state.js";
import { setScene, isScene } from "../src/scenes.js";
import { startMemorial } from "../src/gatherings.js";
import { characterAppearance } from "../src/characters.js";
import { createPeople } from "../src/people.js";
import { personTargets, roomSize } from "../src/spaces.js";
import { advanceMovement, hasArrived, worldDistance } from "../src/movement.js";
import { advanceCrimes, crimeDirective } from "../src/crime.js";
import { advanceActivities } from "../src/activities.js";
import { createSnapshot, decodeSnapshot } from "../src/persistence.js";
import { makeKit } from "../src/diorama/kit.js";
import { drawLife } from "../src/diorama/life.js";
import { screensWalker } from "../src/diorama/scene.js";
import { viewPitch } from "../src/diorama/projection.js";
import { toPercent, toPixels } from "../src/layout.js";
import { patrolView } from "../src/police-transport.js";

function practice(key) {
  const s = {...structuredClone(template), people:createPeople(15), activitySeconds:0};
  const shot = setScene(s,buildings,key);
  s.followId = shot?.subject?.id || null;
  return {s,shot};
}

function tick(s,seconds,random=()=>.2) {
  for(let i=0;i<Math.round(seconds*30);i++){
    s.activitySeconds+=1/30;
    const arrived=advanceMovement(s,personTargets(s,buildings),1000/30);
    advanceActivities(s,1/30,arrived);
    advanceCrimes(s,1/30,buildings,random);
  }
}
function actors(s) {
  const mat = new MeshBasicMaterial();
  const k = makeKit({paint:mat,shade:mat,light:mat,glass:mat,lamp:mat},true);
  const result = drawLife(k,s,[],()=>true,null,[],9);
  for (const m of k.group.children) {
    if (m.instanceMatrix) assert.ok(m.instanceMatrix.array.every(Number.isFinite));
  }
  return result;
}

test("each practice opening can be exported to a playable save",()=>{
  assert.equal(isScene("constructor"),false);
  assert.equal(isScene(null),false);
  for(const key of ["call","transport","patrol","wedding","memorial","fishing","kitchen","home"]) {
    const {s,shot}=practice(key);
    assert.ok(shot.subject?.alive || shot.building==="house-1");
    const loaded=decodeSnapshot(JSON.stringify(createSnapshot(s,buildings,jobs))).state;
    assert.equal(loaded.people.length,15,key);
    assert.equal(loaded.hour,s.hour,key);
    assert.ok(!loaded.running,key);
    const seen=actors(s);
    if (shot.subject) assert.ok(seen.some(a=>a.p===shot.subject),key);
    if (key==="home") assert.ok(s.people.slice(0,2).every(p=>p.locationId===shot.building));
  }
});

test("Ride to jail keeps the same officer, passenger and car through both doors, turns and reloads",()=>{
  let {s,shot}=practice("transport");
  const {officerId,robberId,outcome}=s.crimeEncounters[0];
  assert.equal(outcome,"surrendered");
  assert.equal(shot.subject.name,"Hana");
  assert.equal(s.people.find(p=>p.id===officerId).name,"Ari");
  const seen=new Set(), headings=new Set();
  let distance=0;
  for(let i=0;i<1200 && s.crimeEncounters.length;i++) {
    const c=s.crimeEncounters[0], car=patrolView(s,c);
    const {stage,elapsed}=c.transport;
    assert.equal(c.officerId,officerId);
    assert.equal(c.robberId,robberId);
    assert.ok(!car.driverSeated || car.prisonerSeated);
    assert.ok(car.distance>=distance);
    distance=car.distance;
    if(stage==="driving") {
      assert.ok(car.prisonerSeated && car.driverSeated);
      assert.equal(car.door+car.driverDoor,0);
      headings.add(car.facing);
    }
    const segment=stage==="driving" ? car.facing :
      stage==="boarding" || stage==="unloading" ? Math.floor(elapsed) : c.phase;
    const key=stage+"-"+segment;
    if(!seen.has(key)) {
      seen.add(key);
      const snapshot=JSON.stringify(createSnapshot(s,buildings,jobs));
      s={...decodeSnapshot(snapshot).state,running:false};
      const saved=s.crimeEncounters[0];
      assert.deepEqual(patrolView(s,saved),car);
      advanceMovement(s,personTargets(s,buildings),500);
      assert.deepEqual(patrolView(s,saved),car,"paused after restore");
      const people=actors(s);
      for(const [id,seated] of [[officerId,car.driverSeated],[robberId,car.prisonerSeated]]) {
        const riders=people.filter(a=>a.p.id===id);
        assert.equal(riders.length,1,key);
        const [actor]=riders;
        assert.equal(actor.rideHeight,seated ? 3.3 : undefined);
        assert.ok(worldDistance(toPercent(actor.x,actor.z),s.motion[id])<.001);
      }
      s.running=true;
    }
    tick(s,1/30);
  }
  assert.deepEqual([...headings],["east","north","west"]);
  assert.ok(seen.has("boarding-4") && seen.has("unloading-4") && seen.has("handoff-escort"));
  assert.equal(s.crimeEncounters.length,0);
  assert.ok(hasArrived(s,s.people.find(p=>p.id===robberId)));
  assert.equal(s.people.find(p=>p.id===officerId).status,"On Patrol");
});

test("an invalid car position cannot skip the ride or break the saved town",()=>{
  const {s}=practice("transport");
  tick(s,11);
  for (const invalid of [{distance:-1},{distance:1e6},{stage:"handoff"},{elapsed:9},{origin:{x:560,y:4}}]) {
    const save=JSON.parse(JSON.stringify(createSnapshot(s,buildings,jobs)));
    Object.assign(save.town.crimeEncounters[0].transport,invalid);
    assert.throws(()=>decodeSnapshot(JSON.stringify(save)),/police transport/);
  }
});

test("the responding officer escorts the disarmed suspect into jail before resuming patrol",()=>{
  const {s,shot}=practice("call");
  const c=s.crimeEncounters[0];
  assert.equal(c.weapon,"pistol");
  assert.equal(crimeDirective(s,s.people[5]).target.pose,"calling");
  assert.ok(!c.called);
  tick(s,1.8);
  assert.equal(c.called,true);
  assert.ok(!shot.subject.jailHoursRemaining);
  tick(s,3);
  assert.equal(c.confiscated,true);
  assert.equal(c.outcome,"surrendered");
  assert.equal(crimeDirective(s,shot.subject).target.pose,"cuffed");
  assert.equal(shot.subject.locationId,"jail-1");
  assert.ok(!hasArrived(s,shot.subject));
  const officer=s.people.find(p=>p.id===c.officerId);
  const previous=c.before[officer.id];
  tick(s,4);
  const [escort]=s.crimeEncounters;
  assert.equal(escort.phase,"escort");
  assert.equal(escort.robberId,shot.subject.id);
  assert.equal(escort.officerId,officer.id);
  assert.ok(!escort.victimId && !escort.witnessId);
  assert.notEqual(officer.status,previous.status);
  const pair=[shot.subject,officer].map(p=>s.motion[p.id]);
  const start={x:pair[0].x,y:pair[0].y};
  for(let frame=0;frame<30*30 && s.crimeEncounters.length;frame++) {
    const gap=worldDistance(...pair);
    const loading=["boarding","unloading"].includes(escort.transport.stage);
    assert.ok(gap>5 && gap<(loading?36:17),`escort spacing was ${gap} world pixels`);
    assert.ok(pair.every(m=>!m.vehicle && !m.waitingBus));
    tick(s,1/30);
  }
  assert.equal(s.crimeEncounters.length,0,"the escort completes");
  assert.ok(worldDistance(start,pair[0])>300 && escort.transport.distance>300,"they drive across town");
  const jail=buildings.find(b=>b.id==="jail-1");
  const [width,depth]=roomSize(jail);
  const center=toPixels(jail);
  for(const m of pair) {
    const {x,y}=toPixels(m);
    assert.ok(Math.abs(x-center.x)<width/2 && Math.abs(y-center.y)<depth/2,
      "both residents are inside at handoff");
  }
  assert.equal(officer.status,previous.status);
  assert.equal(officer.locationId,previous.locationId);
  assert.ok(shot.subject.jailHoursRemaining>0);
});
test("the same opening can lead to an exchange and a death",()=>{
  const {s,shot}=practice("call");
  const c=s.crimeEncounters[0];
  const rolls=[.98,.15,.19];
  tick(s,6,()=>rolls.shift()??.2);
  assert.equal(c.exchange,true);
  assert.equal(c.outcome,"robber-down");
  assert.equal(shot.subject.alive,false);
  assert.deepEqual(s.pendingCrimeDeaths,[shot.subject.id]);
  const memorial=startMemorial(s,shot.subject,buildings);
  assert.ok(memorial.guestIds.includes(s.people[7].id));
  assert.ok(memorial.guestIds.includes(s.people[13].id));
});
test("friends attend the wedding and mourners gather around a grave",()=>{
  const {s}=practice("memorial");
  assert.equal(s.gatherings[0].guestIds.length,5);
  assert.equal(s.gatherings[0].phase,"ceremony");
  assert.equal(actors(s).some(a=>!a.p.alive),false);
  const {s:w}=practice("wedding");
  assert.equal(w.gatherings[0].guestIds.length,8);
  assert.equal(w.people[4].partnerId,w.people[5].id);
  assert.equal(w.gatherings[0].phase,"ceremony");
});
test("patrol light follows the moving hand and points from the lens to the street",()=>{
  const {s,shot}=practice("patrol");
  function check() {
    const {lens,ray}=actors(s).find(a=>a.p===shot.subject).lamp;
    const foot=toPixels(s.motion[shot.subject.id]);
    assert.ok(lens.y>8 && lens.y<16);
    assert.ok(lens.x>foot.x+2 && lens.x<foot.x+10);
    assert.ok(ray.y<lens.y && ray.x>lens.x);
    return lens;
  }
  const first=check();
  assert.deepEqual(check(),first);
  tick(s,.4);
  assert.ok(first.distanceTo(check())>4);
  assert.ok(screensWalker({x:890,y:430},viewPitch(10),857,621,88,118));
  assert.ok(!screensWalker({x:890,y:430},viewPitch(1),857,621,88,118));
  assert.ok(!screensWalker({x:969,y:790},viewPitch(10),857,621,88,118));
});
test("practice meals are processed by the live kitchen and casts happen at the dock",()=>{
  const {s,shot}=practice("kitchen");
  tick(s,3);
  assert.match(shot.subject.serviceTask,/Cooking/);
  const {s:pond,shot:focus}=practice("fishing");
  tick(pond,2);
  assert.ok(focus.subject.fishing.elapsed>1.9);
  tick(pond,10);
  assert.ok(["miss","catch"].includes(focus.subject.fishing.result));
});

test("off-duty clothes preserve identity and older neighbors keep their haircut",()=>{
  const [p]=createPeople(1);
  const onShift=characterAppearance({...p,status:"On Patrol"});
  const home=characterAppearance({...p,status:"At home"});
  const older=characterAppearance({...p,ageDays:76*365});
  assert.equal(onShift.role,"police");
  assert.equal(home.role,"resident");
  assert.equal(home.hair,onShift.hair);
  assert.equal(home.hairstyle,older.hairstyle);
  assert.notEqual(older.hair,home.hair);
});
