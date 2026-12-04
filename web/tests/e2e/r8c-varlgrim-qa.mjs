// Revisi 01 Phase R8c — Varlgrim battle baru di battle sungguhan (Bab IV).
// Jalankan dari root repo: node web/tests/e2e/r8c-varlgrim-qa.mjs  (butuh build)
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { battle, press, ready } from './battle-helpers.mjs';

const webRoot = resolve('web');
const outDir = resolve('.dev-cache/test-artifacts/r8c');
mkdirSync(outDir, { recursive: true });
const PORT = 4211;
const BASE = `http://127.0.0.1:${PORT}/`;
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
const check = (name, ok, detail = '') => { results.push({ ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && detail ? ' -> ' + detail : ''}`); };
async function dev(page, id) {
  await press(page, 'F9');
  await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 5000 });
  for (let n = 0; n < 40 && !(await page.evaluate(i => window.__tfbt.focus() === `menu:${i}`, id)); n++) await press(page, 'ArrowDown');
  await press(page, 'Enter');
}

try {
  await startServer();
  const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge', headless: true });
  try {
    for (const vp of [{ width: 1920, height: 1080 }, { width: 1366, height: 768 }]) {
      const tag = `${vp.width}`;
      const page = await (await browser.newContext({ viewport: vp, deviceScaleFactor: 1 })).newPage();
      await page.addInitScript(() => localStorage.setItem('tfbt.settings.v1', JSON.stringify({ schema: 'settings_v1', values: { text_speed: 'instant', screen_shake: false, reduced_flashes: true } })));
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(BASE + '?qa=1');
      await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
      await page.waitForTimeout(400);
      await dev(page, 'jump:c4_varlgrim');
      await page.waitForFunction(() => window.__tfbt.battle(), null, { timeout: 15000 });
      await ready(page);
      await page.waitForTimeout(800);
      let b = await battle(page);
      check(`${tag}: Varlgrim di panggung, menapak di garis tanahnya (y == groundY)`, !!b.sprites.C04 && b.sprites.C04.y === b.sprites.C04.groundY, JSON.stringify(b.sprites.C04));
      await page.screenshot({ path: `${outDir}/${tag}_idle.png` });
      await dev(page, 'god_mode'); await press(page, 'Escape');
      await page.waitForFunction(() => window.__tfbt.inputLayer() === 'battle', null, { timeout: 5000 });
      const seen = new Set();
      for (let t = 0; t < 10 && seen.size < 3; t++) {
        await ready(page); b = await battle(page);
        if (b.outcome) break;
        await press(page, 'ArrowDown', 2); await press(page, 'Enter');
        for (let i = 0; i < 300; i++) {
          b = await battle(page);
          const f = String(b.sprites.C04.frame);
          if (['2', '3', '10', '11', '12'].includes(f) && !seen.has(f)) { seen.add(f); await page.screenshot({ path: `${outDir}/${tag}_frame${f}.png` }); }
          if (!b.locked && b.actors.find(a => a.id === b.order[b.cursor])?.side === 'player') break;
          await page.waitForTimeout(15);
        }
      }
      check(`${tag}: pose khusus/serang Varlgrim diputar di battle (${[...seen].join(',')})`, seen.size >= 2);
      check(`${tag}: 0 error konsol`, errors.length === 0, errors.join(' | '));
      await page.context().close();
    }
  } finally { await browser.close(); }
} catch (e) { check('harness', false, e.stack ?? String(e)); } finally { server?.kill(); }
const fails = results.filter(r => !r.ok).length;
console.log(`\n${results.length - fails}/${results.length} PASS`);
process.exit(fails ? 1 : 0);
