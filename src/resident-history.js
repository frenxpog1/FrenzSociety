import { LINE_SECONDS } from './dialogue.js';
import { formatHour } from './utils.js';

// The journal stores both participants by ID. Names in the town log are
// ambiguous and the conversation archive repeats the same exchanges.
function recentMoments(state, id) {
  if (!id) return [];
  const entries = (state.moments ?? [])
    .filter(m => m.personId === id || m.otherId === id || m.officerId === id)
    // For ties, keep the journal's newest-first insertion order.
    .sort((a, b) => b.day - a.day || b.hour - a.hour);
  const seen = new Set();
  const recent = [];
  for (const entry of entries) {
    // A resolution and its initial street report describe one encounter.
    const key = entry.incidentId ? 'case:' + entry.incidentId : entry.id ?? entry;
    if (seen.has(key)) continue;
    seen.add(key);
    recent.push(entry);
    if (recent.length === 3) break;
  }
  return recent;
}

function ownWords(state, entry, person) {
  // A single reaction belongs to the principal resident, never a bystander.
  if (entry.line && entry.personId === person.id) return entry.line;
  const turn = entry.personId === person.id ? 0 : entry.otherId === person.id ? 1 : -1;
  const line = entry.lines?.[turn];
  if (!line || line.speaker !== person.name) return;
  // Transcripts are written in full when the first speaker begins.
  if (state.activeChat && state.activeChat.id === entry.id &&
      state.activitySeconds - state.activeChat.startedAt < turn * LINE_SECONDS) return;
  return line.text;
}

export function renderResidentHistory(container, state, person) {
  const recent = recentMoments(state, person.id);
  container.replaceChildren();
  container.hidden = !recent.length;
  if (!recent.length) return;
  const doc = container.ownerDocument ?? document;
  function add(parent, tag, text) {
    const node = doc.createElement(tag);
    node.textContent = text;
    parent.appendChild(node);
  }
  add(container, 'h3', 'Recent moments');
  for (const entry of recent) {
    const row = doc.createElement('article');
    row.className = 'memory';
    add(row, 'small', `Day ${entry.day} · ${formatHour(entry.hour)}`);
    add(row, 'strong', entry.title);
    if (entry.detail && entry.detail !== entry.title) add(row, 'p', entry.detail);
    const words = ownWords(state, entry, person);
    if (words) add(row, 'blockquote', '“' + words + '”');
    container.appendChild(row);
  }
}
