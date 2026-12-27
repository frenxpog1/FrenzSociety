import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, statSync } from 'node:fs';
import { townAssets, withToolArt } from '../scripts/town-assets.mjs';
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

test('only the legacy root party link redirects to the original Moonrise practice', () => {
  const { redirects } = JSON.parse(readFileSync('vercel.json', 'utf8'));
  assert.deepEqual(redirects, [{
    source: '/', has: [{ type: 'query', key: 'scene', value: 'party' }],
    destination: '/Willow-Creek-Moonrise.html', permanent: false
  }]);
  const html = readFileSync('index.html', 'utf8');
  assert.match(html, /id="moonrisePractice" href="Willow-Creek-Moonrise.html"/);
  assert.match(html, /id="partyScene" href="town.html\?demo=1&amp;scene=party"/);
});

test('only the original Moonrise toolbar artwork is embedded in town styling', () => {
  const css = withToolArt('', readFileSync('Willow-Creek-Moonrise.html', 'utf8'));
  assert.ok(css.includes('data:image/webp;base64,'));
  assert.ok(!css.includes('<script'));
  assert.throws(() => withToolArt('', ''), /Missing Moonrise/);
});

test('scene links stay in Banwa practice, including Dance night from the homepage', () => {
  const html = readFileSync('index.html', 'utf8');
  const scenes = html.match(/<section data-content="scenes"[^>]*>([^]*?)<\/section>/)[1];
  for (const entry of ['/', '/town.html']) {
    const links = [...scenes.matchAll(/href="([^"]+)"/g)].map(([, href]) =>
      new URL(href.replaceAll('&amp;', '&'), 'https://example.test' + entry));
    assert.ok(links.some(link => link.searchParams.get('scene') === 'party'));
    assert.ok(links.some(link => link.searchParams.get('scene') === 'transport'));
    for (const url of links) {
      assert.equal(url.pathname, url.searchParams.get('scene') === 'party' ? '/town.html' : entry);
      assert.equal(url.searchParams.get('demo'), '1');
    }
  }
});
