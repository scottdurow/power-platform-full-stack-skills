import fs from "node:fs";
import path from "node:path";
import { Dict, short, canonicalDigest, browserRevision, pyStringify } from "./core.js";
import {
  loadModel,
  indexModel,
  stageIndex,
  resolvePrototypePath,
  readProfileDocument,
  type LoadedDoc,
} from "./model.js";
import { technologyLabel, resolve, crossingIdentityTransitions, pluginStepsDetail } from "./mermaid.js";
import { recordOriginMap } from "./lint.js";
import { referenceGraph } from "./impact.js";
import {
  reviewReadiness,
  implementationPlan,
  usefulnessAssessment,
  usabilityPlan,
  logicDeterminismInventory,
} from "./reports.js";
import { validate } from "./validate.js";

function uniq<T>(items: T[]): T[] {
  const seen = new Set<T>();
  const out: T[] = [];
  for (const item of items) {
    if (!seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

function getOr(record: Dict, key: string, dflt: any): any {
  return key in record ? record[key] : dflt;
}

export function browserRecordName(recordId: string, entry: Dict): string {
  const record = entry.record;
  return String(
    record.name ||
      record.statement ||
      record.decision ||
      record.label ||
      record.intent ||
      record.objective ||
      recordId,
  );
}

export function browserRecordSummary(record: Dict): string {
  for (const key of [
    "description", "purpose", "statement", "rationale", "decision", "outcome",
    "objective", "measure", "response", "rule", "intent", "expectedOutcome",
  ]) {
    if (record[key]) {
      return short(String(record[key]), 420);
    }
  }
  return "";
}

export function browserRecordFacts(record: Dict): Dict {
  const ignored = new Set([
    "id", "name", "description", "purpose", "statement", "rationale", "decision",
    "outcome", "objective", "measure", "response", "rule", "intent",
    "expectedOutcome", "fields", "relationships", "stages", "frames", "states",
    "transitions", "operations", "implementations", "components", "qualityGates",
  ]);
  const isEmptyDict = (value: any): boolean =>
    value !== null && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 0;
  const facts: Dict = {};
  for (const [key, value] of Object.entries(record)) {
    if (ignored.has(key) || value === null || value === undefined || value === "" || isEmptyDict(value)) {
      continue;
    }
    if (Array.isArray(value) && value.length === 0 && key !== "consulted" && key !== "informed") {
      continue;
    }
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      const limited: Dict = {};
      for (const [itemKey, itemValue] of Object.entries(value).slice(0, 8)) limited[itemKey] = itemValue;
      facts[key] = limited;
    } else if (Array.isArray(value)) {
      facts[key] = value.slice(0, 12);
    } else {
      facts[key] = value;
    }
  }
  return facts;
}

export function projectionNode(
  recordId: string,
  label: string,
  kind: string,
  subtitle = "",
  traceIds: string[] | null = null,
  detail = "",
): Dict {
  return {
    id: recordId,
    recordId,
    label,
    kind,
    subtitle,
    detail,
    traceIds: uniq(traceIds ?? [recordId]),
  };
}

export function projectionEdge(
  edgeId: string,
  source: string,
  target: string,
  label: string,
  traceIds: string[] | null = null,
): Dict {
  return {
    id: edgeId,
    from: source,
    to: target,
    label,
    traceIds: uniq(traceIds ?? [edgeId, source, target]),
  };
}

// Classify how an effective identity crosses a trust boundary so the data-flow view can show, at a
// glance, whether a hop runs as the signed-in security PRINCIPAL, ON-BEHALF-OF a user (delegated /
// token exchange through a server context), or as a SERVICE account / application identity (e.g. an
// authored connection in Copilot Studio, client credentials, a managed or workload identity).
export function classifyPrincipal(crossing: Dict): "principal" | "obo" | "service" {
  const method = String(crossing.authentication?.method ?? "");
  const identity = String(crossing.identity?.effectiveIdentity ?? "");
  const text = `${method} ${identity}`.toLowerCase();
  if (
    /client credential|managed identity|service account|application identity|service principal|workload identity|\bworkload\b|\bapplication\b|integration application|service identity|connector permission|application scope/.test(
      text,
    )
  ) {
    return "service";
  }
  if (/on-behalf|\bobo\b|server context|existing [\w -]*context|impersonat|delegated token|token exchange/.test(text)) {
    return "obo";
  }
  return "principal";
}

// A finer classification of HOW a boundary is authenticated, surfaced on the data-flow security
// overlay so a reader sees the auth type at each crossing:
//  - user-code:         interactive user sign-in (OAuth authorization code / OpenID Connect / session)
//  - user-password:     resource-owner password (ROPC) — a username and password
//  - obo:               on-behalf-of / delegated — a server acting in the signed-in user's context
//  - service-principal: an app registration authenticating with client credentials
//  - service-account:   a dedicated service / application user (Dataverse application user, managed identity)
//  - user:              an authenticated user whose mechanism is unstated
export type AuthKind = "user-code" | "user-password" | "obo" | "service-principal" | "service-account" | "user";
export function classifyAuth(crossing: Dict): AuthKind {
  const method = String(crossing.authentication?.method ?? "").toLowerCase();
  const provider = String(crossing.authentication?.provider ?? "").toLowerCase();
  const authz = String(crossing.authorization?.model ?? "").toLowerCase();
  const identity = String(crossing.identity?.effectiveIdentity ?? "").toLowerCase();
  const text = `${method} ${provider} ${authz} ${identity}`;
  if (/on-behalf|\bobo\b|server context|existing [\w -]*context|delegated token|token exchange|impersonat/.test(text)) {
    return "obo";
  }
  if (/user ?name|\bpassword\b|\bropc\b|resource owner/.test(text)) return "user-password";
  if (/client credential|service principal|app registration|workload identity|application scope|client secret|certificate credential/.test(text)) {
    return "service-principal";
  }
  if (/application identity|application user|managed identity|service account|service identity|integration application|connector permission/.test(text)) {
    return "service-account";
  }
  if (/openid|oauth|authorization code|\bentra\b|conditional access|sign[\s-]?in|\bsession\b|interactive|external id/.test(text)) {
    return "user-code";
  }
  return "user";
}

// A crossing grants PRIVILEGED access when it enters a protected boundary through an elevated API or
// operation privilege — distinct from a least-privilege application user.
export function isPrivilegedCrossing(crossing: Dict): boolean {
  const text = `${crossing.authentication?.method ?? ""} ${crossing.authorization?.model ?? ""}`.toLowerCase();
  if (/least[\s-]privilege/.test(text)) return false;
  return /custom api privilege|\bprivileged?\b|elevated|\badmin\b|impersonat/.test(text);
}

export function browserViewProjection(view: Dict, semantic: Dict, resolved: Dict): Dict {
  const index = indexModel(semantic);
  const { stages } = stageIndex(semantic);
  const kind = view.type;
  const nodes: Dict[] = [];
  const edges: Dict[] = [];
  let layout = "graph";
  let boundaryMeta: Dict[] = [];

  const addNode = (
    recordId: string,
    label: string | null = null,
    nodeKind: string | null = null,
    subtitle = "",
    traceIds: string[] | null = null,
  ): void => {
    if (nodes.some((node) => node.id === recordId)) return;
    const component = index.components[recordId] ?? {};
    let record: Dict = {};
    for (const collection of Object.values(index)) {
      if (recordId in collection) {
        record = collection[recordId];
        break;
      }
    }
    if (!record || (typeof record === "object" && Object.keys(record).length === 0)) {
      record = stages[recordId] ?? {};
    }
    const node = projectionNode(
      recordId,
      label || component.name || record.name || record.statement || recordId,
      nodeKind || component.type || record.kind || kind,
      subtitle || technologyLabel(component) || record.outcome || "",
      traceIds,
    );
    if (component.logic?.determinism) {
      node.logicDeterminism = component.logic.determinism;
    }
    if (component.pluginSteps && component.pluginSteps.length) {
      node.detail = pluginStepsDetail(component);
    }
    nodes.push(node);
  };

  const addRelationship = (record: Dict): void => {
    addNode(record.from);
    addNode(record.to);
    edges.push(
      projectionEdge(record.id, record.from, record.to, getOr(record, "label", getOr(record, "type", "relates"))),
    );
  };

  if (kind === "planTraceability") {
    for (const requirement of resolved.requirements) {
      addNode(requirement.id, requirement.id, "requirement", requirement.statement ?? "");
    }
    for (const capability of resolved.capabilities) {
      addNode(capability.id, capability.name, "capability", capability.description ?? "");
    }
    for (const scenario of resolved.scenarios) {
      addNode(scenario.id, scenario.name, "scenario", scenario.outcome ?? "");
    }
    for (const requirement of resolved.requirements) {
      for (const capabilityId of requirement.capabilities ?? []) {
        edges.push(
          projectionEdge(`${requirement.id}--${capabilityId}`, requirement.id, capabilityId, "requires", [
            requirement.id,
            capabilityId,
          ]),
        );
      }
      for (const scenarioId of requirement.scenarios ?? []) {
        edges.push(
          projectionEdge(`${requirement.id}--${scenarioId}`, requirement.id, scenarioId, "verified by", [
            requirement.id,
            scenarioId,
          ]),
        );
      }
    }
    for (const scenario of resolved.scenarios) {
      edges.push(
        projectionEdge(`${scenario.capability}--${scenario.id}`, scenario.capability, scenario.id, "expressed as", [
          scenario.capability,
          scenario.id,
        ]),
      );
    }
  } else if (["solutionContext", "solutionOverview", "focusedComponentDetail", "deployment"].includes(kind)) {
    for (const node of resolved.nodes ?? []) {
      addNode(node.id, node.name, node.type, technologyLabel(node) || node.purpose || "");
    }
    for (const edge of resolved.edges ?? []) {
      addRelationship(edge);
    }
    if (kind === "deployment") {
      // The deployment topology (tenant > environment group > environment > solution deployment) is
      // authored as NESTED components, not explicit relationships, so without this the tenant, group
      // and environment boxes float disconnected. Draw a containment edge to each node from its
      // parent whenever the parent is also present on this view.
      const present = new Set(nodes.map((entry) => entry.id));
      const existing = new Set(edges.map((entry) => `${entry.from}>${entry.to}`));
      for (const node of resolved.nodes ?? []) {
        const parent = index.components[node.id]?.parent;
        if (parent && present.has(parent) && !existing.has(`${parent}>${node.id}`)) {
          edges.push(projectionEdge(`contains-${parent}-${node.id}`, parent, node.id, "contains", [parent, node.id]));
        }
      }
    }
  } else if (kind === "securityBoundary") {
    layout = "boundary";
    const boundaries = resolved.boundaries ?? [];
    const crossings = resolved.crossings ?? [];
    boundaryMeta = boundaries.map((boundary: Dict) => ({ id: boundary.id, name: boundary.name }));
    const boundaryOf: Record<string, string> = {};
    const boundaryName: Record<string, string> = {};
    for (const boundary of boundaries) {
      boundaryName[boundary.id] = boundary.name;
      for (const contained of boundary.contains ?? []) {
        if (!(contained in boundaryOf)) boundaryOf[contained] = boundary.id;
      }
    }
    const edgeRelationships: Record<string, Dict> = {};
    for (const edge of resolved.edges ?? []) edgeRelationships[edge.id] = edge;
    const transitions = crossingIdentityTransitions(crossings, edgeRelationships);
    const crossingByEdge: Record<string, Dict> = {};
    for (const crossing of crossings) crossingByEdge[crossing.edge] = crossing;
    for (const node of resolved.nodes ?? []) {
      const membership = boundaryName[boundaryOf[node.id] ?? ""] ?? "";
      const subtitle = membership ? `in ${membership}` : technologyLabel(node) || node.purpose || "";
      addNode(node.id, node.name, node.type, subtitle);
      nodes[nodes.length - 1].boundaryId = boundaryOf[node.id] ?? "";
    }
    for (const edge of resolved.edges ?? []) {
      const crossing = crossingByEdge[edge.id];
      if (!crossing) {
        addRelationship(edge);
        continue;
      }
      const transition = transitions[edge.id] ?? {
        kind: "carries",
        from: "",
        to: crossing.identity?.effectiveIdentity ?? "",
      };
      let label: string;
      if (transition.kind === "changes") {
        label = `${transition.from} → ${transition.to}`;
      } else if (transition.kind === "establishes") {
        label = `establishes ${transition.to}`;
      } else {
        label = `carries ${transition.to}`;
      }
      const projected = projectionEdge(edge.id, edge.from, edge.to, label, [edge.id, edge.from, edge.to, crossing.id]);
      projected.identityChange = transition.kind;
      projected.crossingId = crossing.id;
      edges.push(projected);
    }
  } else if (kind === "capabilityResponsibility") {
    layout = "graph";
    for (const entry of resolved.scenarios) {
      const scenario = entry.scenario;
      const triggerId = entry.trigger.id;
      addNode(triggerId, entry.trigger.name, "trigger", scenario.lineageSummary ?? "");
      let previous = triggerId;
      for (const stage of scenario.stages ?? []) {
        const accountable = index.components[stage.accountable]?.name ?? stage.accountable ?? "";
        const responsible = (stage.responsible ?? []).map((item: string) => index.components[item].name).join(", ") || "None";
        const consulted = (stage.consulted ?? []).map((item: string) => index.components[item].name).join(", ") || "None";
        const informed = (stage.informed ?? []).map((item: string) => index.components[item].name).join(", ") || "None";
        const traceIds = [
          stage.id,
          ...(stage.responsible ?? []),
          stage.accountable,
          ...(stage.consulted ?? []),
          ...(stage.informed ?? []),
          ...(stage.performedBy ?? []),
          ...(stage.requirements ?? []),
        ];
        addNode(stage.id, stage.name, "scenario stage", `R: ${responsible} · A: ${accountable}`, traceIds);
        nodes[nodes.length - 1].detail = `C: ${consulted} · I: ${informed}`;
        edges.push(projectionEdge(`${previous}--${stage.id}`, previous, stage.id, "then", [previous, stage.id]));
        previous = stage.id;
      }
    }
  } else if (kind === "runtimeSequence") {
    layout = "sequence";
    for (const node of resolved.nodes ?? []) {
      addNode(node.id, node.name, node.type, technologyLabel(node));
    }
    (resolved.messages ?? []).forEach((message: Dict, idx: number) => {
      const position = idx + 1;
      edges.push(
        projectionEdge(
          `${view.id}-message-${position}`,
          message.from,
          message.to,
          message.label ?? "message",
          [message.from, message.to, view.scenario],
        ),
      );
    });
  } else if (kind === "technologyTraceability") {
    for (const realization of resolved.realizations) {
      const stage = stages[realization.stage];
      addNode(stage.id, stage.name, "scenario stage", stage.outcome ?? "", [stage.id, ...(stage.requirements ?? [])]);
      for (const implementation of realization.implementations ?? []) {
        const component = index.components[implementation.component];
        addNode(component.id, component.name, component.type, implementation.role ?? "", [
          component.id,
          ...(implementation.decisions ?? []),
        ]);
        edges.push(
          projectionEdge(
            `${stage.id}--${component.id}`,
            stage.id,
            component.id,
            implementation.why ?? "realized by",
            [stage.id, component.id, ...(implementation.decisions ?? [])],
          ),
        );
        for (const decisionId of implementation.decisions ?? []) {
          const decision = index.decisions[decisionId] ?? {};
          addNode(decisionId, decisionId, "decision", decision.decision ?? "");
          edges.push(
            projectionEdge(`${component.id}--${decisionId}`, component.id, decisionId, "explained by", [
              component.id,
              decisionId,
            ]),
          );
        }
      }
    }
  } else if (kind === "logicDeterminism") {
    layout = "logic";
    const selected = new Set<string>(resolved.nodes.map((item: Dict) => item.id));
    for (const component of resolved.nodes) {
      const logic = component.logic ?? {};
      addNode(component.id, component.name, component.type, `${logic.determinism} · ${logic.mechanism}`, [
        component.id,
        ...(logic.evaluationRefs ?? []),
        ...(logic.guardComponents ?? []),
      ]);
      nodes[nodes.length - 1].detail = logic.description ?? "";
    }
    for (const realization of resolved.realizations) {
      const stage = stages[realization.stage];
      const accountable = index.components[stage.accountable].name;
      const responsible = (stage.responsible ?? []).map((item: string) => index.components[item].name).join(", ") || "None";
      const traceIds = [
        stage.id,
        ...(stage.responsible ?? []),
        stage.accountable,
        ...(stage.consulted ?? []),
        ...(stage.informed ?? []),
        ...(stage.requirements ?? []),
      ];
      addNode(stage.id, stage.name, "scenario stage", `R: ${responsible} · A: ${accountable}`, traceIds);
      const consulted = (stage.consulted ?? []).map((item: string) => index.components[item].name).join(", ") || "None";
      const informed = (stage.informed ?? []).map((item: string) => index.components[item].name).join(", ") || "None";
      nodes[nodes.length - 1].detail = `C: ${consulted} · I: ${informed}`;
      for (const implementation of realization.implementations ?? []) {
        const componentId = implementation.component;
        if (selected.has(componentId)) {
          edges.push(
            projectionEdge(`${componentId}--${stage.id}`, componentId, stage.id, implementation.role ?? "realizes", [
              componentId,
              stage.id,
              ...(implementation.decisions ?? []),
            ]),
          );
        }
      }
    }
    for (const component of resolved.nodes) {
      const logic = component.logic ?? {};
      for (const guardId of logic.guardComponents ?? []) {
        if (selected.has(guardId)) {
          edges.push(
            projectionEdge(`${component.id}--guard--${guardId}`, component.id, guardId, "deterministically guarded by", [
              component.id,
              guardId,
            ]),
          );
        }
      }
      for (const evaluationId of logic.evaluationRefs ?? []) {
        const evaluation = resolved.evaluations[evaluationId] ?? {};
        addNode(evaluationId, evaluation.name ?? evaluationId, "evaluation", evaluation.threshold ?? "", [
          component.id,
          evaluationId,
        ]);
        edges.push(
          projectionEdge(`${component.id}--evaluation--${evaluationId}`, component.id, evaluationId, "evaluated by", [
            component.id,
            evaluationId,
          ]),
        );
      }
    }
  } else if (["dataModel", "dataverseErd"].includes(kind)) {
    for (const schema of resolved.schemas) {
      addNode(schema.id, schema.name, schema.kind ?? "schema", schema.dataverse?.logicalName ?? "", [
        schema.id,
        schema.component,
      ]);
    }
    const schemaIds = new Set<string>(resolved.schemas.map((item: Dict) => item.id));
    for (const schema of resolved.schemas) {
      for (const relation of schema.relationships ?? []) {
        if (!schemaIds.has(relation.to)) continue;
        edges.push(
          projectionEdge(
            relation.id,
            schema.id,
            relation.to,
            `${relation.label ?? "relates"} · ${relation.sourceField} → ${relation.targetField}`,
          ),
        );
      }
    }
  } else if (kind === "dataFlow") {
    // Overlay the security story on the data-flow view: tag each node with the trust boundary it
    // sits in, mark every hop that crosses a boundary, and — where a documented crossing exists —
    // carry the effective identity and how it is presented (security PRINCIPAL / ON-BEHALF-OF a
    // user / SERVICE account). A hop that crosses a boundary with NO documented crossing is flagged.
    const allBoundaries = Object.values(index.boundaries ?? {});
    const allCrossings = Object.values(index.crossings ?? {});
    boundaryMeta = allBoundaries.map((boundary: Dict) => ({ id: boundary.id, name: boundary.name }));
    const boundaryOf: Record<string, string> = {};
    const boundaryName: Record<string, string> = {};
    for (const boundary of allBoundaries) {
      boundaryName[boundary.id] = boundary.name;
      for (const contained of boundary.contains ?? []) {
        if (!(contained in boundaryOf)) boundaryOf[contained] = boundary.id;
      }
    }
    const relById: Record<string, Dict> = {};
    for (const relationship of semantic.relationships ?? []) relById[relationship.id] = relationship;
    const transitions = crossingIdentityTransitions(allCrossings, relById);
    const crossingByEdgeKey: Record<string, Dict> = {};
    const crossingByFlow: Record<string, Dict> = {};
    for (const crossing of allCrossings) {
      const relationship = relById[crossing.edge];
      if (relationship) crossingByEdgeKey[`${relationship.from}>${relationship.to}`] = crossing;
      for (const flowId of crossing.dataFlows ?? []) crossingByFlow[flowId] = crossing;
    }
    for (const node of resolved.nodes ?? []) {
      const boundaryId = boundaryOf[node.id] ?? "";
      const membership = boundaryName[boundaryId] ?? "";
      addNode(node.id, node.name, node.type, membership ? `in ${membership}` : technologyLabel(node));
      nodes[nodes.length - 1].boundaryId = boundaryId;
    }
    for (const flow of resolved.flows ?? []) {
      const path = [flow.from, ...(flow.via ?? []), flow.to];
      for (let position = 0; position < path.length - 1; position++) {
        const from = path[position];
        const to = path[position + 1];
        const edge = projectionEdge(
          `${flow.id}-${position}`,
          from,
          to,
          position === 0 ? flow.name : "via",
          [flow.id, ...(flow.schemas ?? []), ...(flow.usedByStages ?? [])],
        );
        const fromBoundary = boundaryOf[from] ?? "";
        const toBoundary = boundaryOf[to] ?? "";
        const crossesBoundary = (fromBoundary || toBoundary) !== "" && fromBoundary !== toBoundary;
        const crossing =
          crossingByEdgeKey[`${from}>${to}`] ?? (crossesBoundary ? crossingByFlow[flow.id] : undefined);
        if (crossing) {
          const transition = transitions[crossing.edge] ?? {
            kind: "carries",
            from: "",
            to: crossing.identity?.effectiveIdentity ?? "",
          };
          edge.identityChange = transition.kind;
          edge.crossingId = crossing.id;
          edge.principalKind = classifyPrincipal(crossing);
          edge.identityLabel = crossing.identity?.effectiveIdentity ?? "";
          edge.authMethod = crossing.authentication?.method ?? "";
          edge.authKind = classifyAuth(crossing);
          edge.authProvider = crossing.authentication?.provider ?? "";
          edge.authzModel = crossing.authorization?.model ?? "";
          edge.authzRole = crossing.authorization?.role ?? "";
          edge.privileged = isPrivilegedCrossing(crossing);
          edge.boundaryCrossed =
            boundaryName[crossing.boundary] ?? boundaryName[toBoundary] ?? boundaryName[fromBoundary] ?? "";
          edge.traceIds = uniq([...(edge.traceIds ?? []), crossing.id]);
        }
        // Hops that merely cross a boundary with no documented crossing are left as plain data-flow
        // edges — the data-flow view surfaces the documented security identities, not modelling gaps.
        edges.push(edge);
      }
    }
  } else if (kind === "scenarioStoryboard") {
    layout = "timeline";
    for (const storyboard of resolved.storyboards) {
      let previous: string | null = null;
      const frames = [...(storyboard.frames ?? [])].sort((a: Dict, b: Dict) => a.sequence - b.sequence);
      for (const frame of frames) {
        const frameId = `${storyboard.id}-frame-${frame.sequence}`;
        const traceIds = [storyboard.id, frame.stage, frame.screen, ...(frame.dataSchemas ?? [])];
        if (frame.action) traceIds.push(frame.action);
        if (frame.state) traceIds.push(frame.state);
        nodes.push({
          ...projectionNode(frameId, resolved.screens[frame.screen].name, "storyboard frame", frame.expectedOutcome ?? "", traceIds),
          recordId: frame.screen,
        });
        if (previous) {
          edges.push(projectionEdge(`${previous}--${frameId}`, previous, frameId, "then", traceIds));
        }
        previous = frameId;
      }
    }
  }

  const result: Dict = { nodes, edges, layout };
  if (boundaryMeta.length) {
    result.boundaries = boundaryMeta;
  }
  return result;
}

// Read optional layout sidecar metadata that lives beside the model (never inside the model YAML):
// a single `layout.json` and/or a `layouts/<viewId>.json` directory. Returns viewId -> nodeId -> {x,y}.
function readLayoutSidecar(modelDir: string): Dict {
  const layouts: Dict = {};
  const mergeView = (viewId: string, nodes: any): void => {
    if (!viewId || !nodes || typeof nodes !== "object") return;
    const clean: Dict = {};
    for (const [nodeId, pos] of Object.entries(nodes)) {
      const p = pos as any;
      if (p && typeof p.x === "number" && typeof p.y === "number") {
        clean[nodeId] = { x: p.x, y: p.y };
      }
    }
    if (Object.keys(clean).length) layouts[viewId] = { ...(layouts[viewId] ?? {}), ...clean };
  };
  const readJson = (file: string): any => {
    try {
      return JSON.parse(fs.readFileSync(file, "utf-8"));
    } catch {
      return null;
    }
  };
  const single = path.join(modelDir, "layout.json");
  if (fs.existsSync(single)) {
    const doc = readJson(single);
    const views = doc?.views ?? doc;
    if (views && typeof views === "object") {
      for (const [viewId, nodes] of Object.entries(views)) mergeView(viewId, nodes);
    }
  }
  const dir = path.join(modelDir, "layouts");
  if (fs.existsSync(dir)) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }) as any[]) {
      if (typeof entry.isFile === "function" && !entry.isFile()) continue;
      if (!String(entry.name).endsWith(".json")) continue;
      const doc = readJson(path.join(dir, entry.name));
      if (!doc) continue;
      const viewId = doc.view ?? String(entry.name).replace(/\.json$/i, "");
      const nodes = doc.nodes ?? doc;
      mergeView(viewId, nodes);
    }
  }
  return layouts;
}

export function architectureBrowserPayload(
  document: Dict,
  profileDocument: Dict,
  loadedDocs: LoadedDoc[],
  modelDir: string,
): Dict {
  const semantic = document.semanticModel;
  const [records, graphEdges] = referenceGraph(semantic);
  const origins = recordOriginMap(semantic, loadedDocs, modelDir);
  const browserRecords: Dict = {};
  const references: Record<string, { incoming: Dict[]; outgoing: Dict[] }> = {};
  for (const recordId of Object.keys(records)) {
    references[recordId] = { incoming: [], outgoing: [] };
  }
  for (const [recordId, entry] of Object.entries(records)) {
    browserRecords[recordId] = {
      id: recordId,
      type: entry.type,
      name: browserRecordName(recordId, entry),
      summary: browserRecordSummary(entry.record),
      facts: browserRecordFacts(entry.record),
      content: entry.record,
      source: origins[recordId] ?? null,
    };
  }
  for (const edge of graphEdges) {
    if (!(edge.from in records) || !(edge.to in records)) continue;
    references[edge.from].outgoing.push({
      id: edge.to,
      name: browserRecordName(edge.to, records[edge.to]),
      type: records[edge.to].type,
      path: edge.path,
      kind: edge.kind,
    });
    references[edge.to].incoming.push({
      id: edge.from,
      name: browserRecordName(edge.from, records[edge.from]),
      type: records[edge.from].type,
      path: edge.path,
      kind: edge.kind,
    });
  }

  const staticTypes = new Set([
    "planTraceability", "solutionContext", "solutionOverview", "logicDeterminism",
    "dataModel", "dataverseErd", "focusedComponentDetail", "deployment", "securityBoundary",
  ]);
  const uiTypes = new Set(["scenarioStoryboard"]);
  const browserViews: Dict[] = [];
  const recordViews: Record<string, string[]> = {};
  const viewRecordIds: Record<string, string[]> = {};
  const index = indexModel(semantic);
  const screens = index.uiScreens;
  const prototypes = index.prototypes;
  for (const view of semantic.views) {
    const resolved = resolve(view, semantic);
    const category = uiTypes.has(view.type) ? "ui" : staticTypes.has(view.type) ? "static" : "dynamic";
    const projection = browserViewProjection(view, semantic, resolved);
    const viewEntry: Dict = {
      id: view.id,
      name: view.name,
      kind: view.type,
      purpose: view.purpose,
      category,
      audiences: view.audiences ?? [],
      concerns: view.concerns ?? [],
      projection,
    };
    const recordIds = uniq([
      ...projection.nodes.map((item: Dict) => item.recordId).filter((item: any) => item),
      ...projection.nodes.flatMap((item: Dict) => (item.traceIds ?? []).filter((traceId: string) => traceId in records)),
      ...projection.edges.flatMap((item: Dict) => (item.traceIds ?? []).filter((traceId: string) => traceId in records)),
      ...(view.audiences ?? []),
      ...(view.concerns ?? []),
    ]);
    if (view.type === "scenarioStoryboard") {
      const storyboards: Dict[] = [];
      for (const storyboard of resolved.storyboards) {
        const frames: Dict[] = [];
        const sorted = [...(storyboard.frames ?? [])].sort((a: Dict, b: Dict) => a.sequence - b.sequence);
        for (const frame of sorted) {
          const screen = screens[frame.screen];
          const traceIds = [storyboard.id, frame.stage, frame.screen, ...(frame.dataSchemas ?? [])];
          if (frame.action) traceIds.push(frame.action);
          if (frame.state) traceIds.push(frame.state);
          frames.push({
            ...frame,
            screenName: screen.name,
            route: screen.route ?? "",
            traceIds,
          });
        }
        storyboards.push({
          id: storyboard.id,
          name: storyboard.name,
          scenario: storyboard.scenario,
          prototype: storyboard.prototype,
          frames,
        });
        recordIds.push(storyboard.id, storyboard.scenario, storyboard.prototype);
      }
      viewEntry.storyboards = storyboards;
    }
    browserViews.push(viewEntry);
    viewRecordIds[view.id] = uniq(recordIds.filter((item: string) => item in records));
    for (const recordId of viewRecordIds[view.id]) {
      (recordViews[recordId] ??= []).push(view.id);
    }
  }

  const viewById: Record<string, Dict> = {};
  for (const item of browserViews) viewById[item.id] = item;
  // The home / default view is the C4 System Context ("who and what surrounds the solution") when the
  // model has one — it is the natural first diagram — falling back to the whole-solution overview.
  const pickHome = (kind: string, requiredOnly: boolean): string | undefined =>
    browserViews.find(
      (item) =>
        item.kind === kind &&
        (!requiredOnly || (semantic.views.find((view: Dict) => view.id === item.id)?.required ?? false)),
    )?.id;
  const homeViewId =
    pickHome("solutionContext", true) ??
    pickHome("solutionContext", false) ??
    pickHome("solutionOverview", true) ??
    pickHome("solutionOverview", false) ??
    null;

  const baseViewPriority: Record<string, number> = {
    scenarioStoryboard: 10,
    logicDeterminism: 20,
    focusedComponentDetail: 30,
    technologyTraceability: 40,
    runtimeSequence: 50,
    dataFlow: 60,
    securityBoundary: 70,
    dataverseErd: 80,
    dataModel: 85,
    capabilityResponsibility: 90,
    planTraceability: 100,
    deployment: 110,
    solutionContext: 120,
    solutionOverview: 130,
  };

  const preferredViewRank = (recordId: string, viewId: string): number => {
    const recordType = records[recordId].type;
    const record = records[recordId].record;
    const kind = viewById[viewId].kind;
    let rank = baseViewPriority[kind] ?? 999;
    const component = index.components[recordId] ?? {};
    if (["uiScreens", "actions", "uiStates", "storyboards", "prototypes"].includes(recordType) && kind === "scenarioStoryboard") {
      rank -= 200;
    } else if (
      ["scenarios", "stages"].includes(recordType) &&
      ["capabilityResponsibility", "runtimeSequence", "scenarioStoryboard", "technologyTraceability"].includes(kind)
    ) {
      rank -= 150;
    } else if (recordType === "dataSchemas") {
      if (record.kind === "entity" && kind === "dataverseErd") {
        rank -= 250;
      } else if (record.kind === "message" && kind === "dataFlow") {
        rank -= 250;
      } else if (["dataModel", "dataverseErd", "dataFlow"].includes(kind)) {
        rank -= 120;
      }
    } else if (
      ["choiceSets", "schemaRelationships", "stateModels", "stateTransitions"].includes(recordType) &&
      ["dataverseErd", "dataModel", "dataFlow"].includes(kind)
    ) {
      rank -= 150;
    } else if (["boundaries", "crossings", "accessRules", "risks"].includes(recordType) && kind === "securityBoundary") {
      rank -= 150;
    } else if (recordType === "components") {
      if (component.logic && kind === "logicDeterminism") {
        rank -= 220;
      } else if (["table", "dataverse"].includes(component.type) && ["dataverseErd", "dataModel"].includes(kind)) {
        rank -= 180;
      } else if (["focusedComponentDetail", "technologyTraceability", "dataFlow", "securityBoundary"].includes(kind)) {
        rank -= 100;
      }
    }
    return rank;
  };

  const preferredViews: Record<string, string> = {};
  for (const [recordId, viewIds] of Object.entries(recordViews)) {
    if (!viewIds.length) continue;
    let best = viewIds[0];
    let bestRank = preferredViewRank(recordId, best);
    for (const viewId of viewIds.slice(1)) {
      const rank = preferredViewRank(recordId, viewId);
      if (rank < bestRank) {
        best = viewId;
        bestRank = rank;
      }
    }
    preferredViews[recordId] = best;
  }

  const prototypePayload: Dict = {};
  for (const [prototypeId, prototype] of Object.entries(prototypes)) {
    const uri = (prototype as Dict).uri ?? "";
    if (uri && !/^(http:\/\/|https:\/\/|repo:\/\/|docs:\/\/)/.test(uri)) {
      const prototypePath = resolvePrototypePath(modelDir, uri);
      if (fs.existsSync(prototypePath) && /\.html?$/i.test(prototypePath)) {
        prototypePayload[prototypeId] = {
          id: prototypeId,
          name: (prototype as Dict).name,
          html: fs.readFileSync(prototypePath, "utf-8").replace(/\r\n/g, "\n"),
        };
      }
    }
  }

  const review = reviewReadiness(document);
  const implementation = implementationPlan(document);
  const usefulness = usefulnessAssessment(document);
  const usability = usabilityPlan(document);
  const logic = logicDeterminismInventory(document);
  const tourTargets: [string, string][] = [
    ["review", "Start with unresolved assumptions, risks, evidence, and fitness rather than trusting a polished diagram."],
  ];
  for (const [preferredType, copy] of [
    ["solutionContext", "See the people, solution boundary, and external systems before opening implementation detail."],
    ["solutionOverview", "Use the overview to understand principal experiences, supervised automation, data, and integration responsibilities."],
    ["capabilityResponsibility", "Walk dynamic scenarios to separate business accountability from automated execution."],
    ["logicDeterminism", "Identify probabilistic prompt and agent logic, deterministic guards, evaluations, prohibited uses, and the human RACI that owns each stage."],
    ["scenarioStoryboard", "Review the actual prototype route, state, action, data, and expected outcome for each scenario frame."],
    ["securityBoundary", "Inspect trust crossings, identities, authorization, controls, and the data that leaves each boundary."],
    ["dataverseErd", "Trace persistent information through physical tables, keys, lookups, ownership, and lifecycle rules."],
  ] as [string, string][]) {
    const match = browserViews.find((view) => view.kind === preferredType);
    if (match) {
      tourTargets.push([match.id, copy]);
    }
  }
  tourTargets.push(["implementation", "Finish with ordered work, contracts, test gates, and explicit stop conditions for unresolved facts."]);

  const payload: Dict = {
    model: {
      id: semantic.id,
      name: semantic.name,
      reviewStatus: semantic.provenance?.reviewStatus ?? null,
      canonicalSha256: canonicalDigest(document),
      counts: {
        components: (semantic.components ?? []).length,
        scenarios: (semantic.scenarios ?? []).length,
        requirements: (semantic.requirements ?? []).length,
        schemas: (semantic.dataSchemas ?? []).length,
      },
    },
    records: browserRecords,
    references,
    recordViews,
    preferredViews,
    viewRecordIds,
    homeViewId,
    views: browserViews,
    review,
    usefulness,
    usability,
    logic,
    implementation,
    prototypes: prototypePayload,
    tour: tourTargets.map(([target, copy]) => ({ target, copy })),
    layouts: readLayoutSidecar(modelDir),
    presentation: (profileDocument?.profile?.nodePresentation ?? {}) as Dict,
  };
  payload.model.profileSha256 = canonicalDigest(profileDocument);
  payload.model.prototypeSha256 = canonicalDigest(prototypePayload);
  payload.model.browserRevisionSha256 = browserRevision(payload, profileDocument);
  return payload;
}

export class BrowserModelValidationError extends Error {
  errors: string[];
  constructor(errors: string[]) {
    super("Model validation failed: " + errors.join("; "));
    this.name = "BrowserModelValidationError";
    this.errors = errors;
  }
}

export function compileBrowserModel(modelDir: string): { payload: Dict; warnings: string[] } {
  const { model: document, loadedDocs } = loadModel(modelDir);
  const semantic = document.semanticModel;
  const profileDocument = readProfileDocument(modelDir, semantic);
  const { errors, warnings } = validate(document, profileDocument, loadedDocs, modelDir);
  if (errors.length) {
    throw new BrowserModelValidationError(errors);
  }
  const payload = architectureBrowserPayload(document, profileDocument, loadedDocs, modelDir);
  return { payload, warnings };
}
