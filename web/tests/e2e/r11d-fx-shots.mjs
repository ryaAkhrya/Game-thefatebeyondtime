// R11d — screenshot efek pixelfx di battle bandit (butuh vite preview di 5173). Jalankan: node web/tests/e2e/r11d-fx-shots.mjs
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { battle, press, ready, selectMenu } from './battle-helpers.mjs';
const out = 'd:/01_DEVELOPMENT/GAME/FINAL/.dev-cache/test-artifacts/r11d'; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })).newPage();
await page.addInitScript(() => localStorage.setItem('tfbt.settings.v1', JSON.stringify({ schema: 'settings_v1', values: { text_speed: 'instant', screen_shake: false, reduced_flashes: false } })));
const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('http://127.0.0.1:5173/?qa=1');
await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
for (const enc of ['bandit_chief', 'bandit_ambush']) {
  await page.evaluate(e => window.__tfbt.qa.battleR5c(e), enc);
  await page.waitForFunction(() => window.__tfbt.battle(), null, { timeout: 15000 });
  let n = 0;
  for (let t = 0; t < 4; t++) {
    await ready(page);
    await selectMenu(page, 'defend'); await press(page, 'Enter');
    for (let i = 0; i < 40; i++) { await page.waitForTimeout(90); if (i % 3 === 0) await page.screenshot({ path: `${out}/${enc}_${String(n++).padStart(3, '0')}.png`, clip: { x: 0, y: 120, width: 1920, height: 700 } }); }
  }
  await page.goto('http://127.0.0.1:5173/?qa=1');
  await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
}
console.log('errors', errors.length, errors.slice(0, 3));
await browser.close();
