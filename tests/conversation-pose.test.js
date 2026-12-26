import test from "node:test";
import assert from "node:assert/strict";
import { conversationPose } from "../src/conversation-pose.js";
import { bodyPose } from "../src/diorama/motion.js";
import { LINE_SECONDS } from "../src/dialogue.js";

function scene() {
  const people = ["a", "b", "c"].map(id => ({id, alive:true, locationId:"town-square"}));
  const motion = Object.fromEntries(people.map(({id}, i) => [id, {
    x:[50,54,49][i], y:50, locationId:"town-square", stationFacing:"south",
    pose:i === 1 ? "idle" : "talking"
  }]));
  return {people, motion, activitySeconds:20, activeChat:{
    startedAt:20, personId:"a", otherId:"b", placeId:"town-square", lines:[{text:"Ready?"},{text:"Yes."}]
  }};
}

test("a closer bystander cannot steal the speaker's attention, even beyond 55 pixels", () => {
  const s = scene(), [a,b,c] = s.people;
  assert.equal(conversationPose(s,a).facing,"east");
  assert.equal(conversationPose(s,b).facing,"west");
  assert.equal(conversationPose(s,c),null);
  s.motion.b.y = 43;
  assert.equal(conversationPose(s,a).facing,"north");
  assert.equal(conversationPose(s,b).facing,"south");
  assert.equal(s.motion.a.stationFacing,"south");
});

test("one speaker emphasizes a line, the listener nods later and the roles swap", () => {
  const s = scene(), [a,b] = s.people;
  const at = t => { s.activitySeconds = 20 + t * LINE_SECONDS; };
  at(.31);
  const first = conversationPose(s,a);
  assert.ok(first.beat > .99 && first.speaking);
  assert.equal(conversationPose(s,b).beat,0);
  s.running = false;
  assert.deepEqual(conversationPose(structuredClone(s),a),first);
  at(.74);
  assert.equal(conversationPose(s,a).beat,0);
  assert.ok(conversationPose(s,b).beat > .99);
  at(1.39);
  assert.ok(conversationPose(s,b).speaking && conversationPose(s,b).beat > .99);
  assert.equal(conversationPose(s,a).beat,0);
  at(2.01);
  assert.equal(conversationPose(s,a),null);
});

test("no partner pose while boarding, leaving, overlapping or missing", () => {
  for (const patch of [{vehicle:"bus"}, {route:[{x:51,y:50}]}, {x:50}, {finalX:60}, null]) {
    const s = scene();
    s.motion.b = patch && {...s.motion.b, ...patch};
    assert.equal(conversationPose(s,s.people[0]),null);
  }
  const s = scene();
  s.activeChat.kind = "ride";
  assert.equal(conversationPose(s,s.people[0]),null);
});

test("seated listeners turn at the waist and neck without pivoting their shoes", () => {
  const s = scene();
  s.activitySeconds += .74 * LINE_SECONDS;
  const chat = conversationPose(s,s.people[1]);
  const pose = bodyPose({m:s.motion.b,time:1,angle:0,seed:3,seated:true,chat});
  assert.equal(pose.angle,0);
  assert.equal(pose.lean,0);
  assert.ok(pose.headYaw < 0 && pose.twist < 0 && pose.headPitch > .1);
  assert.deepEqual(pose.arm(1),pose.arm(-1));
});
