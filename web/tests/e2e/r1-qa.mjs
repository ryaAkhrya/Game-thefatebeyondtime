// Revision 01 Phase R1 + Mode Developer — browser visual & functional QA (1920x1080 & 1366x768).
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

const webRoot = resolve('web');
const outDir = resolve('.dev-cache/test-artifacts/r1');
mkdirSync(outDir, { recursive: true });
const PORT = 4201;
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

const press = async (p, key, n = 1, delay = 100) => {
  for (let i = 0; i < n; i++) { await p.keyboard.press(key); await p.waitForTimeout(delay); }
};

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && detail ? ' -> ' + detail : ''}`);
};

try {
  await startServer();
  const browser = await chromium.launch({ channel: CHANNEL, headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    await context.addInitScript(() => {
      localStorage.setItem('tfbt.settings.v1', JSON.stringify({ schema: 'settings_v1', values: { text_speed: 'instant', screen_shake: false, reduced_flashes: true } }));
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

    await page.goto(BASE + '?qa=1');
    await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 15000 });
    await page.waitForTimeout(400);

    const disp = await page.evaluate(() => window.__tfbt.display());
    check('C1: battleZoom = 3 di 1920x1080', disp.battleZoom === 3, JSON.stringify(disp));
    check('Title layout clean', (await page.evaluate(() => window.__tfbt.layoutIssues())).length === 0);

    // Buka Mode Developer lewat F9
    await press(page, 'F9', 1, 200);
    await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 5000 });
    check('F9 membuka DevMenuScene', true);
    check('DevMenu layout clean', (await page.evaluate(() => window.__tfbt.layoutIssues())).length === 0);
    // Toggle God Mode ON
    await press(page, 'Enter', 1, 200);
    await page.screenshot({ path: resolve(outDir, 'r1_dev_menu.png') });

    // Lompat ke Bab I · Hutan 1 (Awal) untuk cek Nambo pilot + banner area
    for (let n = 0; n < 30 && !(await page.evaluate(() => window.__tfbt.focus() === 'menu:jump:c1_start')); n++) await press(page, 'ArrowDown', 1, 50); // per id: daftar utilitas bisa bertambah
    await press(page, 'Enter', 1, 400);
    await page.waitForFunction(() => window.__tfbt.activeScenes().includes('WorldScene'), null, { timeout: 8000 });
    await page.waitForTimeout(1400);
    // Selesaikan dialog pembuka C1-01
    for (let i = 0; i < 20; i++) {
      const w = await page.evaluate(() => window.__tfbt.world());
      if (!w?.dialogue && !w?.busy) break;
      await press(page, 'Enter', 1, 140);
    }
    await page.waitForTimeout(300);
    await page.screenshot({ path: resolve(outDir, 'r1_world_banner_prompt.png') });

    // Jalan ke timur untuk ketemu Pilot Nambo (x ~ 352)
    await page.evaluate(() => window.__tfbt.qa.teleport(320, 408));
    await page.waitForTimeout(250);
    await page.screenshot({ path: resolve(outDir, 'r1_nambo_world.png') });

    // Cek Pause Menu H1: Simpan & Muat terpisah + Mode Developer
    await press(page, 'Escape', 1, 250);
    await page.waitForFunction(() => window.__tfbt.activeScenes().includes('PauseScene'), null, { timeout: 5000 });
    const pauseTexts = await page.evaluate(() => window.__tfbt.sceneTexts('PauseScene'));
    check('H1: PauseMenu memisah Simpan dan Muat', pauseTexts.includes('Simpan') && pauseTexts.includes('Muat') && !pauseTexts.includes('Simpan / Muat'), JSON.stringify(pauseTexts));
    await page.screenshot({ path: resolve(outDir, 'r1_pause_menu.png') });
    await press(page, 'Escape', 1, 200);

    // Buka DevMenu via F9 -> lompat ke Bab III Boss Chronolith (uji Velthia 5 jurus + Kembali C7, B8 kaki, C1 zoom 3x, E1 menang instan God Mode)
    await press(page, 'F9', 1, 200);
    await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 5000 });
    // Cari preset Bab III Boss Chronolith berdasarkan id (urutan preset bisa bertambah)
    for (let n = 0; n < 30 && !(await page.evaluate(() => window.__tfbt.focus() === 'menu:jump:c3_chronolith')); n++) await press(page, 'ArrowDown', 1, 50);
    await press(page, 'Enter', 1, 500);
    await page.waitForFunction(() => window.__tfbt.activeScenes().includes('BattleScene'), null, { timeout: 10000 });
    await page.waitForFunction(() => { const b = window.__tfbt.battle(); return b && !b.locked; }, null, { timeout: 10000 });
    await page.waitForTimeout(250);
    await page.screenshot({ path: resolve(outDir, 'r1_battle_3x_chronolith.png') });

    // Buka F9 di battle dan pilih Menang Instan untuk uji layar kemenangan E1
    await press(page, 'F9', 1, 200);
    await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 5000 });
    for (let n = 0; n < 30 && !(await page.evaluate(() => window.__tfbt.focus() === 'menu:battle_win')); n++) await press(page, 'ArrowDown', 1, 50); // Menang Instan Battle (per id)
    await press(page, 'Enter', 1, 400);
    await page.waitForFunction(() => window.__tfbt.battle()?.outcome === 'victory', null, { timeout: 8000 });
    await page.waitForTimeout(1000);
    const battleTexts = await page.evaluate(() => window.__tfbt.sceneTexts('BattleScene'));
    check('E1: Layar menang memakai MENANG dan tanpa tombol Ke Judul/Lanjutkan', battleTexts.includes('MENANG') && !battleTexts.includes('Ke Judul') && !battleTexts.includes('Lanjutkan'), JSON.stringify(battleTexts));
    await page.screenshot({ path: resolve(outDir, 'r1_victory_receipt.png') });

    // Cek juga battle Bab IV Varlgrim + Riftborn (B8 hover) via ?qa=1
    await page.evaluate(() => window.__tfbt.qa.chapter4('trial', 'fortress_aegis_trial'));
    await page.waitForFunction(() => { const b = window.__tfbt.battle(); return b && !b.locked && b.encounter === 'fortress_aegis_trial'; }, null, { timeout: 10000 });
    await page.waitForTimeout(200);
    // Matikan God Mode dulu supaya serangan Yaric tidak langsung 1-hit kill sebelum giliran Velthia
    await press(page, 'F9', 1, 200);
    await page.waitForFunction(() => window.__tfbt.activeScenes().includes('DevMenuScene'), null, { timeout: 5000 });
    await press(page, 'Enter', 1, 150); // God Mode OFF
    await press(page, 'Escape', 1, 200);
    // Yaric Bertahan -> giliran Velthia (punya jurus + Kembali)
    for (let n = 0; n < 8; n++) {
      if (await page.evaluate(() => window.__tfbt.focus() === 'menu:defend')) break;
      await press(page, 'ArrowDown', 1, 60);
    }
    await press(page, 'Enter', 1, 200);
    await page.waitForFunction(() => { const b = window.__tfbt.battle(); return b && !b.locked && b.order[b.cursor] === 'C02'; }, null, { timeout: 10000 });
    // Buka submenu Jurus Velthia (Perlindungan -> Serang -> Jurus)
    await press(page, 'ArrowDown', 2, 80);
    await press(page, 'Enter', 1, 200);
    await press(page, 'ArrowDown', 6, 60);
    await page.screenshot({ path: resolve(outDir, 'r1_battle_velthia_skills_c7.png') });
    const skillTexts = await page.evaluate(() => window.__tfbt.sceneTexts('BattleScene'));
    check('C7: Submenu Jurus Velthia menampilkan Kembali tanpa terpotong', skillTexts.includes('Kembali') && !skillTexts.includes('Selaras Langkah'), JSON.stringify(skillTexts)); // R2 (K8): maks 3 jurus aktif, jadi daftar muat tanpa gulir
    check('Zero console/page errors during browser QA', errors.length === 0, errors.join('; '));
  } finally {
    await browser.close();
  }
} finally {
  server?.kill();
}
if (results.some(r => !r.ok)) process.exitCode = 1;
