// Self-contained so the hosted Moonrise build can use its bundled Three classes.
export function groundMarkers(scene, { RingGeometry, MeshBasicMaterial, Mesh, Color }) {
  // A brass inlay with a bronze bevel. One shared mesh shape, no extra light
  // or shadow pass. Leave a small break on each side of the resident.
  const segments = 64;
  const ring = new RingGeometry(6.45, 7.15, segments, 4);
  const colors = ring.attributes.position.clone();
  const bands = [0x674329, 0xf4c270, 0xffe4a0, 0xf4c270, 0x674329];
  bands.forEach((hex, row) => {
    const c = new Color(hex);
    for (let i = 0; i <= segments; i++)
      colors.setXYZ(row * (segments + 1) + i, c.r, c.g, c.b);
  });
  ring.setAttribute("color", colors);
  const faces = [];
  for (let i = 0; i < ring.index.count; i += 6) {
    const sector = (i / 6) % (segments / 2);
    if (sector === 0 || sector === segments / 2 - 1) continue;
    for (let j = 0; j < 6; j++) faces.push(ring.index.getX(i + j));
  }
  ring.setIndex(faces);
  ring.rotateX(-Math.PI / 2);
  const material = new MeshBasicMaterial({
    vertexColors: true, transparent: true, opacity: .92, depthTest: true, depthWrite: false,
  });
  // At most one each for Follow, Locate and pointer hover.
  const pool = [];
  return function place(people, state, located, hoveredPerson) {
    let used = 0;
    if (!state.cinematic && (state.followId || located || hoveredPerson)) {
      for (const { p, x, z, floor } of people) {
        if (floor == null || !p.alive ||
            (p.id !== state.followId && p.id !== located && p.id !== hoveredPerson)) continue;
        if (!pool[used]) {
          const mesh = new Mesh(ring, material);
          scene.add(mesh);
          pool.push(mesh);
        }
        const marker = pool[used++];
        marker.position.set(x, floor + .12, z);
        marker.visible = true;
      }
    }
    for (let i = used; i < pool.length; i++) pool[i].visible = false;
  };
}
