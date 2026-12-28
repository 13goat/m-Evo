import { defineConfig } from 'vite';
// Relative base so the build runs from any folder (CrazyGames serves games from a sub-path).
export default defineConfig({ base: './', build: { target: 'es2022', assetsInlineLimit: 40000, modulePreload: false, chunkSizeWarningLimit: 2000 } });
