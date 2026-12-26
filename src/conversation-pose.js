import { LINE_SECONDS, speakerFor } from "./dialogue.js";
import { toPixels } from "./layout.js";
import { hasArrived } from "./movement.js";

// Keep choreography on the saved line clock. Each pulse settles at both
// ends so a pause, reload or change of speaker never restarts a wave.
function pulse(t, center, halfWidth) {
  const x = Math.max(0, 1 - Math.abs(t - center) / halfWidth);
  return x * x * (3 - 2 * x);
}

export function conversationPose(state, person) {
  const turn = speakerFor(state, person.id);
  if (!turn || state.activeChat.kind === "ride") return null;
  const partner = state.people.find(p => p.id === turn.partnerId);
  if (!partner?.alive || !person.alive || person.locationId !== partner.locationId ||
      !hasArrived(state, person) || !hasArrived(state, partner)) return null;
  const a = toPixels(state.motion[person.id]), b = toPixels(state.motion[partner.id]);
  const dx = b.x - a.x, dy = b.y - a.y;
  if (Math.hypot(dx, dy) < .1) return null;
  const facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "east" : "west") : (dy > 0 ? "south" : "north");
  const t = (state.activitySeconds - state.activeChat.startedAt) / LINE_SECONDS - turn.index;
  const emphasis = turn.index % 2 ? .39 : .31;
  const beat = turn.speaking ? pulse(t, emphasis, .29) : pulse(t, .74, .115);
  return { ...turn, facing, angle: Math.atan2(dx, dy), beat };
}
