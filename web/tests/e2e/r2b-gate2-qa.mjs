// Revision 01 Phase R2b Gate 2 (Poin 3-6) — QA browser di 1920x1080 & 1366x768.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { press, ready, selectMenu } from './battle-helpers.mjs';

const webRoot = resolve('web');
const outDir = resolve('.dev-cache/test-artifacts/r2b-gate2');
mkdirSync(outDir, { recursive: true });
const PORT = 4203;
const BASE = `http://127.0.0.1:${PORT}/`;
const CHANNEL = process.env.E2E_CHANNEL ?? 'msedge';
/* GATE2_ONLY=status,popup,gema,newmove untuk menjalankan sebagian saat iterasi. */
const ONLY = process.env.GATE2_ONLY ? process.env.GATE2_ONLY.split(',') : null;
const want = (k) => !ONLY || ONLY.includes(k);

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
  await page.waitForTimeout(200);
};

const state = page => page.evaluate(() => window.__tfbt.state());
const texts = page => page.evaluate(() => window.__tfbt.sceneTexts('BattleScene'));
async function boot(page) {
  await page.goto(BASE + '?qa=1');
  await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
  await page.waitForTimeout(250);
}
async function winToNewMove(page, scenario) {
  await boot(page);
  await page.evaluate(s => window.__tfbt.qa.newMoveBattle(s), scenario);
  await page.waitForFunction(() => { const b = window.__tfbt.battle(); return b && !b.locked; }, null, { timeout: 12000 });
  await ready(page);
  await page.evaluate(() => window.__tfbt.qa.battleWin());
  await page.waitForFunction(() => window.__tfbt.battle()?.menu === 'result', null, { timeout: 8000 });
  await page.waitForTimeout(400);
  await press(page, 'Enter', 1);
}
const waitText = (page, needle, timeout = 6000) => page.waitForFunction(n => window.__tfbt.sceneTexts('BattleScene').some(t => t.includes(n)), needle, { polling: 'raf', timeout });
async function layoutOk(page, tag, name) {
  const issues = await page.evaluate(() => window.__tfbt.layoutIssues());
  check(`${tag} ${name} layout bersih`, issues.length === 0, issues.join('; '));
}

async function newMoveSection(page, tag, width) {
  /* A. C01 anonim (Bab I): kok bisa? -> layar Jurus Baru -> lupakan Ground Slam. */
  await winToNewMove(page, 'yaric_anon');
  await waitText(page, 'Tanganku');
  await page.waitForTimeout(360);
  let t = await texts(page);
  check(`${tag} kokbisa anon: "?!" + baris bingung + label ???, tanpa Yaric`,
    t.includes('?!') && t.some(x => x.includes('Tanganku')) && t.includes('???') && !t.some(x => /yaric/i.test(x)), JSON.stringify(t));
  await page.screenshot({ path: resolve(outDir, `newmove_yaric_kokbisa_${width}.png`) });
  await press(page, 'Enter', 1);
  await waitText(page, 'JURUS BARU');
  await page.waitForTimeout(250);
  t = await texts(page);
  check(`${tag} newmove anon: ??? mempelajari Pecah Zirah, 3 jurus + Jangan pelajari, tanpa Yaric`,
    t.includes('??? mempelajari') && t.some(x => x.includes('Pecah Zirah')) && ['Ground Slam', 'Tebas Kembar', 'Tangkis Balik', 'Jangan pelajari'].every(n => t.includes(n)) && !t.some(x => /yaric/i.test(x)),
    JSON.stringify(t));
  await layoutOk(page, tag, 'newmove_anon');
  await page.screenshot({ path: resolve(outDir, `newmove_anon_${width}.png`) });
  await press(page, 'Enter', 1); /* pilih Ground Slam -> konfirmasi */
  await waitText(page, 'Lupakan Ground Slam?');
  await page.waitForTimeout(200);
  await layoutOk(page, tag, 'newmove_confirm');
  await page.screenshot({ path: resolve(outDir, `newmove_confirm_${width}.png`) });
  await press(page, 'Enter', 1); /* Ya */
  await page.waitForFunction(() => window.__tfbt.state().rpg.characters.C01.pendingMoves.length === 0, null, { timeout: 4000 });
  let c1 = (await state(page)).rpg.characters.C01;
  check(`${tag} lupakan: Ground Slam diganti Pecah Zirah, pending kosong`,
    c1.moves.includes('pecah_zirah') && !c1.moves.includes('ground_slam') && c1.moves.length === 3 && c1.pendingMoves.length === 0, JSON.stringify(c1));
  await page.waitForFunction(() => window.__tfbt.activeScenes().includes('WorldScene'), null, { timeout: 10000 });
  check(`${tag} setelah keputusan kembali ke peta`, true);

  /* B. Duo (nama dikenal): kok bisa sekali -> C01 tolak -> Torvan lupakan. */
  await winToNewMove(page, 'duo');
  await waitText(page, 'Tanganku');
  await page.waitForTimeout(360);
  t = await texts(page);
  check(`${tag} kokbisa duo: label Yaric setelah nama dikenal`, t.includes('Yaric'), JSON.stringify(t));
  await press(page, 'Enter', 1);
  await waitText(page, 'JURUS BARU');
  await page.waitForTimeout(250);
  await layoutOk(page, tag, 'newmove_screen');
  await page.screenshot({ path: resolve(outDir, `newmove_screen_${width}.png`) });
  await press(page, 'Escape', 1);
  await page.waitForTimeout(150);
  t = await texts(page);
  const st = await state(page);
  check(`${tag} Esc tidak melewati keputusan`, t.includes('JURUS BARU') && st.rpg.characters.C01.pendingMoves.includes('pecah_zirah'), JSON.stringify(t));
  await press(page, 'ArrowDown', 3);
  await press(page, 'Enter', 1);
  await waitText(page, 'Jangan pelajari Pecah Zirah?');
  await press(page, 'Escape', 1); /* Esc dari konfirmasi -> kembali ke daftar */
  await page.waitForTimeout(150);
  t = await texts(page);
  check(`${tag} Esc di konfirmasi kembali ke daftar`, !t.some(x => x.includes('Jangan pelajari Pecah Zirah?')) && t.includes('JURUS BARU'), JSON.stringify(t));
  await press(page, 'Enter', 1);
  await waitText(page, 'Jangan pelajari Pecah Zirah?');
  await press(page, 'Enter', 1); /* Ya */
  await waitText(page, 'Getah Lengket', 6000);
  await page.waitForTimeout(250);
  c1 = (await state(page)).rpg.characters.C01;
  check(`${tag} tolak: jurus C01 tetap, pending kosong`,
    JSON.stringify(c1.moves) === JSON.stringify(['ground_slam', 'tebas_kembar', 'tangkis_balik']) && c1.pendingMoves.length === 0, JSON.stringify(c1));
  t = await texts(page);
  check(`${tag} antrean lanjut ke Torvan`, t.includes('Torvan mempelajari') && t.some(x => x.includes('Getah Lengket')), JSON.stringify(t));
  await layoutOk(page, tag, 'newmove_torvan');
  await page.screenshot({ path: resolve(outDir, `newmove_torvan_${width}.png`) });
  await press(page, 'Enter', 1);
  await waitText(page, 'Lupakan Ranting Nakal?');
  await press(page, 'Enter', 1);
  await page.waitForFunction(() => window.__tfbt.state().rpg.characters.C03.pendingMoves.length === 0, null, { timeout: 4000 });
  const c3 = (await state(page)).rpg.characters.C03;
  check(`${tag} Torvan: Ranting Nakal diganti Getah Lengket`, c3.moves.includes('getah_lengket') && !c3.moves.includes('ranting_nakal'), JSON.stringify(c3));
  const nm = await page.evaluate(() => window.__tfbt.battle()?.newMove);
  check(`${tag} momen kok bisa hanya sekali per kemenangan`, nm?.kokBisaCount === 1, JSON.stringify(nm));
  await page.waitForFunction(() => window.__tfbt.activeScenes().includes('WorldScene'), null, { timeout: 10000 });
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
          values: { text_speed: 'instant', screen_shake: false, reduced_flashes: false },
        }));
      });
      const page = await context.newPage();
      page.on('pageerror', e => errors.push(`${tag} pageerror: ${e.message}`));
      page.on('console', m => { if (m.type() === 'error') errors.push(`${tag} console: ${m.text()}`); });

      await page.goto(BASE + '?qa=1');
      await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
      await page.waitForTimeout(300);

      if (want('status') || want('popup') || want('gema')) {
      // Poin 3: Battle Duo + status ikon di kartu party, daftar musuh, atas kepala musuh, dan mode target
      await page.evaluate(() => window.__tfbt.qa.chapter2('duo', 'duo_tutorial'));
      await page.waitForFunction(() => { const b = window.__tfbt.battle(); return b && !b.locked && b.encounter === 'duo_tutorial'; }, null, { timeout: 10000 });
      await ready(page);
      await page.evaluate(() => {
        window.__tfbt.qa.battleStatus('C01', 'atk_up', 3);
        window.__tfbt.qa.battleStatus('C01', 'poison', 3);
        window.__tfbt.qa.battleStatus('C03', 'regen', 3);
        window.__tfbt.qa.battleStatus('M01', 'spd_down', 2);
        window.__tfbt.qa.battleStatus('M01', 'def_down', 3);
        window.__tfbt.qa.battleStatus('M02', 'poison', 3);
        window.__tfbt.qa.battleStatus('M02', 'stun', 1);
      });
      await settle(page);
      let issues = await page.evaluate(() => window.__tfbt.layoutIssues());
      check(`${tag} status_icons layout bersih`, issues.length === 0, issues.join('; '));
      await page.screenshot({ path: resolve(outDir, `status_icons_${width}.png`) });

      // Mode target: angka sisa giliran tampil di ikon + teks status di deskripsi
      await selectMenu(page, 'attack');
      await press(page, 'Enter', 1);
      await settle(page);
      const texts = await page.evaluate(() => window.__tfbt.sceneTexts('BattleScene'));
      issues = await page.evaluate(() => window.__tfbt.layoutIssues());
      check(`${tag} status_target: angka sisa giliran & deskripsi status tampil tanpa overlap`,
        texts.some(t => t.includes('Lambat 2')) && texts.includes('2') && texts.includes('3') && issues.length === 0,
        issues.join('; ') || JSON.stringify(texts));
      await page.screenshot({ path: resolve(outDir, `status_target_${width}.png`) });
      await press(page, 'Escape', 1);
      await settle(page);

      // Poin 4: Popup KRITIS!, MELESET, dan status + ikon
      await page.evaluate(() => {
        window.__tfbt.qa.battlePopup({ targetId: 'M01', kind: 'damage', amount: 42, crit: true }, 0);
      });
      await page.waitForTimeout(260);
      let popTexts = await page.evaluate(() => window.__tfbt.sceneTexts('BattleScene'));
      check(`${tag} popup_crit tampil KRITIS! + angka`, popTexts.includes('KRITIS!') && popTexts.includes('-42'), JSON.stringify(popTexts));
      await page.screenshot({ path: resolve(outDir, `popup_crit_${width}.png`) });
      await page.waitForTimeout(820);

      await page.evaluate(() => {
        window.__tfbt.qa.battlePopup({ targetId: 'M02', kind: 'miss', amount: 0 }, 0);
      });
      await page.waitForTimeout(240);
      popTexts = await page.evaluate(() => window.__tfbt.sceneTexts('BattleScene'));
      check(`${tag} popup_miss tampil MELESET`, popTexts.includes('MELESET'), JSON.stringify(popTexts));
      await page.screenshot({ path: resolve(outDir, `popup_miss_${width}.png`) });
      await page.waitForTimeout(820);

      await page.evaluate(() => {
        window.__tfbt.qa.battlePopup({ targetId: 'M01', kind: 'debuff', amount: 0, status: 'spd_down' }, 0);
        window.__tfbt.qa.battlePopup({ targetId: 'C01', kind: 'buff', amount: 0, status: 'atk_up' }, 1);
      });
      await page.waitForTimeout(300);
      popTexts = await page.evaluate(() => window.__tfbt.sceneTexts('BattleScene'));
      check(`${tag} popup_status tampil nama status`, popTexts.includes('Lambat') && popTexts.includes('Serang+'), JSON.stringify(popTexts));
      await page.screenshot({ path: resolve(outDir, `popup_status_${width}.png`) });
      await page.waitForTimeout(850);

      // Poin 6a: Cut-in Gema C03 (Torvan - Keajaiban Kecil) di duo_tutorial
      await page.evaluate(() => {
        window.__tfbt.qa.battleGema('C03', 100);
      });
      for (let guard = 0; guard < 6; guard++) {
        const turn = await page.evaluate(() => { const b = window.__tfbt.battle(); return b?.order?.[b.cursor]; });
        if (turn === 'C03') break;
        await selectMenu(page, 'defend');
        await press(page, 'Enter', 1);
        await ready(page);
      }
      await page.evaluate(() => window.__tfbt.qa.battleGema('C03', 100));
      await selectMenu(page, 'gema_takdir');
      await press(page, 'Enter', 1);
      await page.waitForTimeout(80);
      if ((await page.evaluate(() => window.__tfbt.battle()?.menu)) === 'target') {
        await press(page, 'Enter', 1);
      }
      await page.waitForFunction(() => window.__tfbt.sceneTexts('BattleScene').some(t => t.includes('GEMA TAKDIR')), null, { polling: 'raf', timeout: 5000 });
      await page.waitForTimeout(150);
      const cutTextsC03 = await page.evaluate(() => window.__tfbt.sceneTexts('BattleScene'));
      check(`${tag} gema_cutin_C03 tampil Keajaiban Kecil + TORVAN`,
        cutTextsC03.includes('Keajaiban Kecil') && cutTextsC03.some(t => t.includes('TORVAN')),
        JSON.stringify(cutTextsC03));
      await page.screenshot({ path: resolve(outDir, `gema_cutin_C03_${width}.png`) });
      await ready(page);
      const gemaDebugC03 = await page.evaluate(() => ({
        log: window.__tfbt.battle()?.cutinLog,
        timings: window.__tfbt.battle()?.cutinTimings,
      }));
      const msC03 = gemaDebugC03.timings?.[0]?.ms ?? 0;
      check(`${tag} gema_cutin_C03 durasi ${msC03}ms (spes 700-900) & cutinLog tercatat`,
        gemaDebugC03.log?.includes('Keajaiban Kecil') && msC03 >= 700 && msC03 <= 900,
        JSON.stringify(gemaDebugC03));

      // Poin 6b: Cut-in Gema C01 anonim (!identity.name_known -> tidak boleh bocor 'Yaric')
      await page.goto(BASE + '?qa=1');
      await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
      await page.waitForTimeout(250);
      await page.evaluate(() => window.__tfbt.qa.encounter('hollowling'));
      await page.waitForFunction(() => { const b = window.__tfbt.battle(); return b && !b.locked && b.encounter === 'hollowling'; }, null, { timeout: 10000 });
      await ready(page);
      await page.evaluate(() => window.__tfbt.qa.battleGema('C01', 100));
      await selectMenu(page, 'gema_takdir');
      await press(page, 'Enter', 1);
      await page.waitForTimeout(80);
      if ((await page.evaluate(() => window.__tfbt.battle()?.menu)) === 'target') {
        await press(page, 'Enter', 1);
      }
      await page.waitForFunction(() => window.__tfbt.sceneTexts('BattleScene').some(t => t.includes('GEMA TAKDIR')), null, { polling: 'raf', timeout: 5000 });
      await page.waitForTimeout(150);
      const cutTextsC01 = await page.evaluate(() => window.__tfbt.sceneTexts('BattleScene'));
      check(`${tag} gema_cutin_C01 anon tampil tanpa bocor Yaric`,
        cutTextsC01.includes('Tebasan Tanpa Nama') && cutTextsC01.includes('GEMA TAKDIR') && !cutTextsC01.some(t => /yaric/i.test(t)),
        JSON.stringify(cutTextsC01));
      await page.screenshot({ path: resolve(outDir, `gema_cutin_C01_${width}.png`) });
      await ready(page);
      const gemaDebugC01 = await page.evaluate(() => ({
        log: window.__tfbt.battle()?.cutinLog,
        timings: window.__tfbt.battle()?.cutinTimings,
      }));
      const msC01 = gemaDebugC01.timings?.[0]?.ms ?? 0;
      check(`${tag} gema_cutin_C01 durasi ${msC01}ms (spes 700-900) & cutinLog tercatat`,
        gemaDebugC01.log?.includes('Tebasan Tanpa Nama') && msC01 >= 700 && msC01 <= 900,
        JSON.stringify(gemaDebugC01));
      }

      if (want('newmove')) await newMoveSection(page, tag, width);

      await context.close();
    }
    check('Zero console/page errors Gate 2', errors.length === 0, errors.join(' | '));
  } finally {
    await browser.close();
  }
} finally {
  server?.kill();
}
if (results.some(r => !r.ok)) process.exitCode = 1;
