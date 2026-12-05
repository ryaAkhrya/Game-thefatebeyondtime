// R11d — efek battle dibuat dengan skill pixelfx (github.com/patch-gg/pixelfx @ 5294518, MIT) lalu dipanggang ke sprite sheet.
// Butuh folder skill lokal .claude/skills/pixelfx (di-gitignore). Jalankan dari root repo: node web/scripts/vfx/pixelfx_r11d.mjs
// Keluaran: web/public/assets/vfx/pfx/<id>.{png,json} + web/src/game/vfx/pixelFxSheets.ts (registry yang dibaca BootScene/BattleScene).
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repo = resolve(import.meta.dirname, '../../..');
const skill = resolve(repo, '.claude/skills/pixelfx');
const tmp = resolve(repo, '.dev-cache/pixelfx_r11d');
const outDir = resolve(repo, 'web/public/assets/vfx/pfx');
mkdirSync(outDir, { recursive: true });

// palet Velthia: plum -> mawar -> putih (sebahasa gaun plum & aksen emasnya)
const ROSE = ['#1d1625', '#3b1f4a', '#6a2f6e', '#a8458a', '#d978a8', '#f2b8cf', '#fff0f4', '#ffffff'];
const ROSE9 = ['#1d1625', '#3b1f4a', '#5a2a63', '#8a3a80', '#b8529a', '#de7fb4', '#f2b8cf', '#fff0f4', '#ffffff'];
const EMBER = ['#1d1218', '#3a2228', '#6a3a30', '#a8603a', '#d9944a', '#f2c46a', '#fff0b0', '#ffffff'];
const STEEL = ['#2a2a3a', '#5a6680', '#9aa6ba', '#c8d2e0', '#e6edf6', '#f6f9ff', '#ffffff'];

/** id game -> efek pixelfx + opsi. loop = sprite proyektil yang digerakkan game (BattleScene) dari penembak ke target. */
const EFFECTS = [
  { id: 'vel_bolt', src: 'fire/fireball', opts: { palette: ROSE9, radius: 4 }, fps: 30, travel: true },
  { id: 'vel_hit', src: 'impacts/crit-hit', opts: { palette: ROSE }, fps: 30 },
  { id: 'vel_heal', src: 'holy/heal-aoe', fps: 15 },
  { id: 'vel_ward', src: 'holy/divine-shield', noActor: true, fps: 20 },
  { id: 'vel_bloom', src: 'nature/healing-bloom', fps: 15 },
  { id: 'fire_burst', src: 'impacts/crit-hit', fps: 30 },
  { id: 'fire_ring', src: 'fire/fire-ring', noActor: true, fps: 15 },
  { id: 'axe_hit', src: 'impacts/crit-hit', opts: { palette: EMBER }, fps: 30 },
  { id: 'blade_spark', src: 'impacts/hit-spark', opts: { palette: STEEL }, fps: 30 },
  // R11e: tebasan penuh bandit jarak dekat (lebih megah dari percikan saja)
  { id: 'axe_cleave', src: 'melee/heavy-cleave', noActor: true, fps: 24 },
  { id: 'dagger_flurry', src: 'melee/dagger-flurry', noActor: true, opts: { palette: ['#1d1218', '#3a2228', '#6a3a30', '#a8603a', '#e0a070', '#f6e2c8', '#ffffff'], sparks: ['#ffffff', '#f6e2c8', '#e0a070', '#a8603a'] }, fps: 30 },
  { id: 'arrow', src: 'projectiles/arrow', fps: 30, travel: true },
  { id: 'arrow_hit', src: 'impacts/hit-spark', fps: 30 },
];

const registry = [];
for (const e of EFFECTS) {
  const args = ['tools/render.mjs', e.src, '--sheet', '--out', tmp, '--fps', String(e.fps)];
  if (e.opts) args.push('--opts', JSON.stringify(e.opts));
  if (e.noActor) args.push('--no-actor');
  const r = spawnSync(process.execPath, args, { cwd: skill, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${e.id}: ${r.stderr || r.stdout}`);
  const base = e.src.split('/').pop();
  const dir = resolve(tmp, e.src);
  const json = JSON.parse(readFileSync(resolve(dir, `${base}.json`), 'utf8'));
  const m = json.meta.pixelfx;
  copyFileSync(resolve(dir, `${base}.png`), resolve(outDir, `${e.id}.png`));
  // JSON ringkas (LF) — runtime hanya butuh meta pixelfx; spritesheet diiris lewat ukuran frame
  writeFileSync(resolve(outDir, `${e.id}.json`), JSON.stringify({ id: e.id, source: m.id, fps: m.fps, loop: m.loop, frames: m.frames,
    frameSize: m.frameSize, pivot: m.pivot, columns: m.columns, options: e.opts ?? {} }, null, 2) + '\n');
  registry.push({ id: e.id, key: `pfx_${e.id}`, png: `assets/vfx/pfx/${e.id}.png`, source: m.id, fps: m.fps, frames: m.frames,
    frameSize: m.frameSize, pivot: m.pivot, loop: !!m.loop, travel: !!e.travel });
  console.log(`${e.id.padEnd(12)} <- ${m.id.padEnd(22)} ${m.frames} f @ ${m.fps} fps, ${m.frameSize.join('x')}, pivot ${m.pivot.join(',')}`);
}

const ts = `// DIHASILKAN oleh web/scripts/vfx/pixelfx_r11d.mjs — jangan diedit manual.
// R11d: efek battle dari skill pixelfx (MIT), dipanggang ke sprite sheet grid. Status: NEEDS_REVIEW.
export interface PixelFxSheet {
  id: string; key: string; png: string; source: string; fps: number; frames: number;
  frameSize: readonly [number, number]; pivot: readonly [number, number]; loop: boolean; travel: boolean;
}
export const PIXELFX_SHEETS: readonly PixelFxSheet[] = ${JSON.stringify(registry, null, 2)
  .replace(/"frameSize": \[\s*(\d+),\s*(\d+)\s*\]/g, '"frameSize": [$1, $2]').replace(/"pivot": \[\s*(\d+),\s*(\d+)\s*\]/g, '"pivot": [$1, $2]')} as const;
export type PixelFxId = ${registry.map(r => `'${r.id}'`).join(' | ')};
`;
writeFileSync(resolve(repo, 'web/src/game/vfx/pixelFxSheets.ts'), ts);
console.log('registry ->', registry.length, 'sheets');
