import { CITY_FLAG } from './aveloriaFlags';
import { C2 } from './chapter2Flags';
import { C3 } from './chapter3Flags';
import { C4 } from './chapter4Flags';
import { IDENTITY_FLAG, isNameKnown } from './identity';

/**
 * R4 (G5/K13): label nama "???" untuk semua tokoh bernama sampai namanya diucapkan di layar.
 *
 * - Nama terbuka lewat baris dialog bertanda `reveals` (DialogueBox menyetel flag `known.<id>` saat baris itu tampil).
 * - Save lama (dibuat sebelum R4) tidak punya flag `known.*`: label diturunkan dari flag progres yang pasti terjadi SESUDAH
 *   perkenalan tokoh itu. Rantai mengikuti urutan cerita (Nambo → Talric → Azie → Velthia → Zira → Torvan), sehingga lompat
 *   bab lewat Mode Developer juga tetap memberi label yang benar.
 * - Derria tidak diturunkan: sapaan pertamanya di kios selalu memperkenalkan diri (lihat `DERRIA_GREETING`).
 * - Tokoh lain (Varlgrim, Bab IV) tidak diatur di sini dan selalu memakai nama tabel.
 */
export const KNOWABLE = ['C02', 'C03', 'C05', 'C06', 'C07', 'C08', 'C09'] as const;
export type KnowableId = (typeof KNOWABLE)[number];

export const knownFlag = (id: string): string => (id === 'C01' ? IDENTITY_FLAG : `known.${id}`);

/** Flag C1 hutan ditulis literal agar modul ini tidak menarik Chapter1Story (siklus impor); tes mengunci nilainya. */
export const C1_NAMBO_DONE = 'story.c1_nambo';

type Flags = Readonly<Record<string, boolean>>;
const any = (f: Flags, list: readonly string[]): boolean => list.some(k => f[k]);

/** Flag progres yang hanya mungkin ada sesudah perkenalan tokoh tsb. (selain flag `known.*` sendiri). */
const AFTER: Readonly<Record<Exclude<KnowableId, 'C09'>, { flags: readonly string[]; next?: Exclude<KnowableId, 'C09'> }>> = {
  C08: { flags: [C1_NAMBO_DONE], next: 'C06' },
  C06: { flags: [CITY_FLAG.gate], next: 'C05' },
  C05: { flags: [CITY_FLAG.archive], next: 'C02' },
  C02: { flags: [CITY_FLAG.velthia, CITY_FLAG.complete, C2.start, C2.depart], next: 'C07' },
  C07: { flags: [C2.zira, C2.forest], next: 'C03' },
  C03: { flags: [C2.torvan, C2.tutorial, C2.veyrath, C2.fragments, C2.complete, C3.start, C4.start, 'modern.started'] },
};

export function isKnown(id: string, flags: Flags | undefined): boolean {
  if (id === 'C01') return isNameKnown(flags);
  if (!(KNOWABLE as readonly string[]).includes(id)) return true;
  if (!flags) return false;
  if (flags[knownFlag(id)]) return true;
  let cur = AFTER[id as Exclude<KnowableId, 'C09'>];
  while (cur) {
    if (any(flags, cur.flags)) return true;
    if (!cur.next) break;
    if (flags[knownFlag(cur.next)]) return true;
    cur = AFTER[cur.next];
  }
  return false;
}
