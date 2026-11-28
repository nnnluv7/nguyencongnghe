import {chromium} from 'playwright';
import {readFile, stat, mkdir, writeFile} from 'node:fs/promises';
import {resolve, extname, sep} from 'node:path';
import assert from 'node:assert/strict';

// Isolated HTTPS fixture: no production account, profile, score or network writes.
const origin = 'https://ncn-flight.test', root = resolve(process.env.NCN_BUILT_TEST ? 'dist' : 'public');
const out = resolve('artifacts/flight' + (process.env.NCN_BUILT_TEST ? '-built' : ''));
const mime = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2'};
await mkdir(out, {recursive: true});
const browser = await chromium.launch({headless: true}), results = [], errors = [];
let context, page;
async function fixture({width = 1440, height = 1000, touch = false, clock = true, fast = false, baseline = false} = {}) {
  context = await browser.newContext({viewport: {width, height}, hasTouch: touch, isMobile: touch, deviceScaleFactor: 2});
  await context.addInitScript(({fast}) => {
    let flight;
    Object.defineProperty(window, 'NCNFlight', {configurable: true, get: () => flight, set: value => {
      flight = value; const Base = value.Engine;
      value.Engine = class extends Base {constructor(options) {super(options); window.__flight = this;}};
    }});
    localStorage.setItem('ncn-flight-v1', JSON.stringify({normal: 321, muted: true}));
    const proto = CanvasRenderingContext2D.prototype, set = proto.setTransform, draw = proto.drawImage;
    window.__flightFrames = []; window.__flightGradients = 0; window.__flightPaints = 0;
    for (const name of ['createLinearGradient', 'createRadialGradient']) {
      const original = proto[name]; proto[name] = function (...args) {if (this.canvas.id === 'gameCanvas') window.__flightGradients++; return original.apply(this, args);};
    }
    proto.setTransform = function (...args) {if (this.canvas.id === 'gameCanvas') window.__flightPaints++; return set.apply(this, args);};
    proto.drawImage = function (source, ...args) {
      if (this.canvas.id === 'gameCanvas' && source.width === 1536 && source.height === 640 && args[0] <= 0) window.__flightFrames.push({t: performance.now(), x: args[0]});
      return draw.call(this, source, ...args);
    };
    window.__flightDurations = [];
    const raf = fast ? cb => setTimeout(() => cb(performance.now()), 8) : requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => raf(t => {const n = window.__flightPaints, at = performance.now(); cb(t); if (n !== window.__flightPaints) window.__flightDurations.push(performance.now() - at);});
  }, {fast});
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin !== origin) return route.abort();
    const json = (value, status = 200) => route.fulfill({status, contentType: 'application/json', body: JSON.stringify(value)});
    if (url.pathname.endsWith('/ncn-scores')) {
      const action = url.searchParams.get('route');
      if (action === 'profile') return json({profile: {id: 'fixture-only', name: 'Người thử game', avatar: 'preset:🐼', member: false}});
      if (action === 'start') return json({runId: 'fixture-run'});
      if (action === 'score') return json({best: 321, improved: false});
      return json({items: [], total: 0, you: null, nextCursor: null});
    }
    if (url.pathname.startsWith('/.netlify/identity/')) return json(url.pathname.endsWith('/user') ? {msg: 'Unauthorized'} : {disable_signup: false, external: {email: true}}, url.pathname.endsWith('/user') ? 401 : 200);
    if (url.pathname.startsWith('/.netlify/functions/')) return json(url.pathname.endsWith('ncn-billing') ? {user: null} : {items: [], online: 1, total: 1});
    try {
      let path = resolve(root, '.' + decodeURIComponent(url.pathname));
      if (!path.startsWith(root + sep)) throw Error('Outside fixture');
      if (baseline && url.pathname.startsWith('/flappy-bird/')) path = resolve(process.env.NCN_FLIGHT_BASELINE, '.' + url.pathname);
      if ((await stat(path)).isDirectory()) path += '/index.html';
      return route.fulfill({contentType: mime[extname(path)] || 'application/octet-stream', body: await readFile(path)});
    } catch {return route.fulfill({status: 404, body: 'Not found'});}
  });
  page = await context.newPage(); page.on('pageerror', e => errors.push(e.message));
  if (clock) await page.clock.install();
  await page.goto(origin + '/flappy-bird/');
  await page.waitForFunction(() => window.__flight && window.NCNAccount?.state.ready);
  // Install after Playwright's clock shim so it does not replace the requested
  // 125 Hz display cadence with its default 60 Hz requestAnimationFrame.
  if (fast) await page.evaluate(() => {window.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 8);});
  return page;
}
const tick = ms => page.clock.runFor(ms);
const state = () => page.evaluate(() => ({status: __flight.status, y: __flight.player.y, vy: __flight.player.vy, distance: __flight.distance, score: __flight.score, dash: __flight.dashCooldown}));
async function start() {await page.locator('#startButton').click(); await page.waitForFunction(() => __flight.status === 'playing');}
async function check(name, fn) {await fn(); results.push(name); console.log('PASS ' + name);}
async function capture(name) {await page.locator('#gameShell').screenshot({path: out + '/' + name + '.png'});}
try {
  await fixture();
  await check('welcome, controls, cached 3D artwork and bounded pixels fit 320px through desktop', async () => {
    for (const width of [1920, 1440, 1024, 820, 700, 390, 360, 320]) {
      await page.setViewportSize({width, height: width < 700 ? 844 : 1000}); await tick(80);
      const g = await page.evaluate(() => {
        const r = id => document.getElementById(id).getBoundingClientRect().toJSON();
        return {w: innerWidth, page: document.documentElement.scrollWidth, shell: r('gameShell'), start: r('startButton'), daily: r('dailyButton'), pixels: gameCanvas.width * gameCanvas.height};
      });
      assert.ok(g.page <= g.w + 1, JSON.stringify(g)); assert.ok(g.pixels <= 2404000, JSON.stringify(g));
      for (const b of [g.start, g.daily]) assert.ok(b.x >= g.shell.x && b.right <= g.shell.right + 1 && b.y >= g.shell.y && b.bottom <= g.shell.bottom + 1, JSON.stringify(g));
      assert.equal(await page.locator('.ncn-arcade-links a').count(), 8);
      if ([1440, 390].includes(width)) await capture('welcome-' + width);
    }
    assert.equal(await page.locator('#welcomeBest').innerText(), '321');
  });
  await page.setViewportSize({width: 1440, height: 1000}); await tick(80);
  await check('keyboard flap, dash, pause/help and resume preserve live gameplay', async () => {
    await start(); await tick(180); await page.keyboard.press('Space'); assert.ok((await state()).vy < 0);
    await page.keyboard.press('Shift'); assert.ok((await state()).dash > 7.9);
    await page.keyboard.press('p'); const before = await state(); await tick(1500); assert.deepEqual(await state(), before);
    await page.locator('#helpButton').click(); assert.equal(await page.locator('#helpScreen').isVisible(), true);
    await page.keyboard.press('Escape'); await page.locator('#resumeButton').click(); await tick(100); assert.equal((await state()).status, 'playing');
    assert.ok((await state()).distance > before.distance);
  });
  await check('all obstacle types paint with depth, while star rewards and HUD agree', async () => {
    await page.evaluate(() => {
      const e = __flight; e.player.y = 310; e.player.py = 310; e.player.vy = 0;
      e.obstacles = [{kind: 'eagle', x: 530, y: 225, baseY: 225, r: 27, amplitude: 24, extraSpeed: 48, age: 0, phase: 1, group: 1, closest: Infinity}, {kind: 'rock', x: 680, y: 430, baseY: 430, r: 40, amplitude: 10, age: 0, phase: 1, group: 2, closest: Infinity}, {kind: 'bomb', x: 760, y: 170, r: 21, vy: 70, warning: 0, age: 0, group: 3, closest: Infinity}, {kind: 'wall', x: 860, y: 0, w: 78, h: 220, top: true, age: 0, phase: 0, group: 4, closest: Infinity}, {kind: 'wall', x: 860, y: 450, w: 78, h: 190, top: false, age: 0, phase: 0, group: 4, closest: Infinity}];
      for (let i = 0; i < 3; i++) e.addPickup('star', e.player.x + i * 2, e.player.y);
      e.addPickup('shield', 610, 310);
    });
    await tick(120); assert.equal(await page.locator('#starsValue').innerText(), '3');
    assert.equal(await page.locator('#chainTitle').innerText(), 'CHUỖI ×1'); assert.ok((await state()).dash < 6.5);
    await capture('playing-all-characters');
  });
  await check('death and immediate replay reset temporary rewards, retain records and accept input', async () => {
    await tick(2200); assert.equal((await state()).status, 'over'); assert.equal(await page.locator('#retryButton').isVisible(), true);
    assert.match(await page.locator('#chainResult').innerText(), /Bộ 3 sao/);
    await page.locator('#retryButton').click(); await page.waitForFunction(() => __flight.status === 'playing'); await tick(100);
    assert.equal(await page.locator('#starsValue').innerText(), '0'); assert.equal(await page.locator('#chainValue').innerText(), '0 / 3');
    await page.keyboard.press('Space'); assert.ok((await state()).vy < 0);
  });
  await context.close();
  await fixture({width: 390, height: 844, touch: true});
  await check('phone touch/hold/cancel, dash and controls fit the playing viewport', async () => {
    await start(); await tick(100); const box = await page.locator('#gameCanvas').boundingBox();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); assert.ok((await state()).vy < 0);
    await page.dispatchEvent('#gameCanvas', 'pointerdown', {pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, bubbles: true});
    await tick(280); assert.ok((await state()).vy < 0, 'holding keeps flapping');
    await page.dispatchEvent('#gameCanvas', 'pointercancel', {pointerId: 7, pointerType: 'touch', bubbles: true}); await tick(600);
    assert.ok((await state()).vy > 0, 'cancel releases the held flight');
    await page.locator('#dashButton').tap(); assert.ok((await state()).dash > 7.9);
    for (const id of ['dashButton', 'pauseButton', 'chainHUD']) {
      const r = await page.locator('#' + id).boundingBox(); assert.ok(r.x >= 0 && r.x + r.width <= 391 && r.y >= 0 && r.y + r.height <= 845, id + JSON.stringify(r));
    }
    await capture('playing-phone');
    await page.locator('#pauseButton').tap(); await capture('pause-phone');
  });
  await context.close();
  await fixture({fast: true});
  await check('high-refresh scenery interpolates continuously across simulation steps without live gradients', async () => {
    await start();
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 50));
    // The render cadence test holds altitude; keyboard/touch and lethal map
    // boundaries were exercised separately above and in the engine tests.
    await page.evaluate(() => {const step = __flight.update; __flight.update = function (dt, held) {this.player.y = 310; this.player.vy = 0; return step.call(this, dt, held);};});
    await tick(100); await page.evaluate(() => {__flightFrames = []; __flightGradients = 0;}); await tick(360);
    const frames = await page.evaluate(() => __flightFrames); assert.ok(frames.length >= 40, 'refresh samples: ' + JSON.stringify({frames, state: await state()}));
    for (let i = 2; i < frames.length; i++) {
      const a = frames[i - 1], b = frames[i];
      assert.ok(b.x < a.x, 'background moves on every refresh');
      assert.ok(Math.abs((b.x - a.x) / (b.t - a.t) + .012375) < .00001, JSON.stringify({a, b}));
    }
    assert.equal(await page.evaluate(() => __flightGradients), 0, 'no sky/actor gradients on the main frame');
  });
  if (!process.env.NCN_BUILT_TEST) await check('every parallax wrap is pixel-continuous and scenery buffers stay bounded', async () => {
    const deltas = await page.evaluate(async () => {
      const {FlightPainter} = await import('/flappy-bird/render.js');
      const canvas = document.createElement('canvas'), painter = new FlightPainter(canvas); painter.resize(1080, 1080, 640);
      const c = canvas.getContext('2d'), differences = [];
      for (const speed of [.055, .09, .19, .34, .55]) {
        const period = speed === .055 ? 1536 : speed === .55 ? 512 : 1024, wrap = period / speed;
        painter.skyPaint(wrap - .01); const a = c.getImageData(0, 0, 1080, 640).data;
        painter.skyPaint(wrap + .01); const b = c.getImageData(0, 0, 1080, 640).data;
        let sum = 0; for (let i = 0; i < a.length; i += 4) sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
        differences.push(sum / (1080 * 640 * 3));
      }
      for (let i = 20; i < 200; i++) painter.wallPaint({x: 800, y: 0, h: i, w: 78, top: true}, 1);
      return {differences, walls: painter.wallCache.size};
    });
    assert.ok(deltas.differences.every(x => x < .08), JSON.stringify(deltas)); assert.ok(deltas.walls <= 32);
  });
  await context.close();
  await check('a six-times slower CPU keeps the new scene within a 60Hz frame budget', async () => {
    const runs = [];
    for (const baseline of process.env.NCN_FLIGHT_BASELINE ? [true, false] : [false]) {
      await fixture({width: 390, height: 844, touch: true, clock: false, baseline});
      const session = await context.newCDPSession(page); await session.send('Emulation.setCPUThrottlingRate', {rate: 6});
      await page.evaluate(() => {__flightDurations = []; __flightGradients = 0;});
      await page.waitForFunction(() => __flightDurations.length >= 90, undefined, {timeout: 15000});
      const result = await page.evaluate(() => {const a = __flightDurations.slice(5).sort((a, b) => a - b); return {frames: a.length, median: a[Math.floor(a.length * .5)], p95: a[Math.floor(a.length * .95)], gradients: __flightGradients};});
      runs.push({baseline, ...result});
      if (!baseline) {assert.ok(result.p95 < 16.7, JSON.stringify(result)); assert.equal(result.gradients, 0);}
      await context.close();
    }
    await writeFile(out + '/performance.json', JSON.stringify(runs, null, 2)); console.log('PERFORMANCE ' + JSON.stringify(runs));
  });
  assert.deepEqual(errors, []); await writeFile(out + '/results.json', JSON.stringify(results, null, 2));
} finally {await browser.close();}
