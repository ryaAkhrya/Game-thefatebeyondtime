// Revisi 01 Phase R7 — Ending lewat Mode Developer (F9) + adegan jalan modern.
// Jalankan dari root repo: node web/tests/e2e/r7-ending-qa.mjs  (butuh `npm --prefix web run build` dulu)
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright-core';

const webRoot = resolve('web');
const outDir = resolve('.dev-cache/test-artifacts/r7');
mkdirSync(outDir, { recursive: true });
const PORT = 4207;
const BASE = `http://127.0.0.1:${PORT}/`;
const CHANNEL = process.env.E2E_CHANNEL ?? 'msedge';

let server;
async function startServer() {
  server = spawn(process.execPath, [resolve(webRoot, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort'], {
    cwd: webRoot, stdio: ['ignore', 'pipe', 'pipe'],
  });
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('vite preview timeout')), 20000);
    server.stdout.on('data', d => { if (String(d).includes('127.0.0.1')) { clearTimeout(t); res(); } });
    server.on('exit', c => rej(new Error('vite preview exited: ' + c)));
  });
}

const press = async (p, key, n = 1, delay = 100) => {
  for (let i = 0; i < n; i++) { await p.keyboard.press(key); await p.waitForTimeout(delay); }
};
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && detail ? ' -> ' + detail : ''}`);
};

async function devJump(page, presetId) {
  await press(page, 'F9', 1, 250);
  await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 5000 });
  for (let n = 0; n < 40 && !(await page.evaluate(id => window.__tfbt.focus() === `menu:jump:${id}`, presetId)); n++) await press(page, 'ArrowDown', 1, 40);
  await press(page, 'Enter', 1, 100);
}

/** Hash screenshot (kanvas WebGL tidak bisa dibaca lewat drawImage). */
const shot = async (page, path) => createHash('sha1').update(await page.screenshot({ path })).digest('hex').slice(0, 10);

/** Mainkan Ending replay sampai `complete`, rekam hash & screenshot tiap beat. */
async function runEnding(page, tag, errors) {
  await page.waitForFunction(() => window.__tfbt.ending()?.step === 'era', null, { timeout: 10000 });
  const seen = new Map();
  const started = Date.now();
  let lastStep = '';
  while (Date.now() - started < 240000) {
    const s = await page.evaluate(() => window.__tfbt.ending());
    if (!s) break;
    if (s.step !== lastStep && !s.changing && s.time > 1500) {
      lastStep = s.step;
      const key = s.step === 'credits' ? `credits${s.creditIndex}` : s.step;
      if (!seen.has(key)) {
        await page.waitForTimeout(s.step === 'walk' ? 200 : 600);
        seen.set(key, await shot(page, `${outDir}/${tag}_${key}.png`));
      }
    }
    if (s.step === 'credits' && s.creditIndex > 0 && !seen.has(`credits${s.creditIndex}`) && s.time > 1500) { lastStep = ''; continue; }
    if (s.step === 'complete') { if (s.time > 1500) break; await page.waitForTimeout(300); continue; }
    if (s.step === 'walk') { await page.keyboard.down('ArrowRight'); await page.waitForTimeout(400); await page.keyboard.up('ArrowRight'); if ((await page.evaluate(() => window.__tfbt.ending().x)) >= 398) await press(page, 'Enter', 1, 200); continue; }
    await press(page, 'Enter', 1, 250);
  }
  const final = await page.evaluate(() => window.__tfbt.ending());
  check(`${tag}: mencapai beat complete`, final?.step === 'complete', JSON.stringify(final));
  const hashes = [...seen.values()];
  const unique = new Set(hashes).size;
  check(`${tag}: render tidak beku (${unique} gambar unik dari ${hashes.length} beat)`, hashes.length >= 12 && unique >= hashes.length - 2, [...seen.entries()].map(([k, v]) => `${k}:${v}`).join(' '));
  check(`${tag}: 0 error konsol`, errors.length === 0, errors.join(' | '));
  return seen;
}

try {
  await startServer();
  const browser = await chromium.launch({ channel: CHANNEL, headless: true });
  try {
    for (const from of (process.env.FROM ?? 'title,world,battle,ending').split(',')) {
      const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      await context.addInitScript(() => {
        localStorage.setItem('tfbt.settings.v1', JSON.stringify({ schema: 'settings_v1', values: { text_speed: 'instant', screen_shake: false, reduced_flashes: true } }));
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(BASE + '?qa=1');
      await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
      await page.waitForTimeout(500);
      if (from === 'world') {
        await devJump(page, 'c4_start');
        await page.waitForFunction(() => window.__tfbt.activeScenes().includes('WorldScene') && window.__tfbt.world(), null, { timeout: 15000 });
        await page.waitForTimeout(1500);
      }
      if (from === 'battle') {
        await devJump(page, 'c4_varlgrim');
        await page.waitForFunction(() => window.__tfbt.battle(), null, { timeout: 15000 });
        await page.waitForTimeout(2500);
      }
      if (from === 'ending') {
        // Lompat ke Ending dua kali: kedua kalinya dari dalam EndingScene (mid-beat).
        await devJump(page, 'ending');
        await page.waitForFunction(() => window.__tfbt.ending()?.step === 'era', null, { timeout: 10000 });
        await page.waitForTimeout(6500);
      }
      await devJump(page, 'ending');
      await runEnding(page, `from_${from}`, errors);
      await context.close();
    }
  } finally {
    await browser.close();
  }
} catch (e) {
  check('harness', false, e.stack ?? String(e));
} finally {
  server?.kill();
}
const fails = results.filter(r => !r.ok).length;
console.log(`\n${results.length - fails}/${results.length} PASS`);
process.exit(fails ? 1 : 0);
