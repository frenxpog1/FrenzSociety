import test from "node:test";
import assert from "node:assert/strict";
import { DirectionalLight, Fog, HemisphereLight, MeshLambertMaterial, Vector3 } from "../src/vendor/three.module.min.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { drawLife } from "../src/diorama/life.js";
import { createPeople } from "../src/people.js";
import { toPixels } from "../src/layout.js";
import { lanternField } from "../src/diorama/pigment.js";
import { lightSky } from "../src/diorama/scene.js";

test("the commute has longer warm shadows and brighter pavement without a shadow pass per frame", () => {
  const sun = new DirectionalLight(), sky = new HemisphereLight(), fog = new Fog();
  const shadowMap = { needsUpdate: false };
  const measure = hour => {
    shadowMap.needsUpdate = false;
    const night = lightSky(hour, sun, sky, fog, shadowMap);
    const vector = sun.position.clone().sub(sun.target.position);
    return {
      shadowLength: Math.hypot(vector.x, vector.z) / vector.y,
      beam: sun.intensity * vector.normalize().y,
      warmth: sun.color.r / sun.color.b,
      fill: sky.intensity,
      redraw: shadowMap.needsUpdate,
      night,
    };
  };
  sun.position.set(-570, 1750, 2150);
  sun.target.position.set(1100, 0, 770);
  const noon = measure(12), morning = measure(8 + 42 / 60);
  assert.equal(morning.night, 0);
  assert.ok(morning.shadowLength > 1.3 * noon.shadowLength);
  assert.ok(morning.beam > noon.beam && morning.fill > noon.fill);
  assert.ok(morning.warmth > noon.warmth);
  assert.equal(morning.redraw, true);
  assert.equal(measure(9).redraw, false);
  assert.equal(measure(10).redraw, true);
  assert.equal(measure(10 + 1 / 28000).redraw, false);
  assert.equal(measure(12).shadowLength, noon.shadowLength);
  const dusk = measure(18);
  assert.ok(dusk.night > 0 && dusk.night < 1);
  assert.equal(measure(21).night, 1);
  assert.equal(measure(4).redraw, false);
});

test("outdoor walkers share a shadow batch and cast toward the far curb until a wall interrupts", () => {
  const paint = new MeshLambertMaterial(), shade = new MeshLambertMaterial();
  const k = makeKit({ paint, shade }, true);
  const [p] = createPeople(1), m = { x: 50, y: 50, pose: "idle" };
  const { x, y: z } = toPixels(m);
  const sun = new DirectionalLight(), sky = new HemisphereLight(), fog = new Fog();
  sun.position.set(-570, 1750, 2150);
  sun.target.position.set(1100, 0, 770);
  const measure = (hour, rooms = []) => {
    lightSky(hour, sun, sky, fog, {});
    const state = { hour, people: [p], motion: { [p.id]: m } };
    drawLife(k, state, rooms, (_, __, radius) => radius === 36, null, [], 1, null, 0, sun);
    const batches = k.group.children.filter(mesh => mesh.material === shade);
    assert.equal(batches.length, 1);
    const [batch] = batches, mat = batch.instanceMatrix.array;
    let reach = 0;
    for (let i = 0; i < batch.count * 16; i += 16) {
      const dx = mat[i + 12] - x, dz = mat[i + 14] - z;
      if (dx > 3 && dz < -2) reach = Math.max(reach, Math.hypot(dx, dz));
    }
    return reach;
  };
  const morning = measure(9), noon = measure(12);
  assert.ok(morning > noon && noon > 10);
  const wall = { x: x + 35, z: z - 10, w: 40, h: 50, b: { type: "home" } };
  assert.ok(measure(9, [wall]) < 15);
  assert.equal(measure(9, [{ ...wall, x: x - 35 }]), 0);
  assert.equal(measure(20), 0);
  release(k.group);
  paint.dispose();
  shade.dispose();
});

test("lantern spill follows the layout without duplicating the Park Street light", () => {
  const lamp = new MeshLambertMaterial();
  const park = new Vector3(1019, 43, 892);
  const { texture, bake } = lanternField();
  const { data, width } = texture.image;
  const layout = x => {
    const k = makeKit({ lamp });
    k.glass(park.x, park.y, park.z, 3, 2, 3, "#fff0ba");
    k.glass(180, 19, 520, 3, 4, 3, "#fff0ba"); // porch, no street reflection
    if (x) k.glass(x, 31, 520, 4, 6, 4, "#fff0ba");
    return k.finish();
  };
  bake(layout(240), lamp, park);
  const centre = data.findIndex(level => level > 250);
  assert.ok(centre > 0);
  assert.ok(data[centre + width * 6] > 0 && data[centre + width * 6] < data[centre]);
  bake(layout(460), lamp, park);
  assert.equal(data[centre], 0);
  assert.ok(data.some(level => level > 250));
  bake(layout(), lamp, park);
  assert.equal(texture.image.data, data);
  assert.ok(data.every(level => !level));
});
