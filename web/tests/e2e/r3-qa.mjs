// Revision 01 Phase R3 — QA browser dunia (follower, random encounter, istirahat, Mournfang, graf dunia, interior, naga).
// Jalankan dari root repo setelah build: node web/tests/e2e/r3-qa.mjs   (filter: R3_ONLY=a,b,...)
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { press, ready, selectMenu } from './battle-helpers.mjs';

const webRoot = resolve('web');
const outDir = resolve('.dev-cache/test-artifacts/r3');
mkdirSync(outDir, { recursive: true });
const PORT = 4208;
const BASE = `http://127.0.0.1:${PORT}/`;
const CHANNEL = process.env.E2E_CHANNEL ?? 'msedge';
const ONLY = (process.env.R3_ONLY ?? '').split(',').filter(Boolean);
const want = (k) => !ONLY.length || ONLY.includes(k);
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
export const world = page => page.evaluate(() => window.__tfbt.world());
const shot = (page, name) => page.screenshot({ path: resolve(outDir, `${name}.png`) });

async function fresh(page) {
  await page.goto(BASE + '?qa=1');
  await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
  await page.waitForTimeout(300);
}
async function devWorld(page, presetId) {
  await press(page, 'F9', 1);
  await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 6000 });
  await selectMenu(page, `jump:${presetId}`);
  await press(page, 'Enter', 1);
  await page.waitForFunction(() => { const w = window.__tfbt.world(); return w && !w.busy && window.__tfbt.inputLayer() === 'world'; }, null, { timeout: 15000 });
  await page.waitForTimeout(500);
}
async function hold(page, key, ms) { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); }
async function skipDialogue(page, until, max = 40) {
  for (let i = 0; i < max; i++) { if (await page.evaluate(until)) return true; await press(page, 'Enter', 1); await page.waitForTimeout(300); }
  return page.evaluate(until);
}

try {
  await startServer();
  const browser = await chromium.launch({ channel: CHANNEL, headless: true });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    await context.addInitScript(() => { localStorage.setItem('tfbt.settings.v1', JSON.stringify({ schema: 'settings_v1', values: { text_speed: 'instant' } })); });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

    if (want('follow')) {
      await fresh(page);
      await devWorld(page, 'c3_temple');
      let w = await world(page);
      check('Follower: Velthia ikut di Kuil Jejak (dulu tidak tampil)', w.followers.length === 1 && w.followers[0].id === 'C02', JSON.stringify(w.followers));
      const start = { ...w.followers[0] };
      await hold(page, 'ArrowUp', 900);
      await page.waitForTimeout(400);
      w = await world(page);
      check('Follower: melangkah di belakang pemain', w.followers[0].y < start.y && Math.abs(w.followers[0].y - w.y) < 60 && w.followers[0].y > w.y, JSON.stringify({ p: [w.x, w.y], f: w.followers[0] }));
      await shot(page, 'follow_temple');
      check('A2: kecepatan lari bertahap tercatat', typeof w.speed === 'number');
    }

    if (want('encounter')) {
      await fresh(page);
      await devWorld(page, 'c2_veyrath_intro');
      await page.evaluate(() => window.__tfbt.qa.teleport(486, 600));
      await page.waitForTimeout(300);
      let w = await world(page);
      check('Encounter: rumput tinggi tergambar di Hutan Lama', w.encounter.grass > 50 && w.encounter.zone === 'f2_trail_grass', JSON.stringify(w.encounter));
      await shot(page, 'encounter_grass');
      let fired = false;
      for (let i = 0; i < 16 && !fired; i++) {
        await hold(page, i % 2 ? 'ArrowLeft' : 'ArrowRight', 700);
        fired = await page.evaluate(() => window.__tfbt.activeScenes().includes('BattleScene') || (window.__tfbt.world()?.encounter.log.length ?? 0) > 0);
      }
      check('Encounter: battle liar terpicu setelah beberapa langkah di rumput', fired);
      await page.waitForFunction(() => window.__tfbt.battle()?.encounter?.startsWith('wild_'), null, { timeout: 12000 });
      await ready(page);
      const b = await page.evaluate(() => window.__tfbt.battle());
      check('Encounter: panggung Hutan Lama + Kabur tersedia', b.stage.id === 'forest_old' && b.allowRun === true, JSON.stringify({ stage: b.stage, run: b.allowRun }));
      await shot(page, 'encounter_battle');
      await page.evaluate(() => window.__tfbt.qa.battleWin());
      await page.waitForTimeout(2500);
      for (let i = 0; i < 8 && !(await page.evaluate(() => window.__tfbt.activeScenes().includes('WorldScene') && !window.__tfbt.activeScenes().includes('BattleScene'))); i++) { await press(page, 'Enter', 1); await page.waitForTimeout(700); }
      await page.waitForFunction(() => { const w = window.__tfbt.world(); return w && !w.busy; }, null, { timeout: 12000 });
      w = await world(page);
      check('Encounter: kembali ke tempat yang sama di Hutan Lama', w.area === 'forest_2' && Math.abs(w.y - 600) < 40, `${w.area} ${w.x},${w.y}`);
    }

    if (want('rest')) {
      await fresh(page);
      await devWorld(page, 'c2_veyrath_intro');
      await page.evaluate(() => window.__tfbt.qa.teleport(820, 392));
      await hold(page, 'ArrowUp', 80);
      await press(page, 'Enter', 1);
      await page.waitForFunction(() => window.__tfbt.world()?.log.includes('rest:animated'), null, { timeout: 6000 });
      await page.waitForTimeout(700);
      await shot(page, 'rest_meter');
      check('F11: istirahat beranimasi (panel HP/MP naik bertahap)', (await world(page)).log.includes('rest:animated'));
    }

    if (want('mournfang')) {
      await fresh(page);
      await devWorld(page, 'c1_mournfang');
      let w = await world(page);
      check('F12: lapangan kosong sebelum pemicu (Mournfang belum tampil)', w.bossVisible === false);
      await page.keyboard.down('ArrowRight');
      await page.waitForFunction(() => window.__tfbt.world()?.log.includes('mournfang:quake'), null, { timeout: 8000 });
      await page.keyboard.up('ArrowRight');
      await page.waitForTimeout(500);
      await shot(page, 'mournfang_quake');
      const ok = await skipDialogue(page, () => window.__tfbt.world()?.log.includes('mournfang:rise'));
      await page.waitForTimeout(600);
      await shot(page, 'mournfang_rising');
      await page.waitForTimeout(1200);
      w = await world(page);
      check('F12: gempa → Mournfang naik dari tanah dan tampil', ok && w.bossVisible === true);
      await shot(page, 'mournfang_risen');
    }

    if (want('graph')) {
      await fresh(page);
      await devWorld(page, 'c2_west_road');
      let w = await world(page);
      check('R3b: Jalan Barat termuat (area west_road + rumput tinggi)', w.area === 'west_road' && w.encounter.grass > 100, JSON.stringify({ a: w.area, g: w.encounter.grass }));
      await shot(page, 'west_road_east');
      for (const [x, y, name] of [[1000, 470, 'west_road_mid'], [1008, 230, 'west_road_cliff'], [600, 840, 'west_road_chest']]) {
        await page.evaluate(([x, y]) => window.__tfbt.qa.teleport(x, y), [x, y]); await page.waitForTimeout(450); await shot(page, name);
      }
      const walkTo = async (key, area, from) => {
        if (from) await page.evaluate(([x, y]) => window.__tfbt.qa.teleport(x, y), from);
        await page.keyboard.down(key);
        try { await page.waitForFunction(a => window.__tfbt.world()?.area === a, area, { timeout: 8000 }); } catch { /* dicek di bawah */ }
        await page.keyboard.up(key);
        await page.waitForFunction(() => { const w = window.__tfbt.world(); return w && !w.busy && window.__tfbt.inputLayer() === 'world'; }, null, { timeout: 12000 }).catch(() => undefined);
        await page.waitForTimeout(400);
        return (await world(page))?.area;
      };
      check('R3b: Jalan Barat → Liora dengan berjalan ke barat', (await walkTo('ArrowLeft', 'liora', [70, 472])) === 'liora');
      check('R3b: Liora → Jalan Barat lewat jalan selatan desa', (await walkTo('ArrowDown', 'west_road')) === 'west_road');
      check('R3b: Jalan Barat → Aveloria dengan berjalan ke timur', (await walkTo('ArrowRight', 'aveloria', [1850, 560])) === 'aveloria');
      await shot(page, 'aveloria_from_west');
      check('R3b: Aveloria → Jalan Barat lewat ujung jalan selatan', (await walkTo('ArrowDown', 'west_road')) === 'west_road');
    }

    if (want('dragon')) {
      await fresh(page);
      await devWorld(page, 'c2_west_road');
      await page.evaluate(() => window.__tfbt.qa.teleport(1010, 300));
      await page.waitForTimeout(300);
      await page.keyboard.down('ArrowUp');
      await page.waitForFunction(() => window.__tfbt.world()?.log.includes('dragon:arrive'), null, { timeout: 8000 });
      await page.keyboard.up('ArrowUp');
      await page.waitForTimeout(1800);
      await shot(page, 'dragon_arrive');
      const tamed = await skipDialogue(page, () => !!window.__tfbt.state().flags['r3.dragon_tamed'] && !window.__tfbt.world().busy, 30);
      await shot(page, 'dragon_tamed');
      check('R3e: naga mendarat, pecahan dicabut, Sayap Senja jinak', tamed && (await world(page)).log.includes('dragon:shard'));
      // Terbang lewat menu Jeda → Liora
      await press(page, 'Escape', 1);
      await page.waitForFunction(() => window.__tfbt.activeScenes().includes('PauseScene'), null, { timeout: 5000 });
      await selectMenu(page, 'fly');
      await press(page, 'Enter', 1);
      await page.waitForTimeout(300);
      await shot(page, 'fly_menu');
      await selectMenu(page, 'liora');
      await press(page, 'Enter', 1);
      await page.waitForFunction(() => window.__tfbt.world()?.area === 'liora', null, { timeout: 15000 }).catch(() => undefined);
      await page.waitForTimeout(900);
      await shot(page, 'fly_arrive_liora');
      check('R3e: Terbang dari Jeda membawa party ke Liora', (await world(page))?.area === 'liora');
    }

    if (want('interior')) {
      await fresh(page);
      await devWorld(page, 'c2_liora');
      await page.evaluate(() => window.__tfbt.qa.teleport(728, 289));
      await hold(page, 'ArrowUp', 70);
      await page.waitForTimeout(200);
      check('R3c: pintu rumah tertarget dari depan', (await world(page)).target === 'door_lio_house_ne', String((await world(page)).target));
      await press(page, 'Enter', 1);
      await page.waitForFunction(() => window.__tfbt.activeScenes().includes('InteriorScene'), null, { timeout: 6000 });
      await page.waitForTimeout(500);
      await shot(page, 'interior_liora_farmer');
      // dekati petani (x 300, y 216) dari spawn (208, 252)
      await hold(page, 'ArrowRight', 1000); await hold(page, 'ArrowUp', 150);
      await press(page, 'Enter', 1); await page.waitForTimeout(400);
      const talked = await page.evaluate(() => window.__tfbt.world()?.dialogue?.script ?? null);
      await shot(page, 'interior_talk');
      for (let i = 0; i < 3; i++) { await press(page, 'Enter', 1); await page.waitForTimeout(250); }
      check('R3c: bicara dengan warga di dalam rumah', String(talked).startsWith('R3-INT-'), String(talked));
      await hold(page, 'ArrowLeft', 1000); await hold(page, 'ArrowDown', 1500);
      await page.waitForFunction(() => !window.__tfbt.activeScenes().includes('InteriorScene') && window.__tfbt.inputLayer() === 'world', null, { timeout: 6000 }).catch(() => undefined);
      const w = await world(page);
      check('R3c: keluar lewat keset → kembali di depan pintu Liora', w.area === 'liora' && Math.abs(w.y - 289) < 12 && !(await page.evaluate(() => window.__tfbt.activeScenes().includes('InteriorScene'))), `${w.area} ${w.x},${w.y}`);
      await fresh(page);
      await devWorld(page, 'c2_start');
      await page.evaluate(() => window.__tfbt.qa.teleport(1040, 926));
      await hold(page, 'ArrowDown', 70);
      await press(page, 'Enter', 1);
      await page.waitForFunction(() => window.__tfbt.activeScenes().includes('InteriorScene'), null, { timeout: 6000 }).catch(() => undefined);
      await page.waitForTimeout(500);
      await shot(page, 'interior_inn');
      check('R3c: Penginapan Lentera di Aveloria bisa dimasuki (pintu sisi utara)', await page.evaluate(() => window.__tfbt.activeScenes().includes('InteriorScene')));
    }

    check('0 error konsol/pageerror', errors.length === 0, errors.join(' | '));
    await context.close();
  } finally { await browser.close(); }
} finally { server?.kill(); }
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
