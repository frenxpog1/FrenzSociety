import { formatHour } from './utils.js';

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
      !state.crimeEncounters?.some(c => [c.officerId, c.robberId, c.victimId, c.witnessId].includes(id));
  });
  if (!bothHere || !speakerFor(state, chat.personId)) state.activeChat = null;
}

export const feelings = {scared:'Scared', excited:'Excited', sad:'Sad', happy:'Happy',
  relieved:'Relieved', angry:'Angry', nervous:'Nervous'};

// Read the same bounded, saved transcripts shown in Chats and the journal.
// Ignore speaker order. Compare individual lines too, so swapping the opening
// line or adding a new ending cannot disguise yesterday's exchange.
export function recentSpeech(state, a, b) {
  const spoken = new Set();
  for (const history of [state.moments || [], state.conversations || []]) {
    let town = 0, pair = 0;
    for (const entry of history) {
      if (!entry.lines?.length) continue;
      const samePair = entry.personId
        ? (entry.personId === a.id && entry.otherId === b.id) ||
          (entry.personId === b.id && entry.otherId === a.id)
        : entry.lines.some(line => line.speaker === a.name) && entry.lines.some(line => line.speaker === b.name);
      if (town < 10 || (samePair && pair < 4)) {
        for (const line of entry.lines) spoken.add(line.text);
      }
      town++;
      if (samePair) pair++;
      if (town >= 10 && pair >= 4) break;
    }
  }
  return spoken;
}

export function saveTranscript(state, first, second, lines) {
  const people = first.name + " and " + second.name;
  const stamp = "Day " + state.day + ", " + formatHour(state.hour);
  const chats = state.conversations ??= [];
  chats.unshift({stamp, people, lines});
  if (chats.length > 30) chats.length = 30;
  return people;
}

export function boardingLines(state, rider, driver, stop) {
  const recent = recentSpeech(state, rider, driver);
  const choices = [
    ["Can you call out " + stop.name + "?", "I’ll give you a shout, " + rider.name + "."],
    [stop.name + ", please.", "You’ve got it, " + rider.name + "."],
  ];
  if (rider.job?.title?.includes("Police") && stop.name === "West End") {
    choices.unshift(["How close can you get me to the station?", "West End, " + rider.name + ". You’ll have to walk from there."]);
  }
  const pair = choices.find(words => !words.some(word => recent.has(word)));
  return pair?.map((text, i) => ({speaker: i ? driver.name : rider.name, text}));
}
