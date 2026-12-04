import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readPng } from './helpers/png';
import { WEST_W, WEST_H } from '../../src/game/data/maps/westRoad.map.mjs';

const ENV = resolve(__dirname, '../../public/assets/environment');
const hex = (r: number, g: number, b: number): string => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');

describe('R10a: tanah Jalan Barat dipanggang sebahasa Hutan 1', () => {
  const png = readPng(resolve(ENV, 'west_road/ground.png'));
  const colors = new Map<string, number>();
  let dark = 0;
  for (let i = 0; i < png.data.length; i += 4) {
    const r = png.data[i]!, g = png.data[i + 1]!, b = png.data[i + 2]!;
    const k = hex(r, g, b); colors.set(k, (colors.get(k) ?? 0) + 1);
    if (0.299 * r + 0.587 * g + 0.114 * b < 22) dark++;
  }
  it('ukuran = peta, alfa penuh', () => {
    expect([png.width, png.height]).toEqual([WEST_W, WEST_H]);
    for (let i = 3; i < png.data.length; i += 4) if (png.data[i] !== 255) throw new Error('alfa tidak penuh');
  });
  it('palet tertutup kecil (gumpalan terposterisasi, bukan noise/dither ratusan warna)', () => {
    expect(colors.size).toBeLessThanOrEqual(64);
    expect(colors.has('#467a44') || colors.has('#38653d')).toBe(true); // ramp rumput Hutan 1
  });
  it('tidak ada blok hitam di luar padang (lantai hutan teduh, bukan #0d1a11)', () => {
    expect(dark / (png.width * png.height)).toBeLessThan(0.01);
    expect(colors.has('#0d1a11')).toBe(false);
  });
  it('tanpa pola dither Bayer papan catur di rumput padang', () => {
    // sampel 200x100 di tengah padang: piksel bertetangga horizontal sama warna di sebagian besar baris
    let same = 0, n = 0;
    for (let y = 600; y < 700; y++) for (let x = 200; x < 400; x++) {
      const i = (y * png.width + x) * 4, j = i + 4;
      n++; if (png.data[i] === png.data[j] && png.data[i + 1] === png.data[j + 1]) same++;
    }
    expect(same / n).toBeGreaterThan(0.75);
  });
});

describe('R10a: Liora memakai keluarga hijau yang sama', () => {
  it('tanah Liora tidak lagi memakai ramp rumput limau lama', () => {
    const png = readPng(resolve(ENV, 'town/liora_ground.png'));
    const old = new Set(['#5f8038', '#7b9c45', '#9db95e']);
    let hits = 0, forest = 0;
    for (let i = 0; i < png.data.length; i += 4) {
      const k = hex(png.data[i]!, png.data[i + 1]!, png.data[i + 2]!);
      if (old.has(k)) hits++;
      if (k === '#467a44' || k === '#589050') forest++;
    }
    expect(hits).toBe(0);
    expect(forest).toBeGreaterThan(10000);
  });
});
