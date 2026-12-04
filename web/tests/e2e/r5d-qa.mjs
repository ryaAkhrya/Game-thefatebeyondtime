// R5d QA browser: perluasan Liora (F9) + naga Sayap Senja (art baru). Jalankan: node web/tests/e2e/r5d-qa.mjs (dari root repo, setelah build).
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { press, selectMenu } from './battle-helpers.mjs';

const webRoot = resolve('web');
const outDir = resolve('.dev-cache/test-artifacts/r5d');
mkdirSync(outDir, { recursive: true });
const PORT = 4211;
const BASE = `http://127.0.0.1:${PORT}/`;
const CHANNEL = process.env.E2E_CHANNEL ?? 'msedge';
const ONLY = (process.env.R5D_ONLY ?? '').split(',').filter(Boolean);
const want = (k) => !ONLY.length || ONLY.includes(k);
let server;
async function startServer() {
  server = spawn(process.execPath, [resolve(webRoot, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort'], { cwd: webRoot, stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('vite preview timeout')), 20000);
    server.stdout.on('data', d => { if (String(d).includes('127.0.0.1')) { clearTimeout(t); res(); } });
    server.on('exit', c => rej(new Error('vite preview exited: ' + c)));
  });
}
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && detail ? ' -> ' + detail : ''}`); };
const world = page => page.evaluate(() => window.__tfbt.world());
const shot = (page, name) => page.screenshot({ path: resolve(outDir, `${name}.png`) });
const idle = page => page.waitForFunction(() => { const w = window.__tfbt.world(); return w && !w.busy && window.__tfbt.inputLayer() === 'world'; }, null, { timeout: 12000 }).catch(() => undefined);
async function fresh(page) {
  await page.goto(BASE + '?qa=1');
  await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
  await page.waitForTimeout(300);
}
async function devWorld(page, presetId) {
  await press(page, 'F9', 1);
  await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 6000 });
  await selectMenu(page, `jump:${presetId}`);
  await press(page, 'Enter', 1);
  await idle(page);
  await page.waitForTimeout(500);
}
async function hold(page, key, ms) { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); }
const tp = async (page, x, y) => { await page.evaluate(([a, b]) => window.__tfbt.qa.teleport(a, b), [x, y]); await page.waitForTimeout(350); };

try {
  await startServer();
  const browser = await chromium.launch({ channel: CHANNEL, headless: true });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    await context.addInitScript(() => { localStorage.setItem('tfbt.settings.v1', JSON.stringify({ schema: 'settings_v1', values: { text_speed: 'instant' } })); });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

    if (want('liora')) {
      await fresh(page);
      await devWorld(page, 'c2_liora');
      let w = await world(page);
      check('F9: peta Liora 60×45 tile (1920×1440)', w.area === 'liora', `${w.area}`);
      for (const [name, x, y] of [['liora_bridge', 1150, 330], ['liora_east', 1500, 560], ['liora_pen', 1648, 890], ['liora_fields', 470, 960], ['liora_pond', 760, 1260], ['liora_shrine', 982, 560]]) { await tp(page, x, y); await page.waitForTimeout(500); await shot(page, name); }
      // jembatan: menyeberang ke timur
      await tp(page, 1100, 324);
      await hold(page, 'ArrowRight', 3000);
      w = await world(page);
      check('F9: menyeberangi sungai lewat jembatan', w.x > 1290, `${w.x},${w.y}`);
      // sungai menghalangi di luar jembatan
      await tp(page, 1150, 470);
      await hold(page, 'ArrowRight', 1500);
      w = await world(page);
      check('F9: sungai tidak bisa diseberangi di luar jembatan', w.x < 1240, `${w.x},${w.y}`);
      // rumah baru bisa dimasuki
      for (const [door, x, y] of [['lio_house_river', 1592, 289], ['lio_house_herder', 1680, 633], ['lio_house_healer', 1576, 1009]]) {
        await tp(page, x, y);
        await hold(page, 'ArrowUp', 70); await page.waitForTimeout(200);
        const target = (await world(page)).target;
        await press(page, 'Enter', 1);
        const inside = await page.waitForFunction(() => window.__tfbt.activeScenes().includes('InteriorScene'), null, { timeout: 6000 }).then(() => true).catch(() => false);
        await page.waitForTimeout(500);
        await shot(page, `interior_${door}`);
        check(`F9: ${door} bisa dimasuki`, target === `door_${door}` && inside, String(target));
        await hold(page, 'ArrowDown', 1500);
        await page.waitForFunction(() => !window.__tfbt.activeScenes().includes('InteriorScene') && window.__tfbt.inputLayer() === 'world', null, { timeout: 6000 }).catch(() => undefined);
        await page.waitForTimeout(300);
      }
      // kuil kecil: interaksi
      await tp(page, 982, 560);
      await hold(page, 'ArrowUp', 70); await page.waitForTimeout(150);
      check('F9: kuil kecil dua ukiran bisa diperiksa', (await world(page)).target === 'lio_shrine', String((await world(page)).target));
      // keluar selatan baru → Jalan Barat, lalu kembali tiba di ujung selatan
      await tp(page, 480, 1290);
      await page.keyboard.down('ArrowDown');
      await page.waitForFunction(() => window.__tfbt.world()?.area === 'west_road', null, { timeout: 8000 }).catch(() => undefined);
      await page.keyboard.up('ArrowDown');
      await idle(page);
      check('F9: Liora → Jalan Barat lewat tepi selatan baru', (await world(page)).area === 'west_road');
      await tp(page, 70, 472);
      await page.keyboard.down('ArrowLeft');
      await page.waitForFunction(() => window.__tfbt.world()?.area === 'liora', null, { timeout: 8000 }).catch(() => undefined);
      await page.keyboard.up('ArrowLeft');
      await idle(page); await page.waitForTimeout(400);
      w = await world(page);
      await shot(page, 'liora_arrive_south');
      check('F9: Jalan Barat → Liora tiba di ujung selatan jalan desa', w.area === 'liora' && w.y > 1250, `${w.area} ${w.x},${w.y}`);
    }

    check('0 error konsol/pageerror', errors.length === 0, errors.join(' | '));
    await context.close();
  } finally { await browser.close(); }
} finally { server?.kill(); }
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
