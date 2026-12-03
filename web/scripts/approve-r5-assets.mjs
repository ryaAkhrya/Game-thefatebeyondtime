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
  // R5a B7: Velthia battle dari turnaround Phase 10 (scripts/battle-art/build_c02_r5.py)
  'assets/battle/C02_BATTLE_V2.png', 'assets/battle/C02_BATTLE_V2.json',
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
console.log(`R5: ${n} path fiksi eksplisit dipin; file lain tetap tidak disetujui.`);
