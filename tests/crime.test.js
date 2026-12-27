import test from 'node:test';
import assert from 'node:assert/strict';
import { startRobbery, advanceCrimes, nearbyVictim, respondingOfficer, crimeDirective, surrenderChance, skipCrimeScenes, shotAge, crimeDistance } from '../src/crime.js';
import { liveIncidents } from '../src/incidents.js';
import { advanceMovement, hasArrived } from '../src/movement.js';
import { residentActivity } from '../src/activities.js';
import { patrolView } from '../src/police-transport.js';
import { personTargets } from '../src/spaces.js';
import { buildings, jobs } from '../src/constants.js';
import { toPercent, buildingDoor } from '../src/layout.js';
import { createPeople } from '../src/people.js';
import { createSnapshot, decodeSnapshot } from '../src/persistence.js';
import { shotPulse, drawCrimeEffects } from '../src/crime-art.js';

function fixture(cop=true) {
  const people=createPeople(15).slice(0,3);
  people.forEach((p,i)=>Object.assign(p,{alive:true,isChild:false,money:i===1?300:50,happiness:50,
    locationId:'town-square',status:i===2?'On Patrol':'Walking',job:null,mealOrder:undefined,jailHoursRemaining:0,isSerialKiller:false,robberyConfidence:0}));
  people[2].job={...jobs.find(j=>j.name==='Police Officer (Day)'),title:'Police Officer (Day)',starts:6,ends:18};
  const state={people,day:3,hour:12,running:true,speed:1,activitySeconds:0,motion:{},relationships:{},
    eventLog:[],recentEvents:[],conversations:[],townTreasury:100,casinoBankroll:5000,deaths:0,
    deathAge:82,populationSize:15,resumeDelay:0,pauseForEvents:false};
  [[660,426],[716,426],cop?[580,426]:[2100,1400]].forEach(([x,y],i)=>{
    state.motion[people[i].id]={...toPercent(x,y),locationId:'town-square',route:[],facing:'east',pose:'idle'};
  });
  return {state,r:people[0],v:people[1],o:people[2]};
}
function begin(f,rng=()=>.9) {
  assert.equal(startRobbery(f.state,f.r.id,f.v.id,buildings,rng),true);
  return f.state.crimeEncounters[0];
}
function reachThreat(f) {
  for(let i=0;i<150&&f.state.crimeEncounters[0]?.phase==='approach';i++) {
    advanceMovement(f.state,personTargets(f.state,buildings),16);
    advanceCrimes(f.state,.016,buildings,()=>.9);
  }
  assert.equal(f.state.crimeEncounters[0].phase,'threat');
}
function confront(f,rng) {
  for(let i=0;i<500&&f.state.crimeEncounters[0]?.phase!=='confront';i++) {
    advanceMovement(f.state,personTargets(f.state,buildings),16);
    advanceCrimes(f.state,.016,buildings,rng);
  }
  assert.equal(f.state.crimeEncounters[0]?.phase,'confront');
}
const encode = s => JSON.stringify(createSnapshot(s,buildings,jobs,new Date('2026-11-05T00:00:00Z')));

function passerby(f,x=730,y=426) {
  const witness = { ...createPeople(4)[3], job:null, status:'Walking', locationId:'town-square' };
  f.state.people.push(witness);
  f.state.motion[witness.id]={...toPercent(x,y),route:[],locationId:'town-square'};
  return witness;
}

test('a witness phones the station, dispatch uses the door and custody starts only on arrival',()=>{
  const f=fixture(false), witness=passerby(f), station=buildings.find(b=>b.type==='police');
  f.o.locationId=station.id;
  f.o.status='At Police Station';
  Object.assign(f.state.motion[f.o.id],{x:station.x,y:station.y,locationId:station.id});
  begin(f,()=>0);reachThreat(f);
  const {state}=f, [c]=state.crimeEncounters;
  assert.equal(c.witnessId,witness.id);
  assert.equal(crimeDirective(state,witness).target.pose,'calling');
  assert.match(liveIncidents(state,buildings)[0].detail,/calling the police/);
  advanceCrimes(state,.7,buildings);
  assert.equal(c.officerId,null);
  const saved=decodeSnapshot(encode(state)).state;
  assert.equal(crimeDirective(saved,witness).target.pose,'calling');
  advanceCrimes(state,1,buildings);
  assert.equal(c.called,true);
  assert.equal(c.officerId,f.o.id);
  assert.match(liveIncidents(state,buildings)[0].detail,/is on the way/);
  assert.equal(state.moments[0].lines[0].speaker,witness.name);
  assert.equal(f.r.jailHoursRemaining,0);
  advanceMovement(state,personTargets(state,buildings),16);
  const door=buildingDoor(station);
  assert.deepEqual(state.motion[f.o.id].route[0],toPercent(door.x,door.y));
  confront(f,()=>0);
  assert.ok(crimeDistance(state.motion[f.o.id],state.motion[f.r.id])<45);
  assert.equal(c.outcome,'surrendered');
  advanceMovement(state,personTargets(state,buildings),800);
  assert.ok(crimeDistance(state.motion[f.o.id],state.motion[f.r.id])<11);
  advanceCrimes(state,1.1,buildings,()=>0);
  assert.equal(c.confiscated,true);
  assert.equal(crimeDirective(state,f.r).weapon,null);
  assert.equal(crimeDirective(state,f.r).target.pose,'cuffed');
  assert.equal(crimeDirective(state,f.o).target.pose,'arrest');
  assert.match(state.moments[0].detail,/called the police.*secured the pistol as evidence/);
  assert.deepEqual(state.moments[0].lines.map(line=>line.speaker),[witness.name,'Dispatch']);
  assert.equal(decodeSnapshot(encode(state)).state.crimeEncounters[0].confiscated,true);
  advanceCrimes(state,3,buildings);
  assert.equal(witness.status,'Walking');
  assert.equal(f.v.status,'Shaken after robbery');
  assert.equal(state.crimeEncounters[0].phase,'escort');
  assert.deepEqual(liveIncidents(state,buildings),[]);
  assert.equal(residentActivity(state,f.o),'Escorting '+f.r.name+' to the patrol car');
  assert.equal(residentActivity(state,f.r),'Going to the patrol car with Officer '+f.o.name);
  advanceMovement(state,personTargets(state,buildings),16);
  assert.ok(state.motion[f.r.id].route.length);
  for(let i=0;i<300&&state.crimeEncounters.length;i++) {
    advanceMovement(state,personTargets(state,buildings),100);
    advanceCrimes(state,.1,buildings);
  }
  assert.ok(hasArrived(state,f.r));
  assert.equal(f.o.status,'At Police Station');
  assert.equal(f.o.locationId,station.id);
  assert.ok(crimeDistance(state.motion[f.r.id],buildings.find(b=>b.type==='jail'))<50);
});

test('a wall breaks sight, and guests at family gatherings stay out of a robbery',()=>{
  for(const status of ['Walking','Mourning','Getting Married','Attending Wedding']){
    const f=fixture(false), witness=passerby(f,700,292);
    witness.status=status;
    f.state.motion[f.r.id]=toPercent(698,426);
    const map=status==='Walking'?[...buildings,{id:'block',type:'home',...toPercent(700,356)}]:buildings;
    assert.ok(startRobbery(f.state,f.r.id,f.v.id,map));
    advanceCrimes(f.state,.1,map);
    assert.equal(f.state.crimeEncounters[0].witnessId,null);
    assert.equal(witness.status,status);
    assert.equal(f.state.reactions[witness.id],undefined);
  }
});

test('a blocked or absent responder cannot arrest anyone remotely',()=>{
  const f=fixture(false);
  passerby(f);const c=begin(f);reachThreat(f);
  advanceCrimes(f.state,2,buildings);
  assert.equal(c.phase,'respond');
  advanceCrimes(f.state,17,buildings,()=>.9);
  assert.equal(c.outcome,'escaped');
  assert.equal(c.officerId,null);
  assert.equal(f.r.jailHoursRemaining,0);
  assert.equal(f.o.status,'On Patrol');
});

test('two distinct shots share the encounter clock, and the outcome applies once after restore',()=>{
  for(const [roll,outcome] of [[.04,'officer-down'],[.3,'robber-down'],[.9,'arrested']]) {
    const f=fixture(), c=begin(f,()=>.12);
    reachThreat(f);
    const sequence=[.95,.01,roll];
    confront(f,()=>sequence.shift());
    assert.equal(c.outcome,outcome);
    assert.equal(c.exchange,true);
    assert.equal(c.shotBy,f.r.id);
    assert.equal(shotAge(c),0);
    assert.equal(shotPulse(c),true);
    advanceCrimes(f.state,.35,buildings);
    assert.equal(shotPulse(c),false);
    const saved={...decodeSnapshot(encode(f.state)).state,running:true};
    advanceCrimes(saved,.18,buildings);
    const [exchange]=saved.crimeEncounters;
    assert.equal(exchange.shotBy,f.o.id);
    assert.equal(exchange.shotTarget,f.r.id);
    assert.equal(shotPulse(exchange),true);
    assert.ok(shotAge(exchange)<.02);
    assert.ok(saved.people.every(p=>p.alive));
    const victim=outcome==='officer-down'?saved.people[2]:saved.people[0];
    saved.people[1].partnerId=victim.id;
    const [event]=advanceCrimes(saved,1,buildings,()=>.5);
    assert.match(event.message,/opened fire.*returned fire/);
    if(outcome==='arrested') {
      assert.equal(victim.jailHoursRemaining,120);
      assert.equal(exchange.confiscated,true);
    } else {
      assert.deepEqual(saved.pendingCrimeDeaths,[victim.id]);
      assert.equal(victim.partnerId,saved.people[1].id);
      assert.equal(saved.people[1].partnerId,null);
      assert.equal(victim.alive,false);
    }
    const replay={...decodeSnapshot(encode(saved)).state,running:true};
    assert.deepEqual(advanceCrimes(replay,4,buildings),[]);
    assert.equal(replay.moments.filter(m=>m.outcome===outcome).length,1);
  }
});

test('only nearby available outdoor adults can participate, once each',()=>{
  const f=fixture();
  assert.equal(nearbyVictim(f.state,f.r,f.v,buildings),true);
  assert.equal(nearbyVictim(f.state,f.r,{...f.v,isChild:true},buildings),false);
  assert.equal(nearbyVictim(f.state,f.r,{...f.v,fishing:{}},buildings),false);
  assert.equal(nearbyVictim(f.state,f.r,{...f.v,jailHoursRemaining:4},buildings),false);
  const m=f.state.motion[f.v.id];
  f.state.motion[f.v.id]=toPercent(2000,1400);
  assert.equal(nearbyVictim(f.state,f.r,f.v,buildings),false);
  f.state.motion[f.v.id]={x:buildings[0].x,y:buildings[0].y};
  assert.equal(nearbyVictim(f.state,f.r,f.v,buildings),false);
  f.state.motion[f.v.id]=m;begin(f);
  assert.equal(startRobbery(f.state,f.r.id,f.v.id,buildings),false);
});
test('a nearby officer physically arrives before a nervous robber surrenders and goes to jail',()=>{
  const f=fixture(),c=begin(f,()=>.1),money=f.v.money;
  reachThreat(f);
  advanceCrimes(f.state,.7,buildings,()=>0);
  assert.equal(c.phase,'respond');assert.equal(c.officerId,f.o.id);
  assert.equal(f.r.jailHoursRemaining,0);assert.equal(f.v.money,money);
  assert.equal(crimeDirective(f.state,f.v).target.pose,'frightened');
  confront(f,()=>0);
  assert.equal(c.outcome,'surrendered');assert.equal(c.shotBy,null);assert.equal(shotPulse(c),false);
  assert.equal(crimeDirective(f.state,f.r).target.pose,'surrender');
  assert.equal(crimeDirective(f.state,f.r).weapon,null);
  assert.equal(f.r.jailHoursRemaining,0,'sentence follows the surrender animation');
  const events=advanceCrimes(f.state,1.1,buildings,()=>0);
  assert.equal(events.length,1);assert.match(events[0].message,/surrendered/);
  assert.equal(f.r.locationId,'jail-1');assert.equal(f.r.jailHoursRemaining,72);assert.equal(f.v.money,money);
  assert.equal(advanceCrimes(f.state,.2,buildings).length,0);
  advanceCrimes(f.state,3,buildings);
  assert.equal(f.state.crimeEncounters[0].phase,'escort');
  assert.equal(crimeDirective(f.state,f.r),null,'the confrontation is over');
  advanceMovement(f.state,personTargets(f.state,buildings),16);
  assert.equal(f.state.motion[f.r.id].mode,'escort');
  assert.equal(f.state.motion[f.o.id].mode,'escort');
  assert.equal(f.r.locationId,'jail-1');
});

test('the suspect waits for the officer after shots, then both stay together through pause and reload',()=>{
  const f=fixture(), c=begin(f,()=>0);
  reachThreat(f);
  const rolls=[.99,.01,.9];
  confront(f,()=>rolls.shift());
  assert.equal(c.outcome,'arrested');
  assert.ok(c.exchange);
  const {state,r,o}=f;
  advanceCrimes(state,1.6,buildings);
  advanceCrimes(state,3,buildings);
  const origin={...state.motion[r.id]};
  advanceMovement(state,personTargets(state,buildings),16);
  assert.equal(crimeDistance(origin,state.motion[r.id]),0);
  assert.equal(respondingOfficer(state,{robberId:r.id,called:true},buildings),null);
  for(let i=0;i<22;i++)advanceMovement(state,personTargets(state,buildings),80);
  assert.ok(crimeDistance(origin,state.motion[r.id])>20);
  state.running=false;
  const saved=encode(state);
  advanceMovement(state,personTargets(state,buildings),500);
  advanceCrimes(state,30,buildings);
  assert.equal(encode(state),saved);
  const restored={...decodeSnapshot(saved).state,running:true,speed:10};
  restored.people.reverse();
  const prisoner=restored.people.find(p=>p.id===r.id), cop=restored.people.find(p=>p.id===o.id);
  assert.equal(residentActivity(restored,prisoner),residentActivity(state,r));
  let rode=false;
  for(let i=0;i<240&&restored.crimeEncounters.length;i++) {
    advanceMovement(restored,personTargets(restored,buildings),33);
    const distance=crimeDistance(restored.motion[r.id],restored.motion[o.id]);
    const ride=restored.crimeEncounters[0];
    if(ride.transport.stage==='driving') {
      const car=patrolView(restored,ride);
      assert.ok(car.driverSeated && car.prisonerSeated);
      assert.ok(Math.abs(distance-Math.hypot(8.8,10))<.001);
      rode=true;
    } else assert.ok(distance<36);
    assert.deepEqual(advanceCrimes(restored,.1,buildings),[]);
  }
  assert.ok(rode);
  assert.ok(hasArrived(restored,prisoner));
  assert.equal(prisoner.jailHoursRemaining,120);
  assert.equal(cop.status,'On Patrol');
  assert.equal(restored.moments.filter(m=>m.outcome==='arrested').length,1);
  advanceMovement(restored,personTargets(restored,buildings),16);
  const exit=buildingDoor(buildings.find(b=>b.type==='jail'));
  assert.deepEqual(restored.motion[o.id].route[0],toPercent(exit.x,exit.y));
  const invalid=JSON.parse(saved);
  delete invalid.town.motion[o.id];
  assert.throws(()=>decodeSnapshot(JSON.stringify(invalid)),/escort/);
  invalid.town.crimeEncounters[0].officerId=r.id;
  assert.throws(()=>decodeSnapshot(JSON.stringify(invalid)),/crime encounter/);
  assert.deepEqual(skipCrimeScenes(state),[]);
  assert.equal(state.crimeEncounters.length,0);
  assert.equal(o.status,'On Patrol');
  assert.equal(r.jailHoursRemaining,120);
});
test('an old save from a solo jail walk resumes inside without replaying the arrest',()=>{
  const {state,r,o}=fixture();
  Object.assign(r,{status:'Arrested',locationId:'jail-1',jailHoursRemaining:72});
  const target=personTargets(state,buildings)[r.id];
  Object.assign(state.motion[r.id],{locationId:r.locationId,route:[target],finalX:target.x,finalY:target.y});
  const loaded=decodeSnapshot(encode(state)).state;
  const prisoner=loaded.people.find(p=>p.id===r.id);
  assert.ok(hasArrived(loaded,prisoner));
  assert.deepEqual([loaded.motion[r.id].x,loaded.motion[r.id].y],[target.x,target.y]);
  assert.equal(residentActivity(loaded,prisoner),'In Jail (72h left)');
  assert.equal(loaded.people.find(p=>p.id===o.id).status,'On Patrol');
  assert.equal(loaded.moments.length,0);
});

test('following Hana at walking pace keeps the same officer across Willow Avenue and through the jail door',()=>{
  const f=fixture(), {state,r,o,v}=f;
  r.name='Hana';
  state.followId=r.id;
  state.walkAlong=true;
  Object.assign(state.motion[r.id],toPercent(1356,975));
  Object.assign(state.motion[v.id],toPercent(1374,975));
  Object.assign(state.motion[o.id],toPercent(1330,975));
  begin(f);
  let frames=0, driving=0;
  const stages=new Set();
  for(let i=0;i<1600 && state.crimeEncounters.length;i++) {
    advanceMovement(state,personTargets(state,buildings),100);
    advanceCrimes(state,.03,buildings,()=>.2);
    if(state.crimeEncounters[0]?.phase!=='escort')continue;
    assert.equal(state.crimeEncounters[0].officerId,o.id);
    const {stage}=state.crimeEncounters[0].transport;
    stages.add(stage);
    assert.match(residentActivity(state,o),/Hana/);
    if(stage==='driving') {
      assert.equal(residentActivity(state,o),'Driving Hana to Town Jail');
      assert.match(residentActivity(state,r),/back seat/);
      driving++;
    }
    assert.ok(crimeDistance(state.motion[o.id],state.motion[r.id])<36);
    frames++;
  }
  assert.ok(frames>500 && driving>150);
  assert.deepEqual([...stages],['pickup','boarding','driving','unloading','handoff']);
  assert.equal(state.crimeEncounters.length,0);
  assert.ok(hasArrived(state,r));
  assert.equal(r.locationId,'jail-1');
});

test('confidence influences surrender odds and neither far nor off-duty police can arrest',()=>{
  assert.ok(surrenderChance({robberyConfidence:0})>surrenderChance({robberyConfidence:20}));
  assert.ok(surrenderChance({isSerialKiller:true})<surrenderChance({}));
  const f=fixture(false),c=begin(f);reachThreat(f);
  assert.equal(respondingOfficer(f.state,c,buildings),null);
  f.state.motion[f.o.id]=toPercent(670,426);f.state.hour=23;
  assert.equal(respondingOfficer(f.state,c,buildings),null);
  advanceCrimes(f.state,4,buildings,()=>.9);
  assert.equal(c.outcome,'escaped');assert.equal(c.officerId,null);
});
test('escape transfers only available money once, including after a saved aftermath',()=>{
  const f=fixture(false),c=begin(f);f.v.money=12;reachThreat(f);confront(f,()=>.9);
  const total=f.r.money+f.v.money;
  advanceCrimes(f.state,1.1,buildings,()=>.9);
  assert.equal(c.amount,12);assert.equal(f.v.money,0);assert.equal(f.r.money+f.v.money,total);
  const restored={...decodeSnapshot(encode(f.state)).state,running:true};
  advanceCrimes(restored,4,buildings,()=>0);
  assert.equal(restored.people.find(p=>p.id===f.r.id).money,f.r.money);
  assert.equal(restored.crimeEncounters.length,0);
});
test('pause and unfinished save round trips preserve the scene without applying its result',()=>{
  const f=fixture(),c=begin(f);reachThreat(f);confront(f,()=>0);
  f.state.running=false;
  const before=encode(f.state);
  assert.deepEqual(advanceCrimes(f.state,10,buildings),[]);assert.equal(encode(f.state),before);
  const restored={...decodeSnapshot(before).state,running:true};
  assert.equal(restored.crimeEncounters[0].outcome,'surrendered');
  advanceCrimes(restored,1.1,buildings,()=>0);
  assert.equal(restored.people.find(p=>p.id===f.r.id).jailHoursRemaining,72);
  assert.equal(c.phase,'confront');
  const old=JSON.parse(before);delete old.town.crimeEncounters;
  assert.deepEqual(decodeSnapshot(JSON.stringify(old)).state.crimeEncounters,[]);
});
test('a timed-out approach cancels without money loss or a permanent disguise',()=>{
  const f=fixture(),c=begin(f),before=f.r.status;advanceCrimes(f.state,26,buildings);
  assert.equal(f.state.crimeEncounters.length,0);assert.equal(f.r.money,50);assert.equal(f.v.money,300);
  assert.equal(crimeDirective(f.state,f.r),null);assert.equal(f.r.status,c.before[f.r.id].status);
  assert.notEqual(f.r.status,before);
});
test('flashes only accompany real pistol shots, with finite render geometry',()=>{
  const f=fixture(false),c=begin(f,()=>0);reachThreat(f);confront(f,()=>0);
  assert.equal(c.outcome,'victim-down');assert.equal(c.shotBy,f.r.id);assert.equal(shotPulse(c),true);
  const ctx=new Proxy({}, {get:(_,key)=>key==='measureText'?()=>({width:50}):(...args)=>{
    for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a));
  }});
  assert.doesNotThrow(()=>drawCrimeEffects(ctx,f.state));
  c.elapsed=.2;assert.equal(shotPulse(c),false);
  advanceCrimes(f.state,1,buildings,()=>0);
  assert.equal(f.v.alive,false);assert.deepEqual(f.state.pendingCrimeDeaths,[f.v.id]);
  assert.doesNotThrow(()=>decodeSnapshot(encode(f.state)));
  const knife=fixture(false),k=begin(knife,()=>.9);reachThreat(knife);confront(knife,()=>0);
  assert.equal(k.weapon,'knife');assert.equal(k.shotBy,null);assert.equal(shotPulse(k),false);
});
test('malformed or overlapping encounter saves are rejected before loading',()=>{
  const f=fixture();begin(f);const file=JSON.parse(encode(f.state));
  const decode=()=>decodeSnapshot(JSON.stringify(file));
  file.town.crimeEncounters[0].victimId='missing';assert.throws(decode,/crime encounter/);
  file.town.crimeEncounters[0].victimId=f.v.id;
  file.town.crimeEncounters.push(structuredClone(file.town.crimeEncounters[0]));assert.throws(decode,/crime encounter/);
  file.town.crimeEncounters.pop();const c=file.town.crimeEncounters[0];
  c.phase='confront';c.outcome='surrendered';c.shotBy=f.r.id;c.shotTarget=f.v.id;
  assert.throws(decode,/crime encounter/);
});

test('explicit time skips dismiss an approach and settle a decided surrender exactly once',()=>{
  const f=fixture();begin(f);skipCrimeScenes(f.state);
  assert.equal(f.state.crimeEncounters.length,0);assert.equal(f.v.money,300);assert.equal(f.r.status,'Walking');
  begin(f);reachThreat(f);confront(f,()=>0);
  const events=skipCrimeScenes(f.state,()=>0);
  assert.equal(events.length,1);assert.equal(f.r.locationId,'jail-1');assert.equal(f.r.jailHoursRemaining,72);
  assert.equal(f.v.money,300);assert.equal(skipCrimeScenes(f.state).length,0);
});
