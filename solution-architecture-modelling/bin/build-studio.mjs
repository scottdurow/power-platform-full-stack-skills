#!/usr/bin/env node
// Builds the client-side "studio" bundle: the real compile pipeline (src/browser.ts and its
// dependencies) with node builtins redirected to browser shims and a virtual filesystem. Emits
// dist/studio-bundle.mjs (an ESM module that sets globalThis.__SA_STUDIO__). The workbench viewer
// imports this bundle to compile an uploaded model ZIP entirely client-side, and the studio-compile
// test asserts it produces byte-identical payloads to the Node engine.
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const browserDir = path.join(root, "src", "browser");
const distDir = path.join(root, "dist");

const shimModules = {
  "node:fs": path.join(browserDir, "shim-fs.ts"),
  "node:path": path.join(browserDir, "shim-path.ts"),
  "node:crypto": path.join(browserDir, "shim-crypto.ts"),
  "node:os": path.join(browserDir, "shim-os.ts"),
  "node:child_process": path.join(browserDir, "shim-child_process.ts"),
  "node:url": path.join(browserDir, "shim-url.ts"),
};

// Redirect node builtins and the engine's paths.js to the browser shims.
const shimPlugin = {
  name: "sa-browser-shims",
  setup(builder) {
    builder.onResolve({ filter: /^node:(fs|path|crypto|os|child_process|url)$/ }, (args) => ({
      path: shimModules[args.path],
    }));
    // Both the engine (src/paths.ts) and studio-entry import "./paths.js"; route every
    // paths.js request to the browser paths module. "shim-path.js" does NOT match (no trailing 's').
    builder.onResolve({ filter: /(^|\/)paths\.js$/ }, () => ({
      path: path.join(browserDir, "paths.ts"),
    }));
  },
};

const result = await build({
  entryPoints: [path.join(browserDir, "studio-entry.ts")],
  bundle: true,
  platform: "browser",
  format: "esm",
  target: ["es2020"],
  write: false,
  logLevel: "info",
  legalComments: "none",
  loader: { ".html": "text" },
  define: {
    "process.platform": JSON.stringify("linux"),
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  plugins: [shimPlugin],
});

const bundleJs = result.outputFiles[0].text;
fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(path.join(distDir, "studio-bundle.mjs"), bundleJs, "utf-8");
process.stdout.write(`Wrote dist/studio-bundle.mjs (${Math.round(bundleJs.length / 1024)} KB)\n`);
