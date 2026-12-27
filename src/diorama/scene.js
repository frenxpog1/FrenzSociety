import { tintResidents } from "./wardrobe.js";
import { makeLensPass, stageLens, stageShadows } from "./cinematography.js";
import { buildMoonrise, clubLights } from "./moonrise.js";
import { CLUB_ID } from "../nightlife.js";
import { replacesMarket } from "./market.js";
import { buildCountryside } from "./countryside.js";
import * as T from "../vendor/three.module.min.js";
import { makeKit, palette, release } from "./kit.js";
import { buildExterior, lotVariant } from "./buildings.js";
import { buildInterior } from "./interiors.js";
import { buildLandscape, overlapsMill } from "./landscape.js";
import { terrain, buildPaths } from "./terrain.js";
import { drawLife } from "./life.js";
import { paintTown } from "./pigment.js";
import { pitch, yaw, project, viewPitch, viewYaw } from "./projection.js";
import { toPixels } from "../layout.js";
import { roomSize } from "../spaces.js";
import { BUS_STOPS } from "../transit.js";
import { morningLight } from "../lighting.js";

// The two-person waiting spot is in front of the shelter, west of the bus door.
const { curb } = BUS_STOPS.find(stop => stop.side === "north");
export const parkStreet = { x: curb.x - 46, y: curb.y };

// At a low angle the café across the street can hide both people. Use the
// existing cutaway while the stop is framed, even without a tracked resident.
export function streetSightline(center, scale, width, height) {
  if (scale <= 2.8) return null;
  const p = project(parkStreet.x - center.x, parkStreet.y - center.y, 0, viewPitch(scale));
  return Math.abs(p.x * scale) < width * .32 && Math.abs(p.y * scale) < height * .32 ? parkStreet : null;
}

// Open tall roofs in front of the selected room so that occupants stay visible.
export function blocksView(lot, target, angle = pitch) {
  const p = project(lot.x - target.x, lot.z - target.z, 0, angle);
  if (p.y <= 0) return false;
  const tower = lot.b.type === "church" || lot.b.type === "school";
  const height = tower ? (lot.b.type === "church" ? 197 : 140) : lot.b.type === "office" ? 110 : 90;
  const reach = target.w * 0.45 + target.h * 0.23 + (tower ? 23 : lot.w * 0.42);
  return Math.abs(p.x) < reach && p.y < height * Math.cos(angle) + target.w * 0.14 + target.h * 0.28 + 12;
}

// Unlike regular homes these decorative roofs have no interior to reveal.
// At street height clear the foreground only while following someone behind it.
export function screensWalker(point,angle,x,z,width,height) {
  if (!point || angle > .55 || point.y >= z-22) return false;
  const offset = project(x-point.x,z-point.y,0,angle);
  return offset.y>0 && offset.y < height*Math.cos(angle)+13 && Math.abs(offset.x) < width/2 + 33;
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

const mist = new T.Color("#2f4a6d");
const sunlight = new T.Color("#ffe1b5"), sunrise = new T.Color("#ffcf89"), moonlight = new T.Color("#8fb7ea");
const daylight = new T.Color("#b8d4fa"), clearSky = new T.Color("#c7e0ff"), twilight = new T.Color("#648ac6");
const loam = new T.Color("#aa9c94"), bounce = new T.Color("#dab98e"), shade = new T.Color("#364163");

export function lightSky(hour, sun, sky, fog, shadowMap) {
  const night = hour < 12 ? 1 - T.MathUtils.smoothstep(hour, 5, 8) : T.MathUtils.smoothstep(hour, 16.8, 19.25);
  const warm = Math.max(0, 1 - Math.min(Math.abs(hour - 7), Math.abs(hour - 18)) / 3);
  const dawn = morningLight(hour);

  // Keep the single cached shadow map. Only refine the sun angle in small
  // steps as it rises, while colour and brightness vary continuously.
  const evening = Math.round(45 * T.MathUtils.smoothstep(hour, 12, 17.8) * (1 - night)) / 45;
  const height = 1750 - 10 * Math.round(48 * dawn + 54 * evening);
  const back = 1380 - 1710 * evening;
  if (sun.position.y !== height || sun.position.z !== sun.target.position.z + back) {
    sun.position.set(sun.target.position.x - 1670, height, sun.target.position.z + back);
    shadowMap.needsUpdate = true;
  }
  sun.color.copy(sunlight).lerp(moonlight, night);
  sun.color.g *= 1 - 0.16 * warm;
  sun.color.b *= 1 - 0.28 * warm;
  sun.color.lerp(sunrise, dawn * (1 - night));
  // A low sun lights less pavement. Compensate with a stronger beam and
  // soft sky fill so that shaded faces are still readable under the trees.
  sun.intensity = 3.52 - night * 2.64 + dawn * 1.34 + evening * (1 - night) * 1.21;
  sky.color.copy(daylight).lerp(clearSky, dawn).lerp(twilight, night);
  sky.intensity = 1.7 - night * 0.51 + dawn * 0.3;
  sky.groundColor.copy(loam).lerp(bounce, dawn).lerp(shade, night);
  fog.color.copy(daylight).lerp(sunlight, Math.max(warm * .58, dawn * .72)).lerp(mist, night);
  return night;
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
  const lens = new T.PerspectiveCamera();
  let lensPass;
  scene.fog = new T.Fog("#ffedc7", 5660, 7380);
  const sun = new T.DirectionalLight(0xffefd2, 2);
  const sky = new T.HemisphereLight(0xfffcf4, 0xe4ccb5, 1.86);
  // The lantern beside the Park Street shelter. Its existing glass and halo
  // show the source. This light reaches the pavement and passing figures.
  const parkLamp = new T.PointLight(0xffb462, 0, 92, 2);
  parkLamp.position.set(curb.x - 71, 43, curb.y + 6);
  const underEaves = new T.PointLight(0xffcc88, 0, 37, 2);
  underEaves.position.set(curb.x - 49, 23, curb.y - 18);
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
  sun.position.set(-570, 1750, 2150);
  scene.add(sun, sun.target, sky, parkLamp, underEaves);
  // Two night patrols share the same fixed light budget, including when an
  // officer leaves the shot. No material recompilation during a camera pan.
  const patrolLights = [0,1].map(() => {
    const light = new T.SpotLight(0xfff5ce,0,76,.268,.62,1.65);
    scene.add(light,light.target);
    return light;
  });
  const materials = palette(),
    figures = materials.paint.clone(),
    land = makeKit(materials),
    dynamic = makeKit({ ...materials, paint: figures }, true),
    traffic = makeKit(materials, true);
  tintResidents(figures);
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
    mill,
    market,
    square,
    ponds,
    otherPonds,
    layoutKey = "",
    preview,
    previewType,
    previousFrame = "",
    previousMotion,
    landmarks = [],
    people = [];
  const previewMat = new T.MeshLambertMaterial({ transparent: true, opacity: 0.69, depthWrite: false });
  const indoor = { ...materials, paint: materials.paint.clone(), stained: materials.unlit };
  const pigment = paintTown(materials.paint, indoor.paint, figures, materials.glass, materials.unlit, land.group, parkLamp.position, materials.stained);
  const model = (b, inside = false, ghost = false) => {
    const k = makeKit(
      ghost ? { ...materials, paint: previewMat, glass: previewMat, lamp: previewMat } : inside ? indoor : materials,
    );
    if (b.type === "club") buildMoonrise(k);
    else if (inside) {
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
      const park = makeKit(materials);
      const arcade = makeKit(materials);
      ponds = buildLandscape(k, buildings, paths, park, arcade);
      market = arcade.group.userData.bays?.length ? arcade.finish() : null;
      otherPonds = ponds.filter(pond => !pond.mill);
      landscape = k.finish();
      pigment.bakeLanterns(landscape, materials.lamp, parkLamp.position);
      landmarks = (landscape.userData.landmarks || []).map(site=>({
        ...site, bounds: new T.Box3(
          new T.Vector3(site.x-site.w/2,0,site.z-site.d/2),
          new T.Vector3(site.x+site.w/2,site.h,site.z+site.d/2)),
      }));
      mill = otherPonds.length === ponds.length ? null : park.finish();
      if (mill) landscape.add(mill);
      if (market) landscape.add(market);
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
    // Preview a valid replacement without rebuilding the whole district
    // on every pointer move. Cancellation restores both the mill and water.
    const showMill = !overlapsMill(mode) && !screensWalker(follow,angle,857,621,88,118);
    if (mill && mill.visible !== showMill) {
      mill.visible = showMill;
      renderer.shadowMap.needsUpdate = true;
    }
    square = buildings.find(b => b.type === "square");
    if (market) {
      const bays = market.userData.bays;
      const show = !replacesMarket(mode, bays) && !bays.some(b=>
        screensWalker(follow,angle,(b.left+b.right)/2,b.top+20,b.right-b.left,82));
      if (market.visible !== show) {
        market.visible = show;
        renderer.shadowMap.needsUpdate = true;
      }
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
      const open = b.type === "club" || (b.id === focused ? !facade : !!(interiors || inside || blocked || hidesPerson));
      if (lot.open === open && (!open || lot.style === b.interiorStyle)) continue;
      if (lot.group) release(lot.group);
      lot.group = model(b, open);
      if (b.type === "club") lot.cue = clubLights(lot.group,materials);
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
  function light(hour, rooms, state) {
    const night = lightSky(hour, sun, sky, scene.fog, renderer.shadowMap);
    pigment.night.value = night;
    materials.lacquer.userData.dusk.value = night;
    materials.glass.emissiveIntensity = night * 1.06;
    materials.lamp.emissiveIntensity = night * 1.26;
    parkLamp.intensity = 5250 * night;
    underEaves.intensity = 535 * night;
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
    materials.light.opacity = night * 0.47;
  }
  const reducedMotion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  function render({
    state,
    buildings,
    focused,
    interiors,
    facade,
    located,
    scale,
    center,
    width,
    height,
    visible,
    idleClock,
    shot,
    bass,
  }) {
    const follow = state.motion[state.followId || located];
    const angle = shot?.pitch ?? viewPitch(scale);
    const point = follow && toPixels(follow);
    const atStop = !focused && !state.buildMode && streetSightline(center, scale, width, height);
    const sightline = point || atStop;
    updateScenery(buildings, state.buildMode, focused, sightline, interiors, facade, angle);
    // At pedestrian height even the rear kitchen wall can fill the view.
    // Restore the café immediately on approach, inspection or construction.
    const cafe = lots.get("restaurant");
    if (cafe) {
      const hide = atStop && scale > 3.35 && center.y < curb.y + 32 &&
        cafe.open && !interiors && (!point || point.y < curb.y + 44);
      if (cafe.group.visible === !!hide) {
        cafe.group.visible = !hide;
        renderer.shadowMap.needsUpdate = true;
      }
    }
    const poseClock = atStop && idleClock != null ? idleClock : state.activitySeconds || 0;
    const frame = [
      shot?.y,shot?.pitch,shot?.yaw,poseClock, state.activitySeconds, state.activeChat?.startedAt,
      state.day,
      state.hour,
      state.hourProgress, state.people.find(p=>p.id === state.followId)?.danceMove,
      width,
      height,
      scale,
      center.x,
      center.y,
      state.people.length, state.followId, located,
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
    const heading = shot?.yaw ?? viewYaw(angle);
    direction.set(Math.sin(heading) * Math.cos(angle), Math.sin(angle), Math.cos(heading) * Math.cos(angle));
    // Clip trees and roofs between the filming position and the foreground
    // touchline. The regular camera always keeps its full picking range.
    const active = shot ? lens : camera;
    if (shot) stageLens(lens, shot, width, height, scale);
    const range = shot?.distance ?? 5200;
    active.position.set(center.x, shot?.y ?? 0, center.y).addScaledVector(direction, range);
    // Ease distant roofs into the sky colour. Keep the action plane crisp.
    scene.fog.near = range + (shot ? shot.span * .2 : 62 / scale);
    const street = T.MathUtils.smoothstep(scale, 2.6, 5.2);
    scene.fog.far = range + (shot ? 155 : Math.max(188, Math.max(1210, height * 1.55) / scale * (1 - street * .25)));
    // Clear a wider sightline through trees and lamp posts for both doors
    // while the camera follows either member of a patrol-car transfer.
    const watchingCar=state.crimeEncounters?.some(c=>c.transport &&
      ["boarding","driving","unloading"].includes(c.transport.stage) &&
      (c.robberId===state.followId || c.officerId===state.followId));
    pigment.focus.value.set(point?.x ?? 0, point?.y ?? 0, point && scale > 2 ? (watchingCar ? 2 : 1) : 0);
    active.lookAt(center.x, shot?.y ?? 0, center.y);
    if (!shot) camera.updateProjectionMatrix();
    const rooms = [...lots.values()];
    light(state.hour + (state.hourProgress || 0) / 28000, rooms, state);
    const club = lots.get(CLUB_ID);
    club?.cue?.(state,visible(club.x,club.z,150),reducedMotion?.matches,bass);
    water.offset.y = (state.activitySeconds || 0) * 0.022;
    pigment.clock.value = (state.activitySeconds || 0) % 3600;
    people = drawLife(
      dynamic,
      state,
      rooms,
      visible,
      square,
      mill?.visible ? ponds : otherPonds,
      scale,
      traffic,
      poseClock,
      shot ? null : sun,
      landmarks,
    );
    const lit = people.filter(actor => actor.lamp);
    lit.sort((a,b)=>Math.hypot(a.x-center.x,a.z-center.y)-Math.hypot(b.x-center.x,b.z-center.y));
    patrolLights.forEach((spot,i)=>{
      const beam=lit[i]?.lamp;
      spot.intensity=beam ? 4650 * pigment.night.value : 0;
      if (!beam) return;
      spot.position.copy(beam.lens);
      spot.target.position.copy(beam.ray);
    });
    if (shot) {
      scene.background = scene.fog.color;
      if (!sun.shadow.map) sun.shadow.mapSize.setScalar(Math.min(width < 700 ? 1024 : 1536, renderer.capabilities.maxTextureSize));
      stageShadows(sun, shot, dynamic.group, figures);
      renderer.shadowMap.needsUpdate = true;
      if (lensPass === undefined) lensPass = makeLensPass(renderer);
      if (lensPass) lensPass(scene, lens, shot, w, h);
      else renderer.render(scene, lens);
    } else renderer.render(scene, camera);
    return people;
  }
  function pick(u, v) {
    raycaster.setFromCamera({ x: 2 * u - 1, y: 1 - 2 * v }, camera);
    let hit,
      closest = Infinity;
    const point = raycaster.ray.at(-raycaster.ray.origin.y / raycaster.ray.direction.y, new T.Vector3());
    for (const lot of lots.values()) {
      if (!lot.group.visible) continue;
      if (
        point.x < lot.x - lot.w / 2 - 230 ||
        point.x > lot.x + lot.w / 2 + 95 ||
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
    const hitPoint = new T.Vector3();
    for (const site of landmarks) {
      if (!raycaster.ray.intersectBox(site.bounds,hitPoint)) continue;
      const distance = raycaster.ray.origin.distanceTo(hitPoint);
      if (distance < closest) {
        closest = distance;
        hit = site;
      }
    }
    // The shopfronts share the square's visitor list and its selection.
    if (market?.visible) {
      const [front] = raycaster.intersectObject(market, true);
      if (front && front.distance < closest) return square;
    }
    return hit;
  }
  return {
    render, pick,
    get landmarks() { return landmarks; },
    get hasMill() { return !!mill?.visible; },
  };
}
