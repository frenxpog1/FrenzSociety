import test from "node:test";
import assert from "node:assert/strict";
import { buildings, jobs } from "../src/constants.js";
import { createPeople } from "../src/people.js";
import { conversationFor } from "../src/interactions.js";
import { boardingLines, saveTranscript, speakerFor, LINE_SECONDS } from "../src/dialogue.js";
import { recordMoment } from "../src/moments.js";
import { createSnapshot, decodeSnapshot } from "../src/persistence.js";
import { poseForPortrait, drawLife, stepPose } from "../src/diorama/life.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { MeshLambertMaterial } from "../src/vendor/three.module.min.js";

const square = buildings.find(b => b.type === "square");
const town = () => ({
  day: 1, hour: 19, people: createPeople(15), motion: {}, relationships: {},
  townTreasury: 0, casinoBankroll: 5000, deathAge: 82, populationSize: 15,
  speed: 1, resumeDelay: 0, activitySeconds: 12,
});
const reload = state => decodeSnapshot(JSON.stringify(createSnapshot(state, buildings, jobs))).state;

test("a role-specific duet keeps the officer and driver in their roles through reload", () => {
  const s = town(), officer = s.people[0], driver = s.people[8];
  officer.locationId = driver.locationId = square.id;
  const { first, second, lines } = conversationFor(s, driver, officer, square, {});
  assert.equal(first.id, officer.id);
  assert.equal(second.id, driver.id);
  assert.match(lines[0].text, /station/);
  assert.match(lines[1].text, /long way/);
  const title = saveTranscript(s, first, second, lines);
  const event = recordMoment(s, {
    kind: "chat", personId: first.id, otherId: second.id, placeId: square.id, title, lines,
  });
  s.activeChat = { ...event, startedAt: s.activitySeconds };
  s.activitySeconds += LINE_SECONDS + .1;
  const copy = reload(s);
  assert.equal(speakerFor(copy, driver.id).speaking, true);
  assert.equal(speakerFor(copy, driver.id).text, lines[1].text);
  assert.deepEqual(copy.conversations, s.conversations);
  const next = conversationFor(copy, copy.people[0], copy.people[8], square, {});
  assert.ok(next.lines.every(l => !lines.some(previous => previous.text === l.text)));
});

test("town and pair history reject repeats with swapped speakers, even beyond recent town chats", () => {
  const s = town(), [a, b, c, d] = s.people;
  for (const p of [a, b, c, d]) p.job = null;
  const place = { type: "church" };
  const { lines } = conversationFor(s, a, b, place, {});
  saveTranscript(s, a, b, lines);
  assert.equal(conversationFor(s, c, d, place, {}), null);
  for (let i = 0; i < 11; i++)
    saveTranscript(s, c, d, [{ speaker: c.name, text: "filler " + i }, { speaker: d.name, text: "reply " + i }]);
  const copy = reload(s);
  assert.equal(conversationFor(copy, copy.people[1], copy.people[0], place, {}), null);
  assert.ok(conversationFor(copy, copy.people[2], copy.people[3], place, {}));
});

test("a recent robbery belongs to the victim and cannot be inferred from a casino loss", () => {
  const s = town(), [a, b, c] = s.people;
  recordMoment(s, { kind: "casino", personId: b.id, title: "Lost a bet", amount: -40 });
  assert.equal(conversationFor(s, a, b, square, {}).topic, "money");
  recordMoment(s, { kind: "crime", personId: b.id, otherId: c.id, title: "Robbery", outcome: "escaped" });
  const chat = conversationFor(s, a, b, square, {});
  assert.equal(chat.topic, "robbery");
  assert.equal(chat.lines[0].speaker, b.name);
  assert.notEqual(conversationFor(s, a, c, square, {}).topic, "robbery");
  assert.notEqual(conversationFor(s, b, c, square, {}).topic, "robbery");
  s.day++;
  assert.notEqual(conversationFor(s, a, b, square, {}).topic, "robbery");
});

test("boarding conversations fall silent once the replies for this stop are exhausted", () => {
  const s = town(), rider = s.people[14], driver = s.people[8], stop = { name: "School" };
  const one = boardingLines(s, rider, driver, stop);
  saveTranscript(s, rider, driver, one);
  const two = boardingLines(s, rider, driver, stop);
  assert.notEqual(one[0].text, two[0].text);
  saveTranscript(s, rider, driver, two);
  const copy = reload(s);
  assert.equal(boardingLines(copy, rider, driver, stop), undefined);
});

test("each planted shoe stays in place as the body advances at walking or running pace", () => {
  for (const running of [false, true]) for (const scale of [.65, .88, .94]) {
    const cycle = running ? 42 : 32;
    for (const side of [-1, 1]) {
      const start = side > 0 ? 0 : Math.PI / 2;
      const planted = stepPose(start, side, running, scale);
      const distance = cycle / 8;
      const next = stepPose(start + 2 * Math.PI * distance / cycle, side, running, scale);
      assert.equal(next.lift, 0);
      assert.ok(Math.abs((planted.z - next.z) * scale - distance) < 1e-8);
      assert.ok(stepPose(start + .75 * Math.PI, side, running, scale).lift > 0);
    }
  }
});

test("neutral 3D portraits reuse the actual close-up mesh, wardrobe and palette", () => {
  const material = new MeshLambertMaterial();
  const kit = () => makeKit({ paint: material, shade: material });
  const geometry = group => group.children.map(m => [m.instanceMatrix.array, m.instanceColor.array]);
  for (const p of createPeople(9)) {
    const portrait = kit(), map = kit();
    poseForPortrait(portrait, p);
    portrait.finish();
    const motion = { [p.id]: { x: 0, y: 0, pose: "idle", stationFacing: "south" } };
    drawLife(map, { people: [p], motion, activitySeconds: 1 }, [], (_, __, radius) => radius === 36, null, [], 4);
    assert.ok(portrait.group.children.length);
    assert.deepEqual(geometry(portrait.group), geometry(map.group));
    release(portrait.group);
    release(map.group);
  }
  material.dispose();
});
