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

test('hosted Moonrise updates floor markers even on paused hover changes', () => {
  assert.ok(hosted.includes('placeMarkers(D,L,Q,markerHover),o.render(r,s)'));
  assert.ok(hosted.includes('L.followId,Q,markerHover,L.cinematic,boothView]'));
  assert.ok(!hosted.includes('t.ellipse(S.x,S.y,8*p,4.8*p'));
  assert.throws(() => hostedPractice(source.replace('located:rh,scale:Ne', '')), /Moonrise marker/);
});
