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

function portrait(renderer, person, appearance) {
  const scene = new T.Scene();
  scene.background = new T.Color("#b8c5ac");
  const key = new T.DirectionalLight(0xffe0b3, 2.1);
  key.position.set(-5, 6, 8);
  const rim = new T.DirectionalLight(0xffdaa0, 2.4);
  rim.position.set(3, 5, -5);
  scene.add(key, rim, new T.HemisphereLight(0xe7f6ff, 0xc7b3ac, 1.95));
  const k = makeKit(materials ??= palette());
  poseForPortrait(k, person);
  const model = k.finish();
  scene.add(model);
  // Keep the eyes at the same level across heights. Leave room for a toque.
  const cook = appearance.role === "cook";
  const radius = (cook ? 4.94 : 4.36) * appearance.scale;
  const y = 1.05 + (cook ? 17.85 : 17.1) * appearance.scale;
  const camera = new T.OrthographicCamera(-radius, radius, radius, -radius, .1, 80);
  camera.position.set(-8, y + 3.4, 34);
  camera.lookAt(0, y, 0);
  const copy = document.createElement("canvas");
  copy.width = copy.height = 256;
  try {
    renderer.render(scene, camera);
    copy.getContext("2d").drawImage(renderer.domElement, 0, 0);
    return copy;
  } finally {
    release(model);
  }
}

export function drawResidentPortrait(canvas, person) {
  if (!canvas || !person) return;
  const a = characterAppearance(person);
  const key = [person.id, a.role, a.scale].join("/");
  let image = portraits.get(key);
  if (!image) {
    const preview = previewRenderer();
    if (!preview) return drawPortrait(canvas, person);
    image = portrait(preview, person, a);
    if (portraits.size >= 24) portraits.delete(portraits.keys().next().value);
    portraits.set(key, image);
  }
  canvas.width = canvas.height = image.width;
  canvas.getContext("2d").drawImage(image, 0, 0);
}
