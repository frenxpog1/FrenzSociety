import test from 'node:test';
import assert from 'node:assert/strict';
import { buildings, jobs, busJob } from '../src/constants.js';
import { createPeople } from '../src/people.js';
import { advanceDialogue, speakerFor, LINE_SECONDS } from '../src/dialogue.js';
import { recordMoment, reactionFor } from '../src/moments.js';
import { createSnapshot, decodeSnapshot } from '../src/persistence.js';
import { noteRides, staffRoute } from '../src/neighborhood.js';
import { initialBusMotion } from '../src/transit.js';
import { updatePerson } from '../src/simulation.js';
import { requestMeal } from '../src/activities.js';
import { personTargets } from '../src/spaces.js';

function town() {
  return {people:createPeople(15),hour:9,day:1,running:true,deathAge:82,townTreasury:0,casinoBankroll:5000,
    speed:1,populationSize:15,activitySeconds:11,relationships:{},motion:{},resumeDelay:0,
    hourProgress:6000, socialProgress:2000, pauseForStories:true};
}
const encode = state => JSON.stringify(createSnapshot(state,buildings,jobs));
const reload = s=>decodeSnapshot(encode(s)).state;

test('conversation turns alternate, persist through a save, and stop when a speaker leaves',()=>{
  const s=town(), [a,b]=s.people;
  const m=recordMoment(s,{kind:'chat',personId:a.id,otherId:b.id,placeId:a.locationId,
    title:'Chat',mood:'happy',lines:[{speaker:a.name,text:'Hi!'},{speaker:b.name,text:'Hello.'}]});
  s.activeChat={...m,startedAt:s.activitySeconds};
  assert.equal(speakerFor(s,a.id).speaking,true);
  assert.equal(speakerFor(s,b.id).speaking,false);
  s.activitySeconds+=LINE_SECONDS+.1;
  m.read=true;
  const copy=reload(s);
  assert.equal(copy.pauseForStories,true);
  assert.equal(copy.hourProgress,6000);
  assert.equal(copy.moments[0].read,true);
  assert.equal(speakerFor(copy,b.id).text,'Hello.');
  assert.equal(speakerFor(copy,b.id).speaking,true);
  copy.people[0].locationId='town-square';
  advanceDialogue(copy);
  assert.equal(speakerFor(copy,b.id),null);
});

test('the driver greets a boarding passenger, with a single highlight per journey',()=>{
  const s=town(), p=s.people[14], d=s.people[8];
  s.motion[d.id]=initialBusMotion();
  const {x,y}=s.motion[d.id];
  s.motion[p.id]={x,y,locationId:p.locationId,vehicle:'passenger',route:[{x:10,y:20,board:0,exit:1}]};
  noteRides(s);noteRides(s);
  assert.equal(s.moments.length,2);
  assert.match(speakerFor(s,p.id).text,/East End/);
  s.activitySeconds+=LINE_SECONDS+.1;
  const copy=reload(s);
  assert.equal(speakerFor(copy,d.id).speaking,true);
  assert.match(speakerFor(copy,d.id).text,/Ola/);
  delete copy.motion[p.id].vehicle;
  advanceDialogue(copy);
  assert.equal(copy.activeChat,null);
});

test('a staffed route stays active through lunch, spends money and earns a taxed wage',()=>{
  const s=town(),driver=s.people[8];
  Object.assign(driver,{hunger:70,money:30});
  assert.equal(driver.job.title,busJob.name);
  const updated=updatePerson(driver,s,()=>{});
  assert.equal(updated.status,'Driving the town bus');
  assert.ok(updated.hunger<driver.hunger);
  assert.equal(updated.money+updated.treasuryContribution,driver.money+busJob.wage-8);
  assert.equal(updated.mealOrder,undefined);
});

test('a legacy town hires one driver and preserves the other assignments on further loads',()=>{
  const s=town(),templates=jobs.filter(j=>j.name!==busJob.name);
  s.people[8].job=null;
  for(const key of ['moments','pauseForStories','reactions','socialProgress','hourProgress']) delete s[key];
  const restored=decodeSnapshot(JSON.stringify(createSnapshot(s,buildings,templates)));
  staffRoute(restored.state,restored.jobs);
  staffRoute(restored.state,restored.jobs);
  assert.equal(restored.jobs.filter(j=>j.name===busJob.name).length,1);
  assert.equal(restored.state.people.filter(p=>p.job?.title===busJob.name).length,1);
  assert.equal(restored.state.people[8].status,'Driving the town bus');
  assert.equal(restored.state.moments.length,1);
});

test('casino chairs line up with the two tables and open visits survive a save',()=>{
  const s=town();
  s.people.slice(0,4).forEach(p=>Object.assign(p,{locationId:'casino-1',casinoVisit:'regular'}));
  const restored=reload(s);
  const targets=personTargets(restored,buildings);
  const casino=buildings.find(b=>b.id==='casino-1');
  assert.deepEqual(restored.people.slice(0,4).map(p=>{
    assert.equal(p.casinoVisit,'regular');assert.equal(targets[p.id].pose,'sitting');
    return Math.round((targets[p.id].x-casino.x)*23);
  }),[-7,7,-61,61]);
  s.people[0].locationId='town-square';
  assert.throws(()=>reload(s),/casino visit/);
});

test('moods expire on the activity clock, and a historical entry remains readable',()=>{
  const s=town(),p=s.people[0];
  recordMoment(s,{kind:'casino',personId:p.id,line:'I lost $40!',mood:'sad',title:'Ari lost $40',amount:-40});
  const restored=reload(s);
  assert.equal(reactionFor(restored,p.id).mood,'sad');
  restored.activitySeconds+=7;
  assert.equal(reactionFor(restored,p.id),null);
  assert.equal(restored.moments[0].amount,-40);
  s.moments[0].kind='invalid';
  assert.throws(()=>reload(s),/journal story/);
});

test('old age clears pending orders without invalidating the saved town',()=>{
  const s=town(),p=s.people[0];requestMeal(p);
  p.ageDays=s.deathAge*365;
  s.people[0]=updatePerson(p,s,()=>{});
  assert.equal(s.people[0].alive,false);
  assert.equal(s.people[0].mealOrder,undefined);
  s.people[0].mealOrder=p.mealOrder; // A pre-update save.
  assert.equal(reload(s).people[0].mealOrder,undefined);
});
