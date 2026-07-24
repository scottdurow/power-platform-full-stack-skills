import { Dict } from "./core.js";
import { GENERATED_TABLE_MARKDOWN_HEADER } from "./constants.js";
import { iterAddressableRecords } from "./model.js";

export function recordCatalog(semantic: Dict): [Record<string, Dict>, [string, string, string][]] {
  const records: Record<string, Dict> = {};
  const ownership: [string, string, string][] = [];
  const add = (recordId: string | null, recordType: string, record: Dict, owner: string | null = null): void => {
    if (!recordId) return;
    if (recordId in records) {
      const existing = records[recordId];
      throw new Error(`duplicate addressable record id ${recordId} in ${existing.type} and ${recordType}`);
    }
    records[recordId] = { type: recordType, record, owner };
    if (owner) ownership.push([owner, recordId, "contains"]);
  };
  for (const entry of iterAddressableRecords(semantic)) {
    add(entry.id, entry.type, entry.record, entry.owner);
  }
  return [records, ownership];
}

export function exactReferences(value: any, knownIds: Set<string>, path = ""): [string, string][] {
  const references: [string, string][] = [];
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) {
      if (key === "id") continue;
      const childPath = path ? `${path}.${key}` : key;
      references.push(...exactReferences(child, knownIds, childPath));
    }
  } else if (Array.isArray(value)) {
    value.forEach((child, index) => {
      references.push(...exactReferences(child, knownIds, `${path}[${index}]`));
    });
  } else if (typeof value === "string" && knownIds.has(value)) {
    references.push([value, path]);
  }
  return references;
}

export function referenceGraph(semantic: Dict): [Record<string, Dict>, Dict[]] {
  const [records, ownership] = recordCatalog(semantic);
  const knownIds = new Set(Object.keys(records));
  const edges: Dict[] = [];
  const seen = new Set<string>();
  for (const [sourceId, entry] of Object.entries(records)) {
    for (const [targetId, path] of exactReferences(entry.record, knownIds)) {
      const key = `${sourceId}\u0000${targetId}\u0000${path}`;
      if (sourceId !== targetId && !seen.has(key)) {
        edges.push({ from: sourceId, to: targetId, kind: "reference", path });
        seen.add(key);
      }
    }
  }
  for (const [parent, child, kind] of ownership) {
    const key = `${parent}\u0000${child}\u0000${kind}`;
    if (!seen.has(key)) {
      edges.push({ from: parent, to: child, kind, path: kind });
      seen.add(key);
    }
  }
  return [records, edges];
}

function nameOrStatement(record: Dict, fallback: string): any {
  if ("name" in record) return record.name;
  if ("statement" in record) return record.statement;
  return fallback;
}

export function impact(document: Dict, target: string): Dict {
  const semantic = document.semanticModel;
  const [records, edges] = referenceGraph(semantic);
  if (!(target in records)) {
    const error: any = new Error(target);
    error.name = "KeyError";
    error.isKeyError = true;
    throw error;
  }

  const directDependencies = edges.filter((edge) => edge.from === target);
  const directDependents = edges.filter((edge) => edge.to === target);
  const reverse: Record<string, Dict[]> = {};
  for (const edge of edges) {
    (reverse[edge.to] ??= []).push(edge);
  }

  const impacted: Record<string, Dict> = {};
  const impactLeafTypes = new Set([
    "stakeholders", "concerns", "requirements", "decisions", "references", "assumptions",
    "risks", "qualityScenarios", "fitnessChecks", "accessRules", "testCases", "views",
    "storyboards", "workItems", "validationRules", "acceptanceCriteria",
  ]);
  const queue: [string, number, string[]][] = [[target, 0, [target]]];
  const visited = new Set<string>([target]);
  while (queue.length) {
    const [current, depth, route] = queue.shift()!;
    if (current !== target && impactLeafTypes.has(records[current].type)) {
      for (const edge of reverse[current] ?? []) {
        const dependant = edge.from;
        if (visited.has(dependant) || !impactLeafTypes.has(records[dependant].type)) continue;
        visited.add(dependant);
        impacted[dependant] = {
          id: dependant,
          recordType: records[dependant].type,
          name: nameOrStatement(records[dependant].record, dependant),
          depth: depth + 1,
          via: current,
          path: edge.path,
          route: [dependant, ...route],
        };
      }
      continue;
    }
    for (const edge of reverse[current] ?? []) {
      const dependant = edge.from;
      if (visited.has(dependant)) continue;
      visited.add(dependant);
      const nextRoute = [dependant, ...route];
      impacted[dependant] = {
        id: dependant,
        recordType: records[dependant].type,
        name: nameOrStatement(records[dependant].record, dependant),
        depth: depth + 1,
        via: current,
        path: edge.path,
        route: nextRoute,
      };
      queue.push([dependant, depth + 1, nextRoute]);
    }
  }

  const item = records[target].record;
  const grouped: Record<string, string[]> = {};
  for (const record of Object.values(impacted)) {
    (grouped[record.recordType] ??= []).push(record.id);
  }
  for (const values of Object.values(grouped)) {
    values.sort();
  }

  const notes: string[] = [];
  const recordType = records[target].type;
  if (item.type === "externalSystem" || ["contracts", "contractOperations"].includes(recordType)) {
    notes.push("Reconfirm contract version, authentication, error semantics, idempotency, and recovery evidence.");
  }
  if (["dataSchemas", "choiceSets", "schemaRelationships", "stateModels", "stateTransitions"].includes(recordType)) {
    notes.push("Classify compatibility and migration effects before changing persistent or exchanged data semantics.");
  }
  if (grouped.uiScreens || grouped.storyboards || grouped.testCases) {
    notes.push("Regenerate prototype-linked review artifacts and rerun affected usability and verification tasks.");
  }
  if (grouped.crossings || grouped.accessRules || grouped.risks) {
    notes.push("Recheck authorization, threat response, data minimisation, and residual risk.");
  }
  if (grouped.implementationArtifacts || grouped.workItems) {
    notes.push("Reorder or reopen affected implementation work and rerun its declared exit tests.");
  }

  const describe = (edge: Dict, endpoint: string): Dict => {
    const recordId = edge[endpoint];
    const record = records[recordId];
    return {
      id: recordId,
      recordType: record.type,
      name: nameOrStatement(record.record, recordId),
      kind: edge.kind,
      path: edge.path,
    };
  };

  const transitiveImpact = Object.values(impacted).sort((a, b) => {
    if (a.depth !== b.depth) return a.depth - b.depth;
    if (a.recordType !== b.recordType) return a.recordType < b.recordType ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });

  const impactByRecordType: Record<string, string[]> = {};
  for (const key of Object.keys(grouped).sort()) {
    impactByRecordType[key] = grouped[key];
  }

  return {
    target,
    recordType,
    name: nameOrStatement(item, target),
    directDependencies: directDependencies.map((edge) => describe(edge, "to")),
    directDependents: directDependents.map((edge) => describe(edge, "from")),
    transitiveImpact,
    impactByRecordType,
    reviewNotes: notes,
  };
}

export function impactMarkdown(result: Dict): string {
  const records = (items: Dict[]): string =>
    items.length
      ? items.map((item) => `- \`${item.id}\` (${item.recordType}) via \`${item.path ?? ""}\``).join("\n")
      : "- None";
  const grouped =
    Object.entries(result.impactByRecordType)
      .map(([recordType, items]) => `- **${recordType}:** ${(items as string[]).map((item) => `\`${item}\``).join(", ")}`)
      .join("\n") || "- None";
  const transitive =
    result.transitiveImpact
      .map((item: Dict) => `| ${item.depth} | \`${item.id}\` | ${item.recordType} | \`${item.via}\` via \`${item.path}\` |`)
      .join("\n") || "|  | None |  |  |";
  const notes = result.reviewNotes.map((item: string) => `- ${item}`).join("\n") || "- None";
  return (
    GENERATED_TABLE_MARKDOWN_HEADER +
    `# Structural impact analysis: ${result.name}

**Target:** \`${result.target}\`  
**Record type:** \`${result.recordType}\`

## Direct dependencies referenced by the target

${records(result.directDependencies)}

## Direct dependents that reference the target

${records(result.directDependents)}

## Transitive dependents

| Depth | Record | Type | Dependency route |
|---:|---|---|---|
${transitive}

## Impact grouped by record type

${grouped}

## Review notes
${notes}
`
  );
}
