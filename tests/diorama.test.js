import test from "node:test";
import assert from "node:assert/strict";
import { buildings } from "../src/constants.js";
import { roomSize, homeBedSlots } from "../src/spaces.js";
import { toPixels, toPercent } from "../src/layout.js";
import { entrancePaths } from "../src/navigation.js";
import { project, ground, pickSleeper, viewPitch } from "../src/diorama/projection.js";
import { blocksView } from "../src/diorama/scene.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { buildExterior, lotVariant } from "../src/diorama/buildings.js";
import { buildInterior } from "../src/diorama/interiors.js";
import { buildLandscape } from "../src/diorama/landscape.js";
import { buildCountryside } from "../src/diorama/countryside.js";
import { drawLife } from "../src/diorama/life.js";
import { MeshLambertMaterial } from "../src/vendor/three.module.min.js";

const enclosed = buildings.filter((b) => !["square", "graveyard"].includes(b.type));
function lot(b) {
  const { x, y: z } = toPixels(b),
    [w, h] = roomSize(b);
  return { b, x, z, w, h };
}
function batch(dynamic = false) {
  const paint = new MeshLambertMaterial();
  const kit = makeKit({ paint, glass: paint, shade: paint, light: paint }, dynamic);
  // Three's instance transforms can be exercised without a canvas or GPU.
  kit.sign = () => {};
  return kit;
}
function verify(group) {
  let count = 0;
  for (const mesh of group.children) {
    assert.ok(mesh.isInstancedMesh);
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    assert.ok(mesh.instanceColor.array.every(Number.isFinite));
    count += mesh.count;
  }
  return count;
}
test("screen projection and ground picking agree across the map and at different zooms", () => {
  for (const b of buildings)
    for (const zoom of [0.46, 1, 2.5, 8]) {
      const p = toPixels(b),
        offset = project(p.x - 1050, p.y - 697);
      const x = 690 + zoom * offset.x,
        y = 410 + zoom * offset.y;
      const q = ground((x - 690) / zoom, (y - 410) / zoom);
      assert.ok(Math.abs(q.x + 1050 - p.x) < 1e-8);
      assert.ok(Math.abs(q.y + 697 - p.y) < 1e-8);
      assert.ok(project(p.x, p.y, 30).y < project(p.x, p.y).y);
    }
});
test("a tall foreground spire clears the café, and buildings behind it keep their roofs", () => {
  const cafe = lot(buildings.find((b) => b.type === "restaurant"));
  const church = lot(buildings.find((b) => b.type === "church"));
  assert.equal(blocksView(church, cafe), true);
  assert.equal(blocksView(cafe, church), false);
  assert.equal(blocksView(lot(buildings[0]), cafe), false);
});
test("all enclosed lots have finite, batched exterior and cutaway geometry", () => {
  for (const b of enclosed) {
    for (const build of [buildExterior, buildInterior]) {
      const kit = batch();
      build(kit, b);
      assert.ok(verify(kit.finish()) > 50, b.type);
      release(kit.group);
    }
    assert.equal(lotVariant(b), lotVariant({ ...b, id: "construction-preview" }));
  }
});
test("decorative gardens and pond wildlife yield to new lots", () => {
  function landscape(town) {
    const kit = batch();
    const ponds = buildLandscape(
      kit,
      town,
      entrancePaths(town).map((path) => path.points),
    );
    buildCountryside(kit);
    const count = verify(kit.finish());
    assert.ok(kit.group.children.length < count / 10);
    release(kit.group);
    return ponds;
  }
  const original = landscape(buildings);
  assert.ok(original.length);
  const { x, z } = original[0];
  const expanded = landscape([...buildings, { id: "extra", type: "home", x: x / 23, y: z / 16 }]);
  assert.ok(!expanded.some((p) => p.x === x && p.z === z));
});
test("resident visibility follows the roof at the physical location, including while paused", () => {
  const home = lot(buildings[0]),
    p = { id: "a", alive: true, status: "At home", locationId: home.b.id };
  const m = { x: home.b.x, y: home.b.y, locationId: p.locationId, pose: "idle", route: [] };
  const state = {
    people: [p],
    motion: { a: m },
    crimeEncounters: [],
    activitySeconds: 4,
    hour: 9,
    running: false,
  };
  const kit = batch(true);
  const draw = () => drawLife(kit, state, [home], () => true);
  assert.equal(draw().length, 0);
  home.open = true;
  assert.equal(draw()[0].p, p);
  assert.ok(verify(kit.group) > 0);
  const transforms = kit.group.children.map((m) => m.instanceMatrix.array.slice());
  draw();
  assert.deepEqual(
    kit.group.children.map((m) => m.instanceMatrix.array),
    transforms,
  );
  home.open = false;
  assert.equal(draw().length, 0);
  release(kit.group);
});

test("passing traffic uses the scenery sightline only when tracking a pedestrian up close", () => {
  const pedestrians = batch(true), traffic = batch(true);
  const people = ["walker","driver","passenger"].map(id => ({id, alive:true, status:"Traveling"}));
  const motion = {
    walker: {x:57, y:30, pose:"walking"},
    driver: {x:57, y:31, vehicle:"bus", facing:"west"},
    passenger: {x:57, y:31, vehicle:"passenger", facing:"west"},
  };
  const state = {people,motion,followId:"walker"};
  const draw = scale => drawLife(pedestrians,state,[],()=>true,null,[],scale,traffic);
  const count = group => group.children.reduce((n,m) => n+m.count,0);
  const previous = structuredClone(motion);
  const picks = draw(6);
  assert.equal(traffic.group.visible,true);
  assert.ok(verify(traffic.group)>100);
  const total = count(traffic.group)+count(pedestrians.group);
  state.followId = "passenger";
  assert.deepEqual(draw(6),picks);
  assert.equal(traffic.group.visible,false);
  assert.equal(count(pedestrians.group),total);
  state.followId = "walker";
  draw(.8);
  assert.equal(traffic.group.visible,false);
  draw(6);
  assert.equal(traffic.group.visible,true);
  assert.equal(count(traffic.group)+count(pedestrians.group),total);
  assert.deepEqual(motion,previous);
  release(pedestrians.group);
  release(traffic.group);
});

test("pillow, quilt and foot stripe pick the visible sleeper across rows at both follow zooms", () => {
  const kit = batch(true);
  for (const capacity of [2, 3, 4, 6, 8, 10, 12]) {
    const home = lot({ ...buildings.find(b => b.id === "house-3"), capacity });
    home.open = true;
    const slots = homeBedSlots(home.b).slice(0, capacity);
    const people = slots.map(({ index }) => ({
      id: "resident-" + index, alive: true, status: "Sleeping", isChild: index > 1,
      locationId: home.b.id, homeId: home.b.id,
    }));
    const motion = {};
    for (const [i, slot] of slots.entries()) {
      assert.equal(slot.compact, capacity > 2);
      motion[people[i].id] = { ...toPercent(home.x + slot.x, home.z + slot.y),
        pose: "sleeping", route: [], locationId: home.b.id };
    }
    const state = { people, motion, hour: 1, running: false, crimeEncounters: [] };
    for (const scale of [1, 6.1, 7.2]) {
      const actors = drawLife(kit, state, [home], () => true, null, [], scale);
      const angle = viewPitch(scale);
      for (const [i, slot] of slots.entries()) {
        for (const [dx, dz, h] of [[0,-12,7.7], [0,0,9], [0,13,6.55], [-9,13,6.55], [9,13,6.55]]) {
          const tap = project(home.x + slot.x + dx * slot.widthScale, home.z + slot.y + dz, h, angle);
          assert.equal(pickSleeper(actors, ground(tap.x, tap.y, angle), angle), people[i]);
        }
      }
    }
    motion[people[0].id].pose = "idle";
    assert.equal(drawLife(kit, state, [home], () => true)[0].bed, undefined);
    home.open = false;
    assert.equal(drawLife(kit, state, [home], () => true).length, 0);
  }
  release(kit.group);
});
