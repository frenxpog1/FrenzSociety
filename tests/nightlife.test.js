import test from "node:test";
import assert from "node:assert/strict";
import { advanceActivities } from "../src/activities.js";
import { clubPlayer } from "../src/club-audio.js";
import { buildings, jobs, moonrise } from "../src/constants.js";
import { clubLights } from "../src/diorama/moonrise.js";
import { placementIssue } from "../src/layout.js";
import { atLounge, booth, changeMove, checkProgress, checkSeconds, clubOpen, clubTarget, danceStyle,
  floorSpots, joinParty, lineSpots, loungeBeat, loungePartner, loungeSpots, phrase, styles } from "../src/nightlife.js";
import { advanceMovement, hasArrived } from "../src/movement.js";
import { personTargets } from "../src/spaces.js";
import { conversationFor } from "../src/interactions.js";
import { createPeople } from "../src/people.js";
import { createSnapshot, decodeSnapshot } from "../src/persistence.js";
import { updatePerson } from "../src/simulation.js";
import { Group, MeshBasicMaterial } from "../src/vendor/three.module.min.js";

function evening() {
  return {
    hour: 20, day: 1, people: createPeople(15), relationships: {}, motion: {}, eventLog: [],
    conversations: [], recentEvents: [], townTreasury: 0, casinoBankroll: 5000, deathAge: 82,
    populationSize: 15, speed: 1, resumeDelay: 0, running: true, activitySeconds: 4,
  };
}

test("Moonrise reserves ten dancers, four terrace guests and one DJ, including people on the way", () => {
  const people = createPeople(16);
  const guests = people.filter(p => joinParty(p,people));
  assert.equal(guests.length, floorSpots.length+1+loungeSpots.length);
  assert.equal(new Set(guests.map(p => p.danceSpot)).size, guests.length);
  assert.equal(new Set(guests.map(p => JSON.stringify(clubTarget(p)))).size, guests.length);
  const dj = guests.find(p => p.danceSpot === booth);
  changeMove(dj);
  assert.equal(clubTarget(dj).pose,"dj");
  assert.equal(dj.danceMove,undefined);
  assert.equal(new Set(guests.filter(p => p.danceSpot < booth).map(danceStyle)).size, styles.length);
  const waiting = people.find(p => !guests.includes(p));
  assert.notEqual(waiting.locationId, moonrise.id);
  const free = guests[0].danceSpot;
  guests[0].locationId = "town-square";
  assert.ok(joinParty(waiting,people));
  assert.equal(waiting.danceSpot,free);
  for (let i=1; i<=styles.length; i++) {
    changeMove(waiting);
    assert.equal(danceStyle(waiting), (free+i)%styles.length);
    assert.equal(waiting.danceSpot, free);
  }
});

test("table partners take turns talking and sipping, and never change dance moves", () => {
  const s = evening();
  s.people.forEach(p => joinParty(p,s.people));
  const tables = s.people.filter(atLounge);
  assert.equal(tables.length, 4);
  for (const p of tables) {
    const friend = loungePartner(p,s.people);
    assert.equal(loungePartner(friend,s.people),p);
    assert.notEqual(clubTarget(friend).facing, clubTarget(p).facing);
    assert.equal(clubTarget(p).pose,"lounge");
    changeMove(p);
    assert.equal(p.danceMove,undefined);
    const chat = conversationFor(s,p,friend,moonrise,{});
    assert.ok(["drinks", "riverside", "friends"].includes(chat.topic));
    assert.equal(chat.lines[1].speaker,friend.name);
    let drank = false;
    for (let t=0; t<20; t+=.1) {
      const {speaking,sip} = loungeBeat(p,t);
      assert.notEqual(speaking,loungeBeat(friend,t).speaking);
      assert.ok(sip >= 0 && sip <= 1);
      if (speaking) assert.equal(sip,0);
      if (sip > .9) drank = true;
      assert.equal(loungeBeat(p,t,true).sip,0);
    }
    assert.ok(drank);
  }
});

test("the guard checks one pass at a time, pausing and resuming from a save", () => {
  const s = evening(), [first,second,third,fourth,fifth] = s.people;
  for (const p of [first,second,third,fourth]) assert.ok(joinParty(p,s.people,{queue:true}));
  assert.equal(joinParty(fifth,s.people,{queue:true}),false);
  assert.deepEqual(s.people.slice(0,4).map(p=>clubTarget(p).x),lineSpots.map(([x])=>x));
  const here = new Set([second.id,third.id,fourth.id]);
  advanceActivities(s,checkSeconds,here);
  assert.equal(checkProgress(s.people),0);
  here.add(first.id);
  advanceActivities(s,checkSeconds/2,here);
  changeMove(first);
  assert.equal(first.danceMove,undefined);
  s.running = false;
  advanceActivities(s,10,here);
  assert.equal(checkProgress(s.people),.5);
  const save = createSnapshot(s,buildings,jobs);
  const loaded = decodeSnapshot(JSON.stringify(save)).state;
  assert.equal(checkProgress(loaded.people),.5);
  loaded.running = true;
  advanceActivities(loaded,checkSeconds/2,here);
  assert.equal(clubTarget(loaded.people[0]).pose,"dance");
  assert.equal(loaded.people[0].partySeconds,0);
  assert.deepEqual(loaded.people.slice(1,4).map(p=>p.lineIndex),[0,1,2]);
  assert.equal(checkProgress(loaded.people),0);
  save.town.people[1].lineIndex = 0;
  assert.throws(()=>decodeSnapshot(JSON.stringify(save)),/queue position/);
});

test("a later departure can reach the door first and a vacated place closes up", () => {
  const s = evening(), [a,b,c] = s.people;
  for (const p of [a,b,c]) joinParty(p,s.people,{queue:true,enRoute:true});
  advanceActivities(s,.1,new Set([b.id]));
  advanceActivities(s,.1,new Set([a.id,c.id]));
  assert.deepEqual([a.lineIndex,b.lineIndex,c.lineIndex],[1,0,2]);
  b.locationId = "town-square";
  advanceActivities(s,1,new Set([a.id,c.id]));
  assert.deepEqual([a.lineIndex,c.lineIndex],[0,1]);
  assert.equal(a.doorSeconds,0);
  s.hour = 0;
  advanceActivities(s,checkSeconds,new Set([a.id]));
  assert.equal(a.doorSeconds,0);
});

test("the opening crowd advances along the rope and walks to all four reserved spots", () => {
  const s = evening();
  s.people.forEach((p,i)=>joinParty(p,s.people,{queue:i>=11}));
  const targets = personTargets(s,buildings);
  for (const p of s.people) {
    const t = targets[p.id];
    s.motion[p.id] = {...t,locationId:p.locationId, finalX:t.x, finalY:t.y, route:[]};
  }
  const waiting = s.people.slice(11);
  const admitted = new Set();
  for (let i=0;i<330;i++) {
    const here = advanceMovement(s,personTargets(s,buildings),100);
    advanceActivities(s,.1,here);
    for (const p of waiting) {
      const m = s.motion[p.id];
      if (p.doorSeconds == null) admitted.add(p);
      else {
        assert.equal(m.pose,"queue");
        assert.equal(m.y,targets[p.id].y);
        assert.equal(p.partySeconds,0);
      }
    }
  }
  assert.deepEqual([...admitted],waiting);
  assert.ok(waiting.every(p=>hasArrived(s,p) && s.motion[p.id].pose === "dance"));
  assert.equal(s.people.filter(atLounge).length,4);
});

test("a phrase survives a save and pays out once, excluding transit and pause time", () => {
  const s = evening(), p = s.people[0], here = new Set([p.id]);
  Object.assign(p,{happiness:50, energy:70});
  joinParty(p,s.people);
  changeMove(p);
  advanceActivities(s,10);
  s.running = false;
  advanceActivities(s,10,here);
  assert.equal(p.partySeconds,0);
  s.running = true;
  advanceActivities(s,4,here);
  const file = createSnapshot(s,buildings,jobs);
  const loaded = decodeSnapshot(JSON.stringify(file)).state;
  const dancer = loaded.people[0];
  assert.equal(danceStyle(dancer),1);
  assert.equal(dancer.partySeconds,4);
  loaded.running = true;
  advanceActivities(loaded,phrase-4,here);
  advanceActivities(loaded,20,here);
  assert.deepEqual([dancer.energy,dancer.happiness],[66,62]);
  Object.assign(file.town.people[1],{locationId:moonrise.id,danceSpot:p.danceSpot});
  assert.throws(() => decodeSnapshot(JSON.stringify(file)),/dance floor/);
});

test("old saves gain a free site without displacing a player house", () => {
  const legacy = buildings.filter(b => b.type !== "club");
  const file = createSnapshot(evening(),legacy,jobs);
  const load = () => decodeSnapshot(JSON.stringify(file)).buildings;
  assert.deepEqual(load().find(b => b.type === "club"),moonrise);
  const home = {...legacy.find(b=>b.type==="home"),id:"my-home",x:moonrise.x,y:moonrise.y};
  file.town.buildings.push(home);
  const restored = load();
  const lot = restored.find(b=>b.type==="club");
  assert.ok(lot);
  assert.ok(!placementIssue(lot,restored));
  assert.equal(restored.find(b=>b.id===home.id).x,home.x);
  assert.ok(lot.x!==home.x || lot.y!==home.y);
  assert.equal(restored.length, legacy.length+2);
});

test("a late set keeps its DJ until closing and yields to dinner and sleep", () => {
  const s = evening();
  const p = s.people[2];
  Object.assign(p,{trait:"Social",job:null,hunger:5,energy:80,money:150,happiness:80,sick:false});
  s.people.slice(0,3).forEach(guest => joinParty(guest,s.people));
  assert.equal(p.danceSpot,booth);
  const at = (hour, edits={}) => updatePerson({...p,...edits},{...s,hour},()=>{});
  assert.deepEqual([17,18,23,0].map(clubOpen),[false,true,true,false]);
  assert.equal(at(23).locationId,moonrise.id);
  assert.equal(at(20,{hunger:70}).status,"Eating dinner");
  assert.equal(at(20,{energy:15}).status,"Sleeping");
  assert.equal(at(0).status,"Sleeping");
});

test("the 3D lighting rig animates without allocating new batches and respects reduced motion", () => {
  const stage = new Group();
  const cue = clubLights(stage,{light:new MeshBasicMaterial()});
  const tiles = stage.children.find(c=>c.isInstancedMesh);
  const lights = stage.children.filter(c=>c.isPointLight);
  const frame = (hour,activitySeconds,reduce=false) => {
    cue({hour,activitySeconds},true,reduce);
    assert.ok(tiles.instanceColor.array.every(Number.isFinite));
    return tiles.instanceColor.array.slice();
  };
  const night = frame(20,0);
  const batches = stage.children[0].children.slice();
  assert.equal(tiles.count,60);
  assert.equal(lights.filter(l=>l.intensity>0).length,3);
  assert.notDeepEqual(frame(20,1),night);
  assert.deepEqual(frame(20,2,true),frame(20,6,true));
  assert.deepEqual(frame(20,2),frame(20,2));
  assert.ok(batches.length && batches.every((m,i)=>stage.children[0].children[i]===m));
  frame(12,5);
  assert.ok(lights.every(l=>l.intensity===0));
});

test("chosen audio pauses when leaving the club or tab, clears without entering the save", async t => {
  const elements = {}, state = evening();
  class Control {
    addEventListener(name,fn) { this[name] = fn; }
    querySelector(id) { return elements[id] ??= new Control(); }
  }
  globalThis.document = new Control();
  let audio;
  globalThis.Audio = class {
    constructor() { audio = this; }
    async play() { this.paused = false; }
    pause() { this.paused = true; }
    removeAttribute(key) { delete this[key]; }
  };
  t.after(()=>{delete globalThis.document;delete globalThis.Audio});
  const sample = clubPlayer(state);
  sample(true);
  const input = elements["#clubFile"];
  input.files = [new Blob()];
  input.change();
  const src = audio.src;
  assert.ok(src.startsWith("blob:"));
  assert.ok(!audio.paused);
  assert.ok(!JSON.stringify(createSnapshot(state,buildings,jobs)).includes(src));
  for (const change of ["pause","leave","hide"]) {
    state.running = change !== "pause";
    document.hidden = change === "hide";
    sample(change !== "leave");
    assert.ok(audio.paused);
    state.running = true;
    document.hidden = false;
    sample(true);
    assert.ok(!audio.paused);
  }
  elements["#clubClear"].click();
  assert.ok(audio.paused);
  assert.equal(audio.src,undefined);
  await assert.rejects(fetch(src));
});
