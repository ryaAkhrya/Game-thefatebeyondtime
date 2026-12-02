import Phaser from 'phaser';
import { COLORS, css } from '../../game/config/palette';
import { TYPE, type Ui } from '../kit/ui';

import { STATUS_ICON_DEFS, type VisibleStatus } from './statusIconData';

export { STATUS_ICON_DEFS, REQUIRED_STATUS_IDS, statusLabel, collectActorStatuses, describeActorStatuses } from './statusIconData';
export type { StatusKind, StatusIconDef, VisibleStatus } from './statusIconData';

const sceneKeys = new WeakMap<Phaser.Scene, Set<string>>();

export function statusPixelSize(ui: Ui): number {
  return Math.max(2, Math.round(ui.s * 1.5));
}

export function ensureStatusIconTexture(scene: Phaser.Scene, id: string, px: number): string | null {
  const def = STATUS_ICON_DEFS[id];
  if (!def) return null;
  const key = `ui-sicon-${id}-${px}`;
  if (scene.textures.exists(key)) return key;

  let tracked = sceneKeys.get(scene);
  if (!tracked) {
    tracked = new Set<string>();
    sceneKeys.set(scene, tracked);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const k of tracked!) if (scene.textures.exists(k)) scene.textures.remove(k);
      tracked!.clear();
    });
  }
  tracked.add(key);

  const size = 9 * px;
  const tex = scene.textures.createCanvas(key, size, size)!;
  const ctx = tex.getContext();
  const hasCell = (mx: number, my: number): boolean => {
    if (mx < 0 || mx >= 7 || my < 0 || my >= 7) return false;
    const ch = def.mask[my]?.[mx];
    return ch === '#' || ch === '+';
  };
  const outlineCss = css(COLORS.night);
  const mainCss = css(def.color);
  const accentCss = css(def.accent);

  for (let y = -1; y <= 7; y++) {
    for (let x = -1; x <= 7; x++) {
      if (hasCell(x, y)) continue;
      if (hasCell(x - 1, y) || hasCell(x + 1, y) || hasCell(x, y - 1) || hasCell(x, y + 1)) {
        ctx.fillStyle = outlineCss;
        ctx.fillRect((x + 1) * px, (y + 1) * px, px, px);
      }
    }
  }
  for (let y = 0; y < 7; y++) {
    for (let x = 0; x < 7; x++) {
      const ch = def.mask[y]?.[x];
      if (ch !== '#' && ch !== '+') continue;
      ctx.fillStyle = ch === '+' ? accentCss : mainCss;
      ctx.fillRect((x + 1) * px, (y + 1) * px, px, px);
    }
  }
  tex.refresh();
  return key;
}

export interface RenderStatusBarOpts {
  depth: number;
  maxIcons?: number;
  align?: 'left' | 'center' | 'right';
  showTurns?: boolean;
  step?: number;
}

/**
 * Menggambar barisan ikon status 7x7 pada koordinat desain `(x, y)`.
 * Jika `showTurns` aktif, angka sisa giliran kecil muncul di pojok kanan-bawah tiap ikon (kecuali `aegis`).
 */
export function renderStatusIcons(
  ui: Ui,
  x: number,
  y: number,
  statuses: readonly VisibleStatus[],
  opts: RenderStatusBarOpts,
): Phaser.GameObjects.GameObject[] {
  const out: Phaser.GameObjects.GameObject[] = [];
  if (!statuses.length) return out;
  const px = statusPixelSize(ui);
  const iconDesign = (9 * px) / ui.s;
  const step = opts.step ?? Math.max(16, Math.ceil(iconDesign) + 3);
  const max = opts.maxIcons ?? 5;
  const overflow = statuses.length > max ? statuses.length - (max - 1) : 0;
  const shown = overflow > 0 ? statuses.slice(0, max - 1) : statuses;
  const slots = shown.length + (overflow > 0 ? 1 : 0);
  const totalW = (slots - 1) * step + iconDesign;
  const startX = opts.align === 'center' ? x - totalW / 2 : opts.align === 'right' ? x - totalW : x;

  shown.forEach((st, idx) => {
    const key = ensureStatusIconTexture(ui.scene, st.id, px);
    if (!key) return;
    const ix = startX + idx * step;
    const img = ui.scene.add.image(ui.u(ix), ui.u(y), key).setOrigin(0, 0).setDepth(opts.depth);
    out.push(img);
    if (opts.showTurns && st.id !== 'aegis' && st.turns !== undefined && st.turns > 0) {
      const num = ui.text(ix + iconDesign + 2, y + iconDesign + 3, String(st.turns), {
        size: 9.5, weight: '700', originX: 1, originY: 1, color: COLORS.paper, depth: opts.depth + 1,
      });
      num.setStroke(css(COLORS.night), Math.max(2, ui.u(2)));
      out.push(num);
    }
  });
  if (overflow > 0) {
    const ox = startX + shown.length * step;
    const more = ui.text(ox, y + iconDesign / 2, `+${overflow}`, {
      size: TYPE.tiny, weight: '700', originY: 0.5, color: COLORS.paperDim, depth: opts.depth,
    });
    more.setStroke(css(COLORS.night), Math.max(2, ui.u(2)));
    out.push(more);
  }
  return out;
}
