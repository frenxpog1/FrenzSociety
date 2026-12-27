// Both editions refresh stories less often than the simulation. Remember
// the turn the player can see instead of sampling the clock again on click.
export function createWatch(find, portrait, draw) {
  let displayed, speakerId;
  return {
    render(moment, turn) {
      const id = turn && !turn.speaking ? moment.otherId : moment.personId;
      if (displayed === moment && speakerId === id) return;
      displayed = moment;
      speakerId = id;
      const person = find(id);
      portrait.hidden = !person;
      if (person) draw(portrait, person, moment.mood);
    },
    target(moment) {
      // A ride follows its passenger even when the driver is talking.
      return moment.kind === 'chat' && displayed === moment && find(speakerId)?.alive
        ? speakerId : moment.personId;
    },
  };
}
