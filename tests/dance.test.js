import test from "node:test";
import assert from "node:assert/strict";
import { BPM, CLUB_ID, booth, clubTarget, joinParty, styles } from "../src/nightlife.js";
import { dancePose, djPose } from "../src/diorama/dance.js";
import { drawLife } from "../src/diorama/life.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { hips, hand } from "../src/diorama/anatomy.js";
import { MeshLambertMaterial } from "../src/vendor/three.module.min.js";
import { createPeople } from "../src/people.js";

const beat = 60 / BPM;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + " vs " + b);

test("all four phrases loop and keep one foot planted without stretching a limb", () => {
  for (const style of styles.keys()) for (const seed of [0, 32772]) {
    const start = dancePose(style, 0, seed), end = dancePose(style, 8 * beat, seed);
    for (const key of ["lean", "twist", "compression", "headYaw", "roll"]) near(start[key], end[key]);
    for (let i = 0; i < 256; i++) {
      const pose = dancePose(style, i * beat / 32, seed);
      let grounded = false;
      for (const s of [-1, 1]) {
        const foot = pose.foot(s), arm = pose.arm(s);
        const sole = Math.min(...[-.78, 1.96].map(z =>
          .79 + foot.lift - .79 * Math.cos(foot.pitch) - z * Math.sin(foot.pitch)));
        assert.ok(sole >= -1e-8);
        if (sole < 1e-8) grounded = true;
        assert.ok(Math.hypot(foot.x - pose.lean, 8.55 - pose.compression - foot.lift, foot.z) < 8.72);
        for (const width of [.91, 1.08])
          assert.ok(Math.hypot(arm.x - 2.025 * width, arm.y + .28, arm.z) < 6.44);
      }
      assert.ok(grounded);
    }
  }
});

test("the steps, diagonal point, knee lift and two-hand clap have distinct silhouettes", () => {
  const pose = (style, count) => dancePose(style, count * beat, 4);
  assert.ok(pose(0, 1).foot(-1).x > 1 && pose(0, 3).foot(1).x < -1);
  assert.ok(pose(1, 0).arm(1).y > 4 && pose(1, 0).arm(-1).y < -4);
  assert.ok(pose(2, .5).foot(1).lift > 2.5 && pose(2, 1.5).foot(-1).lift > 2.5);
  for (const side of [-1, 1]) {
    const clap = pose(3, 1).arm(side);
    assert.ok(clap.x < .5 && clap.y > 5);
  }
  assert.notEqual(pose(0, 1).angle, dancePose(0, beat, 812563).angle);
});

test("the DJ cues one ear and keeps the other hand on the mixer at every adult height", () => {
  for (const scale of [.88, .91, .94]) for (const seed of [1, 2]) {
    const side = seed === 1 ? 1 : -1;
    assert.ok(djPose(0, seed, scale).arm(side).y > 2.5);
    for (let i = 0; i < 128; i++) {
      const pose = djPose(i * beat / 16, seed, scale), arm = pose.arm(-side);
      const h = 6.1 + arm.y, c = Math.cos(pose.pitch), s = Math.sin(pose.pitch);
      const y = 1.05 + scale * (9.34 - pose.compression + h * c - arm.z * s);
      const z = scale * (h * s + arm.z * c);
      near(y, 12.74);
      assert.ok(z > 4.5 && z < 5.5);
    }
  }
});

test("the deck stays visible, movement ends before dancing and paused performers freeze", () => {
  const material = new MeshLambertMaterial();
  const k = makeKit({ paint: material, shade: material }, true);
  const [p] = createPeople(1);
  p.locationId = CLUB_ID;
  const m = { x: 0, y: 0, locationId: CLUB_ID };
  const state = { people: [p], motion: { [p.id]: m }, activitySeconds: 2 };
  const rooms = [{ b: { type: "club" }, x: 0, z: 0, w: 150, h: 110, open: false }];
  function sample(clock) {
    const people = drawLife(k, state, rooms, (_,__,r) => r === 36, null, [], 5, null, clock);
    assert.equal(people.length, 1);
    return [hips, hand].map(part => {
      const mesh = k.group.children.find(m => m.geometry === part);
      return mesh.instanceMatrix.array.slice(0, mesh.count * 16);
    });
  }
  for (const spot of [0, 1, 2, 3, booth]) {
    p.danceSpot = spot;
    m.route = [{ x: 1, y: 0 }];
    m.pose = "idle";
    const idle = sample(1);
    m.pose = clubTarget(p).pose;
    assert.deepEqual(sample(1), idle);
    m.route = [];
    const dancing = sample(1);
    assert.notDeepEqual(dancing, idle);
    assert.deepEqual(sample(2), dancing);
    state.activitySeconds += .18;
    assert.notDeepEqual(sample(2), dancing);
  }
  release(k.group);
  material.dispose();
});

test("changing moves eases between phrases over half a beat with a grounded foot", () => {
  for (const from of styles.keys()) for (let sample=0;sample<32;sample++) {
    const style = (from+1)%styles.length, at = sample*beat/8;
    const first = dancePose(style,at,4,{from,at});
    near(first.arm(1).y,dancePose(from,at,4).arm(1).y);
    const end = at + beat/2;
    near(dancePose(style,end,4,{from,at}).lean,dancePose(style,end,4).lean);
    for (let frame=1;frame<=12;frame++) {
      const pose = dancePose(style,at+beat*frame/24,4,{from,at});
      near(Math.min(pose.foot(-1).lift,pose.foot(1).lift),0);
      for (const side of [-1,1]) {
        const shoe = pose.foot(side);
        assert.ok(Math.hypot(shoe.x-pose.lean,8.55-pose.compression-shoe.lift,shoe.z)<8.72);
      }
    }
  }
});

test("the door guard is animated staff and does not enter the selectable population", () => {
  const material = new MeshLambertMaterial();
  const k = makeKit({paint:material,shade:material},true);
  const people = createPeople(5);
  const state = {people, motion:{}, hour:20, activitySeconds:1.4};
  people.forEach((p,i) => {
    joinParty(p,people,{queue:i===4});
    const t = clubTarget(p);
    state.motion[p.id] = {...t, locationId:CLUB_ID, stationFacing:t.facing};
  });
  const rooms = [{b:{type:"club"}, x:0, z:0, w:172, h:124}];
  function handsAt(seconds) {
    people[4].doorSeconds = seconds;
    const pick = drawLife(k,state,rooms,(_,__,r)=>r===36,null,[],5);
    assert.deepEqual(pick.map(item=>item.p), people);
    const hands = k.group.children.find(m => m.geometry === hand);
    assert.equal(hands.count, (people.length + Number(state.hour === 20))*2);
    const positions = hands.instanceMatrix.array.slice(0,hands.count*16);
    assert.ok(positions.every(Number.isFinite));
    return positions;
  }
  assert.deepEqual(handsAt(1),handsAt(1));
  assert.notDeepEqual(handsAt(1),handsAt(5.5));
  state.hour = 0;
  handsAt(0);
  release(k.group);
  material.dispose();
});

test("town dancers can interrupt a transition without snapping back to the previous pose", async () => {
  const { changeMove } = await import("../src/nightlife.js");
  const { residentSeed } = await import("../src/utils.js");
  const p = {id:"person-1", locationId:CLUB_ID, danceSpot:0, danceMove:0};
  const m = {}, seed = residentSeed(p.id);
  const sample = time => dancePose(p.danceMove, time, seed, m.danceChange);
  for (let i = 0; i < 12; i++) {
    const time = 1.72 + i * .081;
    const before = sample(time);
    changeMove(p, m, time);
    const after = sample(time);
    for (const side of [-1, 1]) {
      assert.deepEqual(after.foot(side), before.foot(side));
      for (const axis of ["x", "y", "z"]) near(after.arm(side)[axis], before.arm(side)[axis]);
    }
  }
  changeMove(p, m, null);
  assert.equal(m.danceChange, null);
});
