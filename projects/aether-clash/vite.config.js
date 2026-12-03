import { defineConfig } from 'vite';

// The built game goes straight into the PlayMeen library folder,
// so GitHub Pages serves it without its own build step.
export default defineConfig({
  base: './',
  build: {
    outDir: '../../games/aether-clash',
    emptyOutDir: true,
    chunkSizeWarningLimit: 2000,
  },
  server: { host: true },
});
