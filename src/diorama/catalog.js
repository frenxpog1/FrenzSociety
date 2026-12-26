import * as T from "../vendor/three.module.min.js";
import { makeKit, palette, release } from "./kit.js";
import { buildExterior, lotVariant } from "./buildings.js";
import { previewRenderer } from "./portrait.js";
import { drawExterior } from "../room-art.js";
import { suggestedPlacement } from "../construction.js";
import { buildingBounds } from "../layout.js";
import { buildings } from "../constants.js";

let materials;
// Match the proposed lot's roof variant, even after the player expands town.
export function renderCatalog() {
  for (const card of document.querySelectorAll(".build-card")) {
    const type = card.dataset.type;
    const b = { type, id:"construction-preview", name:"Preview", x:50, y:50,
      ...suggestedPlacement(type, buildings) };
    const bounds = buildingBounds(b, 12);
    card.querySelector(".lot-size").textContent =
      Math.round(bounds.right - bounds.left) + " × " + Math.round(bounds.bottom - bounds.top) + " units";
    const tile = card.querySelector("canvas");
    const variant = String(lotVariant(b));
    if (tile.dataset.variant === variant) continue;
    const ctx = tile.getContext("2d");
    ctx.clearRect(0,0,256,256);
    const renderer = previewRenderer();
    if (renderer) {
      const k = makeKit(materials ??= palette());
      buildExterior(k,b);
      const model = k.finish();
      try {
        const scene = new T.Scene();
        const key = new T.DirectionalLight(0xffead1,2.55);
        key.position.set(-5,9,4);
        scene.add(model,key,new T.HemisphereLight(0xfff9ee,0xbbd1da,1.9));
        const camera = new T.OrthographicCamera(-1,1,1,-1,1,2000);
        const box = new T.Box3().setFromObject(model);
        const center = box.getCenter(new T.Vector3());
        camera.position.copy(center).add(new T.Vector3(300,317,555));
        camera.lookAt(center);
        camera.updateMatrixWorld();
        const size = box.applyMatrix4(camera.matrixWorldInverse).getSize(new T.Vector3());
        camera.zoom = 1.95 / Math.max(size.x,size.y);
        camera.updateProjectionMatrix();
        renderer.render(scene,camera);
        ctx.drawImage(renderer.domElement,0,0);
      } finally { release(model); }
    } else {
      ctx.save();
      ctx.translate(128,128);
      drawExterior(ctx,b);
      ctx.restore();
    }
    tile.dataset.variant = variant;
  }
}
