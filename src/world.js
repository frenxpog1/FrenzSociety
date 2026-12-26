import { streetSubject, viewSpeed, followStep } from "./observation.js";
import { drawResidentPortrait } from "./diorama/portrait.js";
import { storyBubbles } from './bubbles.js';
import { reactionFor } from './moments.js';
import { feelings, speakerFor } from './dialogue.js';
import { miniMap } from "./diorama/minimap.js";
import { createScene } from "./diorama/scene.js";
import { ground, project, viewPitch } from "./diorama/projection.js";
import { drawOverlay } from "./diorama/overlay.js";
import { crimeDirective, encounterFor } from "./crime.js";
import { drawCrimeEffects, shotPulse } from "./crime-art.js";
import { travelMode, patrolBeam } from "./resident-behavior.js";
import { worldDistance } from "./movement.js";
import { drawRoomActivity, drawRoomForeground } from "./scene-details.js";
import { drawLighting } from "./lighting.js";
import { drawEnvironment, drawVehicle } from "./streets.js";
import { rounded, text } from "./paint.js";
import { drawRoom, drawExterior, drawPublicSpace, drawCafeCounter, drawCafeTabletop } from "./room-art.js";
import { drawCharacter, characterBounds } from "./characters.js";
import { roomSize, WORLD, cafe } from "./spaces.js";
import { residentActivity } from "./activities.js";
import { buildingBounds, toPixels } from "./layout.js";
import { buildCatalog, previewPlacement, suggestedPlacement, placementMessages } from "./construction.js";
// The simulation owns all people, locations and time across both views.
import { buildings } from "./constants.js";
import { clamp } from "./utils.js";
const W = WORLD.width,
  H = WORLD.height;
let canvas,
  ctx,
  state,
  select,
  actions = {},
  width = 1,
  height = 1,
  scale = 1;
let sceneryCache,
  sceneryKey = "";
let inspectorUpdatedAt = 0;
const camera = { zoom: 1, x: 0, y: 0 };
let interiors = false,
  focusedBuilding = null,
  hoveredPerson = null;
let labels = false,
  drag = null,
  hovered = null;
function rect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
function ellipse(x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}
function label(text, x, y, color = "#f7f2db", size = 12) {
  ctx.font = `600 ${size}px Inter, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
let scene,
  drawMini,
  visiblePeople = [],
  bubbleHits = [],
  anchors = [];
let facade = false,
  located = null,
  flight = null;

// Interpolate the camera in ground coordinates so a zoom never arcs away
// from the intended lot. Direct input immediately takes control.
export function cameraFrame() {
  return { ...atScreen(width / 2, height / 2), zoom: camera.zoom };
}
// Keep the town view underneath a single incident detour. Neither is saved.
// Reframing the same scene or switching witnesses must not push more entries.
let bookmark = null, interrupted = null;
function updateReturnLabel() {
  const label = document.querySelector("#returnLabel");
  const person = interrupted && state.people.find(p => p.id === interrupted.id && p.alive);
  if (!person || !state.motion[person.id]) interrupted = null;
  const text = interrupted ? "Back to " + person.name + (state.running ? "" : " (Paused)") : "Previous view";
  if (label.textContent !== text) label.textContent = text;
}
export function rememberIncidentFollow() {
  if (interrupted || !state.followId || !bookmark) return;
  interrupted = { id: state.followId, zoom: camera.zoom, walkAlong: state.walkAlong };
  updateReturnLabel();
}
function rememberView() {
  if (bookmark || !canvas) return;
  bookmark = { ...cameraFrame(), focusedBuilding, facade, interiors };
  document.querySelector("#returnView").hidden = false;
}
export function returnView() {
  if (!bookmark) return;
  updateReturnLabel();
  if (interrupted) {
    const { id, zoom, walkAlong } = interrupted;
    interrupted = null;
    updateReturnLabel();
    select(id);
    state.walkAlong = walkAlong;
    camera.zoom = zoom;
    scale = baseScale() * zoom;
    const point = toPixels(state.motion[id]);
    center(point.x, point.y);
    constrain();
    canvas.focus();
    return;
  }
  const view = bookmark;
  stopFollowing();
  clearFocus();
  ({ focusedBuilding, facade, interiors } = view);
  document.querySelector("#toggleInteriors").setAttribute("aria-pressed", String(interiors));
  camera.zoom = view.zoom;
  scale = baseScale() * view.zoom;
  center(view.x, view.y);
  bookmark = null;
  document.querySelector("#returnView").hidden = true;
  canvas.focus();
}
export function frameIncident(incident) {
  if (!canvas || !incident) return;
  rememberView();
  rememberIncidentFollow();
  const from = cameraFrame();
  stopFollowing();
  clearFocus();
  camera.zoom = clamp((scene ? 2.25 : 1.35) / baseScale(), 1, 8);
  scale = baseScale() * camera.zoom;
  const point = toPixels(incident);
  center(point.x, point.y);
  constrain();
  glide(from);
  canvas.focus();
}
export function incidentPoint(c) {
  const point = toPixels(c);
  const q = screen(point.x, point.y, 25);
  if (!scene) q.y -= 36 * scale;
  return { x:q.x, y:q.y, width, height, bubbles: bubbleHits };
}
function glide(from) {
  if (!scene || globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const to = cameraFrame();
  flight = { from, to, start: performance.now() };
}
function fly(now) {
  if (!flight) return;
  const { from, to, start } = flight;
  const t = clamp((now - start) / 320, 0, 1),
    progress = t * t * (3 - 2 * t);
  camera.zoom = from.zoom * (to.zoom / from.zoom) ** progress;
  scale = baseScale() * camera.zoom;
  center(from.x + (to.x - from.x) * progress, from.y + (to.y - from.y) * progress);
  if (t >= 1) flight = null;
}
function clearFocus() {
  focusedBuilding = located = hovered = hoveredPerson = null;
  facade = false;
  flight = null;
}
function overlayFit() {
  const drawer = document.querySelector("#drawer");
  return drawer.dataset.open === "building" && !drawer.hidden;
}
function baseScale() {
  return scene
    ? Math.max(0.78, width / 2000, height / 1280, Math.min(width / 1300, height / 760))
    : Math.min(width / W, height / H);
}
function offset(x, z, h = 0) {
  return scene ? project(x - W / 2, z - H / 2, h, viewPitch(scale)) : { x: x - W / 2, y: z - H / 2 };
}
function screen(x, z, h = 0) {
  const p = offset(x, z, h);
  return { x: width / 2 + camera.x + p.x * scale, y: height / 2 + camera.y + p.y * scale };
}
function atScreen(x, y) {
  x = (x - width / 2 - camera.x) / scale;
  y = (y - height / 2 - camera.y) / scale;
  const p = scene ? ground(x, y, viewPitch(scale)) : { x, y };
  return { x: p.x + W / 2, y: p.y + H / 2 };
}
function toWorld(e) {
  const r = canvas.getBoundingClientRect();
  return atScreen(e.clientX - r.left, e.clientY - r.top);
}
function center(x, z) {
  const p = offset(x, z);
  camera.x = -p.x * scale;
  camera.y = -p.y * scale;
}
function pickBuilding(p) {
  if (scene) {
    const { x, y } = screen(p.x, p.y);
    const tag = anchors.find((a) => Math.abs(a.x - x) < a.w / 2 && a.y >= y && a.y - 25 <= y);
    const picked = tag?.b || scene.pick(x / width, y / height);
    if (picked) return picked;
  }
  return [...buildings].reverse().find((b) => {
    const [w, h] = roomSize(b),
      pos = toPixels(b);
    return Math.abs(pos.x - p.x) < w / 2 && Math.abs(pos.y - p.y) < h / 2;
  });
}
function pickResident(point) {
  const tap = screen(point.x,point.y);
  const hit = bubbleHits.find(b => tap.x>=b.x && tap.x<=b.x+b.width && tap.y>=b.y && tap.y<=b.y+b.height);
  if (hit) return hit.p;
  if (scene) {
    const p = screen(point.x, point.y);
    let nearest = null,
      dist = Math.max(9, 10 * scale);
    for (const actor of visiblePeople) {
      const a = screen(actor.x, actor.z, 11 + (actor.rideHeight || 0));
      const d = Math.hypot(p.x - a.x, (p.y - a.y) * 0.66);
      if (d < dist) {
        dist = d;
        nearest = actor.p;
      }
    }
    if (!nearest) {
      const ride = visiblePeople.find(a=> ['bus','car'].includes(a.m.vehicle) &&
        worldDistance(a.m,{x:point.x/W*100,y:point.y/H*100}) < (a.m.vehicle==='bus'?32:20));
      return ride?.p;
    }
    return nearest;
  }
  return [...state.people]
    .filter((p) => state.motion[p.id])
    .sort((a, b) => state.motion[b.id].y - state.motion[a.id].y)
    .find((person) => {
      const m = state.motion[person.id];
      if (m.vehicle==='passenger') return false;
      if (m.vehicle && Math.hypot(point.x - m.x*W/100,point.y-m.y*H/100)<(m.vehicle==='bus'?31:18)) return true;
      const atStation =
        m.locationId === person.locationId &&
        worldDistance(m, { x: m.finalX ?? m.x, y: m.finalY ?? m.y }) < 1.5;
      const inside = buildings.find((b) => b.id === person.locationId);
      if (
        !interiors &&
        atStation &&
        inside &&
        !encounterFor(state, person.id) &&
        !["square", "graveyard"].includes(inside.type)
      )
        return false;
      const r = characterBounds(person, atStation ? m.pose : "idle");
      const dx = point.x - (m.x * W) / 100,
        dy = point.y - (m.y * H) / 100;
      const pad = Math.max(0, 4 / scale - 1);
      return dx >= r.left - pad && dx <= r.right + pad && dy >= r.top - pad && dy <= r.bottom + pad;
    });
}
function constrain() {
  if (scene) {
    const p = atScreen(width / 2, height / 2);
    const extent = ground(width / (2 * scale), height / (2 * scale), viewPitch(scale));
    const depth = ground(-width / (2 * scale), height / (2 * scale), viewPitch(scale));
    const marginX = clamp(extent.x - 1130, 40, W / 2);
    const marginY = clamp(depth.y - 1130, 30, H / 2);
    center(clamp(p.x, marginX, W - marginX), clamp(p.y, marginY, H - marginY));
    return;
  }
  const limitX = Math.max(0, (W * scale - width) / 2) + width * 0.15;
  const limitY = Math.max(0, (H * scale - height) / 2) + height * 0.15;
  camera.x = clamp(camera.x, -limitX, limitX);
  camera.y = clamp(camera.y, -limitY, limitY);
}
function zoomAt(delta, x, y, newX, newY) {
  const anchor = atScreen(x,y);
  camera.zoom = clamp(camera.zoom * delta, scene ? 0.46 : 0.7, 8);
  scale = baseScale() * camera.zoom;
  const shifted = screen(anchor.x,anchor.y);
  camera.x += newX - shifted.x;
  camera.y += newY - shifted.y;
}
export function zoomWorld(delta, x = width / 2, y = height / 2) {
  flight = null;
  zoomAt(delta, x, y, x, y);
  constrain();
}
export function resetCamera() {
  bookmark = interrupted = null;
  updateReturnLabel();
  document.querySelector("#returnView").hidden = true;
  stopFollowing();
  clearFocus();
  camera.x = camera.y = 0;
  camera.zoom = scene ? 1 : width < 600 ? 2.8 : 1;
  resize();
  if (scene) {
    // Frame the fountain, vendors, bus shelter and commuter crossing together.
    camera.zoom = Math.max(1, Math.min(1.57, width / 392));
    scale = baseScale() * camera.zoom;
    center(1044, 716);
  }
}
export function cancelConstruction() {
  if (state) state.buildMode = null;
  document.querySelector("#constructionBar").hidden = true;
  if (canvas) canvas.style.cursor = "";
}
export function startConstruction(type) {
  if (!state || !Object.hasOwn(buildCatalog, type)) return false;
  const suggested = suggestedPlacement(type, buildings);
  if (!suggested) return false;
  resetCamera();
  state.buildMode = suggested;
  if (scene || width < 600) {
    camera.zoom = scene ? 1.3 : 3;
    resize();
    centerPlacement();
  }
  canvas.style.cursor = "crosshair";
  canvas.focus();
  updateConstructionUI();
  return true;
}
export function findConstructionLot() {
  if (!state?.buildMode) return;
  canvas.focus();
  const suggested = suggestedPlacement(state.buildMode.type, buildings);
  if (suggested) {
    state.buildMode = suggested;
    centerPlacement();
  }
  updateConstructionUI();
}
function centerPlacement() {
  const p = toPixels(state.buildMode);
  center(p.x, p.y);
  if (scene && width < 701 && height < 700) camera.y += height * 0.07;
  if (scene && height <= 540 && width > height) camera.x += width * 0.21;
  constrain();
}
function updateConstructionUI() {
  const bar = document.querySelector("#constructionBar");
  if (!bar) return;
  const mode = state?.buildMode;
  bar.hidden = !mode;
  if (!mode) return;
  // Recheck against live expansion, including homes built by residents.
  Object.assign(mode, previewPlacement(mode.type, toPixels(mode), buildings));
  const name = document.querySelector("#constructionName"),
    status = document.querySelector("#constructionStatus");
  const title = `Place ${buildCatalog[mode.type].label.toLowerCase()}`;
  const message = mode.issue ? placementMessages[mode.issue] : "Clear lot · ready to build";
  if (name.textContent !== title) name.textContent = title;
  if (status.textContent !== message) status.textContent = message;
  document.querySelector("#confirmConstruction").disabled = !!mode.issue;
  bar.dataset.valid = String(!mode.issue);
}
export function followResident(id) {
  if (!state?.people.some((p) => p.id === id && p.alive)) return;
  rememberView();
  state.followId = id;
  state.walkAlong = state.speed === 1;
  clearFocus();
  if (!scene) interiors = true;
  const control = document.querySelector("#toggleInteriors");
  if (control && !scene) {
    control.checked = true;
    control.setAttribute("aria-pressed", "true");
  }
  resize(); // Read the current playfield after closing a drawer.
  const desiredScale = scene ? (width < 600 ? 6.1 : 7.2) : width < 600 ? 1.45 : 2.4;
  camera.zoom = clamp(desiredScale / baseScale(), 1, 8);
  resize();
  const m = state.motion[id];
  if (m) {
    center((m.x * W) / 100, (m.y * H) / 100);
    constrain();
  }
}
export function stopFollowing() {
  if (state) { state.followId = null; state.walkAlong = false; }
}
export function locateResident(id) {
  followResident(id);
  stopFollowing();
  if (scene) located = id;
}
export function refitInspection() {
  if (scene && focusedBuilding) focusBuilding(focusedBuilding, facade);
}
export function focusBuilding(id, outside = false, animate = true) {
  const from = cameraFrame();
  stopFollowing();
  const b = buildings.find((b) => b.id === id);
  if (!b || !canvas) return;
  clearFocus();
  focusedBuilding = id;
  const [w, h] = roomSize(b);
  const switcher = document.querySelector("#showFacade");
  switcher.hidden = !scene || b.type === "square" || b.type === "graveyard";
  facade = outside && !switcher.hidden;
  switcher.textContent = facade ? "Look inside" : "Show exterior";
  if (scene) {
    const drawer = document.querySelector("#drawer");
    const inspecting = overlayFit();
    const mobile = width <= 700 && (height > 540 || height >= width);
    const usable = mobile
      ? width - 16
      : width - (inspecting ? drawer.getBoundingClientRect().width + 55 : width * 0.12);
    const v = mobile ? height * 0.46 : height * 0.72;
    const buildingHeight = facade ? { church: 197, school: 140, office: 112 }[b.type] || 95 : 24;
    const roomZoom =
      b.type === "square"
        ? Math.min(usable / 398, v / 242)
        : Math.min(usable / (w + 0.46 * h + 42), v / (h * 0.6 + w * 0.32 + buildingHeight * 0.8 + 45));
    camera.zoom = clamp(roomZoom / baseScale(), 1, 8);
    scale = baseScale() * camera.zoom;
    center((b.x * W) / 100, (b.y * H) / 100);
    camera.y += buildingHeight * 0.37 * scale;
    if (inspecting) {
      if (mobile) camera.y -= height * 0.16;
      else camera.x -= (drawer.getBoundingClientRect().width + 24) / 2;
    }
    constrain();
    if (animate) glide(from);
    return;
  }
  if (!interiors) {
    interiors = true;
    document.querySelector("#toggleInteriors").setAttribute("aria-pressed", "true");
  }
  const base = baseScale();
  camera.zoom = clamp(Math.min(width / (w + 145), height / (h + 145)) / base, 1.3, 6);
  scale = base * camera.zoom;
  camera.x = (W / 2 - (b.x * W) / 100) * scale;
  camera.y = (H / 2 - (b.y * H) / 100) * scale;
  constrain();
}
export function toggleInteriors() {
  interiors = !interiors;
  if (!interiors) clearFocus();
  else facade = false;
  return interiors;
}
export function toggleLabels() {
  labels = !labels;
  return labels;
}
function resize(fitFocused = false) {
  if (!canvas) return;
  const r = canvas.getBoundingClientRect();
  const before = atScreen(width / 2, height / 2);
  width = r.width;
  height = r.height;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  scale = baseScale() * camera.zoom;
  if (scene && fitFocused) center(before.x, before.y);
  if (fitFocused && focusedBuilding) {
    focusBuilding(focusedBuilding, facade, false);
    return;
  }
  constrain();
}
export function mountWorld(container, currentState, onSelect, handlers = {}) {
  state = currentState;
  select = onSelect;
  actions = handlers;
  if (canvas) return;
  canvas = document.createElement("canvas");
  canvas.id = "worldCanvas";
  canvas.tabIndex = 0;
  canvas.setAttribute(
    "aria-label",
    "Top-down town. Drag to pan, plus and minus to zoom. Click a resident to follow them, or choose one in Residents. Open their Profile for details. Drag to stop following. When building, click a lot or use arrow keys to move the preview, then Enter to confirm. Escape cancels.",
  );
  container.replaceChildren(canvas);
  ctx = canvas.getContext("2d");
  drawMini = miniMap((x, y) => {
    stopFollowing();
    clearFocus();
    const from = cameraFrame();
    if (camera.zoom < 0.76) {
      camera.zoom = 1;
      scale = baseScale();
    }
    center(x, y);
    constrain();
    glide(from);
  }, resetCamera);
  document.querySelector("#showFacade").addEventListener("click", () => {
    focusBuilding(state.inspectedBuildingId, !facade);
  });
  const switchView = document.querySelector("#switchView");
  let renderer;
  const fallback = () => {
    scene = renderer = null;
    switchView.hidden = true;
    document.querySelector("#showFacade").hidden = true;
    document.querySelector("#diorama")?.remove();
    canvas.dataset.view = "2d";
    state.notice = { text: "Using the light 2D map. Reload to retry 3D.", until: performance.now() + 6200 };
    resetCamera();
  };
  try {
    if (new URLSearchParams(globalThis.location?.search).get("view") !== "2d") {
      scene = renderer = createScene(container, fallback);
    }
  } catch (err) {
    console.warn("3D unavailable", err);
    fallback();
  }
  canvas.dataset.view = scene ? "3d" : "2d";
  switchView.hidden = !renderer;
  switchView.addEventListener("click", () => {
    if (!renderer) return;
    scene = scene ? null : renderer;
    canvas.dataset.view = scene ? "3d" : "2d";
    document.querySelector("#diorama").hidden = !scene;
    switchView.textContent = scene ? "Use 2D map" : "Use 3D town";
    document.querySelector(".map-options").open = false;
    if (scene) {
      sceneryCache = null;
      sceneryKey = "";
    }
    resetCamera();
    if (state.buildMode) centerPlacement();
  });
  if (!scene && canvas.getBoundingClientRect().width < 600) camera.zoom = 2.8;
  new ResizeObserver(() => resize(true)).observe(container);
  resize();
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const bounds = canvas.getBoundingClientRect();
      zoomWorld(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - bounds.left, e.clientY - bounds.top);
    },
    { passive: false },
  );
  const pointers = new Map();
  let pinching = false;
  // Keep the same world point beneath the gesture as fingers spread or move.
  const pinchGeometry = () => {
    const [a, b] = [...pointers.values()];
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    };
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (!document.querySelector("#eventModal").hidden || !document.querySelector("#friendModal").hidden)
      return;
    flight = null;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size > 1) {
      pinching = true;
      drag = null;
      if (!overlayFit()) clearFocus();
      stopFollowing();
    } else {
      drag = { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY };
    }
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    const previous = pointers.size === 2 ? pinchGeometry() : null;
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinching) {
      if (!previous || pointers.size !== 2) return;
      const next = pinchGeometry();
      const bounds = canvas.getBoundingClientRect();
      zoomAt(next.distance / previous.distance, previous.x - bounds.left, previous.y - bounds.top,
        next.x - bounds.left, next.y - bounds.top);
      constrain();
      return;
    }
    if (drag) {
      if (!drag.panning && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 7) return;
      if (!drag.panning) {
        drag.panning = true;
        if (!overlayFit()) clearFocus();
        stopFollowing();
      }
      camera.x += e.clientX - drag.x;
      camera.y += e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      constrain();
    } else {
      const p = toWorld(e);
      hoveredPerson = pickResident(p)?.id;
      hovered = !hoveredPerson && !state.buildMode ? pickBuilding(p)?.id : null;
      canvas.style.cursor = state.buildMode ? "crosshair" : hovered || hoveredPerson ? "pointer" : "";
    }
  });
  canvas.addEventListener("pointerup", (e) => {
    pointers.delete(e.pointerId);
    if (pinching) {
      pinching = pointers.size > 0;
      drag = null;
      return;
    }
    if (drag && !drag.panning && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 7) {
      const p = toWorld(e);
      if (state.buildMode) {
        state.buildMode = previewPlacement(state.buildMode.type, p, buildings);
        updateConstructionUI();
        drag = null;
        return;
      }
      if (state.cinematic) {
        actions.exitCinema?.();
        drag = null;
        return;
      }
      const closest = pickResident(p);
      if (closest) select(closest.id);
      else {
        const b = pickBuilding(p);
        if (b) {
          actions.inspect?.(b.id);
          focusBuilding(b.id);
        }
      }
    }
    drag = null;
  });
  canvas.addEventListener("pointerleave", () => {
    hovered = hoveredPerson = null;
  });
  canvas.addEventListener("pointercancel", (e) => {
    pointers.delete(e.pointerId);
    pinching = pointers.size > 0;
    drag = null;
  });
  canvas.addEventListener("keydown", (e) => {
    if (
      state.buildMode &&
      ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", "Escape"].includes(e.key)
    ) {
      e.preventDefault();
      if (e.key === "Escape") cancelConstruction();
      else if (e.key === "Enter") actions.build?.();
      else {
        const point = toPixels(state.buildMode),
          amount = e.shiftKey ? 50 : 10;
        if (e.key === "ArrowLeft") point.x -= amount;
        if (e.key === "ArrowRight") point.x += amount;
        if (e.key === "ArrowUp") point.y -= amount;
        if (e.key === "ArrowDown") point.y += amount;
        state.buildMode = previewPlacement(state.buildMode.type, point, buildings);
        centerPlacement();
        updateConstructionUI();
      }
      return;
    }
    if (["+", "=", "-", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(e.key)) {
      e.preventDefault();
      if (e.key.startsWith("Arrow")) {
        flight = null;
        stopFollowing();
      }
      if (e.key === "+" || e.key === "=") zoomWorld(1.2);
      if (e.key === "-") zoomWorld(1 / 1.2);
      if (e.key === "Home") resetCamera();
      if (e.key === "ArrowLeft") camera.x += 40;
      if (e.key === "ArrowRight") camera.x -= 40;
      if (e.key === "ArrowUp") camera.y += 40;
      if (e.key === "ArrowDown") camera.y -= 40;
      constrain();
    }
  });
}
function building(b) {
  ctx.save();
  ctx.translate((b.x * W) / 100, (b.y * H) / 100);
  if (["square", "graveyard"].includes(b.type)) drawPublicSpace(ctx, b);
  else if (interiors) drawRoom(ctx, b);
  else drawExterior(ctx, b);
  ctx.restore();
}
function buildingLabels() {
  const size = 10 / Math.max(0.8, scale),
    padding = 5 / Math.max(0.8, scale);
  for (const b of buildings) {
    if (!((labels && (!focusedBuilding || focusedBuilding === b.id)) || hovered === b.id)) continue;
    const x = (b.x * W) / 100,
      y = (b.y * H) / 100 + roomSize(b)[1] / 2 + 23;
    ctx.font = `600 ${size}px Inter,system-ui,sans-serif`;
    const tw = ctx.measureText(b.name).width;
    rounded(
      ctx,
      x - tw / 2 - padding,
      y - size,
      tw + padding * 2,
      size + padding * 1.6,
      3 / Math.max(0.8, scale),
      "#f4f6edee",
      "#8fa9a155",
      0.5,
    );
    text(ctx, b.name, x, y + padding * 0.2, size, "#3f5c5d", 600);
  }
}
function drawConstruction() {
  if (!state.buildMode) return;
  const mode = state.buildMode,
    p = toPixels(mode),
    bounds = buildingBounds(mode, 12);
  const color = mode.issue ? "#ba5349" : "#267b64";
  ctx.save();
  ctx.globalAlpha = 0.72;
  building({ ...mode, id: "construction-preview", name: `New ${buildCatalog[mode.type].label}` });
  ctx.globalAlpha = 1;
  rounded(
    ctx,
    bounds.left,
    bounds.top,
    bounds.right - bounds.left,
    bounds.bottom - bounds.top,
    5,
    mode.issue ? "#ce5b4926" : "#2d9f7526",
  );
  ctx.strokeStyle = color;
  ctx.lineWidth = 2 / scale;
  ctx.setLineDash([7 / scale, 4 / scale]);
  ctx.strokeRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
  ctx.setLineDash([]);
  const size = 11 / Math.max(0.8, scale);
  rounded(ctx, p.x - 60 / scale, bounds.top - 27 / scale, 120 / scale, 21 / scale, 5 / scale, color);
  text(ctx, mode.issue ? "Choose another lot" : "Clear lot", p.x, bounds.top - 12 / scale, size, "#fff", 650);
  ctx.restore();
}
let nextSuggestion = 0, lastDrawAt = 0;
function syncObservation(now) {
  if (interrupted) updateReturnLabel();
  const pace = document.querySelector("#walkPace");
  const active = !!(state.followId && state.walkAlong);
  const speed = viewSpeed(state);
  if (pace.dataset.active !== String(active) || pace.dataset.displaySpeed !== String(speed)) {
    pace.dataset.active = String(active);
    pace.dataset.displaySpeed = String(speed);
    pace.setAttribute("aria-pressed",String(active));
    document.querySelector("#currentSpeed").textContent = speed + "×";
    document.querySelectorAll("[data-speed]").forEach(button =>
      button.setAttribute("aria-pressed",String(Number(button.dataset.speed) === speed)));
  }
  const watch = document.querySelector("#watchStreet");
  if (state.cinematic || state.followId || state.buildMode || focusedBuilding || located) {
    watch.hidden = true;
    return;
  }
  if (now < nextSuggestion && now >= nextSuggestion - 1200 && !watch.hidden &&
      state.people.some(p => p.alive && p.id === watch.dataset.person)) return;
  nextSuggestion = now + 1200;
  const subject = streetSubject(state, watch.dataset.person);
  watch.hidden = !subject;
  if (!subject) return;
  if (watch.dataset.person !== subject.id || watch.dataset.name !== subject.name) {
    watch.dataset.person = subject.id;
    watch.dataset.name = subject.name;
    drawResidentPortrait(document.querySelector("#streetFace"), subject);
    document.querySelector("#streetName").textContent = "Follow " + subject.name;
  }
  const activity = residentActivity(state, subject);
  const line = document.querySelector("#streetAction");
  if (line.textContent !== activity) line.textContent = activity;
  const label = "Play and follow " + subject.name + " at walking pace";
  watch.title = label;
  watch.setAttribute("aria-label",label);
}

export function drawWorld(frameAt) {
  if (!ctx || !width || !height) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const elapsed = Math.max(0,Math.min(100, frameAt - lastDrawAt || 16));
  lastDrawAt = frameAt;
  fly(frameAt);
  if (state.followId) {
    const person = state.people.find((p) => p.id === state.followId && p.alive),
      m = state.motion[state.followId];
    if (!person || !m) stopFollowing();
    else {
      const dest = offset((m.x * W) / 100, (m.y * H) / 100, 10);
      const drawer = document.querySelector("#drawer");
      const sheet = width <= 540 || (width <= 700 && height > 540);
      const bounds = !drawer.hidden && !state.cinematic ? drawer.getBoundingClientRect() : null;
      const dx = -dest.x * scale - camera.x - (!sheet && bounds ? bounds.width / 2 : 0),
        dy = -dest.y * scale - camera.y - (sheet && bounds ? bounds.height / 2 - 25 : !state.cinematic && sheet ? Math.min(65, height * .1) : 0);
      const snap = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (snap) {
        camera.x += dx;
        camera.y += dy;
      } else {
        camera.x += followStep(dx, elapsed, width - (!sheet && bounds ? bounds.width : 0));
        camera.y += followStep(dy, elapsed, height - (sheet && bounds ? bounds.height : 0));
      }
      constrain();
    }
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (scene) {
    updateConstructionUI();
    const visible = (x, z, margin) => {
      const { x: u, y: v } = screen(x, z);
      return (
        u >= -margin * scale &&
        u <= width + margin * scale &&
        v >= -margin * scale &&
        v <= height + margin * scale
      );
    };
    const view = {
      state,
      buildings,
      focused: focusedBuilding,
      interiors,
      facade,
      located,
      scale,
      center: atScreen(width / 2, height / 2),
      width,
      height,
      visible,
    };
    visiblePeople = scene.render(view);
    if (state.cinematic) ctx.clearRect(0, 0, width, height);
    anchors = state.cinematic ? [] : drawOverlay(ctx, {
      ...view,
      frameAt,
      people: visiblePeople,
      labels,
      hovered,
      hoveredPerson,
      screen,
    });
  } else drawFlat(frameAt);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  bubbleHits = state.cinematic ? [] : storyBubbles(ctx, state, visiblePeople, screen, width, height, scale, !scene);
  refreshUI(frameAt, dpr);
}
function drawFlat(frameAt) {
  rect(0, 0, width, height, "#a9bea0");
  ctx.translate(width / 2 + camera.x, height / 2 + camera.y);
  ctx.scale(scale, scale);
  ctx.translate(-W / 2, -H / 2);
  const key = [
    interiors,
    buildings.map((b) => `${b.id}:${b.x}:${b.y}:${b.interiorStyle || "willow"}`).join(";"),
  ].join("|");
  const cacheScale = width < 700 ? 1 : 1.5;
  if (!sceneryCache || sceneryKey !== key) {
    sceneryCache ??= document.createElement("canvas");
    sceneryCache.width = W * cacheScale;
    sceneryCache.height = H * cacheScale;
    const displayContext = ctx;
    ctx = sceneryCache.getContext("2d");
    ctx.scale(cacheScale, cacheScale);
    drawEnvironment(ctx, buildings);
    for (const b of [...buildings].sort((a, b) => a.y - b.y)) building(b);
    ctx = displayContext;
    sceneryKey = key;
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(sceneryCache, 0, 0, W, H);
  const focused = buildings.find((b) => b.id === focusedBuilding);
  if (focused) building(focused);
  if (!state.cinematic) buildingLabels();
  const followedMotion = state.motion[state.followId];
  if (!state.cinematic && followedMotion?.route?.length) {
    ctx.save();
    ctx.setLineDash([5 / scale, 5 / scale]);
    ctx.strokeStyle = "#537c7999";
    ctx.lineWidth = 2 / scale;
    ctx.beginPath();
    ctx.moveTo((followedMotion.x * W) / 100, (followedMotion.y * H) / 100);
    for (const p of followedMotion.route) ctx.lineTo((p.x * W) / 100, (p.y * H) / 100);
    ctx.stroke();
    ctx.restore();
  }
  if (interiors)
    for (const p of state.people) {
      if (!p.serviceTask?.startsWith("Cooking")) continue;
      const b = buildings.find((b) => b.id === p.locationId);
      if (!b) continue;
      for (let i = 0; i < 3; i++) {
        const phase = ((state.activitySeconds || 0) * 1.1 + i * 0.33) % 1;
        ellipse(
          (b.x * W) / 100 - 81 + i * 5,
          (b.y * H) / 100 - 66 - phase * 20,
          2 + phase * 2,
          2 + phase * 2,
          `rgba(237,233,209,${0.55 - phase * 0.5})`,
        );
      }
    }
  const residents = state.people
    .filter((p) => state.motion[p.id])
    .map((p) => {
      const m = state.motion[p.id];
      const atStation =
        m.locationId === p.locationId && worldDistance(m, { x: m.finalX ?? m.x, y: m.finalY ?? m.y }) < 1.5;
      const combat = crimeDirective(state, p);
      // Pausing freezes the simulation clock. Keep the last step and heading.
      const moving =
        m.moved &&
        !atStation &&
        !["confront", "aftermath"].includes(combat?.encounter.phase);
      return {
        person: p,
        m,
        combat,
        x: (m.x * W) / 100,
        y: (m.y * H) / 100,
        atStation,
        moving,
        pose: combat ? combat.target.pose : atStation ? m.pose : "idle",
        facing: moving ? m.facing || "south" : combat?.target.facing || m.stationFacing || "south",
      };
    })
    .sort((a, b) => a.y - b.y);
  const roomResidents = new Map(buildings.map((b) => [b.id, []]));
  const roomById = new Map(buildings.map((b) => [b.id, b]));
  for (const r of residents) {
    const b = roomById.get(r.person.locationId);
    if (b) roomResidents.get(b.id).push({ ...r, x: r.x - (b.x * W) / 100, y: r.y - (b.y * H) / 100 });
  }
  if (interiors)
    for (const b of buildings) {
      ctx.save();
      ctx.translate((b.x * W) / 100, (b.y * H) / 100);
      drawRoomActivity(ctx, b, roomResidents.get(b.id), state.activitySeconds || 0, state.hour);
      ctx.restore();
    }
  const furnitureLayers = interiors
    ? buildings
        .filter((b) => b.type === "restaurant")
        .flatMap((b) => [
          {
            b,
            y: (b.y * H) / 100 + 6,
            draw: () =>
              drawCafeCounter(
                ctx,
                roomResidents.get(b.id).filter((r) => r.person.mealOrder?.stage === "ready").length,
              ),
          },
          { b, y: (b.y * H) / 100 + 49, draw: () => cafe.tables.forEach((t) => drawCafeTabletop(ctx, t)) },
        ])
        .sort((a, b) => a.y - b.y)
    : [];
  let furnitureIndex = 0;
  function paintFurnitureUntil(y) {
    while (furnitureIndex < furnitureLayers.length && furnitureLayers[furnitureIndex].y <= y) {
      const layer = furnitureLayers[furnitureIndex++];
      ctx.save();
      ctx.translate((layer.b.x * W) / 100, (layer.b.y * H) / 100);
      layer.draw();
      ctx.restore();
    }
  }
  visiblePeople = [];
  const tags = [];
  for (const resident of residents) {
    const { person: p, m, combat, x, y, atStation, moving, pose, facing } = resident;
    paintFurnitureUntil(y);
    const selected = p.id === state.selectedId;
    const inside = buildings.find((b) => b.id === p.locationId);
    if (pose === "talking" && !moving) {
      const partner = residents.find(
        (r) => r.person.id !== p.id && r.pose === "talking" && Math.hypot(r.x - x, r.y - y) < 55,
      );
      if (partner) resident.facing = partner.x > x ? "east" : "west";
    }
    if (!interiors && inside && atStation && !combat && !["square", "graveyard"].includes(inside.type))
      continue;
    visiblePeople.push({p,m,x,z:y});
    if (m.vehicle) {
      drawVehicle(ctx,p,m,x,y,state.activitySeconds || 0,m.vehicle==='bus' ?
        state.people.filter(r=>state.motion[r.id]?.vehicle==='passenger') : undefined);
      continue;
    }
    drawCharacter(ctx, p, x, y, {
      selected,
      moving,
      gaitPhase: m.gaitPhase,
      running: moving && travelMode(p) === "run",
      flashlight: !combat && !!patrolBeam(p, m, state, buildings),
      masked: combat?.masked,
      weapon: combat?.weapon,
      firing: combat?.encounter.shotBy === p.id && shotPulse(combat.encounter),
      pose,
      facing: resident.facing,
      time: state.activitySeconds || 0,
    });
    if ((selected || p.id === hoveredPerson) && !speakerFor(state,p.id)?.speaking && !reactionFor(state,p.id)) {
      const text = selected ? `${p.name} · ${residentActivity(state, p)}` : residentActivity(state, p);
      const headTop = characterBounds(p, pose).top - 5 - (combat ? 25 : 0);
      tags.push({ text, x, y: y + headTop, selected });
    }
  }
  paintFurnitureUntil(Infinity);
  if (interiors)
    for (const b of buildings) {
      ctx.save();
      ctx.translate((b.x * W) / 100, (b.y * H) / 100);
      drawRoomForeground(ctx, b, roomResidents.get(b.id));
      ctx.restore();
    }
  if (interiors)
    for (const p of state.people) {
      const order = p.mealOrder;
      if (!order || !["served", "eating"].includes(order.stage)) continue;
      const b = buildings.find((b) => b.id === p.locationId),
        m = state.motion[p.id];
      if (!b || !m) continue;
      const x = (m.x * W) / 100,
        y = (m.y * H) / 100;
      if (order.stage === "eating") {
        const sx = (b.x * W) / 100 + [-75, -75, -20, -20, 30, 30][order.seat];
        ellipse(sx, y - 3, 7, 5, "#e8e3cd");
        ellipse(sx, y - 4, 4, 3, "#ab8854");
        rect(sx + 2, y - 6, 2, 4, "#6c8a50");
      }
    }
  drawLighting(ctx, state, buildings, interiors ? roomResidents : null);
  drawCrimeEffects(ctx, state);
  // Keep the activity readable above room lights, below placement and dialogue.
  if (tags.length) {
    const size = 12 / Math.max(1, scale), pad = size / 3;
    ctx.save();
    ctx.font = `600 ${size}px Inter, system-ui, sans-serif`;
    ctx.textBaseline = "alphabetic";
    for (const {text, x, y} of tags.sort((a, b) => a.selected - b.selected)) {
      const width = ctx.measureText(text).width + 2 * pad;
      rect(x - width / 2, y - size, width, size + 2 * pad, "#20392f");
      label(text, x, y + pad, "#fff6e4", size);
    }
    ctx.restore();
  }
  updateConstructionUI();
  drawConstruction();
}
function refreshUI(frameAt, dpr) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawMini?.(
    buildings,
    [atScreen(0, 0), atScreen(width, 0), atScreen(width, height), atScreen(0, height)],
    state.motion[state.followId] && toPixels(state.motion[state.followId]),
  );
  if (frameAt - inspectorUpdatedAt > 500) {
    inspectorUpdatedAt = frameAt;
    const drawer = document.querySelector("#drawer");
    if (!drawer.hidden && drawer.dataset.open === "building") actions.refreshInspector?.();
  }
  syncObservation(frameAt);
  const card = document.querySelector("#followCard");
  if (card) {
    const person = state.people.find((p) => p.id === state.followId && p.alive);
    card.hidden = !person;
    if (person) {
      const face = document.querySelector("#followFace");
      if (face.dataset.person !== person.id) {
        drawResidentPortrait(face,person);
        face.dataset.person = person.id;
      }
      const name = document.querySelector("#followName"),
        action = document.querySelector("#followAction");
      if (name.textContent !== person.name) name.textContent = person.name;
      const activity = residentActivity(state,person);
      if (action.textContent!==activity) action.textContent=activity;
      const feeling = document.querySelector("#followFeeling");
      const reaction = reactionFor(state,person.id);
      const mood = reaction?.mood || speakerFor(state,person.id)?.mood;
      feeling.hidden = !mood;
      if (mood) {
        const words = feelings[mood] + (reaction?.line ? ' · “'+reaction.line+'”' : '');
        if (feeling.textContent!==words) feeling.textContent = words;
      }
      const order = person.mealOrder;
      const duration =
        {
          walking: 0,
          queued: 1.3,
          cooking: 3.5,
          ready: 1.2,
          served: 0,
          eating: 5,
        }[order?.stage] || 0;
      const progress = document.querySelector("#followProgress");
      progress.hidden = !duration;
      progress.value = duration ? Math.min(1, order.elapsed / duration) : 0;
      const needs = `Hunger ${Math.round(person.hunger)}% · Energy ${Math.round(person.energy)}% · Happiness ${Math.round(person.happiness)}%`;
      const text = document.querySelector("#followNeeds");
      if (text.textContent !== needs) text.textContent = needs;
    }
  }
  actions.refreshStories?.(frameAt);
  const minutes = Math.min(59, Math.floor((state.hourProgress || 0) * 60 / 28000));
  const clock = document.querySelector("#timeLabel");
  const now = String(state.hour).padStart(2,"0") + ":" + String(minutes).padStart(2,"0");
  if (clock.textContent !== now) clock.textContent = now;
  const liveActivity = document.querySelector("#liveActivity");
  const selectedPerson = state.people.find((p) => p.id === state.selectedId);
  if (liveActivity && selectedPerson) {
    const text = residentActivity(state, selectedPerson);
    if (liveActivity.textContent !== text) liveActivity.textContent = text;
  }
  const focus = document.querySelector("#placeFocus");
  if (focus) {
    const b = buildings.find((b) => b.id === focusedBuilding);
    focus.hidden = !b;
    if (b) {
      const [w, h] = roomSize(b);
      const present = state.people.filter((p) => {
        const m = state.motion[p.id];
        return (
          p.alive &&
          m &&
          Math.abs(((m.x - b.x) * W) / 100) < w / 2 &&
          Math.abs(((m.y - b.y) * H) / 100) < h / 2
        );
      });
      const incoming = state.people.filter(
        (p) => p.alive && p.locationId === b.id && !["On Patrol","Driving the town bus"].includes(p.status) && !present.includes(p),
      ).length;
      const orders = state.people.filter((p) => p.alive && p.locationId === b.id && p.mealOrder).length;
      const text = `${b.name} · ${present.length} inside${incoming ? " · " + incoming + " approaching" : ""}${b.type === "restaurant" ? " · " + orders + " orders" : ""}`;
      if (focus.textContent !== text) focus.textContent = text;
    }
  }
  const notice = document.querySelector("#townNotice");
  if (notice) {
    notice.hidden = !state.notice || state.notice.until < performance.now();
    if (!notice.hidden) notice.textContent = state.notice.text;
  }
  const zoom = document.querySelector("#zoomLevel");
  const percentage = Math.round(camera.zoom * 100) + "%";
  if (zoom && zoom.textContent !== percentage) zoom.textContent = percentage;
}
