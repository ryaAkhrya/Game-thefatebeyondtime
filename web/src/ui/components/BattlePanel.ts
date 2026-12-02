import type Phaser from 'phaser';
import type { IntentEvent } from '../../game/core/InputManager';
import { COLORS } from '../../game/config/palette';
import { GEMA, aegisStatus, turnQueuePreview, type BattleActor, type BattleEngine, type Command } from '../../game/combat/BattleEngine';
import { PLAYER_MOVES } from '../../game/rpg/moves';
import { AEGIS_SKILL_INFO } from '../../game/combat/aegis';
import { MenuList, type MenuItem } from './MenuList';
import { bar, battleFrame } from './frame';
import { collectActorStatuses, describeActorStatuses, renderStatusIcons } from './statusIcons';
import { TYPE, Ui } from '../kit/ui';
import { uiSfx } from '../kit/sfx';
import type { RewardReceipt } from '../../game/rpg/progression';
import { UNKNOWN_LABEL } from '../../game/story/identity';
import { GEMA_UI } from '../../game/combat/gemaInfo';

export const BATTLE_BAND = { y: 378, h: 162 } as const;
const DESC_BOX = { x: 12, y: 378, w: 936, h: 24 } as const;
const WIN_Y = 406;
const WIN_H = 126;
const LEFT_WIN = { x: 12, y: WIN_Y, w: 188, h: WIN_H } as const;
const MID_WIN = { x: 206, y: WIN_Y, w: 316, h: WIN_H } as const;
const RIGHT_WIN = { x: 528, y: WIN_Y, w: 420, h: WIN_H } as const;

type SkillTarget = 'enemy' | 'ally' | 'allies' | 'yaric' | 'self';
/** Tabel jurus untuk menu: label, MP, deskripsi, jenis target. */
const SKILL_UI: Record<string, { label: string; mp: number; desc: string; target: SkillTarget }> = {
  ...Object.fromEntries(Object.values(PLAYER_MOVES).map(m => [m.id, { label: m.name, mp: m.mp, desc: m.description, target: m.target }])),
  velthia_aegis: { label: AEGIS_SKILL_INFO.name, mp: 0, desc: AEGIS_SKILL_INFO.description, target: 'allies' },
};
const targetKind = (command: string, actorId?: string): SkillTarget =>
  command === 'potion' ? 'ally' : command === 'gema_takdir' ? (actorId === 'C01' ? 'enemy' : 'allies') : SKILL_UI[command]?.target ?? 'enemy';

export { GEMA_UI } from '../../game/combat/gemaInfo';

const DANGER: Record<string, { text: string; danger: boolean }> = {
  sweep: { text: 'SAPUAN!', danger: true }, knight_thrust: { text: 'TUSUKAN!', danger: true }, chrono_slam: { text: 'HANTAMAN!', danger: true },
  chrono_sweep: { text: 'SAPUAN!', danger: true }, chrono_charge: { text: 'MENGUMPULKAN', danger: false }, chrono_guard: { text: 'BERTAHAN', danger: false },
  chrono_rewind: { text: 'MEMUTAR WAKTU', danger: false }, oath_brace: { text: 'MENAHAN', danger: false },
  recover: { text: 'GOYAH', danger: false }, knight_recover: { text: 'TERBUKA', danger: false },
  keeper_strike: { text: 'HANTAMAN!', danger: true }, fracture_strike: { text: 'RETAKAN!', danger: true }, rift_surge: { text: 'LONJAKAN!', danger: true },
  gravorn_crush: { text: 'REMUK!', danger: true }, meteor_call: { text: 'METEOR!', danger: true }, meteor_hold: { text: 'METEOR!', danger: true }, meteor_fall: { text: 'METEOR!', danger: true },
  keeper_stance: { text: 'KUDA-KUDA', danger: false }, fracture_mark: { text: 'MENANDAI', danger: false }, rift_gather: { text: 'MENGUMPULKAN', danger: false },
  gravorn_brace: { text: 'MENAHAN', danger: false }, phase_shift: { text: 'BERGESER', danger: false },
};
const METEOR_INTENTS = new Set(['meteor_call', 'meteor_hold', 'meteor_fall']);
const DEPTH = 26;
export type PanelAction = Command | 'continue' | 'retry' | 'retry_phase' | 'title';
type PanelMode = 'main' | 'skill' | 'item' | 'target' | 'result' | 'busy';

export interface VictoryMemberSummary {
  id: string;
  name: string;
  beforeLevel: number;
  afterLevel: number;
  expRatio: number;
}

/**
 * UI battle R2b: strip urutan giliran di atas layar (P7), kotak deskripsi satu baris di atas panel, dan 3 jendela
 * berbingkai 9-slice (Perintah | Sub-daftar/Target/Musuh | Status Party) dengan palet ungu tua + emas kusam + jade.
 */
export class BattlePanel {
  private readonly ui: Ui;
  private objs: Phaser.GameObjects.GameObject[] = [];
  private dynamic: Phaser.GameObjects.GameObject[] = [];
  private menu?: MenuList;
  private leftPreview?: MenuList;
  private leftParentId = 'attack';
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
  private result_: Phaser.GameObjects.GameObject[] = [];
  mode: PanelMode = 'main';

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly onAction: (action: PanelAction, targetId?: string) => void,
    private readonly enemyName = 'Hollowling',
    private readonly onTarget: (id: string | null) => void = () => undefined,
    private readonly hintOnFirstBattle = true,
    private readonly getHeadAnchor: (id: string) => { x: number; topY: number } | null = () => null,
  ) {
    this.ui = new Ui(scene);
    this.message = 'Pilih Serang untuk menyerang musuh.';
    if (this.hintOnFirstBattle) this.hintText = '↑ ↓ pilih · Enter aksi · Esc jeda';
    this.build();
  }

  /** Membangun ulang seluruh tampilan dari state tersimpan (dipanggil juga saat kanvas berubah ukuran). */
  relayout(): void {
    this.objs = [];
    this.dynamic = [];
    this.menu = undefined;
    this.leftPreview = undefined;
    this.build();
    const engine = this.engineRef;
    if (!engine) return;
    if (this.mode === 'result' && this.resultState) {
      this.refresh(engine);
      this.result(this.resultState.outcome, this.resultState.reward, this.resultState.extra);
      return;
    }
    if (this.mode === 'busy') { this.refresh(engine); this.busy(); return; }
    this.show(engine, this.sourceMode === 'main' || this.mode === 'main' ? 'main' : this.sourceMode);
  }

  private build(): void {
    const ui = this.ui;
    // Gradasi tipis di atas untuk keterbacaan strip urutan giliran dan lencana telegraf.
    this.objs.push(ui.gradient(0, 0, ui.dw, 86, [[0, 'rgba(18,13,25,0.68)'], [1, 'rgba(18,13,25,0)']], DEPTH));
    // Alas gelap di belakang 3 jendela: celah antarjendela & tepi bawah tidak memperlihatkan tanah panggung polos.
    this.objs.push(ui.gradient(0, DESC_BOX.y - 10, ui.dw, ui.dh - DESC_BOX.y + 10, [[0, 'rgba(14,10,20,0)'], [0.16, 'rgba(14,10,20,0.78)'], [1, 'rgba(10,7,14,0.94)']], DEPTH));
    // Kotak deskripsi jurus / narasi satu baris di atas 3 jendela.
    this.objs.push(battleFrame(ui, DESC_BOX.x, DESC_BOX.y, DESC_BOX.w, DESC_BOX.h, { depth: DEPTH + 1, compact: true }));
    this.messageText = ui.text(DESC_BOX.x + 12, DESC_BOX.y + DESC_BOX.h / 2, '', {
      size: TYPE.small, originY: 0.5, color: COLORS.paper, depth: DEPTH + 3, maxWidth: DESC_BOX.w - 24,
    });
    this.setOneLine(this.message);
    this.hintObj = ui.text(ui.dw - 14, 29, this.hintText, { size: TYPE.tiny, originX: 1, color: COLORS.paperDim, depth: DEPTH + 3 });
    this.objs.push(this.messageText, this.hintObj);
  }

  private setOneLine(text: string): void {
    const clean = text.replace(/\s*\n+\s*/g, ' · ').trim();
    this.message = clean;
    if (!this.messageText) return;
    this.messageText.setText(clean);
    this.ui.fit(this.messageText, DESC_BOX.w - 24);
  }

  say(text: string): void {
    this.setOneLine(text);
  }

  private hint(text: string): void {
    this.hintText = text;
    this.hintObj?.setText(text);
  }

  private clearDynamic(): void {
    this.leftPreview?.destroy();
    this.leftPreview = undefined;
    this.dynamic.forEach(o => o.destroy());
    this.dynamic = [];
  }

  private name(a: BattleActor): string {
    return a.id === 'C01' && a.name !== 'Yaric' ? UNKNOWN_LABEL : a.name;
  }

  private mainChoices(engine: BattleEngine): MenuItem[] {
    const state = engine.snapshot();
    const skills = engine.current.skills ?? [];
    const ag = aegisStatus(state);
    const aegisUp = ag.threat && engine.current.id === 'C02' && skills.includes('velthia_aegis') && !ag.covered && engine.unavailable('velthia_aegis') === null;
    const gemaReady = (engine.current.gema ?? 0) >= GEMA.max && !!GEMA_UI[engine.current.id];
    const choices: { id: string; label: string; command?: Command; right?: string; tone?: number }[] = [
      ...(aegisUp ? [{ id: 'velthia_aegis', label: 'Perlindungan', command: 'velthia_aegis' as Command, right: 'Siap', tone: COLORS.jade }] : []),
      { id: 'attack', label: 'Serang', command: 'attack' },
      { id: 'skill', label: 'Jurus' },
      ...(gemaReady ? [{ id: 'gema_takdir', label: 'Gema Takdir', command: 'gema_takdir' as Command, right: '✦', tone: COLORS.goldBright }] : []),
      { id: 'defend', label: 'Bertahan', command: 'defend' },
      { id: 'item', label: 'Item' },
      ...(aegisUp ? [] : [{ id: 'run', label: 'Kabur', command: 'run' as Command }]),
    ];
    const reason = (command: Command): string | null => {
      const kind = targetKind(command, engine.current.id);
      if (this.duo && kind === 'ally') {
        const allies = state.actors.filter(a => a.side === 'player' && (a.hp > 0 || (command === 'potion' && state.revivePotion)));
        if (allies.some(a => engine.unavailable(command, a.id) === null)) return null;
      }
      return engine.unavailable(command);
    };
    return choices.map(c => ({
      ...c,
      disabled: !!(c.command && reason(c.command)),
      disabledHint: c.command ? reason(c.command) ?? undefined : undefined,
    }));
  }

  /** Strip urutan giliran (P7), lencana bahaya, bingkai 3 jendela, daftar musuh, dan kartu party. */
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
    const playerTurn = !s.outcome && engine.current.side === 'player';

    // 1. Bingkai 9-slice untuk 3 jendela bawah
    const leftActive = this.mode === 'main' && playerTurn;
    const midActive = (this.mode === 'skill' || this.mode === 'item' || this.mode === 'target') && playerTurn;
    put(battleFrame(ui, LEFT_WIN.x, LEFT_WIN.y, LEFT_WIN.w, LEFT_WIN.h, { depth: DEPTH + 1, active: leftActive }));
    put(battleFrame(ui, MID_WIN.x, MID_WIN.y, MID_WIN.w, MID_WIN.h, { depth: DEPTH + 1, active: midActive }));
    put(battleFrame(ui, RIGHT_WIN.x, RIGHT_WIN.y, RIGHT_WIN.w, RIGHT_WIN.h, { depth: DEPTH + 1, active: playerTurn }));

    // 2. Strip urutan giliran di atas layar (P7)
    const queue = turnQueuePreview(s, 6);
    if (queue.length > 0) {
      let cx = 14;
      let prevRound = 0;
      const byId = new Map(s.actors.map(a => [a.id, a]));
      for (const slot of queue) {
        const actor = byId.get(slot.actorId);
        if (!actor) continue;
        if (slot.roundOffset > prevRound) {
          put(ui.rect(cx + 2, 14, 1, 16, COLORS.goldMuted, 0.75, DEPTH + 2));
          cx += 8;
          prevRound = slot.roundOffset;
        }
        const label = `${this.name(actor)}${slot.active ? ' ▸' : ''}`;
        const tmp = ui.text(0, -40, label, { size: slot.active ? TYPE.tiny + 0.5 : TYPE.tiny, weight: slot.active ? '700' : '600', depth: DEPTH + 3 });
        const tw = tmp.width / ui.s;
        tmp.destroy();
        const chipW = Math.max(54, Math.ceil(tw) + 18);
        if (cx + chipW > 792) break;
        const isAlly = actor.side === 'player';
        put(battleFrame(ui, cx, 10, chipW, 24, {
          depth: DEPTH + 1, compact: true, active: slot.active,
          accent: isAlly ? COLORS.jade : COLORS.rose,
          ...(slot.active ? { topColor: '#3d2c54', bottomColor: '#231833' } : {}),
        }));
        put(ui.rect(cx + 3, 14, 2, 16, isAlly ? (slot.active ? COLORS.bitterLime : COLORS.jade) : COLORS.rose, 1, DEPTH + 2));
        put(ui.text(cx + 9, 22, label, {
          size: slot.active ? TYPE.tiny + 0.5 : TYPE.tiny,
          weight: slot.active ? '700' : '400',
          originY: 0.5,
          color: slot.active ? COLORS.bitterLime : isAlly ? COLORS.paper : COLORS.paperDim,
          depth: DEPTH + 3,
        }));
        cx += chipW + 4;
      }
    }

    if (engine.isGodMode()) {
      put(ui.text(ui.dw - 14, 12, '[DEV · GOD MODE]', { size: TYPE.tiny, originX: 1, weight: '700', color: COLORS.bitterLime, depth: DEPTH + 3 }));
    }

    // 3. Lencana giliran & telegraf bahaya boss
    const e0 = enemies.find(e => e.hp > 0) ?? enemies[0]!;
    const covered = aegisStatus(s).covered;
    const badge = e0.intent && METEOR_INTENTS.has(e0.intent) && covered && e0.intent !== 'meteor_call'
      ? { text: 'TERLINDUNGI', danger: false }
      : e0.intent ? DANGER[e0.intent] : undefined;
    const danger = badge?.danger ? badge.text : '';
    const calm = badge && !badge.danger ? badge.text : '';
    if (!s.outcome) {
      if (danger) {
        const w = 186;
        const x = ui.dw / 2 - w / 2;
        ui.panel(x, 40, w, 30, { fill: COLORS.night, alpha: 0.92, line: COLORS.danger, depth: DEPTH + 1 }).forEach(o => put(o));
        put(ui.text(ui.dw / 2, 55, danger, { family: 'display', weight: '700', size: TYPE.heading, color: COLORS.danger, originX: 0.5, originY: 0.5, depth: DEPTH + 3 }));
      } else {
        const label = calm || (engine.current.side === 'player' ? 'GILIRAN ANDA' : 'GILIRAN MUSUH');
        const lw = Math.max(138, label.length * 9 + 28);
        ui.panel(ui.dw / 2 - lw / 2, 40, lw, 24, { fill: COLORS.night, alpha: 0.78, line: calm ? COLORS.jade : COLORS.plumLine, depth: DEPTH + 1 }).forEach(o => put(o));
        put(ui.text(ui.dw / 2, 52, label, { family: 'display', weight: '600', size: TYPE.small, color: calm ? COLORS.bitterLime : COLORS.paper, originX: 0.5, originY: 0.5, depth: DEPTH + 3 }));
        ui.motif(ui.dw / 2, 66, 74, 8, DEPTH + 2).forEach(o => put(o));
      }
    }

    // 4. Jendela tengah saat main/busy/result: daftar musuh aktif (nama, bar HP, HP angka, ikon status 7x7)
    if (this.mode === 'main' || this.mode === 'busy' || this.mode === 'result') {
      const mx = MID_WIN.x + 14;
      const mw = MID_WIN.w - 28;
      enemies.forEach((e, i) => {
        const y = MID_WIN.y + 14 + i * 52;
        const dead = e.hp <= 0;
        const hpRatio = e.hp / Math.max(1, e.stats.HP);
        put(ui.text(mx, y, e.name, {
          family: 'display', weight: '700', size: TYPE.body - 0.5,
          color: dead ? COLORS.disabled : COLORS.paper, depth: DEPTH + 2, maxWidth: 164,
        }));
        const icons = dead ? [] : collectActorStatuses(e);
        if (icons.length) {
          renderStatusIcons(ui, mx + mw, y + 1, icons, { depth: DEPTH + 2, align: 'right', maxIcons: 5, showTurns: false, step: 15 }).forEach(o => put(o));
        }
        bar(ui, mx, y + 22, mw - 72, 6, hpRatio, hpRatio < 0.3 ? COLORS.danger : COLORS.jade, DEPTH + 2).forEach(o => put(o));
        put(ui.text(mx + mw, y + 18, dead ? 'KO' : `${e.hp}/${e.stats.HP}`, {
          size: TYPE.small, originX: 1, weight: '600', color: dead ? COLORS.disabled : COLORS.paperDim, depth: DEPTH + 2,
        }));
        if (i === 0 && enemies.length > 1) {
          put(ui.rule(mx, MID_WIN.y + 62, mw, COLORS.plumLine, 0.7, DEPTH + 2));
        }
      });
    }

    // 4b. Ikon status 7x7 di atas kepala musuh hidup (kamera UI via toUi, di bawah lencana telegraf).
    // Sisa giliran tampil ketika mode target terbuka.
    if (!s.outcome) {
      const showTurns = this.mode === 'target';
      for (const e of enemies) {
        if (e.hp <= 0) continue;
        const icons = collectActorStatuses(e);
        if (!icons.length) continue;
        const head = this.getHeadAnchor(e.id);
        if (!head) continue;
        const iy = Math.max(76, Math.round(head.topY - 24));
        renderStatusIcons(ui, head.x, iy, icons, { depth: 20, align: 'center', maxIcons: 5, showTurns, step: showTurns ? 18 : 16 }).forEach(o => put(o));
      }
    }

    // 5. Jendela kiri saat sibuk/result: tampilkan preview perintah statis redup agar 3 jendela tetap terisi
    if (this.mode === 'busy' || this.mode === 'result') {
      this.leftPreview = new MenuList(this.scene, {
        ui, x: LEFT_WIN.x + 8, y: LEFT_WIN.y + 9, width: LEFT_WIN.w - 16, rowHeight: 18, maxRows: 6,
        depth: DEPTH + 2, size: TYPE.small, cursor: 'arrow', dimmed: true, trackFocus: false,
        items: this.mainChoices(engine),
        onConfirm: () => undefined,
      });
    }

    // 6. Jendela kanan: kartu status party (nama, status, HP/MP angka + bar, gauge Gema Takdir)
    const cardX = RIGHT_WIN.x + 14;
    const cardW = RIGHT_WIN.w - 28;
    players.forEach((a, i) => {
      const y = RIGHT_WIN.y + 10 + i * 55;
      const active = a.id === activeId;
      const dead = a.hp <= 0;
      if (active) put(ui.rect(cardX - 6, y + 2, 3, 46, COLORS.bitterLime, 1, DEPTH + 2));
      const hpBarW = 236;
      const mpBarX = cardX + hpBarW + 14;
      const mpBarW = cardW - hpBarW - 14;
      put(ui.text(cardX, y, this.name(a), {
        weight: '700', size: TYPE.body - 0.5,
        color: dead ? COLORS.danger : active ? COLORS.bitterLime : COLORS.paper,
        depth: DEPTH + 2, maxWidth: 82,
      }));
      const icons = dead ? [] : collectActorStatuses(a);
      if (icons.length) {
        renderStatusIcons(ui, cardX + 86, y + 1, icons, { depth: DEPTH + 2, maxIcons: 5, showTurns: false, step: 15 }).forEach(o => put(o));
      }
      put(ui.text(cardX + hpBarW, y + 1, `HP ${a.hp}/${a.stats.HP}`, {
        size: TYPE.small, originX: 1, weight: '600',
        color: dead ? COLORS.danger : a.hp / a.stats.HP < 0.3 ? COLORS.danger : COLORS.paper, depth: DEPTH + 2,
      }));
      put(ui.text(cardX + cardW, y + 1, `MP ${a.mp}/${a.stats.MP}`, {
        size: TYPE.small, originX: 1, weight: '600', color: COLORS.mp, depth: DEPTH + 2,
      }));

      bar(ui, cardX, y + 20, hpBarW, 5, a.hp / Math.max(1, a.stats.HP), a.hp / Math.max(1, a.stats.HP) < 0.3 ? COLORS.danger : COLORS.bitterLime, DEPTH + 2).forEach(o => put(o));
      bar(ui, mpBarX, y + 20, mpBarW, 5, a.mp / Math.max(1, a.stats.MP), COLORS.mp, DEPTH + 2).forEach(o => put(o));

      // Gauge Gema Takdir
      const g = Math.max(0, Math.min(GEMA.max, a.gema ?? 0));
      const gFull = g >= GEMA.max;
      put(ui.text(cardX, y + 31, 'Gema', { size: TYPE.tiny, color: gFull ? COLORS.goldBright : COLORS.paperDim, depth: DEPTH + 2 }));
      put(ui.rect(cardX + 37, y + 35, cardW - 90, 6, COLORS.plumLine, 0.55, DEPTH + 2));
      bar(ui, cardX + 38, y + 36, cardW - 92, 4, g / GEMA.max, gFull ? COLORS.bitterLime : COLORS.goldMuted, DEPTH + 2).forEach(o => put(o));
      put(ui.text(cardX + cardW, y + 31, gFull ? 'SIAP ✦' : `${Math.round(g)}%`, {
        size: TYPE.tiny, originX: 1, weight: gFull ? '700' : '400',
        color: gFull ? COLORS.bitterLime : COLORS.paperDim, depth: DEPTH + 2,
      }));

      if (i === 0 && players.length > 1) {
        put(ui.rule(cardX, RIGHT_WIN.y + 62, cardW, COLORS.plumLine, 0.75, DEPTH + 2));
      }
    });
  }

  show(engine: BattleEngine, mode: 'main' | 'skill' | 'item' = 'main'): void {
    this.mode = mode;
    this.sourceMode = mode;
    this.onTarget(null);
    this.refresh(engine);
    const state = engine.snapshot();
    const count = state.items.potion ?? 0;
    const skills = engine.current.skills ?? [];
    const mainItems = this.mainChoices(engine);
    const aegisUp = mainItems.some(m => m.id === 'velthia_aegis');

    const describe = (item: MenuItem): void => {
      const descriptions: Record<string, string> = {
        attack: `Tebasan ke ${this.enemyName}.`,
        skill: 'Gunakan jurus dengan MP.',
        item: 'Gunakan Item pemulih bila HP berkurang.',
        defend: 'Kurangi kerusakan separuh hingga giliran berikutnya.',
        run: 'Mencoba meninggalkan pertarungan.',
        potion: 'Pulihkan hingga 36 HP satu anggota.',
        back: 'Kembali ke perintah.',
        ...Object.fromEntries(Object.entries(SKILL_UI).map(([id, v]) => [id, v.desc])),
        gema_takdir: GEMA_UI[engine.current.id]?.desc ?? '',
      };
      this.say(item.disabledHint ?? descriptions[item.id] ?? '');
    };

    if (mode === 'main') {
      this.makeMenu(LEFT_WIN, mainItems, item => {
        this.leftParentId = item.id;
        if (item.id === 'skill' || item.id === 'item') { this.show(engine, item.id); return; }
        this.chooseTarget(engine, item.id as Command, 'main');
      }, describe, aegisUp ? 'velthia_aegis' : undefined, { rowHeight: 18, maxRows: 6, size: TYPE.small });
      return;
    }

    // Saat sub-daftar aktif di jendela tengah, jendela kiri tetap menampilkan pilihan induk redup.
    this.leftPreview = new MenuList(this.scene, {
      ui: this.ui, x: LEFT_WIN.x + 8, y: LEFT_WIN.y + 9, width: LEFT_WIN.w - 16, rowHeight: 18, maxRows: 6,
      depth: DEPTH + 2, size: TYPE.small, cursor: 'arrow', dimmed: true, trackFocus: false,
      items: mainItems, initialId: mode, onConfirm: () => undefined,
    });

    const choices: { id: string; label: string; command?: Command; right?: string }[] = mode === 'skill'
      ? [...skills.filter(id => id in SKILL_UI).map(id => ({
        id, label: SKILL_UI[id]!.label, command: id as Command,
        right: id === 'velthia_aegis' ? 'Siap' : `${SKILL_UI[id]!.mp} MP`,
      })), { id: 'back', label: 'Kembali' }]
      : [{ id: 'potion', label: 'Potion', command: 'potion', right: `×${count}` }, { id: 'back', label: 'Kembali' }];

    const reason = (command: Command): string | null => {
      const kind = targetKind(command, engine.current.id);
      if (this.duo && kind === 'ally') {
        const allies = state.actors.filter(a => a.side === 'player' && (a.hp > 0 || (command === 'potion' && state.revivePotion)));
        if (allies.some(a => engine.unavailable(command, a.id) === null)) return null;
      }
      return engine.unavailable(command);
    };
    const items = choices.map(c => ({
      ...c,
      disabled: !!(c.command && reason(c.command)),
      disabledHint: c.command ? reason(c.command) ?? undefined : undefined,
    }));

    this.makeMenu(MID_WIN, items, item => {
      if (item.id === 'back') { this.show(engine); return; }
      this.chooseTarget(engine, item.id as Command, mode);
    }, describe, undefined, { rowHeight: 20, maxRows: 5, size: TYPE.small + 0.5 });
    describe(this.menu!.focusedItem);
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
    this.mode = 'busy';
    this.menu?.destroy();
    this.menu = undefined;
    this.onTarget(null);
    if (this.engineRef) this.refresh(this.engineRef);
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
    this.setOneLine('');
    if (outcome !== 'defeat') {
      const w = 440, x = (ui.dw - w) / 2, y = 58;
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
        battleFrame(ui, x, y, w, h, { depth: DEPTH + 3, active: true }),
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
    const w = 380, x = (ui.dw - w) / 2, y = 78;
    const menuRows = extra.phaseRetry ? 3 : 2;
    const h = 118 + 38 * menuRows + 16;
    this.result_ = [
      battleFrame(ui, x, y, w, h, { depth: DEPTH + 3, accent: COLORS.danger }),
      ui.text(ui.dw / 2, y + 26, 'KALAH', { family: 'display', weight: '700', size: TYPE.display - 2, originX: 0.5, color: COLORS.danger, depth: DEPTH + 4 }),
      ui.text(ui.dw / 2, y + 64, 'Coba lagi dari sebelum pertarungan.', { size: TYPE.body, originX: 0.5, color: COLORS.paperDim, depth: DEPTH + 4 }),
      ...ui.motif(ui.dw / 2, y + 96, 120, 10, DEPTH + 4),
    ];
    this.hint(extra.hint ?? 'Item dan MP kembali ke checkpoint.');
    this.menu = new MenuList(this.scene, {
      ui, x: ui.dw / 2, y: y + h - 86, width: 240, rowHeight: 38, align: 'center', depth: DEPTH + 5, size: TYPE.body + 1, cursor: 'arrow',
      items: [...(extra.phaseRetry ? [{ id: 'retry_phase', label: 'Ulang dari fase meteor' }] : []), { id: 'retry', label: 'Coba Lagi' }, { id: 'title', label: 'Ke Judul' }],
      onConfirm: item => this.onAction(item.id as 'continue' | 'retry' | 'retry_phase' | 'title'),
    });
  }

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
    if (kind === 'allies' || kind === 'self') { this.onAction(command); return; }
    const ally = kind !== 'enemy';
    const snap = engine.snapshot();
    const candidates = snap.actors.filter(a => a.side === (ally ? 'player' : 'enemy') && (a.hp > 0 || (command === 'potion' && !!snap.revivePotion)) && (kind !== 'yaric' || a.id === 'C01'));
    if (candidates.length === 1) { this.onAction(command, candidates[0]!.id); return; }

    this.mode = 'target';
    this.sourceMode = sourceMode;
    this.refresh(engine);
    this.leftPreview = new MenuList(this.scene, {
      ui: this.ui, x: LEFT_WIN.x + 8, y: LEFT_WIN.y + 9, width: LEFT_WIN.w - 16, rowHeight: 18, maxRows: 6,
      depth: DEPTH + 2, size: TYPE.small, cursor: 'arrow', dimmed: true, trackFocus: false,
      items: this.mainChoices(engine), initialId: sourceMode === 'main' ? this.leftParentId : sourceMode, onConfirm: () => undefined,
    });

    const items: MenuItem[] = candidates.map(a => ({
      id: a.id,
      label: this.name(a),
      right: `${a.hp}/${a.stats.HP}`,
      tone: a.side === 'player' ? COLORS.jade : COLORS.rose,
      disabled: !!engine.unavailable(command, a.id),
      disabledHint: engine.unavailable(command, a.id) ?? undefined,
    }));
    const describeTarget = (a: BattleActor): string => {
      const st = describeActorStatuses(a);
      return `Target ${this.name(a)}: HP ${a.hp}/${a.stats.HP}${st ? ` · ${st}` : ''}.`;
    };
    this.makeMenu(MID_WIN, items, item => this.onAction(command, item.id), item => {
      const a = candidates.find(x => x.id === item.id)!;
      this.say(item.disabledHint ?? describeTarget(a));
      this.onTarget(item.id);
    }, undefined, { rowHeight: 22, maxRows: 5, size: TYPE.small + 0.5 });
    // Ikon status + sisa giliran per kandidat target di jendela tengah (di antara nama dan HP).
    candidates.forEach((a, idx) => {
      const icons = collectActorStatuses(a);
      if (!icons.length) return;
      renderStatusIcons(this.ui, MID_WIN.x + 158, MID_WIN.y + 12 + idx * 22, icons, {
        depth: DEPTH + 5, maxIcons: 5, showTurns: true, step: 18,
      }).forEach(o => this.dynamic.push(o));
    });
    this.onTarget(this.menu!.focusedItem.id);
    const first = candidates[0]!;
    this.say(describeTarget(first));
    this.hint('Enter pilih target · Esc kembali');
  }

  private makeMenu(
    win: { x: number; y: number; w: number; h: number },
    items: MenuItem[],
    confirm: (item: MenuItem) => void,
    focus?: (item: MenuItem) => void,
    initialId?: string,
    opts: { rowHeight?: number; maxRows?: number; size?: number } = {},
  ): void {
    this.menu?.destroy();
    this.menu = new MenuList(this.scene, {
      ui: this.ui,
      ...(initialId ? { initialId } : {}),
      x: win.x + 8,
      y: win.y + 9,
      width: win.w - 16,
      rowHeight: opts.rowHeight ?? 18,
      maxRows: opts.maxRows ?? 6,
      depth: DEPTH + 2,
      size: opts.size ?? TYPE.small,
      cursor: 'arrow',
      items,
      onConfirm: confirm,
      onFocusChange: focus,
      onDisabledConfirm: item => this.say(item.disabledHint ?? ''),
    });
  }

  /** Selesai satu aksi pemain pertama: petunjuk kontrol tidak diulang. */
  clearControlHint(): void { if (this.hintText.startsWith('↑')) this.hint(''); }
}
