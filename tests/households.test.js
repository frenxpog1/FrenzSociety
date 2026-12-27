import test from "node:test";
import assert from "node:assert/strict";
import { buildings } from "../src/constants.js";
import { Box3, Matrix4 } from "../src/vendor/three.module.min.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { porchDetails, roomDetails } from "../src/diorama/households.js";

const homes = buildings.filter(b => b.type === "home");

function fixtures(build, home) {
  const k = makeKit({});
  build(k, home, 32);
  const group = k.finish();
  const boxes = [];
  const matrix = new Matrix4();
  for (const mesh of group.children) {
    assert.ok(mesh.isInstancedMesh);
    mesh.geometry.computeBoundingBox();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      boxes.push(new Box3().copy(mesh.geometry.boundingBox).applyMatrix4(matrix));
    }
  }
  release(group);
  return boxes;
}

test("the ten founding homes retain different porch and room details after redecorating", () => {
  for (const build of [porchDetails, roomDetails]) {
    const designs = new Set();
    for (const home of homes) {
      const boxes = fixtures(build, home);
      assert.ok(boxes.length > 0 && boxes.length <= 40, home.id);
      assert.deepEqual(fixtures(build, { ...home, interiorStyle: "coastal" }), boxes);
      designs.add(JSON.stringify(boxes));
    }
    assert.equal(designs.size, 10);
  }
});

test("player-built homes keep the same furnishings when reloaded with a UUID", () => {
  const newHome = { id: "house-ea9a76ea-9235-4b70-a981-24930000000a", type: "home" };
  for (const build of [porchDetails, roomDetails]) {
    assert.deepEqual(fixtures(build, newHome), fixtures(build, homes[9]));
  }
});

test("household details stay clear of the steps, living area, dining seats and beds", () => {
  for (const home of homes) {
    for (const { min, max } of fixtures(porchDetails, home)) {
      assert.ok(min.x > 14 && max.x < 51 && min.z >= 33 && max.z < 50, home.id);
    }
    for (const { min, max } of fixtures(roomDetails, home)) {
      const onWall = min.z >= -45 && max.z < -39 && min.y > 7;
      const besideKitchen = min.x > 31 && max.x < 57 && min.z > -5 && max.z < 12;
      assert.ok(onWall || besideKitchen, home.id);
    }
  }
});
