import test from "node:test";
import assert from "node:assert/strict";
import { buildings } from "../src/constants.js";
import { publicWalks } from "../src/lanes.js";
import { placementIssue, toPercent } from "../src/layout.js";
import { buildLandscape } from "../src/diorama/landscape.js";
import { buildPaths } from "../src/diorama/terrain.js";
import { makeKit } from "../src/diorama/kit.js";
import { project, ground, viewPitch } from "../src/diorama/projection.js";

function withHomeAt(x, y) {
  const lot = { id: "extra", type: "home", ...toPercent(x, y) };
  assert.equal(placementIssue(lot, buildings), null);
  return [...buildings, lot];
}

test("new construction retires the garden and its click targets together", () => {
  function landmarks(map) {
    const kit = makeKit({});
    kit.sign = () => {};
    buildLandscape(kit, map, buildPaths(kit, map));
    return new Set(kit.group.userData.landmarks.map(site => site.id));
  }
  const before = landmarks(buildings);
  for (const id of ["showGarden", "showQuay", "showExchange", "visitPark", "showMill", "showCourt"]) {
    assert.ok(before.has(id), id);
  }
  before.delete("showGarden");
  assert.deepEqual(landmarks(withHomeAt(2049, 617)), before);
});

test("a house across the last stretch of a lane preserves the rest of the path", () => {
  const paths = map => publicWalks(map).find(([[x, y]]) => x === 1450 && y === 1240);
  const before = paths(buildings);
  assert.deepEqual(before.at(-1), [2080, 1240]);
  assert.deepEqual(paths(withHomeAt(2080, 1240)), before.slice(0, -1));
});

test("screen picking stays aligned through the full map to street camera transition", () => {
  for (const scale of [0.14, 1, 2.55, 3.6, 4.5, 5.2, 6]) {
    const angle = viewPitch(scale);
    for (const [x, z] of [[-1059, -74], [937, -133], [-83, 90]]) {
      const p = project(x, z, 0, angle);
      const hit = ground(p.x, p.y, angle);
      assert.ok(Math.hypot(hit.x - x, hit.y - z) < 1e-8);
    }
  }
});
