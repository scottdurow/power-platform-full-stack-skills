import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { Dict, safe, esc, short } from "./core.js";
import { indexModel, stageIndex, actionIndex } from "./model.js";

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

export function semanticLabel(profile: Dict, componentType: string): string {
  return profile?.semanticLabels?.[componentType]?.label ?? componentType;
}

export function technologyLabel(component: Dict): string {
  const tech = component.technology ?? {};
  const product: string | undefined = tech.product;
  const platform: string | undefined = tech.platform;
  if (product && platform && !platform.toLowerCase().includes(product.toLowerCase())) {
    return `${product} · ${platform}`;
  }
  return product || platform || "";
}

export const PLUGIN_STAGE_LABELS: Record<string, string> = {
  PreValidation: "Pre-validation",
  PreOperation: "Pre-operation",
  MainOperation: "Main operation",
  PostOperation: "Post-operation",
};
export const PLUGIN_MODE_LABELS: Record<string, string> = { Synchronous: "Sync", Asynchronous: "Async" };

export function pluginStepLabel(step: Dict): string {
  const parts: string[] = [step.message];
  const stage = PLUGIN_STAGE_LABELS[step.stage ?? ""] ?? (step.stage ?? "");
  if (stage) parts.push(stage);
  const mode = PLUGIN_MODE_LABELS[step.mode ?? ""] ?? (step.mode ?? "");
  if (mode) parts.push(mode);
  return parts.join(" · ");
}

export function pluginStepsDetail(component: Dict): string {
  const steps: Dict[] = component.pluginSteps || [];
  if (!steps.length) return "";
  if (steps.length === 1) return `Step: ${pluginStepLabel(steps[0])}`;
  return `${steps.length} steps: ` + steps.map((step) => pluginStepLabel(step)).join("; ");
}

export function componentNode(component: Dict, profile: Dict, showTechnology = false): string {
  let label = `${esc(component.name)}<br/>«${esc(semanticLabel(profile, component.type))}»`;
  if (showTechnology && technologyLabel(component)) {
    label += `<br/>${esc(technologyLabel(component))}`;
  }
  const nodeId = safe(component.id);
  const shape = profile?.semanticLabels?.[component.type]?.shape;
  if (shape === "actor" || component.type === "actor") {
    return `${nodeId}(["${label}"])`;
  }
  if (shape === "database" || component.type === "dataverse" || component.type === "table") {
    return `${nodeId}[("${label}")]`;
  }
  if (shape === "interface" || component.type === "customApi") {
    return `${nodeId}{"${label}"}`;
  }
  return `${nodeId}["${label}"]`;
}

export function relationshipsFor(semantic: Dict, nodeIds: string[], explicit?: string[] | null): Dict[] {
  if (explicit !== undefined && explicit !== null) {
    const selected = new Set(explicit);
    return semantic.relationships.filter((item: Dict) => selected.has(item.id));
  }
  const ids = new Set(nodeIds);
  return semantic.relationships.filter((item: Dict) => ids.has(item.from) && ids.has(item.to));
}

export function resolve(view: Dict, semantic: Dict): Dict {
  const index = indexModel(semantic);
  const { stages } = stageIndex(semantic);
  const actions = actionIndex(semantic);
  const base = { view: view.id, kind: view.type, name: view.name, purpose: view.purpose };
  const kind = view.type;
  const components = index.components;
  if (kind === "planTraceability") {
    const reqs = view.requirements.map((item: string) => index.requirements[item]);
    const caps = [...new Set<string>(reqs.flatMap((req: Dict) => req.capabilities ?? []))].sort();
    const scens = [...new Set<string>(reqs.flatMap((req: Dict) => req.scenarios ?? []))].sort();
    return {
      ...base,
      requirements: reqs,
      capabilities: caps.map((item) => index.capabilities[item]),
      scenarios: scens.map((item) => index.scenarios[item]),
    };
  }
  if (kind === "solutionContext") {
    const ids = [...view.actors, view.system, ...view.externalSystems];
    return {
      ...base,
      nodes: ids.map((item: string) => components[item]),
      edges: relationshipsFor(semantic, ids, view.includeRelationships),
      groups: [
        { name: "People", elements: view.actors },
        { name: "Solution", elements: [view.system] },
        { name: "External systems", elements: view.externalSystems },
      ],
    };
  }
  if (kind === "solutionOverview") {
    const ids = view.groups.flatMap((group: Dict) => group.elements);
    return {
      ...base,
      nodes: ids.map((item: string) => components[item]),
      edges: relationshipsFor(semantic, ids, view.includeRelationships),
      groups: view.groups,
      showTechnology: view.presentation?.showTechnology ?? false,
    };
  }
  if (kind === "capabilityResponsibility") {
    return {
      ...base,
      scenarios: view.scenarios.map((item: string) => ({
        scenario: index.scenarios[item],
        trigger: index.triggers[index.scenarios[item].rootTrigger],
      })),
      components,
    };
  }
  if (kind === "runtimeSequence") {
    const ids = view.sequence.participants;
    return {
      ...base,
      nodes: ids.map((item: string) => components[item]),
      messages: view.sequence.messages,
      trigger: index.triggers[view.triggerLineage.rootTrigger],
      lineage: view.triggerLineage,
    };
  }
  if (kind === "technologyTraceability") {
    const records = semantic.realizations.filter((item: Dict) => item.scenario === view.scenario);
    return {
      ...base,
      scenario: index.scenarios[view.scenario],
      realizations: records,
      stages,
      components,
      decisions: index.decisions,
      trigger: index.triggers[view.triggerLineage.rootTrigger],
      lineage: view.triggerLineage,
    };
  }
  if (kind === "logicDeterminism") {
    const selected = new Set<string>(view.includeElements);
    const records = semantic.realizations.filter(
      (realization: Dict) =>
        (realization.implementations ?? []).some((item: Dict) => selected.has(item.component)) &&
        (!view.scenario || realization.scenario === view.scenario),
    );
    const evaluationIds = new Set<string>();
    for (const componentId of selected) {
      for (const reference of components[componentId]?.logic?.evaluationRefs ?? []) {
        evaluationIds.add(reference);
      }
    }
    const evaluations: Dict = {};
    for (const reference of evaluationIds) {
      evaluations[reference] =
        index.testCases[reference] ?? index.fitnessChecks[reference] ?? index.references[reference] ?? undefined;
    }
    return {
      ...base,
      nodes: view.includeElements.map((item: string) => components[item]),
      realizations: records,
      stages,
      components,
      decisions: index.decisions,
      evaluations,
    };
  }
  if (kind === "dataModel" || kind === "dataverseErd") {
    return {
      ...base,
      schemas: view.schemas.map((item: string) => index.dataSchemas[item]),
      presentation: view.presentation ?? {},
    };
  }
  if (kind === "dataFlow") {
    const records = view.dataFlows.map((item: string) => index.dataFlows[item]);
    const ids = uniq<string>(records.flatMap((flow: Dict) => [flow.from, ...(flow.via ?? []), flow.to]));
    return {
      ...base,
      flows: records,
      schemas: index.dataSchemas,
      nodes: ids.map((item: string) => components[item]),
      trigger: index.triggers[view.triggerLineage.rootTrigger],
      lineage: view.triggerLineage,
    };
  }
  if (kind === "scenarioStoryboard") {
    return {
      ...base,
      storyboards: view.storyboards.map((item: string) => index.storyboards[item]),
      scenarios: index.scenarios,
      screens: index.uiScreens,
      prototypes: index.prototypes,
      schemas: index.dataSchemas,
      actions,
      components,
    };
  }
  if (kind === "focusedComponentDetail") {
    const ids = view.includeElements;
    return {
      ...base,
      nodes: ids.map((item: string) => components[item]),
      edges: relationshipsFor(semantic, ids, view.includeRelationships),
      focus: view.focus,
      trigger: index.triggers[view.triggerLineage.rootTrigger],
      lineage: view.triggerLineage,
    };
  }
  if (kind === "deployment") {
    const ids = view.nodes;
    return {
      ...base,
      nodes: ids.map((item: string) => components[item]),
      edges: relationshipsFor(semantic, ids, view.includeRelationships),
    };
  }
  if (kind === "securityBoundary") {
    const boundaries = view.boundaries.map((item: string) => index.boundaries[item]);
    const crossings = view.crossings.map((item: string) => index.crossings[item]);
    const edgeIds = crossings.map((item: Dict) => item.edge);
    const ids: string[] = [];
    for (const boundary of boundaries) {
      ids.push(...(boundary.contains ?? []));
    }
    for (const edgeId of edgeIds) {
      ids.push(index.relationships[edgeId].from, index.relationships[edgeId].to);
    }
    const uniqueIds = uniq(ids);
    return {
      ...base,
      nodes: uniqueIds.map((item: string) => components[item]),
      edges: relationshipsFor(semantic, uniqueIds, edgeIds),
      boundaries,
      crossings,
      dataFlows: index.dataFlows,
    };
  }
  throw new Error(`Unsupported view type: ${kind}`);
}

export function crossingIdentityTransitions(
  crossings: Dict[],
  relationships: Record<string, Dict>,
): Record<string, Dict> {
  const incoming: Record<string, string> = {};
  for (const crossing of crossings) {
    const relationship = relationships[crossing.edge] ?? {};
    const target = relationship.to;
    const identity = crossing.identity?.effectiveIdentity;
    if (target && identity && !(target in incoming)) {
      incoming[target] = identity;
    }
  }
  const transitions: Record<string, Dict> = {};
  for (const crossing of crossings) {
    const relationship = relationships[crossing.edge] ?? {};
    const source = relationship.from;
    const identityTo = crossing.identity?.effectiveIdentity ?? "";
    const identityFrom = incoming[source];
    let kind: string;
    if (!identityFrom) {
      kind = "establishes";
    } else if (identityFrom !== identityTo) {
      kind = "changes";
    } else {
      kind = "carries";
    }
    transitions[crossing.edge] = { kind, from: identityFrom || "", to: identityTo };
  }
  return transitions;
}

export function renderMermaid(resolved: Dict, profile: Dict): Array<[string, string]> {
  const kind = resolved.kind;
  if (kind === "planTraceability") {
    const lines = ["flowchart LR"];
    for (const req of resolved.requirements) {
      lines.push(`  ${safe(req.id)}["${esc(req.id)}<br/>${esc(short(req.statement, 85))}"]:::requirement`);
    }
    for (const cap of resolved.capabilities) {
      lines.push(`  ${safe(cap.id)}(["${esc(cap.name)}<br/>«Capability»"])`);
    }
    for (const scenario of resolved.scenarios) {
      lines.push(`  ${safe(scenario.id)}["${esc(scenario.name)}<br/>«Scenario»"]`);
    }
    for (const req of resolved.requirements) {
      for (const cap of req.capabilities ?? []) {
        lines.push(`  ${safe(req.id)} -->|"requires"| ${safe(cap)}`);
      }
      for (const scenario of req.scenarios ?? []) {
        lines.push(`  ${safe(req.id)} -.->|"verified by"| ${safe(scenario)}`);
      }
    }
    for (const scenario of resolved.scenarios) {
      lines.push(`  ${safe(scenario.capability)} -->|"expressed as"| ${safe(scenario.id)}`);
    }
    lines.push("  classDef requirement fill:#fffbea,stroke:#64748b,color:#20242a;");
    return [[resolved.view, lines.join("\n") + "\n"]];
  }

  if (kind === "capabilityResponsibility") {
    const outputs: Array<[string, string]> = [];
    const components = resolved.components;
    for (const entry of resolved.scenarios) {
      const scenario = entry.scenario;
      const lines = [
        "flowchart LR",
        `  trigger["Trigger: ${esc(entry.trigger.name)}<br/>${esc(scenario.lineageSummary ?? "")}"]:::note`,
      ];
      let previous = "trigger";
      for (const stage of scenario.stages) {
        const accountable = components[stage.accountable].name;
        const responsible = (stage.responsible ?? []).map((item: string) => components[item].name).join(", ") || "None";
        const consulted = (stage.consulted ?? []).map((item: string) => components[item].name).join(", ") || "None";
        const informed = (stage.informed ?? []).map((item: string) => components[item].name).join(", ") || "None";
        const performers = (stage.performedBy ?? []).map((item: string) => components[item].name).join(", ");
        const label = `${stage.name}<br/><b>R:</b> ${responsible}<br/><b>A:</b> ${accountable}<br/><b>C:</b> ${consulted}<br/><b>I:</b> ${informed}<br/><b>Performed by:</b> ${performers}<br/><b>Outcome:</b> ${short(stage.outcome, 125)}`;
        lines.push(`  ${safe(stage.id)}["${esc(label)}"]`);
        lines.push(`  ${previous} --> ${safe(stage.id)}`);
        previous = safe(stage.id);
      }
      lines.push("  classDef note fill:#fffbea,stroke:#64748b,color:#20242a;");
      outputs.push([`${resolved.view}-${scenario.id}`, lines.join("\n") + "\n"]);
    }
    return outputs;
  }

  if (kind === "runtimeSequence") {
    const firstId = safe(resolved.nodes[0].id);
    const lastId = safe(resolved.nodes[resolved.nodes.length - 1].id);
    const lines = [
      "sequenceDiagram",
      "  autonumber",
      `  Note over ${firstId},${lastId}: Trigger: ${esc(resolved.trigger.name)}`,
    ];
    for (const node of resolved.nodes) {
      const declaration = node.type === "actor" ? "actor" : "participant";
      lines.push(`  ${declaration} ${safe(node.id)} as ${esc(node.name)} · ${esc(semanticLabel(profile, node.type))}`);
    }
    for (const message of resolved.messages) {
      const arrow = message.async ? "-)" : "->>";
      lines.push(`  ${safe(message.from)} ${arrow} ${safe(message.to)}: ${esc(message.label)}`);
    }
    return [[resolved.view, lines.join("\n") + "\n"]];
  }

  if (kind === "technologyTraceability") {
    const lines = ["flowchart LR", `  trigger["Trigger: ${esc(resolved.trigger.name)}"]:::note`];
    const decisionIds = new Set<string>();
    for (const realization of resolved.realizations) {
      const stage = resolved.stages[realization.stage];
      const stageId = safe(stage.id);
      lines.push(
        `  ${stageId}(["${esc(stage.name)}<br/>Accountable: ${esc(resolved.components[stage.accountable].name)}"])`,
      );
      for (const implementation of realization.implementations) {
        const component = resolved.components[implementation.component];
        const implId = safe(realization.id + "__" + component.id);
        const tech = technologyLabel(component) || semanticLabel(profile, component.type);
        lines.push(`  ${implId}["${esc(component.name)}<br/>${esc(tech)}<br/>${esc(implementation.role)}"]`);
        lines.push(`  ${stageId} -->|"${esc(short(implementation.why, 72))}"| ${implId}`);
        for (const decisionId of implementation.decisions ?? []) {
          decisionIds.add(decisionId);
          lines.push(`  ${implId} -.->|"explained by"| ${safe(decisionId)}`);
        }
      }
    }
    for (const decisionId of [...decisionIds].sort()) {
      const decision = resolved.decisions[decisionId];
      lines.push(`  ${safe(decisionId)}["${decisionId}<br/>${esc(short(decision.decision, 80))}"]:::decision`);
    }
    const firstStage = safe(resolved.scenario.stages[0].id);
    lines.push(`  trigger --> ${firstStage}`);
    lines.push("  classDef note fill:#fffbea,stroke:#64748b,color:#20242a;");
    lines.push("  classDef decision fill:#f5f3ff,stroke:#6d5cae,color:#20242a;");
    return [[resolved.view, lines.join("\n") + "\n"]];
  }

  if (kind === "logicDeterminism") {
    const lines = ["flowchart LR"];
    const declared = new Set<string>(resolved.nodes.map((component: Dict) => component.id));
    for (const component of resolved.nodes) {
      const logic = component.logic ?? {};
      const style = logic.determinism === "probabilistic" || logic.determinism === "hybrid" ? "probabilistic" : "deterministic";
      const label = `${component.name}<br/>${logic.determinism ?? "unspecified"} · ${logic.mechanism ?? "unspecified"}`;
      lines.push(`  ${safe(component.id)}["${esc(label)}"]:::${style}`);
    }
    for (const realization of resolved.realizations) {
      const stage = resolved.stages[realization.stage];
      const stageId = safe(stage.id);
      const accountable = resolved.components[stage.accountable].name;
      const responsible = (stage.responsible ?? []).map((item: string) => resolved.components[item].name).join(", ") || "None";
      const consulted = (stage.consulted ?? []).map((item: string) => resolved.components[item].name).join(", ") || "None";
      const informed = (stage.informed ?? []).map((item: string) => resolved.components[item].name).join(", ") || "None";
      lines.push(
        `  ${stageId}(["${esc(stage.name)}<br/>R: ${esc(responsible)}<br/>A: ${esc(accountable)}<br/>C: ${esc(consulted)}<br/>I: ${esc(informed)}"])`,
      );
      for (const implementation of realization.implementations ?? []) {
        const componentId = implementation.component;
        if (declared.has(componentId)) {
          lines.push(`  ${safe(componentId)} -->|"${esc(short(implementation.role ?? "realizes", 52))}"| ${stageId}`);
        }
      }
    }
    for (const component of resolved.nodes) {
      const logic = component.logic ?? {};
      for (const guardId of logic.guardComponents ?? []) {
        if (declared.has(guardId)) {
          lines.push(`  ${safe(component.id)} -.->|"deterministically guarded by"| ${safe(guardId)}`);
        }
      }
      for (const evaluationId of logic.evaluationRefs ?? []) {
        const evaluation = resolved.evaluations[evaluationId] ?? {};
        lines.push(`  ${safe(evaluationId)}["${esc(evaluation.name ?? evaluationId)}"]:::evaluation`);
        lines.push(`  ${safe(component.id)} -.->|"evaluated by"| ${safe(evaluationId)}`);
      }
    }
    lines.push("  classDef deterministic fill:#f8fafc,stroke:#475569,color:#20242a;");
    lines.push("  classDef probabilistic fill:#f5d0fe,stroke:#7c3aed,color:#20242a,stroke-width:3px;");
    lines.push("  classDef evaluation fill:#eff6ff,stroke:#2563eb,color:#20242a;");
    return [[resolved.view, uniq(lines).join("\n") + "\n"]];
  }

  if (kind === "dataModel" || kind === "dataverseErd") {
    const lines = ["erDiagram"];
    const aliases: Record<string, string> = {};
    for (const schema of resolved.schemas) {
      aliases[schema.id] = safe(schema.name).toUpperCase();
    }
    const typeMap: Record<string, string> = {
      multiline: "string",
      email: "string",
      choice: "string",
      "file[]": "array",
      file: "binary",
      json: "json",
    };
    for (const schema of resolved.schemas) {
      const alias = aliases[schema.id];
      const logical = schema.dataverse?.logicalName;
      lines.push(`  %% ${schema.name}` + (logical ? ` (${logical})` : ""));
      lines.push(`  ${alias} {`);
      for (const field of schema.fields ?? []) {
        const ftype = typeMap[field.type] ?? safe(field.type ?? "string");
        const key = ({ primary: "PK", foreign: "FK", alternate: "UK" } as Record<string, string>)[field.key] ?? "";
        const required = field.required ? "required" : "optional";
        const suffix = key ? ` ${key}` : "";
        lines.push(`    ${ftype} ${safe(field.id)}${suffix} "${required}"`);
      }
      lines.push("  }");
    }
    const card: Record<string, string> = {
      "many-to-one": "}o--||",
      "one-to-many": "||--o{",
      "one-to-one": "||--||",
      "many-to-many": "}o--o{",
    };
    for (const schema of resolved.schemas) {
      for (const relation of schema.relationships ?? []) {
        if (relation.to in aliases) {
          const join = `${relation.sourceField ?? "?"} → ${relation.targetField ?? "?"}`;
          const label = `${relation.label ?? "relates to"} · ${join}`;
          lines.push(
            `  ${aliases[schema.id]} ${card[relation.cardinality] ?? "}o--||"} ${aliases[relation.to]} : "${esc(label)}"`,
          );
        }
      }
    }
    return [[resolved.view, lines.join("\n") + "\n"]];
  }

  if (kind === "dataFlow") {
    const lines = ["flowchart LR", `  trigger["Trigger: ${esc(resolved.trigger.name)}"]:::note`];
    for (const node of resolved.nodes) {
      lines.push("  " + componentNode(node, profile, true));
    }
    for (const flow of resolved.flows) {
      const flowPath = [flow.from, ...(flow.via ?? []), flow.to];
      const schemaNames = (flow.schemas ?? []).map((item: string) => resolved.schemas[item].name).join(", ");
      const label = `${flow.name}<br/>Schemas: ${schemaNames}<br/>${flow.transport ?? ""}`;
      for (let idx = 0; idx < flowPath.length - 1; idx++) {
        const edgeLabel = idx === 0 ? label : "via";
        lines.push(`  ${safe(flowPath[idx])} -->|"${esc(edgeLabel)}"| ${safe(flowPath[idx + 1])}`);
      }
    }
    lines.push(`  trigger -.-> ${safe(resolved.flows[0].from)}`);
    lines.push("  classDef note fill:#fffbea,stroke:#64748b,color:#20242a;");
    return [[resolved.view, lines.join("\n") + "\n"]];
  }

  if (kind === "scenarioStoryboard") {
    const outputs: Array<[string, string]> = [];
    for (const storyboard of resolved.storyboards) {
      const scenario = resolved.scenarios[storyboard.scenario];
      const prototype = resolved.prototypes[storyboard.prototype];
      const lines = ["flowchart LR", `  proto["Prototype: ${esc(prototype.name)}<br/>${esc(prototype.uri)}"]:::note`];
      let previous = "proto";
      const frames = [...(storyboard.frames ?? [])].sort((a: Dict, b: Dict) => a.sequence - b.sequence);
      for (const frame of frames) {
        const screen = resolved.screens[frame.screen];
        const action = resolved.actions[frame.action] ?? {};
        const stage = scenario.stages.find((item: Dict) => item.id === frame.stage);
        const schemaNames = (frame.dataSchemas ?? []).map((item: string) => resolved.schemas[item].name).join(", ");
        const label = `${frame.sequence}. ${screen.name}<br/><b>Stage:</b> ${stage.name}<br/><b>Action:</b> ${action.label ?? "Observe result"}<br/><b>Data:</b> ${schemaNames}<br/><b>Outcome:</b> ${frame.expectedOutcome}`;
        const frameId = safe(storyboard.id + "__" + String(frame.sequence));
        lines.push(`  ${frameId}["${esc(label)}"]`);
        lines.push(`  ${previous} --> ${frameId}`);
        previous = frameId;
      }
      lines.push("  classDef note fill:#fffbea,stroke:#64748b,color:#20242a;");
      outputs.push([`${resolved.view}-${storyboard.id}`, lines.join("\n") + "\n"]);
    }
    return outputs;
  }

  if (kind === "deployment") {
    const lines = ["flowchart LR"];
    const nodes: Record<string, Dict> = {};
    for (const node of resolved.nodes ?? []) {
      nodes[node.id] = node;
    }
    const children: Record<string, string[]> = {};
    for (const node of Object.values(nodes)) {
      if (node.parent in nodes) {
        (children[node.parent] ??= []).push(node.id);
      }
    }
    const containerTypes = new Set(["tenant", "environmentGroup", "environment"]);
    const declared = new Set<string>();

    const renderContainer = (nodeId: string, indent = "  "): void => {
      const node = nodes[nodeId];
      const label = `${node.name}<br/>«${profile?.semanticLabels?.[node.type]?.label ?? node.type ?? "Component"}»`;
      lines.push(`${indent}subgraph sg_${safe(nodeId)}["${esc(label)}"]`);
      lines.push(`${indent}  direction TB`);
      for (const childId of children[nodeId] ?? []) {
        const child = nodes[childId];
        if (containerTypes.has(child.type)) {
          renderContainer(childId, indent + "  ");
        } else {
          lines.push(indent + "  " + componentNode(child, profile, true));
          declared.add(childId);
        }
      }
      lines.push(`${indent}end`);
      declared.add(nodeId);
    };

    const roots = (resolved.nodes ?? []).filter((node: Dict) => !(node.parent in nodes));
    for (const node of roots) {
      if (containerTypes.has(node.type)) {
        renderContainer(node.id);
      }
    }
    for (const node of roots) {
      if (!containerTypes.has(node.type)) {
        lines.push("  " + componentNode(node, profile, true));
        declared.add(node.id);
      }
    }
    for (const node of resolved.nodes ?? []) {
      if (!declared.has(node.id) && !containerTypes.has(node.type)) {
        lines.push("  " + componentNode(node, profile, true));
        declared.add(node.id);
      }
    }
    for (const relationship of resolved.edges ?? []) {
      if (relationship.from in nodes && relationship.to in nodes) {
        lines.push(`  ${safe(relationship.from)} -->|"${esc(relationship.label ?? relationship.type)}"| ${safe(relationship.to)}`);
      }
    }
    lines.push("  classDef note fill:#fffbea,stroke:#64748b,color:#20242a;");
    return [[resolved.view, lines.join("\n") + "\n"]];
  }

  const lines = ["flowchart LR"];
  const nodes: Record<string, Dict> = {};
  for (const node of resolved.nodes ?? []) {
    nodes[node.id] = node;
  }
  const declared = new Set<string>();
  if (kind === "securityBoundary") {
    for (const boundary of resolved.boundaries) {
      lines.push(`  subgraph ${safe(boundary.id)}["${esc(boundary.name)} · ${esc(boundary.type)}"]`);
      for (const nodeId of boundary.contains ?? []) {
        if (nodeId in nodes) {
          lines.push("    " + componentNode(nodes[nodeId], profile, true));
          declared.add(nodeId);
        }
      }
      lines.push("  end");
    }
  } else {
    for (const group of resolved.groups ?? []) {
      lines.push(`  subgraph ${safe(group.name)}["${esc(group.name)}"]`);
      for (const nodeId of group.elements ?? []) {
        lines.push("    " + componentNode(nodes[nodeId], profile, resolved.showTechnology ?? false));
        declared.add(nodeId);
      }
      lines.push("  end");
    }
  }
  for (const node of resolved.nodes ?? []) {
    if (!declared.has(node.id)) {
      lines.push(
        "  " + componentNode(node, profile, resolved.showTechnology ?? (kind === "deployment" || kind === "securityBoundary")),
      );
    }
  }
  if (resolved.lineage) {
    lines.push(`  lineage["Trigger lineage: ${esc((resolved.lineage.path ?? []).join(" → "))}"]:::note`);
  }
  const crossingByEdge: Record<string, Dict> = {};
  for (const item of resolved.crossings ?? []) {
    crossingByEdge[item.edge] = item;
  }
  const edgeRelationships: Record<string, Dict> = {};
  for (const edge of resolved.edges ?? []) {
    edgeRelationships[edge.id] = edge;
  }
  const identityTransitions = crossingIdentityTransitions(resolved.crossings ?? [], edgeRelationships);
  const identityChangeLinks: number[] = [];
  const edges = resolved.edges ?? [];
  for (let linkIndex = 0; linkIndex < edges.length; linkIndex++) {
    const relationship = edges[linkIndex];
    let label = relationship.label ?? relationship.type;
    if (relationship.id in crossingByEdge) {
      const crossing = crossingByEdge[relationship.id];
      const transition = identityTransitions[relationship.id] ?? {};
      let identityLine: string;
      if (transition.kind === "changes") {
        identityLine = `⚠ Identity change: ${transition.from} → ${transition.to}`;
        identityChangeLinks.push(linkIndex);
      } else if (transition.kind === "establishes") {
        identityLine = `Identity established: ${transition.to}`;
      } else {
        identityLine = `Identity carried: ${transition.to || crossing.identity.effectiveIdentity}`;
      }
      label += `<br/>AuthN: ${crossing.authentication.method}<br/>AuthZ: ${crossing.authorization.model}<br/>${identityLine}`;
      if (crossing.dataFlows && crossing.dataFlows.length) {
        label += "<br/>Data: " + crossing.dataFlows.map((item: string) => resolved.dataFlows[item].name).join(", ");
      }
    }
    lines.push(`  ${safe(relationship.from)} -->|"${esc(label)}"| ${safe(relationship.to)}`);
  }
  for (const linkIndex of identityChangeLinks) {
    lines.push(`  linkStyle ${linkIndex} stroke:#d97706,stroke-width:2.5px;`);
  }
  lines.push("  classDef note fill:#fffbea,stroke:#64748b,color:#20242a;");
  return [[resolved.view, lines.join("\n") + "\n"]];
}

export function markdownFor(name: string, purpose: string, mermaid: string): string {
  return `# ${name}\n\n${purpose}\n\n\`\`\`mermaid\n${mermaid.replace(/\s+$/, "")}\n\`\`\`\n`;
}

export function renderImage(source: string, output: string): void {
  fs.mkdirSync(path.dirname(output), { recursive: true });
  const result = spawnSync("npx", ["--no-install", "mmdc", "-i", source, "-o", output, "-b", "transparent"], {
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error((result.stderr || "").trim() || (result.stdout || "").trim() || "Mermaid rendering failed");
  }
}
