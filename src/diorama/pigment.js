import { CanvasTexture, RepeatWrapping, Vector3 } from "../vendor/three.module.min.js";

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

export function paintTown(exterior, interior, figures, glass, unlit) {
  const night = {value:0}, focus = {value:new Vector3()}, mask = {value:brushTile()};
  // Modify the bundled Lambert shader without an extra full-screen pass.
  // Leave glass, text, the picking overlay and the Canvas fallback untouched.
  function wash(shader) {
    shader.uniforms.townMask = mask;
    shader.uniforms.streetFocus = focus;
    shader.vertexShader = 'varying vec3 townPoint;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', `
        #include <project_vertex>
        vec4 localPoint = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          localPoint = instanceMatrix * localPoint;
        #endif
        townPoint = (modelMatrix * localPoint).xyz;
      `);
    shader.fragmentShader = 'varying vec3 townPoint; uniform sampler2D townMask; uniform vec3 streetFocus;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 page = townPoint.xz + vec2(.39,-1.06) * townPoint.y;
        float tint = texture2D(townMask,page/124.).r - .5;
        float wash = texture2D(townMask,page.yx/346.).r - .5;
        diffuseColor.rgb *= vec3(1.) + vec3(.48,.40,.32)*tint + vec3(.39,.24,.09)*wash;
        // Fade only the foreground. Use the same coverage for every layer
        // at a pixel so a crowded shuttle fades as a single silhouette.
        if (streetFocus.z > .5 && townPoint.y > 2.2) {
          vec3 delta = mat3(viewMatrix) * (townPoint - vec3(streetFocus.x, 10., streetFocus.y));
          float edge = length(delta.xy * vec2(.115,.071));
          if (delta.z > 4. && edge < 1.32) {
            float cover = .065 + .935 * smoothstep(.66,1.32,edge);
            float grain = fract(52.982 * fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
            if (grain > cover) discard;
          }
        }
      `);
  }
  exterior.onBeforeCompile = interior.onBeforeCompile = glass.onBeforeCompile = unlit.onBeforeCompile = wash;
  figures.onBeforeCompile = shader => {
    shader.uniforms.dusk = night;
    shader.fragmentShader = 'uniform float dusk;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        float rim = pow(1. - max(0.,normal.z), 3.) * smoothstep(-.55,.72,normal.y-.52*normal.x);
        outgoingLight += rim * mix(vec3(.24,.16,.075),vec3(.12,.19,.29),dusk);
        #include <opaque_fragment>
      `);
  };
  return {night, focus};
}
