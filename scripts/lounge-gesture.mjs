// Embedded in the hosted 2D renderer. Both scripted chats and ambient booth
// conversations supply a speaker flag, but their clocks start at different times.
export function createLoungeGesture() {
  const turns = new WeakMap();
  return function gesture(person, speaking, time, facing, shoulder, seed, wrist, elbow) {
    let turn = turns.get(person);
    if (!turn || time < turn.start) {
      turn = {start: time, speaking, from: 0};
      turns.set(person, turn);
    }
    // Rotate the forearm as a rigid segment. Lead with the elbow on the
    // outward stroke and leave room for the near hand and its glass above.
    const phase = Math.min(1, (time - turn.start) / 0.3);
    const ease = phase * phase * (3 - 2 * phase);
    const lift = turn.from + (Number(turn.speaking) - turn.from) * ease;
    if (turn.speaking !== speaking) {
      turn.start = time;
      turn.from = lift;
      turn.speaking = speaking;
    }
    const lead = lift * (1.4 - 0.4 * lift);
    const angle = lift * (1.19 + 0.065 * Math.sin(time * 4 + seed % 11));
    elbow[0] = facing * (1 + 1.65 * lead);
    elbow[1] = shoulder + 7 + 1.3 * lead;
    wrist[0] = elbow[0] + facing * 5 * Math.sin(angle);
    wrist[1] = elbow[1] + 5 * Math.cos(angle);
  };
}
