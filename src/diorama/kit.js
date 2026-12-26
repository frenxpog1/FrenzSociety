import { yaw, pitch } from "./projection.js";
import * as T from "../vendor/three.module.min.js";

// One reusable unit mesh per shape. Dimensions, orientation and paint are
// instance attributes. Neither scenery nor moving parts need a scene node apiece.
const geometries = new Map();
function geometry(key) {
  // Authored shared meshes participate in the same instance pools as primitives.
  if (key.isBufferGeometry) return key;
  if (!geometries.has(key)) {
    let shape;
    if (key === "ball") shape = new T.IcosahedronGeometry(1, 1);
    else if (key === "gable") {
      const tri = new T.Shape();
      tri.moveTo(-0.5, 0);
      tri.lineTo(0.5, 0);
      tri.lineTo(0, 1);
      tri.closePath();
      shape = new T.ExtrudeGeometry(tri, { depth: 1, bevelEnabled: false });
      shape.translate(0, 0, -0.5).rotateY(Math.PI / 2);
    } else if (key.startsWith("cyl")) {
      const [, top, bottom, sides] = key.split("/");
      shape = new T.CylinderGeometry(+top, +bottom, 1, +sides);
    } else if (key === "halo") shape = new T.PlaneGeometry();
    else if (key === "flat") shape = new T.PlaneGeometry().rotateX(-Math.PI / 2);
    else shape = new T.BoxGeometry();
    geometries.set(key, shape);
  }
  return geometries.get(key);
}
export function glowTexture() {
  const el = document.createElement("canvas");
  el.width = el.height = 64;
  const ctx = el.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.5, "#ffffff88");
  g.addColorStop(1, "#ffffff00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(el);
}
export function palette() {
  const radial = glowTexture();
  return {
    paint: new T.MeshLambertMaterial(),
    glass: new T.MeshLambertMaterial({ emissive: "#ffbd73", emissiveIntensity: 0 }),
    lamp: new T.MeshLambertMaterial({ emissive: "#ffc36d", emissiveIntensity: 0 }),
    unlit: new T.MeshLambertMaterial(),
    shade: new T.MeshBasicMaterial({ map: radial, transparent: true, opacity: 0.42, depthWrite: false }),
    light: new T.MeshBasicMaterial({
      map: radial,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  };
}
const token = new T.Object3D(),
  color = new T.Color(),
  dy = new T.Vector3(0, 1, 0);
const direction = new T.Vector3(),
  local = new T.Matrix4();
export function makeKit(materials, dynamic = false) {
  const group = new T.Group(),
    pools = new Map();
  const origin = new T.Object3D();
  const parents = [];
  let depth = 0;
  let useOrigin = false;
  function put(kind, shape, paint) {
    // Large tree populations are grouped by district for camera culling.
    const region =
      !dynamic && (shape === "ball" || shape.userData?.foliage) && (Math.abs(token.position.x) > 160 || Math.abs(token.position.z) > 160)
        ? Math.floor(token.position.x / 520) + "," + Math.floor(token.position.z / 520)
        : "";
    const key = kind + ":" + (shape.isBufferGeometry ? shape.id : shape) + ":" + region;
    let pool = pools.get(key);
    if (!pool) {
      pool = { n: 0, shape, kind, matrices: [], colors: [] };
      pools.set(key, pool);
    }
    token.updateMatrix();
    const matrix = useOrigin ? local.multiplyMatrices(origin.matrix, token.matrix) : token.matrix;
    const i = pool.n++;
    matrix.toArray(pool.matrices, i * 16);
    color.set(paint).toArray(pool.colors, i * 3);
  }
  function part(kind, shape, x, y, z, w, h, d, paint, ry = 0, rx = 0, rz = 0) {
    token.position.set(x, y, z);
    token.scale.set(w, h, d);
    token.rotation.set(rx, ry, rz, "YXZ");
    put(kind, shape, paint);
  }
  function box(x, y, z, w, h, d, paint, ry, rx, rz) {
    part("paint", "box", x, y, z, w, h, d, paint, ry, rx, rz);
  }
  function cylinder(x, y, z, rt, rb, h, paint, n = 12, ry, rx, rz) {
    const r = Math.max(rt, rb);
    if (!r) return;
    const key = "cyl/" + (rt / r).toFixed(2) + "/" + (rb / r).toFixed(2) + "/" + n;
    part("paint", key, x, y, z, r, h, r, paint, ry, rx, rz);
  }
  function beam(x1, y1, z1, x2, y2, z2, thickness, paint) {
    direction.set(x2 - x1, y2 - y1, z2 - z1);
    token.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    token.scale.set(thickness, direction.length(), thickness);
    token.quaternion.setFromUnitVectors(dy, direction.normalize());
    put("paint", "box", paint);
  }
  function sign(x, y, z, w, h, text, bg, fg, ry = 0, enamel = false) {
    const canvas = document.createElement("canvas");
    canvas.width = 384;
    canvas.height = Math.max(48, Math.round((384 * h) / w));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = fg;
    if (enamel) {
      ctx.strokeStyle = "#cda668";
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
    }
    ctx.font = "bold " + Math.round(canvas.height * 0.68) +
      (enamel ? "px Georgia, serif" : "px system-ui, sans-serif");
    ctx.fillText(text, 192, canvas.height * 0.48, 344);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const face = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    );
    face.position.set(x, y, z);
    face.rotation.y = ry;
    face.userData.sign = true;
    group.add(face);
  }
  return {
    group,
    box,
    cylinder,
    beam,
    sign,
    // Push a joint relative to the current frame. Reuse the tiny matrix stack
    // so a crowd creates no per-bone Object3Ds, materials or GPU resources.
    joint(x, y, z, twist = 0, tilt = 0, roll = 0, w = 1, h = 1, d = 1) {
      (parents[depth++] ??= new T.Matrix4()).copy(origin.matrix);
      token.position.set(x, y, z);
      token.scale.set(w, h, d);
      token.rotation.set(tilt, twist, roll, "YXZ");
      token.updateMatrix();
      origin.matrix.multiply(token.matrix);
    },
    endJoint() {
      origin.matrix.copy(parents[--depth]);
    },
    model(shape, x, y, z, w, h, d, paint, ry, rx, rz) {
      part("paint", shape, x, y, z, w, h, d, paint, ry, rx, rz);
    },
    // Profiles run from 0 at the upper joint to -1 at the lower joint.
    limb(shape, from, to, width, paint) {
      direction.set(from[0] - to[0], from[1] - to[1], from[2] - to[2]);
      token.position.fromArray(from);
      token.scale.set(width, direction.length(), width);
      token.quaternion.setFromUnitVectors(dy, direction.normalize());
      put("paint", shape, paint);
    },
    start() {
      useOrigin = false;
      for (const p of pools.values()) p.n = 0;
    },
    at(x, y, z, angle = 0, scale = 1, tilt = 0) {
      useOrigin = true;
      origin.position.set(x, y, z);
      origin.rotation.set(tilt, angle, 0, "YXZ");
      origin.scale.setScalar(scale);
      origin.updateMatrix();
    },
    resetOrigin() {
      useOrigin = false;
    },
    gable(x, y, z, w, rise, d, paint, ry) {
      part("paint", "gable", x, y, z, w, rise, d, paint, ry);
    },
    ball(x, y, z, a, b, c, paint) {
      part("paint", "ball", x, y, z, a, b, c, paint);
    },
    glass(x, y, z, w, h, d, paint, ry) {
      const lamp = !dynamic && paint === "#fff0ba" && y > 12;
      part(lamp && materials.lamp ? "lamp" : "glass", "box", x, y, z, w, h, d, paint, ry);
      if (lamp) {
        // Door sconces spill onto the steps. Lanterns cast a small warm spot
        // over the curb, leaving the road in cool shadow.
        const porch = y < 24;
        part("light", "flat", x, porch ? 3.7 : 1.35, z + (porch ? 10 : 0),
          porch ? 34 : 61, 1, porch ? 40 : 57, "#ffb368");
        part("light", "halo", x, y, z, 14, 14, 1, "#ffbb75", yaw, -pitch);
      }
    },
    poolOfLight(x, z, w, d) {
      part("light", "flat", x, 1.62, z, w, 1, d, "#ffc575");
    },
    shade(x, z, a, b, opacity = 0.25, height = 0.12) {
      const shade = 0.37 * Math.max(0, 1 - opacity / 0.42);
      part(
        "shade",
        "flat",
        x,
        height,
        z,
        2 * a,
        1,
        2 * b,
        color.setRGB(0.02 + shade, 0.04 + shade, 0.02 + shade),
      );
    },
    finish() {
      for (const p of pools.values()) {
        if (!p.mesh || p.mesh.instanceMatrix.count < p.n) {
          if (p.mesh) {
            group.remove(p.mesh);
            p.mesh.dispose();
          }
          const count = dynamic ? Math.max(32, Math.ceil(p.n * 1.5)) : p.n;
          const mesh = new T.InstancedMesh(geometry(p.shape), materials[p.kind], count);
          mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(count * 3), 3);
          if (dynamic) {
            mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
            mesh.instanceColor.setUsage(T.DynamicDrawUsage);
            mesh.frustumCulled = false;
          }
          mesh.castShadow = !dynamic && p.kind === "paint";
          mesh.receiveShadow = p.kind === "paint" || p.kind === "glass";
          p.mesh = mesh;
          group.add(mesh);
        }
        const m = p.mesh;
        m.count = p.n;
        m.instanceMatrix.array.set(p.matrices);
        m.instanceColor.array.set(p.colors);
        m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
      }
      return group;
    },
  };
}
export function release(group) {
  group.removeFromParent();
  group.traverse((obj) => {
    if (obj.isInstancedMesh) obj.dispose();
    if (obj.userData.sign || obj.userData.surface) {
      obj.geometry.dispose();
      obj.material.map?.dispose();
      obj.material.dispose();
    }
  });
}
