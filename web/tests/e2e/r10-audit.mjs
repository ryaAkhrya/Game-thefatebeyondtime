// Revisi 01 Phase R10 — audit visual dunia: screenshot tiap area dari beberapa titik (dev server, tanpa build).
// Jalankan dari root repo: node web/tests/e2e/r10-audit.mjs   (AREAS=c1_start,... untuk sebagian)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

const webRoot = resolve('web');
const outDir = resolve(process.env.OUT ?? '.dev-cache/test-artifacts/r10-audit');
mkdirSync(outDir, { recursive: true });
const PORT = 4213;
const BASE = `http://127.0.0.1:${PORT}/`;
const AREAS = (process.env.AREAS ?? 'c1_start,c1_mournfang,c1_aveloria,c2_west_road,c2_liora,c2_forest2,c3_start,c3_temple,c4_start').split(',');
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
async function dev(page, id) {
  await press(page, 'F9', 1, 250);
  await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 5000 });
  for (let n = 0; n < 40 && !(await page.evaluate(i => window.__tfbt.focus() === `menu:${i}`, id)); n++) await press(page, 'ArrowDown', 1, 40);
  await press(page, 'Enter', 1, 100);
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
    for (const preset of AREAS) {
      await dev(page, `jump:${preset}`);
      await page.waitForFunction(() => window.__tfbt.world(), null, { timeout: 20000 });
      await page.waitForTimeout(2500);
      const w = await page.evaluate(() => window.__tfbt.world());
      report[preset] = { area: w.area, map: [w.cam.bw, w.cam.bh], spawn: [w.x, w.y] };
      await page.screenshot({ path: `${outDir}/${preset}_spawn.png` });
      const grid = await page.evaluate(() => window.__tfbt.qa.grid?.(16) ?? null).catch(() => null);
      // titik sampel: sel lantai yang bisa dipijak, tersebar merata
      const pts = [];
      if (grid && grid.data) {
        const free = [];
        for (let j = 0; j < grid.rows; j++) for (let i = 0; i < grid.cols; i++) if (grid.data[j * grid.cols + i] === '1') free.push([i * grid.cell + grid.cell / 2, j * grid.cell + grid.cell / 2]);
        for (let k = 1; k <= 3; k++) { const p = free[Math.floor((free.length * k) / 4)]; if (p) pts.push(p); }
      }
      let k = 0;
      for (const [x, y] of pts) {
        await page.evaluate(([x, y]) => window.__tfbt.qa.teleport(x, y), [x, y]);
        await page.waitForTimeout(800);
        await page.screenshot({ path: `${outDir}/${preset}_${k++}.png` });
      }
    }
  } finally { await browser.close(); }
} catch (e) { errors.push('harness: ' + (e.stack ?? e)); } finally { server?.kill(); }
writeFileSync(`${outDir}/report.json`, JSON.stringify({ report, errors }, null, 2));
console.log(JSON.stringify(report, null, 1));
console.log('errors:', errors.length, errors.slice(0, 3).join(' | '));
