import type { GameState } from '../systems/GameState';
import type { StoryAction } from './Chapter1Story';
import { c2Draft } from '../dialogue/chapter2';
import { AVELORIA_FROM_WEST, LIORA_FROM_WEST } from '../world/westRoad';
import { DRAGON_TAMED } from '../world/flight';
import { R3_DRAGON_MEET, R3_DRAGON_REST, R3_DRAGON_TAME } from '../dialogue/r3Lines';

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
    if (id === 'cliff_view' && this.has(DRAGON_TAMED)) return [{ type: 'dialogue', script: R3_DRAGON_REST }];
    if (id === 'cliff_view') return say('R3-CLIFF', 'Angin di tebing ini berputar aneh. Ada bekas cakar besar di batu, dan sisik yang berkilau seperti senja.');
    return [];
  }

  trigger(id: string): StoryAction[] {
    if (id === 'west_to_aveloria') return [{ type: 'changeArea', area: 'aveloria', at: { ...AVELORIA_FROM_WEST } }];
    if (id === 'west_to_liora') return [{ type: 'changeArea', area: 'liora', at: { ...LIORA_FROM_WEST } }];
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
