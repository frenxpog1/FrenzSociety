import { buildCountryside } from "./countryside.js";
import * as T from "../vendor/three.module.min.js";
import { makeKit, palette, release } from "./kit.js";
import { buildExterior, lotVariant } from "./buildings.js";
import { buildInterior } from "./interiors.js";
import { buildLandscape } from "./landscape.js";
import { terrain, buildPaths } from "./terrain.js";
import { groundMarkers } from "./selection.js";
import { drawLife } from "./life.js";
import { paintTown } from "./pigment.js";
import { pitch, yaw, project, viewPitch } from "./projection.js";
import { toPixels } from "../layout.js";
import { roomSize } from "../spaces.js";

// Open tall roofs in front of the selected room so that occupants stay visible.
export function blocksView(lot, target, angle = pitch) {
  const p = project(lot.x - target.x, lot.z - target.z, 0, angle);
  if (p.y <= 0) return false;
  const tower = lot.b.type === "church" || lot.b.type === "school";
  const height = tower ? (lot.b.type === "church" ? 197 : 140) : lot.b.type === "office" ? 110 : 90;
  const reach = target.w * 0.45 + target.h * 0.23 + (tower ? 23 : lot.w * 0.42);
  return Math.abs(p.x) < reach && p.y < height * Math.cos(angle) + target.w * 0.14 + target.h * 0.28 + 12;
}

// A resident's destination may be set several blocks before they arrive.
// Only warm the windows of the room they physically occupy.
export function occupiedLots(rooms, state) {
  const occupied = new Set();
  for (const person of state.people) {
    if (!person.alive) continue;
    const motion = state.motion[person.id];
    if (motion?.vehicle) continue;
    if (!motion) {
      occupied.add(person.locationId);
      continue;
    }
    const { x, y } = toPixels(motion);
    const room = rooms.find(r => Math.abs(x - r.x) < r.w / 2 && Math.abs(y - r.z) < r.h / 2);
    if (room) occupied.add(room.b.id);
  }
  return occupied;
}

export function createScene(container, fallback) {
  if (typeof WebGL2RenderingContext === "undefined") return null;
  const el = document.createElement("canvas");
  const context = el.getContext("webgl2", { antialias: true, alpha: false });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas: el, context, antialias: true, alpha: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  el.setAttribute("aria-hidden", "true");
  el.id = "diorama";
  el.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    fallback();
  });
  container.prepend(el);

  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 5, 12000);
  const placeMarkers = groundMarkers(scene, T);
  scene.fog = new T.Fog("#ffedc7", 5660, 7380);
  const sun = new T.DirectionalLight(0xffefd2, 2);
  const sky = new T.HemisphereLight(0xfffcf4, 0xe4ccb5, 1.86);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(
    Math.min(innerWidth < 700 ? 1536 : 2560, renderer.capabilities.maxTextureSize),
  );
  Object.assign(sun.shadow.camera, {
    left: -1520,
    right: 1520,
    top: 1340,
    bottom: -1340,
    near: 100,
    far: 5200,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00012;
  sun.shadow.normalBias = 0.7;
  sun.target.position.set(1100, 0, 770);
  sun.position.set(-410, 2130, 2010);
  scene.add(sun, sun.target, sky);
  const materials = palette(),
    figures = materials.paint.clone(),
    land = makeKit(materials),
    dynamic = makeKit({ ...materials, paint: figures }, true),
    traffic = makeKit(materials, true);
  const water = terrain(land);
  buildCountryside(land);
  scene.add(land.finish(), dynamic.group, traffic.group);
  const lots = new Map(),
    raycaster = new T.Raycaster();
  const direction = new T.Vector3(
    Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch),
  );
  let landscape,
    ponds,
    layoutKey = "",
    preview,
    previewType,
    previousFrame = "",
    previousMotion,
    people = [];
  const previewMat = new T.MeshLambertMaterial({ transparent: true, opacity: 0.69, depthWrite: false });
  const indoor = { ...materials, paint: materials.paint.clone() };
  const pigment = paintTown(materials.paint, indoor.paint, figures, materials.glass, materials.unlit, materials.lamp);
  const model = (b, inside = false, ghost = false) => {
    const k = makeKit(
      ghost ? { ...materials, paint: previewMat, glass: previewMat, lamp: previewMat } : inside ? indoor : materials,
    );
    if (inside) {
      buildInterior(k, b);
      const [w, h] = roomSize(b);
      k.poolOfLight(0, 0, w, h);
    } else buildExterior(k, b);
    const group = k.finish();
    if (ghost)
      group.traverse((o) => {
        o.castShadow = false;
      });
    scene.add(group);
    return group;
  };
  function updateScenery(buildings, mode, focused, follow, interiors, facade, angle) {
    const key = buildings.map((b) => [b.id, b.type, b.x, b.y].join(":")).join(";");
    if (layoutKey !== key) {
      layoutKey = key;
      if (landscape) release(landscape);
      const k = makeKit(materials);
      const paths = buildPaths(k, buildings);
      ponds = buildLandscape(k, buildings, paths);
      landscape = k.finish();
      scene.add(landscape);
      for (const lot of lots.values()) release(lot.group);
      lots.clear();
      for (const [index, b] of buildings.entries()) {
        if (["square", "graveyard"].includes(b.type)) continue;
        const { x, y: z } = toPixels(b),
          [w, h] = roomSize(b);
        lots.set(b.id, { x, z, w, h, b, index });
      }
      renderer.shadowMap.needsUpdate = true;
    }
    const target = lots.get(focused);
    for (const lot of lots.values()) {
      // Snapshots can replace an entire town with new records at the same addresses.
      const b = buildings[lot.index];
      lot.b = b;
      const { x, z, w, h } = lot;
      const inside = follow && Math.abs(follow.x - x) < w / 2 + 6 && Math.abs(follow.y - z) < h / 2 + 9;
      const blocked = target && lot !== target && blocksView(lot, target, angle);
      const hidesPerson = follow && !inside && blocksView(lot, { x: follow.x, z: follow.y, w: 16, h: 20 }, angle);
      const open = b.id === focused ? !facade : !!(interiors || inside || blocked || hidesPerson);
      if (lot.open === open && (!open || lot.style === b.interiorStyle)) continue;
      if (lot.group) release(lot.group);
      lot.group = model(b, open);
      lot.panes = lot.group.children.filter(mesh => mesh.material === materials.glass);
      lot.open = open;
      lot.style = b.interiorStyle;
      lot.group.position.set(x, 0, z);
      renderer.shadowMap.needsUpdate = true;
    }
    const variant = mode && mode.type + ":" + lotVariant(mode);
    if (variant !== previewType) {
      if (preview) release(preview);
      previewType = variant;
      preview = mode ? model({ ...mode, id: "construction-preview", name: "Preview" }, false, true) : null;
    }
    if (mode) {
      const { x, y } = toPixels(mode);
      preview.position.set(x, 2, y);
      previewMat.color.set(mode.issue ? "#ff8173" : "#a7ffce");
    }
  }
  const mist = new T.Color("#344968");
  const sunlight = new T.Color("#ffe4b8"),
    moonlight = new T.Color("#8faed4");
  const daylight = new T.Color("#c1deff"),
    twilight = new T.Color("#7895c7");
  const loam = new T.Color("#c1b9b0"), shade = new T.Color("#4c6180");
  function light(hour, rooms, state) {
    const night = hour < 12 ? 1 - T.MathUtils.smoothstep(hour, 5, 8) : T.MathUtils.smoothstep(hour, 17, 20);
    const warm = Math.max(0, 1 - Math.min(Math.abs(hour - 7), Math.abs(hour - 18)) / 3);
    sun.color.copy(sunlight).lerp(moonlight, night);
    sun.color.g *= 1 - 0.16 * warm;
    sun.color.b *= 1 - 0.28 * warm;
    sun.intensity = 2.77 - night * 1.88;
    sky.color.copy(daylight).lerp(twilight, night);
    scene.fog.color.copy(daylight).lerp(sunlight, warm * .58).lerp(mist, night);
    pigment.night.value = night;
    sky.intensity = 1.66 - night * 0.28;
    sky.groundColor.copy(loam).lerp(shade, night);
    materials.glass.emissiveIntensity = night * 0.91;
    materials.lamp.emissiveIntensity = night * 0.69;
    // A subtle bounce on moving subjects keeps silhouettes legible even
    // between lamps. This reuses the same shader and shadow map.
    figures.color.setRGB(1 + night * 0.97, 1 + night * 0.62, 1 + night * 0.32);
    figures.emissive.setRGB(0.009 * night, 0.006 * night, 0.004 * night);
    if (night > 0) {
      const occupied = occupiedLots(rooms, state);
      for (const room of rooms) {
        for (const pane of room.panes)
          pane.material = occupied.has(room.b.id) ? materials.glass : materials.unlit;
      }
    }
    indoor.paint.emissive.set("#ffce92");
    indoor.paint.emissiveIntensity = night * 0.045;
    materials.light.opacity = night * 0.38;
  }
  function render({
    state,
    buildings,
    focused,
    interiors,
    facade,
    located,
    hoveredPerson,
    conversationPartner,
    scale,
    center,
    width,
    height,
    visible,
  }) {
    const follow = state.motion[state.followId || located];
    const angle = viewPitch(scale);
    const point = follow && toPixels(follow);
    updateScenery(buildings, state.buildMode, focused, point, interiors, facade, angle);
    const frame = [
      state.activitySeconds,
      state.day,
      state.hour,
      state.hourProgress,
      width,
      height,
      scale,
      center.x,
      center.y,
      state.people.length, state.followId, located, hoveredPerson, state.cinematic,
      conversationPartner?.x, conversationPartner?.y,
    ].join("/");
    // Importing a different paused town can keep the time, population and
    // camera identical but replace every resident position and lit window.
    if (
      previousFrame === frame &&
      previousMotion === state.motion &&
      !state.running &&
      !renderer.shadowMap.needsUpdate &&
      !state.buildMode &&
      !preview
    )
      return people;
    previousFrame = state.buildMode ? "" : frame;
    previousMotion = state.motion;
    const pixelRatio = Math.min(devicePixelRatio || 1, 1.6, Math.sqrt(2700000 / (width * height)));
    const w = Math.round(width * pixelRatio),
      h = Math.round(height * pixelRatio);
    if (el.width !== w || el.height !== h) renderer.setSize(w, h, false);
    camera.right = width / (2 * scale);
    camera.left = -camera.right;
    camera.top = height / (2 * scale);
    camera.bottom = -camera.top;
    direction.set(Math.sin(yaw) * Math.cos(angle), Math.sin(angle), Math.cos(yaw) * Math.cos(angle));
    camera.position.set(center.x, 0, center.y).addScaledVector(direction, 5200);
    // Ease distant roofs into the sky colour. Keep the action plane crisp.
    scene.fog.near = 5200 + 62 / scale;
    scene.fog.far = 5200 + Math.max(260, 1760 / scale);
    pigment.setFocus(point, conversationPartner, scale);
    camera.lookAt(center.x, 0, center.y);
    camera.updateProjectionMatrix();
    const rooms = [...lots.values()];
    light(state.hour + (state.hourProgress || 0) / 28000, rooms, state);
    water.offset.y = (state.activitySeconds || 0) * 0.022;
    people = drawLife(
      dynamic,
      state,
      rooms,
      visible,
      buildings.find((b) => b.type === "square"),
      ponds,
      scale,
      traffic,
    );
    placeMarkers(people, state, located, hoveredPerson);
    renderer.render(scene, camera);
    return people;
  }
  function pick(u, v) {
    raycaster.setFromCamera({ x: 2 * u - 1, y: 1 - 2 * v }, camera);
    let hit,
      closest = Infinity;
    const point = raycaster.ray.at(-raycaster.ray.origin.y / raycaster.ray.direction.y, new T.Vector3());
    for (const lot of lots.values()) {
      if (
        point.x < lot.x - lot.w / 2 - 230 ||
        point.x > lot.x + lot.w / 2 + 8 ||
        point.z < lot.z - lot.h / 2 - 445 ||
        point.z > lot.z + lot.h / 2 + 12
      )
        continue;
      const hits = raycaster.intersectObject(lot.group, true);
      if (hits.length && hits[0].distance < closest) {
        closest = hits[0].distance;
        hit = lot.b;
      }
    }
    return hit;
  }
  return { render, pick };
}
