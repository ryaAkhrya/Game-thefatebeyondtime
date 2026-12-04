import type { RouteDef } from './residentRoutine';

/**
 * R3 sisa (F7): variasi aktivitas warga Aveloria (Bab I–II) & Liora — nyangkul, menimba air, ngobrol berpasangan, anak
 * berlarian. MURNI (tanpa Phaser): data penempatan + siklus pose, agar bisa dites. Grafik tetap warga kode (residentArt.ts)
 * sampai art pass R5. Semua baris dialog DRAFT_IMPL (naskah final R4).
 */
export type ActivityKind = 'hoe' | 'draw' | 'chat' | 'child';
export interface ActivityDef {
  id: string; kind: ActivityKind; x: number; y: number; coat: number;
  /** true = menghadap kiri (grafik dicerminkan). */
  flip?: boolean;
  /** Pasangan mengobrol: id lawan bicara; `lead` memulai giliran bicara. */
  partner?: string; lead?: boolean;
  /** Anak berlarian: rute (RoutineWalker). */
  route?: RouteDef;
  /** Geser fase siklus agar warga sejenis tidak serempak. */
  phaseMs?: number;
  role: string;
  /** [baris Bab I / Liora, baris sesudah dua dentang (Aveloria saja)] */
  lines: readonly [string, string?];
}

export const ACTIVITY_RESIDENTS: Readonly<Record<'aveloria' | 'liora', readonly ActivityDef[]>> = {
  aveloria: [
    { id: 'gardener', kind: 'hoe', x: 528, y: 630, coat: 0x6f7a52, flip: true, role: 'Tukang kebun istana',
      lines: ['Tanah petak ini keras sekali musim ini. Kalau tidak digemburkan, bunga ratu tidak mau keluar.', 'Dua dentang tadi bikin cangkulku meleset. Hampir kena kaki sendiri.'] },
    { id: 'water_drawer', kind: 'draw', x: 528, y: 870, coat: 0x5f7486, flip: true, role: 'Penimba air',
      lines: ['Sumur plaza paling dingin airnya. Tiap pagi kuisi tong-tong dapur penginapan.', 'Talinya sempat kendur waktu lonceng berbunyi. Rasanya ember ini naik dua kali.'] },
    { id: 'chat_baker', kind: 'chat', x: 396, y: 1004, coat: 0x8a6f58, partner: 'chat_neighbor', lead: true, role: 'Warga yang mengobrol',
      lines: ['…terus kubilang, roti itu bukan buat dilempar ke burung! Eh, maaf. Mau lewat?', 'Kau dengar juga, kan? Loncengnya berbunyi dua kali.'] },
    { id: 'chat_neighbor', kind: 'chat', x: 424, y: 1004, coat: 0x6c6480, flip: true, partner: 'chat_baker', role: 'Warga yang mengobrol',
      lines: ['Jangan dengarkan dia. Burungnya memang lapar, kok.', 'Dua kali. Aku sampai menghitung pakai jari.'] },
    { id: 'city_child', kind: 'child', x: 388, y: 1060, coat: 0xb0644c, role: 'Anak kota',
      route: { id: 'city_child', pts: [[388, 1060], [560, 1060], [560, 960], [388, 960]], speed: 48, pauseMs: 350 },
      lines: ['Kejar aku kalau bisa! …Eh, kau pelan sekali.', 'Loncengnya keren! Bunyi lagi, dong!'] },
  ],
  liora: [
    { id: 'liora_farmer', kind: 'hoe', x: 712, y: 626, coat: 0x7a6a48, role: 'Pekerja ladang', phaseMs: 400,
      lines: ['Tanah dekat pagar ini paling subur. Wortelnya manis, asal babi hutan tidak duluan.'] },
    { id: 'liora_water', kind: 'draw', x: 428, y: 262, coat: 0x56707a, flip: true, role: 'Penimba air', phaseMs: 900,
      lines: ['Sumur ini lebih tua dari desanya, kata Zira. Airnya tidak pernah kering, bahkan musim kemarau.'] },
    { id: 'liora_chat_a', kind: 'chat', x: 532, y: 556, coat: 0x86715a, partner: 'liora_chat_b', lead: true, role: 'Warga desa',
      lines: ['Katanya ada orang kota yang mau ke jalur lama. Kau orangnya?'] },
    { id: 'liora_chat_b', kind: 'chat', x: 560, y: 556, coat: 0x6f7860, flip: true, partner: 'liora_chat_a', role: 'Warga desa',
      lines: ['Hus, jangan bikin dia takut. …Tapi benar, ya?'] },
    { id: 'liora_child_a', kind: 'child', x: 500, y: 420, coat: 0x4f7aa0, role: 'Anak desa',
      route: { id: 'liora_child_a', pts: [[500, 420], [648, 420], [648, 450], [500, 450]], speed: 50, pauseMs: 250 },
      lines: ['Kami main penjaga hutan! Aku penjaganya, dia monsternya.'] },
    { id: 'liora_child_b', kind: 'child', x: 648, y: 450, coat: 0xa8704a, role: 'Anak desa',
      route: { id: 'liora_child_b', pts: [[648, 450], [500, 450], [500, 420], [648, 420]], speed: 46, pauseMs: 250 },
      lines: ['Aku nggak mau jadi monster terus!'] },
    // R5d (F9): warga di perluasan timur & selatan (DRAFT_IMPL)
    { id: 'liora_wheat', kind: 'hoe', x: 300, y: 956, coat: 0x8a7448, flip: true, role: 'Petani gandum', phaseMs: 650,
      lines: ['Gandum tahun ini tumbuh miring ke utara, semuanya. Orang-orangan sawahku sampai kalah pamor.'] },
    { id: 'liora_river', kind: 'draw', x: 1214, y: 568, coat: 0x5a6e80, role: 'Penimba sungai', phaseMs: 300,
      lines: ['Air sumur buat minum, air sungai buat kebun. Kata nenekku, jangan pernah dibalik.'] },
    { id: 'liora_pen_a', kind: 'chat', x: 1500, y: 560, coat: 0x7c6a52, partner: 'liora_pen_b', lead: true, role: 'Warga desa',
      lines: ['Domba si peternak kabur lagi kemarin. Ketemu di jembatan, bengong lihat air.'] },
    { id: 'liora_pen_b', kind: 'chat', x: 1528, y: 560, coat: 0x6a6f84, flip: true, partner: 'liora_pen_a', role: 'Warga desa',
      lines: ['Domba juga butuh liburan, tahu.'] },
    { id: 'liora_child_c', kind: 'child', x: 740, y: 1096, coat: 0x7a8a4a, role: 'Anak desa',
      route: { id: 'liora_child_c', pts: [[740, 1096], [980, 1096], [980, 1240], [740, 1240]], speed: 44, pauseMs: 400 },
      lines: ['Aku lagi cari katak paling besar di kolam. Kemarin ada yang segede kepalan tangan!'] },
  ],
};
export const ACTIVITY_IDS: Readonly<Record<'aveloria' | 'liora', readonly string[]>> = {
  aveloria: ACTIVITY_RESIDENTS.aveloria.map(a => a.id),
  liora: ACTIVITY_RESIDENTS.liora.map(a => a.id),
};
export const activityDef = (id: string): ActivityDef | undefined =>
  ACTIVITY_RESIDENTS.aveloria.find(a => a.id === id) ?? ACTIVITY_RESIDENTS.liora.find(a => a.id === id);

export type ActivityPose = 'hoe_up' | 'hoe_down' | 'hoe_rest' | 'draw_a' | 'draw_b' | 'draw_carry' | 'chat_a' | 'chat_b' | 'child';
export interface PoseState { pose: ActivityPose; bob: number; talking: boolean }

/** Siklus pose (ms) per jenis. `paused` = adegan/malam lonceng/pemain mengajak bicara → pose istirahat, tanpa gerak. */
export const HOE_CYCLE = { swingMs: 520, swings: 3, restMs: 1500 } as const;
export const DRAW_CYCLE = { pullMs: 420, pulls: 4, carryMs: 1600 } as const;
export const CHAT_TURN_MS = 2600;

export function activityPose(def: Pick<ActivityDef, 'kind' | 'lead' | 'phaseMs'>, tMs: number, paused: boolean): PoseState {
  const t = tMs + (def.phaseMs ?? 0);
  switch (def.kind) {
    case 'hoe': {
      if (paused) return { pose: 'hoe_rest', bob: 0, talking: false };
      const period = HOE_CYCLE.swingMs * 2 * HOE_CYCLE.swings + HOE_CYCLE.restMs, p = t % period;
      if (p >= HOE_CYCLE.swingMs * 2 * HOE_CYCLE.swings) return { pose: 'hoe_rest', bob: 0, talking: false };
      const down = Math.floor(p / HOE_CYCLE.swingMs) % 2 === 1;
      return { pose: down ? 'hoe_down' : 'hoe_up', bob: down ? 1 : 0, talking: false };
    }
    case 'draw': {
      if (paused) return { pose: 'draw_carry', bob: 0, talking: false };
      const period = DRAW_CYCLE.pullMs * DRAW_CYCLE.pulls + DRAW_CYCLE.carryMs, p = t % period;
      if (p >= DRAW_CYCLE.pullMs * DRAW_CYCLE.pulls) return { pose: 'draw_carry', bob: 0, talking: false };
      const low = Math.floor(p / (DRAW_CYCLE.pullMs / 2)) % 2 === 1;
      return { pose: low ? 'draw_b' : 'draw_a', bob: low ? 1 : 0, talking: false };
    }
    case 'chat': {
      if (paused) return { pose: 'chat_a', bob: 0, talking: false };
      // pemimpin bicara di giliran genap, pasangannya di giliran ganjil
      const turn = Math.floor(t / CHAT_TURN_MS) % 2 === 0;
      const talking = def.lead ? turn : !turn;
      const gesture = talking && Math.floor(t / 320) % 2 === 1;
      return { pose: gesture ? 'chat_b' : 'chat_a', bob: !talking && Math.floor(t / 900) % 3 === 0 ? 1 : 0, talking };
    }
    case 'child':
      return { pose: 'child', bob: !paused && Math.floor(t / 110) % 2 === 0 ? -1 : 0, talking: false };
  }
}
