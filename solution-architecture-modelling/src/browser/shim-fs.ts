// Browser shim for node:fs, covering only the synchronous read surface the compile
// pipeline uses. Backed by the in-memory virtual filesystem (vfs).
import * as vfs from "./vfs.js";

export function readFileSync(path: string, _encoding?: string): string {
  return vfs.readFile(path);
}

export function existsSync(path: string): boolean {
  try {
    return vfs.exists(path);
  } catch {
    return false;
  }
}

export interface StatsLike {
  isFile(): boolean;
  isDirectory(): boolean;
}

export function statSync(path: string): StatsLike {
  const file = vfs.isFile(path);
  const directory = vfs.isDirectory(path);
  if (!file && !directory) {
    const error: any = new Error(`ENOENT: no such file or directory, stat '${path}'`);
    error.code = "ENOENT";
    throw error;
  }
  return { isFile: () => file, isDirectory: () => directory };
}

export interface DirentLike {
  name: string;
  isFile(): boolean;
  isDirectory(): boolean;
}

export function readdirSync(
  path: string,
  options?: { withFileTypes?: boolean },
): string[] | DirentLike[] {
  const entries = vfs.readdir(path);
  if (options && options.withFileTypes) {
    return entries.map((entry) => ({
      name: entry.name,
      isFile: () => !entry.dir,
      isDirectory: () => entry.dir,
    }));
  }
  return entries.map((entry) => entry.name);
}

export function mkdirSync(path: string, _options?: unknown): void {
  vfs.mkdir(path);
}

export function writeFileSync(path: string, content: string): void {
  vfs.writeFile(path, String(content));
}

const api = { readFileSync, existsSync, statSync, readdirSync, mkdirSync, writeFileSync };
export default api;
