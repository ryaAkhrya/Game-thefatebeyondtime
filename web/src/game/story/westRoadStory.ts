import type { GameState } from '../systems/GameState';
import type { StoryAction } from './Chapter1Story';
import { c2Draft } from '../dialogue/chapter2';
import { AVELORIA_FROM_WEST, LIORA_FROM_WEST } from '../world/westRoad';
import { DRAGON_TAMED } from '../world/flight';
import { R3_DRAGON_MEET, R3_DRAGON_REST, R3_DRAGON_TAME } from '../dialogue/r3Lines';
import { CAMPFIRE_SEEN, campfireScript } from '../dialogue/r4Lines';
import { C2 } from './chapter2Flags';

/** R3 sisa (F3): bungkusan pengelana di pos istirahat (1 Dupa Penolak, sekali). */
export const WEST_REST_PACK_FLAG = 'r3.west_rest_pack';
/** R3b (F3): flag peti cabang selatan Jalan Barat (sekali). */
export const WEST_CHEST_FLAG = 'r3.west_chest';

const say = (id: string, text: string, label?: string): StoryAction[] =>
  [{ type: 'dialogue', script: { id, nodes: [c2Draft(`${id}-X001`, text, 'SYSTEM', undefined, label)] } }];

/** Jalan Barat: hanya penghubung & eksplorasi; tidak ada flag cerita utama di sini. Naga Tebing Angin = R3e. */
export class WestRoadStory {
  constructor(private readonly state: GameState) {}
  private has(f: string): boolean { return this.state.hasFlag(f); }

  objective(fragmentsDone: boolean): string {
    return fragmentsDone ? 'Lanjutkan ke timur, pulang ke Aveloria.' : 'Ikuti Jalan Barat menuju Liora.';
  }

  interact(id: string): StoryAction[] {
    if (id === 'west_sign') return say('R3-WEST-SIGN', 'Barat: Liora. Timur: Aveloria. Utara: Tebing Angin — "jangan naik saat angin senja."');
    if (id === 'west_chest') return this.has(WEST_CHEST_FLAG) ? [{ type: 'toast', text: 'Peti ini sudah kosong.' }]
      : [{ type: 'giveItem', item: 'potion', count: 2, flag: WEST_CHEST_FLAG }, { type: 'toast', text: 'Mendapat 2 Potion.' }];
    // R3 sisa (F3): pos istirahat — memakai istirahat beranimasi yang sama dengan Hutan Lama/Benteng (bisa diulang)
    if (id === 'west_rest') return [
      ...say('R3-WEST-REST', 'Bara api unggun pengelana masih hangat. Duduk sebentar di bangku kayu…'),
      { type: 'restParty' }, { type: 'toast', text: 'HP dan MP pulih.' },
    ];
    if (id === 'west_rest_pack') return this.has(WEST_REST_PACK_FLAG) ? [{ type: 'toast', text: 'Bungkusan itu sudah kosong.' }]
      : [...say('R3-WEST-PACK', 'Bungkusan kain di samping api. Ada secarik catatan: "Untuk siapa pun yang lewat. Nyalakan kalau rumput mulai berisik."'),
        { type: 'giveItem', item: 'warding_item', count: 1, flag: WEST_REST_PACK_FLAG }, { type: 'toast', text: 'Mendapat 1 Dupa Penolak.' }];
    if (id === 'cliff_view' && this.has(DRAGON_TAMED)) return [{ type: 'dialogue', script: R3_DRAGON_REST }];
    if (id === 'cliff_view') return say('R3-CLIFF', 'Angin di tebing ini berputar aneh. Ada bekas cakar besar di batu, dan sisik yang berkilau seperti senja.');
    return [];
  }

  trigger(id: string): StoryAction[] {
    if (id === 'west_to_aveloria') return [{ type: 'changeArea', area: 'aveloria', at: { ...AVELORIA_FROM_WEST } }];
    if (id === 'west_to_liora') return [{ type: 'changeArea', area: 'liora', at: { ...LIORA_FROM_WEST } }];
    // R4 (G7): melewati pos istirahat saat pulang membawa fragmen bersama Torvan → api unggun (sekali)
    if (id === 'west_campfire' && this.has(C2.fragments) && this.has(C2.torvan) && !this.has(C2.complete) && !this.has(CAMPFIRE_SEEN)) return [
      { type: 'dialogue', script: campfireScript({ atGate: false, dragonTamed: this.has(DRAGON_TAMED) }) }, { type: 'setFlag', flag: CAMPFIRE_SEEN },
    ];
    // R3e (K11): naga muda terluka pecahan retakan waktu; dicabut → jinak → Terbang terbuka. Sekali saja.
    if (id === 'cliff_enter' && !this.has(DRAGON_TAMED)) return [
      { type: 'dragonEvent', stage: 'arrive' }, { type: 'dialogue', script: R3_DRAGON_MEET },
      { type: 'dragonEvent', stage: 'shard' }, { type: 'dialogue', script: R3_DRAGON_TAME },
      { type: 'setFlag', flag: DRAGON_TAMED }, { type: 'dragonEvent', stage: 'calm' },
      { type: 'toast', text: 'Sayap Senja jinak. Terbang terbuka di menu Jeda.' },
    ];
    return [];
  }
}
