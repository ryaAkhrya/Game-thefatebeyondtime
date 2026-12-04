import { outfitKey } from '../../game/rpg/outfits';
import Phaser from 'phaser';
import { COLORS, css } from '../../game/config/palette';
import type { IntentEvent } from '../../game/core/InputManager';
import { nextYaricNewMoveLine } from '../../game/dialogue/r2bLines';
import { resolvePendingMove, type RpgResult } from '../../game/rpg/actions';
import { isPartyId, PLAYER_MOVES, type MoveInfo } from '../../game/rpg/moves';
import { moveBlurb, moveMeta } from '../../game/rpg/newMoveQueue';
import type { GameStateData } from '../../game/systems/GameState';
import { partyName } from '../labels';
import { TYPE, type Ui } from '../kit/ui';
import { MenuList, type MenuItem } from './MenuList';
import { battleFrame } from './frame';

/**
 * R2b Poin 5 — layar "Jurus Baru" pasca-battle (§8.2) + momen "kok bisa?" C01 (§4.1).
 * Semua objek berdepth >= 40: di atas panel battle (26..), popup (35) dan cut-in Gema (24..25); dirender kamera UI.
 */
const DECLINE_ID = '__decline__';
const DEPTH = 40;

export { collectPendingMoves, moveBlurb, moveMeta, targetLabel, type PendingMoveEntry } from '../../game/rpg/newMoveQueue';

const PORTRAIT: Record<string, readonly string[]> = {
  C01: ['C01_CONFUSED', 'C01_SURPRISED', 'C01_NEUTRAL'],
  C03: ['C03_CURIOUS', 'C03_NEUTRAL'],
  C02: ['C02_NEUTRAL'],
};

/**
 * Potret dipotong ke kotak persegi (kepala + bahu) dalam satuan desain. Mengembalikan objek yang dibuat.
 * Skala dibulatkan ke kelipatan 1/4 piksel sumber agar resampling konsisten; bingkai emas tipis + alas plum.
 */
function portraitThumb(scene: Phaser.Scene, ui: Ui, charId: string, x: number, y: number, size: number, depth: number): Phaser.GameObjects.GameObject[] {
  const key = (PORTRAIT[charId] ?? []).map(k => charId === 'C01' ? outfitKey(k) : k).find(k => scene.textures.exists(k));
  const out: Phaser.GameObjects.GameObject[] = [
    ui.rect(x - 1, y - 1, size + 2, size + 2, COLORS.goldMuted, 0.9, depth),
    ui.rect(x, y, size, size, COLORS.plumDark, 1, depth),
  ];
  if (!key) return out;
  const src = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  const box = ui.u(size);
  const scale = Math.ceil((box / src.width) * 4) / 4;
  const visW = Math.min(src.width, Math.floor(box / scale));
  const visH = Math.min(src.height, Math.floor(box / scale));
  const img = scene.add.image(ui.u(x) + box / 2, ui.u(y), key).setOrigin(0.5, 0).setScale(scale).setDepth(depth);
  img.setCrop(Math.round((src.width - visW) / 2), 0, visW, visH);
  out.push(img);
  return out;
}

export interface NewMoveModalHandle {
  relayout: (ui: Ui) => void;
  destroy: () => void;
}

export interface KokBisaOpts {
  sprite?: Phaser.GameObjects.Sprite;
  getHeadUi: () => { x: number; topY: number } | null;
  known: boolean;
  reducedFlashes: boolean;
  playSfx: (id: string) => void;
  setInput: (fn: ((ev: IntentEvent) => void) | null) => void;
}

/** Waktu momen "kok bisa?" (ms). Diekspor untuk test/QA. */
export const KOK_BISA_TIMING = { glow: 640, bubbleAt: 120, lineAt: 680, confirmAt: 860, autoAt: 680 + 1800 } as const;

/**
 * Cutscene mini "kok bisa?" C01 (§4.1): badan bersinar (~640 ms) + gelembung "?!" + satu baris bingung (DRAFT_IMPL),
 * lalu menunggu Enter (atau otomatis ±1.8 detik). Kotak dialog di bawah panggung agar sinar di badan tetap terlihat.
 */
export function playYaricKokBisa(
  scene: Phaser.Scene,
  initialUi: Ui,
  opts: KokBisaOpts,
): { promise: Promise<void>; handle: NewMoveModalHandle } {
  let curUi = initialUi;
  let objs: Phaser.GameObjects.GameObject[] = [];
  let glow: Phaser.GameObjects.Sprite | undefined;
  let finished = false;
  let bubbleShown = false;
  let lineShown = false;
  const kokBisa = nextYaricNewMoveLine(); // R4: varian bergilir, dipilih sekali per momen
  let canConfirm = false;
  let resolvePromise!: () => void;
  const promise = new Promise<void>(res => { resolvePromise = res; });
  const timers: Phaser.Time.TimerEvent[] = [];
  /* Objek panggung (depth < 20): halo + partikel piksel; ikut zoom bulat kamera panggung. */
  const stageFx: Phaser.GameObjects.GameObject[] = [];

  const clearUi = (): void => {
    for (const o of objs) { scene.tweens.killTweensOf(o); if (o.scene) o.destroy(); }
    objs = [];
  };
  const dropGlow = (): void => {
    if (!glow) return;
    scene.tweens.killTweensOf(glow);
    if (glow.scene) glow.destroy();
    glow = undefined;
  };
  const cleanup = (): void => {
    if (finished) return;
    finished = true;
    opts.setInput(null);
    timers.forEach(t => t.remove(false));
    dropGlow();
    for (const o of stageFx) { scene.tweens.killTweensOf(o); if (o.scene) o.destroy(); }
    stageFx.length = 0;
    clearUi();
    resolvePromise();
  };

  const build = (ui: Ui, animate: 'bubble' | 'line' | null): void => {
    curUi = ui;
    clearUi();
    const put = <T extends Phaser.GameObjects.GameObject>(o: T): T => { objs.push(o); return o; };
    /* Redupkan panel battle (sudah tidak relevan setelah menang); panggung tetap terang agar sinar terlihat. */
    put(ui.gradient(0, 340, ui.dw, ui.dh - 340, [[0, 'rgba(12,8,18,0)'], [0.3, 'rgba(12,8,18,0.82)'], [1, 'rgba(10,7,14,0.94)']], DEPTH));

    if (bubbleShown) {
      const head = opts.getHeadUi() ?? { x: ui.dw * 0.72, topY: 220 };
      const bw = 40, bh = 30;
      const bx = Math.round(Math.max(12, Math.min(ui.dw - bw - 12, head.x - bw / 2)));
      const by = Math.round(Math.max(56, head.topY - bh - 12));
      const bubble = scene.add.container(0, 0).setDepth(DEPTH + 1);
      bubble.add(battleFrame(ui, bx, by, bw, bh, { depth: DEPTH + 1, compact: true, active: true }));
      /* Ekor gelembung: segitiga kecil emas menunjuk ke kepala. */
      const tail = scene.add.triangle(0, 0, ui.u(bx + bw / 2 - 5), ui.u(by + bh - 2), ui.u(bx + bw / 2 + 5), ui.u(by + bh - 2), ui.u(bx + bw / 2), ui.u(by + bh + 6), COLORS.goldBright).setOrigin(0, 0);
      bubble.add(tail);
      bubble.add(ui.text(bx + bw / 2, by + bh / 2 + 0.5, '?!', {
        family: 'display', weight: '700', size: TYPE.heading + 3, color: COLORS.goldBright, originX: 0.5, originY: 0.5,
      }).setStroke(css(COLORS.night), Math.max(2, ui.u(2))));
      put(bubble);
      if (animate === 'bubble') {
        const pivotX = ui.u(bx + bw / 2), pivotY = ui.u(by + bh + 6);
        if (opts.reducedFlashes) {
          bubble.setAlpha(0);
          scene.tweens.add({ targets: bubble, alpha: 1, duration: 160 });
        } else {
          /* Pop dari ujung ekor: skala 0.4 -> 1 dengan pivot di ekor. */
          const s0 = 0.4;
          bubble.setScale(s0).setPosition(pivotX * (1 - s0), pivotY * (1 - s0));
          const st = { s: s0 };
          scene.tweens.add({
            targets: st, s: 1, duration: 220, ease: 'Back.easeOut',
            onUpdate: () => { if (bubble.scene) bubble.setScale(st.s).setPosition(pivotX * (1 - st.s), pivotY * (1 - st.s)); },
          });
        }
      }
    }

    if (!lineShown) return;
    const boxX = 150, boxY = 388, boxW = 660, boxH = 98, d = DEPTH + 2;
    const lineObjs: Phaser.GameObjects.GameObject[] = [
      battleFrame(ui, boxX, boxY, boxW, boxH, { depth: DEPTH + 1, active: true }),
      ...portraitThumb(scene, ui, 'C01', boxX + 14, boxY + 14, 70, d),
    ];
    const tx = boxX + 100;
    lineObjs.push(
      ui.text(tx, boxY + 14, partyName('C01', opts.known), { family: 'display', weight: '700', size: TYPE.heading, color: COLORS.goldBright, depth: d }),
      ui.text(tx, boxY + 40, kokBisa.text, { size: TYPE.dialogue, color: COLORS.paper, width: boxX + boxW - 20 - tx, leading: 2, depth: d }),
      ui.text(boxX + boxW - 16, boxY + boxH - 10, 'Enter ▶', { size: TYPE.small, color: COLORS.paperDim, originX: 1, originY: 1, depth: d }),
    );
    lineObjs.forEach(put);
    if (animate === 'line') {
      for (const o of lineObjs) (o as unknown as Phaser.GameObjects.Components.Alpha).setAlpha(0);
      scene.tweens.add({ targets: lineObjs, alpha: 1, duration: 180, ease: 'Quad.easeOut' });
    }
  };

  /* 1) Badan C01 bersinar: salinan sprite ber-blend ADD (panggung, depth < 20) dua denyut lembut. */
  const sp = opts.sprite;
  if (sp && sp.visible) {
    glow = scene.add.sprite(sp.x, sp.y, sp.texture.key, sp.frame.name)
      .setOrigin(sp.originX, sp.originY).setFlipX(sp.flipX).setScale(sp.scaleX, sp.scaleY)
      .setDepth(Math.min(19, sp.depth + 0.5)).setTint(opts.reducedFlashes ? COLORS.paper : COLORS.goldBright).setAlpha(0)
      .setBlendMode(Phaser.BlendModes.ADD);
    const g = glow;
    scene.tweens.add({
      targets: g, alpha: opts.reducedFlashes ? 0.35 : 0.8, duration: KOK_BISA_TIMING.glow / 4,
      yoyo: true, repeat: opts.reducedFlashes ? 0 : 1, ease: 'Sine.easeInOut',
      onComplete: () => {
        if (!g.scene || finished) return;
        /* Sisa aura samar selama baris bingung tampil (tanpa kedip cepat). */
        g.setAlpha(0.26);
        if (!opts.reducedFlashes) scene.tweens.add({ targets: g, alpha: 0.42, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        else g.setAlpha(0.24);
      },
    });
  }

  /* Halo hangat di belakang badan + partikel piksel emas yang naik pelan (tanpa kedip cepat). */
  if (sp && sp.visible) {
    const b = sp.getBounds();
    const HALO = 'r2b-kokbisa-halo';
    if (!scene.textures.exists(HALO)) {
      const tex = scene.textures.createCanvas(HALO, 64, 64)!;
      const ctx = tex.getContext();
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.62)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
      tex.refresh();
    }
    const bodyH = Math.max(24, sp.y - b.top);
    const halo = scene.add.image(sp.x, sp.y - bodyH * 0.45, HALO)
      .setDisplaySize(bodyH * 1.7, bodyH * 1.6).setTint(COLORS.goldBright)
      .setDepth(Math.max(1, sp.depth - 0.5)).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
    stageFx.push(halo);
    scene.tweens.add({
      targets: halo, alpha: opts.reducedFlashes ? 0.45 : 0.75, duration: 220, ease: 'Sine.easeOut',
      onComplete: () => {
        if (halo.scene && !finished && !opts.reducedFlashes) scene.tweens.add({ targets: halo, alpha: 0.5, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      },
    });
    let n = 0;
    const spawn = (): void => {
      if (finished) return;
      const px = Math.round(sp.x + bodyH * (((n * 37) % 60) / 100 - 0.3));
      const py = Math.round(sp.y - bodyH * (0.15 + ((n * 53) % 65) / 100));
      n++;
      const dot = scene.add.rectangle(px, py, 1, 1, n % 3 === 0 ? COLORS.goldBright : COLORS.paper, 1)
        .setOrigin(0, 0).setDepth(Math.min(19, sp.depth + 0.6)).setAlpha(0.95);
      stageFx.push(dot);
      scene.tweens.add({
        targets: dot, y: py - 14 - (n % 4) * 3, alpha: 0, duration: 900, ease: 'Sine.easeOut',
        onComplete: () => { const i = stageFx.indexOf(dot); if (i >= 0) stageFx.splice(i, 1); if (dot.scene) dot.destroy(); },
      });
    };
    timers.push(scene.time.addEvent({ delay: opts.reducedFlashes ? 220 : 90, loop: true, callback: spawn }));
    spawn();
  }

  build(curUi, null);
  timers.push(scene.time.delayedCall(KOK_BISA_TIMING.bubbleAt, () => {
    if (finished) return;
    bubbleShown = true;
    build(curUi, 'bubble');
    opts.playSfx('SFX_ECHO_MEMORY');
  }));
  timers.push(scene.time.delayedCall(KOK_BISA_TIMING.lineAt, () => {
    if (finished) return;
    lineShown = true;
    build(curUi, 'line');
    opts.playSfx('SFX_UI_DIALOGUE_ADVANCE');
  }));
  timers.push(scene.time.delayedCall(KOK_BISA_TIMING.confirmAt, () => { canConfirm = true; }));
  timers.push(scene.time.delayedCall(KOK_BISA_TIMING.autoAt, cleanup));

  opts.setInput(ev => {
    if (finished || !canConfirm || ev.intent !== 'confirm') return;
    opts.playSfx('SFX_UI_DIALOGUE_ADVANCE');
    cleanup();
  });

  return {
    promise,
    handle: {
      relayout: nextUi => { if (!finished) build(nextUi, null); },
      destroy: cleanup,
    },
  };
}

export interface NewMoveScreenOpts {
  charId: string;
  moveId: string;
  known: boolean;
  getSnapshot: () => GameStateData;
  applyRpgResult: (res: RpgResult) => void;
  playSfx: (id: string) => void;
  setInput: (fn: ((ev: IntentEvent) => void) | null) => void;
}

/** Tata letak layar Jurus Baru (satuan desain 960x540). */
const L = { w: 600, y: 40, h: 414 } as const;
const RESULT_MS = 1100;

/**
 * Layar "Jurus Baru" (§8.2): pilih 1 dari 3 jurus aktif untuk dilupakan, atau "Jangan pelajari".
 * Konfirmasi wajib; Esc tidak pernah melewati keputusan (hanya kembali dari konfirmasi).
 * Nama/MP/deskripsi jurus hanya dari PLAYER_MOVES; label C01 = '???' sebelum nama diketahui.
 */
export class NewMoveScreen implements NewMoveModalHandle {
  readonly promise: Promise<void>;
  private curUi: Ui;
  private mode: 'select' | 'confirm' | 'done' = 'select';
  private objs: Phaser.GameObjects.GameObject[] = [];
  private menu?: MenuList;
  private confirmMenu?: MenuList;
  private focusText?: Phaser.GameObjects.Text;
  private focusTitle?: Phaser.GameObjects.Text;
  private hintText?: Phaser.GameObjects.Text;
  private focusedId: string;
  private confirmFocus = 'yes';
  private forgetId: string | null = null;
  private escWarned = false;
  private resultMessage = '';
  private finished = false;
  private resolvePromise!: () => void;
  private doneTimer?: Phaser.Time.TimerEvent;
  private readonly charLabel: string;
  private readonly activeMoves: readonly string[];
  private readonly incoming?: MoveInfo;

  constructor(
    private readonly scene: Phaser.Scene,
    ui: Ui,
    private readonly opts: NewMoveScreenOpts,
  ) {
    this.curUi = ui;
    this.promise = new Promise<void>(res => { this.resolvePromise = res; });
    this.activeMoves = [...(opts.getSnapshot().rpg.characters[opts.charId]?.moves ?? [])];
    this.focusedId = this.activeMoves[0] ?? DECLINE_ID;
    this.charLabel = isPartyId(opts.charId) ? partyName(opts.charId, opts.known) : opts.charId;
    this.incoming = PLAYER_MOVES[opts.moveId];
    this.build();
    opts.setInput(ev => this.handle(ev));
  }

  /** Untuk QA/test: mode sekarang. */
  get state(): 'select' | 'confirm' | 'done' { return this.mode; }

  relayout(nextUi: Ui): void {
    if (this.finished) return;
    this.curUi = nextUi;
    this.build();
  }

  destroy(): void {
    if (this.finished) return;
    this.finished = true;
    this.doneTimer?.remove(false);
    this.opts.setInput(null);
    this.clearUi();
    this.resolvePromise();
  }

  private get incomingName(): string { return this.incoming?.name ?? this.opts.moveId; }

  private clearUi(): void {
    this.menu?.destroy(); this.menu = undefined;
    this.confirmMenu?.destroy(); this.confirmMenu = undefined;
    this.focusText = undefined; this.focusTitle = undefined; this.hintText = undefined;
    for (const o of this.objs) { this.scene.tweens.killTweensOf(o); if (o.scene) o.destroy(); }
    this.objs = [];
  }

  private handle(ev: IntentEvent): void {
    if (this.finished) return;
    if (this.mode === 'done') {
      if (ev.intent === 'confirm') this.destroy();
      return;
    }
    if (this.mode === 'confirm') {
      if (ev.intent === 'back') { this.opts.playSfx('SFX_UI_CANCEL'); this.mode = 'select'; this.build(); return; }
      this.confirmMenu?.handleIntent(ev);
      return;
    }
    if (ev.intent === 'back') {
      /* Esc TIDAK melewati keputusan: hanya beri peringatan. */
      this.opts.playSfx('SFX_UI_CANCEL');
      this.escWarned = true;
      this.hintText?.setText('Pilih jurus yang dilupakan, atau "Jangan pelajari".').setColor(css(COLORS.warn));
      return;
    }
    this.menu?.handleIntent(ev);
  }

  private build(): void {
    this.clearUi();
    const ui = this.curUi;
    const put = <T extends Phaser.GameObjects.GameObject>(o: T): T => { this.objs.push(o); return o; };
    const x = (ui.dw - L.w) / 2, y = L.y, w = L.w, h = L.h;
    const inc = this.incoming;

    put(ui.gradient(0, 0, ui.dw, ui.dh, [[0, 'rgba(12,8,18,0.82)'], [0.45, 'rgba(12,8,18,0.76)'], [0.72, 'rgba(10,7,14,0.90)'], [1, 'rgba(10,7,14,0.95)']], DEPTH));
    const D = DEPTH + 2;
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => { this.objs.push(o); (o as unknown as Phaser.GameObjects.Components.Depth).setDepth(D); return o; };
    put(battleFrame(ui, x, y, w, h, { depth: DEPTH + 1, active: this.mode === 'select' }));

    /* Judul — senada dengan struk MENANG. */
    add(ui.text(ui.dw / 2, y + 16, 'JURUS BARU', { family: 'display', weight: '700', size: TYPE.display, originX: 0.5, color: COLORS.bitterLime }));
    ui.motif(ui.dw / 2, y + 56, 150, 10).forEach(o => add(o));

    /* Kartu jurus baru: potret + "<Nama> mempelajari" + nama jurus + meta + deskripsi. */
    const cx = x + 22, cy = y + 70, cw = w - 44, ch = 100;
    add(ui.rect(cx, cy, cw, ch, COLORS.plumLift, 0.38));
    add(ui.rect(cx, cy, 2, ch, COLORS.goldBright, 0.9));
    portraitThumb(this.scene, ui, this.opts.charId, cx + 14, cy + 13, 74, D).forEach(o => this.objs.push(o));
    const tx = cx + 104, tw = cw - 104 - 16;
    add(ui.text(tx, cy + 11, `${this.charLabel} mempelajari`, { size: TYPE.small, weight: '600', color: COLORS.paperDim }));
    add(ui.text(tx, cy + 27, `✦ ${this.incomingName}`, { family: 'display', weight: '700', size: TYPE.heading + 4, color: COLORS.goldBright, maxWidth: tw - 70 }));
    add(ui.text(cx + cw - 16, cy + 31, `${inc?.mp ?? 0} MP`, { weight: '700', size: TYPE.body, color: COLORS.mp, originX: 1 }));
    add(ui.text(tx, cy + 55, moveMeta(inc, this.opts.known), { size: TYPE.tiny, weight: '600', color: COLORS.jade }));
    add(ui.text(tx, cy + 71, moveBlurb(inc), { size: TYPE.small, color: COLORS.paper, width: tw, maxWidth: tw }));

    /* Pertanyaan + daftar jurus aktif. */
    const qy = cy + ch + 14;
    add(ui.text(cx, qy, `Jurus aktif sudah ${this.activeMoves.length}. Lupakan satu?`, { size: TYPE.body, weight: '600', color: COLORS.paper }));
    const rowH = 30, listY = qy + 24;
    const items: MenuItem[] = [
      ...this.activeMoves.map(id => ({ id, label: PLAYER_MOVES[id]?.name ?? id, right: `${PLAYER_MOVES[id]?.mp ?? 0} MP` })),
      { id: DECLINE_ID, label: 'Jangan pelajari', right: '' },
    ];
    /* Garis pemisah sebelum "Jangan pelajari". */
    add(ui.rule(cx + 20, listY + this.activeMoves.length * rowH - 1, cw - 40, COLORS.plumLine, 0.9));
    this.menu = new MenuList(this.scene, {
      ui, x: cx, y: listY, width: cw, rowHeight: rowH, depth: DEPTH + 3, size: TYPE.body, cursor: 'arrow',
      dimmed: this.mode !== 'select', trackFocus: this.mode === 'select', initialId: this.focusedId, items,
      onFocusChange: item => { this.focusedId = item.id; this.updateFocus(); },
      onConfirm: item => {
        this.focusedId = item.id;
        this.forgetId = item.id === DECLINE_ID ? null : item.id;
        this.confirmFocus = 'yes';
        this.escWarned = false;
        this.mode = 'confirm';
        this.build();
      },
    });

    /* Kotak deskripsi jurus yang disorot. */
    const dy = listY + items.length * rowH + 8;
    add(ui.rule(cx, dy, cw, COLORS.goldDim, 0.8));
    this.focusTitle = add(ui.text(cx + 2, dy + 9, '', { size: TYPE.small, weight: '700', color: COLORS.goldMuted, maxWidth: cw - 4 }));
    this.focusText = add(ui.text(cx + 2, dy + 26, '', { size: TYPE.small, color: COLORS.paperDim, width: cw - 4, maxWidth: cw - 4 }));
    this.updateFocus();

    /* Petunjuk tombol di bawah kartu. */
    this.hintText = put(ui.text(ui.dw / 2, y + h - 12, this.escWarned ? 'Pilih jurus yang dilupakan, atau "Jangan pelajari".' : '↑↓ Pilih   ·   Enter Tetapkan', {
      size: TYPE.tiny, originX: 0.5, originY: 1, color: this.escWarned ? COLORS.warn : COLORS.paperDim, depth: DEPTH + 2,
    }));

    if (this.mode === 'confirm') this.buildConfirm(ui);
    else if (this.mode === 'done') this.buildDone(ui);
  }

  private updateFocus(): void {
    if (!this.focusTitle?.scene || !this.focusText?.scene) return;
    if (this.focusedId === DECLINE_ID) {
      this.focusTitle.setText(`Tetap dengan jurus sekarang`).setColor(css(COLORS.jade));
      this.focusText.setText(`${this.incomingName} tidak dipelajari sekarang. Bisa diingat lagi lewat Pengingat Jurus.`);
      return;
    }
    const cur = PLAYER_MOVES[this.focusedId];
    this.focusTitle.setText(`${cur?.name ?? this.focusedId} · ${cur?.mp ?? 0} MP · ${moveMeta(cur, this.opts.known)}`).setColor(css(COLORS.goldMuted));
    this.focusText.setText(moveBlurb(cur));
  }

  private buildConfirm(ui: Ui): void {
    const put = <T extends Phaser.GameObjects.GameObject>(o: T): T => { this.objs.push(o); return o; };
    put(ui.rect(0, 0, ui.dw, ui.dh, COLORS.night, 0.5, DEPTH + 4));
    const w = 420, h = 168, x = (ui.dw - w) / 2, y = 176;
    put(battleFrame(ui, x, y, w, h, { depth: DEPTH + 5, active: true }));
    const forget = this.forgetId ? PLAYER_MOVES[this.forgetId] : undefined;
    const title = forget ? `Lupakan ${forget.name}?` : `Jangan pelajari ${this.incomingName}?`;
    const body = forget
      ? `${this.incomingName} akan menggantikannya. Jurus yang dilupakan bisa diingat lagi lewat Pengingat Jurus.`
      : `Jurus aktif ${this.charLabel} tetap seperti sekarang. ${this.incomingName} bisa diingat lagi lewat Pengingat Jurus.`;
    put(ui.text(ui.dw / 2, y + 18, title, { family: 'display', weight: '700', size: TYPE.heading + 2, color: COLORS.goldBright, originX: 0.5, maxWidth: w - 40, depth: DEPTH + 6 }));
    put(ui.text(x + 24, y + 50, body, { size: TYPE.small + 0.5, color: COLORS.paper, width: w - 48, align: 'center', depth: DEPTH + 6 }));
    const mw = 180;
    this.confirmMenu = new MenuList(this.scene, {
      ui, x: (ui.dw - mw) / 2, y: y + 100, width: mw, rowHeight: 26, depth: DEPTH + 7, size: TYPE.body, cursor: 'arrow',
      initialId: this.confirmFocus, sfx: { confirm: false },
      items: [{ id: 'yes', label: 'Ya' }, { id: 'no', label: 'Tidak' }],
      onFocusChange: item => { this.confirmFocus = item.id; },
      onConfirm: item => {
        if (item.id === 'no') { this.opts.playSfx('SFX_UI_CANCEL'); this.mode = 'select'; this.build(); return; }
        this.commit();
      },
    });
  }

  private commit(): void {
    const res = resolvePendingMove(this.opts.getSnapshot(), this.opts.charId, this.forgetId);
    if (res.ok) {
      this.opts.applyRpgResult(res);
      this.opts.playSfx(this.forgetId ? 'SFX_PUZZLE_SOLVED' : 'SFX_UI_CONFIRM');
    } else {
      this.opts.playSfx('SFX_UI_CANCEL');
    }
    this.resultMessage = res.message;
    this.mode = 'done';
    this.build();
    this.doneTimer = this.scene.time.delayedCall(RESULT_MS, () => this.destroy());
  }

  private buildDone(ui: Ui): void {
    const put = <T extends Phaser.GameObjects.GameObject>(o: T): T => { this.objs.push(o); return o; };
    put(ui.rect(0, 0, ui.dw, ui.dh, COLORS.night, 0.5, DEPTH + 4));
    const w = 440, h = 86, x = (ui.dw - w) / 2, y = 196;
    put(battleFrame(ui, x, y, w, h, { depth: DEPTH + 5, active: true }));
    put(ui.text(ui.dw / 2, y + 30, this.resultMessage || 'Jurus diperbarui.', {
      family: 'display', weight: '700', size: TYPE.heading, color: this.forgetId ? COLORS.bitterLime : COLORS.goldBright, originX: 0.5, originY: 0.5, maxWidth: w - 36, depth: DEPTH + 6,
    }));
    ui.motif(ui.dw / 2, y + 58, 110, 8, DEPTH + 6).forEach(put);
  }
}
