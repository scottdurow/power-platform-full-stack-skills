import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { ROOT } from "./common.mjs";

function splitLines(text) {
  const lines = text.split(/\r\n|\r|\n/);
  if (lines.length && lines[lines.length - 1] === "") lines.pop();
  return lines;
}

test("skill discovery metadata and relative links are valid", () => {
  const skillPath = path.join(ROOT, "SKILL.md");
  const source = fs.readFileSync(skillPath, "utf-8");
  const frontmatter = source.split("---")[1];

  assert.ok(frontmatter.includes("name: solution-architecture-modelling"));
  const description = frontmatter.match(/^description:\s*(.+)$/m);
  assert.ok(description);
  const lowered = description[1].toLowerCase();
  for (const phrase of ["solution architecture", "architecture review", "power platform", "dataverse", "raci"]) {
    assert.ok(lowered.includes(phrase), phrase);
  }
  assert.ok(splitLines(source).length <= 450);
  for (const match of source.matchAll(/\]\((\.\/[^)#]+)/g)) {
    const target = match[1];
    assert.ok(fs.existsSync(path.join(ROOT, target.slice(2))), target);
  }
});

test("package scripts cover all examples", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf-8"));
  const scripts = pkg.scripts;

  for (const name of ["tenant-repairs", "community-grants", "pharmacovigilance", "trade-finance"]) {
    assert.ok(scripts["assess:portfolio"].includes(name), name);
  }
  assert.ok(scripts["generate:portfolio"].includes("generate:example"));
  assert.ok("sync:skill" in scripts);
  assert.ok("build:skill" in scripts);
});

test("public documentation matches package behavior", () => {
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf-8");
  const install = fs.readFileSync(path.join(ROOT, "INSTALL.md"), "utf-8");
  const examples = fs.readFileSync(path.join(ROOT, "examples", "README.md"), "utf-8");
  const tenant = fs.readFileSync(path.join(ROOT, "examples", "tenant-repairs", "README.md"), "utf-8");
  const linting = fs.readFileSync(path.join(ROOT, "docs", "linting.md"), "utf-8");

  assert.ok(readme.includes("All four examples must score 100/100 structurally"));
  assert.ok(examples.includes("All four examples currently score **100/100**"));
  assert.ok(examples.includes("Tenant Repairs"));
  assert.ok(linting.includes("Generation is transactional"));
  assert.ok(linting.includes("combined generation-input"));
  assert.ok(install.includes("## Register the skill"));
});

test("shipped skill dist is self contained and runnable", (t) => {
  // The distribution path is `npm run sync:skill`, which writes ../skills/solution-architecture-modelling.
  // Assert the artifact that actually ships is complete and its bundled CLI runs end to end.
  const installed = path.resolve(ROOT, "..", "skills", "solution-architecture-modelling");
  if (!fs.existsSync(installed)) {
    t.skip("shipped skill not present — run: npm run build:skill");
    return;
  }

  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "sa-skill-"));
  t.after(() => fs.rmSync(workspace, { recursive: true, force: true }));

  assert.ok(fs.statSync(path.join(installed, "SKILL.md")).isFile());
  assert.ok(fs.statSync(path.join(installed, "bin", "solution-architecture.mjs")).isFile());
  assert.ok(fs.statSync(path.join(installed, "docs", "model-contract.md")).isFile());
  assert.ok(fs.statSync(path.join(installed, "examples", "tenant-repairs", "model", "model.yaml")).isFile());
  // package.json is the marker the self-contained CLI uses to locate its root and the schema.
  assert.ok(fs.statSync(path.join(installed, "package.json")).isFile());
  assert.ok(fs.statSync(path.join(installed, "semantic-model.schema.json")).isFile());
  // The viewer ships zipped only — never both forms, never generated packs or node_modules.
  assert.ok(fs.statSync(path.join(installed, "viewer-dist.zip")).isFile());
  assert.ok(!fs.existsSync(path.join(installed, "viewer-dist")));
  assert.ok(!fs.existsSync(path.join(installed, "examples", "tenant-repairs", "generated")));
  assert.ok(!fs.existsSync(path.join(installed, "node_modules")));

  const bundle = path.join(installed, "bin", "solution-architecture.mjs");
  const modelDir = path.join(installed, "examples", "tenant-repairs", "model");

  const validation = spawnSync(process.execPath, [bundle, "validate", modelDir], { encoding: "utf-8" });
  assert.strictEqual(validation.status, 0, (validation.stdout ?? "") + (validation.stderr ?? ""));
  assert.ok(validation.stdout.includes("Validation passed with 0 errors"));

  const assessment = spawnSync(
    process.execPath,
    [bundle, "assess", modelDir, "--format", "json", "--strict"],
    { encoding: "utf-8" },
  );
  assert.strictEqual(assessment.status, 0, (assessment.stdout ?? "") + (assessment.stderr ?? ""));
  assert.strictEqual(JSON.parse(assessment.stdout).score, 100);

  const output = path.join(workspace, "generated-review");
  const generation = spawnSync(process.execPath, [bundle, "generate", modelDir, "--out", output], {
    encoding: "utf-8",
  });
  assert.strictEqual(generation.status, 0, (generation.stdout ?? "") + (generation.stderr ?? ""));
  assert.ok(fs.statSync(path.join(output, "model.json")).isFile());
  const manifest = JSON.parse(fs.readFileSync(path.join(output, "diagram-manifest.json"), "utf-8"));
  assert.ok("generationInputSha256" in manifest.source);
  assert.ok(new Set(manifest.files.map((item) => item.path)).has("model.json"));
});
