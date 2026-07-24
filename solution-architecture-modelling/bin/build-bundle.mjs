#!/usr/bin/env node
// Bundles the TypeScript CLI (src/cli.ts) into a single self-contained ESM file at
// bin/solution-architecture.mjs so the installed skill runs without a node_modules folder.
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

await build({
  entryPoints: [path.join(root, "src", "cli.ts")],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node18",
  outfile: path.join(root, "bin", "solution-architecture.mjs"),
  // Bundled CommonJS dependencies (yaml, ajv) use require() internally; ESM output has no
  // require, so provide one via createRequire. esbuild's __require stub picks this up.
  banner: {
    js: [
      "#!/usr/bin/env node",
      "import { createRequire as __sa_createRequire } from 'node:module';",
      "import { fileURLToPath as __sa_fileURLToPath } from 'node:url';",
      "import { dirname as __sa_dirname } from 'node:path';",
      "const require = __sa_createRequire(import.meta.url);",
      "const __filename = __sa_fileURLToPath(import.meta.url);",
      "const __dirname = __sa_dirname(__filename);",
    ].join("\n"),
  },
  // The mermaid image renderer is invoked as a subprocess (npx mmdc), never imported, so nothing
  // here needs the heavyweight browser toolchain at bundle time. The Copilot SDK is loaded lazily
  // at runtime (dynamic import) and must stay out of the bundle.
  external: ["@mermaid-js/mermaid-cli"],
  logLevel: "info",
});
