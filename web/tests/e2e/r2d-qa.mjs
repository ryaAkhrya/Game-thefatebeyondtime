// Revision 01 Phase R2d — intro sinematik Veyrath + dialog Oathguard (via preset F9, seperti GD akan memainkannya).
// Jalankan dari root repo setelah build: node web/tests/e2e/r2d-qa.mjs
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { press, selectMenu } from './battle-helpers.mjs';

const webRoot = resolve('web');
const outDir = resolve('.dev-cache/test-artifacts/r2d');
mkdirSync(outDir, { recursive: true });
const PORT = 4205;
const BASE = `http://127.0.0.1:${PORT}/`;
const CHANNEL = process.env.E2E_CHANNEL ?? 'msedge';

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

async function devWorld(page, presetId) {
  await press(page, 'F9', 1);
  await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 6000 });
  await selectMenu(page, `jump:${presetId}`);
  await press(page, 'Enter', 1);
  await page.waitForFunction(() => { const w = window.__tfbt.world(); return w && !w.busy && window.__tfbt.inputLayer() === 'world'; }, null, { timeout: 12000 });
  await page.waitForTimeout(500);
}
/** Tahan tombol arah sampai kondisi terpenuhi (maks ms). */
async function walkUntil(page, key, fn, ms = 6000) {
  await page.keyboard.down(key);
  try { await page.waitForFunction(fn, null, { timeout: ms }); } finally { await page.keyboard.up(key); }
}
/** Tekan Enter melewati dialog sampai `fn` benar; screenshot baris dengan id tertentu. */
async function advanceUntil(page, fn, shots = {}, max = 40) {
  for (let i = 0; i < max; i++) {
    if (await page.evaluate(fn)) return true;
    const d = (await world(page))?.dialogue;
    if (d && shots[d.line] && d.state !== 'typing') { await page.screenshot({ path: shots[d.line] }); delete shots[d.line]; }
    await press(page, 'Enter', 1);
    await page.waitForTimeout(450);
  }
  return page.evaluate(fn);
}

try {
  await startServer();
  const browser = await chromium.launch({ channel: CHANNEL, headless: true });
  try {
    const errors = [];
    const [width, height] = [1920, 1080];
    const tag = `${width}x${height}`;
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    await context.addInitScript(() => {
      localStorage.setItem('tfbt.settings.v1', JSON.stringify({ schema: 'settings_v1', values: { text_speed: 'instant', screen_shake: true, reduced_flashes: false } }));
    });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
    await page.goto(BASE + '?qa=1');
    await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
    await page.waitForTimeout(350);

    // ---- Veyrath
    await devWorld(page, 'c2_veyrath_intro');
    let w = await world(page);
    check(`${tag} Veyrath: sebelum intro tampak sebagai zirah tertancap (redup)`, w.chapter2?.veyrathDormant === true, JSON.stringify(w.chapter2));
    await page.screenshot({ path: resolve(outDir, `veyrath_dormant_${width}.png`) });
    await walkUntil(page, 'ArrowRight', () => window.__tfbt.world()?.log.includes('bossIntro:veyrath:start'));
    await page.waitForFunction(() => (window.__tfbt.world()?.chapter2?.veyrathFog ?? 0) > 0, null, { timeout: 4000 });
    await page.waitForTimeout(1300);
    await page.screenshot({ path: resolve(outDir, `veyrath_fog_pan_${width}.png`) });
    await page.waitForFunction(() => (window.__tfbt.world()?.nameplates ?? []).length > 0, null, { timeout: 8000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: resolve(outDir, `veyrath_nameplate_${width}.png`) });
    w = await world(page);
    check(`${tag} Veyrath: plakat nama "Penjaga yang Tak Pulang"`, w.nameplates.includes('Veyrath|Penjaga yang Tak Pulang'), JSON.stringify(w.nameplates));
    check(`${tag} Veyrath: sudah bangkit (tidak redup)`, w.chapter2?.veyrathDormant === false);
    await page.waitForFunction(() => window.__tfbt.world()?.dialogue?.script === 'C2-07-INTRO', null, { timeout: 8000 });
    const ok = await advanceUntil(page, () => window.__tfbt.activeScenes().includes('BattleScene'), {
      'C2-07-X001': resolve(outDir, `veyrath_line_foe_${width}.png`),
      'C2-07-L004': resolve(outDir, `veyrath_line_torvan_${width}.png`),
    });
    check(`${tag} Veyrath: dialog selesai lalu battle boss dimulai`, ok);
    await page.waitForFunction(() => window.__tfbt.battle()?.encounter === 'veyrath', null, { timeout: 12000 });
    const st = await page.evaluate(() => window.__tfbt.state());
    check(`${tag} Veyrath: flag intro tercatat (kekalahan berikut tanpa sinematik ulang)`, st.flags['c2.veyrath_intro_seen'] === true);

    // ---- Oathguard
    await devWorld(page, 'c3_oathguard');
    await walkUntil(page, 'ArrowLeft', () => window.__tfbt.world()?.dialogue?.script === 'R2D-OATHGUARD', 6000);
    w = await world(page);
    check(`${tag} Oathguard: dialog menggantikan toast "Sosok berzirah"`, w.dialogue?.script === 'R2D-OATHGUARD' && !String(w.toast).includes('Sosok berzirah'), JSON.stringify(w.dialogue));
    const ok2 = await advanceUntil(page, () => window.__tfbt.activeScenes().includes('BattleScene'), {
      'R2D-O-01': resolve(outDir, `oathguard_line_foe_${width}.png`),
      'R2D-O-06': resolve(outDir, `oathguard_line_velthia_${width}.png`),
    });
    check(`${tag} Oathguard: dialog selesai lalu battle Oathguard`, ok2);
    await page.waitForFunction(() => window.__tfbt.battle()?.encounter === 'temple_oathguard', null, { timeout: 12000 });
    check('0 error konsol/pageerror', errors.length === 0, errors.join(' | '));
    await context.close();
  } finally { await browser.close(); }
} finally { server?.kill(); }
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
