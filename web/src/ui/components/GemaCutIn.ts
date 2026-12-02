import Phaser from 'phaser';
import { COLORS, css } from '../../game/config/palette';
import { GEMA_UI } from '../../game/combat/gemaInfo';
import { TYPE, type Ui } from '../kit/ui';

const CUTIN_PORTRAITS: Readonly<Record<string, string>> = {
  C01: 'C01_DETERMINED',
  C03: 'C03_DETERMINED',
  C02: 'C02_STERN',
};

const CHAR_LABEL: Readonly<Record<string, string>> = {
  C01: 'YARIC',
  C02: 'VELTHIA',
  C03: 'TORVAN',
};

const BAND_Y = 104;
const BAND_H = 176;
const DEPTH = 24;
const DURATION = { inMs: 120, holdMs: 540, outMs: 160 } as const;

let cutInTexCount = 0;

export interface GemaCutInHandle {
  relayout: (ui: Ui) => void;
  destroy: () => void;
}

/**
 * Cut-in Gema Takdir (~800 ms, Poin 6): pita diagonal gelap + potret HD + garis cahaya + nama jurus dari GEMA_UI.
 * Semua elemen berada pada kamera UI (depth 20..24), di atas panggung dan di bawah panel battle (depth >= 26).
 */
export function playGemaCutIn(
  scene: Phaser.Scene,
  ui: Ui,
  opts: {
    actorId: string;
    known: boolean;
    reducedFlashes: boolean;
    playSfx: (id: string) => void;
  },
): { promise: Promise<void>; handle: GemaCutInHandle } {
  const move = GEMA_UI[opts.actorId];
  const moveName = move?.name ?? 'Gema Takdir';
  const portraitKey = CUTIN_PORTRAITS[opts.actorId];
  const subLabel = opts.actorId === 'C01' && !opts.known
    ? 'GEMA TAKDIR'
    : `${CHAR_LABEL[opts.actorId] ?? 'SEKUTU'} · GEMA TAKDIR`;

  let objs: Phaser.GameObjects.GameObject[] = [];
  let root: Phaser.GameObjects.Container | undefined;
  let stage: 'in' | 'hold' | 'out' | 'done' = 'in';
  let finished = false;
  let resolvePromise!: () => void;
  const promise = new Promise<void>(res => { resolvePromise = res; });

  const clearObjs = (): void => {
    for (const o of objs) {
      scene.tweens.killTweensOf(o);
      if (o.scene) o.destroy();
    }
    objs = [];
    root = undefined;
  };

  const makeBandTexture = (curUi: Ui): string => {
    const pw = Math.max(32, curUi.u(curUi.dw));
    const ph = Math.max(32, curUi.u(BAND_H + 16));
    const key = `ui-gema-band-${++cutInTexCount}`;
    const tex = scene.textures.createCanvas(key, pw, ph)!;
    const ctx = tex.getContext();
    const u = curUi.s;
    const pad = Math.round(curUi.u(8));
    const bh = Math.round(curUi.u(BAND_H));
    const slant = Math.round(curUi.u(18));

    // Pita diagonal tipis bergradasi ungu tua -> malam
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, pad + slant * 0.45);
    ctx.lineTo(pw, pad);
    ctx.lineTo(pw, pad + bh - slant * 0.45);
    ctx.lineTo(0, pad + bh);
    ctx.closePath();
    ctx.clip();

    const g = ctx.createLinearGradient(0, pad, pw, pad + bh);
    g.addColorStop(0, '#36224b');
    g.addColorStop(0.42, '#221533');
    g.addColorStop(1, '#100a19');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, pw, ph);

    // Sorot halus di sisi potret + kilau garis cahaya di dalam pita
    const glow = ctx.createRadialGradient(pw * 0.28, ph * 0.5, 0, pw * 0.28, ph * 0.5, bh * 1.1);
    glow.addColorStop(0, 'rgba(212,186,124,0.22)');
    glow.addColorStop(0.55, 'rgba(108,184,152,0.10)');
    glow.addColorStop(1, 'rgba(18,13,25,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, pw, ph);

    for (const beam of [
      { yOff: 28, h: 1.5, c: 'rgba(240,216,144,0.34)' },
      { yOff: 70, h: 1.2, c: 'rgba(108,184,152,0.24)' },
      { yOff: 142, h: 1.5, c: 'rgba(240,216,144,0.28)' },
    ]) {
      const sg = ctx.createLinearGradient(pw * 0.14, 0, pw * 0.96, 0);
      sg.addColorStop(0, 'rgba(255,255,255,0)');
      sg.addColorStop(0.32, beam.c);
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(pw * 0.14, pad + beam.yOff * u, pw * 0.82, Math.max(1, beam.h * u));
    }
    ctx.restore();

    // Garis bingkai emas terang & aksen jade di tepi atas dan bawah pita
    const drawEdge = (yL: number, yR: number, color: string, lw: number): void => {
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(0, yL);
      ctx.lineTo(pw, yR);
      ctx.stroke();
    };
    drawEdge(pad + slant * 0.45, pad, css(COLORS.goldBright), Math.max(2, u * 2.2));
    drawEdge(pad + slant * 0.45 + u * 4, pad + u * 4, css(COLORS.jade), Math.max(1, u * 1.2));
    drawEdge(pad + bh, pad + bh - slant * 0.45, css(COLORS.goldBright), Math.max(2, u * 2.2));
    drawEdge(pad + bh - u * 4, pad + bh - slant * 0.45 - u * 4, css(COLORS.jade), Math.max(1, u * 1.2));

    tex.refresh();
    return key;
  };

  const build = (curUi: Ui, animateEnter: boolean): void => {
    clearObjs();
    const scrim = curUi.rect(0, 0, curUi.dw, 378, COLORS.night, animateEnter ? 0 : 0.46, DEPTH);
    objs.push(scrim);
    if (animateEnter) {
      scene.tweens.add({ targets: scrim, alpha: 0.46, duration: DURATION.inMs, ease: 'Sine.easeOut' });
    }

    const cont = scene.add.container(0, 0).setDepth(DEPTH + 1);
    root = cont;
    objs.push(cont);

    const bandKey = makeBandTexture(curUi);
    const bandImg = scene.add.image(0, curUi.u(BAND_Y - 8), bandKey).setOrigin(0, 0);
    bandImg.once(Phaser.GameObjects.Events.DESTROY, () => {
      if (scene.textures.exists(bandKey)) scene.textures.remove(bandKey);
    });
    if (animateEnter) {
      bandImg.setX(-curUi.u(curUi.dw * 0.25)).setAlpha(0);
      scene.tweens.add({ targets: bandImg, x: 0, alpha: 1, duration: DURATION.inMs, ease: 'Cubic.easeOut' });
    }
    cont.add(bandImg);

    // Garis cahaya horizontal (speed lines)
    const lines = [
      { y: BAND_Y + 34, w: 260, h: 2, color: COLORS.goldBright, alpha: 0.85, startX: -260, endX: curUi.dw + 40, dur: 280, delay: 30 },
      { y: BAND_Y + 88, w: 320, h: 1.5, color: COLORS.bitterLime, alpha: 0.72, startX: -320, endX: curUi.dw + 60, dur: 320, delay: 70 },
      { y: BAND_Y + 136, w: 220, h: 2, color: COLORS.goldBright, alpha: 0.78, startX: -220, endX: curUi.dw + 40, dur: 270, delay: 110 },
    ];
    for (const ln of lines) {
      const r = curUi.rect(opts.reducedFlashes ? 110 : ln.startX, ln.y, ln.w, ln.h, ln.color, opts.reducedFlashes ? ln.alpha * 0.45 : ln.alpha);
      cont.add(r);
      if (!opts.reducedFlashes && animateEnter) {
        scene.tweens.add({
          targets: r,
          x: curUi.u(ln.endX),
          duration: ln.dur,
          delay: ln.delay,
          ease: 'Quad.easeOut',
        });
      }
    }

    // Potret karakter (dari BootScene, tanpa gambar baru; di-clip presisi ke dalam pita diagonal)
    if (portraitKey && scene.textures.exists(portraitKey)) {
      const src = scene.textures.get(portraitKey).getSourceImage() as HTMLImageElement;
      const pw = Math.max(32, curUi.u(curUi.dw));
      const bh = Math.max(32, curUi.u(BAND_H));
      const slant = curUi.u(18);
      const scale = bh / src.height;
      const pW = Math.max(16, Math.round(src.width * scale));
      const pTargetX = curUi.u(250);
      const pStartX = animateEnter ? pTargetX - curUi.u(opts.reducedFlashes ? 18 : 36) : pTargetX;
      const leftX = pTargetX - pW / 2;
      const rightX = pTargetX + pW / 2;
      const yTopAt = (gx: number): number => slant * 0.45 * (1 - gx / pw);
      const yBotAt = (gx: number): number => bh - slant * 0.45 * (gx / pw);
      const inset = Math.max(1.5, curUi.s * 2);

      const pKey = `ui-gema-portrait-${++cutInTexCount}`;
      const pTex = scene.textures.createCanvas(pKey, pW, bh)!;
      const pCtx = pTex.getContext();
      pCtx.imageSmoothingEnabled = true;
      pCtx.imageSmoothingQuality = 'high';
      pCtx.save();
      pCtx.beginPath();
      pCtx.moveTo(0, yTopAt(leftX) + inset);
      pCtx.lineTo(pW, yTopAt(rightX) + inset);
      pCtx.lineTo(pW, yBotAt(rightX) - inset);
      pCtx.lineTo(0, yBotAt(leftX) - inset);
      pCtx.closePath();
      pCtx.clip();
      pCtx.drawImage(src, 0, Math.round(curUi.s * 4), pW, Math.round(src.height * scale));
      pCtx.restore();
      pTex.refresh();

      const portrait = scene.add.image(pStartX, curUi.u(BAND_Y), pKey).setOrigin(0.5, 0);
      portrait.once(Phaser.GameObjects.Events.DESTROY, () => {
        if (scene.textures.exists(pKey)) scene.textures.remove(pKey);
      });
      if (animateEnter) {
        portrait.setAlpha(0);
        scene.tweens.add({
          targets: portrait,
          x: pTargetX,
          alpha: 1,
          duration: DURATION.inMs + 60,
          ease: 'Cubic.easeOut',
        });
      }
      cont.add(portrait);
    }

    // Subjudul + Nama jurus Gema besar
    const textTargetX = curUi.u(376);
    const textStartX = animateEnter ? textTargetX + curUi.u(opts.reducedFlashes ? 16 : 34) : textTargetX;
    const stroke = Math.max(4, curUi.u(4));

    const sub = curUi.text(0, BAND_Y + 54, subLabel, {
      family: 'display', weight: '600', size: TYPE.small, color: COLORS.jade,
    });
    sub.setX(textStartX).setStroke(css(COLORS.night), Math.max(2, curUi.u(2.5)));

    const title = curUi.text(0, BAND_Y + 80, moveName, {
      family: 'display', weight: '700', size: TYPE.display + 4, color: COLORS.goldBright, maxWidth: 550,
    });
    title.setX(textStartX).setStroke(css(COLORS.night), stroke);
    title.setShadow(0, Math.max(2, curUi.u(2)), css(COLORS.night), 0, false, true);

    const accentRule = curUi.rect(376, BAND_Y + 124, 240, 2, COLORS.goldMuted, 0.9);
    if (animateEnter) {
      sub.setAlpha(0);
      title.setAlpha(0);
      accentRule.setAlpha(0);
      scene.tweens.add({ targets: [sub, title], x: textTargetX, alpha: 1, duration: DURATION.inMs + 40, ease: 'Cubic.easeOut' });
      scene.tweens.add({ targets: accentRule, alpha: 0.9, duration: DURATION.inMs + 40, ease: 'Sine.easeOut' });
    }
    cont.add([sub, title, accentRule]);
  };

  const finish = (): void => {
    if (finished) return;
    finished = true;
    stage = 'done';
    clearObjs();
    resolvePromise();
  };

  const startFadeOut = (duration: number): void => {
    scene.tweens.add({
      targets: objs,
      alpha: 0,
      duration,
      ease: 'Sine.easeIn',
    });
  };

  build(ui, true);
  opts.playSfx(opts.actorId === 'C01' ? 'SFX_GREATSWORD_SWING' : opts.actorId === 'C03' ? 'SFX_MAGIC_TORVAN' : 'SFX_MAGIC_VELTHIA_CAST');

  const timer1 = scene.time.delayedCall(DURATION.inMs, () => {
    if (finished) return;
    stage = 'hold';
  });
  const timer2 = scene.time.delayedCall(DURATION.inMs + DURATION.holdMs, () => {
    if (finished) return;
    stage = 'out';
    startFadeOut(DURATION.outMs);
  });
  /* Jam scene memakai delta yang dihaluskan; saat frame tersendat cut-in bisa selesai lebih cepat dari waktu nyata.
     Penutup dijaga jam nyata agar durasi total tetap ~820 ms (spes 750-850 ms) di mesin mana pun. */
  const total = DURATION.inMs + DURATION.holdMs + DURATION.outMs;
  const t0 = performance.now();
  let timer3: Phaser.Time.TimerEvent;
  const finishWhenDue = (): void => {
    const remain = total - (performance.now() - t0);
    if (remain > 8 && !finished) timer3 = scene.time.delayedCall(remain, finishWhenDue);
    else finish();
  };
  timer3 = scene.time.delayedCall(total, finishWhenDue);

  const handle: GemaCutInHandle = {
    relayout: (nextUi: Ui) => {
      if (finished || stage === 'done') return;
      build(nextUi, false);
      if (stage === 'out' && root) startFadeOut(Math.max(40, Math.round(DURATION.outMs * 0.5)));
    },
    destroy: () => {
      if (finished) return;
      finished = true;
      timer1.remove(false);
      timer2.remove(false);
      timer3.remove(false);
      clearObjs();
      resolvePromise();
    },
  };

  return { promise, handle };
}
