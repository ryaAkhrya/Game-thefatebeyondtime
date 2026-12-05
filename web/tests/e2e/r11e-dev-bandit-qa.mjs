// R11e — shortcut Mode Developer (F9) ke battle bandit + efek pixelfx tampil. Jalankan dari root repo (butuh build):
//   node web/tests/e2e/r11e-dev-bandit-qa.mjs
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { battle, press, ready, selectMenu } from './battle-helpers.mjs';

const webRoot = resolve('web');
const outDir = resolve('.dev-cache/test-artifacts/r11e');
mkdirSync(outDir, { recursive: true });
const PORT = 4211;
const BASE = `http://127.0.0.1:${PORT}/`;
let server;
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && detail ? ' -> ' + detail : ''}`); };

async function startServer() {
  server = spawn(process.execPath, [resolve(webRoot, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort'], { cwd: webRoot, stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('vite preview timeout')), 20000);
    server.stdout.on('data', d => { if (String(d).includes('127.0.0.1')) { clearTimeout(t); res(); } });
    server.on('exit', c => rej(new Error('vite preview exited: ' + c)));
  });
}

try {
  await startServer();
  const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge', headless: true });
  const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })).newPage();
  await page.addInitScript(() => localStorage.setItem('tfbt.settings.v1', JSON.stringify({ schema: 'settings_v1', values: { text_speed: 'instant', screen_shake: false, reduced_flashes: false } })));
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  for (const [preset, enemies] of [['c2_bandit_ambush', ['M07', 'M08']], ['c2_bandit_chief', ['M09', 'M07']]]) {
    await page.goto(BASE + '?qa=1');
    await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
    await page.waitForTimeout(300);
    await press(page, 'F9');
    await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 5000 });
    let found = false;
    for (let n = 0; n < 50; n++) { if (await page.evaluate(i => window.__tfbt.focus() === `menu:${i}`, `jump:${preset}`)) { found = true; break; } await press(page, 'ArrowDown'); }
    check(`${preset}: muncul di menu F9`, found);
    await press(page, 'Enter');
    await page.waitForFunction(() => window.__tfbt.battle(), null, { timeout: 15000 });
    await ready(page);
    const b = await battle(page);
    check(`${preset}: battle dimulai dengan ${enemies.join('+')}`, enemies.every(id => b.sprites[id]), Object.keys(b.sprites).join(','));
    await page.screenshot({ path: `${outDir}/${preset}_idle.png` });
    // satu putaran: pemain bertahan, musuh menyerang -> efek pixelfx tercatat
    let pfx = [];
    for (let t = 0; t < 4 && pfx.length < 2; t++) {
      await ready(page);
      if ((await battle(page)).outcome) break;
      await selectMenu(page, 'defend'); await press(page, 'Enter');
      for (let i = 0; i < 30; i++) {
        await page.waitForTimeout(100);
        if (i === 8) await page.screenshot({ path: `${outDir}/${preset}_turn${t}.png` });
      }
      pfx = await page.evaluate(() => window.__tfbt.battle().pfx ?? []);
    }
    check(`${preset}: efek pixelfx diputar (${[...new Set(pfx)].join(', ')})`, pfx.length > 0);
  }
  check('0 error konsol', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
} finally {
  server?.kill();
}
const pass = results.filter(Boolean).length;
console.log(`\n${pass}/${results.length} PASS -> ${outDir}`);
process.exit(pass === results.length ? 0 : 1);
