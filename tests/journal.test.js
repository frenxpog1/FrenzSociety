import test from 'node:test';
import assert from 'node:assert/strict';
import { createJournal } from '../src/journal.js';

const doc = {
  createElement(tag) {
    return {
      tag, ownerDocument: doc, className: '', children: [],
      set innerHTML(_) { assert.fail('Treat transcripts as plain text'); },
      set textContent(value) { this.label = value; this.children = []; },
      get textContent() { return (this.label || '') + this.children.map(c => c.textContent).join(''); },
      appendChild(child) { this.children.push(child); return child; },
      replaceChildren(...children) { this.label = ''; this.children = children; },
    };
  },
};

const toast = ['A toast?', 'To getting out of work on time.', 'For once!', 'Cheers!'];
function begin(state, id, words, ride = false) {
  const lines = words.map((text, i) => ({speaker: i % 2 ? 'Faye' : 'Bea', text}));
  const moment = { id, personId: 'b', otherId: 'f', lines,
    ...(ride ? { kind: 'ride', vehicle: 'passenger' } : { kind: 'chat' }) };
  state.moments.unshift(moment);
  state.conversations.unshift({ stamp: 'Day 1, 20:00', people: 'Bea and Faye', lines: structuredClone(lines) });
  state.activeChat = { ...structuredClone(moment), startedAt: state.activitySeconds };
  return moment;
}
function highlight(j, state, moment) {
  const details = doc.createElement('details'), stamp = doc.createElement('small');
  stamp.textContent = 'Conversation · Day 1 · 20:00';
  details.appendChild(doc.createElement('summary')).textContent = 'Read conversation';
  details.open = true;
  j.exchange(state, moment, details, stamp);
  return { details, stamp };
}
const rows = el => el.children.filter(node => node.tag === 'p');
const words = el => rows(el).map(row => row.children.at(-1).textContent);

test('Chats and expanded Highlights reveal the same turns without hiding an older duplicate', () => {
  const state = { activitySeconds: 0, conversations: [], moments: [], running: false };
  const previous = begin(state, 'moment-1', toast);
  const current = begin(state, 'moment-2', toast);
  const saved = structuredClone(state);
  const j = createJournal(3.3), list = doc.createElement('div');
  j.chats(state, list);
  const old = highlight(j, state, previous), live = highlight(j, state, current);
  const first = rows(live.details)[0];
  for (const [time, count] of [[0,1],[3.299,1],[3.3,2],[6.599,2],[6.6,3],[9.899,3],[9.9,4]]) {
    state.activitySeconds = time;
    j.update(state);
    j.update(state); // The next frame while paused must not advance or duplicate dialogue.
    assert.deepEqual(words(list.children[0]), toast.slice(0, count));
    assert.deepEqual(words(live.details), toast.slice(0, count));
    assert.equal(rows(live.details)[0], first);
    assert.ok(live.details.open);
    assert.match(live.stamp.textContent, /In progress/i);
    assert.match(list.children[0].textContent, /In progress/i);
    assert.deepEqual(words(list.children[1]), toast);
    assert.deepEqual(words(old.details), toast);
    assert.doesNotMatch(old.stamp.textContent, /In progress/i);
  }
  assert.deepEqual(state, { ...saved, activitySeconds: 9.9 });
  state.activeChat = null;
  j.update(state);
  assert.doesNotMatch(list.textContent, /In progress/i);
  assert.equal(live.stamp.textContent, 'Conversation · Day 1 · 20:00');
  assert.deepEqual(words(live.details), toast);
});

test('opening a restored mid-conversation journal reads the saved clock immediately', () => {
  const source = { activitySeconds: 41, conversations: [], moments: [] };
  begin(source, 'moment-1', toast);
  source.activitySeconds += 4;
  const state = JSON.parse(JSON.stringify(source));
  const j = createJournal(3.3), list = doc.createElement('div');
  j.chats(state, list);
  const { details } = highlight(j, state, state.moments[0]);
  assert.deepEqual(words(list.children[0]), toast.slice(0, 2));
  assert.deepEqual(words(details), toast.slice(0, 2));
  assert.equal(state.conversations[0].lines.length, 4);
  assert.equal(state.moments[0].lines.length, 4);
});

test('a passenger greeting arriving between full renders replaces an empty Chats view', () => {
  const state = { activitySeconds: 25, conversations: [], moments: [] };
  const j = createJournal(3.3), list = doc.createElement('div');
  j.chats(state, list);
  const lines = ['Can you call out <Park Street>?', 'I’ll give you a shout.'];
  const ride = begin(state, 'moment-1', lines, true);
  const live = highlight(j, state, ride);
  j.update(state);
  assert.deepEqual(words(list.children[0]), [lines[0]]);
  assert.deepEqual(words(live.details), [lines[0]]);
  state.activitySeconds += 3.4;
  j.update(state);
  assert.deepEqual(words(list.children[0]), lines);
  const next = begin(state, 'moment-2', toast);
  const chat = highlight(j, state, next);
  j.update(state);
  assert.deepEqual(words(list.children[0]), [toast[0]]);
  assert.deepEqual(words(list.children[1]), lines);
  assert.deepEqual(words(chat.details), [toast[0]]);
  assert.doesNotMatch(live.stamp.textContent, /In progress/i);
});
