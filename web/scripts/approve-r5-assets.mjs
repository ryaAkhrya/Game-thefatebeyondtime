// R5 (Revisi 01): pin hash HANYA untuk aset fiksi R5 yang disebut eksplisit di bawah. Jangan mengenumerasi direktori publik:
// file tak dikenal tetap harus menggagalkan penjaga build. Jalankan: node web/scripts/approve-r5-assets.mjs
import { readFileSync, writeFileSync, existsSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const web = resolve(fileURLToPath(new URL('..', import.meta.url)));
const catalog = resolve(web, 'public-assets.allowlist.json');
const reviewed = [
  // R5a B5: pohon/semak Aveloria + tanah luar tembok (gen-town-art.mjs aveloria)
  'assets/environment/town/aveloria_atlas.png', 'assets/environment/town/aveloria_atlas.json', 'assets/environment/town/aveloria_ground.png',
  // R5b B7 ulang: Velthia battle berkepadatan piksel asli (scripts/battle-art/build_c02_r5b.py); V2 dihapus
  'assets/battle/C02_BATTLE_V3.png', 'assets/battle/C02_BATTLE_V3.json',
  // R5b B4: warga tak bernama Bab I-II (gen-town-art.mjs residents)
  'assets/environment/town/town_residents_atlas.png', 'assets/environment/town/town_residents_atlas.json',
  // R5c H2: varian pakaian Yaric (scripts/r5c_outfits.py): palette swap mantel
  ...['market', 'warden'].flatMap(o => [
    `assets/characters/final/C01_explore__${o}.png`, `assets/characters/final/C01_explore__${o}.json`,
    `assets/battle/C01_ATLAS_PIXEL_PASS_V3_3__${o}.png`,
    ...['ANGRY', 'CONFUSED', 'DETERMINED', 'EMBARRASSED', 'HAPPY', 'NEUTRAL', 'SAD', 'SURPRISED'].map(e => `assets/portraits_hd/C01_${e}__${o}.png`),
  ]),
  // R5c K5: musuh baru (atlas penuh) + elit (recolor) + aura elit pixelfx
  ...['M07', 'M08', 'M09', 'M10', 'M11'].flatMap(id => [`assets/battle/${id}_BATTLE_R5C.png`, `assets/battle/${id}_BATTLE_R5C.json`]),
  ...['M01E', 'M02E', 'M03E'].flatMap(id => [`assets/battle/${id}_BATTLE_R5C.png`, `assets/vfx/r5c/elite_aura_${id}.png`, `assets/vfx/r5c/elite_aura_${id}.json`]),
  // R5b A2 + duduk: baris tambahan atlas eksplorasi final (scripts/r5b_explore_extras.py)
  'assets/characters/final/C01_explore.png', 'assets/characters/final/C01_explore.json',
  'assets/characters/final/C02_explore.png', 'assets/characters/final/C02_explore.json',
  'assets/characters/final/C03_explore.png', 'assets/characters/final/C03_explore.json',
  'assets/characters/final/C07_explore.png', 'assets/characters/final/C07_explore.json',
  // R7: dua karakter modern FIKTIF untuk adegan jalan Ending (skill pixel-art, scripts/ending-art/modern_r7). Tanpa foto/kemiripan orang nyata.
  'assets/ending/modern_walk.png',
  // R8b: Velthia battle digambar ulang dari tampak samping (skill pixel-art, scripts/battle-art/velthia_r8b)
  'assets/battle/C02_BATTLE_R8.png', 'assets/battle/C02_BATTLE_R8.json',
  // R8c: Varlgrim battle digambar ulang 1:1 (skill pixel-art, scripts/battle-art/varlgrim_r8c)
  'assets/battle/B04_BATTLE_R8.png', 'assets/battle/B04_BATTLE_R8.json',
  // R9: warga tak bernama Bab I-II (atlas lama, isi digambar ulang) + sel warga krisis Bab III (prop tidak berubah); scripts/town-art/residents_r9
  'assets/environment/town/town_crisis_atlas.png',
  // R10a: tanah Jalan Barat dipanggang dengan GroundKit + palet Hutan 1 (scripts/gen-west-road-art.mjs)
  'assets/environment/west_road/ground.png',
  // R10a: Liora rumput & daun dipindah ke keluarga hijau hutan (scripts/town-art/lio-sprites.mjs, gen-town-art.mjs liora)
  'assets/environment/town/liora_ground.png', 'assets/environment/town/liora_atlas.png', 'assets/environment/town/liora_atlas.json',
  // R10b: interior dipanggang (latar 3 gaya) + atlas perabot interior (skill pixel-art, scripts/interior-art/r10b)
  'assets/environment/interior/room_wood.png', 'assets/environment/interior/room_plaster.png', 'assets/environment/interior/room_stone.png',
  'assets/environment/interior/interior_props.png', 'assets/environment/interior/interior_props.json',
  // R10b: tutup dinding benteng jadi batu penutup slate (scripts/gen-fortress-art.mjs; atlas prop tidak berubah)
  'assets/environment/fortress/ground.png',
  // R11c: Velthia battle dari paket sprite GD, animasi multi-frame (scripts/battle-art/velthia_r11c)
  'assets/battle/C02_BATTLE_R11.png', 'assets/battle/C02_BATTLE_R11.json',
  // R11d: Varlgrim + bandit dari paket sprite GD (scripts/battle-art/gdpack) + efek battle skill pixelfx (scripts/vfx/pixelfx_r11d.mjs)
  'assets/battle/B04_BATTLE_R11.png', 'assets/battle/B04_BATTLE_R11.json',
  ...['M07', 'M08', 'M09'].flatMap(id => [`assets/battle/${id}_BATTLE_R11.png`, `assets/battle/${id}_BATTLE_R11.json`]),
  ...['vel_bolt', 'vel_hit', 'vel_heal', 'vel_ward', 'vel_bloom', 'fire_burst', 'fire_ring', 'axe_hit', 'blade_spark', 'axe_cleave', 'dagger_flurry', 'arrow', 'arrow_hit']
    .flatMap(id => [`assets/vfx/pfx/${id}.png`, `assets/vfx/pfx/${id}.json`]),
];
const entries = new Map(JSON.parse(readFileSync(catalog, 'utf8')).map(e => [e.path, e]));
let n = 0;
for (const path of reviewed) {
  const file = resolve(web, 'public', path);
  if (!existsSync(file)) continue;
  if (lstatSync(file).isSymbolicLink()) throw Error('Reviewed art cannot be a symlink');
  // teks dipin dalam byte LF (checkout Git di Vercel), sama dengan uji ending-privacy
  const bytes = /\.(json|txt)$/.test(path) ? readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : readFileSync(file);
  entries.set(path, { path, sha256: createHash('sha256').update(bytes).digest('hex') });
  n++;
}
writeFileSync(catalog, JSON.stringify([...entries.values()].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0), null, 2) + '\n');
console.log(`R5/R7-R10: ${n} path fiksi eksplisit dipin; file lain tetap tidak disetujui.`);
