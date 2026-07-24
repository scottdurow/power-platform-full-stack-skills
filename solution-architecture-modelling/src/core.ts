// Small cross-cutting helpers for the solution architecture modelling engine.
import crypto from "node:crypto";
import fs from "node:fs";
import { PACKAGE_JSON_PATH } from "./paths.js";

export type Dict = Record<string, any>;

export function sha256Hex(content: string): string {
  return crypto.createHash("sha256").update(content, "utf8").digest("hex");
}

// Mirrors Python safe(): keep alphanumerics and underscore, replace everything else with "_".
export function safe(value: string): string {
  let out = "";
  for (const character of String(value)) {
    out += /[\p{L}\p{N}]/u.test(character) || character === "_" ? character : "_";
  }
  return out;
}

export function esc(value: any): string {
  return String(value).replace(/"/g, "'").replace(/\n/g, " ");
}

export function short(value: any, limit = 100): string {
  const collapsed = String(value).split(/\s+/).filter((part) => part.length > 0).join(" ");
  return collapsed.length <= limit ? collapsed : collapsed.slice(0, limit - 1) + "\u2026";
}

// Mirrors Python's Path.read_text(): decode UTF-8 and apply universal-newline
// translation (\r\n and lone \r become \n) so digests are stable across line endings.
export function readTextNormalized(path: string): string {
  return fs.readFileSync(path, "utf8").replace(/\r\n?/g, "\n");
}

// Boxed marker for values that Python represents as `float`. JavaScript numbers do
// not distinguish 100 from 100.0, but Python's json.dumps emits whole-number floats
// with a trailing ".0" (e.g. 100.0). Wrapping a value in PyFloat lets pyStringify
// reproduce that byte-for-byte so digests and embedded payloads match the reference.
export class PyFloat {
  constructor(public value: number) {}
}

export function pyFloat(value: number): PyFloat {
  return new PyFloat(value);
}

// Mirrors Python repr(float): shortest round-trip form, with ".0" appended to whole numbers.
export function pyFloatRepr(value: number): string {
  if (!Number.isFinite(value)) {
    return Number.isNaN(value) ? "NaN" : value > 0 ? "Infinity" : "-Infinity";
  }
  if (Number.isInteger(value)) return `${value}.0`;
  return String(value);
}

const PYFLOAT_SENTINEL_PREFIX = "\u0001@PF:";
const PYFLOAT_SENTINEL_SUFFIX = "\u0001";
const PYFLOAT_SENTINEL_RE = /"\\u0001@PF:([0-9eE.+\-]+)\\u0001"/g;

// Mirrors Python json.dumps with ensure_ascii=False, honouring PyFloat markers.
// Pass indent for pretty output (matches json.dumps(indent=n)); omit for the compact
// separators=(",", ":") form used by canonical_digest and the embedded browser payload.
export function pyStringify(value: any, indent?: number): string {
  const json = JSON.stringify(
    value,
    (_key, item) =>
      item instanceof PyFloat
        ? PYFLOAT_SENTINEL_PREFIX + pyFloatRepr(item.value) + PYFLOAT_SENTINEL_SUFFIX
        : item,
    indent,
  );
  return json.replace(PYFLOAT_SENTINEL_RE, "$1");
}

function canonicalize(value: any): any {
  if (value === null || value === undefined || typeof value !== "object") return value;
  if (value instanceof PyFloat) return value;
  if (Array.isArray(value)) return value.map(canonicalize);
  const out: Dict = {};
  for (const key of Object.keys(value).sort()) {
    out[key] = canonicalize(value[key]);
  }
  return out;
}

// Mirrors Python json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).
export function canonicalDigest(value: any): string {
  return sha256Hex(pyStringify(canonicalize(value)));
}

export function toolVersion(): string {
  if (!fs.existsSync(PACKAGE_JSON_PATH)) return "unknown";
  const parsed = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, "utf8"));
  return String(parsed.version ?? "unknown");
}

export function browserRevision(
  payload: Dict,
  profileDocument?: Dict | null,
): string {
  return canonicalDigest({
    payload,
    profile: profileDocument ?? {},
  });
}

export function schemaFields(schema: Dict): Record<string, Dict> {
  const out: Record<string, Dict> = {};
  for (const field of schema.fields ?? []) {
    if (field && field.id) out[field.id] = field;
  }
  return out;
}

export function criterionId(criterion: any): string | null {
  return criterion && typeof criterion === "object" ? (criterion.id ?? null) : null;
}

export function criterionStatement(criterion: any): string {
  if (criterion && typeof criterion === "object") return String(criterion.statement ?? "");
  return String(criterion);
}

// Kahn topological sort with sorted tie-breaking, matching dependency_order().
export function dependencyOrder(records: Dict[]): { ordered: Dict[]; cyclic: string[] } {
  const byId: Record<string, Dict> = {};
  for (const record of records) byId[record.id] = record;
  const indegree: Record<string, number> = {};
  for (const id of Object.keys(byId)) indegree[id] = 0;
  const dependants: Record<string, string[]> = {};
  for (const record of records) {
    for (const dependency of record.dependsOn ?? []) {
      if (dependency in byId) {
        indegree[record.id] += 1;
        (dependants[dependency] ??= []).push(record.id);
      }
    }
  }
  const queue: string[] = Object.keys(indegree).filter((id) => indegree[id] === 0).sort();
  const ordered: Dict[] = [];
  while (queue.length) {
    const recordId = queue.shift() as string;
    ordered.push(byId[recordId]);
    for (const dependant of [...(dependants[recordId] ?? [])].sort()) {
      indegree[dependant] -= 1;
      if (indegree[dependant] === 0) queue.push(dependant);
    }
  }
  const cyclic = Object.keys(indegree).filter((id) => indegree[id] > 0).sort();
  return { ordered, cyclic };
}

export function selectorTargets(selector: string | null | undefined, attribute: string, recordId: string): boolean {
  if (!selector) return false;
  const match = /^\[([A-Za-z0-9_-]+)=(?:"([^"]+)"|'([^']+)')\]$/.exec(selector.trim());
  if (!match) return false;
  return match[1] === attribute && (match[2] ?? match[3]) === recordId;
}
