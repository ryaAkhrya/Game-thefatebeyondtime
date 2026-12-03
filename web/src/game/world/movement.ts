/** Kecepatan gerak dunia (murni, dapat diuji tanpa Phaser). */
export const WALK_SPEED = 88; // px/detik (2,75 petak/detik)
/** Lari (Shift): 1,65x. Terasa jelas lebih cepat; collision tetap per langkah 1 px sehingga tidak ada tunneling. */
export const SPRINT_MULT = 1.65;
export const SPRINT_SPEED = WALK_SPEED * SPRINT_MULT;

/**
 * R3 (A2): akselerasi lari. Kecepatan mendekati target (jalan/lari) dalam ±150 ms, bukan lompat 88 → 145 px/s.
 * Melepas tombol arah tetap berhenti seketika agar kontrol tidak licin di dekat NPC/pintu.
 */
export const SPEED_RAMP_MS = 150;
export function approachSpeed(current: number, target: number, dtSec: number): number {
  if (target <= 0) return 0;
  const from = current <= 0 ? WALK_SPEED * 0.55 : current; // langkah pertama langsung terasa, lalu naik
  const step = (SPRINT_SPEED / (SPEED_RAMP_MS / 1000)) * dtSec;
  return from < target ? Math.min(target, from + step) : Math.max(target, from - step);
}
