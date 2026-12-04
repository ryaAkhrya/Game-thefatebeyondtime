// Revision 01 — R5 (art spesifik + Main Menu): screenshot review + cek fungsional.
// Jalankan dari root repo setelah build: node web/tests/e2e/r5-qa.mjs   (filter: R5_ONLY=title,gate,town,liora,battle,residents,rest,tea,outfit,bandit,r5cbattle)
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
      // ---------------- R5c (H2) pakaian Yaric
      if (want('outfit')) {
        await fresh(page);
        await dev(page, 'c2_west_road');
        const w0 = await world(page);
        check('R5c: pakaian bawaan = tekstur dasar', w0.playerTexture === 'C01_YARIC_EXPLORE', w0.playerTexture);
        await page.evaluate(() => window.__tfbt.qa.equipYaric('market_jacket'));
        await page.waitForTimeout(300);
        const w1 = await world(page);
        check('R5c: Jaket Pasar mengganti tekstur dunia', w1.playerTexture === 'C01_YARIC_EXPLORE__market' && (w1.log ?? []).some(l => l === 'outfit:C01_YARIC_EXPLORE__market'), w1.playerTexture);
        await hold(page, 'ArrowLeft', 500); await page.waitForTimeout(200);
        await shot(page, `r5c_outfit_market_world_${tag}`);
        // menu Status: potret Yaric ikut pakaian
        await press(page, 'Escape');
        await page.waitForFunction(() => window.__tfbt.activeScenes().includes('PauseScene'), null, { timeout: 6000 });
        await selectMenu(page, 'status'); await press(page, 'Enter');
        await page.waitForTimeout(700);
        const portraitOk = await page.evaluate(() => {
          const g = window.Phaser ? null : null; void g;
          return window.__tfbt.activeScenes().includes('RpgMenuScene');
        });
        await shot(page, `r5c_outfit_market_status_${tag}`);
        check('R5c: menu Status terbuka (potret dicek di screenshot)', portraitOk);
        for (let i = 0; i < 8 && (await page.evaluate(() => window.__tfbt.inputLayer())) !== 'world'; i++) { await press(page, 'Escape'); await page.waitForTimeout(350); }
        // Rompi Penjaga + battle liar di rumput Jalan Barat
        await page.evaluate(() => window.__tfbt.qa.equipYaric('warden_vest'));
        await page.waitForTimeout(300);
        const w2 = await world(page);
        check('R5c: Rompi Penjaga mengganti tekstur dunia', w2.playerTexture === 'C01_YARIC_EXPLORE__warden', w2.playerTexture);
        await tp(page, 820, 660);
        let inBattle = false;
        for (let i = 0; i < 40 && !inBattle; i++) {
          await hold(page, i % 2 ? 'ArrowLeft' : 'ArrowRight', 700);
          inBattle = (await page.evaluate(() => window.__tfbt.activeScenes())).includes('BattleScene');
        }
        if (inBattle) {
          await page.waitForFunction(() => window.__tfbt.inputLayer() === 'battle', null, { timeout: 20000 }).catch(() => {});
          await page.waitForTimeout(1200);
          await shot(page, `r5c_outfit_warden_battle_${tag}`);
        }
        check('R5c: battle liar dengan Rompi Penjaga tercapai (sprite dicek di screenshot)', inBattle, inBattle ? '' : JSON.stringify({ layer: await page.evaluate(() => window.__tfbt.inputLayer()), enc: (await world(page))?.encounter }));
      }
      // ---------------- R5c (F6) event bandit + (K5) musuh baru
      const finishBattle = async () => {
        await page.waitForFunction(() => window.__tfbt.activeScenes().includes('BattleScene') && window.__tfbt.inputLayer() === 'battle', null, { timeout: 20000 });
        await page.waitForTimeout(900);
        await page.evaluate(() => window.__tfbt.qa.battleWin());
        for (let i = 0; i < 80; i++) {
          const sc = await page.evaluate(() => window.__tfbt.activeScenes());
          if (sc.includes('WorldScene') && !sc.includes('BattleScene')) break;
          await press(page, 'Enter'); await page.waitForTimeout(300);
        }
        await page.waitForTimeout(800);
      };
      const talkUntil = async (pred, max = 120) => {
        for (let i = 0; i < max; i++) {
          if (await pred()) return true;
          const st = await page.evaluate(() => ({ layer: window.__tfbt.inputLayer(), sc: window.__tfbt.activeScenes() }));
          if (st.sc.includes('BattleScene')) return pred();
          if (st.layer === 'dialogue' || st.layer === 'world') await press(page, 'Enter');
          await page.waitForTimeout(160);
        }
        return pred();
      };
      if (want('bandit')) {
        await fresh(page);
        await page.evaluate(() => window.__tfbt.qa.banditEvent());
        await page.waitForFunction(() => !!window.__tfbt.world() && window.__tfbt.inputLayer() === 'world', null, { timeout: 15000 });
        await page.waitForTimeout(800);
        let w = await world(page);
        check('R5c F6: gerobak & bandit tampil saat event aktif', w.banditEvent === true && w.area === 'west_road', JSON.stringify({ b: w.banditEvent, a: w.area }));
        await hold(page, 'ArrowRight', 400); await page.waitForTimeout(400);
        const st0 = await page.evaluate(() => window.__tfbt.state());
        check('R5c F6: teriakan "Tolong!" sekali saat mendekat', !!st0.flags['r5c.bandit_near']);
        await tp(page, 1372, 470);
        await hold(page, 'ArrowRight', 60); await page.waitForTimeout(200);
        w = await world(page);
        check('R5c F6: prompt Bicara di gerobak', w.target === 'bandit_cart', String(w.target));
        await shot(page, `r5c_bandit_cart_${tag}`);
        await press(page, 'Enter');
        const toBattle = await talkUntil(async () => (await page.evaluate(() => window.__tfbt.activeScenes())).includes('BattleScene'));
        check('R5c F6: dialog pembuka → battle Bandit Golok + Pisau', toBattle);
        if (toBattle) {
          await page.waitForFunction(() => window.__tfbt.inputLayer() === 'battle', null, { timeout: 20000 });
          await page.waitForTimeout(1000);
          await shot(page, `r5c_bandit_battle1_${tag}`);
          await finishBattle();
        }
        const toChief = await talkUntil(async () => (await page.evaluate(() => window.__tfbt.activeScenes())).includes('BattleScene'));
        const st1 = await page.evaluate(() => window.__tfbt.state());
        check('R5c F6: menang → dialog Kepala Bandit → battle kedua', toChief && st1.flags['battle.r5c_bandit_ambush'] && st1.flags['r5c.bandit_chief_intro'], JSON.stringify(Object.keys(st1.flags).filter(f => f.includes('r5c'))));
        if (toChief) {
          await page.waitForFunction(() => window.__tfbt.inputLayer() === 'battle', null, { timeout: 20000 });
          await page.waitForTimeout(1200);
          await shot(page, `r5c_bandit_battle2_chief_${tag}`);
          await finishBattle();
        }
        const goldBefore = st1.rpg.gold;
        const done = await talkUntil(async () => !!(await page.evaluate(() => window.__tfbt.state())).flags['r5c.bandit_done']);
        await page.waitForTimeout(400);
        const st2 = await page.evaluate(() => window.__tfbt.state());
        w = await world(page);
        check('R5c F6: penutup + hadiah pedagang (emas naik, 2 Potion, Dupa) sekali', done && st2.rpg.gold >= goldBefore + 40 && st2.flags['reward.r5c_bandit_merchant'], JSON.stringify({ done, gold: [goldBefore, st2.rpg.gold] }));
        check('R5c F6: area tetap Jalan Barat, gerobak hilang sesudah event', w.area === 'west_road' && w.banditEvent === false, JSON.stringify({ a: w.area, b: w.banditEvent }));
        await shot(page, `r5c_bandit_after_${tag}`);
      }
      if (want('r5cbattle')) {
        for (const enc of ['wild_m10', 'wild_m11', 'wild_m01e', 'wild_m02e', 'wild_m03e', 'bandit_chief']) {
          await fresh(page);
          await page.evaluate(e => window.__tfbt.qa.battleR5c(e), enc);
          await page.waitForFunction(() => window.__tfbt.activeScenes().includes('BattleScene') && window.__tfbt.inputLayer() === 'battle', null, { timeout: 20000 });
          await page.waitForTimeout(1400);
          await shot(page, `r5c_battle_${enc}_${tag}`);
          const b = await page.evaluate(() => window.__tfbt.battle());
          check(`R5c K5: battle ${enc} jalan`, !!b && b.encounter === enc, JSON.stringify(b?.encounter));
        }
      }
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
