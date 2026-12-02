import type Phaser from 'phaser';
import type { IntentEvent } from '../../game/core/InputManager';
import { COLORS } from '../../game/config/palette';
import { GEMA, aegisStatus, type BattleActor, type BattleEngine, type Command } from '../../game/combat/BattleEngine';
import { PLAYER_MOVES } from '../../game/rpg/moves';
import { AEGIS_SKILL_INFO } from '../../game/combat/aegis';
import { MenuList, type MenuItem } from './MenuList';
import { bar } from './frame';
import { TYPE, Ui } from '../kit/ui';
import { uiSfx } from '../kit/sfx';
import type { RewardReceipt } from '../../game/rpg/progression';
import { UNKNOWN_LABEL } from '../../game/story/identity';

export const BATTLE_BAND = { y: 388, h: 152 } as const;
const STATUS_LABEL: Record<string, string> = { poison: 'Racun', stun: 'Pingsan', atk_up: 'Serang+', def_up: 'Tahan+', shield: 'Selubung', regen: 'Pulih', concord: 'Selaras', chrono_guard: 'Tertutup', aegis: 'Perlindungan',
  spd_down: 'Lambat', atk_down: 'Serang−', def_down: 'Tahan−', acc_down: 'Silau' };
/** Label status; Perlindungan tidak berkurang per giliran sehingga tanpa hitungan. */
const chip = (st: { id: string; turns: number }): string => st.id === 'aegis' ? (STATUS_LABEL.aegis ?? 'Perlindungan') : `${STATUS_LABEL[st.id] ?? st.id} ${st.turns}`;
type SkillTarget = 'enemy' | 'ally' | 'allies' | 'yaric' | 'self';
/** Tabel jurus untuk menu: label, MP, deskripsi, jenis target. Jurus Velthia diambil dari rpg/velthia.ts (satu sumber). */
const SKILL_UI: Record<string, { label: string; mp: number; desc: string; target: SkillTarget }> = {
  // R2 (K8): satu sumber jurus pemain (rpg/moves.ts).
  ...Object.fromEntries(Object.values(PLAYER_MOVES).map(m => [m.id, { label: m.name, mp: m.mp, desc: m.description, target: m.target }])),
  // Phase 8: Ultimate Velthia. Tanpa MP (sumber daya aegis), menaungi seluruh sekutu: tanpa pilih target.
  velthia_aegis: { label: AEGIS_SKILL_INFO.name, mp: 0, desc: AEGIS_SKILL_INFO.description, target: 'allies' },
};
/** Perintah yang menargetkan sekutu (Potion + jurus bertarget ally). */
const targetKind = (command: string, actorId?: string): SkillTarget => command === 'potion' ? 'ally' : command === 'gema_takdir' ? (actorId === 'C01' ? 'enemy' : 'allies') : SKILL_UI[command]?.target ?? 'enemy';
/** R2 (K7): Gema Takdir per karakter. */
const GEMA_UI: Record<string, { name: string; desc: string }> = {
  C01: { name: 'Tebasan Tanpa Nama', desc: 'Gema Takdir. Tebasan penuh ke satu musuh: pasti kena, pasti kritis.' },
  C03: { name: 'Keajaiban Kecil', desc: 'Gema Takdir. Pulihkan 40% HP seluruh sekutu, hapus pengaruh buruk, dan beri Pulih 3 giliran.' },
  C02: { name: 'Titah Fajar', desc: 'Gema Takdir. Sihir cahaya ke semua musuh dan Serang+ untuk seluruh sekutu selama 3 giliran.' },
};
const DANGER: Record<string, { text: string; danger: boolean }> = {
  sweep: { text: 'SAPUAN!', danger: true }, knight_thrust: { text: 'TUSUKAN!', danger: true }, chrono_slam: { text: 'HANTAMAN!', danger: true },
  chrono_sweep: { text: 'SAPUAN!', danger: true }, chrono_charge: { text: 'MENGUMPULKAN', danger: false }, chrono_guard: { text: 'BERTAHAN', danger: false },
  chrono_rewind: { text: 'MEMUTAR WAKTU', danger: false }, oath_brace: { text: 'MENAHAN', danger: false },
  recover: { text: 'GOYAH', danger: false }, knight_recover: { text: 'TERBUKA', danger: false },
  // Phase 8 (Varlgrim, Riftborn, Gravorn)
  keeper_strike: { text: 'HANTAMAN!', danger: true }, fracture_strike: { text: 'RETAKAN!', danger: true }, rift_surge: { text: 'LONJAKAN!', danger: true },
  gravorn_crush: { text: 'REMUK!', danger: true }, meteor_call: { text: 'METEOR!', danger: true }, meteor_hold: { text: 'METEOR!', danger: true }, meteor_fall: { text: 'METEOR!', danger: true },
  keeper_stance: { text: 'KUDA-KUDA', danger: false }, fracture_mark: { text: 'MENANDAI', danger: false }, rift_gather: { text: 'MENGUMPULKAN', danger: false },
  gravorn_brace: { text: 'MENAHAN', danger: false }, phase_shift: { text: 'BERGESER', danger: false },
};
const METEOR_INTENTS = new Set(['meteor_call', 'meteor_hold', 'meteor_fall']);
const DEPTH = 20;
export type PanelAction = Command | 'continue' | 'retry' | 'retry_phase' | 'title';
type PanelMode = 'main' | 'skill' | 'item' | 'target' | 'result' | 'busy';

/**
 * Seluruh UI battle. Aturan combat tetap di BattleEngine. Komposisi: kartu musuh kecil di kiri atas, lencana giliran/bahaya
 * di tengah atas, dan satu pita bawah yang tipis (perintah | pesan | kartu party) sehingga panggung tetap didominasi
 * karakter dan animasi. Koordinat = satuan desain 960x540 pada resolusi perangkat.
 */
export interface VictoryMemberSummary {
  id: string;
  name: string;
  beforeLevel: number;
  afterLevel: number;
  expRatio: number;
}

export class BattlePanel {
  private readonly ui: Ui;
  private objs: Phaser.GameObjects.GameObject[] = [];
  private menu?: MenuList;
  private message = '';
  private messageText?: Phaser.GameObjects.Text;
  private hintText = '';
  private hintObj?: Phaser.GameObjects.Text;
  private sourceMode: 'main' | 'skill' | 'item' = 'main';
  private engineRef?: BattleEngine;
  private resultState: { outcome: 'victory' | 'defeat' | 'escaped'; reward?: RewardReceipt | null; extra?: { phaseRetry?: boolean; hint?: string; partySummary?: VictoryMemberSummary[] } } | null = null;
  private duo = false;
  private receiptTimers: Phaser.Time.TimerEvent[] = [];
  private receiptTweens: Phaser.Tweens.Tween[] = [];
  mode: PanelMode = 'main';

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly onAction: (action: PanelAction, targetId?: string) => void,
    private readonly enemyName = 'Hollowling',
    private readonly onTarget: (id: string | null) => void = () => undefined,
    private readonly hintOnFirstBattle = true,
  ) {
    this.ui = new Ui(scene);
    this.message = 'Pilih Serang untuk menyerang musuh.';
    if (this.hintOnFirstBattle) this.hintText = '↑ ↓ pilih  ·  Enter aksi  ·  Esc jeda';
    this.build();
  }

  /** Membangun ulang seluruh tampilan dari state tersimpan (dipanggil juga saat kanvas berubah ukuran). */
  relayout(): void {
    this.objs = [];
    this.menu = undefined;
    this.build();
    const engine = this.engineRef;
    if (!engine) return;
    if (this.mode === 'result' && this.resultState) { this.result(this.resultState.outcome, this.resultState.reward, this.resultState.extra); return; }
    if (this.mode === 'busy') { this.refresh(engine); this.busy(); return; }
    this.show(engine, this.sourceMode === 'main' || this.mode === 'main' ? 'main' : this.sourceMode);
  }

  private build(): void {
    const ui = this.ui;
    const y0 = BATTLE_BAND.y;
    this.objs.push(
      ui.rect(0, y0, ui.dw, BATTLE_BAND.h + 2, COLORS.night, 0.9, DEPTH),
      ui.rect(0, y0, ui.dw, ui.hair / ui.s, COLORS.plumLine, 1, DEPTH + 1),
    );
    // gradasi gelap tipis di atas agar kartu musuh/lencana terbaca di atas pepohonan
    this.objs.push(ui.gradient(0, 0, ui.dw, 110, [[0, 'rgba(18,13,25,0.66)'], [1, 'rgba(18,13,25,0)']], DEPTH));
    this.messageText = ui.text(276, y0 + 16, this.message, { size: TYPE.body + 0.5, width: 332, depth: DEPTH + 2, leading: 6 });
    this.hintObj = ui.text(276, y0 + BATTLE_BAND.h - 28, this.hintText, { size: TYPE.tiny, color: COLORS.paperDim, depth: DEPTH + 2 });
    this.objs.push(this.messageText, this.hintObj);
  }

  say(text: string): void {
    this.message = text;
    this.messageText?.setText(text);
  }

  private hint(text: string): void {
    this.hintText = text;
    this.hintObj?.setText(text);
  }

  private dynamic: Phaser.GameObjects.GameObject[] = [];
  private clearDynamic(): void { this.dynamic.forEach(o => o.destroy()); this.dynamic = []; }

  private name(a: BattleActor): string {
    return a.id === 'C01' && a.name !== 'Yaric' ? UNKNOWN_LABEL : a.name;
  }

  /** Kartu musuh (kiri atas), kartu party (pita kanan), lencana giliran/bahaya (tengah atas). */
  refresh(engine: BattleEngine): void {
    this.engineRef = engine;
    const ui = this.ui;
    this.clearDynamic();
    const put = <T extends Phaser.GameObjects.GameObject>(o: T): T => { this.dynamic.push(o); return o; };
    const s = engine.snapshot();
    const players = s.actors.filter(a => a.side === 'player');
    const enemies = s.actors.filter(a => a.side === 'enemy');
    this.duo = players.length > 1;
    const activeId = s.outcome ? '' : engine.current.id;

    // musuh
    enemies.forEach((e, i) => {
      const y = 28 + i * 54;
      const dead = e.hp <= 0;
      put(ui.text(40, y, e.name, { family: 'display', weight: '700', size: TYPE.heading - 1, depth: DEPTH + 2, color: dead ? COLORS.disabled : COLORS.paper }));
      const chips = [...e.statuses.map(st => chip(st)), ...(e.defending ? ['Bertahan'] : [])].join('  ');
      if (chips) put(ui.text(300, y + 3, chips, { size: TYPE.tiny, originX: 1, color: COLORS.warn, depth: DEPTH + 2 }));
      bar(ui, 40, y + 26, 260, 6, e.hp / e.stats.HP, e.hp / e.stats.HP < 0.3 ? COLORS.danger : COLORS.bitterLime, DEPTH + 2).forEach(o => put(o));
      put(ui.text(300, y + 33, `${e.hp} / ${e.stats.HP}`, { size: TYPE.tiny, originX: 1, color: COLORS.paperDim, depth: DEPTH + 2 }));
    });

    if (engine.isGodMode()) {
      put(ui.text(ui.dw - 40, 28, '[DEV · GOD MODE]', { size: TYPE.tiny, originX: 1, weight: '700', color: COLORS.bitterLime, depth: DEPTH + 2 }));
    }
    const e0 = enemies.find(e => e.hp > 0) ?? enemies[0]!;
    const covered = aegisStatus(s).covered;
    const badge = e0.intent && METEOR_INTENTS.has(e0.intent) && covered && e0.intent !== 'meteor_call' ? { text: 'TERLINDUNGI', danger: false } : e0.intent ? DANGER[e0.intent] : undefined;
    const danger = badge?.danger ? badge.text : '';
    const calm = badge && !badge.danger ? badge.text : '';
    if (!s.outcome) {
      if (danger) {
        const w = 190;
        const x = ui.dw / 2 - w / 2;
        ui.panel(x, 24, w, 40, { fill: COLORS.night, alpha: 0.92, line: COLORS.danger, depth: DEPTH + 1 }).forEach(o => put(o));
        put(ui.text(ui.dw / 2, 44, danger, { family: 'display', weight: '700', size: TYPE.heading + 2, color: COLORS.danger, originX: 0.5, originY: 0.5, depth: DEPTH + 2 }));
      } else {
        const label = calm || (engine.current.side === 'player' ? 'GILIRAN ANDA' : 'GILIRAN MUSUH');
        put(ui.text(ui.dw / 2, 36, label, { family: 'display', weight: '600', size: TYPE.small + 0.5, color: calm ? COLORS.bitterLime : COLORS.paperDim, originX: 0.5, originY: 0.5, depth: DEPTH + 2 }));
        ui.motif(ui.dw / 2, 50, 70, 8, DEPTH + 2).forEach(o => put(o));
      }
    }

    // party
    const cardW = 276;
    const x0 = ui.dw - cardW - 40;
    players.forEach((a, i) => {
      const y = BATTLE_BAND.y + 12 + i * 70;
      const active = a.id === activeId;
      if (active) put(ui.rect(x0 - 10, y - 2, 3, 62, COLORS.bitterLime, 1, DEPTH + 2));
      put(ui.text(x0, y, this.name(a), { weight: '600', size: TYPE.body + 1, color: active ? COLORS.bitterLime : COLORS.paper, depth: DEPTH + 2 }));
      const chips = [...a.statuses.map(st => chip(st)), ...(a.defending ? ['Bertahan'] : [])].join('  ');
      if (chips) put(ui.text(x0 + cardW, y + 3, chips, { size: TYPE.tiny, originX: 1, color: COLORS.warn, depth: DEPTH + 2 }));
      const row = (label: string, v: number, max: number, color: number, ry: number): void => {
        put(ui.text(x0, ry, label, { size: TYPE.tiny, color: COLORS.paperDim, depth: DEPTH + 2 }));
        bar(ui, x0 + 26, ry + 6, 168, 5, v / Math.max(1, max), color, DEPTH + 2).forEach(o => put(o));
        put(ui.text(x0 + cardW, ry, `${v} / ${max}`, { size: TYPE.small, originX: 1, weight: '600', depth: DEPTH + 2 }));
      };
      row('HP', a.hp, a.stats.HP, a.hp / a.stats.HP < 0.3 ? COLORS.danger : COLORS.bitterLime, y + 21);
      row('MP', a.mp, a.stats.MP, COLORS.mp, y + 37);
      // R2 (K7): gauge Gema Takdir tipis di bawah MP.
      const g = Math.max(0, Math.min(GEMA.max, a.gema ?? 0));
      put(ui.text(x0, y + 53, 'Gema', { size: TYPE.tiny, color: g >= GEMA.max ? COLORS.bitterLime : COLORS.paperDim, depth: DEPTH + 2 }));
      bar(ui, x0 + 34, y + 59, 160, 3, g / GEMA.max, g >= GEMA.max ? COLORS.bitterLime : COLORS.warn, DEPTH + 2).forEach(o => put(o));
      if (g >= GEMA.max) put(ui.text(x0 + cardW, y + 53, 'SIAP ✦', { size: TYPE.tiny, originX: 1, weight: '700', color: COLORS.bitterLime, depth: DEPTH + 2 }));
    });
  }

  show(engine: BattleEngine, mode: 'main' | 'skill' | 'item' = 'main'): void {
    this.mode = mode;
    this.sourceMode = mode;
    this.onTarget(null);
    this.refresh(engine);
    const state = engine.snapshot(), count = state.items.potion ?? 0;
    const skills = engine.current.skills ?? [];
    // Perlindungan tidak boleh tersembunyi: saat ancaman besar tergantung dan giliran Velthia, ia naik ke menu utama (juga ada di Jurus).
    const ag = aegisStatus(state);
    const aegisUp = mode === 'main' && ag.threat && engine.current.id === 'C02' && skills.includes('velthia_aegis') && !ag.covered && engine.unavailable('velthia_aegis') === null;
    const choices: { id: string; label: string; command?: Command; right?: string }[] = mode === 'skill'
      ? [...skills.filter(id => id in SKILL_UI).map(id => ({ id, label: SKILL_UI[id]!.label, command: id as Command, right: id === 'velthia_aegis' ? 'Siap' : `${SKILL_UI[id]!.mp} MP` })), { id: 'back', label: 'Kembali' }]
      : mode === 'item'
        ? [{ id: 'potion', label: 'Potion', command: 'potion', right: `×${count}` }, { id: 'back', label: 'Kembali' }]
        : [...(aegisUp ? [{ id: 'velthia_aegis', label: 'Perlindungan', command: 'velthia_aegis' as Command, right: 'Siap' }] : []),
          ...((engine.current.gema ?? 0) >= GEMA.max && GEMA_UI[engine.current.id] ? [{ id: 'gema_takdir', label: GEMA_UI[engine.current.id]!.name, command: 'gema_takdir' as Command, right: '✦' }] : []),
          { id: 'attack', label: 'Serang', command: 'attack' }, { id: 'skill', label: 'Jurus' }, { id: 'item', label: 'Barang' }, { id: 'defend', label: 'Bertahan', command: 'defend' }, ...(aegisUp ? [] : [{ id: 'run', label: 'Kabur', command: 'run' as Command }])]; // saat Perlindungan naik ke menu utama, Kabur (selalu nonaktif pada boss) dilepas agar enam baris tidak terpotong
    const reason = (command: Command): string | null => {
      const kind = targetKind(command, engine.current.id);
      if (this.duo && kind === 'ally') {
        const allies = state.actors.filter(a => a.side === 'player' && (a.hp > 0 || (command === 'potion' && state.revivePotion)));
        if (allies.some(a => engine.unavailable(command, a.id) === null)) return null;
      }
      return engine.unavailable(command);
    };
    const items = choices.map(c => ({ ...c, disabled: !!(c.command && reason(c.command)), disabledHint: c.command ? reason(c.command) ?? undefined : undefined }));
    const describe = (item: MenuItem): void => {
      const descriptions: Record<string, string> = {
        attack: `Tebasan greatsword ke ${this.enemyName}.`, skill: 'Gunakan jurus dengan MP.', item: 'Gunakan Potion bila HP berkurang.',
        defend: 'Kurangi kerusakan separuh hingga giliran berikutnya.', run: 'Mencoba meninggalkan pertarungan.',
        ground_slam: '4 MP. Hantaman tanah, kerusakan fisik lebih besar.', potion: 'Pulihkan hingga 36 HP satu anggota.', back: 'Kembali ke perintah.',
        ...Object.fromEntries(Object.entries(SKILL_UI).map(([id, v]) => [id, v.desc])),
        gema_takdir: GEMA_UI[engine.current.id]?.desc ?? '',
      };
      this.say(item.disabledHint ?? descriptions[item.id] ?? '');
    };
    this.makeMenu(items, item => {
      if (item.id === 'skill' || item.id === 'item') { this.show(engine, item.id); return; }
      if (item.id === 'back') { this.show(engine); return; }
      this.chooseTarget(engine, item.id as Command, mode);
    }, describe, aegisUp ? 'velthia_aegis' : undefined);
    if (mode !== 'main') describe(this.menu!.focusedItem);
  }

  handle(event: IntentEvent, engine: BattleEngine): void {
    if (this.mode === 'result' && this.resultState && this.resultState.outcome !== 'defeat') {
      if (event.intent === 'confirm') {
        uiSfx(this.scene, 'SFX_UI_CONFIRM');
        this.clearReceiptAnims();
        this.onAction('continue');
      }
      return;
    }
    if (event.intent === 'back' && this.mode === 'target') { this.show(engine, this.sourceMode); return; }
    if (event.intent === 'back' && (this.mode === 'skill' || this.mode === 'item')) { this.show(engine); return; }
    this.menu?.handleIntent({ ...event, intent: event.intent === 'left' ? 'up' : event.intent === 'right' ? 'down' : event.intent });
  }

  busy(): void {
    this.mode = 'busy'; this.menu?.destroy(); this.menu = undefined; this.onTarget(null);
    this.hint('');
  }

  result(outcome: 'victory' | 'defeat' | 'escaped', reward?: RewardReceipt | null, extra: { phaseRetry?: boolean; hint?: string; partySummary?: VictoryMemberSummary[] } = {}): void {
    this.mode = 'result';
    this.resultState = { outcome, reward, extra };
    this.onTarget(null);
    this.menu?.destroy();
    this.menu = undefined;
    const ui = this.ui;
    this.clearResult();
    this.message = '';
    this.messageText?.setText('');
    if (outcome !== 'defeat') {
      const w = 440, x = (ui.dw - w) / 2, y = 64;
      const title = outcome === 'victory' ? 'MENANG' : 'LOLOS';
      const sub = outcome === 'victory' ? `${this.enemyName} dikalahkan.` : 'Party kembali ke jalur aman.';
      const members = outcome === 'victory' ? (extra.partySummary ?? []) : [];
      const dropLines: string[] = [];
      if (outcome === 'victory' && reward?.items) {
        for (const [k, n] of Object.entries(reward.items)) if (n > 0) dropLines.push(`+${n} ${k === 'potion' ? 'Potion' : k}`);
      }
      const memberH = members.length * 44;
      const rewardH = outcome === 'victory' && reward ? 56 + dropLines.length * 22 : 0;
      const h = 132 + memberH + rewardH;
      this.result_ = [
        ...ui.panel(x, y, w, h, { fill: COLORS.deepPlum, alpha: 0.97, line: COLORS.plumLine, depth: DEPTH + 3 }),
        ui.text(ui.dw / 2, y + 26, title, { family: 'display', weight: '700', size: TYPE.display, originX: 0.5, color: COLORS.bitterLime, depth: DEPTH + 4 }),
        ui.text(ui.dw / 2, y + 60, sub, { size: TYPE.body, originX: 0.5, color: COLORS.paperDim, depth: DEPTH + 4 }),
        ...ui.motif(ui.dw / 2, y + 86, 140, 10, DEPTH + 4),
      ];
      let cy = y + 102;
      if (outcome === 'victory' && reward) {
        const expText = ui.text(x + 28, cy, `+0 EXP${members.length > 1 ? ' tiap anggota' : ''}`, { size: TYPE.body + 1, weight: '600', color: COLORS.paper, depth: DEPTH + 4 });
        const goldText = ui.text(x + w - 28, cy, '+0 emas', { size: TYPE.body + 1, weight: '600', originX: 1, color: COLORS.bitterLime, depth: DEPTH + 4 });
        this.result_.push(expText, goldText);
        cy += 30;
        const barFills: Phaser.GameObjects.Rectangle[] = [];
        for (const m of members) {
          const lvLabel = m.afterLevel > m.beforeLevel ? `Lv ${m.beforeLevel} → ${m.afterLevel} (NAIK LEVEL!)` : `Lv ${m.afterLevel}`;
          const nameObj = ui.text(x + 28, cy, m.name, { size: TYPE.body, weight: '600', color: COLORS.paper, depth: DEPTH + 4 });
          const lvObj = ui.text(x + w - 28, cy, lvLabel, { size: TYPE.small, originX: 1, weight: '600', color: m.afterLevel > m.beforeLevel ? COLORS.bitterLime : COLORS.paperDim, depth: DEPTH + 4 });
          const barParts = bar(ui, x + 28, cy + 24, w - 56, 6, 0.01, COLORS.bitterLime, DEPTH + 4);
          const fillRect = barParts[1] as Phaser.GameObjects.Rectangle;
          fillRect.setDisplaySize(1, fillRect.height);
          barFills.push(fillRect);
          this.result_.push(nameObj, lvObj, ...barParts);
          cy += 44;
        }
        const dropObjs: Phaser.GameObjects.Text[] = [];
        for (const d of dropLines) {
          const dt = ui.text(ui.dw / 2, cy + 4, d, { size: TYPE.body, originX: 0.5, weight: '600', color: COLORS.paper, depth: DEPTH + 4 }).setAlpha(0);
          dropObjs.push(dt);
          this.result_.push(dt);
          cy += 22;
        }
        // Animasi urutan E1: EXP naik pelan-pelan -> emas -> drop -> naik level chime
        const stateObj = { exp: 0, gold: 0, ratio: 0 };
        let lastTick = 0;
        this.receiptTweens.push(this.scene.tweens.add({
          targets: stateObj,
          exp: reward.exp,
          ratio: 1,
          duration: 520,
          ease: 'Sine.easeOut',
          onUpdate: () => {
            const cur = Math.round(stateObj.exp);
            expText.setText(`+${cur} EXP${members.length > 1 ? ' tiap anggota' : ''}`);
            members.forEach((mm, i) => {
              const fill = barFills[i];
              const tgt = mm.afterLevel > mm.beforeLevel && mm.expRatio < 0.05 ? 1 : Math.max(0.06, mm.expRatio);
              if (fill) fill.setDisplaySize(Math.max(1, Math.round(ui.u(w - 56) * Math.min(1, tgt * stateObj.ratio))), fill.height);
            });
            if (cur > lastTick + Math.max(2, Math.floor(reward.exp / 6))) {
              lastTick = cur;
              uiSfx(this.scene, 'SFX_UI_MOVE');
            }
          },
          onComplete: () => {
            expText.setText(`+${reward.exp} EXP${members.length > 1 ? ' tiap anggota' : ''}`);
            members.forEach((mm, i) => {
              const fill = barFills[i];
              const tgt = mm.afterLevel > mm.beforeLevel && mm.expRatio < 0.05 ? 1 : Math.max(0.06, mm.expRatio);
              if (fill) fill.setDisplaySize(Math.max(1, Math.round(ui.u(w - 56) * tgt)), fill.height);
            });
          },
        }));
        this.receiptTweens.push(this.scene.tweens.add({
          targets: stateObj,
          gold: reward.gold,
          delay: 420,
          duration: 360,
          ease: 'Sine.easeOut',
          onUpdate: () => goldText.setText(`+${Math.round(stateObj.gold)} emas`),
          onComplete: () => {
            goldText.setText(`+${reward.gold} emas`);
            if (reward.gold > 0) uiSfx(this.scene, 'SFX_UI_SHOP_BUY');
          },
        }));
        dropObjs.forEach((dt, idx) => {
          this.receiptTimers.push(this.scene.time.delayedCall(760 + idx * 180, () => {
            dt.setAlpha(1);
            uiSfx(this.scene, 'SFX_ITEM_PICKUP');
          }));
        });
        if (members.some(m => m.afterLevel > m.beforeLevel)) {
          this.receiptTimers.push(this.scene.time.delayedCall(820 + dropObjs.length * 180, () => {
            uiSfx(this.scene, 'SFX_UI_SAVE_OK');
          }));
        }
      }
      this.result_.push(ui.text(ui.dw / 2, y + h - 22, 'Tekan Enter / Spasi untuk lanjut', { size: TYPE.small, originX: 0.5, color: COLORS.paperDim, depth: DEPTH + 4 }));
      this.hint('');
      return;
    }
    const w = 380, x = (ui.dw - w) / 2, y = 84;
    const menuRows = extra.phaseRetry ? 3 : 2;
    const h = 118 + 38 * menuRows + 16;
    this.result_ = [
      ...ui.panel(x, y, w, h, { fill: COLORS.deepPlum, alpha: 0.97, line: COLORS.danger, depth: DEPTH + 3 }),
      ui.text(ui.dw / 2, y + 26, 'KALAH', { family: 'display', weight: '700', size: TYPE.display - 2, originX: 0.5, color: COLORS.danger, depth: DEPTH + 4 }),
      ui.text(ui.dw / 2, y + 64, 'Coba lagi dari sebelum pertarungan.', { size: TYPE.body, originX: 0.5, color: COLORS.paperDim, depth: DEPTH + 4 }),
      ...ui.motif(ui.dw / 2, y + 96, 120, 10, DEPTH + 4),
    ];
    this.hint(extra.hint ?? 'Item dan MP kembali ke checkpoint.');
    this.menu = new MenuList(this.scene, { ui, x: ui.dw / 2, y: y + h - 86, width: 240, rowHeight: 38, align: 'center', depth: DEPTH + 5, size: TYPE.body + 1,
      items: [...(extra.phaseRetry ? [{ id: 'retry_phase', label: 'Ulang dari fase meteor' }] : []), { id: 'retry', label: 'Coba Lagi' }, { id: 'title', label: 'Ke Judul' }],
      onConfirm: item => this.onAction(item.id as 'continue' | 'retry' | 'retry_phase' | 'title') });
  }
  private result_: Phaser.GameObjects.GameObject[] = [];
  private clearReceiptAnims(): void {
    this.receiptTimers.forEach(t => t.remove());
    this.receiptTimers = [];
    this.receiptTweens.forEach(tw => tw.stop());
    this.receiptTweens = [];
  }
  private clearResult(): void { this.clearReceiptAnims(); this.result_.forEach(o => o.destroy()); this.result_ = []; }
  /** Dipanggil saat retry: hapus kartu hasil. */
  dismissResult(): void { this.clearResult(); this.resultState = null; }

  private chooseTarget(engine: BattleEngine, command: Command, sourceMode: 'main' | 'skill' | 'item'): void {
    if (command === 'defend' || command === 'run') { this.onAction(command); return; }
    const kind = targetKind(command, engine.current.id);
    if (kind === 'allies' || kind === 'self') { this.onAction(command); return; } // seluruh sekutu / diri sendiri: tanpa pilih target
    const ally = kind !== 'enemy';
    const snap = engine.snapshot();
    const candidates = snap.actors.filter(a => a.side === (ally ? 'player' : 'enemy') && (a.hp > 0 || (command === 'potion' && !!snap.revivePotion)) && (kind !== 'yaric' || a.id === 'C01'));
    if (candidates.length === 1) { this.onAction(command, candidates[0]!.id); return; }
    this.mode = 'target'; this.sourceMode = sourceMode;
    const items: MenuItem[] = candidates.map(a => ({ id: a.id, label: this.name(a), right: `${a.hp}/${a.stats.HP}`, disabled: !!engine.unavailable(command, a.id), disabledHint: engine.unavailable(command, a.id) ?? undefined }));
    this.makeMenu(items, item => this.onAction(command, item.id), item => {
      const a = candidates.find(a => a.id === item.id)!;
      this.say(item.disabledHint ?? `Target ${this.name(a)}: HP ${a.hp}/${a.stats.HP}.`);
      this.onTarget(item.id);
    });
    this.onTarget(this.menu!.focusedItem.id);
    this.say(`Pilih target.`);
    this.hint('Enter pilih  ·  Esc kembali');
  }

  private makeMenu(items: MenuItem[], confirm: (item: MenuItem) => void, focus?: (item: MenuItem) => void, initialId?: string): void {
    this.menu?.destroy();
    // C7: batasi baris terlihat (maxRows: 5) agar submenu jurus >= 6 item menggulir dengan ▲▼ tanpa menabrak tepi bawah.
    this.menu = new MenuList(this.scene, { ui: this.ui, ...(initialId ? { initialId } : {}), x: 40, y: BATTLE_BAND.y + 14, width: 204, rowHeight: 24, maxRows: 5, depth: DEPTH + 2, size: TYPE.body, items, onConfirm: confirm, onFocusChange: focus,
      onDisabledConfirm: item => this.say(item.disabledHint ?? '') });
  }

  /** Selesai satu aksi pemain pertama: petunjuk kontrol tidak diulang. */
  clearControlHint(): void { if (this.hintText.startsWith('↑')) this.hint(''); }
}
