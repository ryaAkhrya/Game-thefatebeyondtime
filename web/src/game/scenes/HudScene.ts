import Phaser from 'phaser';
import { COLORS } from '../config/palette';
import { SCENE_KEYS } from '../data/ids';
import type { DialogueScript } from '../dialogue/types';
import { claimHint } from '../systems/Hints';
import { getServices, type Services } from '../systems/Services';
import { DialogueBox } from '../../ui/components/DialogueBox';
import { TYPE, Ui, bindRelayout } from '../../ui/kit/ui';
import { uiSfx } from '../../ui/kit/sfx';
import { AREA_LABEL } from '../../ui/labels';
import type { AreaId, ChapterId } from '../data/ids';


/**
 * HUD di atas dunia: kotak dialog, petunjuk interaksi kontekstual, toast. TIDAK ada banner tujuan permanen
 * (prinsip "show, don't over-instruct"): tujuan dibuka lewat Jurnal. Petunjuk mekanik baru tampil sekali saja.
 */
export class HudScene extends Phaser.Scene {
  ready = false;
  dialogue!: DialogueBox;
  private ui!: Ui;
  private services!: Services;
  private promptBox?: Phaser.GameObjects.Container;
  private promptHalf = 40;
  private toastObjs: Phaser.GameObjects.GameObject[] = [];
  private toastTimer?: Phaser.Time.TimerEvent;
  private areaObjs: Phaser.GameObjects.GameObject[] = [];
  private areaTimer?: Phaser.Time.TimerEvent;
  private devBadge?: Phaser.GameObjects.Text;
  private promptWanted: { verb: string; x: number; y: number } | null = null;
  private promptDrawn = '';
  private promptBob?: Phaser.Tweens.Tween;
  private objective: string | null = null;
  /** Teks toast yang sedang tampil (untuk smoke test). */
  currentToast = '';
  /** Teks petunjuk interaksi yang sedang tampil (untuk smoke test). */
  currentPrompt = '';

  constructor() {
    super(SCENE_KEYS.Hud);
  }

  create(): void {
    this.services = getServices(this);
    this.ui = new Ui(this);
    this.ready = false;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => (this.ready = false));
    this.dialogue = new DialogueBox(this, this.services);
    bindRelayout(this, () => {
      this.promptBox = undefined; this.promptBob = undefined; this.toastObjs = []; this.areaObjs = []; this.devBadge = undefined; this.promptDrawn = '';
      this.dialogue.build();
      if (this.currentToast) this.drawToast(this.currentToast);
      this.syncDevBadge();
    });
    this.syncDevBadge();
    this.ready = true;
  }

  override update(_time: number, delta: number): void {
    this.dialogue.update(delta);
    this.applyPrompt();
    this.syncDevBadge();
    if (this.areaObjs.length && this.services.router.hasOverlay) {
      this.areaTimer?.remove();
      this.areaObjs.forEach(o => o.destroy());
      this.areaObjs = [];
    }
  }

  private syncDevBadge(): void {
    const on = !!this.services?.dev?.godMode;
    if (!on) {
      if (this.devBadge) { this.devBadge.destroy(); this.devBadge = undefined; }
      return;
    }
    if (!this.devBadge) {
      this.devBadge = this.ui.text(16, 14, '[DEV · GOD MODE]', { size: TYPE.tiny, weight: '700', color: COLORS.bitterLime, depth: 15 });
    }
  }

  playDialogue(script: DialogueScript): Promise<void> {
    this.promptWanted = null;
    this.applyPrompt();
    return this.dialogue.play(script);
  }

  /** Tujuan tidak lagi digambar di HUD; hanya disimpan untuk Jurnal/diagnostik. */
  setObjective(text: string | null): void {
    this.objective = text;
  }
  get objectiveText(): string | null {
    return this.objective;
  }

  /**
   * Petunjuk interaksi kecil di atas objek yang dapat diperiksa. `at` = piksel kanvas titik di atas objek;
   * null menyembunyikan.
   */
  showPrompt(verb: string | null, at?: { x: number; y: number }): void {
    this.promptWanted = verb ? { verb, x: at?.x ?? this.ui.layout.pixelWidth / 2, y: at?.y ?? this.ui.layout.pixelHeight * 0.8 } : null;
  }

  /** Petunjuk sekali-tampil untuk mekanik yang baru relevan. Mengembalikan true bila baru ditampilkan. */
  hintOnce(id: string, text: string, ms = 4200): boolean {
    if (!claimHint(this.services.storage, id)) return false;
    this.toast(text, ms);
    return true;
  }

  toast(text: string, ms = 3200, icon?: 'journal'): void {
    this.toastTimer?.remove();
    this.currentToast = text;
    this.drawToast(text, icon);
    this.toastTimer = this.time.delayedCall(ms, () => {
      this.currentToast = '';
      this.toastObjs.forEach(o => o.destroy());
      this.toastObjs = [];
    });
  }

  /** G6: notifikasi saat entri Jurnal baru terbuka. */
  showJournalToast(): void {
    uiSfx(this, 'SFX_UI_SELECT_ITEM');
    this.toast('Jurnal diperbarui', 2800, 'journal');
  }

  /** F1: banner nama area di kanan bawah saat memasuki area baru (±2.5 detik). */
  showAreaBanner(area: AreaId, chapter: ChapterId): void {
    const label = AREA_LABEL[area];
    if (!label) return;
    this.areaTimer?.remove();
    this.areaObjs.forEach(o => o.destroy());
    this.areaObjs = [];
    const ui = this.ui;
    const bx = ui.dw - 32;
    const by = ui.dh - 34;
    const title = ui.text(bx - 16, by - 28, label, { family: 'display', weight: '700', size: TYPE.heading + 3, originX: 1, originY: 0.5, color: COLORS.paper, depth: 9 });
    const sub = ui.text(bx - 16, by - 8, `Bab ${chapter}`, { size: TYPE.tiny, originX: 1, originY: 0.5, color: COLORS.bitterLime, depth: 9 });
    const w = Math.max(title.width, sub.width) / ui.s + 42;
    const h = 52;
    const panel = ui.panel(bx - w, by - h + 6, w, h, { fill: COLORS.night, alpha: 0.88, line: COLORS.plumLine, depth: 8 });
    const accent = ui.rect(bx - 3, by - h + 6, 3, h, COLORS.bitterLime, 1, 9);
    const objs = [...panel, accent, title, sub];
    this.areaObjs = objs;
    objs.forEach(o => (o as unknown as Phaser.GameObjects.Components.Alpha).setAlpha?.(0));
    this.tweens.add({ targets: objs, alpha: 1, duration: 280, ease: 'Sine.easeOut' });
    this.areaTimer = this.time.delayedCall(2200, () => {
      this.tweens.add({
        targets: objs,
        alpha: 0,
        duration: 420,
        ease: 'Sine.easeIn',
        onComplete: () => { objs.forEach(o => o.destroy()); if (this.areaObjs === objs) this.areaObjs = []; },
      });
    });
  }

  /**
   * R2d: plakat nama boss di tengah layar (nama besar + julukan), muncul-tahan-hilang. Selesai = promise resolve.
   * `holdMs` 0 bila teks instan dipakai QA tidak relevan; plakat tetap tampil agar pemain sempat membaca.
   */
  showNameplate(title: string, subtitle: string, holdMs = 1500): Promise<void> {
    const ui = this.ui;
    const cy = ui.dh * 0.2;
    const name = ui.text(ui.dw / 2, cy - 10, title.toUpperCase(), { family: 'display', weight: '700', size: TYPE.display, originX: 0.5, originY: 0.5, color: COLORS.paper, depth: 14 });
    const sub = ui.text(ui.dw / 2, cy + 22, subtitle, { size: TYPE.body, originX: 0.5, originY: 0.5, color: COLORS.bitterLime, depth: 14 });
    const w = Math.max(name.width, sub.width) / ui.s + 120;
    const band = ui.rect(ui.dw / 2 - w / 2, cy - 38, w, 80, COLORS.night, 0.82, 13);
    const lineTop = ui.rect(ui.dw / 2 - w / 2, cy - 38, w, 1, COLORS.bitterLime, 0.7, 14);
    const lineBot = ui.rect(ui.dw / 2 - w / 2, cy + 41, w, 1, COLORS.bitterLime, 0.7, 14);
    const objs = [band, lineTop, lineBot, name, sub];
    this.nameplateLog.push(`${title}|${subtitle}`);
    objs.forEach(o => (o as unknown as Phaser.GameObjects.Components.Alpha).setAlpha(0));
    name.setX(name.x - ui.u(14));
    return new Promise(resolve => {
      this.tweens.add({ targets: objs, alpha: 1, duration: 320, ease: 'Sine.easeOut' });
      this.tweens.add({ targets: name, x: name.x + ui.u(14), duration: 520, ease: 'Quad.easeOut' });
      this.time.delayedCall(320 + holdMs, () => {
        this.tweens.add({ targets: objs, alpha: 0, duration: 360, ease: 'Sine.easeIn', onComplete: () => { objs.forEach(o => o.destroy()); resolve(); } });
      });
    });
  }
  /**
   * R3 (F11): panel istirahat. Angka HP/MP tiap anggota naik bertahap dari sebelum ke sesudah selama `ms`.
   * Selesai = promise resolve (panel memudar).
   */
  showRestMeter(rows: { name: string; hp: [number, number, number]; mp: [number, number, number] }[], ms = 1200): Promise<void> {
    const ui = this.ui;
    const w = 360, rowH = 46, h = 36 + rows.length * rowH;
    const x = (ui.dw - w) / 2, y = ui.dh * 0.13; // R5b: di atas, agar party yang duduk di tengah layar tetap terlihat
    const objs: Phaser.GameObjects.GameObject[] = [...ui.panel(x, y, w, h, { fill: COLORS.night, alpha: 0.92, line: COLORS.plumLine, depth: 14 })];
    objs.push(ui.text(x + 18, y + 10, 'Beristirahat…', { size: TYPE.small, color: COLORS.bitterLime, depth: 15 }));
    const live: { hpT: Phaser.GameObjects.Text; mpT: Phaser.GameObjects.Text; hpB: Phaser.GameObjects.Rectangle; mpB: Phaser.GameObjects.Rectangle; r: (typeof rows)[number] }[] = [];
    rows.forEach((r, i) => {
      const ry = y + 34 + i * rowH;
      objs.push(ui.text(x + 18, ry, r.name, { size: TYPE.body, weight: '600', depth: 15 }));
      const bx = x + 120, bw = 150;
      objs.push(ui.rect(bx, ry + 4, bw, 6, COLORS.ink, 1, 15), ui.rect(bx, ry + 20, bw, 6, COLORS.ink, 1, 15));
      const hpB = ui.rect(bx, ry + 4, 1, 6, COLORS.bitterLime, 1, 16).setOrigin(0, 0);
      const mpB = ui.rect(bx, ry + 20, 1, 6, COLORS.mp, 1, 16).setOrigin(0, 0);
      const hpT = ui.text(bx + bw + 10, ry - 2, '', { size: TYPE.tiny, depth: 15 });
      const mpT = ui.text(bx + bw + 10, ry + 14, '', { size: TYPE.tiny, color: COLORS.mp, depth: 15 });
      objs.push(hpB, mpB, hpT, mpT); live.push({ hpT, mpT, hpB, mpB, r });
    });
    this.restLog.push(rows.map(r => `${r.name}:${r.hp[0]}->${r.hp[1]}`).join(','));
    const paint = (k: number): void => {
      for (const l of live) {
        const hp = Math.round(l.r.hp[0] + (l.r.hp[1] - l.r.hp[0]) * k), mp = Math.round(l.r.mp[0] + (l.r.mp[1] - l.r.mp[0]) * k);
        l.hpT.setText(`HP ${hp}/${l.r.hp[2]}`); l.mpT.setText(`MP ${mp}/${l.r.mp[2]}`);
        l.hpB.setDisplaySize(Math.max(1, ui.u(150 * hp / Math.max(1, l.r.hp[2]))), l.hpB.displayHeight);
        l.mpB.setDisplaySize(Math.max(1, ui.u(150 * mp / Math.max(1, l.r.mp[2]))), l.mpB.displayHeight);
      }
    };
    paint(0);
    objs.forEach(o => (o as unknown as Phaser.GameObjects.Components.Alpha).setAlpha(0));
    return new Promise(resolve => {
      this.tweens.add({ targets: objs, alpha: 1, duration: 220 });
      const t = { k: 0 };
      this.tweens.add({ targets: t, k: 1, delay: 260, duration: ms, ease: 'Sine.easeInOut', onUpdate: () => paint(t.k),
        onComplete: () => { uiSfx(this, 'SFX_HEAL'); this.time.delayedCall(420, () => this.tweens.add({ targets: objs, alpha: 0, duration: 260, onComplete: () => { objs.forEach(o => o.destroy()); resolve(); } })); } });
    });
  }
  /** QA: istirahat beranimasi yang pernah tampil. */
  readonly restLog: string[] = [];
  /** QA: plakat nama yang pernah tampil. */
  readonly nameplateLog: string[] = [];

  private drawToast(text: string, icon?: 'journal'): void {
    const ui = this.ui;
    this.toastObjs.forEach(o => o.destroy());
    const iconW = icon === 'journal' ? 20 : 0;
    const t = ui.text(ui.dw / 2 + iconW / 2, 36, text, { size: TYPE.body, originX: 0.5, originY: 0.5, depth: 12, width: 560, align: 'center', color: COLORS.paper });
    const w = t.width / ui.s + 36 + iconW;
    const h = t.height / ui.s + 14;
    const x = (ui.dw - w) / 2;
    const y = 36 - h / 2;
    const panel = ui.panel(x, y, w, h, { fill: COLORS.night, alpha: 0.9, line: COLORS.plumLine, depth: 11 });
    const accent = ui.rect(x, y, 3, h, COLORS.bitterLime, 1, 12);
    const extras: Phaser.GameObjects.GameObject[] = [];
    if (icon === 'journal') {
      const ix = x + 16;
      const iy = 36 - 6;
      extras.push(
        ui.rect(ix, iy, 11, 13, COLORS.bitterLime, 1, 12),
        ui.rect(ix + 2, iy + 2, 7, 2, COLORS.ink, 1, 13),
        ui.rect(ix + 2, iy + 6, 7, 1, COLORS.ink, 1, 13),
        ui.rect(ix + 2, iy + 9, 5, 1, COLORS.ink, 1, 13),
      );
    }
    this.toastObjs = [...panel, accent, ...extras, t];
  }

  private applyPrompt(): void {
    const want = this.dialogue?.active ? null : this.promptWanted;
    const sig = want ? want.verb : '';
    if (sig !== this.promptDrawn) {
      this.promptDrawn = sig;
      this.promptBob?.stop();
      this.promptBob = undefined;
      this.promptBox?.destroy();
      this.promptBox = undefined;
      this.currentPrompt = want?.verb ?? '';
      if (want) {
        // A1: tampilkan kotak tombol "E" saja, melayang dan berdenyut halus di atas objek.
        const ui = this.ui;
        const size = 24;
        const x = -size / 2;
        const y = -size;
        const panel = ui.panel(x, y, size, size, { fill: COLORS.night, alpha: 0.92, line: COLORS.bitterLime });
        const key = ui.rect(x + 3, y + 3, size - 6, size - 6, COLORS.bitterLime, 1);
        const keyLabel = ui.text(0, y + size / 2, 'E', { size: TYPE.small, weight: '700', color: COLORS.ink, originX: 0.5, originY: 0.5 });
        const inner = this.add.container(0, 0, [...panel, key, keyLabel]);
        this.promptBob = this.tweens.add({ targets: inner, y: ui.u(-4), scaleX: 1.06, scaleY: 1.06, duration: 540, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.promptBox = this.add.container(0, 0, [inner]).setDepth(10);
        this.promptHalf = size / 2;
        this.hintOnce('interact', 'Enter atau Spasi juga dapat dipakai untuk memeriksa.');
      }
    }
    if (this.promptBox && want) {
      const ui = this.ui;
      const cx = Phaser.Math.Clamp(want.x / ui.s, this.promptHalf + 8, ui.dw - this.promptHalf - 8);
      const cy = Phaser.Math.Clamp(want.y / ui.s, 34, ui.dh - 150);
      this.promptBox.setPosition(ui.u(cx), ui.u(cy));
    }
  }
}

/** Dipakai WorldScene/QA: apakah HUD sedang memperlihatkan toast. */
export type HudView = Pick<HudScene, 'toast' | 'showPrompt' | 'setObjective' | 'playDialogue' | 'hintOnce'>;
