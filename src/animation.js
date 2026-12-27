import { activityRate } from "./observation.js";
import { advanceCasinoVisits } from './simulation.js';
import { advanceDialogue } from './dialogue.js';
import { noteRides, streetEncounters } from './neighborhood.js';
import { advanceCrimes } from './crime.js';
import { advanceActivities } from "./activities.js";
import { personTargets } from "./spaces.js";
import { advanceMovement } from "./movement.js";
import { buildings } from "./constants.js";
import { drawWorld } from "./world.js";
export function animatePeople(state, els, frameAt = performance.now(), onCrimeEvent = () => {}, stepTownTime = () => {}, refresh = () => {}) {
  const elapsed = state.lastFrameAt
    ? Math.max(0, Math.min(frameAt - state.lastFrameAt, 100))
    : 16;
  state.lastFrameAt = frameAt;
  if (state.streetFrame) state.streetFrame(frameAt);
  else if (state.running && document.visibilityState !== 'hidden') {
    const seconds = (elapsed / 1000) * activityRate(state);
    state.activitySeconds = (state.activitySeconds || 0) + seconds;
    const arrived = advanceMovement(
      state,
      personTargets(state, buildings),
      elapsed,
    );
    const before = state.moments?.[0];
    advanceActivities(state, seconds, arrived);
    advanceCasinoVisits(state, arrived, onCrimeEvent);
    if (before !== state.moments?.[0]) refresh();
    advanceDialogue(state);
    if (Math.floor(state.activitySeconds * 2) !== Math.floor((state.activitySeconds - seconds) * 2)) {
      noteRides(state);
      if (state.running) streetEncounters(state);
    }
    for (const event of advanceCrimes(state, seconds, buildings)) onCrimeEvent(event);
    stepTownTime(elapsed);
  }
  if (!state.streetFrame) drawWorld(frameAt);
  state.animationFrame = window.requestAnimationFrame((time) =>
    animatePeople(state, els, time, onCrimeEvent, stepTownTime, refresh),
  );
}
