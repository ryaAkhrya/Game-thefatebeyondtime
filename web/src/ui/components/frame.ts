import Phaser from 'phaser';
import { COLORS, css } from '../../game/config/palette';
import { TYPE, type Ui } from '../kit/ui';

let frameCount = 0;

export interface BattleFrameOpts {
  depth?: number;
  alpha?: number;
  active?: boolean;
  compact?: boolean;
  topColor?: string;
  bottomColor?: string;
  accent?: number;
}

/**
 * Bingkai 9-slice untuk UI battle (R2b): isian gradasi ungu tua, bingkai emas kusam berbevel, dan ornamen sudut
 * beraksen jade. Dirender ke CanvasTexture ukuran perangkat agar sudut piksel selalu tajam tanpa peregangan
 * dan otomatis bersih saat objek dihancurkan.
 */
export function battleFrame(ui: Ui, x: number, y: number, w: number, h: number, o: BattleFrameOpts = {}): Phaser.GameObjects.Image {
  const pw = Math.max(12, ui.u(w));
  const ph = Math.max(12, ui.u(h));
  const u = Math.max(1, Math.round(ui.s));
  const key = `ui-bframe-${++frameCount}`;
  const tex = ui.scene.textures.createCanvas(key, pw, ph)!;
  const ctx = tex.getContext();
  const compact = !!o.compact;
  const pad = compact ? u * 2 : u * 3;
  const accentCss = css(o.accent ?? (o.active ? COLORS.bitterLime : COLORS.jade));
  const hiGold = css(o.active ? COLORS.goldBright : COLORS.goldMuted);
  const midGold = css(COLORS.goldMuted);
  const loGold = css(COLORS.goldDim);
  const outer = css(COLORS.night);
  const innerRim = css(COLORS.plumLine);

  // 1. Isian gradasi ungu tua
  const g = ctx.createLinearGradient(0, pad, 0, ph - pad);
  g.addColorStop(0, o.topColor ?? '#2b1e3a');
  g.addColorStop(0.55, o.topColor ? '#21162e' : '#1f152c');
  g.addColorStop(1, o.bottomColor ?? '#150e1f');
  ctx.fillStyle = g;
  ctx.fillRect(pad, pad, Math.max(1, pw - pad * 2), Math.max(1, ph - pad * 2));

  // Kilau lembut di tepi atas dalam
  ctx.fillStyle = o.active ? 'rgba(199,217,106,0.08)' : 'rgba(176,147,90,0.06)';
  ctx.fillRect(pad, pad, Math.max(1, pw - pad * 2), u * 2);

  // 2. Bingkai 9-slice berlapis
  // Garis luar gelap
  ctx.fillStyle = outer;
  ctx.fillRect(0, 0, pw, u);
  ctx.fillRect(0, ph - u, pw, u);
  ctx.fillRect(0, 0, u, ph);
  ctx.fillRect(pw - u, 0, u, ph);

  // Bevel emas kusam (atas/kiri lebih terang, bawah/kanan lebih gelap)
  ctx.fillStyle = hiGold;
  ctx.fillRect(u, u, pw - u * 2, u);
  ctx.fillRect(u, u, u, ph - u * 2);
  ctx.fillStyle = loGold;
  ctx.fillRect(u, ph - u * 2, pw - u * 2, u);
  ctx.fillRect(pw - u * 2, u, u, ph - u * 2);

  if (!compact) {
    // Inti tengah bingkai emas & garis pembatas dalam ungu
    ctx.fillStyle = midGold;
    ctx.fillRect(u * 2, u * 2, pw - u * 4, Math.max(1, Math.round(u * 0.5)));
    ctx.fillStyle = innerRim;
    ctx.fillRect(u * 2, u * 2 + u, pw - u * 4, u);
    ctx.fillRect(u * 2, ph - u * 3, pw - u * 4, u);
    ctx.fillRect(u * 2, u * 2, u, ph - u * 4);
    ctx.fillRect(pw - u * 3, u * 2, u, ph - u * 4);
  }

  // 3. Ornamen 4 sudut (9-slice corners dengan aksen jade + emas terang)
  const cs = compact ? u * 3 : u * 5;
  const gem = compact ? u : u * 2;
  const drawCorner = (cx: number, cy: number, dx: 1 | -1, dy: 1 | -1): void => {
    const rx = dx > 0 ? cx : cx - cs;
    const ry = dy > 0 ? cy : cy - cs;
    ctx.fillStyle = outer;
    ctx.fillRect(rx, ry, cs, cs);
    ctx.fillStyle = hiGold;
    ctx.fillRect(rx + u, ry + u, Math.max(1, cs - u * 2), Math.max(1, cs - u * 2));
    const gx = dx > 0 ? cx + u : cx - u - gem;
    const gy = dy > 0 ? cy + u : cy - u - gem;
    ctx.fillStyle = accentCss;
    ctx.fillRect(gx, gy, gem, gem);
  };
  drawCorner(0, 0, 1, 1);
  drawCorner(pw, 0, -1, 1);
  drawCorner(0, ph, 1, -1);
  drawCorner(pw, ph, -1, -1);

  tex.refresh();
  const img = ui.scene.add.image(ui.u(x), ui.u(y), key).setOrigin(0, 0);
  if (o.depth !== undefined) img.setDepth(o.depth);
  if (o.alpha !== undefined) img.setAlpha(o.alpha);
  img.once(Phaser.GameObjects.Events.DESTROY, () => {
    if (ui.scene.textures.exists(key)) ui.scene.textures.remove(key);
  });
  return img;
}

/** Tirai gelap penuh layar di belakang menu (dunia/battle tetap samar terlihat). */
export function veil(ui: Ui, alpha = 0.7, color: number = COLORS.night): void {
  ui.rect(0, 0, ui.dw, ui.dh, color, alpha, 0);
}

export interface WindowSpec {
  x: number; y: number; w: number; h: number;
  title: string;
  /** Teks kanan pada kepala (mis. emas, nama karakter). */
  aside?: string;
  depth?: number;
}

/**
 * Jendela menu: panel plum tipis + kepala berjudul (Cinzel, lime) dengan garis motif. Hanya sebesar kebutuhan isi;
 * tidak ada ornamen selain motif dua garis pada kepala.
 */
export function menuWindow(ui: Ui, s: WindowSpec): { bodyY: number; bodyX: number; bodyW: number; aside: Phaser.GameObjects.Text | null } {
  const d = s.depth ?? 1;
  ui.panel(s.x, s.y, s.w, s.h, { fill: COLORS.deepPlum, alpha: 0.97, line: COLORS.plumLine, depth: d });
  ui.text(s.x + 24, s.y + 16, s.title.toUpperCase(), { family: 'display', weight: '700', size: TYPE.heading, color: COLORS.bitterLime, depth: d + 1 });
  let aside: Phaser.GameObjects.Text | null = null;
  if (s.aside !== undefined) aside = ui.text(s.x + s.w - 24, s.y + 18, s.aside, { size: TYPE.body, originX: 1, color: COLORS.paper, depth: d + 1, weight: '600' });
  const ruleY = s.y + 50;
  ui.rule(s.x + 24, ruleY, s.w - 48, COLORS.plumLine, 1, d + 1);
  ui.motif(s.x + 24 + 48, ruleY - 0.5, 96, 8, d + 2);
  return { bodyX: s.x + 24, bodyY: ruleY + 14, bodyW: s.w - 48, aside };
}

/** Baris petunjuk kecil di dasar jendela. Hanya menu yang butuh; bukan banner permanen. */
export function windowHint(ui: Ui, s: WindowSpec, text: string, depth = 3): Phaser.GameObjects.Text {
  return ui.text(s.x + 24, s.y + s.h - 28, text, { size: TYPE.tiny, color: COLORS.paperDim, depth });
}

/** Batang tipis HP/MP/EXP. `ratio` 0..1. Mengembalikan objek yang dibuat. */
export function bar(ui: Ui, x: number, y: number, w: number, h: number, ratio: number, color: number, depth = 3): Phaser.GameObjects.Rectangle[] {
  const out = [ui.rect(x, y, w, h, COLORS.night, 0.9, depth)];
  const fill = Math.max(0, Math.min(1, ratio)) * w;
  if (fill > 0) out.push(ui.rect(x, y, Math.max(fill, 1), h, color, 1, depth + 1));
  return out;
}
