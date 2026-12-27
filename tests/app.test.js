// Headless controller regression harness; browser QA separately validates the real DOM/canvas.
import test from "node:test";
import assert from "node:assert/strict";
import { state } from "../src/state.js";
import { buildings } from "../src/constants.js";
import { drawWorld } from '../src/world.js';
class Element {
  constructor() {
    this.hidden = true;
    this.value = "";
    this.dataset = {};
    this.style = {};
    this.listeners = {};
    this.children = [];
    this.classList = { toggle() {}, remove() {} };
    this.textContent = "";
  }
  addEventListener(name, fn) {
    this.listeners[name] = fn;
  }
  appendChild(el) {
    this.children.push(el);
  }
  replaceChildren(...els) {
    this.children = els;
  }
  set innerHTML(v) {
    this.children = [];
    this.html = v;
    this.descendants = new Map();
  }
  get innerHTML() {
    return this.html || "";
  }
  setAttribute() {}
  getBoundingClientRect() {
    return { left:0, top:0, width: 1200, height: 800 };
  }
  getContext() {
    return this.context ??= new Proxy(
      {},
      {
        get: (target, key) =>
          key in target ? target[key] : key === "measureText"
            ? () => ({ width: 40 })
            : key === "createLinearGradient" || key === "createRadialGradient"
              ? () => ({ addColorStop() {} })
              : () => {},
      },
    );
  }
  querySelector(selector) {
    if (!this.html) return null;
    this.descendants ??= new Map();
    if (!this.descendants.has(selector)) this.descendants.set(selector, new Element());
    return this.descendants.get(selector);
  }
  setPointerCapture() {}
  focus() {}
  click() {
    this.listeners.click?.({ target: this, currentTarget: this });
  }
}
const elements = new Map();
const get = (id) => {
  if (!elements.has(id)) elements.set(id, new Element());
  return elements.get(id);
};
globalThis.document = {
  readyState: "complete",
  querySelector: get,
  querySelectorAll: () => [],
  createElement: () => new Element(),
  addEventListener() {},
};
const intervals=new Map();let intervalSequence=0;
globalThis.window = {
  setInterval: fn => {const id=++intervalSequence;intervals.set(id,fn);return id;},
  clearInterval: id => intervals.delete(id),
  requestAnimationFrame: () => 1,
};
globalThis.devicePixelRatio = 1;
globalThis.ResizeObserver = class {
  observe() {}
};
globalThis.MutationObserver = class {
  observe() {}
};
get("#populationSize").value = "15";
get("#deathAge").value = "82";
const {stepTownTime} = await import("../src/app.js");
function dismiss() {
  for (let i = 0; i < 1000 && !get("#eventModal").hidden; i++)
    get("#closeEventModal").click();
  assert.ok(get("#eventModal").hidden);
}
test("the morning opens on moving commuters and café staff at the bakery", () => {
  assert.equal(state.hour, 9);
  assert.equal(state.people.length, 15);
  const flow = Object.values(state.motion);
  assert.ok(flow.some(m => m.vehicle === 'car' && m.route.length));
  assert.ok(flow.some(m => m.vehicle === 'bus'));
  assert.ok(flow.some(m => !m.vehicle && m.moved && m.route.length));
  const breakfast = state.people.filter(p => p.status === 'Waiting for pandesal');
  assert.equal(breakfast.length, 4);
  assert.ok(breakfast.every(p => p.job.building === 'restaurant' && p.locationId === 'town-square'));
  assert.equal(state.townTreasury, 0);
  assert.ok(!state.moments.some(m => m.outcome === 'pandesal'));
});
test("arrival renders, preserves manual pause, and restart restores economy and buildings", () => {
  get("#toggleRun").click();
  assert.equal(state.running, false);
  get("#addPersonBtn").click();
  assert.equal(state.people.length, 16);
  dismiss();
  assert.equal(state.running, false);
  get("#addSchoolBtn").click();
  assert.equal(buildings.length, 22, 'preview must not build immediately');
  assert.doesNotThrow(() => drawWorld(100), 'construction preview renders without stopping the animation loop');
  get('#confirmConstruction').click();
  assert.equal(buildings.length, 23);
  state.townTreasury = 1000;
  state.casinoBankroll = 2;
  get("#restart").click();
  get("#confirmNewTown").click();
  assert.equal(buildings.length, 22);
  assert.equal(state.townTreasury, 0);
  assert.equal(state.casinoBankroll, 5000);
  assert.equal(state.people.length, 15);
  assert.equal(state.modalQueue.length, 0);
  assert.equal(state.running, true);
});
test('construction can be cancelled, rejects a blocked lot, and rechecks a preview at confirmation', () => {
  get('#addHomeBtn').click();
  assert.doesNotThrow(() => drawWorld(200));
  const before = buildings.length;
  assert.ok(state.buildMode);
  get('#cancelConstruction').click();
  assert.equal(state.buildMode, null);
  assert.equal(buildings.length, before);
  get('#addOfficeBtn').click();
  assert.doesNotThrow(() => drawWorld(300));
  const originalLot = { ...state.buildMode };
  const neighbor = buildings[0];
  state.buildMode = { ...state.buildMode, x: neighbor.x, y: neighbor.y, issue: null };
  get('#confirmConstruction').click();
  assert.equal(buildings.length, before, 'a stale green preview cannot bypass validation');
  assert.ok(state.buildMode, 'blocked preview stays available to move');
  state.buildMode = originalLot;
  get('#confirmConstruction').click();
  assert.equal(buildings.length, before + 1);
  assert.equal(buildings.at(-1).type, 'office');
  assert.equal(state.buildMode, null);
  assert.equal('issue' in buildings.at(-1), false, 'runtime preview fields do not leak into a building');
  get('#restart').click();get('#confirmNewTown').click();
});
test("30-person controller survives 40 days of updates with finite bounded needs", async () => {
  get("#populationSize").value = "30";
  get("#restart").click();
  get("#confirmNewTown").click();
  assert.equal(state.people.length, 30);
  let seed = 42;
  const original = Math.random;
  Math.random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  try {
    for (let i = 0; i < 40; i++) {
      get("#stepDay").click();
      dismiss();
      assert.ok(state.casinoBankroll >= 0);
      assert.ok(state.townTreasury >= 0);
      for (const p of state.people) {
        for (const key of ["money", "hunger", "energy", "happiness"])
          assert.ok(Number.isFinite(p[key]), `${p.name}: ${key}`);
        assert.ok(p.money >= 0, `${p.name}: negative balance`);
        for (const key of ["hunger", "energy", "happiness"])
          assert.ok(p[key] >= 0 && p[key] <= 100, `${p.name}: ${key}`);
      }
    }
    assert.equal(state.day, 41);
    const { createSnapshot, decodeSnapshot } =
      await import("../src/persistence.js");
    const { jobs } = await import("../src/constants.js");
    const saved = decodeSnapshot(
      JSON.stringify(createSnapshot(state, buildings, jobs)),
    );
    assert.equal(saved.state.people.length, state.people.length);
    assert.equal(saved.state.townTreasury, state.townTreasury);
  } finally {
    Math.random = original;
  }
});

// Run the actual animation function against the controller's current residents.
test("residents reach restaurant stations and service does not stall in transit", async () => {
  const { advanceMovement } = await import("../src/movement.js");
  const { personTargets } = await import("../src/spaces.js");
  const { advanceActivities } = await import("../src/activities.js");
  get("#populationSize").value = "15";
  get("#restart").click();
  get("#confirmNewTown").click();
  state.hour = 13;
  const { requestMeal } = await import("../src/activities.js");
  state.people.forEach((p) => {
    if (p.job?.building === "restaurant") {
      p.status = "Working";
      p.locationId = "restaurant";
    } else requestMeal(p);
  });
  state.running = true;
  const start = performance.now() + 100;
  for (let frame = 0; frame < 2800; frame++) {
    const arrived = advanceMovement(state, personTargets(state, buildings), 16);
    advanceActivities(state, 0.016, arrived);
  }
  const staff = state.people.filter((p) => p.job?.building === "restaurant");
  for (const p of staff) {
    const m = state.motion[p.id];
    assert.ok(
      Math.hypot(m.x - m.finalX, m.y - m.finalY) < 0.7,
      `${p.name} did not reach station: ${m.x}, ${m.y} -> ${m.finalX}, ${m.finalY}`,
    );
  }
  assert.ok(
    state.people.some((p) => p.status === "Finished a meal"),
    "no diner finished a meal",
  );
});

test("a resident is not charged when no housing footprint remains", async () => {
  const { findBuildablePosition } = await import("../src/layout.js");
  const { buyHouse } = await import("../src/app.js");
  const { buildings } = await import("../src/constants.js");
  for (let i = 0; i < 150; i++) {
    const position = findBuildablePosition("home", buildings);
    if (!position) break;
    buildings.push({
      id: `full-lot-${i}`,
      type: "home",
      name: "Test home",
      capacity: 2,
      beds: 1,
      ...position,
    });
  }
  assert.equal(findBuildablePosition("home", buildings), null);
  const person = state.people.find((p) => p.alive);
  person.money = 300;
  const home = person.homeId;
  buyHouse(person);
  assert.equal(person.money, 300);
  assert.equal(person.homeId, home);
});

test("a paused hour skip places actors at the displayed activity rather than an old location", async () => {
  get("#populationSize").value = "15";
  get("#restart").click();
  get("#confirmNewTown").click();
  get("#toggleRun").click();
  get("#stepHour").click();
  for (const p of state.people) {
    const m = state.motion[p.id];
    assert.equal(m.locationId, p.locationId);
    assert.equal(m.x, m.finalX);
    assert.equal(m.y, m.finalY);
  }
});

test('controller renders surrender, preserves jail on an hour skip, and clears encounters on restart', async () => {
  const {startRobbery,advanceCrimes}=await import('../src/crime.js');
  const {toPercent}=await import('../src/layout.js');
  get('#restart').click();get('#confirmNewTown').click();
  state.hour=12;state.pauseForEvents=false;
  const [r,v,o]=state.people;
  for(const p of [r,v,o])Object.assign(p,{alive:true,isChild:false,job:null,mealOrder:undefined,locationId:'town-square',status:'Walking',jailHoursRemaining:0,isSerialKiller:false});
  r.money=50;v.money=300;o.job={title:'Police Officer (Day)',name:'Police Officer (Day)',building:'police-1',starts:6,ends:18,wage:35,nextPromotion:null,daysToPromote:null};
  for(const [p,x]of [[r,698],[v,716],[o,670]])state.motion[p.id]={...toPercent(x,426),locationId:'town-square',route:[],facing:'east',pose:'idle'};
  assert.ok(startRobbery(state,r.id,v.id,buildings,()=>0));
  const incidentId = state.crimeEncounters[0].id;
  advanceCrimes(state,.016,buildings,()=>0);
  advanceCrimes(state,.7,buildings,()=>0);
  advanceCrimes(state,.016,buildings,()=>0);
  assert.equal(state.crimeEncounters[0].outcome,'surrendered');
  state.running=false;
  assert.doesNotThrow(()=>drawWorld(2500));
  get('#stepHour').click();
  assert.equal(state.crimeEncounters.length,0);assert.equal(r.locationId,'jail-1');
  const prisoner=state.people.find(p=>p.id===r.id);
  assert.equal(prisoner.locationId,'jail-1');assert.equal(prisoner.jailHoursRemaining,71);
  assert.ok(state.recentEvents.some(e=>e.title==='Robber surrendered'));
  const linked = state.eventLog.filter(e => e.incidentId === incidentId);
  assert.equal(linked.length, 2, 'one approach and one outcome share an encounter ID');
  assert.match(linked[0].message, /surrendered/);
  assert.match(linked[1].message, /approaching/);
  assert.equal(state.moments.filter(m => m.incidentId === incidentId && m.outcome === 'surrendered').length, 1);
  get('#restart').click();get('#confirmNewTown').click();
  assert.deepEqual(state.crimeEncounters,[]);assert.deepEqual(state.pendingCrimeDeaths,[]);
});

test('selecting a living resident follows immediately, keeps the map open and exposes a profile',()=>{
  get('#restart').click();get('#confirmNewTown').click();
  state.running=false;
  get('#peopleList').children[0].click();
  assert.equal(state.followId,state.people[0].id);assert.equal(state.selectedId,state.followId);
  assert.equal(get('#drawer').hidden,true);
  drawWorld(3000);
  assert.equal(get('#followCard').hidden,false);
  assert.equal(get('#followName').textContent,state.people[0].name);
  assert.match(get('#followNeeds').textContent,/Hunger/);
  get('#inspectFollowed').click();
  assert.equal(get('#drawer').dataset.open,'person');assert.equal(get('#drawer').hidden,false);
  assert.equal(state.followId,state.people[0].id);
  const canvas=get('#townMap').children[0];
  canvas.listeners.pointerdown({clientX:100,clientY:100,pointerId:1});
  canvas.listeners.pointermove({clientX:102,clientY:101,pointerId:1});
  assert.equal(state.followId,state.people[0].id,'pointer jitter must not cancel tracking');
  canvas.listeners.pointermove({clientX:125,clientY:100,pointerId:1});
  assert.equal(state.followId,null,'deliberate panning takes camera control');
  canvas.listeners.pointercancel({pointerId:1});
  get('#peopleList').children[0].click();
  get('#stopFollowing').click();drawWorld(3100);
  assert.equal(state.followId,null);assert.equal(get('#followCard').hidden,true);
  state.people[0].alive=false;get('#stepHour').click();
  get('#peopleList').children[0].click();
  assert.equal(state.followId,null);assert.equal(get('#drawer').dataset.open,'person');
});
test('normal conversations require arrival, while explicit time skips may abstract travel',()=>{
  get('#restart').click();get('#confirmNewTown').click();state.running=true;
  state.people.forEach(p=>p.talkedToday=6);
  for(const [i,p]of state.people.slice(0,2).entries()) {
    Object.assign(p,{talkedToday:0,job:null,status:'Socializing',locationId:'town-square',hunger:10,happiness:70,energy:80});
    state.motion[p.id]={x:10+i*50,y:50,finalX:47,finalY:40,locationId:'town-square',route:[{x:47,y:40}]};
  }
  state.speech={};state.conversations=[];state.nextConversationAt=0;
  const original=Math.random;Math.random=()=>.2;
  try {
    stepTownTime(4000);
    assert.equal(state.conversations.length,0);
    for(const p of state.people.slice(0,2))state.motion[p.id]={x:47,y:40,finalX:47,finalY:40,locationId:'town-square',route:[]};
    state.nextConversationAt=0;stepTownTime(4000);
    assert.equal(state.conversations.length,1);
  } finally {Math.random=original;}
});
test('running hour skips reconcile movement and daily deaths enter the mourning path',()=>{
  get('#restart').click();get('#confirmNewTown').click();
  state.running=true;state.hour=22;
  get('#stepHour').click();
  for(const p of state.people)assert.equal(state.motion[p.id].locationId,p.locationId);
  const killer=state.people[0];killer.isSerialKiller=true;killer.lastKillDay=0;killer.jailHoursRemaining=0;
  state.day=3;state.hour=23;state.pauseForEvents=false;
  const original=Math.random;Math.random=()=>.5;
  try {get('#stepHour').click();} finally {Math.random=original;}
  const victim=state.people.find(p=>p.status==='Murdered by serial killer');
  assert.ok(victim,'daily crime should execute in the test');
  assert.ok(state.recentEvents.some(e=>['Death','Town Mourns'].includes(e.title)&&e.message.includes(victim.name)));
});

test('building an office hires job seekers and sends them to the new workplace on the next work hour',()=>{
  get('#restart').click();get('#confirmNewTown').click();state.hour=9;state.running=false;
  const seeker=state.people[0];seeker.job=null;seeker.hunger=0;seeker.happiness=80;seeker.energy=80;seeker.isCareerCriminal=false;
  get('#addOfficeBtn').click();get('#confirmConstruction').click();
  const office=buildings.at(-1);
  assert.equal(office.type,'office');assert.equal(seeker.job.building,office.id);
  assert.ok(state.eventLog.some(e=>e.message.includes('Hired 1 resident')));
  get('#stepHour').click();
  assert.equal(state.people.find(p=>p.id===seeker.id).locationId,office.id);
});

test('hour skips leave residents working and live robberies reserve a victim only once',async()=>{
  const {toPercent}=await import('../src/layout.js');
  get('#restart').click();get('#confirmNewTown').click();state.hour=9;state.running=true;
  const [robber,victim,rival]=state.people;
  state.people=[robber,victim,rival];
  for(const person of [robber,rival])Object.assign(person,{job:{title:'Analyst I',building:'office-2',starts:8,ends:16,wage:30},
    money:20,happiness:35,hunger:0,energy:80,isCareerCriminal:true,locationId:'town-square'});
  Object.assign(victim,{money:500,hunger:0,energy:80,happiness:80,job:null,locationId:'town-square'});
  const original=Math.random;Math.random=()=>.1;
  try {
    get('#stepHour').click();
    assert.equal(state.crimeEncounters.length,0);
    assert.equal(state.people[0].status,'Working');
    for(const [index,person]of state.people.entries())state.motion[person.id]={...toPercent(660+index*28,426),route:[]};
    stepTownTime(28000);
    assert.equal(state.crimeEncounters.length,1);
    assert.equal(state.crimeEncounters[0].victimId,victim.id);
    const approaches = state.eventLog.filter(e => e.message.includes('is approaching'));
    assert.equal(approaches.length, 1, 'the hourly controller must not duplicate the street report');
    assert.equal(approaches[0].incidentId, state.crimeEncounters[0].id);
    assert.equal(state.people[1].status,'Being approached');
    assert.equal(state.people[2].status,'Working');
  }finally{Math.random=original;}
});


test('pinch zoom cancels following and releasing fingers never selects a resident', async () => {
  const { resetCamera } = await import('../src/world.js');
  const canvas = get('#townMap').children[0];
  resetCamera();
  drawWorld(4000);
  const initialZoom = Number.parseInt(get('#zoomLevel').textContent);
  state.followId = state.people.find(p => p.alive).id;
  const selected = state.selectedId;
  canvas.listeners.pointerdown({ pointerId: 1, clientX: 300, clientY: 300 });
  canvas.listeners.pointerdown({ pointerId: 2, clientX: 400, clientY: 300 });
  canvas.listeners.pointermove({ pointerId: 2, clientX: 500, clientY: 300 });
  drawWorld(4100);
  assert.equal(state.followId, null);
  assert.ok(Number.parseInt(get('#zoomLevel').textContent) > initialZoom);
  canvas.listeners.pointerup({ pointerId: 1, clientX: 300, clientY: 300 });
  canvas.listeners.pointerup({ pointerId: 2, clientX: 500, clientY: 300 });
  assert.equal(state.selectedId, selected);
  canvas.listeners.pointerdown({ pointerId: 1, clientX: 300, clientY: 300 });
  canvas.listeners.pointerdown({ pointerId: 2, clientX: 400, clientY: 300 });
  canvas.listeners.pointercancel({ pointerId: 1 });
  canvas.listeners.pointerup({ pointerId: 2, clientX: 400, clientY: 300 });
  resetCamera();
});

test('hidden and paused time preserve the remaining commute and bus on an explicit skip',()=>{
  get('#restart').click();get('#confirmNewTown').click();
  state.speed=1;
  stepTownTime(14000);
  assert.equal(state.hourProgress,14000);
  try {
    document.visibilityState='hidden';
    stepTownTime(28000);
    assert.equal(state.hour,9);
    assert.equal(state.hourProgress,14000);
  } finally { document.visibilityState='visible'; }
  state.running=false;stepTownTime(28000);
  assert.equal(state.hourProgress,14000);
  get('#stepHour').click();
  assert.equal(state.hour,10);
  assert.equal(state.hourProgress,0);
  assert.equal(state.motion['person-9'].vehicle,'bus');
});

test('a map tap restores controls after entering cinematic view on touch screens', () => {
  get('#restart').click();
  get('#confirmNewTown').click();
  get('#cinematic').click();
  assert.equal(state.cinematic,true);
  const canvas = get('#townMap').children[0];
  const tap = {clientX:124, clientY:155, pointerId:91};
  canvas.listeners.pointerdown(tap);
  canvas.listeners.pointerup(tap);
  assert.equal(state.cinematic,false);
  assert.equal(state.followId,null);
});

test('the featured resident plays at walking pace and returning preserves the town speed', () => {
  state.running=false;
  state.speed=3;
  drawWorld(71000);
  const watch = get('#watchStreet');
  assert.ok(watch.dataset.person);
  watch.click();
  drawWorld(71016);
  assert.equal(state.running,true);
  assert.equal(state.followId,watch.dataset.person);
  assert.equal(get('#currentSpeed').textContent,'0.3×');
  get('#walkPace').click();
  drawWorld(71032);
  assert.equal(get('#currentSpeed').textContent,'3×');
  get('#walkPace').click();
  get('#returnView').click();
  drawWorld(71048);
  assert.equal(state.followId,null);
  assert.equal(state.speed,3);
  assert.equal(get('#currentSpeed').textContent,'3×');
});

test('the 2D activity tag paints after the night lighting and stays readable by day', async () => {
  const {followResident} = await import('../src/world.js');
  get('#restart').click();
  get('#confirmNewTown').click();
  const p = state.people[0];
  state.selectedId = p.id;
  followResident(p.id);
  const ctx = get('#townMap').children[0].getContext('2d');
  const events = [];
  ctx.fillText = value => {
    if (value.startsWith(p.name + ' · ')) events.push('label');
  };
  ctx.createRadialGradient = () => {
    if (ctx.globalCompositeOperation === 'screen') events.push('light');
    return { addColorStop() {} };
  };
  try {
    state.hour = 1;
    drawWorld(120000);
    assert.ok(events.includes('light'));
    assert.equal(events.at(-1), 'label');
    events.length = 0;
    ctx.globalCompositeOperation = 'source-over'; // the test canvas has no save stack
    state.hour = 12;
    drawWorld(120100);
    assert.deepEqual(events, ['label']);
  } finally {
    delete ctx.fillText;
    delete ctx.createRadialGradient;
  }
});

test('resident search filters indexed rows by name and job across redraws', () => {
  get('#restart').click();
  get('#confirmNewTown').click();
  const input = get('#residentSearch'), list = get('#peopleList');
  const visible = () => list.children.filter(card => !card.hidden);
  const cards = [...list.children];
  const search = value => {
    input.value = value;
    input.listeners.input();
  };
  search('  eLI  ');
  assert.deepEqual(visible(), [cards[4]]);
  assert.equal(get('#residentCount').textContent, '1');
  search('driver   BUS');
  const driver = state.people.findIndex(p => p.job?.title === 'Bus Driver');
  assert.deepEqual(visible(), [cards[driver]]);
  assert.ok(cards.every((card,i) => card === list.children[i]));
  get('#stepHour').click();
  assert.deepEqual(visible(), [list.children[driver]]);
  search('not a resident');
  assert.equal(get('#residentEmpty').hidden, false);
  assert.equal(get('#residentCount').textContent, '0');
  get('#clearResidentSearch').click();
  assert.equal(input.value, '');
  assert.equal(get('#residentEmpty').hidden, true);
  assert.equal(visible().length, state.people.length);
  search('Eli');
  let stopped = 0;
  const escape = { key:'Escape', preventDefault() {}, stopPropagation() { stopped++; } };
  input.listeners.keydown(escape);
  input.listeners.keydown(escape);
  assert.equal(stopped, 1, 'second Escape should reach the drawer');
  assert.equal(input.value, '');
  search('Eli');
  get('#restart').click();
  get('#confirmNewTown').click();
  assert.equal(input.value, '');
  assert.equal(visible().length, state.people.length);
});

test("a crime victim's surviving spouse starts a cemetery visit immediately and stays through the hourly tick", () => {
  get("#restart").click(); get("#confirmNewTown").click();
  state.pauseForEvents = false;
  state.running = true;
  state.speed = 1;
  const [dead,spouse] = state.people;
  Object.assign(dead,{alive:false,deathDay:state.day,status:"Murdered during robbery",partnerId:spouse.id});
  spouse.partnerId = null;
  state.pendingCrimeDeaths = [dead.id];
  stepTownTime(10);
  assert.equal(state.pendingCrimeDeaths.length,0);
  assert.equal(spouse.status,"Mourning");
  assert.equal(spouse.locationId,"graveyard-1");
  assert.equal(state.gatherings[0].phase,"travelling");
  assert.ok(!state.moments.some(m => m.outcome === "memorial"));
  state.hourProgress = 27990;
  stepTownTime(20);
  assert.equal(state.people.find(p=>p.id===spouse.id).status,"Mourning");
  assert.equal(state.gatherings.length,1);
  get("#stepHour").click();
  assert.equal(state.gatherings[0].phase,"ceremony");
  assert.equal(state.motion[spouse.id].locationId,"graveyard-1");
  assert.equal(state.moments.filter(m=>m.outcome === "memorial").length,1);
  get("#restart").click(); get("#confirmNewTown").click();
  assert.equal(state.gatherings.length,0);
});
