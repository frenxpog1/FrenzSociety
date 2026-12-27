// Shared with the embedded practice build. Keep this function self-contained.
// This is a temporary camera composition, never a simulation or save change.
export function journalFrame(camera, drawer) {
  let held;
  let edge;

  // The sheet covers the bottom of the map. A drag starting beyond the
  // ordinary limit must be able to pan back gradually, without snapping.
  function lowerLimit(normal) {
    if (edge == null) return normal;
    if (camera.y >= normal || camera.zoom !== edge.zoom) {
      edge = null;
      return normal;
    }
    return Math.min(normal, edge.y);
  }
  let opened = false;

  function untouched() {
    return held && held.x === camera.x && held.y === camera.y && held.zoom === camera.zoom;
  }

  function restore() {
    if (untouched()) {
      camera.y = held.original;
      edge = null;
    }
    held = null;
  }

  function resize() {
    restore();
    opened = false;
  }

  function draw(state, focused, width, height, scale, project, worldWidth, worldHeight) {
    if (drawer.hidden || drawer.dataset.open !== 'journal') {
      if (opened) resize();
      return;
    }
    // Compose once, even if the speaker, line length, tab or chat changes.
    // A pan or zoom owns the new view, including when the drawer closes.
    if (opened) {
      if (!untouched()) held = null;
      return;
    }
    opened = true;
    const chat = state.activeChat;
    if (!focused || !chat || state.followId || state.cinematic || state.buildMode ||
        width > 700 || (width > 540 && height <= 540)) return;
    const pair = [chat.personId, chat.otherId].map(id => {
      const m = state.motion[id];
      return m && project(m.x * worldWidth / 100, m.y * worldHeight / 100);
    });
    if (pair.some(p => !p || p.x < 0 || p.x > width || p.y < 0 || p.y > height)) return;

    const top = drawer.getBoundingClientRect().top;
    const front = Math.max(pair[0].y, pair[1].y);
    const back = Math.min(pair[0].y, pair[1].y);
    if (front <= top - 14) return;
    // Reserve room for the clock, a three-line bubble and the taller silhouette.
    const minShift = 76 + 90 + 36 * scale - back;
    const maxShift = top - 14 - front;
    if (minShift > maxShift) return;
    const original = camera.y;
    camera.y += Math.max(minShift, Math.min(maxShift, (top + 116 - height) / 2));
    held = { ...camera, original };
    edge = held;
  }

  return { draw, restore, resize, lowerLimit };
}
