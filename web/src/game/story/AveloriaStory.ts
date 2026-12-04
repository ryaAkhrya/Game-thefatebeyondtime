import { BANDIT_EVENT, R5C_DERRIA_THANKS } from '../dialogue/r5cLines';
import { BELL_FIRST, BELL_SECOND, CITIZEN_TEXT, CITY_ARCHIVE, CITY_AUDIENCE, CITY_GATE, CITY_VISTA, DERRIA_GREETING, DERRIA_GREETING_REPEAT, REPORTS, draft } from '../dialogue/aveloria';
import { isKnown } from './known';
import type { GameState } from '../systems/GameState';
import type { StoryAction } from './Chapter1Story';
import { CITY_FLAG as F } from './aveloriaFlags';
import { MOVE_REMINDER_ID, moveReminderActions } from './moveReminderStory';
import { activityDef } from '../world/residentActivities';

/** Pure outcomes. No grants, combat, party joins or next-chapter flags in this safe zone. */
export class AveloriaStory {
  constructor(private readonly state: GameState) {}
  private has(flag: string): boolean { return this.state.hasFlag(flag); }
  objective(): string {
    if (this.has(F.complete)) return 'Bab I selesai. Jelajahi Aveloria.';
    if (this.has(F.velthia)) return 'Kembali ke halaman istana.';
    if (this.has(F.archive)) return 'Temui Velthia di ruang pertemuan.';
    if (this.has(F.gate)) return 'Temui Azie di timur plaza.';
    return 'Dekati gerbang Aveloria.';
  }
  onStart(): StoryAction[] {
    return this.has(F.vista) ? [] : [
      { type: 'cityStage', stage: 'vista' }, { type: 'dialogue', script: CITY_VISTA },
      { type: 'setFlag', flag: F.vista }, { type: 'cityStage', stage: 'vistaEnd' },
    ];
  }
  trigger(id: string): StoryAction[] {
    if (id === 'city_gate' && !this.has(F.gate)) return this.gate();
    if (id === 'city_audience' && this.has(F.archive) && !this.has(F.velthia)) return this.audience();
    if (id === 'city_bells' && this.has(F.velthia) && !this.has(F.complete)) return this.bells();
    return [];
  }
  interact(id: string): StoryAction[] {
    if (id === 'talric') return this.has(F.gate) ? this.say('C1-06-REPEAT', 'C06', 'SUSPICIOUS', 'Azie menyimpan laporan di timur plaza. Aku akan mendengar keterangannya juga.') : this.gate();
    if (id === 'azie' && this.has(F.gate)) return this.has(F.archive)
      ? this.say('C1-07-REPEAT', 'C05', 'NEUTRAL', this.has(F.complete) ? 'Laporan menara belum lengkap. Aku tidak akan menulis kesimpulan sebelum membandingkannya.' : 'Ratu menunggumu di ruang pertemuan, lewat halaman utara.')
      : [{ type: 'cityStage', stage: 'archive' }, { type: 'dialogue', script: CITY_ARCHIVE }, { type: 'setFlag', flag: F.archive }];
    if (id === 'velthia' && this.has(F.archive)) return this.has(F.complete) ? [{ type: 'chapterEnd' }]
      : this.has(F.velthia) ? this.say('C1-08-REPEAT', 'C02', 'NEUTRAL', 'Mari ke halaman. Aku ingin memastikan penjaga menerima instruksiku.') : this.audience();
    // R5c (F6): sesudah event bandit, sapaan terima kasih sekali lalu toko (Rompi Penjaga terbuka)
    if (id === 'derrria' && this.has(F.gate) && this.has(BANDIT_EVENT.done) && !this.has(BANDIT_EVENT.derriaSeen)) return [{ type: 'dialogue', script: R5C_DERRIA_THANKS }, { type: 'setFlag', flag: BANDIT_EVENT.derriaSeen }, { type: 'shop' }];
    if (id === 'derrria' && this.has(F.gate)) return [{ type: 'dialogue', script: isKnown('C09', this.state.snapshot()?.flags) ? DERRIA_GREETING_REPEAT : DERRIA_GREETING }, { type: 'shop' }];
    if (id === 'reports' && this.has(F.gate)) return [{ type: 'dialogue', script: REPORTS }];
    if (id === 'palace_door') return this.has(F.archive) ? [] : [{ type: 'toast', text: 'Temui Azie di timur plaza dulu.' }];
    if (id === 'city_sign') return [{ type: 'dialogue', script: { id: 'C1-CITY-SIGN', nodes: [draft('C1-CITY-SIGN-X001', 'SYSTEM', undefined, 'Utara: istana. Timur: arsip dan laporan. Barat: pasar.')] } }];
    if (id === MOVE_REMINDER_ID) return moveReminderActions(this.state.snapshot()!, 'aveloria');
    if (id.startsWith('door_')) return [{ type: 'enterInterior', id: id.slice(5) }]; // R3c
    // R3 sisa (F7): warga beraktivitas (DRAFT_IMPL)
    const act = activityDef(id);
    if (act) return [{ type: 'dialogue', script: { id: `R3-RESIDENT-${id}`, nodes: [draft(`R3-RESIDENT-${id}-X001`, 'SYSTEM', undefined, (this.has(F.complete) ? act.lines[1] : undefined) ?? act.lines[0], act.role)] } }];
    const citizen = CITIZEN_TEXT[id];
    if (citizen) return [{ type: 'dialogue', script: { id: `C1-CITIZEN-${id}`, nodes: [draft(`C1-CITIZEN-${id}-X001`, 'SYSTEM', undefined, citizen[this.has(F.complete) ? 2 : 1], citizen[0])] } }];
    return [];
  }
  private gate(): StoryAction[] {
    return [{ type: 'cityStage', stage: 'gate' }, { type: 'dialogue', script: CITY_GATE }, { type: 'setFlag', flag: F.gate }, { type: 'cityStage', stage: 'gateOpen' }];
  }
  private audience(): StoryAction[] {
    return [{ type: 'cityStage', stage: 'audience' }, { type: 'dialogue', script: CITY_AUDIENCE }, { type: 'setFlag', flag: F.velthia }, { type: 'cityStage', stage: 'audienceEnd' }];
  }
  private bells(): StoryAction[] {
    return [
      { type: 'cityStage', stage: 'evening' }, { type: 'cityBell', number: 1 }, { type: 'dialogue', script: BELL_FIRST },
      { type: 'cityBell', number: 2 }, { type: 'dialogue', script: BELL_SECOND },
      { type: 'setFlag', flag: F.complete }, { type: 'chapterEnd' },
    ];
  }
  private say(id: string, speaker: Parameters<typeof draft>[1], expression: Parameters<typeof draft>[2], text: string): StoryAction[] {
    return [{ type: 'dialogue', script: { id, nodes: [draft(`${id}-X001`, speaker, expression, text)] } }];
  }
}
