// Surface realism shared by every outdoor material. All of it is worked out
// in the existing Lambert shaders from world position, so a new lot, a
// repainted home or an imported town weathers without extra textures.
//
// One world unit is roughly nine centimetres.

export const noise = `
  float grit(vec2 p) {
    p = fract(p * vec2(.1031,.1130));
    p += dot(p, p.yx + 33.33);
    return fract((p.x + p.y) * p.x * 7.13 + p.y * 3.71);
  }
  float mottle(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3. - 2.*f);
    return mix(mix(grit(i), grit(i+vec2(1,0)), f.x), mix(grit(i+vec2(0,1)), grit(i+vec2(1,1)), f.x), f.y);
  }
  float mottle3(vec3 p) {
    float z = floor(p.z), f = p.z - z;
    f = f*f*(3. - 2.*f);
    return mix(mottle(p.xy + z*37.17), mottle(p.xy + (z+1.)*37.17), f);
  }
`;

export const attributes = "attribute float leaf; varying float leafy, bulk;\n";

// Gusts cross the town from the west. Only the drawn position moves: the leaf
// pattern stays fixed to the crown instead of swimming through it.
export const wind = `
  if (leaf > .5) {
    vec3 stem = townPoint;
    #ifdef USE_INSTANCING
      stem = (modelMatrix * instanceMatrix[3]).xyz;
    #endif
    float gust = .55 + .45 * sin(townClock * .43 - stem.x * .0065 + stem.z * .003);
    float bend = sin(townClock * 1.35 - stem.x * .02 + stem.z * .013) * .6 + sin(townClock * 2.9 + stem.x * .11 + stem.z * .07) * .28;
    float high = clamp(townPoint.y / 34., 0., 1.4);
    vec3 sway = vec3(1., -.12, .45) * bend * gust * high * .95;
    sway += normal * sin(townClock * 5.1 + dot(townPoint, vec3(.9,.7,1.1))) * gust * .16;
    mvPosition.xyz += mat3(viewMatrix) * sway;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

// Crossing ripples, a darker channel and broken sun glints.
export const waves = `
  vec3 waterTone(vec3 base, vec2 p, float clock, float night) {
    float swell = mottle(p * vec2(.05,.075) + vec2(clock * .05, -clock * .035));
    float a = mottle(p * vec2(.24,.5) + vec2(clock * .34, clock * .16));
    float b = mottle(p * vec2(.41,.33) + vec2(-clock * .22, clock * .29) + 7.);
    float crest = a * b;
    vec3 tone = base * (.68 + .3 * swell + .62 * crest);
    tone = mix(tone, tone * vec3(.72,.95,.98) + vec3(.03,.075,.085), smoothstep(.3, .75, swell) * .5);
    float glint = smoothstep(.47, .66, crest) * smoothstep(.55, .82, mottle(p * vec2(1.3, 2.6) + vec2(clock * .8, -clock * .5)));
    // The reflected sky breaks into horizontal strips along the wavelets.
    vec2 bank = vec2(viewMatrix[0].x,viewMatrix[2].x);
    vec2 ripple = vec2(dot(p,bank), dot(p,vec2(-bank.y,bank.x)));
    float slope = mottle(ripple * vec2(.19,1.17) + vec2(a, b + clock * .31));
    float sky = smoothstep(.39,.89, slope) * (.52 + .48 * swell);
    tone = mix(tone, vec3(.29,.49,.61), sky * mix(.29,.028,night));
    return tone + glint * mix(vec3(.3,.32,.28), vec3(.05,.08,.13), night);
  }
`;

// Bulk is the second longest side of a part. It tells a wall or a roof
// plane from trim, furniture and street hardware sharing the same colour.
export const varyings = `
  leafy = leaf;
  bulk = 0.;
  #ifdef USE_INSTANCING
    vec3 span = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    bulk = span.x + span.y + span.z - max(span.x,max(span.y,span.z)) - min(span.x,min(span.y,span.z));
  #endif
`;

export const masonry = `
  {
    vec3 face = normalize(cross(dFdx(townPoint), dFdy(townPoint)));
    float reach = max(length(dFdx(townPoint)), length(dFdy(townPoint)));
    float fine = 1. - smoothstep(.35, 1.1, reach);
    float middling = 1. - smoothstep(1.2, 3.4, reach);
    vec3 base = diffuseColor.rgb;
    float slab = smoothstep(11., 15., bulk) * (1. - step(.5, leafy));
    float green = step(base.r * 1.12, base.g) * step(base.b * 1.55, base.g);
    slab *= 1. - green;
    float wall = 1. - smoothstep(.12, .3, abs(face.y));
    float u = abs(face.x) > abs(face.z) ? townPoint.z : townPoint.x;
    float y = townPoint.y;

    float pool = step(.9, abs(face.y)) * step(townPoint.y, 1.2) * step(.12, townPoint.y) * step(leafy, .5)
      * step(base.r * 2.1, base.g) * step(base.r * 2.1, base.b) * step(base.b * .72, base.g);
    if (pool > .5 && (bulk < 1.01 || bulk > 17. && townPoint.y > .6 && townPoint.y < 1.)) {
      diffuseColor.rgb = waterTone(base, townPoint.xz, townClock, townNight);
    } else if (bulk > 4. && face.y > .9 && y > .45 && y < 1.65 && leafy < .5) {
      // The same patch of worn ground continues across painted boundaries.
      // Attenuate the finest grain before it starts to shimmer on a pan.
      vec2 p = townPoint.xz;
      float damp = mottle(p * vec2(.046,.059));
      float aggregate = mottle(p * .42) - .5;
      float detail = 1. - smoothstep(.065,.27,reach);
      float fleck = detail * (mottle(p * vec2(5.4,6.5)) - .5);
      vec3 concrete = base * (.99 + .21 * aggregate + .42 * fleck);
      concrete *= 1. - .18 * smoothstep(.49,.88,damp);
      float chip = smoothstep(.32,.61, aggregate + .55 * fleck);
      concrete = mix(concrete, vec3(.32,.268,.22), chip * .47 * fine);
      vec3 grass = base * (.83 + .28 * damp + .56 * aggregate + .32 * fleck);
      grass *= mix(vec3(.73,.91,.93),vec3(1.14,.98,.79),damp);
      diffuseColor.rgb = mix(base,mix(concrete,grass,green),middling);
    } else if (slab > .01 && wall > .01) {
      float fired = smoothstep(2.1, 2.7, base.r / max(base.g,.001)) * (1. - smoothstep(6.4, 8., base.r / max(base.g,.001)));
      // Running bond. Each brick is fired a slightly different colour.
      vec2 bond = vec2(u / 4.4, y / 1.55);
      bond.x += .5 * mod(floor(bond.y), 2.);
      vec2 cell = floor(bond), at = fract(bond);
      float joint = max(smoothstep(.05,.0,min(at.x,1.-at.x)), smoothstep(.13,.02,min(at.y,1.-at.y)));
      float batch = grit(cell + 7.);
      vec3 brick = base * (.72 + .5 * batch);
      brick = mix(brick, base * vec3(.62,.55,.6), step(.9, batch));
      brick = mix(brick, vec3(.36,.32,.27), joint * .62);
      vec3 render = base * (.95 + .1 * mottle(vec2(u,y) * 2.7));
      render *= 1. - .1 * smoothstep(.56,.8,mottle(vec2(u,y) * .13 + 9.));
      vec3 skin = mix(render, brick, fired);
      vec3 distant = base * (1. - .08 * fired) * (.96 + .08 * mottle(vec2(u,y) * .3));
      skin = mix(distant, skin, fine);
      // Rain draws dirt down from sills and eaves. Splashback marks the plinth.
      float run = mottle(vec2(u * .85, y * .05)) * mottle(vec2(u * .21 + 4., y * .02));
      skin *= 1. - .2 * smoothstep(.34, .7, run) * middling;
      float tide = 5.5 + 5. * mottle(vec2(u * .22, 3.));
      skin = mix(skin * vec3(.6,.57,.5), skin, smoothstep(1., tide, y));
      diffuseColor.rgb = mix(base, skin, slab * wall);
    } else if (slab > .01 && y > 14.) {
      float flatRoof = smoothstep(.93, .985, abs(face.y));
      // Slates and clay tiles, laid across the fall of the roof.
      float along = abs(face.x) > abs(face.z) ? townPoint.z : townPoint.x;
      float down = y / max(.3, sqrt(1. - face.y*face.y));
      vec2 lay = vec2(along / 3.6, down / 3.1);
      lay.x += .5 * mod(floor(lay.y), 2.);
      vec2 at = fract(lay);
      float tile = grit(floor(lay));
      float lap = smoothstep(.2, 0., at.y) * .42 + smoothstep(.07, 0., min(at.x,1.-at.x)) * .28;
      vec3 pitched = base * (.76 + .46 * tile) * (1. - lap);
      pitched = mix(base * (.92 + .14 * mottle(townPoint.xz * .2)), pitched, fine);
      float moss = smoothstep(.6, .82, mottle(townPoint.xz * .085 + 3.) * .7 + .3 * mottle(townPoint.xz * .6));
      pitched = mix(pitched, pitched * .55 + vec3(.05,.062,.03), moss * .6);
      vec3 felt = base * (.88 + .2 * mottle(townPoint.xz * .9));
      felt *= 1. - .3 * smoothstep(.55,.72,mottle(townPoint.xz * .06 + 1.));
      diffuseColor.rgb = mix(base, mix(pitched, felt, flatRoof), slab);
    }
  }
`;

// Break a smooth crown into leaf clusters: gaps thin the outline, and the
// clusters catch or lose light. Hedges and shrubs qualify by their colour.
export const foliage = `
  {
    vec3 tone = diffuseColor.rgb;
    float shrub = (1. - step(10., bulk)) * step(1.65, townPoint.y);
    float plant = max(step(.5, leafy), shrub * step(tone.r * 1.12, tone.g) * step(tone.b * 1.55, tone.g));
    if (plant > .5) {
      float reach = max(length(dFdx(townPoint)), length(dFdy(townPoint)));
      float near = 1. - smoothstep(.5, 1.5, reach);
      float sprig = mottle3(townPoint * 1.25 + 11.);
      float clump = mottle3(townPoint * .42);
      float leaves = mix(clump, sprig * .62 + clump * .38, near);
      float facing = abs(normal.z);
      if (leaves < mix(.36, .54, near) - facing * 1.05) discard;
      float depth = smoothstep(.2, .74, leaves);
      outgoingLight *= .5 + .84 * depth;
      float stand = mottle(townPoint.xz * .021);
      outgoingLight *= mix(vec3(.62,.7,.56), vec3(.78,.77,.56), stand);
      // Leaves turn over in a gust and flash their paler side.
      outgoingLight *= 1. + .13 * sin(townClock * 2.6 + sprig * 19. - townPoint.x * .05) * near;
      // A little sun comes through the thin outer leaves.
      outgoingLight += tone * vec3(.12,.13,.02) * (1. - facing) * depth;
    }
  }
`;

export function turf(finish) {
  if (finish === "grass") return `
    float reach = max(length(dFdx(groundXZ)), length(dFdy(groundXZ)));
    float near = 1. - smoothstep(.4, 1.7, reach);
    float field = mottle(groundXZ * .0105) * .6 + mottle(groundXZ * .037) * .4;
    float tuft = mottle(groundXZ * .55) * .5 + mottle(groundXZ * vec2(2.1,1.5)) * .5;
    vec3 lawn = diffuseColor.rgb * mix(vec3(.72,.8,.6), vec3(1.02,.93,.66), smoothstep(.3,.7,field));
    lawn *= 1. + (tuft - .5) * mix(.12, .62, near);
    // Trodden, sun-baked spots where the turf has given out.
    float bare = smoothstep(.66, .8, mottle(groundXZ * .026 + 40.) * .72 + tuft * .28);
    lawn = mix(lawn, vec3(.25,.185,.108) * (.75 + .5 * tuft), bare * .7);
    diffuseColor.rgb = lawn;
  `;
  if (finish === "road" || finish === "setts") return `
    float bed = mottle(groundXZ * .013) * .6 + mottle(groundXZ * .05) * .4;
    diffuseColor.rgb *= .92 + .16 * bed;
    float oil = smoothstep(.72, .86, mottle(groundXZ * .11 + 17.));
    diffuseColor.rgb *= 1. - .3 * oil;
    float pitchGrain = texture2D(streetGrain, groundXZ / vec2(46.,37.)).r - .5;
    diffuseColor.rgb *= 1. + .39 * pitchGrain;
  `;
  if (finish === "water") return "diffuseColor.rgb = waterTone(diffuseColor.rgb, groundXZ, townClock, streetNight);";
  if (finish === "stone") return `
    float soot = mottle(groundXZ * .045) * .55 + mottle(groundXZ * .21) * .45;
    diffuseColor.rgb *= .8 + .32 * soot;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3,.59,.11))), .3);
  `;
  return "";
}

// A soft film response. It eases saturated paint toward its luminance, keeps
// highlights from clipping and leaves the shadows a touch cooler.
export function grade(shader) {
  shader.fragmentShader = shader.fragmentShader.replace("#include <colorspace_fragment>", `
    {
      vec3 c = max(gl_FragColor.rgb, 0.);
      float l = dot(c, vec3(.2126,.7152,.0722));
      c = mix(vec3(l), c, .82);
      c *= mix(vec3(.93,.98,1.07), vec3(1.02,1.,.965), smoothstep(.02, .4, l));
      c *= .88;
      c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
      gl_FragColor.rgb = clamp(c, 0., 1.);
    }
    #include <colorspace_fragment>
  `);
}

// Rooms wear differently: planks and grout underfoot, grain in the timber,
// weave in the cloth, and lamplight after dark.
export const indoors = `
  {
    vec3 face = normalize(cross(dFdx(townPoint), dFdy(townPoint)));
    float reach = max(length(dFdx(townPoint)), length(dFdy(townPoint)));
    float fine = 1. - smoothstep(.22, .8, reach);
    vec3 base = diffuseColor.rgb;
    float level = step(.8, abs(face.y));
    float u = abs(face.x) > .7 ? townPoint.z : townPoint.x;
    float v = level > .5 ? townPoint.z : townPoint.y;
    float rg = base.r / max(base.g, .001), gb = base.g / max(base.b, .001);
    float timber = step(1.3, rg) * step(rg, 3.4) * step(1.5, gb) * step(gb, 4.4);

    if (level > .5 && townPoint.y < 1.62 && bulk > 6. && bulk < 10.) {
      // Boards are cut narrower than the subfloor and butt at random lengths.
      float row = floor(townPoint.z / 2.95);
      float run = townPoint.x / 21. + grit(vec2(row, 3.)) * 7.;
      vec2 at = vec2(fract(run) * 21., fract(townPoint.z / 2.95) * 2.95);
      float board = grit(vec2(floor(run), row));
      float grain = mottle(vec2(townPoint.x * .16 + board * 31., townPoint.z * 3.1));
      float rings = .5 + .5 * sin(townPoint.z * 5.2 + 5. * mottle(vec2(townPoint.x * .09 + board * 17., townPoint.z * .5)));
      vec3 oak = base * mix(vec3(.58,.42,.28), vec3(.76,.6,.42), board);
      oak *= 1. + ((grain - .5) * .34 + (rings - .5) * .13) * fine;
      float seam = min(min(at.y, 2.95 - at.y), min(at.x, 21. - at.x) * 1.4);
      oak *= 1. - .5 * (1. - smoothstep(.04, .2, seam)) * mix(.4, 1., fine);
      diffuseColor.rgb = oak;
    } else if (level > .5 && townPoint.y < 1.62 && bulk >= 10. && bulk < 40.) {
      // Glazed tiles with worn grout. Four to each laid slab.
      vec2 lay = townPoint.xz / 9.6;
      vec2 at = abs(fract(lay) - .5) * 9.6;
      float glaze = grit(floor(lay));
      vec3 tile = base * (.86 + .13 * glaze) * (.95 + .1 * mottle(townPoint.xz * .35 + glaze * 9.));
      float grout = smoothstep(4.5, 4.68, max(at.x, at.y));
      tile = mix(tile, vec3(.33,.31,.27), grout * .62 * mix(.45, 1., fine));
      tile *= 1. - .14 * smoothstep(.55, .8, mottle(townPoint.xz * .05 + 5.));
      diffuseColor.rgb = tile;
    } else if (timber > .5) {
      float grain = mottle(vec2(u * .2 + floor(townPoint.y) * .3, v * 3.4));
      float rings = .5 + .5 * sin(v * 6. + 6. * mottle(vec2(u * .11, v * .6)));
      diffuseColor.rgb *= vec3(.86,.8,.74) * (1. + ((grain - .5) * .42 + (rings - .5) * .14) * fine);
    } else {
      // Paint rolled on plaster, or threads crossing in upholstery and rugs.
      float wall = step(20., bulk) * (1. - level);
      float thread = (mottle(vec2(u * 4.6, v * 1.1)) + mottle(vec2(u * 1.1, v * 4.6)) - 1.) * .2;
      float roller = (mottle(vec2(u, v) * 2.2) - .5) * .07 + (mottle(vec2(u, v) * .16) - .5) * .09;
      float cloth = step(.07, max(base.r,max(base.g,base.b)) - min(base.r,min(base.g,base.b)));
      cloth *= 1. - smoothstep(.55, .72, dot(base, vec3(.3,.59,.11)));
      diffuseColor.rgb *= 1. + mix(thread * cloth * fine, roller, wall);
      if (wall > .5) diffuseColor.rgb *= .86 + .14 * smoothstep(1., 13., townPoint.y);
    }
  }
`;

// Ground every leg and skirting, then let the lamps take over from the sun.
export const lamplight = `
  float foot = (1. - smoothstep(1.4, 7., townPoint.y)) * (1. - abs(dot(normal, viewMatrix[1].xyz)));
  outgoingLight -= reflectedLight.indirectDiffuse * (.52 * foot);
  outgoingLight = mix(outgoingLight, outgoingLight * vec3(1.1,.92,.78) +
    diffuseColor.rgb * vec3(.4,.27,.145) * (1. - .22 * foot), townNight);
`;
