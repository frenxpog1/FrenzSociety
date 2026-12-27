// Watching someone at street level temporarily slows every clock. The town's
// saved speed is never replaced, even if it autosaves during a close-up.
export const walkingPace = 0.3;
export function viewSpeed(state) {
  return state.followId && state.walkAlong ? walkingPace : state.speed ?? 1;
}
export function activityRate(state) {
  const speed = viewSpeed(state);
  return speed <= 1 ? speed : Math.sqrt(speed);
}

// Suggest a real scene. Prefer walkers near the square to riders and people at
// rest. Keep a moving subject stable until the next scene, even while turning.
export function streetSubject(state, previous) {
  let best = null, score = -Infinity;
  for (const p of state.people) {
    const m = state.motion[p.id];
    if (!m || !p.alive || m.vehicle === "passenger" || p.status === "Sleeping") continue;
    const walking = !m.vehicle && !m.waitingBus && (m.moved || m.route?.length);
    const action = p.fishing && !walking ? 10 : walking ? 8 : state.activeChat?.personId === p.id ? 7 :
      m.vehicle ? 3 : p.locationId === "town-square" ? 5 : 1;
    const distance = Math.min(1, Math.hypot(m.x - 46, m.y - 44) / 60);
    const rank = action + (previous === p.id ? 1.25 : 0) - distance;
    if (rank > score) { best = p; score = rank; }
  }
  return best;
}

// Keep the subject within reach even on the bus at 10× on a phone.
export function followStep(distance, milliseconds, span) {
  if (Math.abs(distance) < .05) return distance;
  const limit = span * .15;
  return distance - Math.max(-limit,Math.min(limit,distance * Math.exp(-milliseconds / 94)));
}
