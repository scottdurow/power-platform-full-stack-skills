import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";

function findRoot(): string {
  const start = path.dirname(fileURLToPath(import.meta.url));
  let dir = start;
  for (let i = 0; i < 10; i += 1) {
    if (fs.existsSync(path.join(dir, "package.json"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return start;
}

export const ROOT = findRoot();
export const SCHEMA_PATH = path.join(ROOT, "semantic-model.schema.json");
export const PACKAGE_JSON_PATH = path.join(ROOT, "package.json");
