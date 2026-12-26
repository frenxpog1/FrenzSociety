import * as T from "../vendor/three.module.min.js";
import { characterAppearance, drawPortrait } from "../characters.js";
import { makeKit, palette, release } from "./kit.js";
import { poseForPortrait } from "./life.js";

let renderer, materials;
const portraits = new Map();

// Profiles and building previews share one small, offscreen WebGL context.
// Always copy the result in the same frame. No preserved drawing buffer needed.
export function previewRenderer() {
  if (typeof WebGL2RenderingContext === "undefined") return null;
  if (renderer === undefined) {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
    renderer = context
      ? new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
      : null;
    renderer?.setSize(256, 256, false);
  }
  return renderer?.getContext().isContextLost() ? null : renderer;
}

function portrait(renderer, person, appearance, mood) {
  const scene = new T.Scene();
  // Angle the key across the cheekbone. A narrow amber edge separates dark
  // hair from the backdrop without flattening the shadow side of the face.
  const key = new T.DirectionalLight(0xffeed3, 2.73);
  key.position.set(-7, 6, 7);
  const rim = new T.DirectionalLight(0xffd592, 2.95);
  rim.position.set(5, 3, -6);
  scene.add(key, rim, new T.HemisphereLight(0xe1eeff, 0xd3b6ad, 1.39));
  const k = makeKit(materials ??= palette());
  poseForPortrait(k, person, mood);
  const model = k.finish();
  scene.add(model);
  // Keep the eyes at the same level across heights. Leave room for a toque.
  const cook = appearance.role === "cook";
  const radius = (cook ? 3.67 : person.isChild ? 3.55 : 3.15) * appearance.scale;
  const y = 1.05 + (cook ? 17.54 : 17.21) * appearance.scale;
  const camera = new T.OrthographicCamera(-radius, radius, radius, -radius, .1, 80);
  camera.position.set(appearance.seed % 3 === 1 ? -9 : 9, y + 2.4, 34);
  camera.lookAt(0, y, 0);
  const copy = document.createElement("canvas");
  copy.width = copy.height = 256;
  try {
    renderer.render(scene, camera);
    const ctx = copy.getContext("2d");
    const wash = ctx.createRadialGradient(75, 97, 10, 117, 120, 191);
    wash.addColorStop(0, "#e2cfab");
    wash.addColorStop(1, "#899487");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 256, 256);
    ctx.drawImage(renderer.domElement, 0, 0);
    return copy;
  } finally {
    release(model);
  }
}

export function drawResidentPortrait(canvas, person, mood = null) {
  if (!canvas || !person) return;
  const a = characterAppearance(person);
  const key = [person.id, a.role, a.scale, mood].join("/");
  let image = portraits.get(key);
  if (!image) {
    try {
      const preview = previewRenderer();
      if (preview) image = portrait(preview, person, a, mood);
    } catch (error) {
      // The device may already have used its available WebGL contexts.
      console.warn("Unable to render the resident preview", error);
      renderer = null;
    }
    if (!image) return drawPortrait(canvas, person, mood);
    if (portraits.size >= 64) portraits.delete(portraits.keys().next().value);
    portraits.set(key, image);
  }
  canvas.width = canvas.height = image.width;
  canvas.getContext("2d").drawImage(image, 0, 0);
}
