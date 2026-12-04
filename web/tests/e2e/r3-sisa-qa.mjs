// Revision 01 — R3 sisa: QA fitur (A2 debu lari, F3 pos istirahat, F4 Dupa Penolak, F7 aktivitas warga, D6 makam & catatan sumpah).
// Preset F9 + teleport QA hanya untuk menempatkan kamera; playthrough tanpa teleport ada di r3-playthrough-qa.mjs.
// Jalankan dari root repo setelah build: node web/tests/e2e/r3-sisa-qa.mjs   (filter: SISA_ONLY=dust,rest,ward,residents,grave)
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { press, selectMenu } from './battle-helpers.mjs';

const webRoot = resolve('web');
const outDir = resolve('.dev-cache/test-artifacts/r3-sisa');
mkdirSync(outDir, { recursive: true });
const PORT = 4212;
const BASE = `http://127.0.0.1:${PORT}/`;
const CHANNEL = process.env.E2E_CHANNEL ?? 'msedge';
const ONLY = (process.env.SISA_ONLY ?? '').split(',').filter(Boolean);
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
const shot = (page, name, clip) => page.screenshot({ path: resolve(outDir, `${name}.png`), ...(clip ? { clip } : {}) });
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
async function hold(page, key, ms, shift = false) { if (shift) await page.keyboard.down('Shift'); await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); if (shift) await page.keyboard.up('Shift'); }
async function talkThrough(page, max = 30) {
  const lines = [];
  for (let i = 0; i < max; i++) {
    const w = await world(page);
    if (w?.dialogue) { lines.push(w.dialogue.line); await press(page, 'Enter'); await page.waitForTimeout(220); continue; }
    if (w && !w.busy && (await page.evaluate(() => window.__tfbt.inputLayer())) === 'world') break;
    await page.waitForTimeout(200);
  }
  return lines;
}
async function face(page, key) { await hold(page, key, 40); await page.waitForTimeout(150); }
/** Teleport QA ke dekat objek lalu menghadap; mengembalikan true bila prompt objek muncul. */
async function approach(page, id, x, y, key) {
  await page.evaluate(([tx, ty]) => window.__tfbt.qa.teleport(tx, ty), [x, y]);
  await page.waitForTimeout(250);
  await face(page, key);
  return (await world(page)).target === id;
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

    if (want('dust')) {
      await fresh(page);
      await devWorld(page, 'c2_veyrath_intro'); // Hutan Lama + Torvan (follower jejak) (mulai x=340: sesudah pemicu bayangan forest2_shadow x264–320)
      await page.evaluate(() => window.__tfbt.qa.teleport(340, 560));
      await page.waitForTimeout(300);
      const d0 = (await world(page)).dust.total;
      await hold(page, 'ArrowRight', 260);
      const walkDust = (await world(page)).dust.total;
      check('A2: berjalan biasa tidak memunculkan debu', walkDust === d0, `${d0} -> ${walkDust}`);
      await page.keyboard.down('Shift'); await page.keyboard.down('ArrowRight');
      await page.waitForTimeout(700);
      const mid = await world(page);
      await shot(page, 'dust_run_forest2');
      await page.keyboard.up('ArrowRight'); await page.keyboard.up('Shift');
      check('A2: lari memunculkan debu di langkah', mid.dust.total - walkDust >= 6 && mid.dust.live > 0, JSON.stringify(mid.dust));
      await page.waitForTimeout(600);
      check('A2: debu memudar & dibersihkan', (await world(page)).dust.live === 0);
      // follower generik (Jalan Barat, Torvan di party) juga berdebu: pemain diam → tidak ada debu baru dari pemain
      await fresh(page);
      await devWorld(page, 'c2_west_road');
      await page.evaluate(() => window.__tfbt.qa.teleport(1500, 560));
      await hold(page, 'ArrowLeft', 900, true);
      await shot(page, 'dust_run_west_road');
      check('A2: debu di Jalan Barat (tanah)', (await world(page)).dust.total > 0);
    }

    if (want('rest')) {
      await fresh(page);
      await devWorld(page, 'c2_west_road');
      await page.evaluate(() => window.__tfbt.qa.teleport(600, 500));
      await page.waitForTimeout(500);
      await shot(page, 'rest_post_overview');
      check('F3: pos istirahat & bungkusan tampil sebagai objek', (await world(page)).interactables.some(i => i.id === 'west_rest') && (await world(page)).interactables.some(i => i.id === 'west_rest_pack'));
      let ok = await approach(page, 'west_rest_pack', 636, 442, 'ArrowUp');
      if (!ok) ok = await approach(page, 'west_rest_pack', 656, 430, 'ArrowLeft');
      check('F3: prompt "Periksa bungkusan" muncul', ok, JSON.stringify((await world(page)).target));
      await press(page, 'Enter'); await talkThrough(page);
      let st = await page.evaluate(() => window.__tfbt.state());
      check('F3: bungkusan memberi 1 Dupa Penolak (sekali)', st.items.warding_item === 1 && st.flags['r3.west_rest_pack'], JSON.stringify(st.items));
      await shot(page, 'rest_post_pack_taken');
      await page.evaluate(() => { const s = window.__tfbt.state(); return s; });
      ok = await approach(page, 'west_rest', 600, 462, 'ArrowUp');
      check('F3: prompt "Beristirahat" muncul di api unggun', ok, JSON.stringify((await world(page)).target));
      await press(page, 'Enter');
      for (let i = 0; i < 6 && !(await world(page)).log.includes('rest:animated'); i++) { await press(page, 'Enter'); await page.waitForTimeout(200); }
      await page.waitForTimeout(700);
      await shot(page, 'rest_post_meter');
      await talkThrough(page);
      check('F3: istirahat beranimasi dipakai', (await world(page)).log.includes('rest:animated'));
    }

    if (want('ward')) {
      await fresh(page);
      await devWorld(page, 'c2_west_road');
      await page.evaluate(() => window.__tfbt.qa.teleport(636, 452));
      await face(page, 'ArrowUp');
      if ((await world(page)).target !== 'west_rest_pack') await approach(page, 'west_rest_pack', 656, 430, 'ArrowLeft');
      await press(page, 'Enter'); await talkThrough(page);
      // Jeda → Tas → Dupa Penolak
      await press(page, 'Escape');
      await page.waitForFunction(() => window.__tfbt.inputLayer() === 'pause');
      await selectMenu(page, 'inventory'); await press(page, 'Enter');
      await page.waitForFunction(() => window.__tfbt.inputLayer() === 'rpg-menu');
      await selectMenu(page, 'warding_item');
      await shot(page, 'ward_menu_before');
      await press(page, 'Enter'); await page.waitForTimeout(300);
      await shot(page, 'ward_menu_after');
      let st = await page.evaluate(() => window.__tfbt.state());
      check('F4: Dupa Penolak terpakai → 120 langkah aktif', st.world.wardSteps === 120 && !st.items.warding_item, JSON.stringify({ w: st.world, i: st.items }));
      await press(page, 'Escape'); await press(page, 'Escape');
      await page.waitForFunction(() => window.__tfbt.inputLayer() === 'world');
      // berjalan bolak-balik di rumput timur ±40 langkah: tidak ada encounter, sisa langkah berkurang
      await page.evaluate(() => window.__tfbt.qa.teleport(1420, 660));
      for (let i = 0; i < 6; i++) await hold(page, i % 2 ? 'ArrowLeft' : 'ArrowRight', 1100);
      const w = await world(page);
      check('F4: selama dupa aktif tidak ada encounter liar', !(await page.evaluate(() => window.__tfbt.activeScenes().includes('BattleScene'))) && w.encounter.log.length === 0, JSON.stringify(w.encounter));
      check('F4: sisa langkah berkurang hanya di rumput', w.wardSteps < 120 && w.wardSteps > 40, String(w.wardSteps));
      await shot(page, 'ward_walk_grass');
    }

    if (want('residents')) {
      await fresh(page);
      await devWorld(page, 'c2_start'); // Aveloria Bab II
      let w = await world(page);
      const acts = w.city?.activities ?? [];
      check('F7: Aveloria — 5 warga beraktivitas (nyangkul, menimba, ngobrol×2, anak)', acts.length === 5 && ['hoe', 'draw', 'chat', 'child'].every(k => acts.some(a => a.kind === k)), JSON.stringify(acts));
      for (const [name, x, y] of [['res_aveloria_well', 528, 930], ['res_aveloria_chat', 410, 1060], ['res_aveloria_garden', 560, 660]]) {
        await page.evaluate(([tx, ty]) => window.__tfbt.qa.teleport(tx, ty), [x, y]);
        await page.waitForTimeout(900);
        await shot(page, name);
      }
      const poses = new Set();
      for (let i = 0; i < 12; i++) { (await world(page)).city.activities.forEach(a => poses.add(`${a.id}:${a.pose}`)); await page.waitForTimeout(250); }
      check('F7: pose berganti seiring waktu (cangkul naik/turun, timba, gestur)', ['gardener:hoe_up', 'gardener:hoe_down'].every(p => poses.has(p)) && [...poses].some(p => p.startsWith('water_drawer:draw_')), [...poses].join(' '));
      const child0 = (await world(page)).city.activities.find(a => a.kind === 'child');
      await page.waitForTimeout(1200);
      const child1 = (await world(page)).city.activities.find(a => a.kind === 'child');
      check('F7: anak kota berlarian (posisi berubah)', child0.x !== child1.x || child0.y !== child1.y, JSON.stringify([child0, child1]));
      // bicara dengan penimba
      await page.evaluate(() => window.__tfbt.qa.teleport(552, 884));
      await face(page, 'ArrowLeft');
      if ((await world(page)).target === 'water_drawer') { await press(page, 'Enter'); await page.waitForTimeout(300); await shot(page, 'res_aveloria_talk'); }
      const talk = await talkThrough(page);
      check('F7: penimba bisa diajak bicara (DRAFT_IMPL)', talk.some(l => l.startsWith('R3-RESIDENT-water_drawer')), JSON.stringify(talk));
      // Liora
      await fresh(page);
      await devWorld(page, 'c2_liora');
      w = await world(page);
      const lio = w.chapter2?.activities ?? [];
      check('F7: Liora — warga beraktivitas (6 desa inti + 5 perluasan R5d)', lio.length === 11 && ['hoe', 'draw', 'chat', 'child'].every(k => lio.some(a => a.kind === k)), JSON.stringify(lio));
      for (const [name, x, y] of [['res_liora_kids', 580, 500], ['res_liora_farm', 700, 600], ['res_liora_well', 440, 320]]) {
        await page.evaluate(([tx, ty]) => window.__tfbt.qa.teleport(tx, ty), [x, y]);
        await page.waitForTimeout(900);
        await shot(page, name);
      }
    }

    if (want('grave')) {
      await fresh(page);
      await devWorld(page, 'c2_veyrath_intro');
      let ok = await approach(page, 'oath_grave', 648, 420, 'ArrowUp');
      await shot(page, 'grave_overview');
      check('D6: makam penjaga bisa diperiksa', ok, JSON.stringify((await world(page)).target));
      await press(page, 'Enter'); await page.waitForTimeout(300);
      await shot(page, 'grave_dialogue');
      const lines = await talkThrough(page);
      check('D6: makam + legenda Torvan (sesudah bergabung, sebelum Veyrath)', lines.some(l => l.startsWith('R3-OG-0')) && lines.some(l => l.startsWith('R3-OG-T')), JSON.stringify(lines));
      ok = await approach(page, 'oath_note_2', 900, 262, 'ArrowUp');
      await shot(page, 'oath_note2_overview');
      await press(page, 'Enter');
      const l2 = await talkThrough(page);
      check('D6: catatan sumpah #2 sebelum pemicu Veyrath', ok && l2.some(l => l.startsWith('R3-ON2')), JSON.stringify(l2));
      ok = await approach(page, 'oath_note_1', 476, 522, 'ArrowUp');
      await press(page, 'Enter');
      const l1 = await talkThrough(page);
      check('D6: catatan sumpah #1 di jalur penebang', ok && l1.some(l => l.startsWith('R3-ON1')), JSON.stringify(l1));
      await shot(page, 'oath_note1_overview');
    }

    check('Tanpa error konsol/pageerror', errors.length === 0, errors.slice(0, 5).join(' | '));
  } finally { await browser.close(); }
} finally {
  server?.kill();
  const failed = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} PASS — screenshot: ${outDir}`);
  process.exit(failed ? 1 : 0);
}
