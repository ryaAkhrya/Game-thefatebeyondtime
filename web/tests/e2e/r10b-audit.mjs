// Revisi 01 Phase R10b — audit visual interior (11 ruangan) + Warden Fortress (dev server, tanpa build).
// Jalankan dari root repo: node web/tests/e2e/r10b-audit.mjs   (OUT=... untuk folder lain, PART=interiors|fortress)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

const webRoot = resolve('web');
const outDir = resolve(process.env.OUT ?? '.dev-cache/test-artifacts/r10b-audit');
mkdirSync(outDir, { recursive: true });
const PORT = 4214;
const BASE = `http://127.0.0.1:${PORT}/`;
const PART = process.env.PART ?? 'interiors,fortress';
// [preset, interior id, door x, door y, face]
const ROOMS = [
  ['c2_start', 'ave_home1', 248, 832, 'up'], ['c2_start', 'ave_home2', 240, 960, 'down'], ['c2_start', 'ave_inn', 1040, 944, 'down'], ['c2_start', 'ave_archive', 976, 792, 'up'],
  ['c2_liora', 'lio_house_nw', 232, 280, 'up'], ['c2_liora', 'lio_house_ne', 728, 280, 'up'], ['c2_liora', 'lio_house_sw', 232, 512, 'up'], ['c2_liora', 'lio_house_se', 736, 512, 'up'],
  ['c2_liora', 'lio_house_river', 1592, 280, 'up'], ['c2_liora', 'lio_house_herder', 1680, 624, 'up'], ['c2_liora', 'lio_house_healer', 1576, 1000, 'up'],
];
let server;
async function startServer() {
  server = spawn(process.execPath, [resolve(webRoot, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], { cwd: webRoot, stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('vite dev timeout')), 30000);
    server.stdout.on('data', d => { if (/127\.0\.0\.1|localhost/.test(String(d))) { clearTimeout(t); res(); } });
    server.on('exit', c => rej(new Error('vite dev exited: ' + c)));
  });
}
const press = async (p, key, n = 1, delay = 60) => { for (let i = 0; i < n; i++) { await p.keyboard.press(key); await p.waitForTimeout(delay); } };
const hold = async (p, key, ms) => { await p.keyboard.down(key); await p.waitForTimeout(ms); await p.keyboard.up(key); };
async function dev(page, id) {
  await press(page, 'F9', 1, 250);
  await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 5000 });
  for (let n = 0; n < 40 && !(await page.evaluate(i => window.__tfbt.focus() === `menu:${i}`, id)); n++) await press(page, 'ArrowDown', 1, 40);
  await press(page, 'Enter', 1, 100);
  await page.waitForFunction(() => window.__tfbt.world(), null, { timeout: 20000 });
  await page.waitForTimeout(1800);
}
const report = {};
const errors = [];
try {
  await startServer();
  const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge', headless: true });
  try {
    const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })).newPage();
    await page.addInitScript(() => localStorage.setItem('tfbt.settings.v1', JSON.stringify({ schema: 'settings_v1', values: { text_speed: 'instant', screen_shake: false, reduced_flashes: true } })));
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(BASE + '?qa=1');
    await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 30000 });
    await page.waitForTimeout(600);
    if (PART.includes('interiors')) {
      let preset = null;
      for (const [p, id, x, y, face] of ROOMS) {
        if (p !== preset) { await dev(page, `jump:${p}`); preset = p; }
        const stand = face === 'down' ? [x, y - 18] : [x, y + 9];
        await page.evaluate(([x, y]) => window.__tfbt.qa.teleport(x, y), stand);
        await page.waitForTimeout(250);
        await hold(page, face === 'down' ? 'ArrowDown' : 'ArrowUp', 70);
        await page.waitForTimeout(200);
        await press(page, 'Enter', 1);
        const inside = await page.waitForFunction(() => window.__tfbt.activeScenes().includes('InteriorScene'), null, { timeout: 6000 }).then(() => true).catch(() => false);
        await page.waitForTimeout(900);
        await page.screenshot({ path: `${outDir}/int_${id}.png` });
        report[id] = { inside, state: inside ? await page.evaluate(() => window.__tfbt.interior()) : null };
        if (inside) {
          await hold(page, 'ArrowDown', 1500);
          await page.waitForFunction(() => !window.__tfbt.activeScenes().includes('InteriorScene') && window.__tfbt.inputLayer() === 'world', null, { timeout: 6000 }).catch(() => undefined);
          await page.waitForTimeout(300);
        }
      }
    }
    if (PART.includes('fortress')) {
      await dev(page, 'jump:c4_start');
      const w = await page.evaluate(() => window.__tfbt.world());
      report.fortress = { area: w.area, map: [w.cam.bw, w.cam.bh], spawn: [w.x, w.y] };
      await page.screenshot({ path: `${outDir}/fort_spawn.png` });
      const grid = await page.evaluate(() => window.__tfbt.qa.grid?.(16) ?? null).catch(() => null);
      const pts = [];
      if (grid && grid.data) {
        const free = [];
        for (let j = 0; j < grid.rows; j++) for (let i = 0; i < grid.cols; i++) if (grid.data[j * grid.cols + i] === '1') free.push([i * grid.cell + grid.cell / 2, j * grid.cell + grid.cell / 2]);
        for (let k = 1; k <= 7; k++) { const p = free[Math.floor((free.length * k) / 8)]; if (p) pts.push(p); }
      }
      let k = 0;
      for (const [x, y] of pts) {
        await page.evaluate(([x, y]) => window.__tfbt.qa.teleport(x, y), [x, y]);
        await page.waitForTimeout(700);
        await page.screenshot({ path: `${outDir}/fort_${k++}.png` });
      }
      report.fortressPts = pts;
    }
  } finally { await browser.close(); }
} catch (e) { errors.push('harness: ' + (e.stack ?? e)); } finally { server?.kill(); }
writeFileSync(`${outDir}/report.json`, JSON.stringify({ report, errors }, null, 2));
console.log(JSON.stringify(report, null, 1));
console.log('errors:', errors.length, errors.slice(0, 3).join(' | '));
