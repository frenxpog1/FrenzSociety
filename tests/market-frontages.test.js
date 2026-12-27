import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Matrix4, MeshBasicMaterial, Raycaster, Vector3 } from "../src/vendor/three.module.min.js";
import { buildings } from "../src/constants.js";
import { toPixels } from "../src/layout.js";
import { bakeryTarget, orderingBread } from "../src/bakery.js";
import { marketFrontages } from "../src/market-plan.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { shopfronts } from "../src/diorama/market.js";

function frontage(t, site) {
  const paint = new MeshBasicMaterial(), shadow = new MeshBasicMaterial();
  const kit = makeKit({ paint, glass: paint, lamp: paint, glazing: paint, shade: shadow, light: shadow });
  t.after(() => { release(kit.group); paint.dispose(); shadow.dispose(); });
  kit.sign = () => {};
  const center = toPixels(site.square);
  const bays = shopfronts(kit, center.x, center.y, (x, z, w, d, build) => {
    if (x - w / 2 === site.bounds.left) build();
  }, buildings);
  assert.deepEqual(bays, [site.bounds]);
  return kit.finish().children.filter(mesh => mesh.material !== shadow);
}

test("all solid shop details fit the allocated lots, including eaves, shutters and stock", t => {
  const matrix = new Matrix4(), vertex = new Vector3();
  for (const site of marketFrontages(buildings)) {
    const box = new Box3();
    for (const mesh of frontage(t, site)) {
      const { position, normal } = mesh.geometry.attributes;
      assert.ok(normal.array.every(Number.isFinite));
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        for (let j = 0; j < position.count; j++)
          box.expandByPoint(vertex.fromBufferAttribute(position, j).applyMatrix4(matrix));
      }
    }
    const { left, right, top, bottom } = site.bounds;
    assert.ok(box.min.x >= left - .001 && box.max.x <= right + .001);
    assert.ok(box.min.z >= top - .001 && box.max.z <= bottom + .001);
    assert.ok(box.max.y > 40 && box.max.y <= 82, "fits the camera's market sightline");
  }
});

test("both pandesal queues reach the counter at waist height", t => {
  const bakery = marketFrontages(buildings).find(site => site.index === 0);
  const meshes = frontage(t, bakery), square = toPixels(bakery.square);
  const queue = [1, 2].map(id => ({ id, alive: true, locationId: bakery.square.id, status: orderingBread }));
  for (const visitor of queue) {
    const { x, y } = bakeryTarget(visitor, queue);
    const eye = new Vector3(square.x + x, 8.55, square.y + y);
    const [counter] = new Raycaster(eye, new Vector3(0, 0, -1)).intersectObjects(meshes);
    assert.ok(counter && counter.distance >= 4 && counter.distance <= 6);
  }
});
