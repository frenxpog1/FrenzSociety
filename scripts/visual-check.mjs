// node scripts/visual-check.mjs --check
// PLAYWRIGHT_PATH=/absolute/path/to/playwright node scripts/visual-check.mjs --out /tmp/willow-qa
// Optional CHROMIUM_PATH selects an installed Chromium executable. No downloads.
import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, extname, isAbsolute, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { LEGACY_SAVE_KEY } from '../src/persistence.js';
import { parkStreet } from './park-street.mjs';
import { hostedPractice } from './practice.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const baseline = '39651bfed67f3cc65ceb903455cb0d657b60e4a7';
const { values } = parseArgs({ options: { check: { type: 'boolean' }, out: { type: 'string' } } });
const versions = ['before', 'after'];
const desktop = { width: 1280, height: 570 };
const mobile = { width: 390, height: 844 };
// Both versions start from the same v1 town. The new one must migrate it.
function fixture(options) {
  const save = parkStreet({ ...options, legacy: true });
  save.version = 1;
  save.town.buildings = save.town.buildings.filter(b => b.type !== 'club');
  return save;
}
const day = fixture({ day: true, quiet: true });
const night = fixture({});
const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
};

// Freeze both builds in memory before opening the browser. Serve only assets
// reachable from the game entry point, never arbitrary request paths or Git data.
function assets(version) {
  const files = new Map();
  function visit(file) {
    if (files.has(file)) return;
    // Banwa's town link serves the same entry point, including from practice.
    if (version === 'after' && file === 'town.html') {
      files.set(file, files.get('index.html'));
      return;
    }
    const ext = extname(file);
    const practice = version === 'after' && file === 'Willow-Creek-Moonrise.html';
    assert.ok(practice || (Object.hasOwn(types, ext) && /^(index\.html|[\w-]+\.css|src\/[\w./-]+)$/.test(file)),
      'Unexpected game asset ' + file);
    const source = version === 'before'
      ? execFileSync('git', ['show', baseline + ':' + file], { cwd: root, maxBuffer: 8 * 1024 * 1024 })
      : readFileSync(join(root, file));
    const body = practice ? Buffer.from(hostedPractice(source.toString())) : source;
    files.set(file, { body, type: types[ext] });
    const pattern = {
      '.html': /(?:href|src)=["']([^"']+)["']/g,
      '.js': /\b(?:from|import)\s*(?:\(\s*)?["'](\.[^"']+)["']/g,
      '.css': /url\(\s*["']?([^"')\s]+)["']?\s*\)/g,
    }[ext];
    if (!pattern) return;
    for (const [, ref] of body.toString().matchAll(pattern)) {
      if (!ref.startsWith('data:') && !ref.startsWith('#') && !ref.startsWith('?'))
        visit(posix.join(posix.dirname(file), ref.split(/[?#]/)[0]));
    }
  }
  visit('index.html');
  for (const required of ['src/app.js', 'src/state.js', 'src/diorama/scene.js',
    'src/vendor/three.core.min.js', 'styles.css', 'modern.css']) {
    assert.ok(files.get(required)?.body.length, version + ' missing ' + required);
  }
  console.log(version, files.size, 'reachable game assets');
  return files;
}

const builds = new Map(versions.map(v => [v, assets(v)]));
assert.equal(lookup('/after/town.html'), lookup('/after/'));
assert.ok(lookup('/after/Willow-Creek-Moonrise.html')?.body.includes('id="practiceVisit"'));
function lookup(url) {
  const [, version, file] = /^\/(before|after)\/([^?#]*)/.exec(url) || [];
  return builds.get(version)?.get(file || 'index.html');
}
for (const version of versions) {
  assert.equal(lookup('/' + version + '/').type, 'text/html');
  assert.equal(lookup('/' + version + '/src/app.js').type, 'text/javascript');
  assert.equal(lookup('/' + version + '/../.git/config'), undefined);
  assert.equal(lookup('/' + version + '/scripts/park-street.mjs'), undefined);
}

// Count changes in the game loop's own animation timestamp, not synthetic
// ticks or a second requestAnimationFrame loop over a paused canvas.
async function measure(page) {
  await page.locator('#toggleRun').click();
  return page.evaluate(async () => {
    const { state } = await import(new URL('src/state.js', location.href).href);
    const next = () => new Promise(requestAnimationFrame);
    const warm = performance.now();
    while (performance.now() - warm < 1200) await next();
    const start = performance.now();
    const activity = state.activitySeconds;
    let previous = state.lastFrameAt, frames = 0;
    do {
      await next();
      if (document.hidden || !state.running || state.speed !== 1)
        throw Error('The FPS sample requires a foreground town running at 1×.');
      if (state.lastFrameAt > previous) frames++;
      previous = state.lastFrameAt;
    } while (performance.now() - start < 5000);
    const ms = performance.now() - start;
    if (state.activitySeconds <= activity || !frames || document.querySelector('#worldCanvas').dataset.view !== '3d')
      throw Error('The 3D simulation stopped during the FPS sample.');
    return { fps: +(1000 * frames / ms).toFixed(2), frames, ms: Math.round(ms), speed: 1 };
  });
}

async function capture(browser, origin, out, version, fixture, viewport) {
  const phone = viewport === mobile;
  const context = await browser.newContext({
    viewport, hasTouch: phone, isMobile: phone, deviceScaleFactor: 1, serviceWorkers: 'block',
    storageState: { cookies: [], origins: [{ origin,
      localStorage: [{ name: LEGACY_SAVE_KEY, value: JSON.stringify(fixture) }],
    }] },
  });
  const base = origin + '/' + version + '/';
  const result = { viewport, shots: [] };
  const errors = [];
  try {
    await context.route('**/*', route =>
      route.request().url().startsWith(base) ? route.continue() : route.abort());
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
    });
    await page.goto(base, { waitUntil: 'load', timeout: 60000 });
    await page.locator('body:not([data-loading]) #worldCanvas').waitFor();
    await page.locator('#townNotice').waitFor({ state: 'hidden' });
    const click = selector => phone ? selector.tap() : selector.click();
    async function shot(label) {
      // The two editions frame landmarks differently on startup and Follow.
      // Compare them at the same zoom without changing either game's defaults.
      const target = label.includes('profile') ? 5 : 1;
      await page.evaluate(async zoom => {
        const world = await import(new URL('src/world.js', location.href).href);
        world.zoomWorld(zoom / world.cameraFrame().zoom);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }, target);
      const metadata = await page.evaluate(async () => {
        await document.fonts.ready;
        const { state } = await import(new URL('src/state.js', location.href).href);
        return {
          day: state.day, hour: state.hour, running: state.running, following: state.followId,
          zoom: document.querySelector('#zoomLevel').textContent,
          view: document.querySelector('#worldCanvas').dataset.view,
          labels: document.querySelector('#toggleLabels').getAttribute('aria-pressed'),
        };
      });
      assert.equal(metadata.view, '3d', 'WebGL2 is required for matched captures');
      assert.equal(metadata.day, fixture.town.day);
      assert.equal(metadata.hour, fixture.town.hour);
      assert.equal(metadata.running, false);
      assert.equal(metadata.zoom, target * 100 + '%');
      if (label.includes('profile')) assert.equal(metadata.following, fixture.town.selectedId);
      else assert.equal(metadata.labels, 'false');
      const file = version + '-' + label + '.png';
      await page.screenshot({ path: join(out, file), animations:'disabled' });
      result.shots.push({ file, ...metadata });
      console.log(file, metadata.zoom);
    }

    if (fixture === day) {
      await shot('day');
      result.animation = await measure(page);
      console.log(version, result.animation.fps, 'game frames/s');
    } else {
      await shot(phone ? 'mobile' : 'night');
      await click(page.locator('[data-panel="residents"]'));
      await click(page.locator('#peopleList button').filter({ hasText: 'Cleo' }).first());
      await click(page.locator('#inspectFollowed'));
      await page.locator('#personDetails').filter({ hasText: 'Cleo' }).waitFor();
      // Let the follow camera settle while the actual incident stays paused.
      await page.evaluate(async () => {
        for (let i = 0; i < 36; i++) await new Promise(requestAnimationFrame);
      });
      await shot(phone ? 'mobile-profile' : 'profile');
    }
    assert.deepEqual(errors, [], 'Game errors in ' + version + ': ' + errors.join(', '));
    return result;
  } finally {
    await context.close();
  }
}

async function run() {
  const { PLAYWRIGHT_PATH, CHROMIUM_PATH } = process.env;
  if (PLAYWRIGHT_PATH) assert.ok(isAbsolute(PLAYWRIGHT_PATH), 'Use an absolute PLAYWRIGHT_PATH');
  const { chromium } = createRequire(import.meta.url)(PLAYWRIGHT_PATH || 'playwright');
  const server = createServer((req, res) => {
    const asset = req.method === 'GET' && lookup(req.url);
    if (!asset) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': asset.type, 'Cache-Control': 'no-store' }).end(asset.body);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  let browser;
  try {
    const origin = 'http://127.0.0.1:' + server.address().port;
    browser = await chromium.launch({ headless: true, executablePath: CHROMIUM_PATH });
    const out = values.out ? resolve(values.out) : await mkdtemp(join(tmpdir(), 'willow-qa-'));
    await mkdir(out, { recursive: true });
    console.log('Writing captures to', out);
    const report = { baseline, chromium: browser.version(), platform: process.platform, deviceScaleFactor: 1 };
    for (const version of versions) {
      report[version] = [];
      for (const [fixture, viewport] of [[day, desktop], [night, desktop], [night, mobile]])
        report[version].push(await capture(browser, origin, out, version, fixture, viewport));
    }
    await writeFile(join(out, 'results.json'), JSON.stringify(report, null, 2) + '\n');
    const views = runs => runs.flatMap(r => r.shots.map(({ file, ...m }) => m));
    assert.deepEqual(views(report.after), views(report.before), 'Capture settings differ across builds');
  } finally {
    server.close();
    await browser?.close();
  }
}

if (values.check) console.log('Both snapshots and the legacy fixtures resolved. Browser and server skipped.');
else await run();
