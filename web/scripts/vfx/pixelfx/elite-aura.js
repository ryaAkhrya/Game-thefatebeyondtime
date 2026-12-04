// Salinan sumber efek pixelfx R5c (aura elit menempel siluet). Library: github.com/patch-gg/pixelfx @ 5294518 (MIT).
// Asli dikerjakan di .claude/skills/pixelfx/src/fx/status/elite-aura.js (folder skill di-gitignore). DRAFT / NEEDS_REVIEW, belum masuk game.
// The Fate Beyond Time (R5c): aura senja untuk monster varian elit, MENEMPEL pada siluet monster.
// Opsi `mask` = siluet sprite battle monster ({ w, h, rows: ["..##..", ...] }, '#' = badan; pangkal di bawah tengah).
// Tanpa mask: siluet oval contoh. Lidah api tumbuh dari piksel tepi atas & samping siluet, rim bara menempel tepat di
// luar tepi badan, bara naik dari tepi, cincin bara di lantai selebar pangkal badan. Dipasang DI BELAKANG sprite.
import { fit, rand, mix, smooth, cycle, band, TAU } from "../../core/index.js";

export const meta = {
  name: "Elite aura",
  desc: "Dusk aura hugging a monster's own silhouette: an ember rim on its edges, flame tongues off its top and sides, sparks rising off it, a floor ring.",
  tags: ["status", "aura", "elite", "buff", "dusk", "loop"],
  size: [128, 136],
  origin: [64, 120],
  duration: 2,
  loop: true,
  fps: 12,
  bg: "ground",
  options: { palette: ["#140a12", "#2e1424", "#5a1f2e", "#8c3a2e", "#c8662e", "#f0a24a", "#ffe0a0", "#ffffff"], mask: null, seed: 5 },
};

const D = meta.duration;
const beat = (t) => 0.5 + 0.5 * Math.sin((t / D) * TAU * 2 - 1);

const cache = new Map();
function shapeOf(o) {
  const key = o.mask ? o.mask.rows.join("") : "oval";
  if (cache.has(key)) return cache.get(key);
  let w, h, on;
  if (o.mask) {
    w = o.mask.w; h = o.mask.h;
    const rows = o.mask.rows;
    on = (x, y) => y >= 0 && y < h && x >= 0 && x < w && rows[y][x] === "#";
  } else {
    w = 56; h = 70;
    on = (x, y) => ((x - w / 2 + 0.5) / (w / 2)) ** 2 + ((y - h / 2 + 0.5) / (h / 2)) ** 2 < 1;
  }
  const x0 = -Math.floor(w / 2), y0 = -h;
  // ruang luar: flood fill dari tepi kanvas lewat piksel kosong (celah di antara cakar/sulur tidak ikut menyala)
  const W2 = w + 2, H2 = h + 2, out = new Uint8Array(W2 * H2), st = [0];
  out[0] = 1;
  while (st.length) {
    const id = st.pop(), cx = id % W2, cy = (id / W2) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W2 || ny >= H2) continue;
      const nid = ny * W2 + nx;
      if (out[nid] || on(nx - 1, ny - 1)) continue;
      out[nid] = 1; st.push(nid);
    }
  }
  const outside = (x, y) => out[(y + 1) * W2 + (x + 1)] === 1;
  const top = [], side = [], rim = [];
  let fl = w, fr = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!on(x, y)) continue;
      if (y >= h - 3) { fl = Math.min(fl, x); fr = Math.max(fr, x); }
      const up = outside(x, y - 1), lf = outside(x - 1, y), rt = outside(x + 1, y);
      if (up) top.push([x0 + x, y0 + y]);
      else if (lf) side.push([x0 + x, y0 + y, -1]);
      else if (rt) side.push([x0 + x, y0 + y, 1]);
      for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0]])
        if (outside(x + dx, y + dy)) rim.push([x0 + x + dx, y0 + y + dy, y / h]);
    }
  if (fr < 0) { fl = w * 0.3; fr = w * 0.7; }
  const s = { w, h, x0, y0, top, side, rim, footW: Math.max(18, fr - fl + 1), footC: x0 + (fl + fr + 1) / 2 };
  cache.set(key, s);
  return s;
}

// rim bara: piksel tepat di luar tepi badan berdenyut menyala (lebih terang di bagian atas)
function rimLight(p, C, S, t) {
  for (const [x, y, v] of S.rim) {
    const flick = 0.5 + 0.5 * Math.sin((t / D) * TAU * 3 + rand(x, y, 7) * TAU);
    const k = (0.15 + 0.85 * (1 - v) * (1 - v)) * (0.55 + 0.45 * flick) * (0.8 + 0.3 * beat(t));
    if (k < 0.34) continue;
    p.px(x, y, k > 0.78 ? C[5] : k > 0.52 ? C[4] : C[3]);
  }
}

// lidah api dari tepi atas siluet (naik) dan dari tepi samping (menjilat ke luar lalu naik)
function tongues(p, C, S, t, o) {
  const T = S.top;
  for (let i = 0; i < T.length; i += 2) {
    const [x, y] = T[i];
    const r = rand(i, o.seed, 5);
    if (r < 0.35) continue;
    const ph = (t / D) * TAU * (2 + (i % 3)) + i * 1.7;
    const len = (3 + 9 * r) * (0.5 + 0.5 * Math.sin(ph)) * (0.85 + 0.3 * beat(t));
    for (let k = 0; k < len; k++) {
      const u = k / Math.max(1, len);
      const sway = Math.round(Math.sin(ph * 1.2 + k * 0.45) * u * 1.6);
      p.px(x + sway, y - 1 - k, u < 0.2 ? C[6] : u < 0.45 ? C[5] : u < 0.75 ? C[4] : C[3]);
      if (u < 0.5) p.px(x + sway + 1, y - 1 - k, u < 0.25 ? C[5] : C[4]);
    }
    if (i % 6 === 0) p.glow(x, y - len * 0.5, 5, C[4], 0.12);
  }
  for (let i = 0; i < S.side.length; i += 3) {
    const [x, y, dir] = S.side[i];
    const r = rand(i, o.seed, 9);
    if (r < 0.5) continue;
    const ph = (t / D) * TAU * 3 + i * 2.3;
    const len = (2 + 5 * r) * (0.5 + 0.5 * Math.sin(ph));
    for (let k = 0; k < len; k++) {
      const u = k / Math.max(1, len);
      p.px(x + dir * (1 + Math.round(k * 0.5)), y - Math.round(k * 0.9), u < 0.35 ? C[5] : u < 0.7 ? C[4] : C[3]);
    }
  }
}

export function drawBack(p, t, o) {
  const C = fit(o.palette, 8), S = shapeOf(o), b = beat(t);
  const rx = S.footW / 2 + 6;
  p.glow(S.footC, -1, rx + 10, C[3], 0.22 + 0.1 * b);
  band(p, S.footC, 0, rx, 0.22, 2, 0.7, o.palette.slice(1, 6), (g) => Math.sin(g) < 0 && Math.sin(g * 7 + (t / D) * TAU) > -0.7);
  p.glow(0, S.y0 + S.h * 0.45, S.w * 0.7, C[4], 0.12 + 0.08 * b);
  tongues(p, C, S, t, o);
  rimLight(p, C, S, t);
}

export function draw(p, t, o) {
  const C = fit(o.palette, 8), S = shapeOf(o);
  const rx = S.footW / 2 + 6;
  band(p, S.footC, 0, rx, 0.22, 2, 0.85, o.palette.slice(1, 6), (g) => Math.sin(g) >= 0 && Math.sin(g * 7 + (t / D) * TAU) > -0.7);
  const T = S.top;
  cycle(t, D, 26, o.seed, (g) => 0.9 + g.next() * 0.8, (age, L, g, i) => {
    const [sx, sy] = T[Math.floor(g.next() * T.length)] ?? [0, S.y0];
    const u = age / L, x = sx + Math.sin(age * 5 + i) * 2 * u, y = sy - 2 - age * (20 + g.next() * 16);
    p.dot(x, y, u < 0.3 ? C[6] : u < 0.6 ? C[5] : C[3], 1 - smooth(0.6, 1, u));
    if (u < 0.5) p.px(x, y + 1, mix(C[3], C[2], u * 2));
    p.light(x, y, C[5], 0.25 * (1 - u));
  });
}
