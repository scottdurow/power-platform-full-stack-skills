import type { ModelPayload } from "../types";

// Computes a record's business lineage — the scenarios it participates in, the requirements those
// scenarios satisfy, and the themes (capabilities + concerns) behind them — so the info pane can
// always show the trace to scenarios/requirements/themes for ANY selected element.
//
// Phase A walks the "participation spine" (stages, realizations, storyboards, triggers, screens,
// actions) to find the scenarios the record takes part in — deliberately NOT through shared hubs
// (prototypes, relationships, data flows) that would connect it to unrelated scenarios. Phase B
// then climbs scenario -> requirements + capability, and requirement -> capabilities + concerns.

const SPINE = new Set(["stages", "realizations", "storyboards", "triggers", "uiScreens", "actions"]);
const TARGET_TYPES = new Set(["scenarios", "requirements", "capabilities", "concerns"]);
const MAX_DEPTH = 4;
const MAX_VISITED = 800;

export interface Lineage {
  scenarios: string[];
  requirements: string[];
  themes: string[]; // capabilities + concerns
}

export function computeLineage(payload: ModelPayload, seedId: string): Lineage {
  const rec = payload.records[seedId];
  const scenarios = new Set<string>();
  const requirements = new Set<string>();
  const capabilities = new Set<string>();
  const concerns = new Set<string>();
  // Seed itself anchors Phase B even though it is excluded from the displayed lists.
  if (rec) {
    if (rec.type === "scenarios") scenarios.add(seedId);
    else if (rec.type === "requirements") requirements.add(seedId);
    else if (rec.type === "capabilities") capabilities.add(seedId);
    else if (rec.type === "concerns") concerns.add(seedId);
  }

  const visited = new Set([seedId]);
  const queue: { id: string; d: number }[] = [{ id: seedId, d: 0 }];
  while (queue.length && visited.size < MAX_VISITED) {
    const { id, d } = queue.shift()!;
    const r = payload.records[id];
    if (!r) continue;
    if (id !== seedId && TARGET_TYPES.has(r.type)) {
      if (r.type === "scenarios") scenarios.add(id);
      else if (r.type === "requirements") requirements.add(id);
      else if (r.type === "capabilities") capabilities.add(id);
      else concerns.add(id);
      continue; // do not traverse through an anchor (keeps the trace focused)
    }
    if (!(d === 0 || SPINE.has(r.type)) || d >= MAX_DEPTH) continue;
    const refs = payload.references[id];
    if (!refs) continue;
    for (const l of refs.outgoing) if (!visited.has(l.id)) (visited.add(l.id), queue.push({ id: l.id, d: d + 1 }));
    for (const l of refs.incoming) if (!visited.has(l.id)) (visited.add(l.id), queue.push({ id: l.id, d: d + 1 }));
  }

  for (const sid of scenarios) {
    const c = payload.records[sid]?.content ?? {};
    for (const rq of (c.requirements ?? []) as string[]) if (payload.records[rq]) requirements.add(rq);
    if (c.capability && payload.records[c.capability]) capabilities.add(c.capability);
  }
  for (const rid of [...requirements]) {
    const c = payload.records[rid]?.content ?? {};
    for (const cap of (c.capabilities ?? []) as string[]) if (payload.records[cap]) capabilities.add(cap);
    for (const l of payload.references[rid]?.incoming ?? []) {
      if (payload.records[l.id]?.type === "concerns") concerns.add(l.id);
    }
  }

  // Exclude the selected record itself from its own lineage lists.
  scenarios.delete(seedId);
  requirements.delete(seedId);
  capabilities.delete(seedId);
  concerns.delete(seedId);

  const byName = (a: string, b: string) =>
    (payload.records[a]?.name ?? a).localeCompare(payload.records[b]?.name ?? b);
  return {
    scenarios: [...scenarios].sort(byName),
    requirements: [...requirements].sort(byName),
    themes: [...capabilities, ...concerns].sort(byName),
  };
}
