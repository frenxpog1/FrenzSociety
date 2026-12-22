// Use the simulation clock so pausing the town freezes a line mid-conversation.
// Only one duet has the floor. The journal keeps the whole exchange.
export const LINE_SECONDS = 3.3;

export function speakerFor(state, personId) {
  const chat = state.activeChat;
  if (!chat || (personId !== chat.personId && personId !== chat.otherId)) return null;
  const index = Math.floor(((state.activitySeconds || 0) - chat.startedAt) / LINE_SECONDS);
  const line = chat.lines[index];
  if (!line) return null;
  const first = personId === chat.personId;
  return {
    partnerId: first ? chat.otherId : chat.personId,
    speaking: first === (index % 2 === 0),
    text: line.text,
    index,
    mood: chat.mood,
  };
}

export function advanceDialogue(state) {
  const chat = state.activeChat;
  if (!chat) return;
  const bothHere = [chat.personId, chat.otherId].every(id => {
    const p = state.people.find(person => person.id === id);
    if (chat.kind === 'ride') {
      return p?.alive && state.motion[id]?.vehicle === (id === chat.personId ? 'passenger' : 'bus');
    }
    return p?.alive && p.locationId === chat.placeId && !p.mealOrder &&
      !p.casinoVisit && !p.jailHoursRemaining && !state.motion[id]?.vehicle &&
      !state.crimeEncounters?.some(c => [c.officerId, c.robberId, c.victimId].includes(id));
  });
  if (!bothHere || !speakerFor(state, chat.personId)) state.activeChat = null;
}

export const feelings = {scared:'Scared', excited:'Excited', sad:'Sad', happy:'Happy',
  relieved:'Relieved', angry:'Angry', nervous:'Nervous'};
