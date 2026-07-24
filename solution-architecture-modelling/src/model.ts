// Model loading, indexing, and path helpers.
import fs from "node:fs";
import path from "node:path";
import { EOL } from "node:os";
import { parse as yamlParse, stringify as yamlStringify } from "yaml";
import { ARRAYS } from "./constants.js";
import type { Dict } from "./core.js";

// PyYAML SafeLoader parses YAML 1.1 (yes/no booleans), supports merge keys, and the
// UniqueKeyLoader rejects duplicate mapping keys. Match all three.
export function parseYaml(content: string): any {
  try {
    const value = yamlParse(content, { version: "1.1", merge: true, uniqueKeys: true });
    return value ?? {};
  } catch (error: any) {
    // Match the UniqueKeyLoader's ConstructorError wording so callers surface the same
    // "found duplicate key '<key>'" message the Python engine produced.
    if (error && error.code === "DUPLICATE_KEY" && Array.isArray(error.pos)) {
      const start = error.pos[0] as number;
      let end = start;
      while (end < content.length && content[end] !== ":" && content[end] !== "\n" && content[end] !== "\r") {
        end += 1;
      }
      const key = content.slice(start, end).trim();
      throw new Error(`while constructing a mapping\nfound duplicate key '${key}'`);
    }
    throw error;
  }
}

export function readYaml(filePath: string): Dict {
  return parseYaml(fs.readFileSync(filePath, "utf8")) as Dict;
}

export function writeYaml(filePath: string, data: any): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const text = yamlStringify(data, { lineWidth: 120, sortMapEntries: false });
  // Match Python Path.write_text: translate "\n" to the platform line separator (CRLF on Windows).
  fs.writeFileSync(filePath, EOL === "\n" ? text : text.replace(/\n/g, EOL), "utf8");
}

function isRelativeTo(child: string, parent: string): boolean {
  const rel = path.relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

export function resolveContainedPath(root: string, base: string, relativePath: string, label: string): string {
  if (path.isAbsolute(relativePath)) {
    throw new Error(`${label} must use a relative path inside ${path.resolve(root)}: ${relativePath}`);
  }
  const trustedRoot = path.resolve(root);
  const resolved = path.resolve(base, relativePath);
  if (!isRelativeTo(resolved, trustedRoot)) {
    throw new Error(`${label} escapes trusted root ${trustedRoot}: ${relativePath}`);
  }
  return resolved;
}

export function readProfileDocument(modelDir: string, semantic: Dict): Dict {
  const profilePath = semantic.profile?.path;
  if (!profilePath) return { profile: {} };
  const resolved = resolveContainedPath(modelDir, modelDir, profilePath, "profile path");
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    throw new Error(`Missing profile ${resolved}`);
  }
  return readYaml(resolved);
}

export function resolvePrototypePath(modelDir: string, uri: string): string {
  return resolveContainedPath(path.dirname(modelDir), modelDir, uri, "prototype URI");
}

export function flattenComponents(items: Dict[], inheritedParent: string | null = null): Dict[] {
  const flattened: Dict[] = [];
  for (const raw of items ?? []) {
    const component: Dict = { ...raw };
    const children = component.components ?? [];
    delete component.components;
    if (inheritedParent && !component.parent) component.parent = inheritedParent;
    flattened.push(component);
    flattened.push(...flattenComponents(children, component.id ?? null));
  }
  return flattened;
}

// Mirrors sorted(model_dir.rglob("*.yaml")): case-insensitive on Windows, matching PurePath ordering.
function sortKey(p: string): string {
  return process.platform === "win32" ? p.replace(/\\/g, "/").toLowerCase() : p;
}

function walkYaml(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkYaml(full));
    } else if (entry.isFile() && entry.name.endsWith(".yaml")) {
      results.push(full);
    }
  }
  return results;
}

export interface LoadedDoc {
  path: string;
  document: Dict;
}

export function loadModel(modelDir: string): { model: Dict; loadedDocs: LoadedDoc[] } {
  const rootPath = path.join(modelDir, "model.yaml");
  if (!fs.existsSync(rootPath)) {
    throw new Error(`Missing ${rootPath}`);
  }
  const rootDoc = readYaml(rootPath);
  const semantic: Dict = { ...(rootDoc.model ?? rootDoc.semanticModel ?? rootDoc) };
  for (const key of ARRAYS) {
    semantic[key] = key === "components"
      ? flattenComponents(semantic[key] ?? [])
      : [...(semantic[key] ?? [])];
  }
  const loadedDocs: LoadedDoc[] = [{ path: rootPath, document: rootDoc }];
  const allYaml = walkYaml(modelDir).sort((a, b) => {
    const ka = sortKey(a);
    const kb = sortKey(b);
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
  for (const filePath of allYaml) {
    if (filePath === rootPath) continue;
    const rel = path.relative(modelDir, filePath);
    if (rel.split(path.sep).includes("generated")) continue;
    const document = readYaml(filePath);
    loadedDocs.push({ path: filePath, document });
    for (const key of ARRAYS) {
      const values = document[key] ?? [];
      const additions = key === "components" ? flattenComponents(values) : values;
      semantic[key].push(...additions);
    }
  }
  return { model: { semanticModel: semantic }, loadedDocs };
}

export type IndexMap = Record<string, Record<string, Dict>>;

export function indexModel(semantic: Dict): IndexMap {
  const result: IndexMap = {};
  for (const key of ARRAYS) {
    const bucket: Record<string, Dict> = {};
    for (const item of semantic[key] ?? []) {
      if (item && typeof item === "object" && item.id) bucket[item.id] = item;
    }
    result[key] = bucket;
  }
  return result;
}

export interface AddressableRecord {
  id: string | null;
  type: string;
  record: Dict;
  owner: string | null;
}

export function iterAddressableRecords(semantic: Dict): AddressableRecord[] {
  const records: AddressableRecord[] = [];
  const add = (record: any, recordType: string, owner: string | null = null): void => {
    if (record && typeof record === "object" && !Array.isArray(record)) {
      records.push({ id: record.id ?? null, type: recordType, record, owner });
    }
  };
  for (const collection of ARRAYS) {
    for (const record of semantic[collection] ?? []) add(record, collection);
  }
  for (const requirement of semantic.requirements ?? []) {
    for (const criterion of requirement.acceptanceCriteria ?? []) add(criterion, "acceptanceCriteria", requirement.id ?? null);
  }
  for (const scenario of semantic.scenarios ?? []) {
    for (const stage of scenario.stages ?? []) add(stage, "stages", scenario.id ?? null);
  }
  for (const schema of semantic.dataSchemas ?? []) {
    for (const relationship of schema.relationships ?? []) add(relationship, "schemaRelationships", schema.id ?? null);
  }
  for (const screen of semantic.uiScreens ?? []) {
    for (const action of screen.actions ?? []) add(action, "actions", screen.id ?? null);
    for (const state of screen.states ?? []) add(state, "uiStates", screen.id ?? null);
  }
  for (const stateModel of semantic.stateModels ?? []) {
    for (const state of stateModel.states ?? []) add(state, "lifecycleStates", stateModel.id ?? null);
    for (const transition of stateModel.transitions ?? []) add(transition, "stateTransitions", stateModel.id ?? null);
  }
  for (const contract of semantic.contracts ?? []) {
    for (const operation of contract.operations ?? []) add(operation, "contractOperations", contract.id ?? null);
  }
  return records;
}

export function stageIndex(semantic: Dict): { stages: Record<string, Dict>; owner: Record<string, string> } {
  const stages: Record<string, Dict> = {};
  const owner: Record<string, string> = {};
  for (const scenario of semantic.scenarios ?? []) {
    for (const stage of scenario.stages ?? []) {
      if (stage.id) {
        stages[stage.id] = stage;
        owner[stage.id] = scenario.id;
      }
    }
  }
  return { stages, owner };
}

export function actionIndex(semantic: Dict): Record<string, Dict> {
  const result: Record<string, Dict> = {};
  for (const screen of semantic.uiScreens ?? []) {
    for (const raw of screen.actions ?? []) {
      const action: Dict = { ...raw, screen: screen.id };
      if (action.id) result[action.id] = action;
    }
  }
  return result;
}

export function stateIndex(semantic: Dict): Record<string, Dict> {
  const result: Record<string, Dict> = {};
  for (const screen of semantic.uiScreens ?? []) {
    for (const raw of screen.states ?? []) {
      const state: Dict = { ...raw, screen: screen.id };
      if (state.id) result[state.id] = state;
    }
  }
  return result;
}
