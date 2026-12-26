import test from "node:test";
import assert from "node:assert/strict";
import { buildings } from "../src/constants.js";
import { occupiedLots } from "../src/diorama/scene.js";
import { buildLandscape } from "../src/diorama/landscape.js";
import { buildPaths } from "../src/diorama/terrain.js";
import { makeKit } from "../src/diorama/kit.js";
import { placementIssue, toPixels, toPercent } from "../src/layout.js";
import { roomSize } from "../src/spaces.js";
import { BUS_STOPS } from "../src/transit.js";

test("windows follow physical occupants, including residents who have yet to start moving", () => {
  const rooms = buildings.map(b => {
    const { x, y: z } = toPixels(b);
    const [w, h] = roomSize(b);
    return { b, x, z, w, h };
  });
  const state = {
    people: [
      { id: "cook", alive: true, locationId: "restaurant" },
      { id: "driver", alive: true, locationId: "office-1" },
      { id: "retired", alive: false, locationId: "house-3" },
      { id: "newcomer", alive: true, locationId: "house-4" },
    ],
    motion: {
      cook: { x: buildings[0].x, y: buildings[0].y },
      driver: { x: buildings[1].x, y: buildings[1].y, vehicle: "car" },
    },
  };
  assert.deepEqual(occupiedLots(rooms, state), new Set([buildings[0].id, "house-4"]));
  state.motion.cook = toPercent(1090, 886);
  assert.deepEqual(occupiedLots(rooms, state), new Set(["house-4"]));
});

test("the Park Street shelter is by the real stop and yields to a new home", () => {
  function signs(map) {
    const k = makeKit({});
    const signs = [];
    k.sign = (x, y, z, w, h, text) => {
      if (text === "PARK STREET") signs.push({ x, z, w });
    };
    buildLandscape(k, map, buildPaths(k, map));
    return signs;
  }
  const stop = BUS_STOPS.find(s => s.name === "Café");
  const initial = signs(buildings);
  assert.equal(initial.length, 1);
  const [{ x, z, w }] = initial;
  assert.ok(Math.hypot(x - stop.curb.x, z - stop.curb.y) < 55);
  assert.ok(x + w / 2 < stop.curb.x - 10, "entrance path clear");
  const lot = { id: "extra", type: "home", ...toPercent(1000, 802) };
  assert.equal(placementIssue(lot, buildings), null);
  assert.deepEqual(signs([...buildings, lot]), []);
});
