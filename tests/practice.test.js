import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hostedPractice } from '../scripts/practice.mjs';

const source = readFileSync(new URL('../Willow-Creek-Moonrise.html', import.meta.url), 'utf8');
const hosted = hostedPractice(source);

test('Moonrise offers an immediate exit and a Map exit without propagating practice flags', () => {
  assert.equal(hosted.match(/href="town.html"/g)?.length, 2);
  assert.match(hosted, /id="practiceVisit"[^>]*>\s*<h2[^>]*>Practice · Autosave off<\/h2>[^]*?<a href="town.html">Open my town/);
  assert.match(hosted, /id="practiceToggle" aria-expanded="true" aria-controls="practiceVisit"/);
  assert.doesNotMatch(source, /href="town.html"/);
});

test('temporary import explains the scope before and after opening a copy', () => {
  assert.match(hosted, /id="loadSave">Open temporary copy/);
  assert.match(hosted, /Replace this practice session with a temporary copy\? Autosave is off/);
  assert.match(hosted, /Temporary copy opened. Time is paused. Autosave is off/);
  assert.doesNotMatch(hosted, /Use Load save to restore it/);
  assert.equal(hosted.match(/localStorage/g)?.length, source.match(/localStorage/g)?.length);
});

test('build stops if a required Moonrise insertion point moves or is duplicated', () => {
  assert.throws(() => hostedPractice(source.replace('</head>', '')), /Moonrise marker/);
  assert.throws(() => hostedPractice(source + '</body>'), /Moonrise marker/);
});

test('club downloads are distinguishable from regular Willow Creek saves', () => {
  assert.ok(hosted.includes('Moonrise-Practice-Day-'));
  assert.ok(hosted.includes('Download practice copy'));
  assert.ok(hosted.includes('The regular town cannot load the club.'));
});

test('Moonrise skips the flat activity strip for Follow, including pointer hover', () => {
  const tag = '(S||p.id===Wa)&&!ln(se,p.id)?.speaking&&!hn(se,p.id)';
  assert.ok(hosted.includes('p.id!==se.followId&&' + tag));
  assert.throws(() => hostedPractice(source.replace(tag, 'false')), /Moonrise marker/);
});

// Exercise the hosted callbacks themselves. Stub only the surrounding game,
// canvas and DOM so the order of selection and camera capture is under test.
function practiceCamera(selectedId, threeD = false) {
  function callback(name) {
    const start = hosted.indexOf('function ' + name + '(');
    assert.notEqual(start, -1);
    return hosted.slice(start, hosted.indexOf('function ', start + 10));
  }
  const state = {
    people: ['Bea', 'Faye', 'Kai'].map(id => ({id, alive: true})),
    selectedId, motion: {}, speed: 1,
  };
  const noop = () => {};
  const context = {
    N: state, se: state, $e: threeD, Le: {}, He: 390, ze: 844, tt: {focus: noop},
    document: {querySelector: () => ({click: noop, setAttribute: noop})},
    clubFrame: {restore: noop}, En: (people, id) => people.find(p => p.id === id),
    Xa: () => ({zoom: 2}), On: () => 1, fe: n => n, Zn: noop, Kn: noop,
    ro: noop, No: noop, qa: noop, Cn: 'moonrise', Do: false, An: true,
  };
  const start = hosted.indexOf('var ja=null;');
  const declarations = hosted.slice(start, hosted.indexOf('const clubFrame=', start));
  const api = runInNewContext(declarations +
    ['rp','ah','es','qn','E5','Lo'].map(callback).join('\n') +
    '\n({follow:es,back:E5,reset:Lo,marker:floorMarker})', context);
  return { ...api, state };
}

test('Previous view restores an unmarked dance floor after switches and repeat visits', () => {
  const view = practiceCamera(null);
  for (const partner of [false, true]) {
    view.follow('Faye');
    assert.equal(view.marker(), 'Faye');
    if (partner) view.follow('Bea');
    const last = partner ? 'Bea' : 'Faye';
    assert.equal(view.marker(), last);
    view.back();
    assert.equal(view.state.followId, null);
    assert.equal(view.marker(), null);
    assert.equal(view.state.selectedId, last, 'profile remains available');
  }
});

test('return restores an existing marker, while reset and 3D use ordinary selection', () => {
  const view = practiceCamera('Kai');
  view.follow('Faye');
  view.follow('Bea');
  view.back();
  assert.equal(view.marker(), 'Kai');
  view.reset();
  assert.equal(view.marker(), 'Bea');
  const scene = practiceCamera(null, true);
  scene.follow('Faye');
  scene.back();
  assert.equal(scene.marker(), 'Faye');
});
