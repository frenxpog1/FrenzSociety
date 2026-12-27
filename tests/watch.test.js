import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createWatch } from '../src/watch.js';
import { speakerFor, LINE_SECONDS } from '../src/dialogue.js';
import { hostedPractice } from '../scripts/practice.mjs';

function setup() {
  const people = [{id:'a', name:'Sam', alive:true}, {id:'b', name:'Sam', alive:true}];
  const chat = {kind:'chat', personId:'a', otherId:'b', mood:'happy', startedAt:12,
    lines:['Hi', 'Hey', 'Tea?'].map(text => ({speaker:'Sam', text}))};
  const art = [];
  const watch = createWatch(id => people.find(p => p.id === id), {},
    (_, person, mood) => art.push([person.id, mood]));
  return {people, chat, art, watch};
}

test('Watch tracks the displayed ID across turns, including duplicate names and pauses', () => {
  const {chat, art, watch} = setup();
  const state = {activeChat: chat, activitySeconds: 12};
  const paint = () => watch.render(chat, speakerFor(state, 'a'));
  paint();
  assert.equal(watch.target(chat), 'a');
  state.activitySeconds += LINE_SECONDS + 0.01;
  assert.equal(watch.target(chat), 'a'); // clock crossed the boundary before repaint
  paint();
  paint();
  assert.equal(watch.target(chat), 'b');
  state.activitySeconds += LINE_SECONDS;
  paint();
  assert.equal(watch.target(chat), 'a');
  assert.deepEqual(art, [['a','happy'],['b','happy'],['a','happy']]);
});

test('replacement stories and ride replies never redirect to the prior speaker', () => {
  const {people, chat, watch, art} = setup();
  watch.render(chat, {speaking:false});
  assert.equal(watch.target({...chat}), 'a');
  people[1].alive = false;
  assert.equal(watch.target(chat), 'a');
  people[1].alive = true;
  const ride = {...chat, kind:'ride', mood:'sad'};
  watch.render(ride, {speaking:false});
  assert.equal(watch.target(ride), 'a');
  assert.deepEqual(art.at(-1), ['b','sad']);
  const life = {kind:'life',personId:'a'};
  watch.render(life, null);
  assert.equal(watch.target(life), 'a');
});

const scene = readFileSync(new URL('../Willow-Creek-Moonrise.html', import.meta.url), 'utf8');
const hosted = hostedPractice(scene);

test('Moonrise separates off-duty portraits even for the same role and shares the look with fallback', () => {
  const renderer = hosted.slice(hosted.indexOf('function clubOutfit('), hosted.indexOf('function lS('));
  const cache = new Map();
  const person = {id:'a', locationId:'moonrise', danceSpot:0};
  const colors = [];
  const canvas = {getContext: () => ({drawImage: image => colors.push(image.shirt)})};
  const context = {nn:'moonrise', Pd:cache, d0:()=>true,
    Ri: (_, club) => ({role:'resident', scale:1, shirt:club?'pink':'navy'}),
    aS: (gl, p, look) => look, m2: (t,p,mood,look) => colors.push(look.shirt)};
  const {bi, clubOutfit} = runInNewContext(renderer + ';({bi,clubOutfit})', context);
  const render = () => bi(canvas, person, 'happy', clubOutfit(person));
  bi(canvas, person, 'happy');
  render();
  person.locationId = 'office';
  render();
  assert.equal(cache.size, 2);
  cache.clear();
  context.d0 = () => null;
  person.locationId = 'moonrise';
  render();
  assert.deepEqual(colors, ['navy','pink','navy','pink']);
});
