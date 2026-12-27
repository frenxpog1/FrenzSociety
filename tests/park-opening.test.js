import test from "node:test";
import assert from "node:assert/strict";
import { state as defaults } from "../src/state.js";
import { buildings, jobs } from "../src/constants.js";
import { createPeople } from "../src/people.js";
import { createSnapshot, decodeSnapshot } from "../src/persistence.js";
import { advanceMovement, worldDistance } from "../src/movement.js";
import { personTargets } from "../src/spaces.js";
import { eveningOpening } from "../src/park-street/encounter.js";
import { drawLife } from "../src/diorama/life.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { faceMesh, hand } from "../src/diorama/anatomy.js";
import { parkStreet } from "../src/diorama/scene.js";
import { LINE_SECONDS } from "../src/dialogue.js";
import { animatePeople } from "../src/animation.js";

function fixture() {
  const state = structuredClone(defaults);
  state.people = createPeople(15);
  const story = eveningOpening(state,buildings);
  return { state, story };
}

test("the evening encounter can be exported, restored and walked home on foot", () => {
  const { state, story } = fixture();
  assert.equal(state.hour * 60 + state.hourProgress * 60 / 28000, 18*60+42);
  assert.equal(state.running,false);
  assert.deepEqual(story.pair.map(p=>p.name),["Eli","Faye"]);
  assert.deepEqual(story.lines,state.conversations[0].lines);
  const loaded = decodeSnapshot(JSON.stringify(createSnapshot(state,buildings,jobs))).state;
  assert.deepEqual(loaded.moments[0].lines, story.lines);
  assert.equal(worldDistance(loaded.motion["person-5"],loaded.motion["person-6"]).toFixed(2),"14.00");
  const targets = personTargets(loaded,buildings);
  loaded.running = true;
  for(let i=0; i<300; i++) {
    advanceMovement(loaded,targets,100);
    const [left,right] = story.pair.map(p=>loaded.motion[p.id]);
    assert.ok(!left.vehicle && !right.vehicle);
    if (i < 80) assert.ok(worldDistance(left,right)<21);
  }
  for (const p of story.pair) assert.ok(worldDistance(loaded.motion[p.id],targets[p.id]) < 1.5);
});

test("playing a street scene suspends the map and all resident clocks", t=>{
  const { state } = fixture();
  globalThis.window = { requestAnimationFrame() { return 1; } };
  t.after(()=>{ delete globalThis.window; });
  const times = [];
  state.streetFrame = time=>times.push(time);
  state.running = true;
  const saved = () => createSnapshot(state,buildings,jobs).town;
  const before = structuredClone(saved());
  for(let i=0;i<40;i++) animatePeople(state,{},100*i);
  assert.equal(times.length,40);
  assert.deepEqual(saved(),before);
});

test("the two residents at the real stop trade gestures on their ordinary town rigs", t => {
  const {state, story:{pair,lines}} = fixture();
  const kit = makeKit({}, true);
  t.after(() => release(kit.group));
  const before = structuredClone(state);
  const nearStop = (x,z) => Math.hypot(x - parkStreet.x, z - parkStreet.y) < 12;
  const batch = geometry => kit.group.children.find(mesh => mesh.geometry === geometry);
  // Freeze world time and change only the line. The higher hand must switch
  // sides because the other speaker has the floor, not from an idle cycle.
  function pose(index) {
    const activeChat = {
      personId:pair[0].id, otherId:pair[1].id, mood:"happy", lines,
      startedAt:-(index * LINE_SECONDS + .1),
    };
    const visible = drawLife(kit,{...state, activitySeconds:0, activeChat},[],nearStop,null,[],7);
    assert.deepEqual(visible.map(({p})=>p.id), pair.map(p=>p.id));
    assert.equal(batch(faceMesh).count,2);
    const palms = batch(hand);
    assert.equal(palms.count,4);
    return visible.map(({p,m,x,z},i)=>{
      assert.equal(p,state.people.find(resident=>resident.id === p.id));
      assert.equal(m,state.motion[p.id]);
      assert.ok(Math.abs(x - parkStreet.x - (i ? 7 : -7)) < 1e-6);
      assert.ok(Math.abs(z - parkStreet.y) < 1e-6);
      const matrix = palms.instanceMatrix.array;
      return Math.max(matrix[i*32+13],matrix[i*32+29]);
    });
  }
  const first = pose(0), reply = pose(1);
  assert.ok(first[0] > reply[0] && reply[1] > first[1]);
  assert.deepEqual(pose(0),first);
  assert.deepEqual(state,before);
});
