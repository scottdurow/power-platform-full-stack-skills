import type { ModelPayload } from "../types";

// Turns raw reference-graph links (which carry the model field `path` that created them) into
// human relationship ROLES for the info pane — "requires", "verified by", "invokes", "parent",
// "realized by", etc. Component/data relationships and data flows are resolved to their real
// endpoints so a component shows "invokes → Contractor API" rather than a relationship record.

interface RolePair {
  out: string;
  in: string;
}

function humanize(field: string): string {
  return field
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .toLowerCase()
    .trim();
}

// Field (leaf segment of the path) → directional role labels.
const LEAF: Record<string, RolePair> = {
  requirements: { out: "verifies", in: "verified by" },
  capabilities: { out: "requires", in: "required by" },
  capability: { out: "delivers", in: "delivered by" },
  scenarios: { out: "verified by", in: "verifies" },
  scenario: { out: "in scenario", in: "part of" },
  stage: { out: "at stage", in: "realized at" },
  stages: { out: "step", in: "in scenario" },
  parent: { out: "parent", in: "contains" },
  from: { out: "source", in: "source of" },
  to: { out: "target", in: "target of" },
  performedBy: { out: "performed by", in: "performs" },
  accountable: { out: "accountable", in: "accountable for" },
  responsible: { out: "responsible", in: "responsible for" },
  consulted: { out: "consulted", in: "consulted on" },
  informed: { out: "informed", in: "informed of" },
  owner: { out: "owned by", in: "owns" },
  owningBusinessUnit: { out: "owned by", in: "owns" },
  targets: { out: "changes", in: "governed by" },
  affects: { out: "affects", in: "at risk from" },
  dependsOn: { out: "depends on", in: "depended on by" },
  component: { out: "uses", in: "used by" },
  decisions: { out: "explained by", in: "explains" },
  concerns: { out: "addresses", in: "raised as concern" },
  audiences: { out: "reviewed by", in: "reviews" },
  stakeholders: { out: "stakeholder", in: "stakeholder in" },
  actors: { out: "actor", in: "acts in" },
  actor: { out: "actor", in: "acts in" },
  invokes: { out: "invokes", in: "invoked by" },
  trigger: { out: "triggered by", in: "triggers" },
  rootTrigger: { out: "triggered by", in: "triggers" },
  journey: { out: "in journey", in: "includes" },
  schemas: { out: "table", in: "shown in" },
  schema: { out: "uses data", in: "used by" },
  dataSchemas: { out: "uses data", in: "used by" },
  boundary: { out: "in boundary", in: "contains" },
  boundaries: { out: "boundary", in: "shown in" },
  edge: { out: "crosses", in: "crossed at" },
  authorizedBy: { out: "authorized by", in: "authorizes" },
  prototype: { out: "prototype", in: "prototyped in" },
  representedBy: { out: "represented by", in: "represents" },
  consumers: { out: "consumed by", in: "consumes" },
  provider: { out: "provided by", in: "provides" },
  via: { out: "via", in: "routes" },
  subject: { out: "subject", in: "subject of" },
  resource: { out: "on resource", in: "governed by" },
  verification: { out: "verified by", in: "verifies" },
  evidence: { out: "evidence", in: "evidence for" },
  risks: { out: "risk", in: "risk in" },
  qualityScenarios: { out: "checked by", in: "checks" },
  qualityScenario: { out: "checked by", in: "checks" },
  testCases: { out: "tested by", in: "tests" },
  acceptanceTests: { out: "accepted by", in: "accepts" },
  acceptanceCriteria: { out: "criteria", in: "criterion of" },
  nodes: { out: "node", in: "shown in" },
  crossings: { out: "crossing", in: "crossing of" },
  uiScreens: { out: "screen", in: "screen in" },
  contracts: { out: "contract", in: "contract for" },
  artifacts: { out: "artifact", in: "artifact of" },
  target: { out: "target", in: "targeted by" },
  source: { out: "source", in: "source of" },
  includeRelationships: { out: "shows", in: "shown in" },
  includeElements: { out: "shows", in: "shown in" },
};

// Compound path (last two segments) → role labels, for fields whose leaf alone is ambiguous.
const COMPOUND: Record<string, RolePair> = {
  "implementations.component": { out: "realized by", in: "realizes" },
  "implementations.decisions": { out: "explained by", in: "explains" },
  "relationships.to": { out: "references", in: "referenced by" },
  "addressedBy.requirements": { out: "addressed by", in: "addresses" },
  "addressedBy.decisions": { out: "addressed by", in: "addresses" },
  "addressedBy.views": { out: "shown in", in: "shows" },
  "addressedBy.risks": { out: "risk", in: "risk of" },
  "addressedBy.qualityScenarios": { out: "checked by", in: "checks" },
  "groups.elements": { out: "shows", in: "shown in" },
  "dataBindings.schema": { out: "binds", in: "bound in" },
  "fields.choiceSet": { out: "choice", in: "used by" },
  "fields.lookupTarget": { out: "lookup to", in: "looked up by" },
  "tablePrivileges.schema": { out: "grants on", in: "granted in" },
  "roleAssignments.role": { out: "assigns role", in: "assigned in" },
  "roleAssignments.businessUnit": { out: "scoped to", in: "scopes" },
  "transitions.from": { out: "from state", in: "exits to" },
  "transitions.to": { out: "to state", in: "entered by" },
  "transitions.trigger": { out: "triggered by", in: "triggers" },
  "transitions.authorizedBy": { out: "authorized by", in: "authorizes" },
  "frames.dataSchemas": { out: "uses data", in: "shown in" },
  "frames.screen": { out: "shows", in: "shown in" },
  "frames.stage": { out: "at stage", in: "shown in" },
  "frames.state": { out: "in state", in: "shown in" },
  "frames.action": { out: "runs", in: "shown in" },
  "actions.invokes": { out: "invokes", in: "invoked by" },
  "actions.stage": { out: "at stage", in: "action of" },
  "stages.performedBy": { out: "performed by", in: "performs" },
  "stages.requirements": { out: "verifies", in: "verified by" },
  "stages.responsible": { out: "responsible", in: "responsible for" },
  "stages.accountable": { out: "accountable", in: "accountable for" },
  "stages.consulted": { out: "consulted", in: "consulted on" },
  "stages.informed": { out: "informed", in: "informed of" },
  "sequence.participants": { out: "participant", in: "participates in" },
  "messages.from": { out: "message from", in: "sends" },
  "messages.to": { out: "message to", in: "receives" },
  "triggerLineage.path": { out: "in lineage", in: "lineage of" },
  "triggerLineage.rootTrigger": { out: "triggered by", in: "triggers" },
  "operations.responseSchemas": { out: "returns", in: "returned by" },
  "responseSchemas": { out: "returns", in: "returned by" },
};

// Passive forms for common relationship verbs (raw model `type` values).
const REL_PASSIVE: Record<string, string> = {
  invokes: "invoked by",
  uses: "used by",
  callsApi: "called by",
  integratesWith: "integrated by",
  suppliesData: "supplied by",
  accesses: "accessed by",
  reads: "read by",
  writes: "written by",
  stores: "stored by",
  persists: "persisted by",
  supports: "supported by",
  authenticates: "authenticated by",
  authenticatedBy: "authenticates",
  contains: "contained in",
  notifies: "notified by",
  starts: "started by",
  monitors: "monitored by",
  protects: "protected by",
  secures: "secured by",
  grants: "granted by",
};

const RESOLVE_TYPES = new Set(["relationships", "dataFlows"]);
const SKIP_TYPES = new Set(["schemaRelationships", "crossings"]);

function normPath(path: string): string {
  return path.replace(/\[\d+\]/g, "");
}

function fieldRole(path: string, dir: "out" | "in"): string {
  const n = normPath(path);
  const parts = n.split(".");
  const leaf = parts[parts.length - 1] || n;
  const lastTwo = parts.slice(-2).join(".");
  const spec = COMPOUND[n] ?? COMPOUND[lastTwo] ?? LEAF[leaf] ?? { out: humanize(leaf), in: humanize(leaf) };
  return dir === "out" ? spec.out : spec.in;
}

// Some fields carry different meaning depending on which record types they connect (a requirement
// referenced by a scenario is "verified by", by a test "tested by", by a decision "addressed by").
// Refine those by the neighbour's type; fall back to the generic field role otherwise.
function refinedRole(path: string, dir: "out" | "in", selfType: string | undefined, otherType: string | undefined): string {
  const n = normPath(path);
  const leaf = n.split(".").pop() || n;
  if (leaf === "requirements") {
    if (dir === "in") {
      if (otherType === "scenarios" || otherType === "stages") return "verified by";
      if (otherType === "testCases") return "tested by";
      if (otherType === "qualityScenarios") return "checked by";
      if (otherType === "decisions") return "addressed by";
      if (otherType === "concerns") return "raised for";
      return "referenced by";
    }
    if (selfType === "scenarios" || selfType === "stages") return "verifies";
    if (selfType === "testCases") return "tests";
    if (selfType === "qualityScenarios") return "checks";
    if (selfType === "decisions") return "addresses";
    return "requires";
  }
  if (leaf === "scenario" && dir === "in") {
    if (otherType === "realizations") return "realized by";
    if (otherType === "storyboards") return "storyboarded by";
    if (otherType === "dataFlows") return "data flow in";
    if (otherType === "views") return "shown in";
    if (otherType === "testCases") return "tested by";
    return "referenced by";
  }
  if (leaf === "component" && dir === "in") {
    if (otherType === "uiScreens") return "screen for";
    if (otherType === "implementationArtifacts") return "built as";
    if (otherType === "contractOperations" || otherType === "contracts") return "contract for";
  }
  return fieldRole(path, dir);
}

export interface TraceItem {
  id: string;
  name: string;
  type: string;
}
export interface TraceGroup {
  role: string;
  dir: "out" | "in";
  items: TraceItem[];
}

const ROLE_ORDER = [
  "requires", "required by", "verifies", "verified by", "tested by", "checked by", "addressed by",
  "delivers", "delivered by", "realizes", "realized by", "explained by", "explains", "invokes", "invoked by",
  "uses", "used by", "calls api", "called by", "accesses", "accessed by", "reads", "read by",
  "writes", "written by", "stores", "stored by", "integrates with", "integrated by",
  "supplies data", "supplied by", "sends data to", "receives data from",
  "performed by", "performs", "accountable", "responsible", "consulted", "informed",
  "triggered by", "triggers", "in journey", "in scenario", "at stage",
  "references", "referenced by", "parent", "contains", "part of", "shown in", "shows",
];

// Build role-grouped, endpoint-resolved traceability for a record.
export function traceGroups(payload: ModelPayload, recordId: string): TraceGroup[] {
  const refs = payload.references[recordId] ?? { incoming: [], outgoing: [] };
  const self = payload.records[recordId];
  const selfIsConnector = self ? RESOLVE_TYPES.has(self.type) || SKIP_TYPES.has(self.type) : false;
  const groups = new Map<string, TraceGroup>();

  const push = (role: string, dir: "out" | "in", id: string) => {
    if (!id || id === recordId) return;
    const target = payload.records[id];
    if (!target) return;
    const key = `${role}|${dir}`;
    let g = groups.get(key);
    if (!g) {
      g = { role, dir, items: [] };
      groups.set(key, g);
    }
    if (!g.items.some((it) => it.id === id)) g.items.push({ id, name: target.name, type: target.type });
  };

  const handle = (link: { id: string; path?: string }, bucket: "out" | "in") => {
    const other = payload.records[link.id];
    if (other && !selfIsConnector) {
      if (RESOLVE_TYPES.has(other.type)) {
        const c = other.content ?? {};
        const from = c.from as string | undefined;
        const to = c.to as string | undefined;
        if (from && to && (from === recordId || to === recordId)) {
          const selfIsFrom = from === recordId;
          const otherEnd = selfIsFrom ? to : from;
          const rawType = String(c.type ?? "relates");
          const role =
            other.type === "dataFlows"
              ? selfIsFrom
                ? "sends data to"
                : "receives data from"
              : selfIsFrom
                ? humanize(rawType)
                : REL_PASSIVE[rawType] ?? humanize(rawType);
          push(role, selfIsFrom ? "out" : "in", otherEnd);
          return;
        }
        // fall through (e.g. a data flow's `via` node)
      } else if (SKIP_TYPES.has(other.type)) {
        return; // schema relationships/crossings: the direct entity link already covers it
      }
    }
    push(refinedRole(link.path ?? "", bucket, self?.type, other?.type), bucket, link.id);
  };

  for (const l of refs.outgoing) handle(l, "out");
  for (const l of refs.incoming) handle(l, "in");

  const rank = (g: TraceGroup) => {
    const i = ROLE_ORDER.indexOf(g.role);
    return i < 0 ? 500 : i;
  };
  const list = [...groups.values()];
  for (const g of list) g.items.sort((a, b) => a.name.localeCompare(b.name));
  return list.sort((a, b) => rank(a) - rank(b) || a.role.localeCompare(b.role));
}
