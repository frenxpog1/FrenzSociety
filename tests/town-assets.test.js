import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, statSync } from 'node:fs';
import { townAssets } from '../scripts/town-assets.mjs';
import { openReel, shots } from '../src/reel.js';
import { isScene } from '../src/scenes.js';

test('the build retains town traffic, replays and the Three.js license without recording assets', () => {
  const assets = townAssets();
  for (const path of assets) {
    assert.ok(statSync(path).size > 0, path);
    assert.doesNotMatch(path, /trailer|puppets|generated_images|(^|\/)\.|\.(mov|mp4|webm|wav|mp3|png|webp|bin|glb)$/i);
    assert.doesNotMatch(path, /\/(race[\/-]|kamote|supercars|GLTFLoader|BufferGeometryUtils)/i);
  }
  for (const path of ['street.css', 'src/app.js', 'src/park-street/view.js', 'src/reel.js',
    'src/journal.js', 'src/watch.js', 'src/diorama/cars.js', 'src/diorama/jeepney.js',
    'src/vendor/three.module.min.js', 'src/vendor/three.core.min.js', 'src/vendor/THREE-LICENSE.txt'])
    assert.ok(assets.has(path), path);
});

test('the old film link, replay list, night announcement and fallback cars stay out of the town', () => {
  assert.equal(openReel('kamote'), false);
  assert.equal(isScene('kamote'), false);
  const html = readFileSync('index.html', 'utf8');
  assert.ok(html.includes(shots.length + ' scenes'));
  for (const path of ['index.html', ...townAssets()]) {
    const source = readFileSync(path, 'utf8');
    const ref = /kamote|habagat|amihan|supercars?|drawRace|raceTime|raceShot|race-stage|race-cast|car\.glb|src\/race\//i.exec(source);
    assert.equal(ref?.[0], undefined, path + ' contains ' + ref?.[0]);
  }
});

test('scene links open the same town entry in practice mode in development and production', () => {
  const html = readFileSync('index.html', 'utf8');
  const scenes = html.match(/<section data-content="scenes"[^>]*>([^]*?)<\/section>/)[1];
  for (const entry of ['/', '/town.html']) {
    const links = [...scenes.matchAll(/href="([^"]+)"/g)].map(([, href]) =>
      new URL(href.replaceAll('&amp;', '&'), 'https://example.test' + entry));
    assert.ok(links.some(link => link.searchParams.get('scene') === 'party'));
    assert.ok(links.some(link => link.searchParams.get('scene') === 'transport'));
    for (const url of links) {
      assert.equal(url.pathname, entry);
      assert.equal(url.searchParams.get('demo'), '1');
    }
  }
});
