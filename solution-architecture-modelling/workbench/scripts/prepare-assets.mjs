#!/usr/bin/env node
// Prepares runtime assets that live outside the Vite module graph:
//   public/engine/studio-bundle.mjs  -- the pre-built engine compiler used to open ZIP uploads.
// If dist/studio-bundle.mjs is missing, the workbench still runs with the bundled presets; only
// ZIP uploading is disabled until `npm run build:studio` is run at the repo root.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..", "..");
const src = path.join(repoRoot, "dist", "studio-bundle.mjs");
const destDir = path.join(here, "..", "public", "engine");
const dest = path.join(destDir, "studio-bundle.mjs");

fs.mkdirSync(destDir, { recursive: true });
if (fs.existsSync(src)) {
  fs.copyFileSync(src, dest);
  const kb = Math.round(fs.statSync(dest).size / 1024);
  console.log(`Copied engine studio bundle -> public/engine/studio-bundle.mjs (${kb} KB)`);
} else {
  // Leave a tiny stub so the dynamic import resolves and the UI can report the missing engine.
  fs.writeFileSync(
    dest,
    "// studio-bundle not built. Run `npm run build:studio` at the repo root, then re-run.\n" +
      "globalThis.__SA_STUDIO__ = globalThis.__SA_STUDIO__ || null;\n",
    "utf-8",
  );
  console.warn(`WARN: ${src} not found. Wrote a stub; ZIP upload will be unavailable until built.`);
}
