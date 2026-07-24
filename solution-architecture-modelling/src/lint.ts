// Lint report helpers for the solution architecture modelling engine.
import fs from "node:fs";
import path from "node:path";
import { parseDocument, LineCounter, isMap, isSeq, isScalar, type Node } from "yaml";
import { iterAddressableRecords, type LoadedDoc } from "./model.js";
import type { Dict } from "./core.js";

export function issueCode(message: string): string {
  const lowered = message.toLowerCase();
  const patterns: [string, string][] = [
    ["duplicate", "REF001"], ["missing source", "REF002"], ["missing target", "REF003"],
    ["unknown", "REF004"], ["dataverse", "DAT001"], ["choice", "DAT002"],
    ["foreign key", "DAT003"], ["relationship", "DAT004"], ["storyboard", "UI001"],
    ["prototype", "UI002"], ["technology", "TEC001"], ["realization", "TRC001"],
    ["requirement", "TRC002"], ["security", "SEC001"], ["crossing", "SEC002"],
    ["view", "VIEW001"], ["single-item", "LAY001"], ["assumption", "REV001"],
  ];
  for (const [fragment, code] of patterns) {
    if (lowered.includes(fragment)) return code;
  }
  return "SEM001";
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toPosix(value: string): string {
  return value.split(path.sep).join("/");
}

export function recordOriginMap(
  semantic: Dict,
  loadedDocs: LoadedDoc[],
  modelDir: string,
): Record<string, Dict> {
  const knownIds = new Set<string>();
  for (const entry of iterAddressableRecords(semantic)) {
    if (entry.id) knownIds.add(entry.id);
  }
  const origins: Record<string, Dict> = {};
  const packageRoot = path.dirname(path.resolve(modelDir));

  function idNodes(node: Node | null, lineCounter: LineCounter): { value: string; line: number }[] {
    const found: { value: string; line: number }[] = [];
    if (isMap(node)) {
      for (const item of node.items) {
        if (isScalar(item.key) && String(item.key.value) === "id" && isScalar(item.value)) {
          const range = item.value.range;
          const line = range ? lineCounter.linePos(range[0]).line : 1;
          found.push({ value: String(item.value.value), line });
        }
        found.push(...idNodes((item.value ?? null) as Node | null, lineCounter));
      }
    } else if (isSeq(node)) {
      for (const child of node.items) {
        found.push(...idNodes(child as Node, lineCounter));
      }
    }
    return found;
  }

  for (const { path: docPath } of loadedDocs) {
    const resolved = path.resolve(docPath);
    let uri: string;
    const rel = path.relative(packageRoot, resolved);
    if (rel && !rel.startsWith("..") && !path.isAbsolute(rel)) {
      uri = toPosix(rel);
    } else {
      uri = path.basename(docPath);
    }
    const content = fs.readFileSync(docPath, "utf8");
    const lineCounter = new LineCounter();
    const doc = parseDocument(content, { lineCounter, version: "1.1", merge: true, uniqueKeys: false });
    for (const idNode of idNodes((doc.contents ?? null) as Node | null, lineCounter)) {
      if (knownIds.has(idNode.value) && !(idNode.value in origins)) {
        origins[idNode.value] = { uri, line: idNode.line };
      }
    }
  }
  return origins;
}

export function issueLocation(message: string, origins: Record<string, Dict>): Dict | null {
  const matches: string[] = [];
  for (const recordId of Object.keys(origins)) {
    const pattern = new RegExp(`(?<![A-Za-z0-9._-])${escapeRegExp(recordId)}(?![A-Za-z0-9._-])`);
    if (pattern.test(message)) matches.push(recordId);
  }
  if (!matches.length) return null;
  let best = matches[0];
  for (const candidate of matches) {
    if (candidate.length > best.length) best = candidate;
  }
  return origins[best];
}

export function lintReport(
  semantic: Dict,
  errors: string[],
  warnings: string[],
  origins: Record<string, Dict> | null = null,
): Dict {
  const resolvedOrigins = origins ?? {};

  const issue = (level: string, message: string): Dict => {
    const result: Dict = { level, code: issueCode(message), message };
    const location = issueLocation(message, resolvedOrigins);
    if (location) result.location = location;
    return result;
  };

  const issues = [
    ...errors.map((item) => issue("error", item)),
    ...warnings.map((item) => issue("warning", item)),
  ];
  return {
    model: semantic.id ?? null,
    name: semantic.name ?? null,
    summary: { errors: errors.length, warnings: warnings.length, issues: issues.length },
    issues,
    meaning: {
      errors: "Provable structural, referential, or cross-layer inconsistencies.",
      warnings: "Likely omissions or facts that require human confirmation.",
      scope: "A clean lint result proves internal consistency, not business truth or product suitability.",
    },
  };
}

export function lintMarkdown(report: Dict): string {
  const lines: string[] = [
    `# Model lint report: ${report.name}`, "",
    `- **Errors:** ${report.summary.errors}`,
    `- **Warnings:** ${report.summary.warnings}`, "",
    report.meaning.scope, "", "## Findings", "",
  ];
  if (!report.issues.length) {
    lines.push("No findings.");
  } else {
    for (const issue of report.issues) {
      const location = issue.location;
      const suffix = location ? ` (${location.uri}:${location.line})` : "";
      lines.push(`- **${issue.level.toUpperCase()} ${issue.code}:** ${issue.message}${suffix}`);
    }
  }
  return lines.join("\n") + "\n";
}

export function lintSarif(report: Dict): Dict {
  const rules: Record<string, Dict> = {};
  const results: Dict[] = [];
  for (const issue of report.issues) {
    if (!(issue.code in rules)) {
      rules[issue.code] = { id: issue.code, shortDescription: { text: issue.code } };
    }
    const result: Dict = { ruleId: issue.code, level: issue.level, message: { text: issue.message } };
    if (issue.location) {
      const location = issue.location;
      result.locations = [{
        physicalLocation: {
          artifactLocation: { uri: location.uri },
          region: { startLine: location.line },
        },
      }];
    }
    results.push(result);
  }
  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [{ tool: { driver: { name: "solution-architecture-lint", rules: Object.values(rules) } }, results }],
  };
}
