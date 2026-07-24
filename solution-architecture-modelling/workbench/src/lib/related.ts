import type { ModelPayload, ViewEntry } from "../types";

// Structural "link" record types that connect two entities. When expansion reaches one of these it
// is treated as transparent — we hop through it to the entities on the other side — so filtering a
// component also lights the components it connects to (with the relationship / flow / crossing in
// between). Expansion otherwise stops at entities, keeping the related set focused and meaningful
// rather than a full transitive closure that would light almost everything.
const CONNECTOR_TYPES = new Set([
  "relationships",
  "dataFlows",
  "crossings",
  "schemaRelationships",
  "stateTransitions",
  "stateModels",
  "accessRules",
]);

// The set of records related to the given seeds: the seeds, their direct references, and one further
// hop only through connector records.
export function relatedRecordIds(payload: ModelPayload, seeds: string[]): Set<string> {
  const result = new Set<string>();
  const seedSet = new Set(seeds.filter((s) => s && payload.records[s]));
  const queue: string[] = [];
  for (const s of seedSet) {
    result.add(s);
    queue.push(s);
  }
  while (queue.length) {
    const id = queue.shift()!;
    const isSeed = seedSet.has(id);
    const isConnector = CONNECTOR_TYPES.has(payload.records[id]?.type ?? "");
    if (!isSeed && !isConnector) continue; // stop at entities; only seeds and connectors expand
    const refs = payload.references[id];
    if (!refs) continue;
    for (const link of refs.outgoing) if (!result.has(link.id)) (result.add(link.id), queue.push(link.id));
    for (const link of refs.incoming) if (!result.has(link.id)) (result.add(link.id), queue.push(link.id));
  }
  return result;
}

// How many of a view's nodes would light up for a given lit set (used for navigation badges).
export function viewLitCount(view: ViewEntry, litSet: Set<string>): number {
  if (litSet.size === 0) return 0;
  // The scenario view renders one card per scenario, so count lit scenarios (by id or any of the
  // scenario's frame trace ids) rather than the underlying storyboard frames.
  if (view.kind === "scenarioStoryboard" && view.storyboards?.length) {
    const scenarioIds = [...new Set(view.storyboards.map((sb) => sb.scenario))];
    let count = 0;
    for (const sid of scenarioIds) {
      const frames = view.storyboards.filter((sb) => sb.scenario === sid).flatMap((sb) => sb.frames);
      const lit = litSet.has(sid) || frames.some((f) => (f.traceIds ?? []).some((id) => litSet.has(id)));
      if (lit) count++;
    }
    return count;
  }
  let count = 0;
  for (const node of view.projection.nodes) {
    if (node.recordId && litSet.has(node.recordId)) {
      count++;
      continue;
    }
    if ((node.traceIds ?? []).some((id) => litSet.has(id))) count++;
  }
  return count;
}

// Count of related records that are meaningful "items" (excludes the seeds themselves and the
// transparent connector records) — shown as a total on the focus chip.
export function relatedItemCount(payload: ModelPayload, litSet: Set<string>, seeds: Set<string>): number {
  let count = 0;
  for (const id of litSet) {
    if (seeds.has(id)) continue;
    if (CONNECTOR_TYPES.has(payload.records[id]?.type ?? "")) continue;
    count++;
  }
  return count;
}
