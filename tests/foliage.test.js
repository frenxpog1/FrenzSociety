import test from "node:test";
import assert from "node:assert/strict";
import { Matrix4, Vector3 } from "../src/vendor/three.module.min.js";
import { makeKit } from "../src/diorama/kit.js";
import { bough, roots, spray, whorl, weepingWillow } from "../src/diorama/foliage.js";

test("crowns keep their wind mask and district culling, while roots remain anchored", () => {
  assert.ok(bough.userData.foliage);
  assert.ok(bough.index.count / 3 <= 120, "the crown is repeated on thousands of branches");
  for (const mesh of [bough, whorl, spray, roots]) {
    const { position, leaf, normal } = mesh.attributes;
    assert.ok(position.array.every(Number.isFinite));
    assert.ok(mesh.index.array.every(i => i < position.count));
    for (let i = 0; i < normal.count; i++)
      assert.ok(Math.abs(new Vector3().fromBufferAttribute(normal, i).length() - 1) < .001);
    if (mesh === roots) {
      assert.equal(leaf, undefined);
      mesh.computeBoundingBox();
      assert.ok(mesh.boundingBox.min.y < 0 && mesh.boundingBox.max.y > 0);
    } else {
      assert.equal(leaf.count, position.count);
      assert.ok(leaf.array.every(value => value === 1));
    }
  }
});

test("willows share one batch of hanging shoots and keep their tips above ground", () => {
  const k = makeKit({});
  weepingWillow(k, 844, 791, 41);
  weepingWillow(k, 975, 572, 30);
  const batches = k.finish().children.filter(mesh => mesh.geometry.name === "Trailing willow leaves");
  assert.equal(batches.length, 1);
  const [shoots] = batches;
  const { position, leaf } = shoots.geometry.attributes;
  assert.equal(leaf.count, position.count);
  assert.ok(shoots.count > 2);
  const point = new Vector3(), matrix = new Matrix4();
  const heights = new Set();
  for (let i = 0; i < shoots.count; i++) {
    shoots.getMatrixAt(i, matrix);
    let tip = Infinity;
    for (let j = 0; j < position.count; j++)
      tip = Math.min(tip, point.fromBufferAttribute(position, j).applyMatrix4(matrix).y);
    assert.ok(Number.isFinite(tip) && tip > 0);
    heights.add(Math.round(tip));
  }
  assert.ok(heights.size > 10, "tips form a broken edge along the banks");
});
