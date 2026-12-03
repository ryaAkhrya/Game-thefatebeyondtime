// Revision 01 R2 (P2) — NPC Pengingat Jurus di dunia: Aveloria (Bab I–II) dan perkemahan kurir Benteng (Bab IV).
// Jalankan dari root repo setelah build: node web/tests/e2e/r2-reminder-qa.mjs
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { press } from './battle-helpers.mjs';

const webRoot = resolve('web');
const outDir = resolve('.dev-cache/test-artifacts/r2-reminder');
mkdirSync(outDir, { recursive: true });
const PORT = 4207;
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
const reminder = page => page.evaluate(() => window.__tfbt.qa.moveReminder());
const c01 = async page => (await page.evaluate(() => window.__tfbt.state())).rpg.characters.C01;
const c02 = async page => (await page.evaluate(() => window.__tfbt.state())).rpg.characters.C02;

async function waitWorld(page, area) {
  await page.waitForFunction(a => { const w = window.__tfbt.world(); return w && w.area === a && !w.busy && window.__tfbt.inputLayer() === 'world'; }, area, { timeout: 15000 });
  await page.waitForTimeout(400);
}
async function talkToReminder(page, x, y) {
  await page.evaluate(([x, y]) => window.__tfbt.qa.teleport(x, y), [x, y]);
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(90); await page.keyboard.up('ArrowUp');
  await page.waitForTimeout(250);
  const w = await world(page);
  await page.screenshot({ path: resolve(outDir, `npc_${w.area}_${await page.evaluate(() => window.innerWidth)}.png`) });
  check(`NPC Pengingat Jurus dapat dituju (${w.area})`, w.target === 'move_reminder', `target=${w.target} pos=${w.x},${w.y}`);
  await press(page, 'Enter', 1);
  for (let i = 0; i < 12 && !(await page.evaluate(() => window.__tfbt.activeScenes().includes('MoveReminderScene'))); i++) { await page.waitForTimeout(350); await press(page, 'Enter', 1); }
  try { await page.waitForFunction(() => window.__tfbt.activeScenes().includes('MoveReminderScene'), null, { timeout: 4000 }); }
  catch (e) { const w2 = await world(page); console.log('DEBUG', JSON.stringify({ log: w2.log.slice(-8), dialogue: w2.dialogue, scenes: await page.evaluate(() => window.__tfbt.activeScenes()), layer: await page.evaluate(() => window.__tfbt.inputLayer()), c01: (await page.evaluate(() => window.__tfbt.state())).rpg.characters.C01 })); throw e; }
  await page.waitForTimeout(300);
}

try {
  await startServer();
  const browser = await chromium.launch({ channel: CHANNEL, headless: true });
  try {
    const errors = [];
    for (const [width, height] of [[1920, 1080], [1366, 768]]) {
      const tag = `${width}x${height}`;
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
      await context.addInitScript(() => { localStorage.setItem('tfbt.settings.v1', JSON.stringify({ schema: 'settings_v1', values: { text_speed: 'instant' } })); });
      const page = await context.newPage();
      page.on('pageerror', e => errors.push(`${tag} pageerror: ${e.message}`));
      page.on('console', m => { if (m.type() === 'error') errors.push(`${tag} console: ${m.text()}`); });
      await page.goto(BASE + '?qa=1');
      await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
      await page.waitForTimeout(350);

      // ---- Aveloria: slot kosong, langsung diingat
      await page.evaluate(() => window.__tfbt.qa.chapter1Complete());
      await waitWorld(page, 'aveloria');
      if (width === 1920) await page.screenshot({ path: resolve(outDir, `aveloria_npc_${width}.png`) });
      const prep = await page.evaluate(() => window.__tfbt.qa.reminderPrep('C01', 'free'));
      await talkToReminder(page, 552, 904);
      await page.screenshot({ path: resolve(outDir, `aveloria_members_${width}.png`) });
      let texts = await page.evaluate(() => window.__tfbt.sceneTexts('MoveReminderScene'));
      let issues = await page.evaluate(() => window.__tfbt.layoutIssues());
      check(`${tag} Aveloria: overlay tampil, nama Yaric tetap ??? sebelum dikenal`, texts.includes('???') && !texts.includes('Yaric') && issues.length === 0, JSON.stringify(texts) + issues.join(';'));
      await press(page, 'Enter', 1); await page.waitForTimeout(250);
      await page.screenshot({ path: resolve(outDir, `aveloria_moves_${width}.png`) });
      await press(page, 'Enter', 1); await page.waitForTimeout(300);
      let c = await c01(page);
      check(`${tag} Aveloria: ${prep.knownMoves[1]} diingat kembali (slot kosong, tanpa melupakan)`, c.moves.includes(prep.knownMoves[1]) && c.moves.length === 2, JSON.stringify(c.moves));
      check(`${tag} Aveloria: pesan hasil tampil`, String((await reminder(page)).message).includes('diingat kembali'));
      await press(page, 'Escape', 1);
      await page.waitForFunction(() => !window.__tfbt.activeScenes().includes('MoveReminderScene') && window.__tfbt.inputLayer() === 'world', null, { timeout: 4000 });
      // Sesudah semua diingat: NPC bilang belum ada yang terlupa (tanpa overlay)
      await page.evaluate(() => window.__tfbt.qa.teleport(552, 904));
      await page.keyboard.down('ArrowUp'); await page.waitForTimeout(90); await page.keyboard.up('ArrowUp');
      await press(page, 'Enter', 1); await page.waitForTimeout(400);
      const w = await world(page);
      check(`${tag} Aveloria: tanpa jurus terlupa NPC hanya menyapa`, w.dialogue?.script === 'R2-REMINDER-NONE', JSON.stringify(w.dialogue));
      for (let i = 0; i < 4; i++) { await press(page, 'Enter', 1); await page.waitForTimeout(250); }

      // ---- Benteng: slot penuh, wajib pilih yang dilupakan
      await page.evaluate(() => window.__tfbt.qa.chapter4('trial'));
      await waitWorld(page, 'fortress');
      const prep2 = await page.evaluate(() => window.__tfbt.qa.reminderPrep('C02', 'full'));
      check(`${tag} Benteng: persiapan 3 aktif + 1 terlupa`, prep2.moves.length === 3 && prep2.knownMoves.length === 4, JSON.stringify(prep2));
      await talkToReminder(page, 790, 2288);
      texts = await page.evaluate(() => window.__tfbt.sceneTexts('MoveReminderScene'));
      check(`${tag} Benteng: Yaric & Velthia terdaftar`, texts.includes('Yaric') && texts.includes('Velthia'), JSON.stringify(texts));
      await page.keyboard.press('ArrowDown'); await page.waitForTimeout(150); // baris kedua = Velthia
      await press(page, 'Enter', 1); await page.waitForTimeout(250);
      await press(page, 'Enter', 1); await page.waitForTimeout(250);
      await page.screenshot({ path: resolve(outDir, `fortress_forget_${width}.png`) });
      issues = await page.evaluate(() => window.__tfbt.layoutIssues());
      check(`${tag} Benteng: langkah pilih jurus yang dilupakan, layout bersih`, (await reminder(page)).step === 'forget' && issues.length === 0, issues.join(';'));
      await press(page, 'Enter', 1); await page.waitForTimeout(300);
      c = await c02(page);
      check(`${tag} Benteng: ${prep2.knownMoves[0]} diingat, ${prep2.moves[0]} dilupakan`, c.moves.includes(prep2.knownMoves[0]) && !c.moves.includes(prep2.moves[0]) && c.moves.length === 3, JSON.stringify(c.moves));
      check(`${tag} Benteng: jurus yang dilupakan tetap bisa diingat lagi`, c.knownMoves.includes(prep2.moves[0]));
      await page.screenshot({ path: resolve(outDir, `fortress_done_${width}.png`) });
      await press(page, 'Escape', 1);
      await context.close();
    }
    check('0 error konsol/pageerror', errors.length === 0, errors.join(' | '));
  } finally { await browser.close(); }
} finally { server?.kill(); }
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
