// Revisi 01 Phase R9 — warga tak bernama baru (atlas town_residents) di Aveloria & Liora.
// Jalankan dari root repo: node web/tests/e2e/r9-residents-qa.mjs  (memakai dev server Vite, tidak butuh build)
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

const webRoot = resolve('web');
const outDir = resolve('.dev-cache/test-artifacts/r9');
mkdirSync(outDir, { recursive: true });
const PORT = 4212;
const BASE = `http://127.0.0.1:${PORT}/`;
let server;
async function startServer() {
  server = spawn(process.execPath, [resolve(webRoot, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], { cwd: webRoot, stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('vite dev timeout')), 30000);
    server.stdout.on('data', d => { if (String(d).includes('127.0.0.1') || String(d).includes('localhost')) { clearTimeout(t); res(); } });
    server.on('exit', c => rej(new Error('vite dev exited: ' + c)));
  });
}
const results = [];
const check = (name, ok, detail = '') => { results.push({ ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && detail ? ' -> ' + detail : ''}`); };
const press = async (p, key, n = 1, delay = 70) => { for (let i = 0; i < n; i++) { await p.keyboard.press(key); await p.waitForTimeout(delay); } };
async function dev(page, id) {
  await press(page, 'F9', 1, 250);
  await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 5000 });
  for (let n = 0; n < 40 && !(await page.evaluate(i => window.__tfbt.focus() === `menu:${i}`, id)); n++) await press(page, 'ArrowDown', 1, 40);
  await press(page, 'Enter', 1, 100);
}

try {
  await startServer();
  const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge', headless: true });
  try {
    const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })).newPage();
    await page.addInitScript(() => localStorage.setItem('tfbt.settings.v1', JSON.stringify({ schema: 'settings_v1', values: { text_speed: 'instant', screen_shake: false, reduced_flashes: true } })));
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(BASE + '?qa=1');
    await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 30000 });
    await page.waitForTimeout(600);
    for (const [preset, tag] of [['c2_start', 'aveloria'], ['c2_liora', 'liora']]) {
      await dev(page, `jump:${preset}`);
      await page.waitForFunction(() => window.__tfbt.world(), null, { timeout: 20000 });
      await page.waitForTimeout(2500);
      const list = await page.evaluate(() => window.__tfbt.residents());
      const variants = [...new Set(list.map(r => r.frame))];
      check(`${tag}: warga beratlas dirender (${list.length} sprite)`, list.length >= 4, JSON.stringify(list.slice(0, 5)));
      // datangi beberapa warga dan ambil screenshot (kamera mengikuti pemain)
      const picks = list.filter(r => r.visible).slice(0, 4);
      let k = 0;
      for (const r of picks) {
        await page.evaluate(([x, y]) => window.__tfbt.qa.teleport(x, y), [r.x - 40, r.y + 6]);
        await page.waitForTimeout(900);
        await page.screenshot({ path: `${outDir}/${tag}_${k++}.png` });
      }
      // gerak: warga berpatroli berganti frame jalan dalam 3 detik
      const a = await page.evaluate(() => window.__tfbt.residents().map(r => r.frame + '@' + r.x + ',' + r.y));
      await page.waitForTimeout(3000);
      const b = await page.evaluate(() => window.__tfbt.residents().map(r => r.frame + '@' + r.x + ',' + r.y));
      check(`${tag}: warga beranimasi (frame/posisi berubah)`, a.join('|') !== b.join('|'));
      check(`${tag}: semua frame warga berasal dari kontrak res_<varian>_*`, variants.every(f => /^res_[a-z_]+_(idle|walk)_(down|side|up)_\d$|^res_[a-z_]+_[a-z]+_?[a-z0-9]*$/.test(f)), variants.join(','));
    }
    // Bab III: warga krisis (atlas town_crisis, sel cit_* digambar ulang) — screenshot untuk review visual
    await dev(page, 'jump:c3_start');
    await page.waitForFunction(() => window.__tfbt.world(), null, { timeout: 20000 });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${outDir}/crisis_c3.png` });
    check('Bab III Aveloria krisis termuat (warga krisis)', !!(await page.evaluate(() => window.__tfbt.world())));
    check('0 error konsol', errors.length === 0, errors.join(' | '));
  } finally { await browser.close(); }
} catch (e) { check('harness', false, e.stack ?? String(e)); } finally { server?.kill(); }
const fails = results.filter(r => !r.ok).length;
console.log(`\n${results.length - fails}/${results.length} PASS`);
process.exit(fails ? 1 : 0);
