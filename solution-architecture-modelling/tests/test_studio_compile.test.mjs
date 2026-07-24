// Verifies the browser "studio" bundle compiles a model to byte-identical output to the
// Node engine, and that its archive guards hold. This is the fidelity contract for the
// client-side compiler used by dist/architecture-studio.html.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const DIST = path.join(ROOT, "dist");

// Build the { relativePath: text } map a user's model .zip would contain (the package folder,
// which holds model/ plus a sibling prototype.html), excluding any generated/ output.
function fileMapFor(pkgDir) {
  const map = {};
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const rel = path.relative(pkgDir, full).split(path.sep).join("/");
      if (rel.split("/").includes("generated")) continue;
      if (entry.isDirectory()) walk(full);
      else if (/\.(ya?ml|html?|json|md)$/i.test(entry.name)) map[rel] = fs.readFileSync(full, "utf8");
    }
  };
  walk(pkgDir);
  return map;
}

let studio;
let compileBrowserModel;
let pyStringify;
let ready = true;

before(async () => {
  try {
    ({ studio } = await import(pathToFileURL(path.join(DIST, "studio-bundle.mjs")).href));
    ({ compileBrowserModel } = await import(pathToFileURL(path.join(DIST, "browser.js")).href));
    ({ pyStringify } = await import(pathToFileURL(path.join(DIST, "core.js")).href));
  } catch (error) {
    ready = false;
    console.log(`# studio compile test skipped (build dist first): ${error.message}`);
  }
});

for (const pkg of ["tenant-repairs", "community-grants"]) {
  test(`browser studio compiles ${pkg} byte-identically to the Node engine`, (t) => {
    if (!ready) return t.skip("dist bundles not built");
    const pkgDir = path.join(ROOT, "examples", pkg);
    const nodePayload = compileBrowserModel(path.join(pkgDir, "model")).payload;
    const nodeJson = pyStringify(nodePayload);
    const result = studio.compileFiles(fileMapFor(pkgDir));
    assert.equal(
      result.payloadJson,
      nodeJson,
      `browser-compiled payload for ${pkg} does not match the Node engine byte-for-byte`,
    );
    assert.equal(result.payload.model.browserRevisionSha256, nodePayload.model.browserRevisionSha256);
    assert.equal(result.modelDir.endsWith("/model"), true);
  });
}

test("studio rejects zip-slip archive entries", (t) => {
  if (!ready) return t.skip("dist bundles not built");
  assert.throws(
    () => studio.compileFiles({ "../evil.yaml": "a: 1", "model.yaml": "model: {}" }),
    /escapes the archive/,
  );
});

test("studio requires a model.yaml in the archive", (t) => {
  if (!ready) return t.skip("dist bundles not built");
  assert.throws(() => studio.compileFiles({ "data/schemas.yaml": "dataSchemas: []" }), /No model\.yaml/);
});
