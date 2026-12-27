import test from "node:test";
import assert from "node:assert/strict";
import { buildings, jobs, moonrise } from "../src/constants.js";
import {
  SAVE_KEY, BACKUP_KEY, LEGACY_SAVE_KEY, LEGACY_BACKUP_KEY,
  applySnapshot, createSnapshot, decodeSnapshot, readLocal, saveLocal,
} from "../src/persistence.js";

// Construct a Willow Creek save independently of the new snapshot writer.
// No personal data, real localStorage or live browser profile is involved.
function willowCreek(day) {
  const resident = {
    id: "person-1", name: "Ari", ageDays: 9420, alive: true, money: 123,
    homeId: "house-1", locationId: "restaurant", status: "Eating",
    hunger: 44, energy: 70, happiness: 80,
    mealOrder: { stage: "eating", elapsed: 2, paid: true, seat: 1 },
  };
  return JSON.stringify({
    format: "frenz-society", version: 1, savedAt: "2026-12-26T07:00:00.000Z",
    town: {
      day, hour: 13, speed: 3, deathAge: 82, resumeDelay: 0, populationSize: 15,
      buildings: buildings.filter(b => b.type !== "club"), jobs,
      people: [resident], relationships: {}, townTreasury: 840, casinoBankroll: 4100,
      eventLog: [{ stamp: "Day 2, 11 AM", message: "Lunch break" }],
    },
  });
}

function memory(entries) {
  const slots = new Map(entries);
  const writes = [];
  return {
    slots, writes,
    getItem: key => slots.get(key) ?? null,
    setItem(key, raw) {
      writes.push(key);
      slots.set(key, raw);
    },
  };
}

function save(snapshot, storage) {
  const result = saveLocal(snapshot.state, snapshot.buildings, snapshot.jobs, storage);
  assert.equal(result.ok, true, result.error);
}

test("migrating and rotating v2 saves leaves both Willow Creek rollback slots byte-identical", () => {
  assert.equal(LEGACY_SAVE_KEY, "frenz-society.save.v1");
  assert.equal(LEGACY_BACKUP_KEY, "frenz-society.backup.v1");
  assert.equal(SAVE_KEY, "frenz-society.save.v2");
  assert.equal(BACKUP_KEY, "frenz-society.backup.v2");
  const old = [[LEGACY_SAVE_KEY, willowCreek(9)], [LEGACY_BACKUP_KEY, willowCreek(8)]];
  const storage = memory(old);
  const { snapshot, legacy } = readLocal(storage);
  assert.equal(legacy, true);
  assert.equal(readLocal(storage, true).snapshot.state.day, 8);
  assert.deepEqual(storage.writes, []);
  const resumed = { running: true };
  applySnapshot(snapshot, resumed, [], []);
  assert.equal(resumed.running, false);
  assert.equal(resumed.day, 9);
  assert.equal(resumed.townTreasury, 840);
  assert.equal(resumed.people[0].money, 123);
  assert.equal(resumed.people[0].mealOrder.elapsed, 2);
  assert.equal(resumed.eventLog[0].message, "Lunch break");
  assert.deepEqual(resumed.gatherings, []);
  assert.deepEqual(snapshot.buildings.filter(b => b.type === "club"), [moonrise]);

  save(snapshot, storage);
  assert.equal(JSON.parse(storage.getItem(SAVE_KEY)).version, 2);
  assert.equal(readLocal(storage, true).empty, true);
  snapshot.state.day++;
  save(snapshot, storage);
  assert.equal(readLocal(storage).legacy, false);
  assert.equal(readLocal(storage).snapshot.state.day, 10);
  const backup = readLocal(storage, true);
  assert.equal(backup.snapshot.state.day, 9);
  save(backup.snapshot, storage);
  assert.equal(readLocal(storage, true).snapshot.state.day, 10);
  assert.ok(storage.writes.every(key => key === SAVE_KEY || key === BACKUP_KEY));
  for (const [key, raw] of old) assert.equal(storage.getItem(key), raw);
});

test("a local v1 club export retains the dancer and does not install a second Moonrise", () => {
  const copy = JSON.parse(willowCreek(4));
  copy.town.buildings.push(moonrise);
  copy.town.hour = 20;
  Object.assign(copy.town.people[0], {
    locationId: moonrise.id, status: "Dancing · Shuffle", mealOrder: null,
    danceSpot: 0, danceMove: 2, partySeconds: 3,
  });
  const { state, buildings: lots, jobs: work } = decodeSnapshot(JSON.stringify(copy));
  const exported = createSnapshot(state, lots, work);
  assert.equal(exported.version, 2);
  assert.deepEqual(exported.town.buildings.filter(b => b.type === "club"), [moonrise]);
  const [dancer] = decodeSnapshot(JSON.stringify(exported)).state.people;
  assert.deepEqual([dancer.danceSpot, dancer.danceMove, dancer.partySeconds], [0, 2, 3]);
});

test("a missing or corrupt primary recovers the matching backup without overwriting it", () => {
  for (const legacy of [true, false]) {
    const primary = legacy ? LEGACY_SAVE_KEY : SAVE_KEY;
    const backup = legacy ? LEGACY_BACKUP_KEY : BACKUP_KEY;
    const storage = memory([[LEGACY_SAVE_KEY, willowCreek(6)], [LEGACY_BACKUP_KEY, willowCreek(5)]]);
    const snapshot = decodeSnapshot(willowCreek(4));
    const good = legacy ? willowCreek(4) :
      JSON.stringify(createSnapshot(snapshot.state, snapshot.buildings, snapshot.jobs));
    for (const bad of [null, "", "{broken"]) {
      storage.slots.set(primary, bad);
      storage.slots.set(backup, good);
      const current = readLocal(storage);
      assert.ok(current.error);
      const recovered = readLocal(storage, true);
      assert.equal(recovered.legacy, legacy);
      assert.equal(recovered.snapshot.state.day, 4);
      save(recovered.snapshot, storage);
      assert.equal(storage.getItem(backup), good);
      assert.equal(readLocal(storage).snapshot.state.day, 4);
      if (legacy) {
        assert.equal(storage.getItem(primary), bad);
        storage.slots.delete(SAVE_KEY);
      }
    }
    assert.ok(storage.writes.every(key => key === SAVE_KEY));
  }
});

test("damaged v2 never silently rolls back to v1, unreadable v1 is left untouched", () => {
  const storage = memory([[SAVE_KEY, "{broken"], [LEGACY_SAVE_KEY, willowCreek(6)],
    [LEGACY_BACKUP_KEY, willowCreek(5)]]);
  assert.ok(readLocal(storage).error);
  assert.equal(readLocal(storage, true).empty, true);
  storage.slots.set(BACKUP_KEY, "also broken");
  assert.ok(readLocal(storage, true).error);
  const unreadable = memory([[LEGACY_SAVE_KEY, "{broken"], [LEGACY_BACKUP_KEY, ""]]);
  assert.ok(readLocal(unreadable).error);
  assert.ok(readLocal(unreadable, true).error);
  assert.deepEqual(storage.writes, []);
  assert.deepEqual(unreadable.writes, []);
});

test("an invalid new snapshot or a failed backup write cannot replace a valid town", () => {
  const storage = memory([[LEGACY_SAVE_KEY, willowCreek(6)]]);
  const { snapshot } = readLocal(storage);
  save(snapshot, storage);
  const before = new Map(storage.slots);
  snapshot.state.people[0].money = -1;
  assert.equal(saveLocal(snapshot.state, snapshot.buildings, snapshot.jobs, storage).ok, false);
  assert.deepEqual(storage.slots, before);
  snapshot.state.people[0].money = 12;
  const write = storage.setItem;
  storage.setItem = (key, raw) => {
    if (key === BACKUP_KEY) throw new Error("No room for backup");
    write(key, raw);
  };
  assert.equal(saveLocal(snapshot.state, snapshot.buildings, snapshot.jobs, storage).ok, false);
  assert.deepEqual(storage.slots, before);
});
