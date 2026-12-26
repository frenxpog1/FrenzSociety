import test from 'node:test';
import assert from 'node:assert/strict';
import { parkStreet } from '../scripts/park-street.mjs';
import { advanceCrimes } from '../src/crime.js';
import { LINE_SECONDS } from '../src/dialogue.js';
import { recordMoment } from '../src/moments.js';
import { applySnapshot, createSnapshot, decodeSnapshot } from '../src/persistence.js';
import { renderResidentHistory } from '../src/resident-history.js';

const doc = {
  createElement(tag) {
    return {
      ownerDocument: doc, tag, children: [],
      set innerHTML(_) { assert.fail('Journal text must stay plain text'); },
      appendChild(node) { this.children.push(node); },
      replaceChildren(...nodes) { this.children = nodes; },
    };
  },
};
const reader = { id: 'p1', name: 'Ari' };
function read(state, person = reader, box = doc.createElement('div')) {
  renderResidentHistory(box, state, person);
  return box.children.slice(1).map(row => Object.fromEntries(row.children.map(n => [n.tag, n.textContent])));
}

test('profile shows the latest three personal entries in order without changing the journal', () => {
  const state = { day: 5, hour: 8 };
  const entry = { personId: reader.id, kind: 'life', detail: 'Town Square' };
  recordMoment(state, { ...entry, title: 'First' });
  recordMoment(state, { ...entry, title: 'Second' });
  recordMoment(state, { ...entry, title: 'Newest', officerId: reader.id });
  recordMoment(state, { ...entry, title: 'Ari from a different home', personId: 'same-name' });
  state.day = 4;
  state.hour = 23;
  recordMoment(state, { ...entry, title: 'Yesterday' });
  const before = structuredClone(state);
  const box = doc.createElement('div');
  const rows = read(state, reader, box);
  assert.equal(box.hidden, false);
  assert.equal(box.children[0].textContent, 'Recent moments');
  assert.deepEqual(rows.map(r => r.strong), ['Newest', 'Second', 'First']);
  assert.equal(rows[0].small, 'Day 5 · 08:00');
  assert.deepEqual(state, before);
  assert.deepEqual(read(state, { id: 'new' }, box), []);
  assert.equal(box.hidden, true);
  assert.equal(box.children.length, 0);
  assert.deepEqual(read({}, reader, box), []);
});

test('a shared conversation quotes only this resident, after their turn, even for identical names', () => {
  const state = { day: 2, hour: 17, activitySeconds: 10 };
  const chat = recordMoment(state, {
    kind: 'chat', title: 'Ari and Ari chatted', detail: 'Café · Food',
    personId: 'p2', otherId: reader.id,
    lines: [{ speaker: 'Ari', text: 'Want a slice?' }, { speaker: 'Ari', text: 'Save me the end.' }],
  });
  state.activeChat = { ...chat, startedAt: 10 };
  assert.equal(read(state)[0].blockquote, undefined);
  assert.equal(read(state, { name: 'Ari', id: 'p2' })[0].blockquote, '“Want a slice?”');
  state.activitySeconds += LINE_SECONDS;
  assert.equal(read(state)[0].blockquote, '“Save me the end.”');
  assert.equal(read(state)[0].p, 'Café · Food');
});

test('an officer can see an encounter without inheriting the victim’s words or rendering markup', () => {
  const state = { day: 1, hour: 4 };
  recordMoment(state, {
    kind: 'crime', title: 'Robbery stopped', detail: '<b>Ari</b> reached the scene.',
    personId: 'victim', otherId: 'robber', officerId: reader.id, line: 'Thank you!',
  });
  assert.deepEqual(read(state), [
    { small: 'Day 1 · 04:00', strong: 'Robbery stopped', p: '<b>Ari</b> reached the scene.' },
  ]);
  assert.equal(read(state, { id: 'robber' })[0].blockquote, undefined);
  assert.equal(read(state, { id: 'victim' })[0].blockquote, '“Thank you!”');
});

test('the Park Street report becomes one resolved memory across a save and reload', () => {
  const state = {}, buildings = [], jobs = [];
  applySnapshot(decodeSnapshot(JSON.stringify(parkStreet())), state, buildings, jobs);
  const victim = state.people.find(p => p.id === state.crimeEncounters[0].victimId);
  assert.match(read(state, victim)[0].p, /Park Street/);
  state.running = true;
  advanceCrimes(state, 4, buildings, () => .8);
  advanceCrimes(state, 1.1, buildings, () => .8);
  const rows = read(state, victim);
  assert.equal(rows.length, 1);
  assert.match(rows[0].p, /robbed Cleo of \$/);
  const snapshot = createSnapshot(state, buildings, jobs);
  const restored = decodeSnapshot(JSON.stringify(snapshot)).state;
  assert.deepEqual(read(restored, victim), rows);
});
