// Revision 01 — R5 (art spesifik + Main Menu): screenshot review + cek fungsional.
// Jalankan dari root repo setelah build: node web/tests/e2e/r5-qa.mjs   (filter: R5_ONLY=title,gate,town,liora,battle,residents,rest,tea)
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
const hold = async (page, key, ms) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); };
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
      // ---------------- R5b
      if (want('residents')) {
        await fresh(page);
        await dev(page, 'c2_start');
        await tp(page, 520, 900);
        const poses = new Set();
        for (let i = 0; i < 14; i++) { ((await world(page)).city?.activities ?? []).forEach(a => poses.add(`${a.id}:${a.pose}`)); await page.waitForTimeout(220); }
        check('R5b: warga Aveloria beraktivitas berganti pose (atlas)', [...poses].filter(p => p.startsWith('gardener:')).length >= 2 && [...poses].filter(p => p.startsWith('water_drawer:')).length >= 2, [...poses].join(','));
        await shot(page, `r5b_town_well_${tag}`);
        await tp(page, 540, 650);
        await shot(page, `r5b_town_garden_${tag}`);
        await tp(page, 430, 1030);
        await page.waitForTimeout(700);
        await shot(page, `r5b_town_chat_child_${tag}`);
        await tp(page, 760, 740);
        await page.waitForTimeout(1200);
        await shot(page, `r5b_town_sweeper_${tag}`);
        const cit = (await world(page)).city?.citizens ?? [];
        check('R5b: warga berjalan di rute (porter/guard/sweeper)', cit.length >= 4, JSON.stringify(cit));
        await fresh(page);
        await dev(page, 'c2_liora');
        await tp(page, 560, 470);
        await page.waitForTimeout(800);
        await shot(page, `r5b_liora_children_${tag}`);
        await tp(page, 400, 300);
        await shot(page, `r5b_liora_well_${tag}`);
        await tp(page, 360, 500);
        await shot(page, `r5b_liora_drying_${tag}`);
      }
      if (want('rest')) {
        await fresh(page);
        await page.evaluate(() => window.__tfbt.qa.westRestParty());
        await page.waitForFunction(() => !!window.__tfbt.world() && window.__tfbt.inputLayer() === 'world', null, { timeout: 15000 });
        await page.waitForTimeout(800);
        // lari dengan follower Velthia (Shift + panah)
        await page.keyboard.down('Shift'); await page.keyboard.down('ArrowLeft');
        await page.waitForTimeout(450);
        await shot(page, `r5b_follower_run_${tag}`);
        await page.keyboard.up('ArrowLeft'); await page.keyboard.up('Shift');
        await page.waitForTimeout(500);
        await tp(page, 600, 470);
        await hold(page, 'ArrowUp', 60); await page.waitForTimeout(200);
        const w0 = await world(page);
        check('R5b: follower ikut di Jalan Barat', (w0.followers ?? []).length >= 1, JSON.stringify(w0.followers));
        check('R5b: prompt Beristirahat di api unggun', w0.target === 'west_rest', String(w0.target));
        await press(page, 'Enter');
        let sat = false, sitAnim = '';
        for (let i = 0; i < 30; i++) {
          const w = await world(page);
          if (w.resting) { sat = w.followersSitting && /c01_sit/.test(w.playerAnim ?? ''); sitAnim = `${w.playerAnim} followersSitting=${w.followersSitting}`; if (sat) break; }
          else if (!(w.log ?? []).includes('rest:animated')) await press(page, 'Enter');
          await page.waitForTimeout(100);
        }
        await page.waitForTimeout(500);
        await shot(page, `r5b_rest_sit_${tag}`);
        if (!sat) sitAnim += ' log=' + JSON.stringify(((await world(page)).log ?? []).slice(-8)) + ' layer=' + (await page.evaluate(() => window.__tfbt.inputLayer()));
        check('R5b: istirahat — Yaric & follower duduk', sat, sitAnim);
        for (let i = 0; i < 30; i++) { const w = await world(page); if (!w.resting && !w.busy) break; if (w.dialogue) await press(page, 'Enter'); await page.waitForTimeout(200); }
        const w1 = await world(page);
        check('R5b: sesudah istirahat kembali berdiri', !w1.resting && !w1.followersSitting && !/sit/.test(w1.playerAnim ?? ''), w1.playerAnim);
      }
      if (want('tea')) {
        await fresh(page);
        await dev(page, 'c2_liora');
        await page.evaluate(() => window.__tfbt.qa.teleport(480, 352));
        await hold(page, 'ArrowUp', 60); await page.waitForTimeout(200);
        await press(page, 'Enter');
        let inTea = false;
        for (let i = 0; i < 120; i++) {
          const it = await page.evaluate(() => window.__tfbt.interior());
          if (it?.log?.includes('zira:sit')) { inTea = true; break; }
          await press(page, 'Enter');
          await page.waitForTimeout(150);
        }
        await page.waitForTimeout(400);
        await shot(page, `r5b_zira_tea_sit_${tag}`);
        check('R5b: Zira duduk di adegan teh', inTea);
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
