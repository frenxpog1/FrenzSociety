// Shared by the flat and 3D Moonrise renderers. Time is the simulation clock.
// Only a new move needs a step plan. Nothing is added to saved motion data.
export function createDanceTransition(sample, bpm) {
  const plans = new WeakMap();
  const beat = 60 / bpm;
  const smooth = t => t * t * (3 - 2 * t);
  const axes = ['lean','compression','twist','pitch','roll','headYaw','headPitch','nod','breath'];

  // The four dances lift one shoe per beat, with the peak halfway through.
  // Probe the actual choreography, including its resident-specific phase.
  function nextLift(style, at, seed, phase, side, earliest) {
    for (let start = Math.floor(phase + earliest) - phase; start < 4; start++) {
      const release = Math.max(start, earliest);
      if (release - start > 0.5) continue; // Too late to step before landing.
      const peak = sample(style, at + (start + 0.5) * beat, seed).foot(side);
      if (peak.lift > 0.01) return release;
    }
    throw new Error('Expected a Moonrise swing in one four-beat cycle');
  }

  function plan(style, change, seed, pose) {
    const left = pose.foot(-1), right = pose.foot(1);
    const phase = pose.phase; // All styles use the same beat clock.
    function step(side, shoe, other) {
      // Finish the free leg's step before the other leg can leave the floor.
      const airborne = shoe.lift > 1e-6;
      const release = airborne ? 0 : nextLift(style, change.at, seed, phase, side,
        other.lift > 1e-6 ? 0.5 : 0);
      return {shoe, release, airborne};
    }
    const a = step(-1, left, right), b = step(1, right, left);
    const result = {left:a, right:b, end:Math.max(a.release,b.release) + 0.5};
    plans.set(change, result);
    return result;
  }

  function pose(style, time, seed, change) {
    const target = sample(style, time, seed);
    if (!change) return target;
    const elapsed = (time - change.at) / beat;
    if (!(elapsed >= 0 && elapsed < 4.5)) return target;
    const steps = plans.get(change) || plan(style, change, seed, sample(change.from, change.at, seed));
    if (elapsed >= steps.end) return target;

    // Keep the half-beat response of the hands and torso independent of
    // contact duration. A second tap starts from the actual displayed pose.
    if (elapsed < 0.5) {
      const old = steps.interrupted || sample(change.from, time, seed);
      const t = smooth(2 * elapsed);
      const mix = (x,y) => x + (y-x)*t;
      for (const key of axes) target[key] = mix(old[key], target[key]);
      const arm = target.arm;
      target.arm = side => {
        const a = old.arm(side), b = arm(side);
        return {x:mix(a.x,b.x), y:mix(a.y,b.y), z:mix(a.z,b.z), point:mix(a.point||0,b.point||0)};
      };
    }

    const foot = target.foot;
    target.foot = side => {
      const {shoe, release, airborne} = side < 0 ? steps.left : steps.right;
      const age = elapsed - release;
      if (age <= 0) return shoe;
      const goal = foot(side);
      if (age >= 0.5) return goal;
      const t = smooth(2 * age);
      const mix = (x,y) => x + (y-x)*t;
      // Give the toe clearance before closing the stance. Never force a
      // moving shoe back onto the floor halfway through the blend.
      const clearance = (airborne ? 0.35 : 0.55) * 4*t*(1-t);
      return {x:mix(shoe.x,goal.x), z:mix(shoe.z,goal.z),
        lift:mix(shoe.lift,goal.lift) + clearance, pitch:mix(shoe.pitch,goal.pitch)};
    };
    return target;
  }

  pose.begin = (from, style, at, seed, previous) => {
    const change = {from, at};
    const start = pose(from, at, seed, previous);
    const steps = plan(style, change, seed, start);
    if (previous && at - previous.at < beat / 2) {
      // Materialize both arms so fast tapping cannot retain a chain of poses.
      const left = start.arm(-1), right = start.arm(1);
      steps.interrupted = {...start, foot:null, arm:side => side < 0 ? left : right};
    }
    return change;
  };
  return pose;
}
