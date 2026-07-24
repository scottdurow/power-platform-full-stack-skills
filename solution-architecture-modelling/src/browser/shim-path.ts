// Browser shim for node:path, POSIX semantics only (the virtual filesystem uses "/"
// separators exclusively). Adapted from Node's path.posix implementation (MIT).

export const sep = "/";

function assertString(value: unknown, name: string): void {
  if (typeof value !== "string") {
    throw new TypeError(`Path "${name}" must be a string. Received ${typeof value}`);
  }
}

// Resolve "." and ".." segments in a path string.
function normalizeString(path: string, allowAboveRoot: boolean): string {
  let res = "";
  let lastSegmentLength = 0;
  let lastSlash = -1;
  let dots = 0;
  let code = 0;
  for (let i = 0; i <= path.length; i += 1) {
    if (i < path.length) code = path.charCodeAt(i);
    else if (code === 47) break;
    else code = 47;

    if (code === 47) {
      if (lastSlash === i - 1 || dots === 1) {
        // no-op: current directory
      } else if (dots === 2) {
        if (res.length < 2 || lastSegmentLength !== 2 || res.charCodeAt(res.length - 1) !== 46 || res.charCodeAt(res.length - 2) !== 46) {
          if (res.length > 2) {
            const lastSlashIndex = res.lastIndexOf("/");
            if (lastSlashIndex === -1) {
              res = "";
              lastSegmentLength = 0;
            } else {
              res = res.slice(0, lastSlashIndex);
              lastSegmentLength = res.length - 1 - res.lastIndexOf("/");
            }
            lastSlash = i;
            dots = 0;
            continue;
          } else if (res.length !== 0) {
            res = "";
            lastSegmentLength = 0;
            lastSlash = i;
            dots = 0;
            continue;
          }
        }
        if (allowAboveRoot) {
          res += res.length > 0 ? "/.." : "..";
          lastSegmentLength = 2;
        }
      } else {
        if (res.length > 0) res += "/" + path.slice(lastSlash + 1, i);
        else res = path.slice(lastSlash + 1, i);
        lastSegmentLength = i - lastSlash - 1;
      }
      lastSlash = i;
      dots = 0;
    } else if (code === 46 && dots !== -1) {
      dots += 1;
    } else {
      dots = -1;
    }
  }
  return res;
}

export function isAbsolute(path: string): boolean {
  assertString(path, "path");
  return path.length > 0 && path.charCodeAt(0) === 47;
}

export function normalize(path: string): string {
  assertString(path, "path");
  if (path.length === 0) return ".";
  const isAbs = path.charCodeAt(0) === 47;
  const trailingSeparator = path.charCodeAt(path.length - 1) === 47;
  let normalized = normalizeString(path, !isAbs);
  if (normalized.length === 0 && !isAbs) normalized = ".";
  if (normalized.length > 0 && trailingSeparator) normalized += "/";
  return isAbs ? "/" + normalized : normalized;
}

export function join(...parts: string[]): string {
  if (parts.length === 0) return ".";
  let joined = "";
  for (const part of parts) {
    assertString(part, "path");
    if (part.length > 0) {
      if (joined.length === 0) joined = part;
      else joined += "/" + part;
    }
  }
  if (joined.length === 0) return ".";
  return normalize(joined);
}

export function resolve(...parts: string[]): string {
  let resolved = "";
  let resolvedAbsolute = false;
  for (let i = parts.length - 1; i >= -1 && !resolvedAbsolute; i -= 1) {
    // The virtual FS root is "/"; there is no process.cwd() in the browser.
    const path = i >= 0 ? parts[i] : "/";
    assertString(path, "path");
    if (path.length === 0) continue;
    resolved = path + "/" + resolved;
    resolvedAbsolute = path.charCodeAt(0) === 47;
  }
  resolved = normalizeString(resolved, !resolvedAbsolute);
  if (resolvedAbsolute) return resolved.length > 0 ? "/" + resolved : "/";
  return resolved.length > 0 ? resolved : ".";
}

export function relative(from: string, to: string): string {
  assertString(from, "from");
  assertString(to, "to");
  if (from === to) return "";
  from = resolve(from);
  to = resolve(to);
  if (from === to) return "";

  const fromStart = 1;
  const fromEnd = from.length;
  const fromLen = fromEnd - fromStart;
  const toStart = 1;
  const toLen = to.length - toStart;
  const length = fromLen < toLen ? fromLen : toLen;
  let lastCommonSep = -1;
  let i = 0;
  for (; i < length; i += 1) {
    const fromCode = from.charCodeAt(fromStart + i);
    if (fromCode !== to.charCodeAt(toStart + i)) break;
    else if (fromCode === 47) lastCommonSep = i;
  }
  if (i === length) {
    if (toLen > length) {
      if (to.charCodeAt(toStart + i) === 47) return to.slice(toStart + i + 1);
      if (i === 0) return to.slice(toStart + i);
    } else if (fromLen > length) {
      if (from.charCodeAt(fromStart + i) === 47) lastCommonSep = i;
      else if (i === 0) lastCommonSep = 0;
    }
  }

  let out = "";
  for (i = fromStart + lastCommonSep + 1; i <= fromEnd; i += 1) {
    if (i === fromEnd || from.charCodeAt(i) === 47) {
      out += out.length === 0 ? ".." : "/..";
    }
  }
  return out + to.slice(toStart + lastCommonSep);
}

export function dirname(path: string): string {
  assertString(path, "path");
  if (path.length === 0) return ".";
  const hasRoot = path.charCodeAt(0) === 47;
  let end = -1;
  let matchedSlash = true;
  for (let i = path.length - 1; i >= 1; i -= 1) {
    if (path.charCodeAt(i) === 47) {
      if (!matchedSlash) {
        end = i;
        break;
      }
    } else {
      matchedSlash = false;
    }
  }
  if (end === -1) return hasRoot ? "/" : ".";
  if (hasRoot && end === 1) return "//";
  return path.slice(0, end);
}

export function basename(path: string, ext?: string): string {
  assertString(path, "path");
  let start = 0;
  let end = -1;
  let matchedSlash = true;
  for (let i = path.length - 1; i >= 0; i -= 1) {
    if (path.charCodeAt(i) === 47) {
      if (!matchedSlash) {
        start = i + 1;
        break;
      }
    } else if (end === -1) {
      matchedSlash = false;
      end = i + 1;
    }
  }
  const base = end === -1 ? "" : path.slice(start, end);
  if (ext && base.endsWith(ext) && base !== ext) {
    return base.slice(0, base.length - ext.length);
  }
  return base;
}

export function extname(path: string): string {
  assertString(path, "path");
  let startDot = -1;
  let startPart = 0;
  let end = -1;
  let matchedSlash = true;
  let preDotState = 0;
  for (let i = path.length - 1; i >= 0; i -= 1) {
    const code = path.charCodeAt(i);
    if (code === 47) {
      if (!matchedSlash) {
        startPart = i + 1;
        break;
      }
      continue;
    }
    if (end === -1) {
      matchedSlash = false;
      end = i + 1;
    }
    if (code === 46) {
      if (startDot === -1) startDot = i;
      else if (preDotState !== 1) preDotState = 1;
    } else if (startDot !== -1) {
      preDotState = -1;
    }
  }
  if (startDot === -1 || end === -1 || preDotState === 0 || (preDotState === 1 && startDot === end - 1 && startDot === startPart + 1)) {
    return "";
  }
  return path.slice(startDot, end);
}

export default { sep, isAbsolute, normalize, join, resolve, relative, dirname, basename, extname };
