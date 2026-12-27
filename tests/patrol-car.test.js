import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Matrix4, MeshBasicMaterial } from "../src/vendor/three.module.min.js";
import "../src/constants.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { drawVehicle, turns } from "../src/diorama/vehicles.js";

test("the patrol driver and suspect stay in opposite rows and sides through a turn", t => {
  const kit = makeKit({}, true);
  t.after(() => release(kit.group));
  const x = 73, z = 31;
  for (const facing of Object.keys(turns)) {
    for (const angle of [undefined, turns[facing]+Math.PI/4]) {
      kit.start();
      const seat = drawVehicle(kit, {vehicle:"police", facing, angle}, x, z);
      const heading = angle ?? turns[facing];
      for (const [p, across, along] of [[seat(),4.4,4.8],[seat(0),-4.4,-5.2]]) {
        assert.equal(p.angle, heading);
        assert.equal(p.rideHeight, 3.3);
        const dx = p.x-x, dz = p.z-z;
        assert.ok(Math.abs(dx*Math.cos(heading)-dz*Math.sin(heading)-across)<1e-6);
        assert.ok(Math.abs(dx*Math.sin(heading)+dz*Math.cos(heading)-along)<1e-6);
      }
    }
  }
});

test("patrol doors swing independently toward the curb and driver without moving the seats", t => {
  const shadow = new MeshBasicMaterial(), paint = new MeshBasicMaterial();
  const kit = makeKit({shade:shadow,light:shadow,paint,glass:paint,glazing:paint}, true);
  t.after(() => { release(kit.group); shadow.dispose(); paint.dispose(); });
  const matrix = new Matrix4();
  function measure(door, driverDoor) {
    kit.start();
    const seat = drawVehicle(kit, {vehicle:"police", facing:"south", door, driverDoor}, 0, 0);
    const body = new Box3();
    for (const mesh of kit.finish().children) {
      if (mesh.material===shadow) continue;
      mesh.geometry.computeBoundingBox();
      for (let i=0; i<mesh.count; i++) {
        mesh.getMatrixAt(i,matrix);
        assert.ok(matrix.elements.every(Number.isFinite));
        body.union(mesh.geometry.boundingBox.clone().applyMatrix4(matrix));
      }
    }
    return {body, seats:[seat(), seat(0)]};
  }
  const closed = measure(0,0), rear = measure(1,0), front = measure(0,1);
  assert.ok(closed.body.min.z>=-20.001 && closed.body.max.z<=20.001);
  assert.ok(closed.body.min.x>=-12.3 && closed.body.max.x<=12.3);
  assert.ok(rear.body.min.x<-18 && rear.body.min.x<measure(.5,0).body.min.x);
  assert.equal(rear.body.max.x, closed.body.max.x);
  assert.ok(front.body.max.x>18 && front.body.max.x>measure(0,.5).body.max.x);
  assert.equal(front.body.min.x, closed.body.min.x);
  assert.deepEqual(rear.seats, closed.seats);
  assert.deepEqual(front.seats, closed.seats);
});
