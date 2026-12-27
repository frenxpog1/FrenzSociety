// Embedded in the hosted 2D renderer. Scripted chats and ambient booth
// conversations supply a speaker flag, but start on different clocks.
export function createLoungeGesture() {
  const turns = new WeakMap();
  function smooth(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  }
  return function gesture(person, speaking, time, facing, shoulder, seed, wrist, elbow) {
    let turn = turns.get(person);
    if (!turn || time < turn.start) {
      turn = {start: time, speaking, from: 0};
      turns.set(person, turn);
    }
    // One beat per reply. Settle before the listener's lime reaches this
    // space. Measure from simulation time so pause also freezes the hand.
    const elapsed = time - turn.start;
    const attack = smooth(elapsed / 0.30);
    const release = smooth((elapsed - 0.40 - (seed % 5) * 0.012) / 0.32);
    const lift = turn.from * (1 - attack) + (turn.speaking ? attack * (1 - release) : 0);
    if (turn.speaking !== speaking) {
      turn.start = time;
      turn.from = lift;
      turn.speaking = speaking;
    }
    // Lead with the elbow and rotate a fixed-length forearm under the drink.
    const lead = lift * (1.4 - 0.4 * lift);
    const angle = lift * 1.19;
    elbow[0] = facing * (1 + 1.45 * lead);
    elbow[1] = shoulder + 6 + 2.3 * lead;
    wrist[0] = elbow[0] + facing * 5 * Math.sin(angle);
    wrist[1] = elbow[1] + 5 * Math.cos(angle);
  };
}
