import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Matrix4, MeshBasicMaterial, Vector3 } from "../src/vendor/three.module.min.js";
// Initialize the shared town layout before loading route definitions.
import "../src/constants.js";
import { BUS_CAPACITY, BUS_STOPS } from "../src/transit.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { drawVehicle, turns } from "../src/diorama/vehicles.js";

test("jeepney seating faces the aisle at every stop, without shifting the driver's pick target", t => {
  const kit = makeKit({}, true);
  t.after(() => release(kit.group));
  for (const [busStop, {facing, x, y:z}] of BUS_STOPS.entries()) {
    kit.start();
    const seat = drawVehicle(kit, {vehicle:"bus", facing, busStop}, x, z, {seed:3});
    const driver = seat(), angle = turns[facing];
    assert.equal(driver.angle, angle);
    const positions = new Set([driver.x + "/" + driver.z]);
    for (let i=0; i<BUS_CAPACITY; i++) {
      const p = seat(i);
      const across = (p.x-x)*Math.cos(angle) - (p.z-z)*Math.sin(angle);
      assert.ok(across*Math.sin(p.angle-angle)<0);
      positions.add(p.x + "/" + p.z);
    }
    assert.equal(positions.size, BUS_CAPACITY+1);
    kit.start();
    const moving = drawVehicle(kit, {vehicle:"bus", facing}, x, z, {seed:3});
    for (let i=-1; i<BUS_CAPACITY; i++) assert.deepEqual(moving(i),seat(i));
  }
});

test("the grille, lights and folding step stay inside the bus crossing clearance", t => {
  const shade = new MeshBasicMaterial(), paint = new MeshBasicMaterial();
  const kit = makeKit({shade,paint,glass:paint}, true);
  t.after(() => { release(kit.group); shade.dispose(); paint.dispose(); });
  const bounds = new Box3(), matrix = new Matrix4();
  for (const busStop of [0,undefined]) {
    kit.start();
    drawVehicle(kit, {vehicle:"bus",facing:"south",busStop}, 0, 0, {seed:1});
    bounds.makeEmpty();
    for (const mesh of kit.finish().children) {
      if (mesh.material===shade) continue;
      mesh.geometry.computeBoundingBox();
      for (let i=0; i<mesh.count; i++) {
        mesh.getMatrixAt(i,matrix);
        bounds.union(mesh.geometry.boundingBox.clone().applyMatrix4(matrix));
      }
    }
    assert.ok(bounds.getSize(new Vector3()).z>60);
    assert.ok(bounds.min.z>=-32.001 && bounds.max.z<=32.001);
  }
});
