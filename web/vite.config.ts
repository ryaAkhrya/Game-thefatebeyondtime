import { defineConfig } from 'vitest/config';
import { endingBuild, privateOut } from './scripts/ending-build.ts';

// Semua cache/artefak development berada di drive D: (folder .dev-cache di root proyek).
export default defineConfig(({ mode }) => ({
  plugins: [endingBuild(mode)],
  base: './', // static export: bisa di-host di subfolder mana pun
  cacheDir: '../.dev-cache/vite',
  server: { host: '127.0.0.1', port: 5173, strictPort: false },
  preview: { host: '127.0.0.1', port: 4173, strictPort: false },
  build: {
    outDir: mode === 'anniversary' ? privateOut : 'dist',
    emptyOutDir: true,
    sourcemap: false,
    // Phaser sendiri ~1.5 MB; dipisah ke chunk sendiri supaya kode game kecil.
    chunkSizeWarningLimit: 2500,
    rolldownOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/phaser')) return 'phaser';
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'node',
    // Pixel-by-pixel audits and atlas generation are CPU-heavy; keep process contention bounded on Windows.
    maxWorkers: 2,
    // R6: audit piksel/simulasi bisa melewati 5 s saat CPU dipakai proses lain (browser e2e); 20 s mencegah timeout palsu.
    testTimeout: 20_000,
    include: ['tests/unit/**/*.test.ts'],
    setupFiles: ['tests/unit/setup.ts'],
  },
}));
