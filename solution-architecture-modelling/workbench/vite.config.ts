import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Single-page workbench. The engine studio bundle (for ZIP uploads) is copied into public/engine
// by scripts/prepare-assets.mjs and loaded at runtime via a dynamic import, so it stays out of the
// Vite module graph (it is a pre-bundled ESM file that attaches globalThis.__SA_STUDIO__).
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    outDir: "dist",
    chunkSizeWarningLimit: 4096,
    target: "es2020",
  },
  server: {
    port: 5177,
    open: true,
  },
});
