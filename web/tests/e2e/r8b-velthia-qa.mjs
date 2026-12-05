// Revisi 01 Phase R8b — Velthia battle baru di battle sungguhan (Chronolith, Bab III).
// Jalankan dari root repo: node web/tests/e2e/r8b-velthia-qa.mjs  (butuh build)
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { battle, press, ready } from './battle-helpers.mjs';

const webRoot = resolve('web');
const outDir = resolve('.dev-cache/test-artifacts/r8b');
mkdirSync(outDir, { recursive: true });
const PORT = 4209;
// R11c: indeks pose serang/rapal dibaca dari atlas aktif (dulu dikunci '3' = cast R8)
const C02 = JSON.parse(readFileSync(resolve(webRoot, 'public/assets/battle/C02_BATTLE_R11.json'), 'utf8'));
const STRIKE = new Set(['attack', 'cast'].flatMap(k => (C02.sequences?.[k]?.frames ?? [k]).map(f => String(C02.frames[f].index_0_based))));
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
      await dev(page, 'jump:c3_chronolith');
      await page.waitForFunction(() => window.__tfbt.battle(), null, { timeout: 15000 });
      await ready(page);
      await page.waitForTimeout(600);
      let b = await battle(page);
      check(`${tag}: Velthia ada di panggung`, !!b.sprites.C02, Object.keys(b.sprites).join(','));
      check(`${tag}: Velthia menapak di garis tanah lajurnya sendiri (y == groundY)`, b.sprites.C02.y === b.sprites.C02.groundY, JSON.stringify(b.sprites.C02));
      await page.screenshot({ path: `${outDir}/${tag}_idle.png` });
      // giliran: Yaric bertahan sampai giliran Velthia, lalu Velthia menyerang (pose cast)
      for (let g = 0; g < 6; g++) {
        await ready(page); b = await battle(page);
        const cur = b.order[b.cursor];
        if (cur === 'C02') break;
        await press(page, 'ArrowDown', 2); await press(page, 'Enter'); // Bertahan
      }
      await ready(page); b = await battle(page);
      check(`${tag}: giliran Velthia tercapai`, b.order[b.cursor] === 'C02', b.order[b.cursor]);
      await press(page, 'Enter'); await page.waitForTimeout(150); await press(page, 'Enter');
      let castShot = false;
      for (let i = 0; i < 80 && !castShot; i++) {
        b = await battle(page);
        if (STRIKE.has(String(b.sprites.C02.frame))) { await page.screenshot({ path: `${outDir}/${tag}_cast.png` }); castShot = true; }
        await page.waitForTimeout(15);
      }
      check(`${tag}: pose cast Velthia diputar`, castShot);
      check(`${tag}: 0 error konsol`, errors.length === 0, errors.join(' | '));
      await page.context().close();
    }
  } finally { await browser.close(); }
} catch (e) { check('harness', false, e.stack ?? String(e)); } finally { server?.kill(); }
const fails = results.filter(r => !r.ok).length;
console.log(`\n${results.length - fails}/${results.length} PASS`);
process.exit(fails ? 1 : 0);
