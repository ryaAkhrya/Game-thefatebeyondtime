import type { GameState } from '../systems/GameState';
import type { StoryAction } from './Chapter1Story';
import { AveloriaStory } from './AveloriaStory';
import { C2 } from './chapter2Flags';
import { WestRoadStory } from './westRoadStory';
import { WEST_FROM_AVELORIA, WEST_FROM_LIORA } from '../world/westRoad';
import { MOVE_REMINDER_ID } from './moveReminderStory';
import { ACTIVITY_IDS, activityDef } from '../world/residentActivities';
import { R2D_VEYRATH_INTRO, R2D_VEYRATH_REPEAT } from '../dialogue/r2dLines';
import { R3_OATH_GRAVE, R3_OATH_GRAVE_TORVAN, R3_OATH_NOTE_1, R3_OATH_NOTE_2, R4_GRAVE_FLOWERS } from '../dialogue/r3Lines';
import { CAMPFIRE_SEEN, campfireScript } from '../dialogue/r4Lines';
import { DRAGON_TAMED } from '../world/flight';
import { IDENTITY_FLAG } from './identity';
import { C2_AZIE, C2_DUO_INTRO, C2_DUO_OUTRO, C2_FAREWELL, C2_FRAGMENT_A, C2_FRAGMENT_B,
  C2_NAME_ECHO, C2_NAME_FOUND, C2_RECORDS, C2_RETURN, C2_SHADOW, C2_STONE, C2_TORVAN, C2_VEYRATH_OUTRO, C2_ZIRA, c2Draft, r4Line } from '../dialogue/chapter2';

import type { CharacterId } from '../data/ids';
import type { ExpressionId } from '../dialogue/types';

const say = (id: string, text: string, label?: string, speaker: CharacterId | 'SYSTEM' = 'SYSTEM', expression?: ExpressionId): StoryAction[] => [{ type: 'dialogue', script: {
  id, nodes: [c2Draft(`${id}-X001`, text, speaker, expression, label)],
} }];
const r4Say = (id: string, text: string, speaker: CharacterId, expression: ExpressionId): StoryAction[] =>
  [{ type: 'dialogue', script: { id, nodes: [r4Line(`${id}-X001`, text, speaker, expression)] } }];
/** R3c: Rumah Zira di Liora (adegan teh R4/G3). */
export const ZIRA_HOUSE = 'lio_house_nw';
/** R4 (D6): bunga di makam penjaga sudah dilihat. */
export const GRAVE_FLOWERS_SEEN = 'r4.grave_flowers';
/** Pure decisions for the working Chapter II script. Outcomes are committed only after dialogues/battles finish. */
export class Chapter2Story {
  constructor(private readonly state: GameState) {}
  private has(flag: string): boolean { return this.state.hasFlag(flag); }
  private get area(): string { return this.state.snapshot()?.area ?? 'aveloria'; }
  objective(): string {
    if (this.has(C2.complete)) return 'Bab II selesai. Penyelidikan berlanjut nanti.';
    if (this.area === 'aveloria') {
      if (this.has(C2.fragments)) return 'Serahkan catatan pada Velthia di halaman.';
      if (this.has(C2.farewell)) return 'Ikuti jalan selatan menuju Liora.';
      if (this.has(C2.depart)) return 'Temui Velthia sebelum berangkat.';
      return 'Tanyakan dua catatan pada Azie di arsip.';
    }
    if (this.area === 'west_road') return new WestRoadStory(this.state).objective(this.has(C2.fragments));
    if (this.area === 'liora') return this.has(C2.fragments) ? 'Pulang ke Aveloria lewat Jalan Barat (selatan desa).' : this.has(C2.zira) ? 'Ikuti penanda utara ke Hutan 2.' : 'Cari Zira dan dengarkan dua versi cerita.';
    if (!this.has(C2.forest)) return 'Periksa batu penanda di jalur timur.';
    if (!this.has(C2.torvan)) return 'Temui bocah di belokan hutan.';
    if (!this.has(C2.tutorial)) return 'Jelajahi jalur bersama Torvan.';
    if (!this.has(C2.secondMarker)) return 'Periksa penanda di cabang utara.';
    if (!this.has(C2.veyrath)) return 'Hadapi penjaga jalan lama.';
    if (!this.has(C2.fragmentA)) return 'Baca catatan di balik penjaga.';
    if (!this.has(C2.fragments)) return 'Periksa fragmen ramalan di samping catatan.';
    return 'Bawa temuan itu kembali ke Aveloria (lewat Liora dan Jalan Barat).';
  }
  onStart(): StoryAction[] {
    // R4 (G7): api unggun Torvan terlewat karena Terbang → diputar di gerbang selatan Aveloria (keputusan GD §8.2)
    if (this.area === 'aveloria' && this.campfireDue()) return [
      { type: 'dialogue', script: campfireScript({ atGate: true, dragonTamed: this.has(DRAGON_TAMED) }) }, { type: 'setFlag', flag: CAMPFIRE_SEEN },
    ];
    if (this.area === 'west_road') return new WestRoadStory(this.state).onStart(); // R5c (F6): lanjutan event bandit
    if (this.area !== 'forest_2') return [];
    if (this.has(C2.veyrath) && !this.has(C2.veyrathSeen)) return [
      { type: 'dialogue', script: C2_VEYRATH_OUTRO }, { type: 'setFlag', flag: C2.veyrathSeen },
    ];
    if (this.has(C2.tutorial) && !this.has(C2.tutorialSeen)) return [
      { type: 'dialogue', script: C2_DUO_OUTRO }, { type: 'setFlag', flag: C2.tutorialSeen },
    ];
    return [];
  }
  /** R4 (G7): obrolan perjalanan pulang belum diputar (fragmen dibawa, Torvan ikut, Bab II belum ditutup). */
  campfireDue(): boolean {
    return this.has(C2.fragments) && this.has(C2.torvan) && !this.has(C2.complete) && !this.has(CAMPFIRE_SEEN);
  }
  interact(id: string): StoryAction[] {
    if (this.area === 'aveloria') return this.city(id);
    if (this.area === 'liora') return this.village(id);
    if (this.area === 'west_road') return new WestRoadStory(this.state).interact(id);
    return this.forest(id);
  }
  trigger(id: string): StoryAction[] {
    // R3b (F2): perpindahan area dengan berjalan melewati tepi peta (dua arah)
    if (this.area === 'west_road') return new WestRoadStory(this.state).trigger(id);
    if (this.area === 'aveloria' && id === 'city_south_exit') return this.city('liora_exit');
    if (this.area === 'liora' && id === 'liora_south_exit') return this.village('liora_to_city');
    if (this.area === 'liora' && id === 'liora_north_exit') return this.village('liora_to_forest');
    if (this.area === 'forest_2' && id === 'forest2_west_exit') return this.forest('forest2_return');
    if (this.area !== 'forest_2') return [];
    if (id === 'forest2_shadow' && !this.has(C2.shadow)) return [
      { type: 'dialogue', script: C2_SHADOW }, { type: 'setFlag', flag: C2.shadow },
    ];
    if (id === 'forest2_tutorial' && this.has(C2.torvan) && !this.has(C2.tutorial)) return [
      { type: 'dialogue', script: C2_DUO_INTRO }, { type: 'battle', encounter: 'duo_tutorial' },
    ];
    if (id === 'forest2_veyrath' && this.has(C2.tutorial) && this.has(C2.secondMarker) && !this.has(C2.veyrath)) return this.veyrath();
    return [];
  }
  private city(id: string): StoryAction[] {
    if (id === 'azie') {
      if (this.has(C2.fragments)) return say('C2-09-AZIE', 'Ratu menunggu temuanmu di halaman. Aku akan membandingkan goresan kedua catatan.', undefined, 'C05', 'NEUTRAL');
      return this.has(C2.depart) ? say('C2-01-REPEAT', 'Dua salinan itu kusimpan. Liora punya yang lebih tua.', undefined, 'C05', 'NEUTRAL')
        : [{ type: 'dialogue', script: C2_AZIE }, { type: 'setFlag', flag: C2.depart }];
    }
    if (id === 'reports' && this.has(C2.depart)) return [{ type: 'dialogue', script: C2_RECORDS }];
    if (id === 'velthia') {
      if (this.has(C2.complete)) return [{ type: 'chapter2End' }];
      if (this.has(C2.fragments)) return [{ type: 'dialogue', script: C2_RETURN }, { type: 'setFlag', flag: C2.complete }, { type: 'chapter2End' }];
      // R4 (G6): tanpa menyebut tujuan terang-terangan; arah ada di Jurnal
      if (!this.has(C2.depart)) return r4Say('C2-WAIT', 'Azie mencarimu tadi. Wajahnya seperti orang yang baru menemukan sesuatu.', 'C02', 'AMUSED');
      return this.has(C2.farewell) ? r4Say('C2-02-REPEAT', 'Liora tidak akan pindah mendekat, seberapa lama pun kau berdiri di sini.', 'C02', 'AMUSED')
        : [{ type: 'dialogue', script: C2_FAREWELL }, { type: 'setFlag', flag: C2.farewell }];
    }
    if (id === 'liora_exit') return this.has(C2.farewell) ? [{ type: 'changeArea', area: 'west_road', at: { ...WEST_FROM_AVELORIA } }]
      : [{ type: 'toast', text: 'Bicara dengan Azie dan Velthia sebelum berangkat.' }];
    if (id === 'derrria' || id === 'city_sign' || id === 'palace_door' || ['porter', 'vendor', 'sweeper', 'guard', 'talric', MOVE_REMINDER_ID, ...ACTIVITY_IDS.aveloria].includes(id) || id.startsWith('door_')) return new AveloriaStory(this.state).interact(id);
    return [];
  }
  private village(id: string): StoryAction[] {
    if (id.startsWith('door_')) return [{ type: 'enterInterior', id: id.slice(5) }]; // R3c
    // R4 (G3): salam di halaman → masuk Rumah Zira untuk minum teh (adegan teh + flag C2.zira di InteriorScene)
    if (id === 'zira') return this.has(C2.zira) ? r4Say('C2-03-REPEAT', 'Tehnya masih ada kalau kau butuh alasan untuk duduk. Ukiranku tidak akan ke mana-mana.', 'C07', 'HAPPY')
      : [{ type: 'dialogue', script: C2_ZIRA }, { type: 'enterInterior', id: ZIRA_HOUSE, scene: 'zira_tea' }];
    if (id === 'carving_a') return say('C2-CARVING-A', 'Ukiran pertama: garis retak menembus lambang tua. Tepi kayunya diperbaiki berulang kali.');
    if (id === 'carving_b') return say('C2-CARVING-B', 'Ukiran kedua: dua jalur mendekat, tetapi bagian tengahnya sudah aus.');
    if (id === 'village_guard') return say('C2-GUARD', this.has(C2.zira) ? 'Zira mengizinkanmu lewat? Ikuti batu penanda, jangan jejak penebang yang baru.' : 'Surat ratu itu cukup. Zira biasanya memperbaiki bingkai di tengah desa.', 'Penjaga desa');
    if (ACTIVITY_IDS.liora.includes(id)) { const a = activityDef(id)!; return say(`R3-RESIDENT-${id}`, a.lines[0], a.role); } // R3 sisa (F7), DRAFT_IMPL
    if (id === 'drying_worker') return say('C2-WORKER', 'Kayu ini dijemur untuk bingkai Zira. Yang lembap kusisihkan agar tidak merusak ukiran.', 'Pekerja kayu');
    if (id === 'liora_to_forest') return this.has(C2.zira) ? [{ type: 'changeArea', area: 'forest_2' }] : [{ type: 'toast', text: 'Temui Zira dulu.' }];
    if (id === 'liora_to_city') return [{ type: 'changeArea', area: 'west_road', at: { ...WEST_FROM_LIORA } }];
    // R5d (F9): perluasan Liora — flavor, tanpa flag cerita (DRAFT_IMPL)
    if (id === 'lio_shrine') return say('R5D-SHRINE', 'Kuil kecil desa. Batu kiri berukir aliran sungai, batu kanan berukir tiga bintang. Di altar ada lilin pendek dan apel yang masih segar.');
    if (id === 'lio_pen') return say('R5D-PEN', 'Domba-domba mengunyah tanpa peduli. Seekor ayam menatapmu lama sekali, lalu kembali mematuk tanah.');
    if (id === 'lio_scarecrow') return say('R5D-SCARECROW', 'Orang-orangan sawah bertopi caping. Bajunya bertambal biru, mirip tambalan baju petani di sebelahnya.');
    return [];
  }
  private forest(id: string): StoryAction[] {
    if (id === 'forest2_marker') return this.has(C2.forest) ? [{ type: 'dialogue', script: C2_STONE }]
      : [{ type: 'dialogue', script: C2_STONE }, { type: 'dialogue', script: C2_NAME_ECHO }, { type: 'setFlag', flag: IDENTITY_FLAG },
        { type: 'dialogue', script: C2_NAME_FOUND }, { type: 'setFlag', flag: C2.forest }];
    if (id === 'torvan') return this.has(C2.forest) && !this.has(C2.torvan)
      ? [{ type: 'dialogue', script: C2_TORVAN }, { type: 'joinTorvan' }]
      : say('C2-05-BLOCKED', 'Batu penanda di barat masih perlu diperiksa.');
    if (id === 'forest2_second_marker') return this.has(C2.secondMarker) ? say('C2-MARKER-REPEAT', 'Bekas penanda ini lebih tua dari jejak penebang di selatan.')
      : [{ type: 'dialogue', script: { id: 'C2-MARKER-SECOND', nodes: [c2Draft('C2-MARKER-X001', 'Dua garis pada batu ini berhenti sebelum lambang yang tertutup lumut. Jalan lama berbelok ke timur.')] } }, { type: 'setFlag', flag: C2.secondMarker }];
    // R3 sisa (D6): foreshadowing Veyrath (bisa dibaca kapan saja; tanpa flag cerita)
    if (id === 'oath_grave') {
      // R4 (D6): sesudah Veyrath kalah — bunga segar misterius (sekali, bila Torvan ikut)
      if (this.has(C2.veyrath) && this.has(C2.torvan) && !this.has(GRAVE_FLOWERS_SEEN)) return [{ type: 'dialogue', script: R4_GRAVE_FLOWERS }, { type: 'setFlag', flag: GRAVE_FLOWERS_SEEN }];
      return this.has(C2.torvan) && !this.has(C2.veyrath)
        ? [{ type: 'dialogue', script: R3_OATH_GRAVE }, { type: 'dialogue', script: R3_OATH_GRAVE_TORVAN }] : [{ type: 'dialogue', script: R3_OATH_GRAVE }];
    }
    if (id === 'oath_note_1') return [{ type: 'dialogue', script: R3_OATH_NOTE_1 }];
    if (id === 'oath_note_2') return [{ type: 'dialogue', script: R3_OATH_NOTE_2 }];
    if (id === 'forest2_rest') return [{ type: 'restParty' }, { type: 'toast', text: 'HP dan MP party pulih.' }];
    if (id === 'forest2_patrol') {
      if (!this.has(C2.tutorial)) return [{ type: 'toast', text: 'Jejak ini mengarah ke jalan yang belum aman.' }];
      if (this.has(C2.patrol)) return [{ type: 'toast', text: 'Patroli itu telah pergi. Jalan kembali tenang.' }];
      const data = this.state.snapshot()!;
      if (data.playtimeSec - (data.world.lastChapter2EncounterSec ?? 0) < 20) return [{ type: 'toast', text: 'Jejaknya masih segar. Periksa lagi setelah menjelajah.' }];
      return [{ type: 'battle', encounter: 'forest2_patrol' }];
    }
    if (id === 'veyrath') return this.has(C2.tutorial) && this.has(C2.secondMarker) && !this.has(C2.veyrath) ? this.veyrath()
      : [{ type: 'toast', text: 'Periksa jalur lama lebih dulu.' }];
    if (id === 'fragment_a' && this.has(C2.veyrath)) return this.has(C2.fragmentA) ? say('C2-08-A-REPEAT', 'Catatan penjaga lama itu menyebut Varlgrim, tetapi sebagian teks hilang.')
      : [{ type: 'dialogue', script: C2_FRAGMENT_A }, { type: 'setFlag', flag: C2.fragmentA }];
    if (id === 'fragment_b' && this.has(C2.fragmentA)) return this.has(C2.fragments) ? say('C2-08-B-REPEAT', 'Baris ramalan yang dicoret belum dapat dipulihkan dari fragmen ini.')
      : [{ type: 'dialogue', script: C2_FRAGMENT_B }, { type: 'setFlag', flag: C2.fragments }];
    // R3b (F10): tidak ada lagi teleport "Kembali melapor"; pemain berjalan pulang lewat Liora dan Jalan Barat.
    if (id === 'forest2_to_city' && this.has(C2.fragments)) return [{ type: 'toast', text: 'Jalan pulang: kembali lewat Liora, lalu Jalan Barat ke Aveloria.' }];
    if (id === 'forest2_return') return [{ type: 'changeArea', area: 'liora' }];
    return [];
  }
  /** R2d (§10.1): intro sinematik pertama kali; sesudah kalah cukup satu baris lalu battle. */
  private veyrath(): StoryAction[] {
    if (this.has(C2.veyrathIntro)) return [{ type: 'dialogue', script: R2D_VEYRATH_REPEAT }, { type: 'battle', encounter: 'veyrath' }];
    return [
      { type: 'bossIntro', boss: 'veyrath', stage: 'start' }, { type: 'dialogue', script: R2D_VEYRATH_INTRO },
      { type: 'setFlag', flag: C2.veyrathIntro }, { type: 'bossIntro', boss: 'veyrath', stage: 'end' }, { type: 'battle', encounter: 'veyrath' },
    ];
  }
}
