# Willow Creek rendering and design notes

## What changed

Willow Creek now opens on an orthographic, fully 3D neighborhood. The warm roofs, varied tree crowns and illustrated controls give it the look of a miniature town. The strongest realism cues are physical depth, sunlight, occlusion, animated activity, and the way objects meet the ground. The silhouette of a tower should still identify the building when a sign is too small to read.

The local build includes the renderer, original procedural models and UI, and the alternate Canvas view. It needs no editor, model pack, CDN, external fonts, account or compilation step to play. The two Three.js modules and their MIT license total 721,113 bytes. They match the corresponding files in the [Three.js 0.180.0 package](https://www.npmjs.com/package/three/v/0.180.0). The local license lives in [src/vendor/THREE-LICENSE.txt](src/vendor/THREE-LICENSE.txt).

## Tools and tradeoffs

| Approach | Fit for this town |
| --- | --- |
| Existing JavaScript simulation with Three.js | Chosen. The town already has schedules, movement, save validation and activity anchors. A scene adapter can use them directly and run in the existing static build. [Three.js orthographic camera](https://threejs.org/docs/pages/OrthographicCamera.html) |
| Blender | Useful for bespoke sculpting or authored props. Its [instance workflow](https://docs.blender.org/manual/en/latest/modeling/geometry_nodes/instances/instance_on_points.html) also works as a design principle in code. Reuse the same mesh across trees and window frames, then vary transforms and colors. |
| C++ and WebAssembly | A possible way to accelerate a measured CPU bottleneck. It adds a compiler and browser integration step. The [Emscripten SDK workflow](https://emscripten.org/docs/getting_started/downloads.html) would still require geometry, lighting and interface design. |
| Godot | Useful for editor-authored scenes and integrated tooling. Its [web export documentation](https://docs.godotengine.org/en/4.4/tutorials/export/exporting_for_web.html) describes the WebGL 2 compatibility renderer and additional export artifacts. Migrating the existing browser systems has little immediate benefit here. |
| Imported models | For a future detailed landmark, a compact GLB would preserve materials and mesh data without shipping the editing project. The [Khronos glTF specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) describes the runtime format and its compression extensions. No imported models are required today. |

## Modeling the town

**Architecture.** Work from the actual lot outward. The first pass establishes overall mass, roof pitch and a recognizable landmark. Subsequent passes add structural trim, dormers, glazed windows, planting boxes, lights and lettering. Reuse these parts across lots with stable local variation. This follows the principle of defining repeatable architectural rules studied in [ETH Zurich's work on procedural architecture](https://www.varcity.ethz.ch/paper/cvpr2013_weissenberg_logic.pdf). The models here use hand-written rules.

**Ground and routes.** Streets share their widths with the placement validator. The surface patterns are generated from seeded noise. Building paths use the same path planner as the simulation. Gardens, gazebos, play equipment, ponds and stalls are conditional scenery. A new lot can replace them. The game keeps its original construction permissions and economy.

**Cutaways.** The renderer uses x for east, z for south and y for elevation. The camera looks from the southeast at 38 degrees above the ground for the town overview and lowers toward 24 degrees for close-ups. The forward and inverse transforms in [projection.js](src/diorama/projection.js) keep map selection, construction, route lines, zoom and minimap corners in agreement. Ray picking additionally handles elevated roofs. Interior furniture follows the anchors in [spaces.js](src/spaces.js). A nearer roof can also open when it would obstruct a room or followed resident.

**Life and lighting.** The time of day changes sky color, ambient fill, sunlight, windows and street lighting. One cached sun shadow map handles stationary objects. Moving cars and people use small contact shadows. [Three.js on shadows](https://threejs.org/manual/pages/shadows.html) explains the cost of each light's extra depth pass. The fountain, pond wildlife, traffic and residents use the activity clock. The school clock shows the current simulation hour. Market sellers and animals are scenery. Cars, bicycles and the bus draw from resident journeys in both views. Vehicles follow lanes, but can still overlap each other at intersections.

## Keeping it responsive

- [Instanced meshes](https://threejs.org/docs/pages/InstancedMesh.html) batch repeated shapes. Large vegetation groups are split by area to let the camera skip groups outside the view. Moving figures reuse allocated instance buffers.
- Ground patterns are generated in memory. Camera movement reuses meshes, a static paused scene skips repeated 3D draws, and resolution is capped. These choices follow [MDN's guidance on batching and pixel budgets](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices). The small disk footprint does not measure graphics memory.
- The classic Canvas renderer is available through **Map → Use 2D map**, or directly with `?view=2d`. WebGL unavailability and context loss switch the game to Canvas. The existing save format stays unchanged.
- Darkened edges behind the controls provide contrast so a passing tree or nighttime shadow cannot swallow the text. Color appears with text, icons, or shape. Controls support keyboard focus, the construction bar explains invalid placements, and reduced motion disables camera glides. The [Xbox guidelines on text](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101) and [contrast](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/102) informed this pass. A complete accessibility certification is outside the testing performed here.

## Verification

Run `npm test` and `npm run build`. The geometry tests exercise the same instance matrices as the live scene. Browser checks are also needed for shadows, screen layout, pointer targeting, and context loss. Test a crowded café at lunchtime, a dusk transition, the western bridge, a home finish after importing a save, and the smallest supported viewport. Dense crowds may overlap. Furniture and landscape props do not add new physical collisions.
