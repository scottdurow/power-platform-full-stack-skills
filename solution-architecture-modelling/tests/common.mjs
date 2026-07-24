import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

const HERE = path.dirname(fileURLToPath(import.meta.url));

export const ROOT = path.resolve(HERE, "..");
export const SCRIPT = path.join(ROOT, "bin", "solution-architecture.mjs");
export const EXAMPLE = path.join(ROOT, "examples", "tenant-repairs", "model");

/**
 * Copy the flagship tenant-repairs model into a throwaway temp directory so a
 * test can mutate it. Returns the model directory plus a cleanup function.
 * Mirrors common.copy_model() (temp/model + sibling prototype.html).
 */
export function copyModel() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sa-model-"));
  const model = path.join(dir, "model");
  fs.cpSync(EXAMPLE, model, { recursive: true });
  fs.copyFileSync(path.join(EXAMPLE, "..", "prototype.html"), path.join(dir, "prototype.html"));
  const cleanup = () => fs.rmSync(dir, { recursive: true, force: true });
  return { dir, model, cleanup };
}

/**
 * Invoke the bundled CLI as a subprocess, mirroring common.run().
 * Returns { returncode, stdout, stderr } so ported assertions read like Python.
 */
export function run(...args) {
  const result = spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: ROOT,
    encoding: "utf8",
  });
  return {
    returncode: result.status,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

/**
 * Create a throwaway temp directory, mirroring tempfile.TemporaryDirectory().
 * Returns the directory path plus a cleanup function.
 */
export function tempDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sa-tmp-"));
  const cleanup = () => fs.rmSync(dir, { recursive: true, force: true });
  return { dir, cleanup };
}

// PyYAML's safe_load/safe_dump operate on YAML 1.1, where scalars such as
// `2027-03-31` (timestamp) and `yes`/`no` (booleans) are typed. The engine reads
// models with the same 1.1 semantics, so the test helpers must round-trip through
// 1.1 too — otherwise a 1.2 dump emits date-like strings unquoted and the 1.1
// reader turns them back into Dates/booleans, corrupting the mutated model.
export function loadYaml(filePath) {
  return YAML.parse(fs.readFileSync(filePath, "utf8"), { version: "1.1", merge: true });
}

export function saveYaml(filePath, value) {
  fs.writeFileSync(filePath, YAML.stringify(value, { version: "1.1", lineWidth: 0 }), "utf8");
}

/**
 * Iterate the *.yaml files directly under a directory (non-recursive),
 * mirroring Path.glob("*.yaml") used by the structural example tests.
 */
export function globYaml(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory)
    .filter((name) => name.endsWith(".yaml"))
    .sort()
    .map((name) => path.join(directory, name));
}
