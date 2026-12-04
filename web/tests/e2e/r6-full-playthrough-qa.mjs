// Revision 01 — R6: PLAYTHROUGH PENUH otomatis Title → Bab I–IV → Ending (kredit, "game.complete"), TANPA preset/teleport.
// Turunan r3-playthrough-qa.mjs (Bab I–III identik) + Bab IV (Benteng, Varlgrim, Heart, Aveloria pascaruntuh) + Ending.
// START=c4 → mulai dari akhir Bab III asli lewat hook QA chapter4('c3end') (handoff Bab III→IV tetap dimainkan) untuk iterasi cepat.
// Autopilot berjalan dengan tombol panah mengikuti jalur BFS di grid pijakan (hook QA hanya-baca qa.grid/qa.mapInfo),
// berbicara dengan Enter, dan mencatat: softlock (tidak ada kemajuan), lompatan posisi (calon teleport), encounter liar
// (jumlah, langkah di rumput per encounter), area & waktu. Battle diselesaikan dengan hook QA battleWin (bukan preset).
// Jalankan dari root repo setelah build: node web/tests/e2e/r3-playthrough-qa.mjs   (E2E_HEADED=1 untuk melihat)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

const webRoot = resolve('web');
const outDir = resolve('.dev-cache/test-artifacts/r6-playthrough');
mkdirSync(outDir, { recursive: true });
const PORT = 4216;
const START = process.env.START ?? 'title';
const BASE = `http://127.0.0.1:${PORT}/`;
const CHANNEL = process.env.E2E_CHANNEL ?? 'msedge';
const CELL = 8;
let server;
async function startServer() {
  server = spawn(process.execPath, [resolve(webRoot, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort'], { cwd: webRoot, stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('vite preview timeout')), 20000);
    server.stdout.on('data', d => { if (String(d).includes('127.0.0.1')) { clearTimeout(t); res(); } });
    server.on('exit', c => rej(new Error('vite preview exited: ' + c)));
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' -> ' + detail : ''}`); };
const report = { startedAt: new Date().toISOString(), steps: [], areas: [], teleports: [], softlocks: [], encounters: [], battles: [], notes: [], r4Labels: {} };

let page;
const W = () => page.evaluate(() => window.__tfbt.world());
const S = () => page.evaluate(() => window.__tfbt.state());
const scenes = () => page.evaluate(() => window.__tfbt.activeScenes());
const layer = () => page.evaluate(() => window.__tfbt.inputLayer());
const shot = name => page.screenshot({ path: resolve(outDir, `${name}.png`) });
async function key(k, ms = 40) { await page.keyboard.down(k); await sleep(ms); await page.keyboard.up(k); }

// ------------------------------------------------------------ pemantau posisi (teleport) & encounter
let last = null; // {area,x,y,log}
let grassSteps = 0, lastZone = null;
async function observe(tag = '') {
  const w = await W();
  if (!w) return null;
  if (last && last.area === w.area) {
    const d = Math.hypot(w.x - last.x, w.y - last.y);
    const logNew = w.log.slice(Math.max(0, w.log.length - 6)).join(',');
    if (d > 40 && !/wrap#|changeArea|interior|fly/.test(logNew)) report.teleports.push({ area: w.area, from: [last.x, last.y], to: [w.x, w.y], d: Math.round(d), tag, objective: w.objective, recentLog: w.log.slice(-4) });
    if (w.encounter.zone) grassSteps += d / 16;
  }
  if (!last || last.area !== w.area) report.areas.push({ area: w.area, at: Math.round(performance.now() / 1000), objective: w.objective });
  last = { area: w.area, x: w.x, y: w.y };
  return w;
}

// ------------------------------------------------------------ menunggu dunia tenang (dialog, battle, transisi)
async function handleBattle() {
  await page.waitForFunction(() => { const b = window.__tfbt.battle(); return b && !b.locked; }, null, { timeout: 20000 }).catch(() => undefined);
  const b = await page.evaluate(() => window.__tfbt.battle());
  const enc = b?.encounter ?? '?';
  const wild = String(enc).startsWith('wild_');
  if (wild) { report.encounters.push({ enc, area: last?.area, grassSteps: Math.round(grassSteps) }); grassSteps = 0; }
  report.battles.push({ enc, area: last?.area });
  if (report.battles.length <= 60) await shot(`battle_${String(report.battles.length).padStart(2, '0')}_${enc}`);
  await page.evaluate(() => window.__tfbt.qa.battleWin());
  for (let i = 0; i < 80; i++) {
    const sc = await scenes();
    if (sc.includes('WorldScene') && !sc.includes('BattleScene')) break;
    await key('Enter'); await sleep(350);
  }
  last = null; // kembali dari battle = posisi dipulihkan, bukan teleport
}
/** R4: momen naskah yang di-screenshot untuk review GD (label "???" → nama, tawa Velthia, teh, bisikan, api unggun). */
const R4_SHOTS = {
  'C1-02-L001': 'c1_nambo_unknown', 'C1-02-L011': 'c1_nambo_reveal', 'C1-06-L001': 'c1_talric_unknown', 'C1-06-L013': 'c1_talric_reveal',
  'C1-07-L002': 'c1_azie_reveal', 'C1-08-X001': 'c1_velthia_window', 'C1-08-L001': 'c1_velthia_unknown', 'C1-08-L006': 'c1_velthia_reveal', 'C1-08-L038': 'c1_velthia_laugh',
  'C2-03-L001': 'c2_zira_unknown', 'C2-03-L005': 'c2_zira_reveal', 'C2-03-L014': 'c2_zira_tea', 'C2-03-L038': 'c2_zira_fate',
  'C2-04-X007': 'c2_yaric_claim_1', 'C2-04-X008': 'c2_yaric_claim_2', 'C2-04-X003': 'c2_whisper', 'C2-05-L002': 'c2_torvan_unknown', 'C2-05-L010': 'c2_torvan_reveal',
  'C2-07-X006': 'c2_veyrath_last', 'C2-07-L007': 'c2_veyrath_pulang', 'R4-CF-00': 'c2_campfire', 'R4-CF-00G': 'c2_campfire_gate', 'R4-CF-19': 'c2_campfire_fear',
  'C2-09-L030': 'c2_velthia_soup', 'C2-09-L050': 'c2_velthia_saja',
};
/** R4: adegan di dalam rumah (teh Zira) — sesudah dialog, jalan ke keset pintu (x 184–232) lalu turun. */
async function leaveInterior() {
  const r = await page.evaluate(() => window.__tfbt.interior?.());
  if (!r || r.busy) { await sleep(200); return; }
  report.interiors = [...(report.interiors ?? []), { id: r.id, log: r.log }];
  const dx = 208 - r.x;
  if (Math.abs(dx) > 14) await key(dx > 0 ? 'ArrowRight' : 'ArrowLeft', Math.round(Math.abs(dx) / 92 * 1000));
  await key('ArrowDown', 1800); await sleep(500);
}
async function settle(label, maxMs = 60000) {
  const t0 = Date.now();
  let lastSig = '', still = Date.now();
  while (Date.now() - t0 < maxMs) {
    const sc = await scenes();
    if (sc.includes('BattleScene')) { await handleBattle(); continue; }
    const ly = await layer();
    const w = await W().catch(() => null);
    if (sc.includes('EndingScene')) return 'ending';
    const trMode = await page.evaluate(() => window.__tfbt.transition()?.mode ?? 'open');
    if (w && !w.busy && ly === 'world' && !w.dialogue && !sc.includes('TransitionScene_cover') && trMode === 'open') { await observe(label); return 'idle'; }
    if (ly === 'interior') { await leaveInterior(); continue; }
    if (['pause', 'rpg-menu', 'settings', 'save-load', 'journal', 'move-reminder', 'shop'].includes(ly)) { await key('Escape'); await sleep(250); continue; }
    const dl = w?.dialogue;
    if (dl?.line) { report.dialogLines = report.dialogLines ?? []; if (report.dialogLines.at(-1) !== dl.line) report.dialogLines.push(dl.line); }
    if (dl && R4_SHOTS[dl.line] && dl.state !== 'typing') { report.r4Labels[dl.line] = dl.label; await shot(`r4_${R4_SHOTS[dl.line]}`); delete R4_SHOTS[dl.line]; }
    if (w?.dialogue || ['dialogue', 'slice-end', 'story-transition', 'new-move', 'choice'].includes(ly) || !w) { await key('Enter'); await sleep(260); }
    else await sleep(150);
    const sig = JSON.stringify([sc, ly, w?.x, w?.y, w?.dialogue?.line, w?.busy]);
    if (sig !== lastSig) { lastSig = sig; still = Date.now(); }
    else if (Date.now() - still > 20000) { report.softlocks.push({ label, scenes: sc, layer: ly, world: w && { area: w.area, x: w.x, y: w.y, busy: w.busy, objective: w.objective, dialogue: w.dialogue?.line, log: w.log.slice(-8) } }); await shot(`softlock_${report.softlocks.length}`); return 'softlock'; }
  }
  report.softlocks.push({ label, timeout: true });
  return 'timeout';
}

// ------------------------------------------------------------ jalur
const T0 = Date.now();
let gridCache = null;
let stepDeadline = Infinity;
const late = () => Date.now() > stepDeadline;
async function grid(force = false) {
  const w = await W();
  if (!force && gridCache && gridCache.area === w.area) return gridCache;
  gridCache = await page.evaluate(c => window.__tfbt.qa.grid(c), CELL);
  return gridCache;
}
function bfs(g, from, isGoal) {
  const { cols, rows, data } = g;
  const idx = (i, j) => j * cols + i;
  const si = Math.max(0, Math.min(cols - 1, Math.floor(from.x / CELL))), sj = Math.max(0, Math.min(rows - 1, Math.floor(from.y / CELL)));
  const prev = new Int32Array(cols * rows).fill(-2);
  const q = [idx(si, sj)]; prev[q[0]] = -1;
  for (let h = 0; h < q.length; h++) {
    const k = q[h], i = k % cols, j = (k - i) / cols;
    if (isGoal(i * CELL + CELL / 2, j * CELL + CELL / 2) && data[k] === '1') {
      const path = []; for (let c = k; c !== -1; c = prev[c]) path.push([(c % cols) * CELL + CELL / 2, Math.floor(c / cols) * CELL + CELL / 2]);
      return path.reverse();
    }
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
      const nk = idx(ni, nj); if (prev[nk] !== -2 || data[nk] !== '1') continue;
      prev[nk] = k; q.push(nk);
    }
  }
  return null;
}
/** Ringkas jalur sel menjadi titik belok (segmen lurus). */
function corners(path) {
  if (path.length < 3) return path;
  const out = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const [a, b, c] = [path[i - 1], path[i], path[i + 1]];
    if ((a[0] === b[0]) !== (b[0] === c[0])) out.push(b);
  }
  out.push(path.at(-1));
  return out;
}
/** Jalan ke titik dengan menahan panah; berhenti bila dunia sibuk (pemicu/encounter/dialog). */
async function segment(tx, ty, sprint) {
  let w = await W();
  const horiz = Math.abs(tx - w.x) > Math.abs(ty - w.y);
  const k = horiz ? (tx > w.x ? 'ArrowRight' : 'ArrowLeft') : (ty > w.y ? 'ArrowDown' : 'ArrowUp');
  if (sprint) await page.keyboard.down('Shift');
  await page.keyboard.down(k);
  let best = Infinity, stuckAt = Date.now(), status = 'arrived';
  try {
    for (let n = 0; n < 400 && !late(); n++) {
      await sleep(30);
      w = await observe('walk');
      if (!w || w.busy || (await layer()) !== 'world' || w.dialogue) { status = 'interrupted'; break; }
      const rem = horiz ? (tx - w.x) * (k === 'ArrowRight' ? 1 : -1) : (ty - w.y) * (k === 'ArrowDown' ? 1 : -1);
      if (rem <= 2) break;
      if (rem < best - 0.5) { best = rem; stuckAt = Date.now(); } else if (Date.now() - stuckAt > 700) { status = 'stuck'; break; }
    }
  } finally { await page.keyboard.up(k); if (sprint) await page.keyboard.up('Shift'); }
  return status;
}
async function walkTo(isGoal, label, { sprint = true, tries = 6 } = {}) {
  for (let t = 0; t < tries; t++) {
    if (late()) return 'timeout';
    const w = await W();
    if (isGoal(w.x, w.y)) return 'arrived';
    const g = await grid(true);
    const path = bfs(g, w, isGoal);
    if (!path) { report.notes.push(`tanpa jalur: ${label} dari ${w.area} ${w.x},${w.y}`); return 'nopath'; }
    let status = 'arrived';
    for (const [x, y] of corners(path).slice(1)) {
      status = await segment(x, y, sprint);
      if (status !== 'arrived') break;
    }
    if (status === 'interrupted') return 'interrupted';
    if (status === 'stuck') { await key(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'][t % 4], 160); continue; }
    const end = await W();
    if (isGoal(end.x, end.y)) return 'arrived';
  }
  return 'stuck';
}
const inRect = (r, pad = 0) => (x, y) => x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
async function mapInfo() { return page.evaluate(() => window.__tfbt.qa.mapInfo()); }
/** `chest#?` → salinan terdekat (hutan Bab I berulang: pemain digeser mundur satu periode sebelum jalur semak dilalui). */
async function resolveCopy(id, kind) {
  if (!id.endsWith('#?')) return id;
  const m = await mapInfo(), w = await W(), pre = id.slice(0, -1);
  const list = m[kind].filter(x => x.id.startsWith(pre) && x.enabled !== false);
  list.sort((a, b) => Math.abs(a.x + a.w / 2 - w.x) - Math.abs(b.x + b.w / 2 - w.x));
  return list[0]?.id ?? id;
}

// ------------------------------------------------------------ aksi tingkat tinggi
async function trigger(id, label = id) {
  id = await resolveCopy(id, 'triggers');
  const m = await mapInfo();
  const t = m.triggers.find(x => x.id === id);
  if (!t) throw Error(`pemicu ${id} tidak ada di ${m.area}`);
  // berdiri di dalam pemicu (pemicu dicek pada y-2 → titik tengah)
  const inside = (x, y) => x >= t.x + 2 && x <= t.x + t.w - 2 && y - 2 >= t.y && y - 2 <= t.y + t.h;
  // pemicu hanya menyala saat DIMASUKI: bila sudah berdiri di dalamnya (mis. masuk saat dunia sibuk), keluar dulu
  const w0 = await W();
  if (inside(w0.x, w0.y)) await walkTo((x, y) => !(x >= t.x - 12 && x <= t.x + t.w + 12 && y - 2 >= t.y - 12 && y - 2 <= t.y + t.h + 12), `${label}:keluar`);
  const r = await walkTo(inside, label);
  return settle(label);
}
async function interact(id, label = id) {
  const diag = [];
  id = await resolveCopy(id, 'interactables');
  for (let attempt = 0; attempt < 4 && !late(); attempt++) {
    const m = await mapInfo();
    const r = m.interactables.find(i => i.id === id);
    if (!r) throw Error(`objek ${id} tidak ada di ${m.area}`);
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    const cands = [
      { f: 'ArrowUp', goal: (x, y) => Math.abs(x - cx) <= Math.max(4, r.w / 2 - 6) && y >= r.y + r.h + 2 && y <= r.y + r.h + 22 },
      { f: 'ArrowDown', goal: (x, y) => Math.abs(x - cx) <= Math.max(4, r.w / 2 - 6) && y <= r.y + 18 && y >= r.y - 14 },
      { f: 'ArrowLeft', goal: (x, y) => x >= r.x + r.w && x <= r.x + r.w + 18 && y >= cy - 4 && y <= r.y + r.h + 14 },
      { f: 'ArrowRight', goal: (x, y) => x <= r.x && x >= r.x - 18 && y >= cy - 4 && y <= r.y + r.h + 14 },
    ];
    const order = [...cands.slice(attempt % 4), ...cands.slice(0, attempt % 4)];
    for (const c of order) {
      if (late()) break;
      const st = await walkTo(c.goal, `${label}:${c.f}`);
      if (st === 'interrupted') { await settle(label); continue; }
      if (st !== 'arrived') { diag.push(`${c.f}:${st}`); continue; }
      await key(c.f, 30); await sleep(120);
      const w = await W();
      diag.push(`${c.f}:at ${w.x},${w.y} target=${w.target}`);
      if (w.target === id) { await key('Enter'); await sleep(250); return settle(label); }
    }
  }
  report.notes.push(`gagal berinteraksi: ${id} box=${JSON.stringify((await mapInfo()).interactables.find(i => i.id === id))} ${diag.slice(0, 12).join(' | ')}`);
  return 'fail';
}
const flag = f => async () => !!(await S()).flags[f];
async function step(label, done, act, tries = 3, budgetSec = Number(process.env.STEP_BUDGET ?? 240)) {
  const t0 = Date.now();
  stepDeadline = t0 + budgetSec * 1000;
  console.log(`[${Math.round((t0 - T0) / 1000)}s] langkah: ${label}`);
  for (let i = 0; i < tries && !(await done()); i++) {
    const r = await act();
    if (r === 'softlock' || r === 'timeout') break;
  }
  stepDeadline = Infinity;
  const ok = await done();
  const w = await W().catch(() => null);
  report.steps.push({ label, ok, sec: Math.round((Date.now() - t0) / 1000), area: w?.area, objective: w?.objective });
  check(`langkah: ${label}`, ok, ok ? '' : JSON.stringify({ area: w?.area, x: w?.x, y: w?.y, objective: w?.objective }));
  if (!ok) { await shot(`fail_${label.replace(/[^a-z0-9]+/gi, '_')}`); throw Error(`berhenti di langkah: ${label}`); }
}
async function walkArea(target, label) {
  // berjalan sampai area berganti (pemicu tepi peta) — dipakai untuk perpindahan antarpeta dengan berjalan
  const m = await mapInfo();
  const t = m.triggers.find(x => x.id === target);
  const area0 = (await W()).area, pad = CELL + 2;
  const st = await walkTo((x, y) => x >= t.x - pad && x <= t.x + t.w + pad && y - 2 >= t.y - pad && y - 2 <= t.y + t.h + pad, label);
  // pemicu tepi peta bisa lebih sempit dari sel grid: dorong ke arah tepi peta seperti pemain menahan tombol
  if (st === 'arrived' && (await W()).area === area0) {
    const info = await page.evaluate(() => window.__tfbt.qa.grid(64));
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
    const dir = t.w < t.h ? (cx < info.w / 2 ? 'ArrowLeft' : 'ArrowRight') : (cy < info.h / 2 ? 'ArrowUp' : 'ArrowDown');
    await key(dir, 700);
  }
  return settle(label);
}

// ------------------------------------------------------------ PLAYTHROUGH
const t0 = Date.now();
try {
  await startServer();
  const browser = await chromium.launch({ channel: CHANNEL, headless: !process.env.E2E_HEADED });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 });
    await context.addInitScript(() => { localStorage.clear(); localStorage.setItem('tfbt.settings.v1', JSON.stringify({ schema: 'settings_v1', values: { text_speed: 'instant' } })); });
    page = await context.newPage();
    page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
    await page.goto(BASE + '?qa=1');
    await page.waitForFunction(() => window.__tfbt?.activeScenes().includes('TitleScene'), null, { timeout: 20000 });
    await sleep(600);
    if (START === 'c4') {
      await page.evaluate(() => window.__tfbt.qa.chapter4('c3end', undefined, { dragon: true, bandit: true }));
      await page.waitForFunction(() => window.__tfbt.activeScenes().includes('WorldScene'), null, { timeout: 15000 });
      await sleep(1500); await settle('c3end');
      await step('C3 pintu keluar → Bab III selesai', flag('chapter.3_complete'), () => interact('hall_exit'));
    } else {
    // Title → Mulai Baru (item pertama saat belum ada save)
    await key('Enter'); await sleep(400);
    await page.waitForFunction(() => window.__tfbt.activeScenes().includes('WorldScene'), null, { timeout: 15000 });
    await sleep(2500);
    await settle('intro');
    await shot('c1_start');

    // ===================== BAB I =====================
    await step('C1 periksa jejak tanah', flag('c1.examined_ground'), () => interact('ground_tracks'));
    await step('C1 periksa pedang → sadar', flag('story.c1_awake'), () => interact('sword'));
    await step('C1 bertemu Nambo', flag('story.c1_nambo'), () => trigger('nambo_zone'));
    await shot('c1_nambo');
    await step('C1 baca papan pertama', flag('c1.sign_read'), () => interact('sign#0'));
    await step('C1 papan kedua → pengulangan disadari', flag('c1.loop_noticed'), () => interact('sign#1'));
    await step('C1 peti potion', flag('reward.c1_chest_potion.claimed'), () => interact('chest#0'));
    await step('C1 jalur semak terbuka', flag('story.c1_loop'), () => trigger('trail_enter#0'));
    await step('C1 Hollowling pertama', flag('battle.first_hollowling'), () => trigger('demo_end#0'));
    // encounter liar Bab I: kembali sebentar ke jalan hutan (zona rumput selatan jalan) seperti pemain yang menjelajah
    {
      const before = report.encounters.length;
      await walkTo((x, y) => x > 980 && x < 1000 && y > 540 && y < 560, 'C1 jelajah rumput');
      await settle('C1 jelajah');
      for (let i = 0; i < 6 && report.encounters.length === before; i++) { await walkTo((x, y) => Math.abs(x - (i % 2 ? 1400 : 950)) < 6 && y > 540 && y < 560, 'C1 rumput bolak-balik'); await settle('C1 rumput'); }
      report.notes.push(`Bab I: encounter liar saat menyusuri rumput hutan: ${report.encounters.length - before}`);
    }
    await step('C1 keluar hutan', async () => (await W()).area === 'forest_edge', async () => { const m = await mapInfo(); const id = m.interactables.find(i => i.id.startsWith('forest_exit') && i.enabled)?.id; return interact(id); });
    await shot('c1_forest_edge');
    await step('C1 Mournfang', flag('boss.mournfang'), async () => { await trigger('boss_checkpoint').catch(() => undefined); return trigger('mournfang'); });
    await step('C1 menuju Aveloria', async () => (await W()).area === 'aveloria', () => interact('slice_exit'));
    await shot('c1_aveloria_vista');
    await step('C1 gerbang Aveloria', flag('story.c1_gate'), () => trigger('city_gate'));
    await shot('c1_aveloria_plaza');
    await step('C1 arsip Azie', flag('story.c1_archive'), () => interact('azie'));
    await step('C1 audiensi Velthia', flag('story.c1_velthia'), () => trigger('city_audience'));
    await step('C1 dua dentang lonceng → Bab I selesai', async () => (await S()).chapter === 'II', () => trigger('city_bells'));

    // ===================== BAB II =====================
    await settle('C2 mulai');
    await shot('c2_start');
    await step('C2 Azie: dua catatan', flag('story.c2_depart'), () => interact('azie'));
    await step('C2 Velthia: surat pengantar', flag('story.c2_farewell'), () => interact('velthia'));
    await shot('c2_aveloria_residents');
    await step('C2 berjalan keluar kota ke Jalan Barat', async () => (await W()).area === 'west_road', () => walkArea('city_south_exit', 'keluar selatan'));
    await shot('c2_west_road_arrive');
    await step('C2 pos istirahat Jalan Barat: ambil bungkusan', flag('r3.west_rest_pack'), () => interact('west_rest_pack'));
    await step('C2 pos istirahat: beristirahat', async () => (await W()).log.includes('rest:animated'), () => interact('west_rest'));
    await shot('c2_west_rest');
    await step('C2 Tebing Angin: naga Sayap Senja', flag('r3.dragon_tamed'), () => trigger('cliff_enter'), 2).catch(e => report.notes.push(String(e)));
    await step('C2 berjalan ke Liora', async () => (await W()).area === 'liora', () => walkArea('west_to_liora', 'ke Liora'));
    await shot('c2_liora');
    await step('C2 Zira', flag('story.c2_zira'), () => interact('zira'));
    await step('C2 ke Hutan Lama (utara desa)', async () => (await W()).area === 'forest_2', () => walkArea('liora_north_exit', 'ke Hutan Lama'));
    await step('C2 bayangan di jalur penebang', flag('c2.shadow_seen'), () => trigger('forest2_shadow'));
    await step('C2 catatan sumpah #1 (foreshadow)', async () => (await W()).log.includes('interact:oath_note_1'), () => interact('oath_note_1'));
    await step('C2 batu penanda → nama Yaric', flag('story.c2_forest'), () => interact('forest2_marker'));
    await step('C2 Torvan bergabung', flag('party.torvan_joined'), () => interact('torvan'));
    await step('C2 makam penjaga (foreshadow + legenda Torvan)', async () => (await W()).log.includes('interact:oath_grave'), () => interact('oath_grave'));
    await shot('c2_oath_grave');
    await step('C2 tutorial duo', flag('battle.duo_tutorial'), () => trigger('forest2_tutorial'));
    await step('C2 penanda kedua', flag('c2.second_marker'), () => interact('forest2_second_marker'));
    await step('C2 catatan sumpah #2 (foreshadow)', async () => (await W()).log.includes('interact:oath_note_2'), () => interact('oath_note_2'));
    await step('C2 patroli (opsional)', flag('battle.forest2_patrol'), async () => { await interact('forest2_patrol'); await sleep(21000); return interact('forest2_patrol'); }, 2).catch(e => report.notes.push(String(e)));
    await step('C2 Veyrath', flag('boss.veyrath'), () => trigger('forest2_veyrath'));
    await step('C2 catatan penjaga', flag('c2.fragment_a'), () => interact('fragment_a'));
    await step('C2 fragmen ramalan', flag('story.c2_fragments'), () => interact('fragment_b'));
    await step('C2 pulang: Hutan Lama → Liora (berjalan)', async () => (await W()).area === 'liora', () => walkArea('forest2_west_exit', 'pulang ke Liora'));
    await step('C2 pulang: Liora → Jalan Barat', async () => (await W()).area === 'west_road', () => walkArea('liora_south_exit', 'ke Jalan Barat'));
    await step('C2 pulang: Jalan Barat → Aveloria', async () => (await W()).area === 'aveloria', () => walkArea('west_to_aveloria', 'ke Aveloria'));
    // R4 (G7): api unggun Torvan diputar saat melewati pos istirahat Jalan Barat (atau cadangan di gerbang Aveloria)
    await step('R4 api unggun Torvan sudah diputar', flag('r4.c2_campfire'), () => settle('api unggun'));
    // R4 (G5): semua tokoh Bab I–II sudah dikenal lewat baris perkenalan (bukan derivasi save lama)
    await step('R4 label nama terbuka lewat perkenalan', async () => { const f = (await S()).flags; return ['C02', 'C03', 'C05', 'C06', 'C07', 'C08'].every(id => f[`known.${id}`]); }, () => settle('label'));
    await step('C2 lapor Velthia → Bab II selesai', async () => (await S()).chapter === 'III', () => interact('velthia'));

    // ===================== BAB III =====================
    await settle('C3 mulai');
    await shot('c3_crisis');
    await step('C3 audiensi → evakuasi diperintahkan', flag('c3.evac_ordered'), () => trigger('c3_audience'));
    await step('C3 Talric memimpin evakuasi', flag('c3.evac_done'), () => interact('talric'));
    await step('C3 Velthia memutuskan ikut', flag('story.c3_decision'), () => interact('velthia'));
    await step('C3 Torvan tinggal, Velthia bergabung', flag('party.velthia_joined'), () => interact('torvan'));
    await step('C3 berangkat ke Kuil Jejak', async () => (await W()).area === 'temple', () => trigger('c3_temple_exit'));
    await shot('c3_temple');
    await step('C3 catatan kuil', flag('c3.puzzle_note_read'), () => interact('temple_note'), 2).catch(e => report.notes.push(String(e)));
    await step('C3 teka-teki A (pilar 1-2-3)', flag('c3.puzzle_a'), async () => { for (const id of ['a_pillar_1', 'a_pillar_2', 'a_pillar_3']) await interact(id); });
    await step('C3 teka-teki B (cakram bersinar)', flag('c3.puzzle_b'), () => interact('b_disc_3'));
    await step('C3 teka-teki C (tiga alas)', flag('c3.puzzle_c'), async () => { for (let r = 0; r < 2; r++) for (const id of ['c_dial_l', 'c_dial_r', 'c_dial_m']) { if ((await S()).flags['c3.puzzle_c']) break; await interact(id); } });
    await step('C3 Oathguard (opsional)', flag('battle.temple_oathguard'), () => trigger('temple_fight1'), 1).catch(e => report.notes.push(String(e)));
    await step('C3 Chronolith', flag('boss.chronolith'), () => trigger('temple_chronolith'));
    await step('C3 catatan aula', flag('c3.varlgrim_name'), () => interact('hall_record'));
    await step('C3 pintu keluar → Bab III selesai', flag('chapter.3_complete'), () => interact('hall_exit'));
    } // akhir Bab I–III
    await settle('C3 selesai', 20000);
    await shot('c3_complete');

    // ===================== BAB IV =====================
    await step('C4 handoff: tiba di Benteng (C4-01)', flag('story.c4_entered'), () => settle('C4 mulai'));
    await shot('c4_arrival');
    await step('C4 laporan kurir A', flag('c4.report_a'), () => interact('courier_a'));
    await step('C4 Riftborn halaman', flag('battle.fortress_riftborn'), () => trigger('fortress_court_fight'));
    await step('C4 Gravorn aula', flag('battle.fortress_gravorn'), () => trigger('fortress_hall_fight'));
    await shot('c4_bell_hall');
    await step('C4 lentera aula (istirahat bebas)', async () => (await W()).log.some(l => /rest/.test(l)), () => interact('hall_lantern'), 1).catch(e => report.notes.push(String(e)));
    await step('C4 pos jaga barak', flag('battle.fortress_guardpost'), () => trigger('fortress_guardpost'));
    await step('C4 peti Potion barak', flag('c4.chest_potion'), () => interact('chest_potion'));
    await step('C4 catatan jaga (petunjuk segel)', flag('c4.watch_log_read'), () => interact('archive_log'));
    await step('C4 pusaka → Perlindungan', flag('c4.aegis_learned'), () => interact('archive_relic'));
    await shot('c4_archive_relic');
    await step('C4 peti jubah Arsip', flag('c4.chest_robe'), () => interact('chest_robe'));
    await step('C4 segel Fajar-Siang-Senja-Malam', flag('c4.seals_solved'), async () => { for (const id of ['seal_dawn', 'seal_noon', 'seal_dusk', 'seal_night']) await interact(id); });
    await step('C4 uji Perlindungan', flag('battle.fortress_aegis_trial'), () => interact('trial_pedestal'));
    await step('C4 peti zirah Ruang Uji', flag('c4.chest_plate'), () => interact('chest_plate'));
    await step('C4 koridor: jangkar A + B', flag('c4.rift_aligned'), async () => { await interact('anchor_a'); return interact('anchor_b'); });
    await shot('c4_corridor');
    await step('C4 encounter koridor', flag('battle.fortress_rift'), () => trigger('fortress_rift_fight'));
    await step('C4 tuas pintasan (opsional)', flag('c4.shortcut_open'), () => interact('shortcut_lever'), 1).catch(e => report.notes.push(String(e)));
    await step('C4 lentera Serambi → checkpoint', flag('checkpoint.c4_before_varlgrim'), () => interact('lantern_rest'));
    await step('C4 laporan kurir B', flag('c4.report_b'), () => interact('courier_b'));
    await step('C4 Varlgrim', flag('boss.varlgrim'), () => trigger('heart_confront'));
    await shot('c4_after_varlgrim');
    await step('C4 pengunci Yaric', flag('c4.heart_lock_yaric'), () => interact('heart_lock_yaric'));
    await step('C4 pengunci Velthia → Heart terbuka, menara runtuh', flag('c4.tower_fallen'), () => interact('heart_lock_velthia'));
    await shot('c4_tower_fall');
    await step('C4 Ruang Gema: benda A', flag('c4.memory_a'), async () => { await trigger('echo_enter').catch(() => undefined); return interact('echo_a'); });
    await step('C4 Ruang Gema: benda B → Varlgrim, Torvan, pengungkapan', flag('story.c4_creator_reveal'), () => interact('echo_b'));
    await shot('c4_creator_reveal');
    await step('C4 kembali ke Gerbang Luar → Aveloria', flag('c4.returned_aveloria'), () => interact('outer_gate'), 3, 420);
    // R6 U1: bila naga dijinakkan, pulang menumpang Sayap Senja (baris R6-U1 diputar)
    if ((await S()).flags['r3.dragon_tamed']) check('R6 U1: pulang dari Benteng menumpang naga', report.dialogLines?.includes('R6-U1-04'), String(report.dialogLines?.filter(l => l.startsWith('R6')).join(',')));
    await step('C4 adegan kembali (C4-07)', flag('c4.return_scene_seen'), () => settle('C4 kembali'));
    await shot('c4_aveloria_return');
    await step('C4 bicara Talric (opsional)', async () => (await W())?.log.includes('interact:talric') ?? true, () => interact('talric'), 1).catch(e => report.notes.push(String(e)));
    if ((await S()).flags['r5c.bandit_done']) { await interact('derrria').catch(() => undefined); check('R6 U2: Derria menyebut kain pedagang', report.dialogLines?.includes('R6-U2-01'), ''); }
    await step('C4 papan daftar (catatan Zira) → Bab IV selesai', flag('chapter.4_complete'), () => interact('c4_roster'));
    check('R6 U3: catatan Zira di papan daftar', report.dialogLines?.includes('R6-U3-01'), '');

    // ===================== ENDING =====================
    const E = () => page.evaluate(() => window.__tfbt.ending());
    await step('Ending dimulai otomatis', async () => !!(await E()), async () => { for (let i = 0; i < 60 && !(await E()); i++) { await key('Enter'); await sleep(300); } });
    const endSteps = [];
    {
      const tEnd = Date.now(); let lastStep = '', still = Date.now();
      while (Date.now() - tEnd < 420000) {
        const e = await E();
        if (!e) { await sleep(200); continue; }
        if (e.step !== lastStep) { endSteps.push(e.step); lastStep = e.step; still = Date.now(); await sleep(900); await shot(`end_${String(endSteps.length).padStart(2, '0')}_${e.step}`); }
        if (e.step === 'complete') break;
        if (e.step === 'walk' && e.x < 405) { await page.keyboard.down('ArrowRight'); await sleep(400); await page.keyboard.up('ArrowRight'); continue; }
        if (e.dialogue) { await key('Enter'); await sleep(e.dialogue.state === 'typing' ? 120 : 380); continue; }
        if (e.canAdvance && !e.changing) { await key('Enter'); await sleep(500); continue; }
        await sleep(250);
        if (Date.now() - still > 30000) { report.softlocks.push({ label: 'ending', step: e.step, e }); await shot('softlock_ending'); break; }
      }
    }
    report.endingSteps = endSteps;
    await step('Ending sampai layar akhir (game.complete)', flag('game.complete'), () => sleep(3000));
    check('Ending melewati semua beat publik (tanpa memories/message privat)', ['era', 'walk', 'artefact', 'archive', 'heirloom', 'heart', 'awakening', 'remember', 'cliff-arrival', 'promise', 'cloud-path', 'cloud-heart', 'silhouettes', 'continued', 'credits', 'complete'].every(s => endSteps.includes(s)), endSteps.join(','));

    check('Tanpa softlock sepanjang Title → Ending', report.softlocks.length === 0, JSON.stringify(report.softlocks));
    check('Tanpa error konsol/pageerror', errors.length === 0, errors.slice(0, 5).join(' | '));
  } finally {
    report.errors = errors;
    await browser.close();
  }
} catch (e) {
  report.fatal = String(e?.stack ?? e);
  console.log('FATAL', e);
} finally {
  server?.kill();
  report.durationSec = Math.round((Date.now() - t0) / 1000);
  const wild = report.encounters;
  report.summary = {
    steps: report.steps.length, stepsOk: report.steps.filter(s => s.ok).length, wildEncounters: wild.length,
    wildByArea: wild.reduce((m, e) => ({ ...m, [e.area]: (m[e.area] ?? 0) + 1 }), {}),
    grassStepsPerEncounter: wild.length ? Math.round(wild.reduce((s, e) => s + e.grassSteps, 0) / wild.length) : null,
    teleportCandidates: report.teleports.length, softlocks: report.softlocks.length,
  };
  writeFileSync(resolve(outDir, 'report.json'), JSON.stringify(report, null, 2));
  console.log('\nRINGKASAN', JSON.stringify(report.summary));
  const failed = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} PASS — durasi ${report.durationSec}s — laporan ${resolve(outDir, 'report.json')}`);
  process.exit(failed || report.fatal ? 1 : 0);
}
