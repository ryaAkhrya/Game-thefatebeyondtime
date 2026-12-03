// Revision 01 — R5 (art spesifik + Main Menu): screenshot review + cek fungsional.
// Jalankan dari root repo setelah build: node web/tests/e2e/r5-qa.mjs   (filter: R5_ONLY=title,gate,town,liora,battle)
// R5_OUT=nama-folder untuk menyimpan ke .dev-cache/test-artifacts/<nama> (mis. r5-baseline sebelum perubahan).
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { press, selectMenu } from './battle-helpers.mjs';

const webRoot = resolve('web');
const outDir = resolve('.dev-cache/test-artifacts', process.env.R5_OUT ?? 'r5');
mkdirSync(outDir, { recursive: true });
const PORT = 4215;
const BASE = `http://127.0.0.1:${PORT}/`;
const CHANNEL = process.env.E2E_CHANNEL ?? 'msedge';
const ONLY = (process.env.R5_ONLY ?? '').split(',').filter(Boolean);
const want = k => !ONLY.length || ONLY.includes(k);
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
async function fresh(page) {
  await page.goto(BASE + '?qa=1');
  await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
  await page.waitForTimeout(300);
}
async function dev(page, presetId, battle = false) {
  await press(page, 'F9', 1);
  await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 6000 });
  await selectMenu(page, `jump:${presetId}`);
  await press(page, 'Enter', 1);
  if (battle) await page.waitForFunction(() => window.__tfbt.activeScenes().includes('BattleScene') && window.__tfbt.inputLayer() === 'battle', null, { timeout: 20000 });
  else {
    // lewati dialog pembuka preset (mis. gerbang Aveloria) sampai dunia bebas
    for (let i = 0; i < 80; i++) {
      const s = await page.evaluate(() => { const w = window.__tfbt.world(); return { w: !!w, busy: w?.busy, dlg: !!w?.dialogue, layer: window.__tfbt.inputLayer() }; });
      if (s.w && !s.busy && s.layer === 'world') break;
      if (s.dlg || s.layer === 'dialogue') await press(page, 'Enter');
      await page.waitForTimeout(250);
    }
  }
  await page.waitForTimeout(900);
}
const tp = async (page, x, y) => { await page.evaluate(([tx, ty]) => window.__tfbt.qa.teleport(tx, ty), [x, y]); await page.waitForTimeout(600); };

try {
  await startServer();
  const browser = await chromium.launch({ channel: CHANNEL, headless: true });
  const errors = [];
  try {
    for (const vp of [{ width: 1920, height: 1080 }, { width: 1366, height: 768 }]) {
      const tag = vp.width;
      const context = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
      await context.addInitScript(() => { localStorage.setItem('tfbt.settings.v1', JSON.stringify({ schema: 'settings_v1', values: { text_speed: 'instant' } })); });
      const page = await context.newPage();
      page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
      page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

      if (want('title')) {
        await fresh(page);
        await page.waitForTimeout(2600); // intro fade
        await shot(page, `title_${tag}`);
        check(`title ${tag} tampil`, (await page.evaluate(() => window.__tfbt.activeScenes())).includes('TitleScene'));
      }
      if (tag !== 1920) { await context.close(); continue; } // dunia & battle cukup satu resolusi
      if (want('gate')) {
        await fresh(page);
        await dev(page, 'c1_aveloria');
        await shot(page, `gate_spawn_${tag}`);
        await tp(page, 640, 1330);
        await shot(page, `gate_south_${tag}`);
      }
      if (want('town')) {
        await fresh(page);
        await dev(page, 'c2_start');
        await tp(page, 520, 940);
        await shot(page, `town_plaza_${tag}`);
        await tp(page, 340, 930);
        await shot(page, `town_derria_${tag}`);
        await tp(page, 760, 760);
        await shot(page, `town_east_${tag}`);
      }
      if (want('liora')) {
        await fresh(page);
        await dev(page, 'c2_liora');
        await shot(page, `liora_${tag}`);
      }
      if (want('battle')) {
        await fresh(page);
        await dev(page, 'c3_chronolith', true);
        await shot(page, `battle_velthia_${tag}`);
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
  check('tanpa error konsol/pageerror', errors.length === 0, errors.slice(0, 5).join(' | '));
} catch (e) {
  check('skrip selesai tanpa exception', false, String(e?.stack ?? e));
} finally {
  server?.kill();
}
const fails = results.filter(r => !r.ok).length;
console.log(`\n${results.length - fails}/${results.length} PASS  -> ${outDir}`);
process.exit(fails ? 1 : 0);
