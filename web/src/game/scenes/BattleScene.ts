import { eliteBase } from '../combat/r5cEnemies';
import { ELITE_AURA, ELITE_AURA_SHEET } from '../data/r5cAssets';
import { outfitKey } from '../rpg/outfits';
import Phaser from 'phaser';
import { BattlePanel, type VictoryMemberSummary } from '../../ui/components/BattlePanel';
import { GEMA_UI } from '../combat/gemaInfo';
import { playGemaCutIn, type GemaCutInHandle } from '../../ui/components/GemaCutIn';
import { collectPendingMoves, NewMoveScreen, playYaricKokBisa, type NewMoveModalHandle, type PendingMoveEntry } from '../../ui/components/NewMoveModal';
import { ensureStatusIconTexture, statusLabel, statusPixelSize } from '../../ui/components/statusIcons';
import { Ui, TYPE } from '../../ui/kit/ui';
import { BATTLE_TEXTURE, actorAtlas, bossAtlas, expandFrames, frameKeyFor, fullAtlas, idleLoop, specialFrameKey, type BattleAtlas } from '../combat/BattleAtlas';
import { resolvePendingMove } from '../rpg/actions';
import { LEVEL_THRESHOLDS } from '../rpg/definitions';
import { MAX_ACTIVE_MOVES } from '../rpg/moves';
import type { IntentEvent } from '../core/InputManager';
import { aegisStatus, enemyAI, GEMA, intentHint, type Command, type EffectResult, type ImpactResult, type PendingAction, type StatusId } from '../combat/BattleEngine';
import { BattleSession } from '../combat/BattleSession';
import { MOTION, isApproach, motionFor, tempoTimeline, type AnticipationKind, type MotionProfile } from '../combat/motion';
import { TIMELINES, actionClassFor, fastTimeline, hitstopFor, impactFxFor, presentationFor, vfxTempo, type ActionClass, type PhaseName, type TimelineSpec } from '../combat/presentation';
import { CONDITION, conditionOf, conditionTint, staggerOffset, type ConditionState } from '../combat/conditionIdle';
import { C4_BATTLE_CALLOUTS } from '../dialogue/chapter4';
import { DISPLAY_NAMES } from '../dialogue/types';
import { COLORS, css } from '../config/palette';
import { SCENE_KEYS } from '../data/ids';
import { isNameKnown } from '../story/identity';
import { Vfx, type VfxHandle } from '../vfx';
import { PixelFx } from '../vfx/PixelFx';
import { isVelthiaCommand, VELTHIA_SKILL_INFO } from '../rpg/velthia';
import { DISPLAY_EVENT, getDisplay } from '../systems/DisplayController';
import { claimHint } from '../systems/Hints';
import { getServices, type Services } from '../systems/Services';
import { paintStage } from './battleStage';
import { stageForEncounter, type StageId } from '../combat/stageMap';
import type { EncounterId } from '../combat/encounters';

/**
 * Garis tanah (pecahan tinggi panggung) tempat kaki/pivot-bawah tiap petarung berpijak. Musuh tunggal dan boss berbagi garis
 * yang sama dengan C01 (sprite Hollowling melayang: pivot di tengah tubuh, sehingga y sprite dihitung dari garis tanah).
 */
const GROUND = { C01: 0.70, C03: 0.56, enemySingle: 0.70, enemyTwo: [0.64, 0.70] } as const;
/** Kelas aksi yang sudah punya goyang/kilat sendiri pada dampak (impactFxFor). */
const HEAVY_CLASSES: ReadonlySet<ActionClass> = new Set<ActionClass>(['heavy', 'boss_special', 'boss_staff', 'meteor_fall']);
const HOME_X = { enemySingle: 0.244, enemyTwo: [0.18, 0.34], C01: 0.76, C03: 0.875 } as const;

type BattleEngineLike = BattleSession['engine'];

/** Jejak waktu satu aksi (ms sejak konfirmasi) untuk QA tempo; lihat BATTLE_TRANSITION_AND_PACING_SPEC.md. */
interface ActionTrace { actor: string; command: string; cls: ActionClass; start: number; marks: Partial<Record<PhaseName, number>>; total: number }

/**
 * Panggung battle memakai zoom kamera BILANGAN BULAT (sprite pixel art tajam, ukuran jelas); UI digambar oleh kamera kedua
 * pada resolusi perangkat. Goyang/kilat hanya mengenai panggung, bukan UI.
 */

export class BattleScene extends Phaser.Scene {
  private services!: Services;
  private ui!: Ui;
  private session!: BattleSession;
  private panel!: BattlePanel;
  private sprites!: Record<string, Phaser.GameObjects.Sprite>;
  /** R5c: aura elit per musuh. */
  private auras: Record<string, Phaser.GameObjects.Sprite> = {};
  private vfx!: Phaser.GameObjects.Sprite;
  /** Pustaka VFX piksel Phase 7 (partikel diskret, pooled, depth < 20). `vfx` di atas = sprite slab Ground Slam lama. */
  private fx!: Vfx;
  /** R11d: efek battle skill pixelfx (Velthia, Varlgrim, bandit) */
  private pfx!: PixelFx;
  /** R11d: lama terbang proyektil pixelfx yang baru diluncurkan fxExecute (dipakai menyinkronkan dampak) */
  private travelLeadMs = 0;
  private partner: 'C02' | 'C03' | null = null;
  private enemyShadow!: Phaser.GameObjects.Ellipse;
  private stageObjs: Phaser.GameObjects.GameObject[] = [];
  private shadows: Record<string, Phaser.GameObjects.Ellipse> = {};
  private releaseInput?: () => void;
  private locked = true;
  private closing = false;
  private idle: Record<string, { elapsed: number; frame: string }> = {};
  private phase = 'idle';
  private encounter: EncounterId = 'hollowling';
  private epoch = 0;
  private bossPlayback?: BattleAtlas;
  private draftPlayback: Record<string, BattleAtlas> = {};
  private homes: Record<string, { x: number; y: number }> = {};
  private history: { phase: string; turn: number; frame: string; actor: string }[] = [];
  /** R8a: jejak profil gerak (antisipasi & windup) untuk QA. */
  private motionLog: string[] = [];
  /** R8a: aktor yang sedang bergerak (lompat/naik/hentak); applyConditions tidak menimpa posisinya. */
  private inMotion = new Set<string>();
  private traces: ActionTrace[] = [];
  /** Anggota yang ditandai hantaman berat Chronolith (telegraf) selama giliran pemain. */
  private telegraphed: string | null = null;
  /** Log id VFX yang diputar (QA). */
  private fxLog: string[] = [];
  /** Phase 8: efek persisten meteor/perisai/tanda, banner naskah, dan celah udara Riftborn. */
  private skyHold?: VfxHandle;
  private aegisHold?: VfxHandle;
  private markHold?: VfxHandle;
  private pendingCallout: string | null = null;
  /** Banner naskah yang benar-benar ditampilkan (QA). */
  private calloutLog: string[] = [];
  private groundY: Record<string, number> = {};
  private footStats: Record<string, { topY: number; bottomY: number; width: number }> = {};
  /** R2b: kotak piksel tak-transparan per frame atlas (kunci tekstur:frame), untuk jangkar kepala ikon/popup/gelembung. */
  private opaqueBoxes = new Map<string, { top: number; cx: number } | null>();
  private fastMeteor = false;
  private impacts: { command: Command; turn: number; shake: boolean; flash: boolean }[] = [];
  private view = { w: 480, h: 270 };
  private uiCamera!: Phaser.Cameras.Scene2D.Camera;
  private activeCaret!: Phaser.GameObjects.Triangle;
  private targetCaret!: Phaser.GameObjects.Triangle;
  private targetId: string | null = null;
  private selfName = 'Kau';
  private known = false;
  private activeCutIn?: GemaCutInHandle;
  private cutinLog: string[] = [];
  private cutinTimings: { name: string; ms: number }[] = [];
  private newMoveStarted = false;
  private activeNewMove?: NewMoveModalHandle;
  private newMoveInput: ((event: IntentEvent) => void) | null = null;
  private kokBisaLog = 0;
  /** R2c: hitstop nyata (layar membeku) + jejak QA rasa pukulan. */
  private frozen = false;
  private freezeTimer: ReturnType<typeof setTimeout> | null = null;
  private feel = { hitstops: [] as { ms: number; crit: boolean }[], critFlashes: 0, afterimages: 0 };
  /** R2c: overlay idle per kondisi (bintang Stun, gelembung Racun) per aktor. */
  private condFx: Record<string, { stars: Phaser.GameObjects.Image[]; bubbleAt: number; state: ConditionState; angle: number; crouch: number }> = {};

  constructor() { super(SCENE_KEYS.Battle); }
  init(data: { encounter?: EncounterId }): void { this.encounter = data.encounter ?? 'hollowling'; }

  create(): void {
    this.epoch++;
    this.thaw();
    this.time.timeScale = 1; this.tweens.timeScale = 1;
    this.feel = { hitstops: [], critFlashes: 0, afterimages: 0 }; this.condFx = {};
    this.services = getServices(this);
    this.ui = new Ui(this);
    this.services.checkpoints.setSafe(false);
    this.session = new BattleSession(this.services.gameState, this.encounter, { godMode: this.services.dev.godMode });
    this.known = isNameKnown(this.services.gameState.snapshot()?.flags);
    this.selfName = this.known ? 'Yaric' : 'Kau';
    this.bossPlayback = this.encounter === 'mournfang' ? bossAtlas(this.cache.json.get(`${BATTLE_TEXTURE.B01}:meta`)) : undefined;
    this.draftPlayback = {};
    this.groundY = {};
    this.footStats = {};
    for (const id of ['C03', 'M02', 'M03', 'B02'] as const) {
      const meta = this.cache.json.get(`${BATTLE_TEXTURE[id]}:meta`);
      // Phase 10 supplies real timed poses; keep the original adapter for old art metadata.
      this.draftPlayback[id] = actorAtlas(meta);
    }
    // Atlas penuh Phase 7 (Velthia, Oathguard, Chronolith): sudah memuat durasi, pivot, dan kunci frame khusus sendiri.
    for (const id of ['C02', 'M05', 'B03', 'C04', 'M04', 'M06', 'M07', 'M08', 'M09', 'M10', 'M11'] as const) { const meta = this.cache.json.get(`${BATTLE_TEXTURE[id]}:meta`); if (meta) { this.draftPlayback[id] = fullAtlas(meta); } }
    this.skyHold = undefined; this.aegisHold = undefined; this.markHold = undefined; this.pendingCallout = null; this.calloutLog = []; this.fastMeteor = false;
    this.activeCutIn?.destroy(); this.activeCutIn = undefined; this.cutinLog = []; this.cutinTimings = [];
    this.newMoveStarted = false; this.activeNewMove?.destroy(); this.activeNewMove = undefined; this.newMoveInput = null; this.kokBisaLog = 0;
    this.partner = this.services.gameState.snapshot()!.party.find((id): id is 'C02' | 'C03' => id === 'C02' || id === 'C03') ?? null;
    this.closing = false; this.locked = true; this.phase = 'idle'; this.history = []; this.motionLog = []; this.inMotion = new Set(); this.impacts = []; this.traces = []; this.telegraphed = null; this.idle = {}; this.targetId = null; this.stageObjs = []; this.shadows = {};
    this.services.router.arrive(this);
    this.cameras.main.setBackgroundColor(0x263a30);
    this.uiCamera = this.cameras.add(0, 0, this.ui.layout.pixelWidth, this.ui.layout.pixelHeight);
    this.applyView();

    this.drawForest();
    this.sprites = {};
    const enemyIds = this.session.enemyIds;
    enemyIds.forEach((id) => this.sprites[id] = this.add.sprite(0, 0, BATTLE_TEXTURE[id], 0).setDepth(4));
    // R5c (H2): Yaric memakai varian pakaian (meta atlas tetap dari kunci dasar)
    const c01Key = this.textures.exists(outfitKey(BATTLE_TEXTURE.C01)) ? outfitKey(BATTLE_TEXTURE.C01) : BATTLE_TEXTURE.C01;
    this.sprites.C01 = this.add.sprite(0, 0, c01Key, 0).setDepth(4);
    if (this.partner) this.sprites[this.partner] = this.add.sprite(0, 0, BATTLE_TEXTURE[this.partner], 0).setDepth(4);
    this.pfx = new PixelFx(this);
    this.fx = new Vfx(this, { reducedFlashes: () => this.services.settings.get('reduced_flashes'), screenShake: (ms, intensity) => { this.services.effects.shake(this, ms, intensity); }, tempo: vfxTempo });
    this.vfx = this.add.sprite(0, 0, BATTLE_TEXTURE.slam, 0).setDepth(5).setVisible(false);
    this.activeCaret = this.add.triangle(0, 0, 0, 0, 9, 0, 4.5, 6, COLORS.bitterLime).setDepth(8).setVisible(false);
    this.targetCaret = this.add.triangle(0, 0, 0, 0, 9, 0, 4.5, 6, COLORS.rose).setDepth(8).setVisible(false);
    this.tweens.add({ targets: [this.activeCaret, this.targetCaret], scaleY: 0.75, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    for (const id of Object.keys(this.sprites)) this.setFrame(id, 'idle_a');
    this.placeHomes();
    // R5c (K5): aura senja elit (sheet pixelfx per siluet), di belakang sprite dan mengikuti geraknya
    this.auras = {};
    for (const id of enemyIds) {
      const spec = (ELITE_AURA as Record<string, { key: string; anchor: [number, number] }>)[id];
      if (!spec || !this.textures.exists(spec.key)) continue;
      const animKey = `${spec.key}_loop`;
      if (!this.anims.exists(animKey)) this.anims.create({ key: animKey, frames: this.anims.generateFrameNumbers(spec.key, { start: 0, end: ELITE_AURA_SHEET.frames - 1 }), frameRate: ELITE_AURA_SHEET.fps, repeat: -1 });
      const aura = this.add.sprite(0, 0, spec.key, 0).setOrigin(ELITE_AURA_SHEET.pivot[0] / ELITE_AURA_SHEET.frame[0], ELITE_AURA_SHEET.pivot[1] / ELITE_AURA_SHEET.frame[1]).setDepth(3.9);
      aura.play(animKey);
      this.auras[id] = aura;
    }

    const showHint = claimHint(this.services.storage, 'battle_controls');
    this.panel = new BattlePanel(this, (command, targetId) => {
      if (this.locked || this.closing) return;
      if (command === 'continue') {
        const outcome = this.session.engine.snapshot().outcome;
        if (outcome === 'victory') {
          if (!this.session.isCommitted) this.session.commitVictory();
          const snap = this.services.gameState.snapshot()!;
          const queue = collectPendingMoves(snap.party, this.session.lastReceipt?.pending);
          if (queue.length && !this.newMoveStarted) {
            this.newMoveStarted = true;
            this.locked = true;
            this.panel.dismissResult();
            this.panel.busy();
            void this.runPostVictoryNewMoves(queue);
            return;
          }
          this.closing = true;
          this.services.router.goto(this, SCENE_KEYS.World, undefined, { transition: 'return' });
        } else if (outcome === 'escaped' || this.session.isCommitted || this.session.commitVictory()) {
          if (outcome === 'escaped') this.session.commitEscape(); // R3: encounter liar menyimpan HP sesudah kabur
          this.closing = true;
          this.services.router.goto(this, SCENE_KEYS.World, undefined, { transition: 'return' });
        }
      } else if (command === 'title') { this.closing = true; this.services.router.goto(this, SCENE_KEYS.Title); }
      else if (command === 'retry' || command === 'retry_phase') {
        if (command === 'retry' ? this.session.retry() : this.session.retryFromPhase()) {
          this.newMoveStarted = false;
          this.panel.dismissResult();
          for (const [id, sprite] of Object.entries(this.sprites)) { sprite.setVisible(true).setAlpha(1).setPosition(this.homes[id]!.x, this.homes[id]!.y); this.setFrame(id, 'idle_a'); }
          for (const [id, sh] of Object.entries(this.shadows)) sh.setVisible(true).setAlpha(0.4).setX(this.homes[id]!.x);
          this.vfx.setVisible(false); this.idle = {}; this.fx.clear(); this.pfx.clear();
          this.skyHold = undefined; this.aegisHold = undefined; this.markHold = undefined; this.pendingCallout = null; this.telegraphed = null;
          this.fastMeteor = command === 'retry_phase'; // ulang cepat: telegraf meteor dipercepat, tanpa transisi masuk
          this.services.audio.playBgm(presentationFor(this.encounter).bgm);
          this.panel.say(command === 'retry_phase' ? 'Mengulang dari awal fase meteor. Perlindungan siap.' : 'Pilih Serang untuk menyerang musuh.'); this.nextTurn();
        }
      } else void this.act(command, targetId);
    }, enemyIds.length > 1 ? 'Dua musuh' : presentationFor(this.encounter).name === 'Musuh' ? 'Hollowling' : presentationFor(this.encounter).name,
    (id) => { this.targetId = id; }, showHint, (id) => this.actorHeadUi(id));

    // Shake/flash hanya mengenai panggung. UI memakai kamera kedua; objek berdepth >= 20 adalah UI.
    const filterCameras = (): void => {
      for (const object of this.children.list) {
        const depth = (object as Phaser.GameObjects.GameObject & { depth?: number }).depth ?? 0;
        if (depth >= 20) this.cameras.main.ignore(object);
        else this.uiCamera.ignore(object);
      }
    };
    this.events.on(Phaser.Scenes.Events.PRE_RENDER, filterCameras);
    const onDisplay = (): void => this.onDisplayChanged();
    const onResume = (): void => this.syncDevGodMode();
    this.game.events.on(DISPLAY_EVENT, onDisplay);
    this.events.on(Phaser.Scenes.Events.RESUME, onResume);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.PRE_RENDER, filterCameras);
      this.events.off(Phaser.Scenes.Events.RESUME, onResume);
      this.game.events.off(DISPLAY_EVENT, onDisplay);
    });
    this.releaseInput = this.services.input.pushLayer('battle', event => {
      if (this.closing) return;
      if (this.newMoveInput) { this.newMoveInput(event); return; }
      // Pause aman dibuka kapan saja (termasuk saat animasi: scene dijeda, linimasa berlanjut setelah resume).
      if (event.intent === 'back' && (this.locked || this.panel.mode === 'main')) {
        this.services.router.openOverlay(this, SCENE_KEYS.Pause); return;
      }
      if (this.locked) return;
      this.panel.handle(event, this.session.engine);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.epoch++; this.closing = true;
      this.thaw();
      this.activeCutIn?.destroy(); this.activeCutIn = undefined;
      this.activeNewMove?.destroy(); this.activeNewMove = undefined; this.newMoveInput = null;
      this.releaseInput?.(); this.services.audio.stopBgm();
    });
    this.services.audio.playBgm(presentationFor(this.encounter).bgm);
    const epochAtStart = this.epoch;
    void this.services.router.revealed(this).then(() => { if (epochAtStart === this.epoch) this.nextTurn(); });
  }

  // ---------------------------------------------------------------- tampilan

  /** Zoom bulat untuk panggung; (0,0) panggung di pojok kiri atas layar. */
  private applyView(): void {
    const l = getDisplay(this);
    this.view = { w: l.pixelWidth / l.battleZoom, h: l.pixelHeight / l.battleZoom };
    this.cameras.main.setZoom(l.battleZoom).setRoundPixels(true).centerOn(this.view.w / 2, this.view.h / 2);
    this.uiCamera.setSize(l.pixelWidth, l.pixelHeight);
  }

  /** Ukur baris piksel kaki terbawah, kepala teratas, & lebar badan nyata dari atlas idle_a (B8). */
  private measureIdleFoot(id: string): { topY: number; bottomY: number; width: number } {
    if (this.footStats[id]) return this.footStats[id]!;
    const sprite = this.sprites[id];
    const meta = this.meta(id);
    const [fw, fh] = meta.frame_size;
    const f = meta.frames.idle_a;
    let topY = 0;
    let bottomY = f ? f.pivot[1] : fh - 2;
    let width = Math.round(fw * 0.5);
    try {
      const img = sprite?.texture?.getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;
      if (img && f && typeof document !== 'undefined') {
        const c = document.createElement('canvas'); c.width = fw; c.height = fh;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(img, f.rect[0], f.rect[1], fw, fh, 0, 0, fw, fh);
          const d = ctx.getImageData(0, 0, fw, fh).data;
          let minX = fw, maxX = -1, minY = fh, maxY = -1;
          for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
            if (d[(y * fw + x) * 4 + 3]! > 0) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
          }
          if (maxY >= 0) { topY = minY; bottomY = maxY; width = Math.max(20, maxX - minX + 1); }
        }
      }
    } catch { /* fallback ke pivot JSON */ }
    return (this.footStats[id] = { topY, bottomY, width });
  }

  /** Titik atas-tengah piksel nyata dari frame yang SEDANG tampil (koordinat dunia panggung); null bila tak terbaca. */
  private headWorld(id: string): { x: number; y: number } | null {
    const s = this.sprites?.[id];
    if (!s) return null;
    const fr = s.frame;
    const key = `${s.texture.key}:${fr.name}`;
    let box = this.opaqueBoxes.get(key);
    if (box === undefined) {
      box = null;
      try {
        const img = fr.source.image as HTMLImageElement | HTMLCanvasElement;
        const w = fr.cutWidth, h = fr.cutHeight;
        if (img && w > 0 && h > 0 && typeof document !== 'undefined') {
          const c = document.createElement('canvas'); c.width = w; c.height = h;
          const ctx = c.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(img, fr.cutX, fr.cutY, w, h, 0, 0, w, h);
            const d = ctx.getImageData(0, 0, w, h).data;
            let top = -1;
            for (let y = 0; y < h && top < 0; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]! > 24) { top = y; break; }
            if (top >= 0) {
              /* Pusat horizontal dari pita 40% teratas badan (kepala/mahkota), bukan seluruh sel. */
              const band = Math.max(4, Math.round(h * 0.4));
              let minX = w, maxX = -1;
              for (let y = top; y < Math.min(h, top + band); y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]! > 24) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); }
              box = { top: top + fr.y, cx: (minX + maxX) / 2 + fr.x };
            }
          }
        }
      } catch { box = null; }
      this.opaqueBoxes.set(key, box);
    }
    if (!box) return null;
    const dir = s.flipX ? -1 : 1;
    return { x: s.x + (box.cx - s.displayOriginX) * s.scaleX * dir, y: s.y + (box.top - s.displayOriginY) * s.scaleY };
  }

  /** y sprite agar titik pijak bawah nyata tepat di garis tanah, apa pun pivot/ukuran selnya. */
  private yForFoot(id: string, foot: number): number {
    const sprite = this.sprites[id]!;
    const meta = this.meta(id);
    this.groundY[id] = Math.round(foot);
    if (eliteBase(id) === 'M03' || id === 'M06') return Math.round(foot);
    const { bottomY } = this.measureIdleFoot(id);
    return Math.round(foot - (bottomY - sprite.originY * meta.frame_size[1]));
  }

  private placeHomes(): void {
    const { w, h } = this.view;
    const enemyIds = this.session.enemyIds;
    enemyIds.forEach((id, index) => {
      const x = enemyIds.length === 1 ? HOME_X.enemySingle : HOME_X.enemyTwo[index]!;
      const foot = (enemyIds.length === 1 ? GROUND.enemySingle : GROUND.enemyTwo[index]!) * h;
      this.homes[id] = { x: Math.round(x * w), y: this.yForFoot(id, foot) };
    });
    this.homes.C01 = { x: Math.round(HOME_X.C01 * w), y: this.yForFoot('C01', GROUND.C01 * h) };
    if (this.partner && this.sprites[this.partner]) this.homes[this.partner] = { x: Math.round(HOME_X.C03 * w), y: this.yForFoot(this.partner, GROUND.C03 * h) };
    for (const [id, sprite] of Object.entries(this.sprites)) if (!this.locked || this.phase === 'idle') sprite.setPosition(this.homes[id]!.x, this.homes[id]!.y);
    // B8: bayangan per aktor di garis tanah masing-masing, lebar mengikuti sprite nyata
    for (const id of Object.keys(this.sprites)) {
      const sh = this.shadows[id];
      const home = this.homes[id];
      if (!sh || !home) continue;
      const wSpan = Math.max(32, Math.round(this.measureIdleFoot(id).width * 0.78));
      const shW = id === 'B01' ? 116 : id === 'B03' ? 150 : id === 'C04' ? 104 : id === 'M04' ? 86 : wSpan;
      const shH = shW >= 100 ? 8 : 6;
      sh.setSize(shW, shH).setPosition(home.x, (this.groundY[id] ?? home.y) + 2);
    }
  }

  private drawForest(): void {
    this.stageObjs.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); this.stageObjs = [];
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => { this.stageObjs.push(o); return o; };
    const stageOpts = { reducedMotion: !!this.services.settings.get('reduced_flashes') };
    paintStage(this.stageId, this, this.view, add, stageOpts);

    this.shadows = { C01: add(this.add.ellipse(0, 0, 50, 6, 0x1d1625, 0.4).setDepth(-1)) };
    for (const id of this.session.enemyIds) this.shadows[id] = add(this.add.ellipse(0, 0, 55, 6, 0x1d1625, 0.4).setDepth(-1));
    this.enemyShadow = this.shadows[this.session.enemyIds[0]!]!;
    if (this.partner) this.shadows[this.partner] = add(this.add.ellipse(0, 0, 36, 5, 0x1d1625, 0.4).setDepth(-1));
  }

  /** R2c: latar battle per area (combat/stageMap.ts). */
  private get stageId(): StageId { return stageForEncounter(this.encounter, this.services.gameState.snapshot()?.area); }

  private onDisplayChanged(): void {
    if (!this.panel) return;
    this.applyView();
    this.drawForest();
    this.placeHomes();
    // hanya UI (depth >= 20) yang digambar ulang; sprite panggung dipertahankan
    for (const o of [...this.children.list]) if (((o as Phaser.GameObjects.GameObject & { depth?: number }).depth ?? 0) >= 20) o.destroy();
    this.panel.relayout();
    this.activeCutIn?.relayout(this.ui);
    this.activeNewMove?.relayout(this.ui);
  }

  /** Titik panggung -> koordinat desain UI (untuk angka damage dan ikon status yang digambar kamera UI). */
  private toUi(x: number, y: number): { x: number; y: number } {
    const cam = this.cameras.main;
    return { x: ((x - cam.worldView.x) * cam.zoom) / this.ui.s, y: ((y - cam.worldView.y) * cam.zoom) / this.ui.s };
  }

  /** Posisi atas kepala sprite nyata dalam koordinat desain UI untuk ikon status & gelembung. */
  private actorHeadUi(id: string): { x: number; topY: number } | null {
    const s = this.sprites?.[id];
    if (!s || !s.visible || s.alpha <= 0.05) return null;
    const head = this.headWorld(id);
    if (!head) {
      const meta = this.meta(id);
      const p = this.toUi(s.getBounds().centerX, s.y + (this.measureIdleFoot(id).topY - s.originY * meta.frame_size[1]));
      return { x: p.x, topY: p.y };
    }
    const p = this.toUi(head.x, head.y);
    return { x: p.x, topY: p.y };
  }

  // R5c: varian elit memakai meta atlas bentuk dasarnya (tata letak recolor identik)
  private meta(id: string): BattleAtlas { const b = eliteBase(id); return id === 'B01' ? this.bossPlayback! : this.draftPlayback[id] ?? this.draftPlayback[b] ?? this.cache.json.get(`${BATTLE_TEXTURE[b as keyof typeof BATTLE_TEXTURE]}:meta`) as BattleAtlas; }
  private setFrame(id: string, frame: string): void {
    const meta = this.meta(id), f = meta.frames[frame]!;
    const sprite = id === 'slam' ? this.vfx : this.sprites[id]!;
    sprite.setFrame(f.index_0_based).setOrigin(f.pivot[0] / meta.frame_size[0], f.pivot[1] / meta.frame_size[1]);
  }
  /**
   * Memutar frame atlas berurutan. `totalMs` (opsional) membagi durasi total ke frame secara proporsional terhadap durasi
   * atlas, sehingga LINIMASA (combat/presentation.ts) yang menentukan tempo, bukan durasi frame mentah.
   */
  private play(id: string, frames: string[], onFrame?: (key: string) => void, totalMs?: number): Promise<void> {
    const epoch = this.epoch;
    const meta = this.meta(id);
    // R11c: kunci ber-`sequences` diputar sebagai animasi multi-frame dalam durasi kuncinya (linimasa tetap sama)
    const steps = expandFrames(meta, frames);
    const sum = steps.reduce((a, s) => a + s.ms, 0) || 1;
    const scale = totalMs === undefined ? 1 : totalMs / sum;
    return new Promise(resolve => {
      let index = 0;
      const step = (): void => {
        if (epoch !== this.epoch) return;
        const s = steps[index++];
        if (!s) { resolve(); return; }
        this.setFrame(id, s.frame);
        if (s.mark) {
          this.history.push({ phase: this.phase, turn: this.session.engine.snapshot().turn, frame: s.key, actor: id });
          onFrame?.(s.key);
        }
        // R11e: sub-frame sekuens animasi tidak lebih cepat dari 95 ms (serangan tidak kecepetan); kunci tunggal tetap seperti dulu
        const ms = Math.round(s.ms * scale);
        this.time.delayedCall(Math.max(s.seq ? 95 : 16, ms), step);
      };
      step();
    });
  }

  private sleep(ms: number): Promise<void> {
    const epoch = this.epoch;
    return new Promise(resolve => {
      if (ms <= 0) { resolve(); return; }
      this.time.delayedCall(ms, () => { if (epoch === this.epoch) resolve(); });
    });
  }

  /** Catat waktu fase linimasa aksi (untuk QA/pengukuran tempo). */
  private mark(trace: ActionTrace, phase: PhaseName): void { trace.marks[phase] = Math.round(this.time.now - trace.start); }

  private playFx(id: string, x: number, y: number, o?: Parameters<Vfx['play']>[3]): void { this.fxLog.push(id); this.fx.play(id, x, y, o); }
  private isPlayerSide(id: string): boolean { return id === 'C01' || id === 'C02' || id === 'C03'; }
  private alive(side: 'player' | 'enemy'): string[] { return this.session.engine.snapshot().actors.filter(a => a.side === side && a.hp > 0).map(a => a.id); }

  /** Titik tengah tubuh sprite pada koordinat panggung (untuk VFX dampak) dan titik pijak (untuk VFX tanah). */
  /** Pusat badan nyata (R11e): pivot kaki + separuh tinggi opak pose idle -- tidak bergeser oleh lebar sel atlas. */
  private center(id: string): { x: number; y: number } {
    const s = this.sprites[id]!;
    const st = this.measureIdleFoot(id);
    const h = Math.max(8, st.bottomY - st.topY);
    return { x: Math.round(s.x), y: Math.round(s.y - (h / 2) * s.scaleY) };
  }
  private foot(id: string): { x: number; y: number } {
    const s = this.sprites[id]!;
    return { x: Math.round(s.x), y: Math.round(this.groundY[id] ?? s.y) };
  }

  private statusText(pending: PendingAction): string {
    const engine = this.session.engine, me = this.selfName, c: string = pending.command;
    if (pending.actorId === 'C02') {
      return c === 'velthia_pulse' ? 'Velthia membuka telapak tangannya.' : c === 'velthia_mend' ? 'Velthia mengulurkan tangan, tenang.' : c === 'velthia_ward' ? 'Velthia merentangkan selubung cahaya.'
        : c === 'velthia_bloom' ? 'Velthia memanggil tunas rimba.' : c === 'velthia_concord' ? `Velthia menyelaraskan langkah dengan ${me}.` : c === 'velthia_aegis' ? 'Velthia merentangkan tangannya. Perisai Heart terbentuk.' : 'Velthia bersiap.';
    }
    if (pending.actorId === 'B03') {
      return c === 'chrono_charge' ? 'Lengkung dan inti Chronolith bergeser. Hantaman menyusul.' : c === 'chrono_slam' ? 'Chronolith menurunkan lengannya!' : c === 'chrono_sweep' ? 'Chronolith menyapukan lengannya.'
        : c === 'chrono_guard' ? 'Chronolith menutup diri.' : c === 'chrono_rewind' ? 'Waktu di sekitar Chronolith bergeser.' : 'Chronolith bergerak.';
    }
    if (pending.actorId === 'C04') {
      const t: Record<string, string> = {
        keeper_stance: 'Varlgrim menanam tongkatnya dan menimbang langkah.', keeper_strike: 'Tongkat Varlgrim turun dengan beban penuh.',
        time_bind: 'Varlgrim menanam tongkat. Garis waktu menahan satu dari kalian.', seal_pulse: 'Denyut segel merambat dari tongkat Varlgrim.',
        fracture_mark: 'Varlgrim menandai satu dari kalian dengan retakan.', fracture_strike: 'Retakan yang ditandai menghantam!',
        distortion_wave: 'Waktu di sekitar kalian bergelombang.', phase_shift: 'Varlgrim menegakkan diri. Pertarungan berubah.',
        meteor_call: 'Varlgrim mengangkat tongkat. Langit ditahan.', meteor_hold: 'Meteor masih tergantung. Varlgrim menunggu.', meteor_fall: 'Meteor jatuh!',
      };
      return t[c] ?? 'Varlgrim bergerak.';
    }
    if (pending.actorId === 'M06') return c === 'rift_gather' ? 'Cincin retak Riftborn berhenti, lalu mengumpulkan waktu.' : c === 'rift_surge' ? 'Riftborn menyentak dengan lonjakan retakan!' : 'Riftborn menyambar.';
    if (pending.actorId === 'M04') return c === 'gravorn_brace' ? 'Gravorn menyilangkan lengan batunya.' : c === 'gravorn_crush' ? 'Gravorn menurunkan lengannya dengan remuk!' : 'Gravorn mengayunkan lengan batunya.';
    if (pending.actorId === 'C02' && c === 'velthia_aegis') return 'Velthia merentangkan tangannya. Perisai Heart terbentuk.';
    if (pending.actorId === 'M05') return c === 'oath_brace' ? 'Oathguard menahan perisai di depan tubuhnya.' : 'Oathguard maju sesuai sumpah lamanya.';
    return pending.actorId === 'B01' ? c === 'boss_windup' ? 'Mournfang merendahkan tanduknya.' : c === 'boss_recover' ? 'Mournfang terhuyung, lalu menarik napas.' : 'Mournfang menggeser kaki depannya.'
      : pending.actorId === 'B02' ? c === 'knight_guard' ? 'Veyrath menahan bilah. Ia mengunci arah ke Torvan.' : 'Veyrath bergerak sesuai sumpah lama.'
      : pending.actorId === 'M01' ? `Hollowling merapatkan tubuh, lalu menerjang${this.known ? ' Yaric' : 'mu'}.`
      : pending.actorId === 'C03' ? `Torvan: ${c === 'ranting_nakal' ? 'ranting bergerak di tangannya.' : c === 'tunas_bandel' ? 'tunas kecil tumbuh.' : 'aku coba dulu.'}`
      : pending.actorId === 'M02' || pending.actorId === 'M03' ? `${engine.current.name} bersiap.`
      : c === 'gema_takdir' ? `${me} membebaskan ${GEMA_UI[pending.actorId]?.name ?? 'Gema Takdir'}!`
      : c === 'ground_slam' ? `${me} mengangkat pedangnya. Ground Slam!` : c === 'attack' ? `${me} mengayunkan greatsword.` : c === 'defend' ? `${me} bertahan.` : `${me} bersiap.`;
  }

  /** Target aksi pada saat eksekusi (sebelum engine.impact melaporkan hasil). */
  private targetsOf(p: PendingAction): string[] {
    const snap = this.session.engine.snapshot();
    const me = snap.actors.find(a => a.id === p.actorId)!;
    const c: string = p.command;
    if (p.targetId) return [p.targetId];
    if (c === 'velthia_bloom' || c === 'chrono_sweep' || c === 'velthia_aegis' || c === 'seal_pulse' || c === 'distortion_wave' || c === 'meteor_fall') return this.alive('player');
    if (c === 'velthia_concord') return ['C01'];
    if (c === 'chrono_slam' && me.intentTargetId) return [me.intentTargetId];
    if (c === 'keeper_stance' || c === 'phase_shift' || c === 'meteor_call' || c === 'meteor_hold' || c === 'rift_gather' || c === 'gravorn_brace') return [];
    if ((c === 'keeper_strike' || c === 'fracture_strike' || c === 'rift_surge' || c === 'gravorn_crush') && me.intentTargetId) return [me.intentTargetId];
    if (c === 'chrono_charge' || c === 'chrono_guard' || c === 'chrono_rewind' || c === 'boss_windup' || c === 'boss_recover' || c === 'knight_guard' || c === 'knight_recover' || c === 'oath_brace' || c === 'defend') return [];
    if (me.side === 'player') return this.alive('enemy').slice(0, 1);
    const players = this.alive('player');
    if (c === 'knight_thrust' && players.includes('C03')) return ['C03'];
    // R2c: kroco kini mengincar target berbobot (intentTargetId); terjangan visual harus menuju target yang sama.
    if (me.intentTargetId && players.includes(me.intentTargetId)) return [me.intentTargetId];
    return [players[0]!];
  }

  /** Pose utama (frame event) untuk perintah; null = tidak ada pose khusus (hanya jeda). */
  private eventPose(p: PendingAction): string | null {
    const id = p.actorId, c: string = p.command, meta = this.meta(id);
    if (isVelthiaCommand(c)) return frameKeyFor(meta, VELTHIA_SKILL_INFO[c].frameKey, 'attack');
    if (c === 'keeper_stance' || c === 'time_bind' || c === 'phase_shift' || c === 'meteor_fall') return specialFrameKey(meta, 'plant');
    if (c === 'meteor_call' || c === 'meteor_hold') return specialFrameKey(meta, 'raise');
    if (c === 'seal_pulse' || c === 'distortion_wave' || c === 'fracture_mark') return specialFrameKey(meta, 'cast');
    if (c === 'rift_gather') return null;
    if (c === 'gravorn_brace') return specialFrameKey(meta, 'guard');
    if (c === 'velthia_aegis') return frameKeyFor(meta, 'special', 'anticipation');
    if (c === 'chrono_charge') return frameKeyFor(meta, 'charge', 'anticipation');
    if (c === 'chrono_guard') return frameKeyFor(meta, 'guard', 'anticipation');
    if (c === 'chrono_rewind') return frameKeyFor(meta, 'special', 'anticipation');
    if (c === 'oath_brace') return null;
    if (c === 'bukan_aku' || c === 'tunas_bandel') return meta.event.frame_key;
    if (c === 'potion' || c === 'defend' || c === 'boss_windup' || c === 'boss_recover' || c === 'knight_guard' || c === 'knight_recover') return null;
    return meta.event.frame_key;
  }

  private popup(
    targetId: string,
    text: string,
    color: number,
    slot = 0,
    opts: { big?: boolean; crit?: boolean; miss?: boolean; iconId?: string } = {},
  ): void {
    const s = this.sprites[targetId];
    if (!s) return;
    const ui = this.ui;
    const head = this.headWorld(targetId);
    const meta = this.meta(targetId);
    const base = head
      ? this.toUi(head.x, head.y + 16)
      : this.toUi(s.getBounds().centerX, s.y + (this.measureIdleFoot(targetId).topY - s.originY * meta.frame_size[1]) + 16);
    const px = base.x + (slot % 2 === 1 ? 16 : 0);
    const py = Math.max(78, base.y - slot * 22);
    const root = this.add.container(ui.u(px), ui.u(py)).setDepth(35);

    const strokeW = Math.max(3, ui.u(3.5));
    const outline = (t: Phaser.GameObjects.Text): Phaser.GameObjects.Text => {
      t.setStroke(css(COLORS.night), strokeW);
      t.setShadow(0, Math.max(1, ui.u(1)), css(COLORS.night), 0, false, true);
      return t;
    };

    const mainSize = opts.crit ? TYPE.display + 2 : opts.big ? TYPE.display - 2 : opts.miss ? TYPE.body : TYPE.body + 1;
    let wobbleTarget: Phaser.GameObjects.Text | null = null;
    if (opts.crit) {
      const tag = outline(ui.text(0, -18, 'KRITIS!', { size: TYPE.small, weight: '700', family: 'display', originX: 0.5, originY: 0.5, color: COLORS.goldBright }));
      const num = outline(ui.text(0, 2, text, { size: mainSize, weight: '700', family: 'display', originX: 0.5, originY: 0.5, color: COLORS.goldBright }));
      tag.setPosition(0, -ui.u(18));
      num.setPosition(0, ui.u(2));
      root.add([tag, num]);
    } else if (opts.iconId) {
      const iconPx = statusPixelSize(ui);
      const iconKey = ensureStatusIconTexture(this, opts.iconId, iconPx);
      const txt = outline(ui.text(0, 0, text, { size: mainSize, weight: '700', family: 'display', originX: 0, originY: 0.5, color }));
      if (iconKey) {
        const iconW = 9 * iconPx;
        const gap = ui.u(4);
        const total = iconW + gap + txt.width;
        const img = this.add.image(-Math.round(total / 2), 0, iconKey).setOrigin(0, 0.5);
        txt.setPosition(-Math.round(total / 2) + iconW + gap, 0);
        root.add([img, txt]);
      } else {
        txt.setOrigin(0.5, 0.5).setPosition(0, 0);
        root.add(txt);
      }
    } else {
      const t = outline(ui.text(0, 0, text, { size: mainSize, weight: '700', family: 'display', originX: 0.5, originY: 0.5, color }));
      t.setPosition(0, 0);
      root.add(t);
      if (opts.miss) wobbleTarget = t;
    }

    const delay = slot * 90;
    if (delay > 0) root.setAlpha(0);
    const reduced = this.services.settings.get('reduced_flashes');
    const y0 = root.y;
    const peak = y0 - ui.u(opts.miss ? 12 : 20);
    const landLow = y0 - ui.u(opts.miss ? 3 : 4);
    const rest = y0 - ui.u(6);

    const startAnim = (): void => {
      if (!root.scene) return;
      root.setAlpha(1);
      if (opts.crit && !reduced) {
        root.setScale(1.25);
        this.tweens.add({ targets: root, scale: 1, duration: 140, ease: 'Quad.easeOut' });
      }
      if (wobbleTarget) {
        this.tweens.add({ targets: wobbleTarget, x: ui.u(4), duration: 75, yoyo: true, repeat: 1, ease: 'Sine.easeInOut',
          onComplete: () => { if (wobbleTarget?.scene) wobbleTarget.setX(0); } });
      }
      this.tweens.add({
        targets: root, y: peak, duration: 160, ease: 'Quad.easeOut',
        onComplete: () => {
          if (!root.scene) return;
          this.tweens.add({
            targets: root, y: landLow, duration: 140, ease: 'Quad.easeIn',
            onComplete: () => {
              if (!root.scene) return;
              this.tweens.add({
                targets: root, y: rest, duration: 80, ease: 'Quad.easeOut',
                onComplete: () => {
                  if (!root.scene) return;
                  this.time.delayedCall(350, () => {
                    if (!root.scene) return;
                    this.tweens.add({
                      targets: root, y: rest - ui.u(4), alpha: 0, duration: 250, ease: 'Sine.easeOut',
                      onComplete: () => root.destroy(),
                    });
                  });
                },
              });
            },
          });
        },
      });
    };
    if (delay > 0) this.time.delayedCall(delay, startAnim);
    else startAnim();
  }

  private popupFor(effect: EffectResult, slot: number): void {
    const { targetId, kind, amount } = effect;
    if (kind === 'damage') {
      if (amount > 0) this.popup(targetId, `-${amount}`, effect.crit ? COLORS.goldBright : COLORS.paper, slot, { big: true, crit: !!effect.crit });
      else this.popup(targetId, 'Serap', COLORS.mp, slot, { big: false });
    }
    else if (kind === 'miss') this.popup(targetId, 'MELESET', COLORS.disabled, slot, { miss: true });
    else if (kind === 'debuff') this.popup(targetId, effect.status ? statusLabel(effect.status) : 'Lemah', COLORS.danger, slot, { iconId: effect.status });
    else if (kind === 'heal') this.popup(targetId, `+${amount}`, COLORS.bitterLime, slot, { big: true });
    else if (kind === 'regen') this.popup(targetId, statusLabel('regen'), COLORS.bitterLime, slot, { iconId: 'regen' });
    else if (kind === 'shield') this.popup(targetId, statusLabel('shield'), COLORS.mp, slot, { iconId: 'shield' });
    else if (kind === 'mp') this.popup(targetId, `+${amount} MP`, COLORS.mp, slot);
    else if (kind === 'buff') this.popup(targetId, effect.status ? statusLabel(effect.status) : 'Siaga', COLORS.bitterLime, slot, { iconId: effect.status });
    else if (kind === 'aegis') this.popup(targetId, statusLabel('aegis'), COLORS.goldBright, slot, { iconId: 'aegis' });
    else if (kind === 'revive') this.popup(targetId, `+${amount}`, COLORS.bitterLime, slot, { big: true });
    else if (kind === 'meteor') this.popup(targetId, amount > 0 ? `-${amount}` : 'Tertahan', amount > 0 ? COLORS.paper : COLORS.mp, slot, { big: amount > 0 });
  }

  /** VFX saat eksekusi (ayunan, rapal, pengumpulan) - sebelum dampak. */
  private fxExecute(p: PendingAction, targets: string[]): void {
    const c: string = p.command, a = p.actorId, player = this.isPlayerSide(a);
    const t0 = targets[0];
    const me = this.center(a);
    const tc = t0 ? this.center(t0) : undefined;
    const flip = player; // seni VFX menghadap kanan; pemain di kanan menghadap kiri
    if ((c === 'attack' || c === 'tebas_kembar' || c === 'pecah_zirah' || c === 'gema_takdir') && a === 'C01' && tc) this.playFx('greatsword_trail', Math.round((me.x + tc.x) / 2), tc.y, { flip });
    else if ((c === 'tarikan_bayang' || c === 'hantam_sumpah') && tc) this.playFx('hollowling_claw', tc.x, tc.y, { flip });
    else if (c === 'getah_lengket' && tc) this.playFx('torvan_leaf_bolt', me.x, me.y - 6, { target: tc, flip });
    else if (c === 'attack' && a === 'M01' && tc) this.playFx('hollowling_claw', tc.x, tc.y, { flip });
    else if (c === 'boss_sweep' && tc) this.playFx('mournfang_slash', tc.x, tc.y, { flip });
    else if (c === 'knight_thrust' && tc) this.playFx('veyrath_strike', tc.x, tc.y, { flip });
    else if (c === 'ranting_nakal' && tc) this.playFx('torvan_leaf_bolt', me.x, me.y - 6, { target: tc, flip });
    else if (c === 'bukan_aku' && t0) { const f = this.foot(t0); this.playFx('torvan_support', f.x, f.y, { flip }); }
    else if (c === 'tunas_bandel' && t0) { const f = this.foot(t0); this.playFx('forest_summon_small', f.x, f.y, { flip }); }
    // R11d: efek Velthia dari skill pixelfx (bolt mawar terbang ke target, heal, perisai cahaya, bunga penyembuh)
    else if ((c === 'velthia_pulse' || (c === 'attack' && a === 'C02')) && tc) this.travelLeadMs = this.pfx.travel('vel_bolt', { x: me.x - 10, y: me.y - 14 }, tc, { speed: 460 });
    else if (c === 'velthia_mend' && t0) { const f = this.foot(t0); this.pfx.play('vel_heal', f.x, f.y); }
    else if (c === 'velthia_ward' && t0) { const f = this.foot(t0); this.pfx.play('vel_ward', f.x, f.y, { scale: 2 }); }
    else if (c === 'velthia_bloom') for (const id of targets) { const f = this.foot(id); this.pfx.play('vel_bloom', f.x, f.y); }
    else if ((c === 'attack' || c === 'pisau_beracun') && a === 'M08' && tc) { const f = this.foot(a); this.pfx.play('dagger_flurry', f.x, f.y); }
    // R11d: Kepala Bandit pemanah: panah pixelfx ke tiap sasaran (Ayunan Lebar = seluruh barisan)
    else if ((c === 'attack' || c === 'ayunan_lebar') && a === 'M09' && targets.length) {
      this.travelLeadMs = Math.max(...targets.map((id, i) => {
        const k = this.center(id);
        return this.pfx.travel('arrow', { x: me.x + 18, y: me.y - 8 - i * 4 }, { x: k.x, y: k.y - i * 4 }, { speed: 620, delayMs: i * 90 }) + i * 90;
      }));
    }
    else if (c === 'velthia_concord') { const y = this.center('C01'); this.playFx('velthia_concord', y.x, y.y - 6, { target: { x: me.x, y: me.y - 6 }, flip }); }
    else if (c === 'keeper_stance') this.playFx('keeper_stance', me.x, me.y, { flip: false });
    else if (c === 'time_bind' && tc) this.playFx('temporal_bind', tc.x, tc.y, { flip });
    else if (c === 'seal_pulse') this.playFx('seal_pulse', me.x, me.y, { flip: false });
    else if (c === 'distortion_wave') { const k = this.partyPoint(); this.playFx('time_distortion', k.x, k.y, { flip: false }); }
    else if (c === 'fracture_mark' && tc) { this.markHold?.stop(); this.fxLog.push('fracture_mark'); this.markHold = this.fx.start('fracture_mark', tc.x, tc.y); }
    else if (c === 'phase_shift') this.playFx('phase_shift', me.x, me.y, { flip: false });
    else if (c === 'rift_lash' && tc) this.playFx('riftborn_lash', tc.x, tc.y, { flip });
    else if (c === 'rift_surge' && tc) this.playFx('riftborn_surge', tc.x, tc.y, { flip });
    else if (c === 'gravorn_heave' || c === 'gravorn_crush') { if (t0) { const f = this.foot(t0); this.playFx('gravorn_slam', f.x, f.y, { flip }); } }
    else if (c === 'meteor_call' || c === 'meteor_hold') {
      if (!this.skyHold) { const sky = this.skyPoint(); this.fxLog.push('meteor_sky_hold'); this.skyHold = this.fx.start('meteor_sky_hold', sky.x, sky.y); }
    }
    else if (c === 'chrono_charge') this.playFx('chronolith_charge', me.x, me.y - 10, { flip: false });
    else if (c === 'chrono_rewind') this.playFx('chronolith_temporal', me.x, me.y, { flip: false });
  }

  /** R11d: efek dampak pixelfx per aktor/jurus (null = tetap percikan Vfx lama). */
  private pfxImpactFor(p: PendingAction): 'vel_hit' | 'fire_burst' | 'axe_hit' | 'blade_spark' | 'arrow_hit' | null {
    const a = p.actorId, c: string = p.command;
    if (a === 'C02' && (c === 'attack' || c === 'velthia_pulse')) return 'vel_hit';
    if (a === 'C04' && (c === 'attack' || c === 'keeper_strike' || c === 'fracture_strike' || c === 'meteor_fall')) return 'fire_burst';
    if (a === 'M07' && (c === 'attack' || c === 'tebas_golok')) return 'axe_hit';
    if (a === 'M08' && (c === 'attack' || c === 'pisau_beracun')) return 'blade_spark';
    if (a === 'M09' && (c === 'attack' || c === 'ayunan_lebar')) return 'arrow_hit';
    return null;
  }

  /** VFX pada dampak per efek hasil engine. */
  private fxImpact(p: PendingAction, effects: EffectResult[], heavy: boolean): void {
    const c: string = p.command;
    if (c === 'ground_slam') { const t = effects.find(e => e.kind === 'damage'); if (t) { const f = this.foot(t.targetId); this.playFx('ground_slam_crack', f.x, Math.round(GROUND.C01 * this.view.h)); } }
    else if (c === 'chrono_slam') { const t = effects.find(e => e.kind === 'damage'); if (t) { const f = this.foot(t.targetId); this.playFx('chronolith_slam', f.x, f.y, { flip: true }); } }
    else if (c === 'chrono_sweep') { const f = this.foot('C01'); this.playFx('chronolith_slam', f.x, f.y, { flip: true, scale: 1 }); }
    if (c === 'keeper_strike' || c === 'fracture_strike') {
      const t = effects.find(e => e.kind === 'damage');
      if (t) { const k = this.center(t.targetId); this.markHold?.stop(); this.markHold = undefined; this.playFx('staff_impact', k.x, k.y, { flip: true }); if (c === 'fracture_strike') this.playFx('fracture_strike', k.x, k.y, { flip: true }); }
    }
    // R11d: dampak skill pixelfx untuk aktor ber-sprite paket GD (Velthia, Varlgrim, bandit) menggantikan percikan lama
    const pfxHit = this.pfxImpactFor(p);
    if (c === 'meteor_fall' && effects.some(e => e.kind === 'meteor' || e.kind === 'damage')) { const k = this.partyPoint(); this.pfx.play('fire_ring', k.x, k.y); }
    for (const e of effects) {
      const k = this.center(e.targetId);
      const hurt = (e.kind === 'damage' && e.amount > 0) || (e.kind === 'meteor' && e.amount > 0);
      if (hurt && pfxHit) {
        const flip = !this.isPlayerSide(e.targetId);
        const grand = pfxHit === 'fire_burst' || pfxHit === 'vel_hit';
        this.pfx.play(pfxHit, k.x, k.y + (grand ? 26 : 8), { flip, scale: grand ? 2 : 1 });
        if (pfxHit === 'blade_spark') this.pfx.play('blade_spark', k.x - 6, k.y - 4, { flip: !flip, delayMs: 110 });
      }
      else if (e.kind === 'damage' && e.amount > 0 && c !== 'ground_slam' && !c.startsWith('chrono_')) this.playFx(heavy ? 'impact_heavy' : 'impact_hit', k.x, k.y, { flip: !this.isPlayerSide(e.targetId) });
      else if (e.kind === 'damage' && e.amount > 0 && (c.startsWith('chrono_') || c === 'keeper_strike' || c === 'fracture_strike')) { if (c.startsWith('chrono_')) this.playFx('impact_hit', k.x, k.y); }
      if (e.kind === 'damage' && (e.absorbed ?? 0) > 0) this.playFx('shield_hit_spark', k.x, k.y);
      if (e.kind === 'heal' && c !== 'velthia_mend') this.playFx('heal_sparkle', k.x, k.y);
      if (e.kind === 'revive') this.playFx('heal_sparkle', k.x, k.y);
    }
  }

  private execSfx(p: PendingAction): void {
    const a = this.services.audio, c: string = p.command;
    const sfx = c === 'attack' && p.actorId === 'C01' ? 'SFX_GREATSWORD_SWING' : c === 'ground_slam' ? 'SFX_GREATSWORD_SWING'
      : c === 'ranting_nakal' || c === 'bukan_aku' || c === 'tunas_bandel' ? 'SFX_MAGIC_TORVAN'
      : c === 'velthia_ward' ? 'SFX_MAGIC_VELTHIA_SHIELD' : c === 'velthia_mend' ? 'SFX_MAGIC_VELTHIA_HEAL' : isVelthiaCommand(c) ? 'SFX_MAGIC_VELTHIA_CAST'
      : c === 'chrono_rewind' || c === 'chrono_guard' ? 'SFX_CHRONOLITH_TEMPORAL'
      : c === 'keeper_strike' || c === 'fracture_strike' ? 'SFX_VARLGRIM_STAFF_SWING' : c === 'keeper_stance' ? 'SFX_VARLGRIM_STAFF_IMPACT' : c === 'time_bind' ? 'SFX_TEMPORAL_BIND'
      : c === 'seal_pulse' || c === 'distortion_wave' ? 'SFX_TIME_DISTORTION' : c === 'fracture_mark' ? 'SFX_FRACTURE_MARK' : c === 'phase_shift' ? 'SFX_BOSS_PHASE_SHIFT'
      : c === 'meteor_call' ? 'SFX_METEOR_CHARGE' : c === 'rift_lash' || c === 'rift_surge' ? 'SFX_RIFTBORN_ATTACK' : c === 'gravorn_heave' || c === 'gravorn_crush' ? 'SFX_GRAVORN_ATTACK'
      : c === 'defend' ? 'SFX_DEFEND' : (c === 'attack' || c === 'boss_sweep' || c === 'knight_thrust') && !this.isPlayerSide(p.actorId) ? 'SFX_ENEMY_ATTACK' : null;
    if (c === 'chrono_charge') a.playSfx('SFX_CHRONOLITH_CHARGE'); else if (sfx) a.playSfx(sfx);
    if (c === 'velthia_ward') a.playSfx('SFX_SHIELD');
  }

  private async act(command: Command, targetId?: string): Promise<void> {
    if (this.locked || this.closing) return;
    const engine = this.session.engine;
    const epoch = this.epoch;
    const pending = engine.prepare(command, engine.snapshot().turn, targetId);
    if (!pending) { this.panel.say(engine.unavailable(command, targetId) ?? 'Aksi tidak tersedia.'); return; }
    const cls = actionClassFor(pending.command);
    const spec = this.fastMeteor && cls === 'meteor_telegraph' ? fastTimeline(TIMELINES[cls], 0.35) : tempoTimeline(TIMELINES[cls], cls);
    const trace: ActionTrace = { actor: pending.actorId, command: pending.command, cls, start: this.time.now, marks: {}, total: 0 };
    this.locked = true; this.panel.busy(); this.panel.clearControlHint();
    this.phase = 'anticipation';
    this.mark(trace, 'confirm');
    if (this.isPlayerSide(pending.actorId)) this.services.audio.playSfx('SFX_BATTLE_CONFIRM');
    this.panel.say(this.statusText(pending));
    await this.sleep(spec.confirm);
    if (epoch !== this.epoch) return;
    if (pending.command === 'gema_takdir') {
      const cutInStart = performance.now();
      const gemaTitle = GEMA_UI[pending.actorId]?.name ?? 'Gema Takdir';
      const ci = playGemaCutIn(this, this.ui, {
        actorId: pending.actorId,
        known: this.known,
        reducedFlashes: this.services.settings.get('reduced_flashes'),
        playSfx: sfxId => this.services.audio.playSfx(sfxId),
      });
      this.activeCutIn = ci.handle;
      await ci.promise;
      this.activeCutIn = undefined;
      if (epoch !== this.epoch) return;
      this.cutinLog.push(gemaTitle);
      this.cutinTimings.push({ name: gemaTitle, ms: Math.round(performance.now() - cutInStart) });
    }
    let reaction: Promise<void> = Promise.resolve();
    const heavy = cls === 'heavy' || cls === 'boss_special' || cls === 'boss_staff';
    const impact = (): void => {
      if (epoch !== this.epoch) return;
      const result: ImpactResult | null = engine.impact(pending.token);
      if (!result) return;
      this.phase = 'impact'; this.mark(trace, 'hitstop'); this.panel.say(result.text); this.panel.refresh(engine);
      const effects = result.effects?.length ? result.effects : [{ targetId: result.targetId, kind: result.amount > 0 ? 'damage' : 'none', amount: result.amount } as EffectResult];
      // Angka muncul TEPAT pada dampak (frame event). Slot menggeser angka bila satu target menerima beberapa efek.
      const perTarget: Record<string, number> = {};
      for (const e of effects) { const slot = perTarget[e.targetId] ?? 0; perTarget[e.targetId] = slot + 1; this.popupFor(e, slot); }
      this.fxImpact(pending, effects, heavy);
      if (result.meteor) this.onMeteorEvent(result, cls);
      if (result.phase) this.queueCallout(result.phase === 2 ? 'phase2' : 'phase3');
      const damaged = effects.filter(e => (e.kind === 'damage' || e.kind === 'meteor') && e.amount > 0);
      if (damaged.length) {
        this.playImpactSfx(pending);
        // R2c: hitstop NYATA — panggung (tween, timer, VFX) membeku 60–90 ms, 120 ms bila kritis; reaksi tampil membeku.
        const crit = damaged.some(e => e.crit);
        const stop = hitstopFor(spec, crit, this.services.settings.get('screen_shake'));
        this.freeze(stop, crit);
        if (crit) {
          if (!this.services.settings.get('reduced_flashes') && this.services.effects.flash(this, 45)) this.feel.critFlashes++;
          if (!HEAVY_CLASSES.has(cls)) this.services.effects.shake(this, 120, 0.005);
        }
        const snapshot = engine.snapshot();
        const reactions = damaged.map(e => {
          const dead = snapshot.actors.find(a => a.id === e.targetId)!.hp <= 0;
          const target = this.sprites[e.targetId]!;
          return Promise.resolve().then(() => {
            this.mark(trace, 'reaction');
            return this.play(e.targetId, dead ? ['death_start', 'defeated'] : ['hit_recoil', 'hit_recover'], undefined, dead ? undefined : spec.reaction);
          }).then(async () => {
            if (epoch !== this.epoch) return;
            if (!dead) this.setFrame(e.targetId, 'idle_a');
            else if (!this.isPlayerSide(e.targetId)) {
              // C4: setiap musuh yang mati melebur/memudar bersama bayangannya dan dikeluarkan dari panggung
              const sh = this.shadows[e.targetId];
              await new Promise<void>(resolve => this.tweens.add({
                targets: sh ? [target, sh] : [target],
                alpha: 0,
                x: target.x - 10,
                duration: 320,
                onComplete: () => { target.setVisible(false); sh?.setVisible(false); resolve(); },
              }));
            }
          });
        });
        reaction = Promise.all(reactions).then(() => undefined);
        const fx = impactFxFor({ reducedFlashes: this.services.settings.get('reduced_flashes'), screenShake: this.services.settings.get('screen_shake') }, cls);
        // meteor_fall: goyang dan kilat dikendalikan spec VFX (meteor_impact/aegis_stress); jangan digandakan di sini.
        const own = cls !== 'meteor_fall';
        const shook = own && fx.shake ? this.services.effects.shake(this, 150, 0.007) : false;
        const flashed = own && fx.flash ? this.services.effects.flash(this, 60) : false;
        this.impacts.push({ command: pending.command, turn: pending.token, shake: shook, flash: flashed });
      }
      const healed = effects.some(e => e.kind === 'heal');
      if (healed) this.services.audio.playSfx(this.healSfx(pending));
      if (result.effects?.some(e => e.kind === 'shield')) this.services.audio.playSfx('SFX_SHIELD');
      if (result.telegraph) this.telegraphed = result.telegraph.targetId;
      else if (pending.command === 'chrono_slam') this.telegraphed = null;
    };
    if (pending.command === 'meteor_fall') await this.animateMeteorFall(pending, impact, spec, trace);
    else if (pending.command === 'velthia_aegis') await this.animateAegis(pending, impact, spec, trace);
    else await this.animate(pending, impact, spec, trace);
    await reaction;
    if (epoch !== this.epoch) return;
    this.phase = 'recovery'; this.mark(trace, 'recovery');
    engine.finish(pending.token);
    // Racun / regen akhir giliran
    const ticks = engine.snapshot().ticks ?? [];
    ticks.forEach((tk, i) => {
      if (tk.kind === 'poison') { this.popup(tk.actorId, `-${tk.amount}`, COLORS.warn, i, { iconId: 'poison' }); this.playFx('status_poison', this.center(tk.actorId).x, this.center(tk.actorId).y); this.services.audio.playSfx('SFX_STATUS_POISON'); }
      else this.popup(tk.actorId, `+${tk.amount}`, COLORS.bitterLime, i, { iconId: 'regen' });
    });
    this.panel.refresh(engine);
    await this.sleep(spec.handoff);
    if (epoch !== this.epoch) return;
    this.mark(trace, 'handoff'); trace.total = Math.round(this.time.now - trace.start);
    this.traces.push(trace); if (this.traces.length > 40) this.traces.shift();
    this.nextTurn();
  }

  /** SFX dampak berdasarkan perintah dan sisi pelaku. */
  private playImpactSfx(pending: PendingAction): void {
    const a = this.services.audio;
    const c: string = pending.command;
    const player = this.isPlayerSide(pending.actorId);
    if (c === 'ground_slam') a.playSfx('SFX_GROUND_SLAM');
    else if (c === 'attack' && pending.actorId === 'C01') a.playSfx('SFX_GREATSWORD_IMPACT');
    else if (c.startsWith('chrono_')) a.playSfx('SFX_CHRONOLITH_STRIKE');
    else if (c === 'keeper_strike' || c === 'fracture_strike') a.playSfx('SFX_VARLGRIM_STAFF_IMPACT');
    else if (c === 'seal_pulse' || c === 'distortion_wave') { /* SFX_TIME_DISTORTION sudah diputar saat eksekusi */ }
    else if (c === 'rift_lash' || c === 'rift_surge' || c === 'gravorn_heave' || c === 'gravorn_crush') { /* SFX serangan musuh sudah diputar saat eksekusi */ }
    else if (!player) a.playSfx('SFX_ENEMY_ATTACK');
    a.playSfx(player ? 'SFX_ENEMY_DAMAGE' : 'SFX_DAMAGE');
  }
  private healSfx(pending: PendingAction): string {
    return pending.command === 'velthia_mend' ? 'SFX_MAGIC_VELTHIA_HEAL' : pending.command === 'tunas_bandel' ? 'SFX_MAGIC_TORVAN' : 'SFX_HEAL';
  }

  private async animate(p: PendingAction, impact: () => void, spec: TimelineSpec, trace: ActionTrace): Promise<void> {
    this.inMotion.add(p.actorId);
    try { await this.animateBody(p, impact, spec, trace); } finally { this.inMotion.delete(p.actorId); }
  }
  private async animateBody(p: PendingAction, impact: () => void, spec: TimelineSpec, trace: ActionTrace): Promise<void> {
    const id = p.actorId, c: string = p.command;
    const targets = this.targetsOf(p);
    // R8a: profil gerak per aktor+jurus (combat/motion.ts). Gema Takdir non-Yaric = rapalan, bukan terjangan.
    const motion: MotionProfile = c === 'gema_takdir' && id !== 'C01' ? { kind: 'cast', anticipation: 'rise' } : motionFor(id, c);
    const melee = c === 'ground_slam' || (isApproach(motion) && targets.length > 0 && !!this.sprites[targets[0]!]);
    // R11d: serangan dasar Velthia (bolt) & Kepala Bandit pemanah (attack, Ayunan Lebar = hujan panah) ditembakkan di tempat
    const stationaryStrike = c === 'ranting_nakal' || c === 'getah_lengket' || c === 'velthia_pulse' || c === 'chrono_sweep' || c === 'seal_pulse' || c === 'distortion_wave'
      || (c === 'attack' && (id === 'C02' || id === 'M09')) || (c === 'ayunan_lebar' && id === 'M09');
    if (melee || stationaryStrike) {
      // antisipasi (pose siap + condong/gemetar) -> windup (gerak profil) -> eksekusi (frame event = dampak) -> hitstop -> kembali
      this.mark(trace, 'anticipation');
      await Promise.all([
        this.play(id, id === 'C01' ? ['anticipation', 'attack_windup'] : ['anticipation'], undefined, spec.anticipation),
        this.anticipate(id, motion.anticipation, spec.anticipation),
      ]);
      this.mark(trace, 'windup');
      if (c === 'ground_slam') {
        await this.play(id, ['attack_contact'], undefined, spec.windup);
        this.execSfx(p);
        this.mark(trace, 'execution');
        const t = this.sprites[targets[0] ?? this.session.enemyId];
        this.vfx.setPosition(t?.x ?? this.homes[this.session.enemyId]!.x, Math.round(GROUND.C01 * this.view.h)).setVisible(true);
        await this.play('slam', ['fracture', 'crack_spread', 'slab_separates', 'slab_rises', 'slab_apex', 'slab_strikes', 'slab_descends', 'ground_settles'], frame => { if (frame === this.meta('slam').event.frame_key) impact(); }, spec.execution + spec.hitstop + 260);
        this.vfx.setVisible(false);
      } else if (stationaryStrike) {
        this.motionLog.push(`${id}:cast`); if (this.motionLog.length > 60) this.motionLog.shift();
        await this.castStep(id, spec.windup);
        this.execSfx(p); this.fxExecute(p, targets);
        this.mark(trace, 'execution');
        const pose = this.eventPose(p) ?? this.meta(id).event.frame_key;
        // R2c: dampak proyektil menunggu proyektil benar-benar tiba (dulu angka muncul saat proyektil baru lepas).
        const travelId = c === 'ranting_nakal' || c === 'getah_lengket' ? 'torvan_leaf_bolt' : null;
        // R11d: proyektil pixelfx (bolt Velthia, panah) membawa lama terbangnya sendiri dari fxExecute
        const lead = this.travelLeadMs > 0 ? this.travelLeadMs : travelId ? this.fx.travelArrivalMs(travelId) : 0;
        this.travelLeadMs = 0;
        if (lead > 0) {
          const pose$ = this.play(id, [pose], undefined, Math.max(spec.execution, lead));
          await this.sleep(lead);
          impact();
          await pose$;
        } else await this.play(id, [pose], impact, spec.execution + spec.hitstop);
      } else {
        const target = this.sprites[targets[0]!]!;
        const standOff = id === 'B01' ? 112 : id === 'B03' ? 130 : id === 'C04' ? 124 : id === 'M04' ? 96 : 76; // boss besar berhenti lebih jauh agar tubuhnya tidak menimpa target
        const x = this.isPlayerSide(id) ? target.x + (id === 'C01' ? 88 : 94) : target.x - standOff;
        // R11e: tebasan kapak pixelfx (hantaman di t=0,335 s) dimulai saat brute mendekat agar hantamannya jatuh bersama damage
        if (id === 'M07' && (c === 'attack' || c === 'tebas_golok')) {
          this.pfx.play('axe_cleave', x, this.foot(id).y, { delayMs: Math.max(0, spec.windup + 140 - 335) });
        }
        await this.windupMove(id, motion, x, spec.windup);
        this.execSfx(p); this.fxExecute(p, targets);
        this.mark(trace, 'execution');
        const strike = this.eventPose(p) ?? this.meta(id).event.frame_key;
        if (motion.kind === 'double') {
          // tebasan pertama (tanpa dampak), mundur sedikit, tebasan kedua = dampak
          await this.play(id, [strike], undefined, Math.round(spec.execution * 0.45));
          await this.tweenP(this.sprites[id]!, { x: x + this.backDir(id) * MOTION.doubleRecoilPx }, Math.round(spec.execution * 0.25), 'Quad.easeOut');
          await this.play(id, ['anticipation'], undefined, 70);
          void this.tweenP(this.sprites[id]!, { x }, 90, 'Quad.easeIn');
          await this.play(id, [strike], impact, Math.round(spec.execution * 0.55) + spec.hitstop);
        } else await this.play(id, [strike], impact, spec.execution + spec.hitstop);
      }
      this.mark(trace, 'recovery');
      const back = c !== 'ground_slam' && melee ? this.returnHome(id, motion, Math.round(spec.recovery * 0.6)) : Promise.resolve();
      await Promise.all([this.play(id, ['followthrough', 'recovery'], undefined, spec.recovery), back]);
    } else {
      // aksi non-serangan: antisipasi -> (gerak profil: rapal/teriak/bertahan/hentak/memudar) -> efek -> pemulihan
      this.mark(trace, 'anticipation');
      await Promise.all([this.play(id, ['anticipation'], undefined, spec.anticipation), this.anticipate(id, motion.anticipation, spec.anticipation)]);
      this.mark(trace, 'windup');
      await this.inPlaceMove(id, motion, Math.max(spec.windup, motion.kind === 'none' || motion.kind === 'brace' ? 0 : 160));
      this.execSfx(p); this.fxExecute(p, targets);
      this.mark(trace, 'execution');
      const pose = this.eventPose(p);
      if (pose && pose !== 'anticipation') await this.play(id, [pose], undefined, spec.execution);
      else await this.sleep(spec.execution);
      impact();
      this.mark(trace, 'recovery');
      await Promise.all([this.play(id, ['recovery'], undefined, spec.recovery), this.settleHome(id, Math.round(spec.recovery * 0.5))]);
    }
    this.setFrame(id, 'idle_a');
  }

  // ---------------------------------------------------------------- R8a: gerak serangan (translasi saja, piksel tetap utuh)

  /** Arah "mundur" di panggung: party berdiri di kanan menghadap kiri, musuh di kiri menghadap kanan. */
  private backDir(id: string): number { return this.isPlayerSide(id) ? 1 : -1; }
  private tweenP(target: Phaser.GameObjects.GameObject, props: Record<string, number>, duration: number, ease = 'Sine.easeInOut', extra: Partial<Phaser.Types.Tweens.TweenBuilderConfig> = {}): Promise<void> {
    if (duration <= 0) { Object.assign(target, props); return Promise.resolve(); }
    return new Promise(resolve => this.tweens.add({ targets: target, ...props, duration, ease, ...extra, onComplete: () => resolve() }));
  }
  /** Ancang-ancang di tempat (bersama frame anticipation). Posisi dikembalikan oleh gerak windup/settleHome. */
  private async anticipate(id: string, kind: AnticipationKind, ms: number): Promise<void> {
    const s = this.sprites[id], home = this.homes[id];
    if (!s || !home || ms <= 0) return;
    this.motionLog.push(`${id}:${kind}`); if (this.motionLog.length > 60) this.motionLog.shift();
    if (kind === 'lean_back') await this.tweenP(s, { x: home.x + this.backDir(id) * MOTION.leanBackPx }, Math.round(ms * 0.7), 'Quad.easeOut');
    else if (kind === 'rise') await this.tweenP(s, { y: home.y - MOTION.risePx }, Math.round(ms * 0.7), 'Sine.easeOut');
    else if (kind === 'tremble') {
      const reps = Math.max(1, Math.floor(ms / 90));
      await this.tweenP(s, { x: home.x + MOTION.tremblePx }, 45, 'Linear', { yoyo: true, repeat: reps - 1 });
      s.x = home.x;
    }
  }
  /** Gerak windup ke titik serang menurut profil. */
  private async windupMove(id: string, m: MotionProfile, x: number, ms: number): Promise<void> {
    const s = this.sprites[id]!, home = this.homes[id]!;
    this.motionLog.push(`${id}:${m.kind}`); if (this.motionLog.length > 60) this.motionLog.shift();
    if (m.kind === 'leap') {
      // lengkung lompat: x linear, y naik lalu turun (bayangan mengecil saat di udara, lihat update)
      const fromX = s.x, arc = MOTION.leapArcPx;
      const box = { t: 0 };
      await this.tweenP(box as unknown as Phaser.GameObjects.GameObject, { t: 1 }, ms, 'Linear', {
        onUpdate: () => { s.x = fromX + (x - fromX) * box.t; s.y = home.y - Math.round(Math.sin(Math.PI * box.t) * arc); },
      });
      s.y = home.y;
      return;
    }
    if (m.kind === 'charge') {
      // mundur selangkah sambil gemetar, lalu serbu cepat dengan bayangan sisa
      const back = this.tweenP(s, { x: home.x + this.backDir(id) * MOTION.chargeBackPx }, Math.round(ms * 0.4), 'Quad.easeOut');
      await back;
      await this.tweenP(s, { x: s.x + MOTION.tremblePx }, 40, 'Linear', { yoyo: true, repeat: 1 });
      await this.approach(id, x, Math.round(ms * 0.45), true);
      return;
    }
    if (m.kind === 'dash') { await this.approach(id, x, Math.round(ms * 0.65), true); await this.sleep(Math.round(ms * 0.2)); return; }
    s.y = home.y;
    await this.approach(id, x, ms, id === 'C01');
  }
  /** Kembali ke tempat: lompatan kecil untuk profil leap, jalan biasa untuk yang lain. */
  private async returnHome(id: string, m: MotionProfile, ms: number): Promise<void> {
    const s = this.sprites[id]!, home = this.homes[id]!;
    if (m.kind === 'leap') {
      const fromX = s.x, box = { t: 0 };
      await this.tweenP(box as unknown as Phaser.GameObjects.GameObject, { t: 1 }, ms, 'Linear', {
        onUpdate: () => { s.x = fromX + (home.x - fromX) * box.t; s.y = home.y - Math.round(Math.sin(Math.PI * box.t) * MOTION.hopBackArcPx); },
      });
    } else await this.approach(id, home.x, ms);
    s.y = home.y;
  }
  /** Rapalan jarak jauh: maju selangkah ke arah lawan, lalu menahan selama windup. */
  private async castStep(id: string, ms: number): Promise<void> {
    const s = this.sprites[id], home = this.homes[id];
    if (!s || !home) { await this.sleep(ms); return; }
    await this.tweenP(s, { x: home.x - this.backDir(id) * MOTION.castStepPx, y: home.y }, Math.round(ms * 0.6), 'Quad.easeOut');
    await this.sleep(Math.round(ms * 0.4));
  }
  /** Gerak aksi non-serangan di tempat. */
  private async inPlaceMove(id: string, m: MotionProfile, ms: number): Promise<void> {
    const s = this.sprites[id], home = this.homes[id];
    this.motionLog.push(`${id}:${m.kind}`); if (this.motionLog.length > 60) this.motionLog.shift();
    if (!s || !home) { await this.sleep(ms); return; }
    if (m.kind === 'cast') return this.castStep(id, ms);
    if (m.kind === 'shout') {
      const reps = Math.max(2, Math.floor(ms / 70));
      await this.tweenP(s, { x: home.x + MOTION.tremblePx }, 35, 'Linear', { yoyo: true, repeat: reps - 1 });
      s.x = home.x; return;
    }
    if (m.kind === 'stomp') {
      await this.tweenP(s, { y: home.y - MOTION.stompRisePx }, Math.round(ms * 0.55), 'Quad.easeOut');
      await this.tweenP(s, { y: home.y }, Math.round(ms * 0.2), 'Quad.easeIn');
      if (this.services.settings.get('screen_shake')) this.services.effects.shake(this, 120, 0.004);
      await this.sleep(Math.round(ms * 0.25)); return;
    }
    if (m.kind === 'blink') {
      await this.tweenP(s, { alpha: 0.15 }, Math.round(ms * 0.45), 'Quad.easeIn');
      s.x = home.x + this.backDir(id) * 6;
      await this.tweenP(s, { alpha: 1, x: home.x }, Math.round(ms * 0.55), 'Quad.easeOut'); return;
    }
    if (m.kind === 'brace') { s.x = home.x; s.y = home.y; }
    await this.sleep(ms);
  }
  /** Pastikan aktor kembali tepat di tempatnya (posisi & alpha) setelah gerak di tempat. */
  private settleHome(id: string, ms: number): Promise<void> {
    const s = this.sprites[id], home = this.homes[id];
    if (!s || !home || (s.x === home.x && s.y === home.y && s.alpha === 1)) return Promise.resolve();
    return this.tweenP(s, { x: home.x, y: home.y, alpha: 1 }, ms, 'Quad.easeOut');
  }
  // ---------------------------------------------------------------- Phase 8: meteor, Perlindungan, banner naskah

  /** Titik tengah barisan pemain di garis tanah (pusat perisai dan titik tabrak meteor). */
  private partyPoint(): { x: number; y: number } {
    const ids = this.alive('player');
    const pts = (ids.length ? ids : ['C01']).map(id => this.foot(id));
    return { x: Math.round(pts.reduce((n, q) => n + q.x, 0) / pts.length), y: Math.round(pts.reduce((n, q) => n + q.y, 0) / pts.length) };
  }
  /** Pusat siluet meteor yang tergantung di langit: di atas barisan pemain. */
  private skyPoint(): { x: number; y: number } {
    // siluet besar: tengah panggung agak ke kanan dan cukup rendah agar badannya tidak terpotong tepi atas
    return { x: Math.round(this.view.w * 0.55), y: Math.round(this.view.h * 0.3) };
  }

  /** Antre banner naskah (C4_BATTLE_CALLOUTS) untuk ditampilkan pada giliran pemain berikutnya. */
  private queueCallout(key: string): void {
    const c = C4_BATTLE_CALLOUTS[key];
    if (!c) return;
    this.pendingCallout = `${DISPLAY_NAMES[c.speaker] ?? ''}: "${c.text}"`;
  }

  /** Peristiwa meteor/Perlindungan dari engine: banner, penghentian efek persisten, dampak meteor. */
  private onMeteorEvent(result: ImpactResult, cls: ActionClass): void {
    const m = result.meteor!;
    if (m.event === 'call') this.queueCallout('meteor_call');
    else if (m.event === 'hold') this.queueCallout('meteor_hold');
    else if (m.event === 'aegis_cast') { if (m.source === 'surge') this.queueCallout('aegis_taught'); }
    else if (m.event === 'fall') {
      const point = this.partyPoint();
      const shield = point; // perisai berpusat di tengah garis tanah dua sekutu
      this.playFx('meteor_impact', point.x, point.y);
      this.services.audio.playSfx('SFX_METEOR_IMPACT');
      if (!m.lethal) {
        this.playFx('aegis_stress', shield.x, shield.y, { level: Math.max(1, m.stressMax) });
        this.services.audio.playSfx('SFX_AEGIS_STRESS');
        this.queueCallout('meteor_survived');
      }
      this.aegisHold?.stop(); this.aegisHold = undefined;
      this.time.delayedCall(420, () => { if (this.fx) this.playFx('meteor_aftermath', point.x, point.y); });
    }
    void cls;
  }

  /** Perlindungan: antisipasi -> muatan -> pembentukan perisai (BEDA dari Selubung Kecil) -> kontur persisten sampai meteor jatuh. */
  private async animateAegis(p: PendingAction, impact: () => void, spec: TimelineSpec, trace: ActionTrace): Promise<void> {
    const id = p.actorId, meta = this.meta(id), epoch = this.epoch;
    const me = this.center(id);
    this.mark(trace, 'anticipation');
    this.services.audio.playSfx('SFX_AEGIS_CAST');
    this.playFx('aegis_charge', me.x, me.y - 10, { flip: true });
    await this.play(id, ['anticipation'], undefined, spec.anticipation);
    this.mark(trace, 'windup');
    await this.play(id, [frameKeyFor(meta, 'special', 'anticipation')], undefined, spec.windup);
    if (epoch !== this.epoch) return;
    this.mark(trace, 'execution');
    const mid = this.partyPoint();
    this.services.audio.playSfx('SFX_AEGIS_FORM');
    this.playFx('aegis_form', mid.x, mid.y, { flip: true });
    impact();
    await this.sleep(spec.execution);
    if (epoch !== this.epoch) return;
    this.aegisHold?.stop(); this.fxLog.push('aegis_hold'); this.aegisHold = this.fx.start('aegis_hold', mid.x, mid.y);
    this.mark(trace, 'recovery');
    await this.play(id, ['recovery'], undefined, spec.recovery + spec.reaction);
    this.setFrame(id, 'idle_a');
  }

  /**
   * Meteor jatuh (sinematik utama): tongkat ditanam, siluet langit turun, tabrakan, perisai menahan/retak atau barisan tumbang,
   * debu, hening singkat. Angka dan efek berasal dari engine pada momen dampak; kamera goyang/kilat diatur spec VFX.
   */
  private async animateMeteorFall(p: PendingAction, impact: () => void, spec: TimelineSpec, trace: ActionTrace): Promise<void> {
    const id = p.actorId, meta = this.meta(id), epoch = this.epoch;
    this.mark(trace, 'anticipation');
    const sky = this.skyPoint(), ground = this.partyPoint();
    this.skyHold?.stop(); this.skyHold = undefined;
    const descentMs = spec.anticipation + spec.windup;
    this.services.audio.playSfx('SFX_METEOR_DESCENT');
    this.fxLog.push('meteor_descent');
    this.fx.play('meteor_descent', ground.x, ground.y, { from: sky, durationMs: descentMs });
    await this.play(id, [specialFrameKey(meta, 'plant')], undefined, spec.anticipation);
    this.mark(trace, 'windup');
    await this.sleep(spec.windup);
    if (epoch !== this.epoch) return;
    this.mark(trace, 'execution');
    impact();
    await this.sleep(spec.execution);
    if (epoch !== this.epoch) return;
    this.mark(trace, 'recovery');
    this.setFrame(id, 'idle_a');
    await this.sleep(spec.recovery); // hening singkat sesudah dampak
  }

  private approach(id: string, x: number, duration: number, trail = false): Promise<void> {
    let last = -Infinity;
    return new Promise(resolve => this.tweens.add({
      targets: this.sprites[id], x, duration,
      onUpdate: () => { if (trail && this.time.now - last >= 38) { last = this.time.now; this.afterimage(id); } },
      onComplete: () => resolve(),
    }));
  }

  /** R2c: bayangan sisa (afterimage) saat Yaric menerjang — salinan frame sekarang yang memudar, tanpa art baru. */
  private afterimage(id: string): void {
    const s = this.sprites[id];
    if (!s?.visible) return;
    const g = this.add.image(s.x, s.y, s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setFlipX(s.flipX)
      .setDepth(s.depth - 0.2).setAlpha(0.42).setTint(0x9fd4ff).setBlendMode(Phaser.BlendModes.ADD);
    this.feel.afterimages++;
    this.tweens.add({ targets: g, alpha: 0, duration: 210, ease: 'Quad.easeOut', onComplete: () => g.destroy() });
  }

  /** R2c hitstop: bekukan jam scene, tween, dan VFX selama `ms` (jam dinding), lalu lanjut. Kamera (goyang/kilat) tetap jalan. */
  private freeze(ms: number, crit: boolean): void {
    if (ms <= 0) return;
    this.feel.hitstops.push({ ms, crit }); if (this.feel.hitstops.length > 30) this.feel.hitstops.shift();
    if (this.freezeTimer) clearTimeout(this.freezeTimer);
    this.frozen = true;
    this.time.timeScale = 0; this.tweens.timeScale = 0; this.fx?.setPaused(true);
    this.freezeTimer = setTimeout(() => this.thaw(), ms);
  }
  private thaw(): void {
    if (this.freezeTimer) { clearTimeout(this.freezeTimer); this.freezeTimer = null; }
    if (!this.frozen) return;
    this.frozen = false;
    this.time.timeScale = 1; this.tweens.timeScale = 1; this.fx?.setPaused(false);
  }

  /** Sinkronkan God Mode dari DevModeService (dipanggil saat overlay DevMenu ditutup). */
  syncDevGodMode(): void {
    this.session?.setGodMode(this.services.dev.godMode);
    if (this.panel && this.session) this.panel.refresh(this.session.engine);
  }

  /** Mode Developer: akhiri battle saat ini dengan kemenangan instan. */
  devInstantWin(): void {
    if (!this.session || this.closing) return;
    if (!this.session.engine.devWin()) return;
    for (const id of this.session.enemyIds) {
      this.sprites[id]?.setAlpha(0).setVisible(false);
      this.shadows[id]?.setAlpha(0).setVisible(false);
    }
    this.nextTurn();
  }

  private nextTurn(): void {
    const engine = this.session.engine, state = engine.snapshot();
    this.locked = false; this.phase = 'idle';
    this.panel.refresh(engine);
    if (state.outcome) {
      this.phase = state.outcome; this.services.audio.stopBgm();
      if (state.outcome !== 'escaped') this.services.audio.playSfx(state.outcome === 'victory' ? 'SFX_VICTORY' : 'SFX_DEFEAT');
      this.skyHold?.stop(); this.aegisHold?.stop(); this.markHold?.stop(); this.skyHold = this.aegisHold = this.markHold = undefined;
      if (state.outcome === 'victory') {
        // E1: commit hasil kemenangan di awal agar tombol "Ke Judul"/tutup tab tidak membuang EXP/emas/flag!
        const beforeSnap = this.services.gameState.snapshot()!;
        const beforeLevels = Object.fromEntries(beforeSnap.party.map(id => [id, beforeSnap.rpg.characters[id]?.level ?? 1]));
        this.session.commitVictory();
        const afterSnap = this.services.gameState.snapshot()!;
        const receipt = this.session.lastReceipt ?? this.session.previewReward();
        const partySummary: VictoryMemberSummary[] = afterSnap.party.map(id => {
          const ch = afterSnap.rpg.characters[id]!;
          const floor = LEVEL_THRESHOLDS[ch.level - 1] ?? 0;
          const ceil = LEVEL_THRESHOLDS[ch.level] ?? floor;
          const expRatio = ceil > floor ? Math.min(1, Math.max(0, (ch.exp - floor) / (ceil - floor))) : 1;
          const name = id === 'C01' ? (this.known ? 'Yaric' : '???') : (id === 'C02' ? 'Velthia' : 'Torvan');
          return { id, name, beforeLevel: beforeLevels[id] ?? ch.level, afterLevel: ch.level, expRatio };
        });
        this.panel.result('victory', receipt, { partySummary });
        // R11c: pose kemenangan untuk aktor party yang atlasnya punya sekuens `victory` (Velthia) dan masih berdiri
        for (const a of state.actors) {
          if (a.hp > 0 && this.isPlayerSide(a.id) && this.sprites[a.id] && this.meta(a.id).sequences?.victory) void this.play(a.id, ['victory']);
        }
        return;
      }
      const defeatC4 = state.outcome === 'defeat' && this.encounter === 'varlgrim';
      const defeatHint = defeatC4 ? C4_BATTLE_CALLOUTS.defeat_hint?.text : undefined;
      this.panel.result(state.outcome, null,
        { phaseRetry: state.outcome === 'defeat' && this.session.canRetryFromPhase, ...(defeatHint ? { hint: defeatHint } : {}) }); return;
    }
    if (engine.current.side === 'enemy') { void this.act(enemyAI(engine.current)); return; }
    this.panel.show(engine);
    const hint = intentHint(state.actors.find(a => a.side === 'enemy' && a.hp > 0) ?? state.actors.find(a => a.side === 'enemy')!, { aegisCovered: aegisStatus(state).covered });
    const callout = this.pendingCallout; this.pendingCallout = null;
    if (callout) this.calloutLog.push(callout);
    if (callout) this.panel.say(hint ? `${callout}\n${hint}` : callout);
    else if (hint) this.panel.say(hint);
    else if (state.turn === 1) this.panel.say(this.encounter === 'mournfang' ? 'Amati gerak tanduknya sebelum sapuan berat.' : 'Pilih Serang untuk menyerang musuh.');
    else if (engine.current.hp < engine.current.stats.HP) this.panel.say('HP berkurang. Item: Potion. Bertahan: kurangi kerusakan.');
  }

  /** R5c: aura elit menempel pada titik pangkal siluet sprite (pivot atlas + anchor), hilang saat tumbang. */
  private syncAuras(): void {
    const actors = this.session?.engine.snapshot().actors ?? [];
    for (const [id, aura] of Object.entries(this.auras)) {
      const s = this.sprites[id];
      const spec = (ELITE_AURA as Record<string, { anchor: [number, number] }>)[id]!;
      if (!s) continue;
      const meta = this.meta(id);
      const alive = (actors.find(a => a.id === id)?.hp ?? 0) > 0;
      aura.setPosition(Math.round(s.x + (spec.anchor[0] - s.originX * meta.frame_size[0]) * s.scaleX), Math.round(s.y + (spec.anchor[1] - s.originY * meta.frame_size[1]) * s.scaleY));
      // R8a: aura mengikuti siluet pose idle (R5c); saat pose serang/antisipasi siluetnya tidak cocok -> pudar halus.
      const f = String(s.frame.name), idlePose = f === String(meta.frames.idle_a?.index_0_based) || f === String(meta.frames.idle_b?.index_0_based);
      const k = (aura.getData('k') as number | undefined) ?? 1;
      const nk = idlePose ? Math.min(1, k + 0.12) : Math.max(0, k - 0.25);
      aura.setData('k', nk);
      aura.setVisible(s.visible && alive && nk > 0.02).setAlpha(s.alpha * nk).setScale(s.scaleX, s.scaleY);
    }
  }
  override update(_time: number, delta: number): void {
    if (this.services && !document.hidden) this.services.gameState.tick(delta / 1000);
    if (!this.sprites) return;
    this.syncAuras();
    // penanda giliran aktif dan target mengikuti sprite
    const engine = this.session?.engine;
    const state = engine?.snapshot();
    const activeId = state && !state.outcome && !this.locked && this.phase === 'idle' && engine.current.side === 'player' ? engine.current.id : null;
    const place = (caret: Phaser.GameObjects.Triangle, id: string | null): void => {
      const s = id ? this.sprites[id] : undefined;
      caret.setVisible(!!s && s.alpha > 0.5);
      if (s && id) {
        const meta = this.meta(id);
        const worldTop = s.y + (this.measureIdleFoot(id).topY - s.originY * meta.frame_size[1]);
        caret.setPosition(Math.round(s.x), Math.round(worldTop - 6));
      }
    };
    place(this.activeCaret, activeId && this.panel.mode !== 'target' ? activeId : null);
    place(this.targetCaret, this.panel.mode === 'target' ? this.targetId : this.telegraphed);
    // B8: bayangan mengikuti posisi X sprite setiap frame (saat menyerang/mundur)
    for (const [id, s] of Object.entries(this.sprites)) {
      const sh = this.shadows[id];
      if (sh && sh.visible) {
        sh.setX(Math.round(s.x));
        // R8a: bayangan mengecil saat aktor melompat (lengkung leap)
        const air = this.homes[id] ? Math.max(0, this.homes[id]!.y - s.y) : 0;
        sh.setScale(air > 4 ? Math.max(0.5, 1 - air / 90) : 1);
      }
    }
    this.applyConditions(state);
    if (this.locked || this.phase !== 'idle') return;
    const deadIds = new Set(state?.actors.filter(a => a.hp <= 0).map(a => a.id) ?? []);
    for (const id of Object.keys(this.sprites)) {
      if (deadIds.has(id)) continue; // C4: aktor yang mati/KO tidak memutar animasi idle
      if (id === 'C04' && this.skyHold) { const k = specialFrameKey(this.meta(id), 'raise'); if (this.sprites[id]!.frame.name !== String(this.meta(id).frames[k]?.index_0_based)) this.setFrame(id, k); continue; }
      const idle = this.idle[id] ??= { elapsed: 0, frame: 'idle_a' };
      idle.elapsed += delta;
      const breath = this.condFx[id]?.state.low ? CONDITION.lowBreath : 1; // R2c: napas lebih lambat saat sekarat
      const meta = this.meta(id);
      if (idle.elapsed >= (meta.frames[idle.frame]?.duration_ms ?? 600) * breath) {
        // R11c: napas multi-frame (sequences.idle_loop) bila atlas punya; selain itu idle_a <-> idle_b seperti dulu
        const loop = idleLoop(meta), at = loop.indexOf(idle.frame);
        idle.elapsed = 0; idle.frame = loop[(at + 1) % loop.length]!; this.setFrame(id, idle.frame);
      }
    }
  }

  /**
   * R2c (§8.4 C6): idle per kondisi lewat tint/overlay/offset — tanpa gambar ulang sprite.
   * HP <30%: kedip merah + terhuyung + napas lambat · Racun: tint hijau + gelembung · Stun: bintang berputar + miring ·
   * SPD↓: merunduk + tint biru · KO: pose jatuh (frame `defeated`) + redup.
   */
  private applyConditions(state: ReturnType<BattleEngineLike['snapshot']> | undefined): void {
    if (!state) return;
    const now = this.time.now;
    const reduced = this.services.settings.get('reduced_flashes');
    for (const a of state.actors) {
      const s = this.sprites[a.id];
      if (!s) continue;
      const c = conditionOf(a);
      const fx = this.condFx[a.id] ??= { stars: [], bubbleAt: 0, state: c, angle: 0, crouch: 0 };
      fx.state = c;
      const gone = a.side === 'enemy' && a.hp <= 0;
      // tint (kedip merah sekarat diredam jadi tint tetap bila Reduced Flashes)
      const tint = gone ? CONDITION.tint.none : reduced && c.low ? CONDITION.tint.low : conditionTint(c, now);
      if (tint === CONDITION.tint.none) { if (s.isTinted) s.clearTint(); } else s.setTint(tint);
      // miring saat Stun
      fx.angle = c.stun ? (this.isPlayerSide(a.id) ? CONDITION.stunAngle : -CONDITION.stunAngle) : 0;
      if (s.angle !== fx.angle) s.setAngle(fx.angle);
      // merunduk saat SPD↓ (y), terhuyung saat sekarat (x, hanya saat menunggu perintah)
      const home = this.homes[a.id];
      fx.crouch = c.slow ? CONDITION.crouchPx : 0;
      if (home && a.hp > 0 && !this.inMotion.has(a.id)) {
        s.y = home.y + fx.crouch;
        if (this.phase === 'idle' && !this.locked) s.x = home.x + staggerOffset(c, now, a.id.charCodeAt(1) * 431);
      }
      // bintang Stun
      const want = c.stun && !gone ? 3 : 0;
      while (fx.stars.length < want) fx.stars.push(this.add.image(0, 0, this.condStarTexture()).setDepth(7));
      while (fx.stars.length > want) fx.stars.pop()!.destroy();
      if (want) {
        const head = this.headWorld(a.id) ?? { x: s.x, y: s.y - 40 };
        fx.stars.forEach((star, i) => {
          const th = (now / 1000) * Math.PI * 2 * 0.7 + (i * Math.PI * 2) / want;
          star.setPosition(Math.round(head.x + Math.cos(th) * 9), Math.round(head.y - 3 + Math.sin(th) * 2.5)).setDepth(s.depth + (Math.sin(th) > 0 ? 0.3 : -0.3));
        });
      }
      // gelembung Racun
      if (c.poison && !gone && now >= fx.bubbleAt) {
        fx.bubbleAt = now + CONDITION.bubbleEveryMs * (reduced ? 2 : 1);
        const head = this.headWorld(a.id) ?? { x: s.x, y: s.y - 40 };
        const bx = Math.round(head.x + (Math.random() - 0.5) * 14), by = Math.round(head.y + 8 + Math.random() * 16);
        const b = this.add.rectangle(bx, by, 2, 2, Math.random() < 0.5 ? 0x9be08a : 0xc8f0a0, 0.9).setOrigin(0).setDepth(s.depth + 0.4);
        this.tweens.add({ targets: b, y: by - 10, alpha: 0, duration: 680, ease: 'Sine.easeOut', onComplete: () => b.destroy() });
      }
    }
  }

  /** Tekstur bintang piksel 5×5 (dibuat sekali). */
  private condStarTexture(): string {
    const key = 'battle-cond-star';
    if (this.textures.exists(key)) return key;
    const t = this.textures.createCanvas(key, 5, 5)!;
    const ctx = t.getContext();
    ctx.fillStyle = '#f4d46a';
    for (const [x, y] of [[2, 0], [2, 1], [0, 2], [1, 2], [3, 2], [4, 2], [2, 3], [2, 4]]) ctx.fillRect(x!, y!, 1, 1);
    ctx.fillStyle = '#fff6d8'; ctx.fillRect(2, 2, 1, 1);
    t.refresh();
    return key;
  }

  /**
   * Probe visibilitas untuk QA: kotak sprite pada layar (piksel kanvas) beserta status render. Dipakai uji browser yang
   * membandingkan tangkapan layar dengan/tanpa sprite (bukti piksel nyata, bukan sekadar objek ada di memori).
   */
  qaProbe(id: string): { x: number; y: number; w: number; h: number; visible: boolean; alpha: number; depth: number; frame: string; texture: string } | null {
    const s = this.sprites?.[id];
    if (!s) return null;
    const cam = this.cameras.main;
    const b = s.getBounds();
    return { x: (b.x - cam.worldView.x) * cam.zoom, y: (b.y - cam.worldView.y) * cam.zoom, w: b.width * cam.zoom, h: b.height * cam.zoom,
      visible: s.visible, alpha: s.alpha, depth: s.depth, frame: String(s.frame.name), texture: s.texture.key };
  }
  qaHide(id: string, hidden: boolean): void { this.sprites[id]?.setVisible(!hidden); }
  /** QA saja (dipanggil lewat `?qa=1`): atur HP satu aktor tanpa memainkan seluruh pertarungan. */
  qaPatchHp(id: string, hp: number): void {
    const snap = this.session.engine.snapshot();
    const a = snap.actors.find(x => x.id === id);
    if (!a) return;
    a.hp = Math.max(0, Math.min(a.stats.HP, Math.round(hp)));
    this.session.engine.restore(snap);
    this.panel.refresh(this.session.engine);
  }

  /** QA saja (dipanggil lewat `?qa=1`): atur gauge Gema Takdir satu aktor (mis. ke 100) untuk menguji cut-in Gema. */
  qaPatchGema(id: string, value: number): void {
    const snap = this.session.engine.snapshot();
    const a = snap.actors.find(x => x.id === id);
    if (!a) return;
    a.gema = Math.max(0, Math.min(GEMA.max, Math.round(value)));
    this.session.engine.restore(snap);
    this.panel.refresh(this.session.engine);
    if (!this.locked && this.panel.mode === 'main' && this.session.engine.current?.id === id) {
      this.panel.show(this.session.engine);
    }
  }
  private async runPostVictoryNewMoves(queue: PendingMoveEntry[]): Promise<void> {
    const epoch = this.epoch;
    if (queue.some(q => q.charId === 'C01')) {
      this.kokBisaLog++;
      const kb = playYaricKokBisa(this, this.ui, {
        sprite: this.sprites.C01,
        getHeadUi: () => this.actorHeadUi('C01'),
        known: this.known,
        reducedFlashes: this.services.settings.get('reduced_flashes'),
        playSfx: sfxId => this.services.audio.playSfx(sfxId),
        setInput: fn => { this.newMoveInput = fn; },
      });
      this.activeNewMove = kb.handle;
      await kb.promise;
      this.activeNewMove = undefined;
      this.newMoveInput = null;
      if (epoch !== this.epoch || this.closing) return;
    }

    for (const entry of queue) {
      const snap = this.services.gameState.snapshot()!;
      const ch = snap.rpg.characters[entry.charId];
      const pendingId = ch?.pendingMoves[0];
      if (!ch || !pendingId) continue;
      if (ch.moves.length < MAX_ACTIVE_MOVES) {
        const res = resolvePendingMove(snap, entry.charId, null);
        if (res.ok) this.services.gameState.apply(res);
        continue;
      }
      const screen = new NewMoveScreen(this, this.ui, {
        charId: entry.charId,
        moveId: pendingId,
        known: this.known,
        getSnapshot: () => this.services.gameState.snapshot()!,
        applyRpgResult: res => { this.services.gameState.apply(res); },
        playSfx: sfxId => this.services.audio.playSfx(sfxId),
        setInput: fn => { this.newMoveInput = fn; },
      });
      this.activeNewMove = screen;
      await screen.promise;
      this.activeNewMove = undefined;
      this.newMoveInput = null;
      if (epoch !== this.epoch || this.closing) return;
    }

    this.closing = true;
    this.services.router.goto(this, SCENE_KEYS.World, undefined, { transition: 'return' });
  }

  /** QA saja (dipanggil lewat `?qa=1`): tambah status pada satu aktor untuk memverifikasi ikon status. */
  qaPatchStatus(id: string, statusId: StatusId, turns = 3): void {
    this.session.engine.addStatus(id, statusId, turns);
    this.panel.refresh(this.session.engine);
  }
  /** QA saja (dipanggil lewat `?qa=1`): picu popup battle langsung untuk menguji animasi & tampilan popup. */
  qaTriggerPopup(effect: EffectResult, slot = 0): void {
    this.popupFor(effect, slot);
  }
  /** QA saja (dipanggil lewat `?qa=1`): paksa serangan pemain kena & kritis untuk menguji hitstop/kilat kritis. */
  qaForceCrit(on: boolean): void { this.session.engine.qaForceCrit = on; }

  debugState(): Record<string, unknown> {
    return { ...this.session.engine.snapshot(), encounter: this.encounter, locked: this.locked, phase: this.phase, menu: this.panel.mode,
      sprites: Object.fromEntries(Object.entries(this.sprites).map(([id, s]) => [id, { x: s.x, y: s.y, footY: s.y + (1 - s.originY) * this.meta(id).frame_size[1] - 1, groundY: this.groundY[id], frame: s.frame.name, originX: s.originX, originY: s.originY, alpha: s.alpha }])),
      enemyShadow: { x: this.enemyShadow.x, alpha: this.enemyShadow.alpha },
      vfx: { visible: this.vfx.visible, frame: this.vfx.frame.name }, history: this.history.slice(-150),
      fx: { active: this.fx.active(), running: this.fx.running(), played: this.fxLog.slice(-40) }, telegraphed: this.telegraphed,
      impacts: this.impacts.slice(-30), traces: this.traces.slice(-20), motions: this.motionLog.slice(-40), pfx: this.pfx?.log.slice(-30) ?? [], homes: { ...this.homes },
      calloutLog: this.calloutLog.slice(-12),
      cutinLog: this.cutinLog.slice(-12),
      cutinTimings: this.cutinTimings.slice(-12),
      newMove: { started: this.newMoveStarted, kokBisaCount: this.kokBisaLog },
      feel: { ...this.feel, hitstops: this.feel.hitstops.slice(-12), frozen: this.frozen },
      condition: Object.fromEntries(Object.entries(this.condFx).map(([id, f]) => [id, { ...f.state, stars: f.stars.length, angle: f.angle, crouch: f.crouch }])),
      meteorFx: { sky: !!this.skyHold, aegis: !!this.aegisHold, callout: this.pendingCallout, aegisStatus: aegisStatus(this.session.engine.snapshot()), canRetryFromPhase: this.session.canRetryFromPhase },
      stage: { id: this.stageId, zoom: this.cameras.main.zoom, w: this.view.w, h: this.view.h },
      effects: { shake: this.cameras.main.shakeEffect.isRunning, flash: this.cameras.main.flashEffect.isRunning } };
  }
}
