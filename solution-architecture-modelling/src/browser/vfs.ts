// In-memory virtual filesystem backing the browser fs shim. Seeded once with the engine
// assets (schema, template, package.json) that survive every model reset; model files are
// mounted per compile. All paths are canonical POSIX absolute paths.
import { resolve, dirname } from "./shim-path.js";

const files = new Map<string, string>();
const directories = new Set<string>(["/"]);
const assetFiles = new Map<string, string>();

function registerDirs(filePath: string): void {
  let dir = dirname(filePath);
  while (dir && !directories.has(dir)) {
    directories.add(dir);
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
}

function enoent(action: string, target: string): Error {
  const error: any = new Error(`ENOENT: no such file or directory, ${action} '${target}'`);
  error.code = "ENOENT";
  return error;
}

// Register a protected asset that is restored on every resetModel().
export function seedAsset(path: string, content: string): void {
  assetFiles.set(resolve(path), content);
}

// Clear all model files and restore the seeded assets.
export function resetModel(): void {
  files.clear();
  directories.clear();
  directories.add("/");
  for (const [path, content] of assetFiles) {
    files.set(path, content);
    registerDirs(path);
  }
}

export function writeFile(path: string, content: string): void {
  const resolved = resolve(path);
  files.set(resolved, content);
  registerDirs(resolved);
}

export function mkdir(path: string): void {
  const resolved = resolve(path);
  directories.add(resolved);
  registerDirs(resolved + "/.");
}

export function readFile(path: string): string {
  const content = files.get(resolve(path));
  if (content === undefined) throw enoent("open", resolve(path));
  return content;
}

export function exists(path: string): boolean {
  const resolved = resolve(path);
  return files.has(resolved) || directories.has(resolved);
}

export function isFile(path: string): boolean {
  return files.has(resolve(path));
}

export function isDirectory(path: string): boolean {
  return directories.has(resolve(path));
}

export interface VirtualEntry {
  name: string;
  dir: boolean;
}

export function readdir(path: string): VirtualEntry[] {
  const base = resolve(path);
  if (!directories.has(base)) throw enoent("scandir", base);
  const prefix = base === "/" ? "/" : base + "/";
  const fileNames = new Set<string>();
  const dirNames = new Set<string>();
  const collect = (iterable: Iterable<string>, markDir: boolean): void => {
    for (const full of iterable) {
      if (full === base || !full.startsWith(prefix)) continue;
      const rest = full.slice(prefix.length);
      if (rest.length === 0) continue;
      const slash = rest.indexOf("/");
      if (slash === -1) (markDir ? dirNames : fileNames).add(rest);
      else dirNames.add(rest.slice(0, slash));
    }
  };
  collect(files.keys(), false);
  collect(directories, true);
  const entries: VirtualEntry[] = [];
  for (const name of dirNames) entries.push({ name, dir: true });
  for (const name of fileNames) if (!dirNames.has(name)) entries.push({ name, dir: false });
  return entries;
}
