// Revision 01 Phase R2c — QA visual latar battle per area + rasa pukulan (hitstop/VFX) + idle per kondisi.
// Jalankan dari root repo setelah `npm --prefix web run build`: node web/tests/e2e/r2c-qa.mjs
// Filter: R2C_ONLY=stages|feel|idle
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { press, ready, selectMenu } from './battle-helpers.mjs';

const webRoot = resolve('web');
const outDir = resolve('.dev-cache/test-artifacts/r2c');
mkdirSync(outDir, { recursive: true });
const PORT = 4204;
const BASE = `http://127.0.0.1:${PORT}/`;
const CHANNEL = process.env.E2E_CHANNEL ?? 'msedge';
const ONLY = process.env.R2C_ONLY ?? '';
const want = (part) => !ONLY || ONLY.split(',').includes(part);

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
const settle = async (page, ms = 260) => {
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForTimeout(ms);
};

async function devJump(page, presetId) {
  await press(page, 'F9', 1);
  await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 6000 });
  await selectMenu(page, `jump:${presetId}`);
  await press(page, 'Enter', 1);
  await page.waitForFunction(() => window.__tfbt.activeScenes().includes('BattleScene'), null, { timeout: 12000 });
}

/** Skenario: [nama file, id panggung yang diharapkan, cara masuk]. */
const SCENES = [
  ['hollowling', 'forest_early', p => p.evaluate(() => window.__tfbt.qa.encounter())],
  ['mournfang', 'forest_edge', p => p.evaluate(() => window.__tfbt.qa.bossBattle())],
  ['duo_tutorial', 'forest_old', p => p.evaluate(() => window.__tfbt.qa.chapter2('duo', 'duo_tutorial'))],
  ['veyrath', 'forest_old', p => devJump(p, 'c2_veyrath')],
  ['temple_oathguard', 'temple', p => p.evaluate(() => window.__tfbt.qa.chapter3('temple', 'temple_oathguard'))],
  ['chronolith', 'temple', p => devJump(p, 'c3_chronolith')],
  ['fortress_gravorn', 'fortress', p => p.evaluate(() => window.__tfbt.qa.chapter4('trial', 'fortress_gravorn'))],
  ['varlgrim', 'fortress_summit', p => devJump(p, 'c4_varlgrim')],
];

try {
  await startServer();
  const browser = await chromium.launch({ channel: CHANNEL, headless: true });
  try {
    const errors = [];
    for (const [width, height] of [[1920, 1080], [1366, 768]]) {
      const tag = `${width}x${height}`;
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
      await context.addInitScript(() => {
        localStorage.setItem('tfbt.settings.v1', JSON.stringify({ schema: 'settings_v1', values: { text_speed: 'instant', screen_shake: true, reduced_flashes: false } }));
      });
      const page = await context.newPage();
      page.on('pageerror', e => errors.push(`${tag} pageerror: ${e.message}`));
      page.on('console', m => { if (m.type() === 'error') errors.push(`${tag} console: ${m.text()}`); });
      await page.goto(BASE + '?qa=1');
      await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
      await page.waitForTimeout(350);

      if (want('stages')) {
        for (const [name, stage, enter] of SCENES) {
          await enter(page);
          try { await page.waitForFunction(n => window.__tfbt.battle()?.encounter === n, name, { timeout: 12000 }); }
          catch { check(`${tag} ${name}: masuk battle`, false, errors.slice(-3).join(' | ') + ' scenes=' + await page.evaluate(() => window.__tfbt.activeScenes().join(','))); continue; }
          await ready(page);
          await settle(page, 700);
          const b = await page.evaluate(() => window.__tfbt.battle());
          const issues = await page.evaluate(() => window.__tfbt.layoutIssues());
          check(`${tag} ${name}: panggung ${stage}`, b.stage.id === stage, `dapat ${b.stage.id}`);
          check(`${tag} ${name}: layout bersih`, issues.length === 0, issues.join('; '));
          await page.screenshot({ path: resolve(outDir, `stage_${name}_${width}.png`) });
        }
      }

      const fresh = async () => {
        await page.goto(BASE + '?qa=1');
        await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
        await page.waitForTimeout(300);
      };
      if (want('feel')) {
        await fresh();
        // Hitstop nyata + afterimage Yaric + kritis: Hollowling, paksa kritis lewat hook QA.
        await page.evaluate(() => window.__tfbt.qa.encounter());
        await page.waitForFunction(() => window.__tfbt.battle()?.encounter === 'hollowling', null, { timeout: 12000 });
        await ready(page);
        await page.evaluate(() => window.__tfbt.qa.battleForceCrit(true));
        await selectMenu(page, 'attack');
        await press(page, 'Enter', 1);
        await press(page, 'Enter', 1);
        await page.waitForFunction(() => (window.__tfbt.battle()?.feel?.afterimages ?? 0) > 0, null, { timeout: 6000 });
        await page.screenshot({ path: resolve(outDir, `feel_afterimage_${width}.png`) });
        await page.waitForFunction(() => window.__tfbt.battle()?.feel?.frozen, null, { timeout: 6000 });
        await page.screenshot({ path: resolve(outDir, `feel_hitstop_crit_${width}.png`) });
        await ready(page);
        const f = (await page.evaluate(() => window.__tfbt.battle())).feel;
        const last = f.hitstops.find(h => h.crit);
        check(`${tag} hitstop kritis 120 ms membekukan panggung`, last && last.crit && last.ms === 120, JSON.stringify(f.hitstops));
        check(`${tag} kilat putih kritis terpicu`, f.critFlashes > 0, JSON.stringify(f));
        check(`${tag} afterimage saat Yaric menerjang`, f.afterimages >= 3, JSON.stringify(f));
        await page.evaluate(() => window.__tfbt.qa.battleForceCrit(false));
      }

      if (want('idle')) {
        await fresh();
        // Idle per kondisi: Bab II duo — Yaric HP rendah + Racun, Torvan Stun, Hollowling SPD↓.
        await page.evaluate(() => window.__tfbt.qa.chapter2('duo', 'duo_tutorial'));
        await page.waitForFunction(() => window.__tfbt.battle()?.encounter === 'duo_tutorial', null, { timeout: 12000 });
        await ready(page);
        await page.evaluate(() => {
          window.__tfbt.qa.battleHp('C01', 20);
          window.__tfbt.qa.battleStatus('C01', 'poison', 3);
          window.__tfbt.qa.battleStatus('C03', 'stun', 1);
          window.__tfbt.qa.battleStatus('M01', 'spd_down', 3);
        });
        await settle(page, 900);
        const c = (await page.evaluate(() => window.__tfbt.battle())).condition;
        check(`${tag} idle: Yaric sekarat + racun`, c.C01?.low && c.C01?.poison, JSON.stringify(c));
        check(`${tag} idle: Torvan stun (bintang + miring)`, c.C03?.stun && c.C03?.stars > 0 && c.C03?.angle !== 0, JSON.stringify(c));
        check(`${tag} idle: Hollowling SPD↓ merunduk`, c.M01?.slow && c.M01?.crouch > 0, JSON.stringify(c));
        await page.screenshot({ path: resolve(outDir, `idle_conditions_${width}.png`) });
      }
      await context.close();
    }
    check('0 error konsol/pageerror', errors.length === 0, errors.join(' | '));
  } finally {
    await browser.close();
  }
} finally {
  server?.kill();
}
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
