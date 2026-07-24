// Browser entry: exposes the real compile pipeline to the static studio page. Seeds the
// engine assets into the virtual filesystem, then compiles an uploaded model (a ZIP of the
// model source folder) entirely client-side, producing the same payload the Node engine and
// the `serve` API return. Attaches window.__SA_STUDIO__.
import JSZip from "jszip";
import schemaJson from "../../semantic-model.schema.json";
import packageJson from "../../package.json";
import * as vfs from "./vfs.js";
import { SCHEMA_PATH, PACKAGE_JSON_PATH } from "./paths.js";
import { compileBrowserModel } from "../browser.js";
import { pyStringify } from "../core.js";

// Seed the engine assets once. They persist across every model reset.
vfs.seedAsset(SCHEMA_PATH, JSON.stringify(schemaJson));
vfs.seedAsset(PACKAGE_JSON_PATH, JSON.stringify(packageJson));

const MOUNT = "/pkg";
const MAX_ENTRIES = 5000;
const MAX_TOTAL_BYTES = 96 * 1024 * 1024;
const MAX_FILE_BYTES = 24 * 1024 * 1024;

// Reject zip-slip / absolute paths and normalise to a clean relative POSIX path.
function sanitizeEntryName(name: string): string {
  const posix = name.replace(/\\/g, "/");
  if (posix.startsWith("/")) throw new Error(`Archive entry uses an absolute path: ${name}`);
  for (const segment of posix.split("/")) {
    if (segment === "..") throw new Error(`Archive entry escapes the archive root: ${name}`);
  }
  return posix.replace(/^\.\//, "").replace(/\/+$/, "");
}

// Mount a map of { relativePath: textContent } and return the detected model directory
// (the directory holding the shallowest model.yaml).
function mountFiles(fileMap: Record<string, string>): string {
  vfs.resetModel();
  let modelYamlPath: string | null = null;
  let shallowest = Number.POSITIVE_INFINITY;
  for (const [rawName, content] of Object.entries(fileMap)) {
    const clean = sanitizeEntryName(rawName);
    if (!clean) continue;
    const full = `${MOUNT}/${clean}`;
    vfs.writeFile(full, content);
    if (clean.split("/").pop() === "model.yaml") {
      const depth = clean.split("/").length;
      if (depth < shallowest) {
        shallowest = depth;
        modelYamlPath = full;
      }
    }
  }
  if (!modelYamlPath) {
    throw new Error("No model.yaml was found in the uploaded archive. Zip the folder that contains the model directory.");
  }
  const suffix = "/model.yaml";
  return modelYamlPath.endsWith(suffix) ? modelYamlPath.slice(0, -suffix.length) || MOUNT : MOUNT;
}

export interface CompileResult {
  payload: any;
  payloadJson: string;
  warnings: string[];
  modelName: string;
  modelDir: string;
}

// Compile from an already-decoded file map (used by tests and by compileZip). The payload is
// serialized through pyStringify and re-parsed so floats (PyFloat markers) become plain numbers,
// producing exactly the object the DATA_B64 / /api/model client paths deliver to the viewer.
export function compileFiles(fileMap: Record<string, string>): CompileResult {
  const modelDir = mountFiles(fileMap);
  const { payload, warnings } = compileBrowserModel(modelDir);
  const payloadJson = pyStringify(payload);
  const normalized = JSON.parse(payloadJson);
  const modelName = String(normalized?.model?.name ?? normalized?.model?.id ?? "Model");
  return { payload: normalized, payloadJson, warnings, modelName, modelDir };
}

// Decode a ZIP (ArrayBuffer/Uint8Array) into a file map, enforcing size/entry guards, then compile.
export async function compileZip(data: ArrayBuffer | Uint8Array): Promise<CompileResult> {
  const zip = await JSZip.loadAsync(data);
  const fileMap: Record<string, string> = {};
  const tasks: Promise<void>[] = [];
  let count = 0;
  let total = 0;
  zip.forEach((relativePath, entry) => {
    if (entry.dir) return;
    count += 1;
    if (count > MAX_ENTRIES) throw new Error(`Archive has too many entries (limit ${MAX_ENTRIES}).`);
    sanitizeEntryName(relativePath);
    const declared = Number((entry as any)?._data?.uncompressedSize ?? 0);
    if (declared > MAX_FILE_BYTES) throw new Error(`Archive entry is too large: ${relativePath}`);
    tasks.push(
      entry.async("string").then((text) => {
        if (text.length > MAX_FILE_BYTES) throw new Error(`Archive entry is too large: ${relativePath}`);
        total += text.length;
        if (total > MAX_TOTAL_BYTES) throw new Error("Archive is too large to open in the browser.");
        fileMap[relativePath] = text;
      }),
    );
  });
  await Promise.all(tasks);
  return compileFiles(fileMap);
}

export const studio = {
  version: String((packageJson as any).version ?? "unknown"),
  compileFiles,
  compileZip,
};

(globalThis as any).__SA_STUDIO__ = studio;

export default studio;
