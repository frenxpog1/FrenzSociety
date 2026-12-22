// The journal is durable. Speech and posture live on the simulation clock and
// deliberately do not use wall time, including while a modal pauses the town.
export function react(state, personId, mood, line, kind, seconds = 7) {
  if (!personId || !mood || !line) return;
  state.reactions ??= Object.create(null);
  state.reactions[personId] = {
    mood, line, kind, expiresAt: (state.activitySeconds || 0) + seconds,
  };
}

export function reactionFor(state, personId) {
  const value = state.reactions?.[personId];
  if (!value) return null;
  if (value.expiresAt > (state.activitySeconds || 0)) return value;
  delete state.reactions[personId];
  return null;
}

export function recordMoment(state, event) {
  const history = state.moments ??= [];
  // Continue the sequence after a restore, even when several things happened
  // at the same instant during a time skip.
  const previous = Number(/^moment-(\d+)$/.exec(history[0]?.id)?.[1] || 0);
  let sequence = Number.isSafeInteger(previous) && previous < Number.MAX_SAFE_INTEGER - 61
    ? previous : 0;
  let id;
  do id = "moment-" + ++sequence;
  while (history.some(entry => entry.id === id));
  const entry = {
    ...event, id, day: state.day, hour: state.hour, read: false,
  };
  if (event.lines) entry.lines = event.lines.map(line =>
    typeof line === "string" ? line : { ...line });
  history.unshift(entry);
  if (history.length > 60) history.length = 60;
  react(state, entry.personId, entry.mood, entry.line, entry.kind);
  return entry;
}
