// Revision 01 Phase R2b Gate 1 (Poin 1 + Poin 2) — QA visual & fungsional di 1920x1080 & 1366x768.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { press, ready, selectMenu } from './battle-helpers.mjs';

const webRoot = resolve('web');
const outDir = resolve('.dev-cache/test-artifacts/r2b-gate1');
mkdirSync(outDir, { recursive: true });
const PORT = 4202;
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

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && detail ? ' -> ' + detail : ''}`);
};

const settle = async (page) => {
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForTimeout(220);
};

async function openDevJump(page, presetId) {
  await press(page, 'F9', 1);
  await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 6000 });
  await selectMenu(page, `jump:${presetId}`);
  await press(page, 'Enter', 1);
  await page.waitForFunction(() => window.__tfbt.activeScenes().includes('BattleScene'), null, { timeout: 12000 });
  await ready(page);
  await settle(page);
}

try {
  await startServer();
  const browser = await chromium.launch({ channel: CHANNEL, headless: true });
  try {
    const errors = [];
    for (const [width, height] of [[1920, 1080], [1366, 768]]) {
      const tag = `${width}x${height}`;
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
      await context.addInitScript(() => {
        localStorage.setItem('tfbt.settings.v1', JSON.stringify({
          schema: 'settings_v1',
          values: { text_speed: 'instant', screen_shake: false, reduced_flashes: true },
        }));
      });
      const page = await context.newPage();
      page.on('pageerror', e => errors.push(`${tag} pageerror: ${e.message}`));
      page.on('console', m => { if (m.type() === 'error') errors.push(`${tag} console: ${m.text()}`); });

      await page.goto(BASE + '?qa=1');
      await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
      await page.waitForTimeout(350);

      // 1. Preset F9: Boss Chronolith (Bab III: Yaric + Velthia)
      await openDevJump(page, 'c3_chronolith');
      let texts = await page.evaluate(() => window.__tfbt.sceneTexts('BattleScene'));
      let issues = await page.evaluate(() => window.__tfbt.layoutIssues());
      check(`${tag} Chronolith: 3 jendela & urutan perintah lengkap`, ['Serang', 'Jurus', 'Bertahan', 'Item', 'Kabur', 'Chronolith', 'Yaric', 'Velthia'].every(t => texts.includes(t)), JSON.stringify(texts));
      check(`${tag} Chronolith: layout bersih (0 overlap/clip)`, issues.length === 0, issues.join('; '));
      await page.screenshot({ path: resolve(outDir, `chronolith_main_${width}.png`) });

      // Submenu Jurus pada Chronolith
      await selectMenu(page, 'skill');
      await press(page, 'Enter', 1);
      await settle(page);
      texts = await page.evaluate(() => window.__tfbt.sceneTexts('BattleScene'));
      issues = await page.evaluate(() => window.__tfbt.layoutIssues());
      check(`${tag} Chronolith submenu Jurus: Kembali & MP tampil bersih`, texts.includes('Kembali') && texts.some(t => t.includes('MP')) && issues.length === 0, issues.join('; '));
      await page.screenshot({ path: resolve(outDir, `chronolith_skill_${width}.png`) });
      await press(page, 'Escape', 1);
      await settle(page);

      // 2. Preset F9: Boss Veyrath (Bab II: Yaric + Torvan)
      await openDevJump(page, 'c2_veyrath');
      texts = await page.evaluate(() => window.__tfbt.sceneTexts('BattleScene'));
      issues = await page.evaluate(() => window.__tfbt.layoutIssues());
      check(`${tag} Veyrath: tampil 3 jendela, strip giliran, Yaric & Torvan`, ['Veyrath', 'Yaric', 'Torvan', 'Serang', 'Item'].every(t => texts.includes(t)) && issues.length === 0, issues.join('; '));
      await page.screenshot({ path: resolve(outDir, `veyrath_main_${width}.png`) });

      // 2b. Preset F9: Boss Varlgrim (panggung Benteng yang dipoles)
      await openDevJump(page, 'c4_varlgrim');
      texts = await page.evaluate(() => window.__tfbt.sceneTexts('BattleScene'));
      issues = await page.evaluate(() => window.__tfbt.layoutIssues());
      check(`${tag} Varlgrim: panggung Benteng & 3 jendela tampil bersih`, ['Varlgrim', 'Serang', 'Item'].every(t => texts.includes(t)) && issues.length === 0, issues.join('; ') || JSON.stringify(texts));
      await page.screenshot({ path: resolve(outDir, `varlgrim_main_${width}.png`) });

      // 3. Battle duo (Hollowling + Briaroot) + pilih target di jendela tengah
      await page.evaluate(() => window.__tfbt.qa.chapter2('duo', 'duo_tutorial'));
      await page.waitForFunction(() => { const b = window.__tfbt.battle(); return b && !b.locked && b.encounter === 'duo_tutorial'; }, null, { timeout: 10000 });
      await ready(page);
      await settle(page);
      texts = await page.evaluate(() => window.__tfbt.sceneTexts('BattleScene'));
      issues = await page.evaluate(() => window.__tfbt.layoutIssues());
      check(`${tag} Duo: dua musuh & dua party tampil tanpa overlap`, ['Hollowling', 'Briaroot', 'Yaric', 'Torvan'].every(t => texts.includes(t)) && issues.length === 0, issues.join('; '));
      await page.screenshot({ path: resolve(outDir, `duo_main_${width}.png`) });

      // Buka daftar target dengan menekan Serang -> jendela tengah menampilkan nama dua musuh
      await selectMenu(page, 'attack');
      await press(page, 'Enter', 1);
      await settle(page);
      const bTarget = await page.evaluate(() => window.__tfbt.battle());
      texts = await page.evaluate(() => window.__tfbt.sceneTexts('BattleScene'));
      issues = await page.evaluate(() => window.__tfbt.layoutIssues());
      check(`${tag} Duo target: mode target tampil di jendela tengah`, bTarget?.menu === 'target' && texts.includes('Hollowling') && texts.includes('Briaroot') && issues.length === 0, issues.join('; '));
      await page.screenshot({ path: resolve(outDir, `duo_target_${width}.png`) });

      // 4. Verifikasi anonimitas nama Yaric sebelum pengungkapan
      await page.goto(BASE + '?qa=1');
      await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
      await page.waitForTimeout(250);
      await page.evaluate(() => window.__tfbt.qa.encounter());
      await page.waitForFunction(() => { const b = window.__tfbt.battle(); return b && !b.locked && b.encounter === 'hollowling'; }, null, { timeout: 10000 });
      await ready(page);
      await settle(page);
      texts = await page.evaluate(() => window.__tfbt.sceneTexts('BattleScene'));
      issues = await page.evaluate(() => window.__tfbt.layoutIssues());
      check(`${tag} Hollowling awal: memakai ??? dan tidak membocorkan Yaric`, texts.includes('???') && !texts.some(t => /yaric/i.test(t)) && issues.length === 0, JSON.stringify(texts));

      await context.close();
    }
    check('Zero console/page errors selama QA R2b Gate 1', errors.length === 0, errors.join(' | '));
  } finally {
    await browser.close();
  }
} finally {
  server?.kill();
}
if (results.some(r => !r.ok)) process.exitCode = 1;
