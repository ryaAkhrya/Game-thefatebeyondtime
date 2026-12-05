import Phaser from 'phaser';
import { PIXELFX_SHEETS, type PixelFxId, type PixelFxSheet } from './pixelFxSheets';
import { pixelFxDurationMs, pixelFxSheet, pixelFxTravelMs } from './pixelFxTiming';

export { pixelFxDurationMs, pixelFxSheet, pixelFxTravelMs };

/**
 * R11d: pemutar efek battle dari skill pixelfx (sheet grid hasil web/scripts/vfx/pixelfx_r11d.mjs). Terpisah dari sistem
 * Vfx lama (atlas palet tertutup alfa keras): efek pixelfx membawa pendar transparan supaya halus.
 * Semua sprite efek ada di kamera panggung (depth < 20, sama dengan Vfx lama) dan dihancurkan setelah selesai.
 * Seni pixelfx menghadap KANAN; `flip` mencerminkan (pemain di kanan menghadap kiri).
 */
export interface PixelFxPlay { flip?: boolean; scale?: number; depth?: number; delayMs?: number }
export interface PixelFxTravel extends PixelFxPlay { speed?: number; minMs?: number }

const DEPTH = 10;

export class PixelFx {
  private live = new Set<Phaser.GameObjects.Sprite>();
  readonly log: string[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  /** Muat semua sheet (dipanggil BootScene). */
  static preload(load: Phaser.Loader.LoaderPlugin): void {
    for (const s of PIXELFX_SHEETS) load.spritesheet(s.key, s.png, { frameWidth: s.frameSize[0], frameHeight: s.frameSize[1] });
  }

  private anim(s: PixelFxSheet): string {
    const key = `${s.key}:play`;
    const anims = this.scene.anims;
    if (!anims.exists(key) && this.scene.textures.exists(s.key)) {
      anims.create({ key, frames: anims.generateFrameNumbers(s.key, { start: 0, end: s.frames - 1 }), frameRate: s.fps, repeat: s.loop ? -1 : 0 });
    }
    return key;
  }

  private sprite(s: PixelFxSheet, x: number, y: number, o: PixelFxPlay): Phaser.GameObjects.Sprite | null {
    if (!this.scene.textures.exists(s.key)) return null;   // aset gagal dimuat: efek dilewati, battle tetap jalan
    const [fw, fh] = s.frameSize, [px, py] = s.pivot;
    const flip = !!o.flip;
    const spr = this.scene.add.sprite(Math.round(x), Math.round(y), s.key, 0)
      .setOrigin((flip ? fw - px : px) / fw, py / fh).setFlipX(flip)
      .setScale(Math.max(1, Math.round(o.scale ?? 1))).setDepth(Math.max(0, Math.min(19, o.depth ?? DEPTH)));
    this.live.add(spr);
    spr.once(Phaser.GameObjects.Events.DESTROY, () => this.live.delete(spr));
    return spr;
  }

  /** Efek sekali jalan di (x, y) = pivot efek. Efek loop diputar `loops` kali lalu memudar. */
  play(id: PixelFxId, x: number, y: number, o: PixelFxPlay & { loops?: number } = {}): void {
    const s = pixelFxSheet(id);
    this.log.push(id); if (this.log.length > 80) this.log.shift();
    const start = (): void => {
      const spr = this.sprite(s, x, y, o);
      if (!spr) return;
      const key = this.anim(s);
      if (s.loop) {
        spr.play(key);
        const ms = pixelFxDurationMs(id) * Math.max(1, o.loops ?? 1);
        this.scene.tweens.add({ targets: spr, alpha: 0, delay: Math.max(0, ms - 220), duration: 220, onComplete: () => spr.destroy() });
      } else {
        spr.play(key);
        spr.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => spr.destroy());
        this.scene.time.delayedCall(pixelFxDurationMs(id) + 400, () => { if (spr.active) spr.destroy(); });   // jaring pengaman
      }
    };
    if (o.delayMs && o.delayMs > 0) this.scene.time.delayedCall(o.delayMs, start); else start();
  }

  /**
   * Proyektil (sheet loop) terbang lurus dari `from` ke `to`; `onArrive` dipanggil saat tiba. Mengembalikan lama terbang (ms).
   * Tanpa rotasi (seni piksel tetap utuh); arah kiri = flip.
   */
  travel(id: PixelFxId, from: { x: number; y: number }, to: { x: number; y: number }, o: PixelFxTravel = {}, onArrive?: () => void): number {
    const s = pixelFxSheet(id);
    this.log.push(id); if (this.log.length > 80) this.log.shift();
    const ms = pixelFxTravelMs(Math.hypot(to.x - from.x, to.y - from.y), o.speed, o.minMs);
    const launch = (): void => {
      const spr = this.sprite(s, from.x, from.y, { ...o, flip: o.flip ?? to.x < from.x });
      if (!spr) { if (onArrive) this.scene.time.delayedCall(ms, onArrive); return; }
      spr.play(this.anim(s));
      this.scene.tweens.add({ targets: spr, x: Math.round(to.x), y: Math.round(to.y), duration: ms, ease: 'Linear',
        onComplete: () => { spr.destroy(); onArrive?.(); } });
    };
    if (o.delayMs && o.delayMs > 0) this.scene.time.delayedCall(o.delayMs, launch); else launch();
    return ms;
  }

  /** Hentikan semua efek aktif (keluar battle / ganti fase). */
  clear(): void { for (const s of [...this.live]) s.destroy(); this.live.clear(); }
  get activeCount(): number { return this.live.size; }
}
