import { CLUB_ID } from "../nightlife.js";
import * as T from "../vendor/three.module.min.js";
import { characterAppearance, drawPortrait } from "../characters.js";
import { makeKit, palette, release } from "./kit.js";
import { poseForPortrait } from "./life.js";
import { tintResidents } from "./wardrobe.js";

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
  const key = new T.DirectionalLight(0xffeed3, 2.56);
  key.position.set(-6, 5, 8);
  const rim = new T.DirectionalLight(0xffd592, 2.64);
  rim.position.set(5, 3, -6);
  scene.add(key, rim, new T.HemisphereLight(0xe1eeff, 0xe5c8b1, 1.57));
  if (!materials) {
    materials = palette();
    tintResidents(materials.paint);
  }
  const k = makeKit(materials);
  poseForPortrait(k, person, mood, appearance);
  const model = k.finish();
  scene.add(model);
  // Keep expressions legible even in the 44px follow button. Allow space
  // for a child's larger hairline or a cook's toque in the circular crop.
  const cook = appearance.role === "cook";
  const radius = (cook ? 3.55 : person.isChild ? 3.47 : 2.96) * appearance.scale;
  const y = 1.05 + (cook ? 17.82 : 17.47) * appearance.scale;
  const camera = new T.OrthographicCamera(-radius, radius, radius, -radius, .1, 80);
  camera.position.set(appearance.seed % 3 === 1 ? -7 : 7, y + 2.1, 34);
  camera.lookAt(0, y, 0);
  const copy = document.createElement("canvas");
  copy.width = copy.height = 256;
  try {
    renderer.render(scene, camera);
    const ctx = copy.getContext("2d");
    const wash = ctx.createLinearGradient(0, 0, 56, 248);
    wash.addColorStop(0, "#97b9bb");
    wash.addColorStop(.65, "#f4deb2");
    wash.addColorStop(1, "#cc9e72");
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
  const club = person.locationId === CLUB_ID && person.danceSpot != null;
  const a = characterAppearance(person, club);
  const occasion = ["Mourning", "Getting Married", "Attending Wedding"].includes(person.status) ? person.status : "";
  const key = [person.id, person.gender, a.role, a.scale, a.hair, mood, occasion, club].join("/");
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
    if (!image) return drawPortrait(canvas, person, mood, a);
    if (portraits.size >= 64) portraits.delete(portraits.keys().next().value);
    portraits.set(key, image);
  }
  canvas.width = canvas.height = image.width;
  canvas.getContext("2d").drawImage(image, 0, 0);
}
