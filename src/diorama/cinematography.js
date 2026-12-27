// Replay shots are staged in world units. A real lens gives the people, back
// fence and street different apparent speeds during a pan. The town map keeps
// its own orthographic projection so building picks and street taps stay exact.
import * as T from "../vendor/three.module.min.js";

const ease = x => T.MathUtils.smoothstep(x, 0, 1);
const dolly = {
  // Track the hand that is working. Keep the entire counter in the wide end.
  // start yaw, end yaw, elevation, push in, subject height, offset along z
  taho:            [-.48, -.14, .29,  .21, 12, 1],
  tindahan:        [ .36,  .13, .185, .15, 14, 2],
  ihaw:            [-.44, -.12, .375, .27, 12.45, 2],
  sipa:            [ .28, -.19, .235, .06, 12, 0],
  "tumbang-preso": [-.28,  .09, .276, .09, 10, 0],
};
export function directShot(shot, view, elapsed) {
  const t = ease(elapsed / shot.duration);
  let { x, z, span, y, yaw, pitch } = view;
  const move = dolly[shot.id];
  if (move) {
    const [start, end, elevation, push, eye, forward] = move;
    yaw = start + t * (end - start);
    pitch = elevation + .032 * (1 - t);
    if (shot.id === "ihaw") pitch += .16 * t;
    span *= 1 - push * t;
    y = eye;
    z += forward;
  } else if (shot.id === "dunk") {
    const push = ease((elapsed - .18) / 2.9);
    const talk = ease((elapsed - 5.68) / 1.08);
    const rim = ease((elapsed - 2.17) / 1.97) * (1 - ease((elapsed - 4.68) / 1.55));
    yaw += .11 * push - .22 * talk - .395 * rim;
    pitch += .184 * rim - .073 * (1 - talk);
    z += 4 * talk;
    span -= 7 * (1 - push) + 3 * talk;
  }
  const distance = view.distance ?? Math.max(54, span * (shot.id === "grief" ? 2.3 : 1.52));
  return { ...view, x, z, y, yaw, pitch, span, distance };
}

export function stageLens(camera, view, width, height, scale) {
  const distance = view.distance;
  camera.aspect = width / height;
  camera.fov = 2 * Math.atan(height / (2 * scale * distance)) * 180 / Math.PI;
  camera.near = Math.max(1, distance - (view.reach ?? Math.max(33, view.span * .49)));
  camera.far = distance + (view.depth ?? 490);
  camera.updateProjectionMatrix();
}

// A tight light frustum can resolve the space between a raised shoe and
// pavement. Only the isolated replay renderer refreshes its shadows per pose.
export function stageShadows(sun, view, actors, paint) {
  const radius = Math.max(62, view.span * .94);
  const shadow = sun.shadow;
  const offset = sun.position.clone().sub(sun.target.position);
  sun.target.position.set(view.x, 0, view.z);
  sun.position.copy(offset.add(sun.target.position));
  Object.assign(shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius });
  shadow.camera.updateProjectionMatrix();
  shadow.bias = -.000017;
  shadow.normalBias = .085;
  for (const child of actors.children) child.castShadow = child.material === paint;
}

// One depth resolve for the film only. Use view-space distances so focus stays
// on the same hands and faces at different aspect ratios and display densities.
export function makeLensPass(renderer) {
  if (!renderer.setRenderTarget || renderer.capabilities.maxSamples < 2) return null;
  const target = new T.WebGLRenderTarget(1, 1, {
    samples: Math.min(4, renderer.capabilities.maxSamples),
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  });
  const uniforms = {
    frameImage: { value: target.texture }, depthImage: { value: target.depthTexture },
    optical: { value: new T.Vector4() }, texel: { value: new T.Vector2() },
  };
  const surface = new T.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: `
      varying vec2 filmUV;
      void main() {
        filmUV = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader: `
      uniform sampler2D frameImage, depthImage;
      uniform vec4 optical;
      uniform vec2 texel;
      varying vec2 filmUV;
      float lensDepth(vec2 p) {
        float d = texture2D(depthImage, p).x;
        return optical.x * optical.y / (optical.y - d * (optical.y - optical.x));
      }
      void main() {
        float z = lensDepth(filmUV);
        float miss = abs(z - optical.z) / optical.w;
        vec3 centre = texture2D(frameImage, filmUV).rgb;
        float blur = smoothstep(.13, .66, miss);
        vec3 total = centre;
        float weight = 1.;
        vec2 ray = vec2(1., 0.);
        float occlusion = 0.;
        for (int i=0; i<12; ++i) {
          ray = mat2(-.73737, .67549, -.67549, -.73737) * ray;
          float ring = sqrt((float(i) + .5) / 12.);
          vec2 shift = texel * ray * ring * 7.;
          float dz = z - lensDepth(filmUV + shift);
          occlusion += smoothstep(.12, .7, dz) * (1. - smoothstep(1., 4.8, dz));
          if (blur > .01) {
            // Reject foreground samples at silhouette boundaries.
            float w = 1. - smoothstep(1., 6., dz);
            total += texture2D(frameImage, filmUV + shift).rgb * w;
            weight += w;
          }
        }
        vec3 light = mix(centre, total / weight, blur);
        vec2 edge = filmUV - .5;
        light *= (1. - .22 * dot(edge, edge)) * (1. - .029 * occlusion);
        gl_FragColor = vec4(light, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const screen = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), surface);
  quad.frustumCulled = false;
  screen.add(quad);
  return (world, lens, view, width, height) => {
    target.setSize(width, height);
    uniforms.optical.value.set(lens.near, lens.far, view.distance, view.span);
    uniforms.texel.value.set(1 / width, 1 / height).multiplyScalar(Math.min(1.35, width / 1220));
    renderer.setRenderTarget(target);
    try { renderer.render(world, lens); }
    finally { renderer.setRenderTarget(null); }
    renderer.render(screen, camera);
  };
}
