#!/usr/bin/env node
// Compiles the bundled example models into JSON payloads the workbench ships as presets.
// The default (tenant-repairs) loads instantly without a ZIP upload; the others are optional
// presets. Uses the engine's own compile + pyStringify so the payload is byte-identical to the
// browser ZIP-upload path (compileZip), keeping one payload contract for the whole UI.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..", "..");
const distDir = path.join(repoRoot, "dist");

const browserModule = await import(pathToFileURL(path.join(distDir, "browser.js")).href);
const coreModule = await import(pathToFileURL(path.join(distDir, "core.js")).href);
const { compileBrowserModel } = browserModule;
const { pyStringify } = coreModule;

const outDir = path.join(here, "..", "src", "data", "models");
fs.mkdirSync(outDir, { recursive: true });

const presets = [
  { key: "tenant-repairs", label: "Tenant Repairs", default: true },
  { key: "community-grants", label: "Community Grants" },
  { key: "pharmacovigilance", label: "Pharmacovigilance" },
  { key: "trade-finance", label: "Trade Finance" },
];

const manifest = [];
for (const preset of presets) {
  const modelDir = path.join(repoRoot, "examples", preset.key, "model");
  if (!fs.existsSync(modelDir)) {
    console.warn(`Skipping ${preset.key}: no model at ${modelDir}`);
    continue;
  }
  const { payload } = compileBrowserModel(modelDir);
  const normalized = JSON.parse(pyStringify(payload));
  const outFile = path.join(outDir, `${preset.key}.json`);
  fs.writeFileSync(outFile, JSON.stringify(normalized), "utf-8");
  const bytes = fs.statSync(outFile).size;
  manifest.push({
    key: preset.key,
    label: preset.label,
    default: Boolean(preset.default),
    name: normalized.model?.name ?? preset.label,
    views: (normalized.views ?? []).length,
    records: Object.keys(normalized.records ?? {}).length,
  });
  console.log(`Wrote ${preset.key}.json (${Math.round(bytes / 1024)} KB, ${manifest.at(-1).views} views)`);
}

fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2), "utf-8");
console.log(`Wrote manifest.json (${manifest.length} presets)`);
