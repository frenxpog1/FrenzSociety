import { CanvasTexture, DataTexture, LinearFilter, RedFormat, RepeatWrapping, Vector3 } from "../vendor/three.module.min.js";
import { WORLD } from "../spaces.js";
import { attributes, foliage, grade, indoors, lamplight, masonry, noise, turf, varyings, waves, wind } from "./weathering.js";

// Broken washes and narrow dry-brush marks. The single linear mask repeats
// across world space, including vertical walls, and stays still as we pan.
function brushTile() {
  const tile = document.createElement("canvas");
  const n = tile.width = tile.height = 512;
  const pen = tile.getContext("2d");
  pen.fillStyle = "#808080";
  pen.fillRect(0,0,n,n);
  let seed = 319;
  const roll = () => (seed = (Math.imul(1664525,seed) + 1013904223) >>> 0) / 4294967296;
  for (const [count,size,opacity] of [[550,48,.11],[1800,15,.16],[6100,5,.19]]) {
    pen.globalAlpha = opacity;
    for (let i=0;i<count;i++) {
      const x=roll()*n, y=roll()*n, r=size*(.35+.65*roll());
      pen.fillStyle = roll()>.48 ? "#ffffff" : "#000000";
      const tilt = .19*Math.sin(x*.037) + .38*roll() - .43;
      const h = r * (.09 + .28*roll());
      for (const u of [x, x<n/2 ? x+n : x-n]) for (const v of [y, y<n/2 ? y+n : y-n]) {
        if (u < -r || u > n+r || v < -r || v > n+r) continue;
        pen.beginPath();
        pen.ellipse(u,v,r,h,tilt,0,2*Math.PI);
        pen.fill();
      }
    }
  }
  const texture = new CanvasTexture(tile);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

// A single-channel plan of the street lights gives every lantern a reflection
// without a light or reflection pass per post. Repaint only on layout changes.
const spacing = 3, border = 60;
const columns = Math.ceil((WORLD.width + 2 * border) / spacing);
const rows = Math.ceil((WORLD.height + 2 * border) / spacing);
export function lanternField() {
  const data = new Uint8Array(columns * rows);
  const texture = new DataTexture(data, columns, rows, RedFormat);
  texture.minFilter = texture.magFilter = LinearFilter;
  function bake(landscape, lampMaterial, parkLamp) {
    data.fill(0);
    // Street lamps are batched directly in world space. Ignore the detached
    // mill and market sets, which can disappear during construction previews.
    for (const mesh of landscape.children) {
      if (!mesh.isInstancedMesh || mesh.material !== lampMaterial) continue;
      const m = mesh.instanceMatrix.array;
      for (let i = 0; i < mesh.count * 16; i += 16) {
        const x = m[i + 12], y = m[i + 13], z = m[i + 14];
        // Park Street already has a dedicated point light and long reflection.
        if (y < 24 || y > 48 || Math.hypot(x - parkLamp.x, z - parkLamp.z) < 1) continue;
        const u = (x + border) / spacing - .5, v = (z + border) / spacing - .5;
        const r = 54 / spacing;
        for (let b = Math.max(0, Math.ceil(v - r)); b <= Math.min(rows - 1, v + r); b++) {
          for (let a = Math.max(0, Math.ceil(u - r)); a <= Math.min(columns - 1, u + r); a++) {
            const falloff = Math.max(0, 1 - ((a - u) ** 2 + (b - v) ** 2) / (r * r));
            const index = b * columns + a;
            data[index] = Math.max(data[index], 255 * falloff ** 3);
          }
        }
      }
    }
    texture.needsUpdate = true;
  }
  return { texture, bake };
}
const lanternLookup = `
  uniform sampler2D townLanterns;
  float lanternAt(vec2 p) {
    return texture2D(townLanterns, (p + ${border}.) / vec2(${columns * spacing}., ${rows * spacing}.)).r;
  }
`;

export function paintTown(exterior, interior, figures, glass, unlit, land, lamp, stained) {
  const night = {value:0}, clock = {value:0}, focus = {value:new Vector3()}, mask = {value:brushTile()};
  const lanterns = lanternField();
  // An absent custom attribute reads the last generic value at its location.
  // A white fallback vertex colour on a resident must never bend a building.
  for (const material of [exterior, interior, glass, unlit, stained]) {
    if (material) material.defaultAttributeValues = { ...material.defaultAttributeValues, leaf:[0] };
  }
  // Modify the bundled Lambert shader without an extra full-screen pass.
  // Leave text, the picking overlay and the Canvas fallback untouched.
  function wash(shader, breeze = "") {
    shader.uniforms.townMask = mask;
    shader.uniforms.streetFocus = focus;
    shader.uniforms.townClock = clock;
    shader.vertexShader = 'varying vec3 townPoint; uniform float townClock;\n' + attributes + shader.vertexShader.replace(
      '#include <project_vertex>', `
        #include <project_vertex>
        vec4 localPoint = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          localPoint = instanceMatrix * localPoint;
        #endif
        townPoint = (modelMatrix * localPoint).xyz;
        ${varyings}
        ${breeze}
      `);
    shader.fragmentShader = 'varying vec3 townPoint; uniform sampler2D townMask; uniform vec3 streetFocus;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 page = townPoint.xz + vec2(.39,-1.06) * townPoint.y;
        float tint = texture2D(townMask,page/124.).r - .5;
        float wash = texture2D(townMask,page.yx/346.).r - .5;
        diffuseColor.rgb *= vec3(1.) + vec3(.12,.11,.09)*tint + vec3(.15,.12,.07)*wash;
        // Fade only the foreground. Use the same coverage for every layer
        // at a pixel so a crowded shuttle fades as a single silhouette.
        if (streetFocus.z > .5 && townPoint.y > 2.2) {
          vec3 delta = mat3(viewMatrix) * (townPoint - vec3(streetFocus.x, 10., streetFocus.y));
          vec2 falloff = streetFocus.z > 1.5 ? vec2(.036,.045) : vec2(.115,.071);
          float edge = length(delta.xy * falloff);
          if (delta.z > 4. && edge < 1.32) {
            float cover = .065 + .935 * smoothstep(.66,1.32,edge);
            float grain = fract(52.982 * fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
            if (grain > cover) discard;
          }
        }
      `);
  }
  interior.onBeforeCompile = shader => {
    wash(shader);
    shader.uniforms.townNight = night;
    shader.fragmentShader = noise + 'uniform float townNight; varying float leafy, bulk;\n' + shader.fragmentShader
      .replace('#include <lights_lambert_fragment>', indoors + '\n#include <lights_lambert_fragment>')
      .replace('#include <opaque_fragment>', lamplight + '\n#include <opaque_fragment>');
    grade(shader);
  };
  exterior.onBeforeCompile = shader => {
    wash(shader, wind);
    shader.uniforms.townLanterns = {value:lanterns.texture};
    shader.uniforms.townNight = night;
    shader.fragmentShader = lanternLookup + noise + waves + 'uniform float townNight, townClock; varying float leafy, bulk;\n' + shader.fragmentShader.replace(
      '#include <lights_lambert_fragment>', masonry + '\n#include <lights_lambert_fragment>').replace(
      '#include <opaque_fragment>', `
        ${foliage}
        // Reduce indirect light where walls, posts and planting meet the ground.
        float base = (1. - smoothstep(.6, 9., townPoint.y)) * (1. - abs(dot(normal,viewMatrix[1].xyz)));
        outgoingLight -= reflectedLight.indirectDiffuse * (.58 * base);
        // Raised highlights on cool, unpainted tin. Gate by direct light so
        // pails in the shade do not carry a bright reflection of the sun.
        #if NUM_DIR_LIGHTS > 0
          vec3 enamel = diffuseColor.rgb;
          float silver = smoothstep(.12,.32,enamel.b) * smoothstep(.94,1.07,enamel.b/max(.01,enamel.r));
          silver *= 1. - smoothstep(.05,.22,abs(enamel.g-enamel.b));
          if (silver > .01 && bulk < 12. && leafy < .5) {
            float gloss = max(0.,dot(normal,normalize(geometryViewDir+directionalLights[0].direction)));
            float edgeLight = 1. - abs(dot(normal,geometryViewDir));
            outgoingLight += silver * (reflectedLight.directDiffuse * 1.56 * pow(gloss,27.) +
              reflectedLight.indirectDiffuse * edgeLight * edgeLight * vec3(.41,.58,.72));
          }
        #endif
        float spill = lanternAt(townPoint.xz) * (1. - smoothstep(18., 40., townPoint.y));
        outgoingLight += diffuseColor.rgb * vec3(.37,.164,.052) * spill * townNight;
        #include <opaque_fragment>
      `);
    grade(shader);
  };
  glass.onBeforeCompile = unlit.onBeforeCompile = shader => {
    wash(shader);
    shader.uniforms.townNight = night;
    // A little variation between panes, a light falloff toward the sill
    // and a cool sky reflection on the unlit side of a building.
    shader.vertexShader = 'varying vec2 windowLight;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', `
        #include <project_vertex>
        windowLight = vec2(position.y + .5, .5);
        #ifdef USE_INSTANCING
          vec3 centre = (modelMatrix * instanceMatrix[3]).xyz;
          windowLight.y = fract(dot(centre, vec3(.071,.136,.093)));
        #endif
      `);
    shader.fragmentShader = 'varying vec2 windowLight; uniform float townNight;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        float pane = windowLight.y;
        float heightInPane = smoothstep(.0, 1., windowLight.x);
        outgoingLight -= totalEmissiveRadiance * vec3(.17,.24,.29) * (2. - pane - heightInPane);
        float fresnel = pow(1. - clamp(normal.z, 0., 1.), 3.);
        outgoingLight += vec3(.09,.16,.24) * (.45 + fresnel) * (.14 + heightInPane) * (1. - .72*townNight);
        #include <opaque_fragment>
      `);
    grade(shader);
  };
  // Candlelight behind stained glass takes the color of each piece.
  if (stained) stained.onBeforeCompile = shader => {
    wash(shader);
    shader.uniforms.townNight = night;
    shader.fragmentShader = 'uniform float townNight;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        outgoingLight += diffuseColor.rgb * (diffuseColor.rgb * .7 + vec3(.62,.46,.3)) * townNight * 1.15;
        #include <opaque_fragment>
      `);
    grade(shader);
  };
  figures.onBeforeCompile = shader => {
    shader.uniforms.dusk = night;
    shader.fragmentShader = 'uniform float dusk;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        float rim = pow(1. - clamp(dot(normal,geometryViewDir),0.,1.), 3.) * smoothstep(-.55,.72,normal.y-.52*normal.x);
        outgoingLight += rim * mix(vec3(.115,.068,.035),vec3(.084,.134,.19),dusk);
        // Warm reflected pavement light under brows, sleeves and chins.
        float lower = 1. - smoothstep(-.92,.38,dot(normal,viewMatrix[1].xyz));
        outgoingLight += lower * diffuseColor.rgb * vec3(.101,.061,.036) * (1.-dusk);
        #include <opaque_fragment>
      `);
    grade(shader);
  };
  if (land && lamp) dampStreet(land, lamp, night, mask, lanterns.texture, clock);
  return {night, clock, focus, bakeLanterns:lanterns.bake};
}

// A rough reflection follows the view direction on the actual road and
// footway meshes. The same brush mask breaks it into gaps between stones.
function dampStreet(group, source, night, mask, lanterns, clock) {
  const reflectance = {road:1, stone:.37, setts:.65, brick:.28, grass:0, water:0};
  group.traverse(mesh => {
    const strength = reflectance[mesh.userData.finish];
    if (strength === undefined) return;
    // Every finish compiles its own ground cover. Three would otherwise share
    // the first program, because the callback source is the same.
    mesh.material.customProgramCacheKey = () => "ground:" + mesh.userData.finish;
    mesh.material.onBeforeCompile = shader => {
      shader.uniforms.streetLight = {value:source};
      shader.uniforms.streetWetness = {value:strength};
      shader.uniforms.streetNight = night;
      shader.uniforms.townClock = clock;
      shader.uniforms.streetGrain = mask;
      shader.uniforms.townLanterns = {value:lanterns};
      shader.vertexShader = "varying vec2 groundXZ;\n" + shader.vertexShader.replace(
        "#include <project_vertex>", `
          #include <project_vertex>
          groundXZ = (modelMatrix * vec4(transformed, 1.)).xz;
        `);
      shader.fragmentShader = lanternLookup + noise + waves + `
        varying vec2 groundXZ;
        uniform float townClock;
        uniform vec3 streetLight;
        uniform float streetWetness, streetNight;
        uniform sampler2D streetGrain;
      `+shader.fragmentShader.replace("#include <color_fragment>",
        "#include <color_fragment>\n" + turf(mesh.userData.finish)).replace("#include <opaque_fragment>", `
        if (streetNight > 0.) {
          // Let the same pool fall across the kerb and into the verge.
          outgoingLight += diffuseColor.rgb * vec3(.37,.164,.052) * lanternAt(groundXZ) * streetNight;
          if (streetWetness > 0.) {
            vec2 towardEye = normalize(vec2(viewMatrix[0][2],viewMatrix[2][2]));
            vec2 fromLamp = groundXZ - streetLight.xz;
            float along = dot(fromLamp, towardEye);
            float across = dot(fromLamp, vec2(towardEye.y,-towardEye.x));
            float waterFilm = texture2D(streetGrain,groundXZ / vec2(69.,38.)).r - .5;
            float grit = texture2D(streetGrain,groundXZ / vec2(31.,14.)).r - .5;
            float swath = (across + waterFilm * 14. + grit * 8.) / (3.8 + .07 * abs(along));
            float streak = exp(-swath*swath) * smoothstep(-7.,28.,along) * (1.-smoothstep(29.,91.,along));
            float gleam = clamp(.39 + 2.2*waterFilm + 3.6*grit, 0., 1.45);
            // Elongate the light field down the view axis. The road grain
            // breaks the sheen, while the pool on the stones stays in place.
            vec2 reflected = groundXZ - towardEye * (30. + 58.*waterFilm + 23.*grit);
            float lamps = lanternAt(reflected);
            float shine = lamps * lamps * lamps * lamps;
            outgoingLight += streetNight * streetWetness * gleam *
              (vec3(.012,.021,.036) + vec3(.54,.235,.057) * (streak + .33*shine));
          }
        }
        #include <opaque_fragment>
      `);
      grade(shader);
    };
  });
}
