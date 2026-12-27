import test from "node:test";
import assert from "node:assert/strict";
import { storyBubbles } from "../src/bubbles.js";
import { buildings } from "../src/constants.js";
import { LINE_SECONDS } from "../src/dialogue.js";
import { toPercent, toPixels } from "../src/layout.js";
import { CLUB_ID, loungeSpots } from "../src/nightlife.js";
import { WORLD } from "../src/spaces.js";
import { cameraFrame, drawWorld, focusBuilding, followResident, mountWorld, returnView } from "../src/world.js";

const club = toPixels(buildings.find(b => b.id === CLUB_ID));
const noop = () => {};

function setup(t, width, height) {
  const records = [], controls = new Map();
  const ctx = new Proxy({
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    measureText: str => ({ width: str.length * 7 }),
    roundRect: (x,y,width,height) => records.push({x,y,width,height}),
    fillText: text => records.push(text),
  }, {get: (o,k) => o[k] ?? noop});
  const element = () => ({
    hidden:true, dataset:{}, style:{}, classes:new Set(),
    setAttribute:noop, addEventListener:noop, querySelector:noop, focus:noop,
    getContext:()=>ctx, getBoundingClientRect:()=>({width,height,top:height*.44-10}),
  });
  const get = id => {
    if (!controls.has(id)) {
      const e = element();
      e.classList = {toggle: (name, on) => on ? e.classes.add(name) : e.classes.delete(name)};
      controls.set(id,e);
    }
    return controls.get(id);
  };
  globalThis.document = {querySelector:get, querySelectorAll:()=>[], createElement:element};
  globalThis.devicePixelRatio = 1;
  globalThis.ResizeObserver = class {observe() {}};
  globalThis.location = {search:"?view=2d"};
  t.after(() => {
    for (const key of ["document","devicePixelRatio","ResizeObserver","location"]) delete globalThis[key];
  });
  const people = loungeSpots.map((_,i) => ({
    id:"guest-"+i, name:"Guest "+i, alive:true, locationId:CLUB_ID,
    status:"Drinks on the terrace", danceSpot:11+i,
  }));
  const motion = {};
  const actors = people.map((p,i) => {
    const [dx,dy] = loungeSpots[i], x = club.x+dx, z = club.y+dy;
    const m = motion[p.id] = {...toPercent(x,z), locationId:CLUB_ID, pose:"lounge"};
    return {p,m,x,z};
  });
  const activeChat = {
    personId:people[0].id, otherId:people[1].id, placeId:CLUB_ID, startedAt:0, kind:"chat",
    lines:[{text:"Ready?"},{text:"Let me finish my drink and we can go."}], mood:"happy",
  };
  const state = {motion,people,activeChat,activitySeconds:0,hour:20,selectedId:null};
  return {state, actors, get, records, ctx};
}

test("phone booth replies keep one tap target below the stage, except while travelling or reading", t => {
  const {state,actors,get,records,ctx} = setup(t,360,640);
  const scale = 360*8/WORLD.width;
  state.followId = state.people[0].id;
  const project = (x,y) => ({x:239+(x-club.x)*scale, y:243.48+(y-club.y)*scale});
  const frame = (flat = true) => {
    const [{p,...bounds}] = storyBubbles(ctx,state,actors,project,360,640,scale,flat);
    assert.deepEqual(bounds,records.find(r => typeof r === "object"));
    records.length = 0;
    return {p,...bounds};
  };
  const first = frame();
  assert.equal(first.y,333);
  assert.equal(first.p,state.people[0]);
  const card = get("#followCard");
  card.hidden = false;
  card.getBoundingClientRect = () => ({top:441});
  state.activitySeconds = LINE_SECONDS + .1;
  const reply = frame();
  assert.equal(reply.p,state.people[1]);
  assert.equal(reply.x, first.x);
  assert.equal(reply.y, first.y);
  assert.equal(reply.width,246);
  assert.equal(reply.height,63);
  assert.ok(reply.y+reply.height < 441);
  assert.ok(frame(false).y < 243);
  get("#drawer").hidden = false;
  assert.ok(frame().y < 243);
  get("#drawer").hidden = true;
  actors[1].m.route = [{x:10, y:10}];
  assert.ok(frame().y < 243);
});

test("flat town Journal lifts both guests once, then Follow and Previous restore the unmarked floor", t => {
  const w = 390, h = 844;
  const {state, get, records} = setup(t,w,h);
  mountWorld({replaceChildren:noop},state,noop);
  focusBuilding(CLUB_ID,false,false);
  const initial = cameraFrame();
  const drawer = get("#drawer");
  drawer.hidden = false;
  drawer.dataset.open = "journal";
  drawWorld(100);
  const reading = cameraFrame();
  assert.ok(reading.y > initial.y);
  state.activitySeconds = LINE_SECONDS+.1;
  drawWorld(116);
  assert.deepEqual(cameraFrame(), reading);
  drawer.hidden = true;
  state.activeChat = null;
  for (const person of state.people) {
    followResident(person.id);
    state.selectedId = person.id;
    const start = cameraFrame();
    records.length = 0;
    drawWorld(132);
    const view = cameraFrame();
    const scale = Math.min(w/WORLD.width,h/WORLD.height)*view.zoom;
    const margin = w/2-(Math.abs(view.x-club.x)+86.65)*scale;
    assert.ok(margin >= 12, "both booths remain in frame");
    assert.deepEqual(view,start);
    assert.equal(get("#followCard").classes.has("booth"),true);
    assert.ok(!records.some(line => typeof line === "string" && line.startsWith(person.name+" · ")));
  }
  returnView();
  assert.deepEqual(cameraFrame(),initial);
  assert.equal(state.followId,null);
  assert.equal(state.selectedId,state.people.at(-1).id);
  records.length = 0;
  drawWorld(148);
  assert.equal(get("#followCard").classes.has("booth"),false);
  assert.ok(!records.some(line => typeof line === "string" && /^Guest \d · /.test(line)));
});
