#!/usr/bin/env node
// Sync the distributable subset of this source project into the shipped skill at
// ../skills/solution-architecture-modelling. The repo keeps the buildable/testable
// SOURCE here (src/, workbench/, tests/, build scripts) and ships only the DIST in the
// skill: the self-contained CLI, the JSON schema, docs, examples (no generated packs),
// and the prebuilt viewer, zipped as viewer-dist.zip. Run this after `npm run build` and
// `npm run build:viewer` so the skill carries current artifacts.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import JSZip from "jszip";

const sourceRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const skillRoot = path.resolve(sourceRoot, "..", "skills", "solution-architecture-modelling");

const cli = path.join(sourceRoot, "bin", "solution-architecture.mjs");
const viewer = path.join(sourceRoot, "viewer-dist", "index.html");
if (!fs.existsSync(cli)) {
  console.error(`Missing ${path.relative(sourceRoot, cli)}. Run: npm run build`);
  process.exit(1);
}
if (!fs.existsSync(viewer)) {
  console.error(`Missing ${path.relative(sourceRoot, viewer)}. Run: npm run build:viewer`);
  process.exit(1);
}

// Files copied verbatim. README.md is intentionally NOT synced: the root README describes the
// buildable package, while the skill README describes the shipped dist — they differ on purpose.
const copyFiles = ["SKILL.md", "CHANGELOG.md", "semantic-model.schema.json"];
// Directory subsets rebuilt from source (cleaned first to avoid stale files).
// viewer-dist is NOT copied here — it ships zipped (see below).
const copyDirs = ["docs", "examples"];

function skipGenerated(src) {
  const parts = path.relative(sourceRoot, src).split(path.sep);
  if (parts.includes("node_modules")) return false;
  if (parts[0] === "examples" && parts.includes("generated")) return false;
  return true;
}

fs.mkdirSync(skillRoot, { recursive: true });

for (const name of copyFiles) {
  const src = path.join(sourceRoot, name);
  if (fs.existsSync(src)) fs.cpSync(src, path.join(skillRoot, name));
}

for (const name of copyDirs) {
  const src = path.join(sourceRoot, name);
  const dest = path.join(skillRoot, name);
  fs.rmSync(dest, { recursive: true, force: true });
  if (fs.existsSync(src)) fs.cpSync(src, dest, { recursive: true, filter: skipGenerated });
}

// bin: ship only the self-contained CLI, never the build scripts.
const binDest = path.join(skillRoot, "bin");
fs.rmSync(binDest, { recursive: true, force: true });
fs.mkdirSync(binDest, { recursive: true });
fs.cpSync(cli, path.join(binDest, "solution-architecture.mjs"));

// The viewer ships ZIPPED. Vite emits content-hashed bundles, so every rebuild would
// otherwise rewrite ~12 MB of new filenames into git history; one ~1.6 MB archive is far
// kinder to the repo. Entry timestamps are pinned to the ZIP epoch (1980-01-01) so an
// unchanged viewer produces a byte-identical archive and no spurious diff.
const ZIP_EPOCH = new Date(Date.UTC(1980, 0, 1, 0, 0, 0));
const viewerSrc = path.join(sourceRoot, "viewer-dist");

function addTree(zip, dir, prefix = "") {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const abs = path.join(dir, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) addTree(zip, abs, rel);
    else zip.file(rel, fs.readFileSync(abs), { date: ZIP_EPOCH, createFolders: false });
  }
}

// Drop any previously-unzipped tree so the skill never carries both forms. A running static
// server (e.g. `npx serve` on the viewer) holds a handle here and makes the delete fail — say so
// plainly instead of dying on a raw EBUSY stack.
const staleViewer = path.join(skillRoot, "viewer-dist");
try {
  fs.rmSync(staleViewer, { recursive: true, force: true });
} catch (error) {
  console.error(
    `Could not remove ${path.relative(sourceRoot, staleViewer)} (${error.code}). ` +
      "Stop anything serving it (e.g. a running `npx serve`) and re-run.",
  );
  process.exit(1);
}

const zip = new JSZip();
addTree(zip, viewerSrc);
const zipBuffer = await zip.generateAsync({
  type: "nodebuffer",
  compression: "DEFLATE",
  compressionOptions: { level: 9 },
  platform: "UNIX",
});
const zipPath = path.join(skillRoot, "viewer-dist.zip");
fs.writeFileSync(zipPath, zipBuffer);

// package.json in the skill is a minimal marker the self-contained CLI uses to locate
// its root (findRoot walks up to the first package.json) and read its version. It is not
// the buildable source manifest.
const sourcePkg = JSON.parse(fs.readFileSync(path.join(sourceRoot, "package.json"), "utf8"));
const marker = {
  name: "solution-architecture-modelling",
  version: sourcePkg.version,
  private: true,
  type: "module",
  description:
    "Distributable of the solution-architecture-modelling skill: the self-contained CLI " +
    "(bin/solution-architecture.mjs), the JSON schema, docs, examples, and the prebuilt viewer " +
    "(viewer-dist.zip — unzip before serving). This manifest is the CLI's root marker — the " +
    "buildable/testable source lives in the repo-root solution-architecture-modelling/ project.",
};
fs.writeFileSync(path.join(skillRoot, "package.json"), `${JSON.stringify(marker, null, 2)}\n`);

console.log(
  `Synced dist into ${path.relative(sourceRoot, skillRoot)}/ ` +
    `(viewer-dist.zip ${(zipBuffer.length / 1024 / 1024).toFixed(2)} MB)`,
);
