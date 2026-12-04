// Revisi 01 Phase R8a — profil gerak serangan & tempo battle (browser).
// Jalankan dari root repo: node web/tests/e2e/r8a-motion-qa.mjs  (butuh `npm --prefix web run build` dulu)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { battle, press, ready, selectMenu } from './battle-helpers.mjs';

const webRoot = resolve('web');
const outDir = resolve('.dev-cache/test-artifacts/r8a');
mkdirSync(outDir, { recursive: true });
const PORT = 4208;
const BASE = `http://127.0.0.1:${PORT}/`;
const CHANNEL = process.env.E2E_CHANNEL ?? 'msedge';
const ENCOUNTERS = (process.env.ENC ?? 'wild_m01e,wild_m11,wild_m10_m02,bandit_ambush,bandit_chief,wild_m03e').split(',');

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

async function godMode(page) {
  await press(page, 'F9');
  await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 5000 });
  for (let n = 0; n < 40 && !(await page.evaluate(() => window.__tfbt.focus() === 'menu:god_mode')); n++) await press(page, 'ArrowDown');
  await press(page, 'Enter'); await press(page, 'Escape');
  await page.waitForFunction(() => window.__tfbt.inputLayer() === 'battle', null, { timeout: 5000 });
}

/** Rekam gerak musuh selama satu aksi: simpangan X maks dari rumah, ketinggian lompat maks, durasi. */
async function sampleEnemyTurn(page, tag, shots) {
  const start = Date.now();
  const homes = (await battle(page)).sprites;
  const peak = {};
  let shotTaken = false;
  while (Date.now() - start < 9000) {
    const b = await battle(page);
    if (!b.locked && b.actors.find(a => a.id === b.order[b.cursor])?.side === 'player') break;
    if (b.outcome) break;
    for (const [id, s] of Object.entries(b.sprites)) {
      if (id.startsWith('C')) continue;
      const p = peak[id] ??= { dx: 0, air: 0 };
      p.dx = Math.max(p.dx, Math.abs(s.x - homes[id].x));
      p.air = Math.max(p.air, homes[id].y - s.y);
      if (!shotTaken && (p.dx > 40 || p.air > 20) && shots.n < 4) { shotTaken = true; shots.n++; await page.screenshot({ path: `${outDir}/${tag}_${shots.n}.png` }); }
    }
    await page.waitForTimeout(30);
  }
  return { peak, ms: Date.now() - start };
}

try {
  await startServer();
  const browser = await chromium.launch({ channel: CHANNEL, headless: true });
  const report = {};
  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    await context.addInitScript(() => localStorage.setItem('tfbt.settings.v1', JSON.stringify({ schema: 'settings_v1', values: { text_speed: 'instant', screen_shake: false, reduced_flashes: true } })));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(BASE + '?qa=1');
    await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
    await page.waitForTimeout(400);
    for (const enc of ENCOUNTERS) {
      await page.evaluate(e => window.__tfbt.qa.battleR5c(e), enc);
      await page.waitForFunction(() => window.__tfbt.battle(), null, { timeout: 15000 });
      await ready(page);
      const start = (await battle(page)).sprites;
      await godMode(page);
      const shots = { n: 0 }, turns = [];
      for (let t = 0; t < 7; t++) {
        await ready(page);
        const b = await battle(page);
        if (b.outcome) break;
        await selectMenu(page, 'defend'); await press(page, 'Enter');
        // jalankan giliran pemain lain (partner) juga dengan Bertahan bila diminta
        await page.waitForTimeout(150);
        turns.push(await sampleEnemyTurn(page, enc, shots));
      }
      const b = await battle(page);
      const motions = [...new Set(b.motions.filter(m => !m.startsWith('C')))];
      const enemyKinds = new Set(motions.map(m => m.split(':')[1]).filter(k => !['crouch', 'lean_back', 'rise', 'tremble', 'none'].includes(k)));
      const moved = turns.some(t => Object.values(t.peak).some(p => p.dx > 40 || p.air > 20));
      report[enc] = { motions, turns: turns.map(t => ({ ms: t.ms, peak: t.peak })) };
      if (motions.some(m => m.endsWith(':leap'))) check(`${enc}: lompatan benar-benar naik di layar (>= 20 px)`, turns.some(t => Object.values(t.peak).some(p => p.air >= 20)), JSON.stringify(turns.map(t => t.peak)));
      check(`${enc}: musuh bergerak sungguhan (terjang/lompat/naik terdeteksi dari posisi sprite)`, moved || turns.some(t => Object.values(t.peak).some(p => p.dx >= 8 || p.air >= 3)), JSON.stringify(turns.map(t => t.peak)));
      check(`${enc}: ≥2 jenis gerak musuh terekam (${[...enemyKinds].join(', ')})`, enemyKinds.size >= 2, motions.join(' '));
      await ready(page);
      const bs = await battle(page);
      const off = Object.entries(bs.sprites).filter(([id, s]) => bs.actors.find(a => a.id === id)?.hp > 0 && (Math.abs(s.x - start[id].x) > 0.5 || (s.y - start[id].y !== 0 && s.y - start[id].y !== 2) || s.alpha !== 1));
      check(`${enc}: semua aktor kembali tepat ke tempat (x, y, alpha; +2 px y = merunduk SPD↓ R2c) setelah aksi`, off.length === 0, JSON.stringify(off.map(([id, s]) => ({ id, end: [s.x, s.y], start: [start[id].x, start[id].y], home: bs.homes[id] }))));
      // keluar battle: menang instan lewat Mode Developer
      await press(page, 'F9');
      await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 5000 });
      for (let n = 0; n < 40 && !(await page.evaluate(() => window.__tfbt.focus() === 'menu:battle_win')); n++) await press(page, 'ArrowDown');
      await press(page, 'Enter');
      await page.waitForTimeout(1500);
      await page.goto(BASE + '?qa=1');
      await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
    }
    check('0 error konsol', errors.length === 0, errors.join(' | '));
    writeFileSync(`${outDir}/report.json`, JSON.stringify(report, null, 2));
  } finally { await browser.close(); }
} catch (e) { check('harness', false, e.stack ?? String(e)); } finally { server?.kill(); }
const fails = results.filter(r => !r.ok).length;
console.log(`\n${results.length - fails}/${results.length} PASS`);
process.exit(fails ? 1 : 0);
