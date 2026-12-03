import Phaser from 'phaser';
import { ENDING, continueIntoEnding } from '../ending/progress';
import { COLORS, css } from '../config/palette';
import { SCENE_KEYS } from '../data/ids';
import { getServices, type Services } from '../systems/Services';
import { MenuList, type MenuItem } from '../../ui/components/MenuList';
import { Ui, TYPE, bindRelayout } from '../../ui/kit/ui';
import { battleFrame } from '../../ui/components/frame';
import { SPRITE_KEYS } from '../data/assetPaths';
import { type PixelLayer, titleArtSize, titleGeometry, paintSky, paintClouds, paintMountains, paintCity, paintForest, paintMist, paintForeground } from './titleArt';

type TitleAction = 'new' | 'continue' | 'settings' | 'controls' | 'replay';

const NO_SAVE_HINT = 'Belum ada data simpan.';

/**
 * Title Screen (R5a, B9/K10): SATU komposisi pixel art — senja di atas Aveloria dilihat dari bukit, Yaric dan Velthia
 * berdiri membelakangi pemain (atlas eksplorasi Phase 10), judul di langit, menu berbingkai UI kit di lembah kanan.
 * Semua lapisan dilukis di titleArt.ts pada resolusi art yang sama lalu dibesarkan dengan kelipatan bulat, jadi tidak
 * ada lagi siluet crop referensi, busur, atau teks lime yang terasa "ditempel" di atas latar.
 */
export class TitleScene extends Phaser.Scene {
  private services!: Services;
  private ui!: Ui;
  private menu!: MenuList;
  private status!: Phaser.GameObjects.Text;
  private statusTimer?: Phaser.Time.TimerEvent;
  private releaseInput?: () => void;
  private texKeys: string[] = [];
  private buildCount = 0;
  /** QA: geometri adegan terakhir (koordinat art + skala bulat). */
  private sceneInfo: { k: number; aw: number; ah: number; yaric: { x: number; y: number }; velthia: { x: number; y: number }; layers: number } | null = null;
  private focusId?: string;

  constructor() {
    super(SCENE_KEYS.Title);
  }

  create(): void {
    this.services = getServices(this);
    const { router, input, audio, settings } = this.services;
    this.ui = new Ui(this);
    router.arrive(this);
    this.build(true);
    bindRelayout(this, () => { this.focusId = this.menu?.focusedItem.id; this.build(false); });

    this.releaseInput = input.pushLayer('title', (e) => {
      const mapped = e.intent === 'left' ? 'up' : e.intent === 'right' ? 'down' : e.intent;
      this.menu.handleIntent({ ...e, intent: mapped });
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.releaseInput?.();
      this.clearTextures();
    });

    // Local review shortcut: non-saving replay of a QA Chapter IV fixture, once per page load.
    if (import.meta.env.DEV && new URLSearchParams(location.search).get('preview') === 'ending' && new URLSearchParams(location.search).has('qa') && !this.registry.get('ending.preview.used')) {
      this.registry.set('ending.preview.used', true);
      this.time.delayedCall(250, () => {
        const api = (window as unknown as { __tfbt: { qa: { chapter4(stage: string, battle: undefined, opts: { endingPreview: boolean }): void } } }).__tfbt;
        api.qa.chapter4('complete', undefined, { endingPreview: true });
      });
    }

    // Audio dimulai hanya setelah input pemain; tanpa file komposer -> senyap, tanpa error.
    audio.playBgm('BGM_TITLE');

    if (settings.recoveredFromCorruption) {
      this.setStatus('Pengaturan tersimpan rusak; memakai bawaan.', COLORS.warn, 4000);
    }
  }

  private build(intro: boolean): void {
    const ui = this.ui;
    const { saves } = this.services;
    this.cameras.main.setBackgroundColor(COLORS.night);
    this.paintScene();
    this.paintTitle(intro);

    const hasSave = saves.hasValidSave();
    const items: (MenuItem & { action: TitleAction })[] = [
      { id: 'new', action: 'new', label: 'Mulai Baru' },
      { id: 'continue', action: 'continue', label: 'Lanjut', disabled: !hasSave, disabledHint: NO_SAVE_HINT },
      ...(saves.latestValid()?.data.flags[ENDING.complete] || this.services.gameState.hasFlag(ENDING.complete) ? [{ id: 'replay', action: 'replay' as const, label: 'Putar Ulang Akhir' }] : []),
      { id: 'settings', action: 'settings', label: 'Pengaturan' },
      { id: 'controls', action: 'controls', label: 'Panduan Kontrol' },
    ];
    // Menu berbingkai (bingkai emas kusam UI battle) di lembah kanan, seimbang dengan dua tokoh di bukit kiri.
    const rowH = 30;
    const panel = { x: 660, y: 300, w: 232, h: items.length * rowH + 30 };
    const firstMenuObject = this.children.list.length;
    battleFrame(ui, panel.x, panel.y, panel.w, panel.h, { depth: 19, alpha: 0.94 });
    this.menu = new MenuList(this, {
      ui,
      x: panel.x + 22,
      y: panel.y + 15,
      width: panel.w - 44,
      rowHeight: rowH,
      align: 'left',
      family: 'display',
      size: 15,
      depth: 20,
      cursor: 'arrow',
      items,
      initialId: this.focusId,
      onConfirm: (item) => this.activate((item as (typeof items)[number]).action),
      onDisabledConfirm: (item) => this.setStatus(item.disabledHint ?? '', COLORS.warn, 2500),
      onFocusChange: (item) => {
        if (item.disabled) this.setStatus(item.disabledHint ?? '', COLORS.warn);
        else this.resetStatus();
      },
    });

    this.status = ui.text(panel.x + panel.w / 2, panel.y + panel.h + 8, '', { size: TYPE.small, originX: 0.5, color: COLORS.paperDim, depth: 20 });
    this.resetStatus();
    ui.text(24, ui.dh - 26, '↑ ↓  pilih        Enter  mulai', { size: TYPE.tiny, color: COLORS.plumMist, depth: 20 });
    ui.text(ui.dw - 24, ui.dh - 26, 'F9  Mode Developer', { size: TYPE.tiny, originX: 1, color: COLORS.plumMist, depth: 20 });

    if (intro) {
      this.cameras.main.fadeEffect.reset();
      this.cameras.main.fadeIn(1300, 8, 5, 12);
      const menuObjs = this.children.list.slice(firstMenuObject) as unknown as Phaser.GameObjects.Components.Alpha[];
      for (const o of menuObjs) {
        const target = o.alpha;
        o.setAlpha(0);
        this.tweens.add({ targets: o, alpha: target, duration: 900, delay: 1100, ease: 'Sine.easeOut' });
      }
    }
  }

  private activate(action: TitleAction): void {
    const { router, gameState, saves } = this.services;
    switch (action) {
      case 'new':
        // New Game hanya menyiapkan state di memori; tidak menulis atau menimpa save apa pun.
        gameState.startNewGame();
        this.services.checkpoints.reset();
        router.goto(this, SCENE_KEYS.World);
        break;
      case 'continue': {
        const latest = saves.latestValid();
        if (!latest) return this.setStatus(NO_SAVE_HINT, COLORS.warn, 2500);
        gameState.load(latest.data);
        this.services.checkpoints.reset();
        router.goto(this, continueIntoEnding(latest.data) ? SCENE_KEYS.Ending : SCENE_KEYS.World);
        break;
      }
      case 'replay': {
        const latest = saves.latestValid();
        if (!gameState.hasFlag(ENDING.complete) && latest?.data.flags[ENDING.complete]) gameState.load(latest.data);
        if (gameState.hasFlag(ENDING.complete)) router.goto(this, SCENE_KEYS.Ending, { replay: true });
        break;
      }
      case 'settings':
        router.openOverlay(this, SCENE_KEYS.Settings);
        break;
      case 'controls':
        router.openOverlay(this, SCENE_KEYS.Controls);
        break;
    }
  }

  private resetStatus(): void {
    this.statusTimer?.remove();
    const { settings } = this.services;
    if (!settings.isPersistent) {
      this.status.setText('Penyimpanan browser tidak tersedia.').setColor(css(COLORS.warn));
    } else {
      this.status.setText('');
    }
  }

  /** QA: render the real storage notice against the completed Title's five-row menu. */
  qaStorageNotice(): void { this.setStatus('Penyimpanan browser tidak tersedia.', COLORS.warn); }

  private setStatus(msg: string, color: number, clearAfterMs?: number): void {
    this.statusTimer?.remove();
    this.status.setText(msg).setColor(css(color));
    if (clearAfterMs) {
      this.statusTimer = this.time.delayedCall(clearAfterMs, () => {
        const f = this.menu.focusedItem;
        if (f.disabled) this.setStatus(f.disabledHint ?? '', COLORS.warn);
        else this.resetStatus();
      });
    }
  }

  // ------------------------------------------------------------------ latar

  private clearTextures(): void {
    for (const k of this.texKeys) if (this.textures.exists(k)) this.textures.remove(k);
    this.texKeys = [];
  }

  /** Lapisan PixelLayer -> tekstur kanvas -> gambar skala bulat k (nearest; config pixelArt). */
  private layerImage(L: PixelLayer, k: number, depth: number, x = 0): Phaser.GameObjects.Image {
    const key = `title-art-${++this.buildCount}`;
    const tex = this.textures.createCanvas(key, L.w, L.h)!;
    const ctx = tex.getContext();
    const img = ctx.createImageData(L.w, L.h);
    img.data.set(L.data);
    ctx.putImageData(img, 0, 0);
    tex.refresh();
    this.texKeys.push(key);
    return this.add.image(x, 0, key).setOrigin(0, 0).setScale(k).setDepth(depth);
  }

  /** Lapisan selebar 2× layar yang melayang ke kiri tanpa sambungan (dua salinan berurutan). */
  private drift(L: PixelLayer, k: number, depth: number, seconds: number, alpha = 1): void {
    const span = L.w * k;
    const a = this.layerImage(L, k, depth).setAlpha(alpha);
    const key = a.texture.key;
    const b = this.add.image(span, 0, key).setOrigin(0, 0).setScale(k).setDepth(depth).setAlpha(alpha);
    this.tweens.add({ targets: [a, b], x: `-=${span}`, duration: seconds * 1000, repeat: -1, onRepeat: () => { a.x = 0; b.x = span; } });
  }

  /** Key art: langit, awan, gunung, kota, hutan, kabut, bukit depan, dua tokoh, kedip bintang/jendela, kunang-kunang. */
  private paintScene(): void {
    this.clearTextures();
    const { pixelWidth, pixelHeight } = this.ui.layout;
    const { k, aw, ah } = titleArtSize(pixelWidth, pixelHeight);
    const g = titleGeometry(aw, ah);
    const calm = !!this.services.settings.get('reduced_flashes');
    let seed = 7;
    const rnd = (): number => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

    this.layerImage(paintSky(g), k, -20);
    this.drift(paintClouds(g, 3, ah * 0.31, 4), k, -19, 520);
    this.drift(paintClouds(g, 4, ah * 0.43, 4), k, -18.5, 360);
    this.layerImage(paintMountains(g), k, -18);
    const city = paintCity(g);
    this.layerImage(city.layer, k, -17);
    this.layerImage(paintForest(g), k, -16);
    this.drift(paintMist(g), k, -15.5, 240);
    this.layerImage(paintForeground(g), k, -15);

    // bintang & jendela yang berkedip pelan (Reduced Flashes: diam)
    const dot = (x: number, y: number, color: number, alpha: number, depth: number): Phaser.GameObjects.Rectangle =>
      this.add.rectangle(x * k, y * k, k, k, color, alpha).setOrigin(0, 0).setDepth(depth);
    for (let i = 0; i < 9; i++) {
      const s = dot(Math.floor(rnd() * aw), Math.floor(rnd() ** 1.5 * g.horizon * 0.5), 0xe6dcf0, 0.85, -19.8);
      if (!calm) this.tweens.add({ targets: s, alpha: 0.12, duration: 1800 + rnd() * 2600, yoyo: true, repeat: -1, delay: rnd() * 2500, ease: 'Sine.easeInOut' });
    }
    city.windows.filter((_, i) => i % 3 === 0).forEach((w) => {
      const s = dot(w.x, w.y, 0xfff0b0, 0, -16.9);
      if (!calm) this.tweens.add({ targets: s, alpha: 0.9, duration: 900 + rnd() * 1400, yoyo: true, repeat: -1, delay: rnd() * 4000, hold: 600, ease: 'Sine.easeInOut' });
    });

    // Yaric & Velthia membelakangi pemain di pelataran bukit (atlas eksplorasi Phase 10, skala art yang sama)
    const figure = (key: string, anim: string, frames: number[], at: { x: number; y: number }): void => {
      if (!this.textures.exists(key)) return;
      if (!this.anims.exists(anim)) this.anims.create({ key: anim, frames: frames.map(f => ({ key, frame: f })), frameRate: 3, repeat: -1 });
      this.add.ellipse(at.x * k, at.y * k, 16 * k, 4 * k, 0x07050a, 0.45).setDepth(-14.9);
      this.add.sprite(at.x * k, at.y * k, key, frames[0]).setOrigin(0.5, 47 / 48).setScale(k).setDepth(-14.5).play({ key: anim, startFrame: Math.floor(rnd() * frames.length) });
    };
    figure(SPRITE_KEYS.yaric, 'title-yaric-back', [28, 29, 30, 31, 30, 29], g.yaric);
    figure('C02_CITY_EXPLORE', 'title-velthia-back', [18, 21, 22, 23], g.velthia);

    // kunang-kunang / serbuk cahaya senja melayang di depan bukit
    if (!calm) for (let i = 0; i < 12; i++) {
      const x = aw * (0.08 + rnd() * 0.5), y = ah * (0.6 + rnd() * 0.3);
      const m = this.add.rectangle(x * k, y * k, k, k, rnd() > 0.5 ? 0xf2c879 : 0xd9918a, 0).setOrigin(0, 0).setDepth(-14).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: m, y: (y - 14 - rnd() * 18) * k, x: (x + (rnd() - 0.5) * 16) * k, alpha: { from: 0, to: 0.9 }, duration: 3600 + rnd() * 3000, yoyo: true, repeat: -1, delay: rnd() * 4000, ease: 'Sine.easeInOut' });
    }
    this.sceneInfo = { k, aw, ah, yaric: g.yaric, velthia: g.velthia, layers: this.texKeys.length };
  }

  /** QA hook: geometri adegan judul. */
  qaSceneInfo(): typeof this.sceneInfo { return this.sceneInfo; }

  private paintTitle(intro: boolean): void {
    const ui = this.ui;
    const cx = ui.dw / 2;
    const shadow = (t: Phaser.GameObjects.Text): void => { t.setShadow(0, ui.u(2), '#07040b', 0, false, true); };
    const a = ui.text(cx, 30, 'THE FATE', { family: 'display', weight: '700', size: TYPE.title, originX: 0.5, color: COLORS.paper, depth: 20 });
    (a as unknown as { setLetterSpacing(n: number): void }).setLetterSpacing(ui.u(6));
    shadow(a);
    const b = ui.text(cx, 100, 'BEYOND TIME', { family: 'display', weight: '600', size: 19, originX: 0.5, color: COLORS.goldBright, depth: 20 });
    (b as unknown as { setLetterSpacing(n: number): void }).setLetterSpacing(ui.u(12));
    shadow(b);
    const rule = ui.motif(cx, 136, 120, 12, 20);
    if (intro) {
      for (const o of [a, b, ...rule]) {
        o.setAlpha(0);
        this.tweens.add({ targets: o, alpha: 1, duration: 1400, delay: 600, ease: 'Sine.easeOut' });
      }
    }
  }
}
