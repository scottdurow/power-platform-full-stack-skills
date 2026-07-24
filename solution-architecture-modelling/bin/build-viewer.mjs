#!/usr/bin/env node
// Builds the workbench as a distributable static viewer and stages it at repo-root viewer-dist/.
// The distributable renders any generated pack without a rebuild: open viewer-dist/index.html with
// a model.json beside it, or index.html?model=<url>. Run this before installing the skill to ship
// the viewer (bin/sync-skill.mjs packs viewer-dist/ into the skill's viewer-dist.zip).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const workbench = path.join(root, "workbench");
const dest = path.join(root, "viewer-dist");

function run(args, cwd) {
  const res = spawnSync("npm", args, { cwd, stdio: "inherit", shell: true });
  if ((res.status ?? 1) !== 0) {
    console.error(`\nnpm ${args.join(" ")} failed in ${cwd}.`);
    process.exit(res.status ?? 1);
  }
}

if (!fs.existsSync(path.join(workbench, "node_modules"))) {
  console.log("Installing workbench dependencies...");
  run(["install"], workbench);
}
console.log("Building the workbench...");
run(["run", "build"], workbench);

const built = path.join(workbench, "dist");
if (!fs.existsSync(built)) {
  console.error(`Workbench build did not produce ${built}.`);
  process.exit(1);
}
fs.rmSync(dest, { recursive: true, force: true });
fs.cpSync(built, dest, { recursive: true });
console.log(
  `Staged distributable viewer at ${path.relative(root, dest)}/ ` +
    "(open index.html with a model.json beside it, or index.html?model=<url>).",
);
