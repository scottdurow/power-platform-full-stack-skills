import { Dict, criterionId, criterionStatement, dependencyOrder, PyFloat, pyFloat } from "./core.js";
import { indexModel, stageIndex, actionIndex, stateIndex } from "./model.js";
import { technologyLabel } from "./mermaid.js";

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

function truthy(value: any): boolean {
  if (value === undefined || value === null || value === false) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "string") return value.length > 0;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "object") return Object.keys(value).length > 0;
  return Boolean(value);
}

function subsetOf<T>(a: Iterable<T>, b: Set<T>): boolean {
  for (const x of a) {
    if (!b.has(x)) return false;
  }
  return true;
}

function intersect<T>(a: Set<T>, b: Set<T>): Set<T> {
  const out = new Set<T>();
  for (const x of a) {
    if (b.has(x)) out.add(x);
  }
  return out;
}

function pyRound(value: number, ndigits = 0): number {
  const factor = Math.pow(10, ndigits);
  const x = value * factor;
  const floor = Math.floor(x);
  const diff = x - floor;
  let rounded: number;
  if (Math.abs(diff - 0.5) < 1e-9) {
    rounded = floor % 2 === 0 ? floor : floor + 1;
  } else {
    rounded = Math.round(x);
  }
  return rounded / factor;
}

function pyBool(value: any): string {
  return value ? "True" : "False";
}

function pyFloat1(value: number | PyFloat): string {
  const numeric = value instanceof PyFloat ? value.value : value;
  return Number.isInteger(numeric) ? `${numeric}.0` : String(numeric);
}

export function traceability(document: Dict): Dict {
  const semantic = document.semanticModel;
  const index = indexModel(semantic);
  const byStage: Record<string, Dict> = {};
  for (const item of semantic.realizations) {
    byStage[item.stage] = item;
  }
  const rows: Dict[] = [];
  for (const scenario of semantic.scenarios) {
    for (const stage of scenario.stages ?? []) {
      const realization = byStage[stage.id] ?? {};
      const requirementIds = uniq(
        (stage.requirements && stage.requirements.length ? stage.requirements : scenario.requirements ?? []) as string[],
      );
      const decisionIds = [
        ...new Set<string>(
          (realization.implementations ?? []).flatMap((implementation: Dict) => implementation.decisions ?? []),
        ),
      ].sort();
      rows.push({
        scenario: scenario.id,
        scenarioName: scenario.name,
        stage: stage.id,
        stageName: stage.name,
        responsible: stage.responsible ?? [],
        responsibleNames: (stage.responsible ?? []).map((item: string) => index.components[item].name),
        accountable: stage.accountable,
        accountableName: index.components[stage.accountable].name,
        consulted: stage.consulted ?? [],
        consultedNames: (stage.consulted ?? []).map((item: string) => index.components[item].name),
        informed: stage.informed ?? [],
        informedNames: (stage.informed ?? []).map((item: string) => index.components[item].name),
        performedBy: stage.performedBy ?? [],
        performedByNames: (stage.performedBy ?? []).map((item: string) => index.components[item].name),
        requirements: requirementIds,
        implementations: (realization.implementations ?? []).map((item: Dict) => ({
          ...item,
          componentName: index.components[item.component].name,
          technology: technologyLabel(index.components[item.component]),
        })),
        decisions: decisionIds,
        dataFlows: realization.dataFlows ?? [],
        uiScreens: realization.uiScreens ?? [],
        outcome: stage.outcome,
      });
    }
  }
  return { model: semantic.id, rows };
}

export function traceabilityMarkdown(result: Dict): string {
  const lines = [
    "# Solution traceability",
    "",
    "Each scenario stage is traced from RACI accountability to execution, technology, rationale, data, and prototype screens.",
    "",
  ];
  let current: string | null = null;
  for (const row of result.rows) {
    if (row.scenario !== current) {
      current = row.scenario;
      lines.push(`## ${row.scenarioName}`, "");
    }
    lines.push(
      `### ${row.stageName}`,
      "",
      `- **Responsible:** ${row.responsibleNames.join(", ") || "None"}`,
      `- **Accountable:** ${row.accountableName} (\`${row.accountable}\`)`,
      `- **Consulted:** ${row.consultedNames.join(", ") || "None"}`,
      `- **Informed:** ${row.informedNames.join(", ") || "None"}`,
      `- **Performed by:** ${row.performedByNames.join(", ")}`,
      `- **Requirements:** ${row.requirements.map((item: string) => `\`${item}\``).join(", ")}`,
      `- **Decisions:** ${row.decisions.map((item: string) => `\`${item}\``).join(", ")}`,
      `- **Data flows:** ${row.dataFlows.map((item: string) => `\`${item}\``).join(", ") || "None"}`,
      `- **Prototype screens:** ${row.uiScreens.map((item: string) => `\`${item}\``).join(", ") || "None"}`,
      `- **Outcome:** ${row.outcome}`,
      "",
      "| Technology | Role | Reason |",
      "|---|---|---|",
    );
    for (const item of row.implementations) {
      const tech = item.technology || item.componentName;
      lines.push(`| ${tech}<br/>\`${item.component}\` | ${item.role} | ${item.why} |`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

export function raciMatrix(trace: Dict): Dict {
  const fields = [
    "scenario",
    "scenarioName",
    "stage",
    "stageName",
    "responsible",
    "responsibleNames",
    "accountable",
    "accountableName",
    "consulted",
    "consultedNames",
    "informed",
    "informedNames",
  ];
  return {
    model: trace.model,
    rows: trace.rows.map((row: Dict) => {
      const out: Dict = {};
      for (const field of fields) out[field] = row[field];
      return out;
    }),
  };
}

export function raciMatrixMarkdown(result: Dict): string {
  const lines = [
    "# RACI matrix",
    "",
    "Each scenario stage has one accountable actor, at least one responsible actor, and explicit consulted and informed assignments.",
    "",
    "| Scenario | Stage | Responsible | Accountable | Consulted | Informed |",
    "|---|---|---|---|---|---|",
  ];
  for (const row of result.rows) {
    lines.push(
      `| ${row.scenarioName} | ${row.stageName} | ` +
        `${row.responsibleNames.join(", ") || "None"} | ${row.accountableName} | ` +
        `${row.consultedNames.join(", ") || "None"} | ${row.informedNames.join(", ") || "None"} |`,
    );
  }
  return lines.join("\n") + "\n";
}

export function planSummary(document: Dict): Dict {
  const semantic = document.semanticModel;
  return {
    model: semantic.id,
    name: semantic.name,
    description: semantic.description,
    provenance: semantic.provenance ?? {},
    planningIntent: semantic.planningIntent ?? {},
    requirements: semantic.requirements ?? [],
    assumptions: semantic.assumptions ?? [],
    decisions: semantic.decisions ?? [],
  };
}

export function planSummaryMarkdown(result: Dict): string {
  const intent = result.planningIntent ?? {};
  const provenance = result.provenance ?? {};
  const lines = [`# ${result.name} plan`, "", result.description || "", ""];
  if (truthy(provenance)) {
    lines.push(
      `- **Authorship:** ${provenance.authorship ?? "unknown"}`,
      `- **Human owner:** \`${provenance.humanOwner ?? "unknown"}\``,
      `- **Review status:** ${provenance.reviewStatus ?? "unknown"}`,
      "",
    );
  }
  lines.push("## Problem", "", intent.problemStatement ?? "", "");
  for (const [title, key] of [
    ["Design objectives", "designObjectives"],
    ["In scope", "inScope"],
    ["Out of scope", "outOfScope"],
    ["Open questions", "openQuestions"],
  ] as [string, string][]) {
    lines.push(`## ${title}`, "");
    const items = (intent[key] ?? []).map((item: any) => `- ${item}`);
    lines.push(...(items.length ? items : ["- None"]));
    lines.push("");
  }
  lines.push(
    "## Requirements",
    "",
    "| ID | Priority | Requirement and rationale | Acceptance criteria |",
    "|---|---|---|---|",
  );
  for (const requirement of result.requirements ?? []) {
    const criteria = (requirement.acceptanceCriteria ?? [])
      .map((item: Dict) =>
        criterionId(item) ? `\`${criterionId(item)}\`: ${criterionStatement(item)}` : criterionStatement(item),
      )
      .join("<br/>");
    const requirementText = `${requirement.statement ?? ""}<br/><small>Why: ${requirement.rationale ?? ""}</small>`;
    lines.push(`| \`${requirement.id}\` | ${requirement.priority ?? ""} | ${requirementText} | ${criteria} |`);
  }
  lines.push("", "## Assumptions requiring confirmation", "");
  for (const assumption of result.assumptions ?? []) {
    const owner = assumption.owner ? ` Owner: \`${assumption.owner}\`.` : "";
    const fallback = assumption.fallback ? ` Fallback: ${assumption.fallback}.` : "";
    lines.push(
      `- **${assumption.id} · ${assumption.status ?? "unknown"}**: ${assumption.statement ?? ""}.${owner}${fallback}`,
    );
  }
  lines.push("", "## Architecture decisions", "", "| ID | Status | Decision |", "|---|---|---|");
  for (const decision of result.decisions ?? []) {
    lines.push(`| \`${decision.id}\` | ${decision.status ?? ""} | ${decision.decision ?? ""} |`);
  }
  return lines.join("\n") + "\n";
}

export function technologyInventory(document: Dict): Dict {
  const semantic = document.semanticModel;
  const index = indexModel(semantic);
  const { stages } = stageIndex(semantic);
  const realizationRows: Record<string, Dict[]> = {};
  for (const realization of semantic.realizations) {
    for (const implementation of realization.implementations ?? []) {
      (realizationRows[implementation.component] ??= []).push({
        scenario: realization.scenario,
        stage: realization.stage,
        role: implementation.role,
        why: implementation.why,
        decisions: implementation.decisions ?? [],
      });
    }
  }
  const decisionRows: Record<string, Dict[]> = {};
  for (const decision of semantic.decisions) {
    for (const target of decision.targets ?? []) {
      (decisionRows[target] ??= []).push(decision);
    }
  }
  const rows: Dict[] = [];
  for (const component of semantic.components) {
    if (!truthy(component.technology)) continue;
    const cid = component.id;
    const realizationTrace = realizationRows[cid] ?? [];
    const directDecisions = decisionRows[cid] ?? [];
    const decisionIds = [
      ...new Set<string>([
        ...directDecisions.map((decision) => decision.id),
        ...realizationTrace.flatMap((trace) => trace.decisions ?? []),
      ]),
    ].sort();
    const requirements = new Set<string>();
    for (const decisionId of decisionIds) {
      if (decisionId in index.decisions) {
        for (const req of index.decisions[decisionId].requirements ?? []) requirements.add(req);
      }
    }
    for (const trace of realizationTrace) {
      for (const req of stages[trace.stage].requirements ?? []) requirements.add(req);
    }
    const dataFlows = semantic.dataFlows
      .filter((flow: Dict) => [flow.from, flow.to, ...(flow.via ?? [])].includes(cid))
      .map((flow: Dict) => flow.id);
    const screens = semantic.uiScreens.filter((screen: Dict) => screen.component === cid).map((screen: Dict) => screen.id);
    const relations = semantic.relationships
      .filter((rel: Dict) => rel.from === cid || rel.to === cid)
      .map((rel: Dict) => rel.id);
    const security = semantic.crossings
      .filter((crossing: Dict) => relations.includes(crossing.edge))
      .map((crossing: Dict) => crossing.id);
    rows.push({
      id: cid,
      name: component.name,
      type: component.type,
      technology: component.technology ?? {},
      purpose: component.purpose ?? "",
      requirements: [...requirements].sort(),
      decisions: decisionIds,
      realizations: realizationTrace,
      dataFlows,
      uiScreens: screens,
      relationships: relations,
      securityCrossings: security,
    });
  }
  return { model: semantic.id, rows };
}

export function technologyInventoryMarkdown(result: Dict): string {
  const lines = [
    "# Technology inventory and rationale",
    "",
    "Every named technology is traced to its purpose and to the planning records that explain or use it.",
    "",
    "| Technology component | Product | Purpose | Requirements | Decisions | Scenario stages |",
    "|---|---|---|---|---|---|",
  ];
  for (const row of result.rows) {
    const tech = row.technology ?? {};
    const product = [tech.product, tech.platform].filter((item) => item).join(" · ");
    const stages =
      (row.realizations ?? [])
        .map((item: Dict) => `\`${item.scenario}\` / \`${item.stage}\`: ${item.role ?? ""}`)
        .join("<br/>") || "Supporting architecture";
    const requirements =
      (row.requirements ?? []).map((item: string) => `\`${item}\``).join("<br/>") || "No direct requirement trace";
    const decisions = (row.decisions ?? []).map((item: string) => `\`${item}\``).join("<br/>") || "No direct decision trace";
    lines.push(
      `| **${row.name}**<br/>\`${row.id}\` | ${product} | ${row.purpose ?? ""} | ${requirements} | ${decisions} | ${stages} |`,
    );
  }
  return lines.join("\n") + "\n";
}

export function logicDeterminismInventory(document: Dict): Dict {
  const semantic = document.semanticModel;
  const index = indexModel(semantic);
  const { stages } = stageIndex(semantic);
  const byComponent: Record<string, Dict[]> = {};
  for (const realization of semantic.realizations ?? []) {
    const stage = stages[realization.stage];
    for (const implementation of realization.implementations ?? []) {
      const componentId = implementation.component;
      if (!(componentId in index.components) || !truthy(index.components[componentId].logic)) continue;
      (byComponent[componentId] ??= []).push({
        scenario: realization.scenario,
        stage: stage.id,
        stageName: stage.name,
        role: implementation.role,
        responsible: stage.responsible ?? [],
        responsibleNames: (stage.responsible ?? []).map((item: string) => index.components[item].name),
        accountable: stage.accountable,
        accountableName: index.components[stage.accountable].name,
        consulted: stage.consulted ?? [],
        consultedNames: (stage.consulted ?? []).map((item: string) => index.components[item].name),
        informed: stage.informed ?? [],
        informedNames: (stage.informed ?? []).map((item: string) => index.components[item].name),
        requirements: stage.requirements ?? [],
        decisions: implementation.decisions ?? [],
      });
    }
  }
  const rows: Dict[] = [];
  for (const component of semantic.components ?? []) {
    if (!truthy(component.logic)) continue;
    const logic = component.logic;
    rows.push({
      id: component.id,
      name: component.name,
      type: component.type,
      logic,
      guardNames: (logic.guardComponents ?? []).map((item: string) => index.components[item].name),
      stages: byComponent[component.id] ?? [],
    });
  }
  return {
    model: semantic.id,
    summary: {
      deterministic: rows.filter((item) => item.logic.determinism === "deterministic").length,
      probabilistic: rows.filter((item) => item.logic.determinism === "probabilistic").length,
      hybrid: rows.filter((item) => item.logic.determinism === "hybrid").length,
    },
    rows,
  };
}

export function logicDeterminismInventoryMarkdown(result: Dict): string {
  const summary = result.summary;
  const lines = [
    "# Deterministic and probabilistic logic inventory",
    "",
    "Prompt, agent, classifier, AI Builder, and Microsoft Foundry logic is probabilistic unless explicitly modeled otherwise. Deterministic orchestration and guarded operations remain visually and semantically separate.",
    "",
    `- **Deterministic components:** ${summary.deterministic}`,
    `- **Probabilistic components:** ${summary.probabilistic}`,
    `- **Hybrid components:** ${summary.hybrid}`,
    "",
    "| Component | Determinism / mechanism | Prompt and model | Evaluation | Deterministic guard | Human review / prohibited uses |",
    "|---|---|---|---|---|---|",
  ];
  for (const row of result.rows) {
    const logic = row.logic;
    const promptModel = [logic.promptReference, logic.modelReference].filter((x) => x).join("<br/>") || "Not applicable";
    const evaluations = (logic.evaluationRefs ?? []).map((item: string) => `\`${item}\``).join("<br/>") || "Not applicable";
    const guards = (logic.guardComponents ?? []).map((item: string) => `\`${item}\``).join("<br/>") || "None";
    const human = logic.humanReview ?? "not declared";
    const prohibited = (logic.prohibitedUses ?? []).join("<br/>") || "None";
    lines.push(
      `| **${row.name}**<br/>\`${row.id}\` | ${logic.determinism}<br/>${logic.mechanism} | ${promptModel} | ${evaluations} | ${guards} | ${human}<br/>${prohibited} |`,
    );
  }
  lines.push("", "## RACI stage trace", "");
  for (const row of result.rows) {
    lines.push(`### ${row.name} (\`${row.id}\`)`, "");
    if (!row.stages.length) {
      lines.push("- Supporting deterministic component; no direct stage realization.", "");
      continue;
    }
    for (const stage of row.stages) {
      lines.push(
        `- **${stage.stageName}** (\`${stage.stage}\`): ` +
          `R=${stage.responsibleNames.join(", ") || "None"}; ` +
          `A=${stage.accountableName}; ` +
          `C=${stage.consultedNames.join(", ") || "None"}; ` +
          `I=${stage.informedNames.join(", ") || "None"}; ` +
          `role=${stage.role ?? ""}`,
      );
    }
    lines.push("");
  }
  return lines.join("\n") + "\n";
}

export function dataDictionary(document: Dict): Dict {
  const semantic = document.semanticModel;
  return {
    model: semantic.id,
    schemas: semantic.dataSchemas ?? [],
    choiceSets: semantic.choiceSets ?? [],
    flows: semantic.dataFlows ?? [],
  };
}

export function dataDictionaryMarkdown(result: Dict): string {
  const lines = ["# Data dictionary", "", "## Schemas", ""];
  for (const schema of result.schemas) {
    lines.push(
      `### ${schema.name} (\`${schema.id}\`)`,
      "",
      `- **Kind:** ${schema.kind ?? ""}`,
      `- **Classification:** ${schema.classification ?? ""}`,
      `- **Store/component:** \`${schema.component ?? "message only"}\``,
    );
    if (truthy(schema.dataverse)) {
      const dv = schema.dataverse;
      lines.push(
        `- **Dataverse logical/schema name:** \`${dv.logicalName ?? ""}\` / \`${dv.schemaName ?? ""}\``,
        `- **Ownership:** ${dv.ownership ?? ""}`,
        `- **Primary name field:** \`${dv.primaryNameField ?? ""}\``,
        `- **Auditing / change tracking:** ${pyBool(dv.auditing)} / ${pyBool(dv.changeTracking)}`,
      );
    }
    for (const [label, key] of [
      ["Owner", "owner"],
      ["Source of truth", "sourceOfTruth"],
      ["Residency", "residency"],
      ["Retention", "retention"],
    ] as [string, string][]) {
      if (truthy(schema[key])) {
        lines.push(`- **${label}:** ${schema[key]}`);
      }
    }
    lines.push(
      "",
      "| Field | Physical name | Type / settings | Required | Key | Choice / lookup | Classification |",
      "|---|---|---|---:|---|---|---|",
    );
    for (const field of schema.fields ?? []) {
      const settings = [field.type ?? ""];
      if (field.maxLength) settings.push(`max ${field.maxLength}`);
      if (field.fileMaxSizeMb) settings.push(`max ${field.fileMaxSizeMb} MB`);
      if (field.dateBehavior) settings.push(field.dateBehavior);
      if (field.format) settings.push(field.format);
      const target = field.choiceSet || field.lookupTarget || "";
      lines.push(
        `| \`${field.id}\` | \`${field.logicalName ?? ""}\`<br/>\`${field.schemaName ?? ""}\` | ${settings.join("<br/>")} | ${field.required ? "Yes" : "No"} | ${field.key ?? ""} | \`${target}\` | ${field.classification ?? ""} |`,
      );
    }
    if (truthy(schema.relationships)) {
      lines.push("", "Relationships:");
      for (const rel of schema.relationships) {
        lines.push(
          `- \`${rel.id ?? ""}\`: \`${schema.id}.${rel.sourceField ?? "?"}\` ${rel.cardinality ?? ""} \`${rel.to}.${rel.targetField ?? "?"}\`: ${rel.label ?? ""}`,
        );
      }
    }
    lines.push("");
  }
  lines.push("## Choice sets", "", "| Choice set | Values |", "|---|---|");
  for (const choiceSet of result.choiceSets ?? []) {
    const values = (choiceSet.values ?? [])
      .map((value: any) =>
        value && typeof value === "object" && !Array.isArray(value)
          ? `${value.label} (\`${value.value}\`)`
          : String(value),
      )
      .join("<br/>");
    const schemaName = choiceSet.schemaName ? `<br/>\`${choiceSet.schemaName}\`` : "";
    lines.push(`| **${choiceSet.name}**<br/>\`${choiceSet.id}\`${schemaName} | ${values} |`);
  }
  lines.push(
    "",
    "## Data flows",
    "",
    "| Flow | From → To | Schemas | Operation | Classification | Used by stages |",
    "|---|---|---|---|---|---|",
  );
  for (const flow of result.flows) {
    const used = flow.usedByStages && flow.usedByStages.length ? flow.usedByStages : flow.stage ? [flow.stage] : [];
    lines.push(
      `| **${flow.name}**<br/>\`${flow.id}\` | \`${flow.from}\` → \`${flow.to}\` | ${(flow.schemas ?? []).map((x: string) => `\`${x}\``).join("<br/>")} | ${flow.operation ?? ""} | ${flow.classification ?? ""} | ${used.map((x: string) => `\`${x}\``).join("<br/>") || "Supporting flow"} |`,
    );
  }
  return lines.join("\n") + "\n";
}

export function uiTraceability(document: Dict): Dict {
  const semantic = document.semanticModel;
  return {
    model: semantic.id,
    prototypes: semantic.prototypes ?? [],
    screens: semantic.uiScreens ?? [],
    storyboards: semantic.storyboards ?? [],
  };
}

export function uiTraceabilityMarkdown(result: Dict): string {
  const lines = ["# User-interface and storyboard traceability", ""];
  for (const prototype of result.prototypes) {
    lines.push(
      `## ${prototype.name}`,
      "",
      `- **Prototype ID:** \`${prototype.id}\``,
      `- **URI:** \`${prototype.uri ?? ""}\``,
      `- **Status:** ${prototype.status ?? ""}`,
      "",
    );
  }
  lines.push(
    "## Screens",
    "",
    "| Screen | Route / selector | Technology component | Actors | Actions | Data bindings |",
    "|---|---|---|---|---|---|",
  );
  for (const screen of result.screens) {
    const actions =
      (screen.actions ?? []).map((a: Dict) => `\`${a.id}\`: ${a.label ?? ""}`).join("<br/>") || "None";
    const bindings = (screen.dataBindings ?? [])
      .map((b: Dict) => `\`${b.schema}.${b.field}\` (${b.direction})`)
      .join("<br/>");
    lines.push(
      `| **${screen.name}**<br/>\`${screen.id}\` | \`${screen.route ?? ""}\`<br/>\`${screen.selector ?? ""}\` | \`${screen.component ?? ""}\` | ${(screen.actors ?? []).map((x: string) => `\`${x}\``).join("<br/>")} | ${actions} | ${bindings} |`,
    );
    if (truthy(screen.states)) {
      const stateSummary = screen.states.map((state: Dict) => `\`${state.id}\`: ${state.kind ?? ""}`).join("<br/>");
      lines.push(`|  | **States** |  |  | ${stateSummary} |  |`);
    }
  }
  lines.push("", "## Storyboards", "");
  for (const board of result.storyboards) {
    lines.push(
      `### ${board.name} (\`${board.id}\`)`,
      "",
      `- **Scenario:** \`${board.scenario}\``,
      `- **Prototype:** \`${board.prototype}\``,
      "",
      "| # | Stage | Screen | Action | Expected outcome |",
      "|---:|---|---|---|---|",
    );
    for (const frame of [...(board.frames ?? [])].sort((a: Dict, b: Dict) => a.sequence - b.sequence)) {
      let action = frame.action ?? "observe";
      if (frame.state) {
        action += ` / state \`${frame.state}\``;
      }
      lines.push(
        `| ${frame.sequence} | \`${frame.stage}\` | \`${frame.screen}\` | \`${action}\` | ${frame.expectedOutcome ?? ""} |`,
      );
    }
    lines.push("");
  }
  return lines.join("\n") + "\n";
}

export function reviewReadiness(document: Dict): Dict {
  const semantic = document.semanticModel;
  const stakeholderNames: Record<string, string> = {};
  for (const item of semantic.stakeholders ?? []) {
    stakeholderNames[item.id] = item.name ?? item.id;
  }
  const unresolvedAssumptions = (semantic.assumptions ?? []).filter((item: Dict) =>
    ["unverified", "to-validate"].includes(item.status),
  );
  const activeRisks = (semantic.risks ?? []).filter((item: Dict) => ["open", "mitigating"].includes(item.status));
  const pendingDecisions = (semantic.decisions ?? []).filter((item: Dict) =>
    ["proposed", "conditional"].includes(item.status),
  );
  const unprovenFitness = (semantic.fitnessChecks ?? []).filter(
    (item: Dict) => !["passing", "not-applicable"].includes(item.status),
  );
  const provisionalContracts = (semantic.contracts ?? []).filter((item: Dict) =>
    ["provisional", "agreed"].includes(item.status),
  );
  const evidenceGaps = (semantic.references ?? []).filter((item: Dict) => (item.status ?? "planned") !== "verified");
  const concernRows: Dict[] = [];
  for (const concern of semantic.concerns ?? []) {
    concernRows.push({
      ...concern,
      stakeholders: (semantic.stakeholders ?? [])
        .filter((stakeholder: Dict) => (stakeholder.concerns ?? []).includes(concern.id))
        .map((stakeholder: Dict) => stakeholderNames[stakeholder.id] ?? stakeholder.id),
    });
  }
  return {
    model: semantic.id,
    name: semantic.name,
    provenance: semantic.provenance ?? {},
    openQuestions: semantic.planningIntent?.openQuestions ?? [],
    unresolvedAssumptions,
    activeRisks,
    pendingDecisions,
    unprovenFitness,
    provisionalContracts,
    evidenceGaps,
    concerns: concernRows,
    stakeholders: semantic.stakeholders ?? [],
    summary: {
      openQuestions: (semantic.planningIntent?.openQuestions ?? []).length,
      unresolvedAssumptions: unresolvedAssumptions.length,
      activeRisks: activeRisks.length,
      pendingDecisions: pendingDecisions.length,
      unprovenFitness: unprovenFitness.length,
      provisionalContracts: provisionalContracts.length,
      evidenceGaps: evidenceGaps.length,
    },
  };
}

export function reviewReadinessMarkdown(result: Dict): string {
  const provenance = result.provenance ?? {};
  const lines = [
    `# Planning review dashboard: ${result.name}`,
    "",
    "Start with unresolved facts and risks. Diagrams explain the proposed response; they do not close these findings.",
    "",
    `- **Review status:** ${provenance.reviewStatus ?? "unknown"}`,
    `- **Human owner:** \`${provenance.humanOwner ?? "unknown"}\``,
    `- **Authorship:** ${provenance.authorship ?? "unknown"}`,
    "",
    "## Review blockers and gaps",
    "",
    "| Area | Count |",
    "|---|---:|",
  ];
  const labels: [string, string][] = [
    ["openQuestions", "Open questions"],
    ["unresolvedAssumptions", "Unresolved assumptions"],
    ["activeRisks", "Open or mitigating risks"],
    ["pendingDecisions", "Proposed or conditional decisions"],
    ["unprovenFitness", "Fitness checks without passing evidence"],
    ["provisionalContracts", "Contracts not implemented or verified"],
    ["evidenceGaps", "References not independently verified"],
  ];
  for (const [key, label] of labels) {
    lines.push(`| ${label} | ${result.summary[key]} |`);
  }
  lines.push("", "### Open questions", "");
  const openQuestions = result.openQuestions.map((item: string) => `- ${item}`);
  lines.push(...(openQuestions.length ? openQuestions : ["- None"]));
  lines.push("", "### Assumptions", "");
  const assumptions = result.unresolvedAssumptions.map(
    (item: Dict) =>
      `- **${item.id} · ${item.status}**: ${item.statement} ` +
      `(owner: \`${item.owner ?? "unassigned"}\`; fallback: ${item.fallback ?? "none"})`,
  );
  lines.push(...(assumptions.length ? assumptions : ["- None"]));
  lines.push(
    "",
    "### Risks",
    "",
    "| Risk | Likelihood | Impact | Owner | Response | Verification |",
    "|---|---|---|---|---|---|",
  );
  for (const item of result.activeRisks) {
    const verification = (item.verification ?? []).map((reference: string) => `\`${reference}\``).join("<br/>") || "None";
    lines.push(
      `| **${item.name}**<br/>\`${item.id}\` | ${item.likelihood} | ${item.impact} | \`${item.owner}\` | ${item.response} | ${verification} |`,
    );
  }
  if (!result.activeRisks.length) {
    lines.push("| None |  |  |  |  |  |");
  }
  lines.push("", "### Architecture fitness", "", "| Check | Status | Threshold | Owner |", "|---|---|---|---|");
  for (const item of result.unprovenFitness) {
    lines.push(`| **${item.name}**<br/>\`${item.id}\` | ${item.status} | ${item.threshold} | \`${item.owner}\` |`);
  }
  if (!result.unprovenFitness.length) {
    lines.push("| All declared checks have passing evidence |  |  |  |");
  }
  lines.push(
    "",
    "## Stakeholder concern coverage",
    "",
    "| Concern | Priority | Stakeholders | Planning response |",
    "|---|---|---|---|",
  );
  for (const concern of result.concerns) {
    const response = concern.addressedBy ?? {};
    const references = Object.values(response).flat() as string[];
    lines.push(
      `| **${concern.name}**<br/>\`${concern.id}\` | ${concern.priority} | ${(concern.stakeholders ?? []).join("<br/>")} | ${references.map((reference) => `\`${reference}\``).join("<br/>")} |`,
    );
  }
  lines.push("", "## Evidence still to verify", "");
  const evidence = result.evidenceGaps.map((item: Dict) => `- \`${item.id}\` (${item.type}): ${item.uri}`);
  lines.push(...(evidence.length ? evidence : ["- None"]));
  return lines.join("\n") + "\n";
}

export function verificationPlan(document: Dict): Dict {
  const semantic = document.semanticModel;
  const requirements: Record<string, Dict> = {};
  for (const item of semantic.requirements ?? []) {
    requirements[item.id] = item;
  }
  const criteria: Record<string, Dict> = {};
  for (const requirement of semantic.requirements ?? []) {
    for (const item of requirement.acceptanceCriteria ?? []) {
      if (criterionId(item)) {
        criteria[criterionId(item)!] = { requirement: requirement.id, statement: criterionStatement(item) };
      }
    }
  }
  const tests: Dict[] = [];
  for (const test of semantic.testCases ?? []) {
    tests.push({
      ...test,
      requirementNames: (test.requirements ?? [])
        .filter((item: string) => item in requirements)
        .map((item: string) => requirements[item].statement),
      criterionDetails: (test.acceptanceCriteria ?? [])
        .filter((item: string) => item in criteria)
        .map((item: string) => criteria[item]),
    });
  }
  const covered = new Set<string>();
  for (const test of tests) {
    for (const item of test.acceptanceCriteria ?? []) covered.add(item);
  }
  const criteriaKeys = new Set(Object.keys(criteria));
  return {
    model: semantic.id,
    tests,
    acceptanceCriteria: criteria,
    coverage: {
      total: Object.keys(criteria).length,
      covered: intersect(covered, criteriaKeys).size,
      uncovered: [...criteriaKeys].filter((item) => !covered.has(item)).sort(),
    },
  };
}

export function verificationPlanMarkdown(result: Dict): string {
  const coverage = result.coverage;
  const lines = [
    "# Verification plan",
    "",
    `- **Acceptance criteria covered:** ${coverage.covered} / ${coverage.total}`,
    `- **Uncovered criteria:** ${coverage.uncovered.map((item: string) => `\`${item}\``).join(", ") || "None"}`,
    "",
  ];
  for (const test of result.tests) {
    lines.push(
      `## ${test.name} (\`${test.id}\`)`,
      "",
      `- **Type:** ${test.type}`,
      `- **Requirements:** ${(test.requirements ?? []).map((item: string) => `\`${item}\``).join(", ") || "None"}`,
      `- **Acceptance criteria:** ${(test.acceptanceCriteria ?? []).map((item: string) => `\`${item}\``).join(", ") || "None"}`,
      `- **Quality scenarios:** ${(test.qualityScenarios ?? []).map((item: string) => `\`${item}\``).join(", ") || "None"}`,
      `- **Risks:** ${(test.risks ?? []).map((item: string) => `\`${item}\``).join(", ") || "None"}`,
      "",
    );
    if (truthy(test.setup)) {
      lines.push("**Setup**", "", ...test.setup.map((item: string) => `- ${item}`), "");
    }
    if (truthy(test.steps)) {
      lines.push("| # | Instruction | Screen/action/state | Expected |", "|---:|---|---|---|");
      test.steps.forEach((step: Dict, idx: number) => {
        const refs = ["screen", "action", "state"]
          .filter((field) => step[field])
          .map((field) => `\`${step[field]}\``)
          .join(" / ");
        lines.push(`| ${idx + 1} | ${step.instruction ?? ""} | ${refs} | ${step.expected ?? ""} |`);
      });
      lines.push("");
    }
    lines.push("**Expected results**", "", ...(test.expectedResults ?? []).map((item: string) => `- ${item}`), "");
  }
  return lines.join("\n");
}

export function usabilityPlan(document: Dict): Dict {
  const semantic = document.semanticModel;
  const boards: Record<string, Dict> = {};
  for (const item of semantic.storyboards ?? []) {
    boards[item.id] = item;
  }
  const screens: Record<string, Dict> = {};
  for (const item of semantic.uiScreens ?? []) {
    screens[item.id] = item;
  }
  const tests: Dict[] = [];
  for (const test of semantic.testCases ?? []) {
    if (test.type !== "usability") continue;
    const board = boards[test.storyboard] ?? {};
    tests.push({
      ...test,
      storyboardFrames: (board.frames ?? []).map((frame: Dict) => ({
        ...frame,
        screenName: screens[frame.screen]?.name ?? frame.screen,
      })),
    });
  }
  return { model: semantic.id, tests };
}

export function usabilityPlanMarkdown(result: Dict): string {
  const lines = [
    "# Prototype usability test plan",
    "",
    "Run these as task-based sessions. Do not explain the interface; observe where the participant hesitates, backtracks, misinterprets status, or cannot recover.",
    "",
  ];
  for (const test of result.tests) {
    lines.push(
      `## ${test.name} (\`${test.id}\`)`,
      "",
      `- **Participant:** \`${test.actor ?? "unspecified"}\``,
      `- **Starting context:** ${test.startingContext ?? ""}`,
      `- **Task:** ${test.task ?? ""}`,
      `- **Prototype storyboard:** \`${test.storyboard ?? ""}\``,
      "",
      "### Expected journey",
      "",
      "| # | Screen | Action/state | Observable outcome |",
      "|---:|---|---|---|",
    );
    for (const frame of test.storyboardFrames ?? []) {
      const action = frame.action || frame.state || "Observe";
      lines.push(
        `| ${frame.sequence} | ${frame.screenName}<br/>\`${frame.screen}\` | \`${action}\` | ${frame.expectedOutcome} |`,
      );
    }
    lines.push("", "### Observe", "");
    const observations = (test.observations ?? []).map((item: string) => `- ${item}`);
    lines.push(...(observations.length ? observations : ["- Completion, errors, hesitation, confidence, and recovery behavior."]));
    lines.push("", "### Success evidence", "");
    lines.push(...(test.expectedResults ?? []).map((item: string) => `- ${item}`));
    lines.push("");
  }
  return lines.join("\n");
}

export function usefulnessAssessment(document: Dict): Dict {
  const semantic = document.semanticModel;
  const index = indexModel(semantic);
  const { stages } = stageIndex(semantic);
  const actions = actionIndex(semantic);
  const states = stateIndex(semantic);
  const actors = new Set<string>(
    Object.entries(index.components)
      .filter(([, item]) => (item as Dict).type === "actor")
      .map(([itemId]) => itemId),
  );
  const scenarios = index.scenarios;
  const storyboards = index.storyboards;
  const usabilityTests = (semantic.testCases ?? []).filter((item: Dict) => item.type === "usability");
  const testsByStoryboard: Record<string, Dict[]> = {};
  for (const test of usabilityTests) {
    if (test.storyboard) {
      (testsByStoryboard[test.storyboard] ??= []).push(test);
    }
  }

  const check = (label: string, passed: any, evidence: string, gap: string): Dict => ({
    label,
    passed: Boolean(passed),
    evidence: passed ? evidence : "",
    gap: passed ? "" : gap,
  });

  const criterion = (cid: string, name: string, audience: string, checks: Dict[]): Dict => {
    const passed = checks.filter((item) => item.passed).length;
    return {
      id: cid,
      name,
      audience,
      score: pyRound((10 * passed) / checks.length, 1),
      checks,
      gaps: checks.filter((item) => !item.passed).map((item) => item.gap),
    };
  };

  const intent = semantic.planningIntent ?? {};
  const provenance = semantic.provenance ?? {};
  const intentChecks = [
    check(
      "Problem and objectives",
      truthy(intent.problemStatement) && truthy(intent.designObjectives),
      "Problem statement and design objectives are explicit.",
      "Add a problem statement and design objectives.",
    ),
    check(
      "Scope boundaries",
      truthy(intent.inScope) && "outOfScope" in intent,
      "In-scope and out-of-scope boundaries are declared.",
      "Declare both in-scope and out-of-scope boundaries.",
    ),
    check(
      "Uncertainty",
      "openQuestions" in intent && truthy(intent.constraints),
      "Open questions and constraints remain visible.",
      "Declare open questions and material constraints, including an explicit empty question list if resolved.",
    ),
    check(
      "Success measures",
      truthy(intent.successMeasures),
      "Success measures define review outcomes.",
      "Add observable success measures.",
    ),
    check(
      "Human ownership",
      actors.has(provenance.humanOwner) && truthy(provenance.reviewStatus),
      "A human owner and review status are recorded.",
      "Assign a human owner and review status.",
    ),
  ];

  const concerns = semantic.concerns ?? [];
  const stakeholders = semantic.stakeholders ?? [];
  const stakeholderChecks = [
    check("Stakeholder inventory", truthy(stakeholders), `${stakeholders.length} stakeholders are declared.`, "Add stakeholders with review responsibilities."),
    check("Concern inventory", truthy(concerns), `${concerns.length} concerns are declared.`, "Add prioritized stakeholder concerns."),
    check(
      "Concern ownership",
      stakeholders.every((item: Dict) => truthy(item.concerns)),
      "Every stakeholder has named concerns.",
      "Assign at least one concern to every stakeholder.",
    ),
    check(
      "Planning responses",
      concerns.every((item: Dict) => Object.values(item.addressedBy ?? {}).some((values: any) => truthy(values))),
      "Every concern traces to a planning response.",
      "Trace every concern to requirements, risks, decisions, quality scenarios, or views.",
    ),
    check(
      "View audiences",
      (semantic.views ?? []).every((item: Dict) => truthy(item.audiences) && truthy(item.concerns)),
      "Every curated view names its audience and concerns.",
      "Add audiences and concerns to every curated view.",
    ),
  ];

  const stageRecords: Dict[] = [];
  for (const scenario of Object.values(scenarios)) {
    for (const stage of (scenario as Dict).stages ?? []) stageRecords.push(stage);
  }
  const realizationCounts: Record<string, number> = {};
  for (const realization of semantic.realizations ?? []) {
    realizationCounts[realization.stage] = (realizationCounts[realization.stage] ?? 0) + 1;
  }
  const raciComplete = stageRecords.every(
    (stage) =>
      truthy(stage.responsible) &&
      actors.has(stage.accountable) &&
      "consulted" in stage &&
      "informed" in stage &&
      subsetOf([...(stage.responsible ?? []), ...(stage.consulted ?? []), ...(stage.informed ?? [])], actors),
  );
  const accountableConflicts: string[] = [];
  for (const stage of stageRecords) {
    const accountable = stage.accountable;
    if (new Set([...(stage.consulted ?? []), ...(stage.informed ?? [])]).has(accountable)) {
      accountableConflicts.push(stage.id);
    }
  }
  const accountabilityChecks = [
    check(
      "Explicit RACI",
      truthy(stageRecords) && raciComplete,
      `All ${stageRecords.length} stages have actor-only RACI assignments.`,
      "Complete actor-only responsible, accountable, consulted, and informed assignments for every stage.",
    ),
    check(
      "Single accountability",
      accountableConflicts.length === 0,
      "Accountable actors are not also consulted or informed for the same outcome.",
      `Remove conflicting accountable assignments from: ${accountableConflicts.join(", ")}.`,
    ),
    check(
      "Direct requirements",
      stageRecords.every((stage) => truthy(stage.requirements)),
      "Every stage traces directly to requirements.",
      "Add direct requirement traces to every stage.",
    ),
    check(
      "One realization per stage",
      stageRecords.every((stage) => (realizationCounts[stage.id] ?? 0) === 1),
      "Every stage has exactly one reasoned realization.",
      "Add exactly one realization for every scenario stage.",
    ),
    check(
      "Human versus execution",
      stageRecords.every((stage) => actors.has(stage.accountable) && truthy(stage.performedBy)),
      "Human accountability remains separate from execution components.",
      "Separate accountable actors from performedBy execution components.",
    ),
  ];

  const storyboardScenarios = new Set<string>(Object.values(storyboards).map((item) => (item as Dict).scenario));
  const exceptionKinds = new Set(["validation-error", "permission-denied", "external-error", "recovery"]);
  const modeledExceptionKinds = intersect(
    new Set<string>(Object.values(states).map((item) => (item as Dict).kind)),
    exceptionKinds,
  );
  const scenariosWithException = new Set<string>();
  for (const board of Object.values(storyboards)) {
    if (((board as Dict).frames ?? []).some((frame: Dict) => exceptionKinds.has(states[frame.state]?.kind))) {
      scenariosWithException.add((board as Dict).scenario);
    }
  }
  const unreachableStates: string[] = [];
  for (const stateModel of semantic.stateModels ?? []) {
    const initial = stateModel.initialState;
    const referenced = new Set<any>([initial]);
    for (const transition of stateModel.transitions ?? []) {
      referenced.add(transition.from);
      referenced.add(transition.to);
      referenced.add(transition.failureState);
    }
    for (const item of stateModel.states ?? []) {
      if (!referenced.has(item.id)) unreachableStates.push(item.id);
    }
  }
  const failureChecks = [
    check(
      "Scenario storyboards",
      subsetOf(Object.keys(scenarios), storyboardScenarios),
      "Every scenario has at least one storyboard.",
      "Add a storyboard for every scenario.",
    ),
    check(
      "Exception breadth",
      modeledExceptionKinds.size >= 3,
      `Modeled exception kinds: ${[...modeledExceptionKinds].sort().join(", ") || "none"}.`,
      "Model at least three of validation, permission, external failure, and recovery states.",
    ),
    check(
      "Scenario exception coverage",
      subsetOf(Object.keys(scenarios), scenariosWithException),
      "Every scenario storyboard includes an exception or recovery state.",
      "Add a meaningful exception or recovery frame to every scenario.",
    ),
    check(
      "Lifecycle reachability",
      unreachableStates.length === 0,
      "Every declared lifecycle state participates in an initial or transition path.",
      `Complete or remove unreachable lifecycle states: ${unreachableStates.join(", ")}.`,
    ),
    check(
      "Recovery verification",
      (semantic.testCases ?? []).some((item: Dict) => item.type === "recovery"),
      "At least one explicit recovery test protects failure handling.",
      "Add an explicit recovery test for uncertain or failed operations.",
    ),
  ];

  const externalComponents = new Set<string>(
    Object.entries(index.components)
      .filter(([, item]) => (item as Dict).type === "externalSystem")
      .map(([itemId]) => itemId),
  );
  const externalFlows = (semantic.dataFlows ?? []).filter(
    (item: Dict) => externalComponents.has(item.from) || externalComponents.has(item.to),
  );
  const contractedFlows = new Set<string>(
    (semantic.contracts ?? []).flatMap((contract: Dict) => contract.dataFlows ?? []),
  );
  const consequentialTerms = [
    "approve",
    "authorize",
    "decide",
    "moderate",
    "confirm",
    "record",
    "release",
    "reserve",
    "reopen",
    "sign",
    "submit",
  ];
  const unsafeActions = Object.entries(actions)
    .filter(
      ([, action]) =>
        (index.components[(action as Dict).invokes] ?? {}).type === "table" &&
        consequentialTerms.some((term) => String((action as Dict).label ?? "").toLowerCase().includes(term)),
    )
    .map(([actionId]) => actionId);
  const logicComponents = (semantic.components ?? []).filter((item: Dict) => truthy(item.logic));
  const probabilisticLogic = logicComponents.filter((item: Dict) =>
    ["probabilistic", "hybrid"].includes(item.logic.determinism),
  );
  const logicViews = (semantic.views ?? []).filter((item: Dict) => item.type === "logicDeterminism");
  const dataSecurityChecks = [
    check(
      "Data movement",
      truthy(semantic.dataSchemas) && truthy(semantic.dataFlows),
      `${(semantic.dataSchemas ?? []).length} schemas and ${(semantic.dataFlows ?? []).length} flows are explicit.`,
      "Model data schemas and movements.",
    ),
    check(
      "Authorization",
      truthy(semantic.accessRules) && (semantic.accessRules ?? []).every((item: Dict) => truthy(item.testCases)),
      "Access rules have enforcement and abuse tests.",
      "Add access rules with verification tests.",
    ),
    check(
      "Security boundaries",
      truthy(semantic.boundaries) && (externalFlows.length === 0 || truthy(semantic.crossings)),
      "Trust boundaries and external crossings are explicit.",
      "Model trust boundaries and external crossings.",
    ),
    check(
      "External contracts",
      externalFlows.every((item: Dict) => contractedFlows.has(item.id)),
      "Every external flow is covered by a contract.",
      "Add contracts for every external data flow.",
    ),
    check(
      "Guarded consequential writes",
      unsafeActions.length === 0,
      "Consequential UI commands do not write tables directly.",
      `Route consequential actions through guarded operations: ${unsafeActions.join(", ")}.`,
    ),
    check(
      "AI determinism governance",
      probabilisticLogic.length === 0 ||
        (logicViews.length === 1 &&
          probabilisticLogic.every((item: Dict) => truthy(item.logic.evaluationRefs) && truthy(item.logic.guardComponents))),
      "Probabilistic logic has explicit prompt/model identity, evaluation, deterministic guards, and a dedicated RACI-linked view.",
      "Declare and visualize probabilistic logic, evaluations, deterministic guards, prohibited uses, and RACI stage ownership.",
    ),
  ];

  const requirements = semantic.requirements ?? [];
  const criterionIds = new Set<string>(
    requirements.flatMap((requirement: Dict) =>
      (requirement.acceptanceCriteria ?? []).map((item: Dict) => criterionId(item)).filter((x: any) => x),
    ),
  );
  const coveredCriteria = new Set<string>(
    (semantic.testCases ?? []).flatMap((test: Dict) => test.acceptanceCriteria ?? []),
  );
  const viewTypes = new Set<string>((semantic.views ?? []).map((item: Dict) => item.type));
  const crossCuttingRequirementRefs = new Set<string>(
    [semantic.qualityScenarios ?? [], semantic.testCases ?? [], semantic.decisions ?? []].flatMap((collection) =>
      collection.flatMap((item: Dict) => item.requirements ?? []),
    ),
  );
  const untracedRequirements = requirements
    .filter(
      (item: Dict) =>
        !truthy(item.capabilities) || (!truthy(item.scenarios) && !crossCuttingRequirementRefs.has(item.id)),
    )
    .map((item: Dict) => item.id);
  const traceabilityChecks = [
    check(
      "Requirement lineage",
      untracedRequirements.length === 0,
      "Scenario requirements trace to scenarios; cross-cutting requirements trace to quality, decision, and verification records.",
      `Add scenario or cross-cutting quality/decision/test traces for: ${untracedRequirements.join(", ")}.`,
    ),
    check(
      "Acceptance coverage",
      subsetOf(criterionIds, coveredCriteria),
      `All ${criterionIds.size} structured acceptance criteria have tests.`,
      "Add tests for every structured acceptance criterion.",
    ),
    check(
      "Core viewpoints",
      subsetOf(["planTraceability", "solutionOverview", "capabilityResponsibility", "scenarioStoryboard"], viewTypes),
      "Plan, overview, RACI, and storyboard views are present.",
      "Add the core plan, overview, RACI, and storyboard views.",
    ),
    check(
      "Data and security viewpoints",
      (viewTypes.has("dataFlow") || viewTypes.has("dataverseErd")) && viewTypes.has("securityBoundary"),
      "Data and security views support focused review.",
      "Add focused data and security views.",
    ),
    check(
      "Technology rationale",
      (semantic.components ?? []).filter((item: Dict) => truthy(item.technology)).every((item: Dict) => truthy(item.purpose)),
      "Every technology-bearing component states its purpose.",
      "Add purpose and decision/realization traces for every technology component.",
    ),
  ];

  const prototypes = semantic.prototypes ?? [];
  const screens = semantic.uiScreens ?? [];
  const allActions = screens.flatMap((screen: Dict) => screen.actions ?? []);
  const allStates = screens.flatMap((screen: Dict) => screen.states ?? []);
  const externalExperience = (semantic.components ?? []).some((item: Dict) =>
    ["powerPagesSpaSite", "powerPagesSpaClient"].includes(item.type),
  );
  const uiTextParts: string[] = [];
  for (const screen of screens) {
    const values = [
      screen.name ?? "",
      screen.purpose ?? "",
      ...(screen.states ?? []).map((state: Dict) => `${state.name ?? ""} ${state.description ?? ""}`),
    ];
    for (const value of values) uiTextParts.push(String(value).toLowerCase());
  }
  const uiText = uiTextParts.join(" ");
  const authAndOwnerScope =
    !externalExperience ||
    (["session", "reauth", "sign in", "authenticated"].some((term) => uiText.includes(term)) &&
      ["my ", "owned", "owner-scoped", "organisation scope", "account scope"].some((term) => uiText.includes(term)));
  const prototypeChecks = [
    check(
      "Navigable prototype",
      truthy(prototypes) && truthy(screens),
      `${prototypes.length} prototype(s) model ${screens.length} screens.`,
      "Add a navigable prototype and modeled screens.",
    ),
    check(
      "Stable UI identities",
      screens.every((item: Dict) => truthy(item.selector)) && [...allActions, ...allStates].every((item: Dict) => truthy(item.id)),
      "Screens, actions, and states have stable identities.",
      "Give every screen, action, and state a stable ID and selector.",
    ),
    check(
      "Stateful review",
      screens.every((item: Dict) => truthy(item.states)),
      "Every screen declares reviewable states.",
      "Model at least one meaningful state for every screen.",
    ),
    check(
      "Storyboard bindings",
      Object.values(storyboards).every((board) =>
        ((board as Dict).frames ?? []).every((frame: Dict) => frame.screen && (frame.action || frame.state)),
      ),
      "Every storyboard frame binds to an observable action or state.",
      "Bind every storyboard frame to an action or state.",
    ),
    check(
      "External session and ownership",
      authAndOwnerScope,
      "External journeys include session recovery and owner-scoped records.",
      "Add authentication/session recovery and an owner-scoped records journey for external users.",
    ),
  ];

  const boardsWithTests = new Set(Object.keys(testsByStoryboard));
  const actorAlignment = usabilityTests.every(
    (test: Dict) => test.actor === (storyboards[test.storyboard] ?? {}).actor,
  );
  let facilitatorValid = true;
  for (const test of usabilityTests) {
    if (!String(test.actor ?? "").toLowerCase().includes("facilitator")) continue;
    const setupText = (test.setup ?? []).join(" ").toLowerCase();
    if (
      !["separate", "distinct", "isolated"].some((term) => setupText.includes(term)) ||
      !["session", "context", "subject"].some((term) => setupText.includes(term))
    ) {
      facilitatorValid = false;
    }
  }
  const usabilityChecks = [
    check(
      "Storyboard study coverage",
      subsetOf(Object.keys(storyboards), boardsWithTests),
      "Every storyboard has a usability study.",
      "Add a task-based usability study for every storyboard.",
    ),
    check("Participant alignment", actorAlignment, "Each study participant matches its storyboard actor.", "Align each usability participant with the storyboard actor."),
    check(
      "Task context",
      usabilityTests.every((item: Dict) => truthy(item.startingContext) && truthy(item.task)),
      "Every study defines context and a task rather than click instructions alone.",
      "Add starting context and a participant task to every usability study.",
    ),
    check(
      "Observable evidence",
      usabilityTests.every((item: Dict) => truthy(item.expectedResults) && truthy(item.observations)),
      "Every study defines success evidence and observations.",
      "Add expected results and observations to every usability study.",
    ),
    check("Multi-persona validity", facilitatorValid, "Facilitated handoff studies require separate sessions or subjects.", "Use separate sessions/subjects for facilitated multi-persona studies."),
  ];

  const qualityScenarios = semantic.qualityScenarios ?? [];
  const fitnessChecks = semantic.fitnessChecks ?? [];
  const qualityWithFitness = new Set<string>(fitnessChecks.map((item: Dict) => item.qualityScenario));
  const risks = semantic.risks ?? [];
  const verifiedReferences = new Set<string>(
    (semantic.references ?? []).filter((item: Dict) => item.status === "verified").map((item: Dict) => item.id),
  );
  const unsupportedPassing = fitnessChecks
    .filter(
      (item: Dict) =>
        item.status === "passing" && intersect(new Set<string>(item.evidence ?? []), verifiedReferences).size === 0,
    )
    .map((item: Dict) => item.id);
  const testTypes = new Set<string>((semantic.testCases ?? []).map((item: Dict) => item.type));
  const verificationChecks = [
    check("Quality scenarios", truthy(qualityScenarios), `${qualityScenarios.length} measurable quality scenarios are declared.`, "Add measurable quality scenarios."),
    check(
      "Fitness coverage",
      qualityScenarios.every((item: Dict) => qualityWithFitness.has(item.id)),
      "Every quality scenario has a fitness check.",
      "Add a fitness check for every quality scenario.",
    ),
    check("Risk verification", risks.every((item: Dict) => truthy(item.verification)), "Every risk names verification.", "Add verification to every risk."),
    check(
      "Verification breadth",
      intersect(testTypes, new Set(["acceptance", "security", "contract", "recovery", "usability"])).size >= 4,
      `Test types include: ${[...testTypes].sort().join(", ")}.`,
      "Cover acceptance, security, contract/recovery, and usability behavior.",
    ),
    check(
      "Evidence honesty",
      unsupportedPassing.length === 0,
      "No fitness check claims passing without verified evidence.",
      `Attach verified evidence or correct status for: ${unsupportedPassing.join(", ")}.`,
    ),
  ];

  const artifacts = semantic.implementationArtifacts ?? [];
  const workItems = semantic.workItems ?? [];
  const coveredArtifacts = new Set<string>(workItems.flatMap((work: Dict) => work.artifacts ?? []));
  const { ordered: artifactOrder, cyclic: artifactCycles } = dependencyOrder(artifacts);
  const { ordered: workOrder, cyclic: workCycles } = dependencyOrder(workItems);
  const unresolvedAssumptions = (semantic.assumptions ?? []).filter((item: Dict) =>
    ["unverified", "to-validate"].includes(item.status),
  );
  const implementationChecks = [
    check(
      "Implementation inventory",
      truthy(artifacts) && truthy(workItems),
      `${artifacts.length} artifacts and ${workItems.length} work items are declared.`,
      "Add implementation artifacts and ordered work items.",
    ),
    check(
      "Artifact coverage",
      subsetOf(new Set<string>(artifacts.map((item: Dict) => item.id)), coveredArtifacts),
      "Every implementation artifact is assigned to work.",
      "Assign every implementation artifact to a work item.",
    ),
    check(
      "Dependency order",
      artifactCycles.length === 0 &&
        workCycles.length === 0 &&
        artifactOrder.length === artifacts.length &&
        workOrder.length === workItems.length,
      "Artifact and work dependencies are acyclic.",
      "Resolve implementation dependency cycles.",
    ),
    check(
      "Build and exit tests",
      artifacts.every((item: Dict) => truthy(item.testCases)) &&
        workItems.every((item: Dict) => truthy(item.acceptanceTests) && truthy(item.exitCriteria)),
      "Artifacts and work items name tests and exit criteria.",
      "Add test and exit criteria to every artifact and work item.",
    ),
    check(
      "Stop conditions",
      unresolvedAssumptions.every((item: Dict) => truthy(item.owner) && truthy(item.validation) && truthy(item.fallback)),
      "Every unresolved assumption has owner, validation, and fallback.",
      "Give every unresolved assumption an owner, validation method, and fallback.",
    ),
  ];

  const criteria = [
    criterion("intent", "Intent and scope", "both", intentChecks),
    criterion("stakeholders", "Stakeholders and concerns", "human", stakeholderChecks),
    criterion("accountability", "Scenario accountability", "both", accountabilityChecks),
    criterion("failure", "Failure and recovery", "both", failureChecks),
    criterion("data-security", "Data, security, and contracts", "both", dataSecurityChecks),
    criterion("traceability", "Cross-layer traceability", "both", traceabilityChecks),
    criterion("prototype", "Prototype completeness", "human", prototypeChecks),
    criterion("usability", "Usability study quality", "human", usabilityChecks),
    criterion("verification", "Verification and evidence", "both", verificationChecks),
    criterion("implementation", "Coding-agent handoff", "agent", implementationChecks),
  ];
  const humanIds = new Set([
    "intent",
    "stakeholders",
    "accountability",
    "failure",
    "data-security",
    "traceability",
    "prototype",
    "usability",
    "verification",
  ]);
  const agentIds = new Set([
    "intent",
    "accountability",
    "failure",
    "data-security",
    "traceability",
    "verification",
    "implementation",
  ]);

  const audienceScore = (ids: Set<string>): number => {
    const selected = criteria.filter((item) => ids.has(item.id)).map((item) => item.score);
    return selected.length ? pyRound((10 * selected.reduce((a, b) => a + b, 0)) / selected.length, 1) : 0.0;
  };

  const totalScore = pyRound(
    criteria.reduce((a, item) => a + item.score, 0),
    1,
  );
  const lowestScore = criteria.length ? Math.min(...criteria.map((item) => item.score)) : 0;
  let status: string;
  if (totalScore >= 90 && lowestScore >= 8) {
    status = "strong-structural-baseline";
  } else if (totalScore >= 75 && lowestScore >= 5) {
    status = "usable-with-gaps";
  } else {
    status = "insufficient";
  }

  const usabilityQualityIds = new Set<string>(
    qualityScenarios
      .filter(
        (item: Dict) =>
          String(item.attribute ?? "").toLowerCase().includes("usab") ||
          String(item.name ?? "").toLowerCase().includes("usab"),
      )
      .map((item: Dict) => item.id),
  );
  const usabilityFitness = fitnessChecks.filter((item: Dict) => usabilityQualityIds.has(item.qualityScenario));
  const observedUsability =
    usabilityFitness.length > 0 &&
    usabilityFitness.every(
      (item: Dict) =>
        item.status === "passing" && intersect(new Set<string>(item.evidence ?? []), verifiedReferences).size > 0,
    );
  const complexity = {
    actors: actors.size,
    stakeholders: stakeholders.length,
    requirements: requirements.length,
    scenarios: Object.keys(scenarios).length,
    stages: stageRecords.length,
    components: (semantic.components ?? []).length,
    externalSystems: externalComponents.size,
    schemas: (semantic.dataSchemas ?? []).length,
    dataFlows: (semantic.dataFlows ?? []).length,
    contracts: (semantic.contracts ?? []).length,
    storyboards: Object.keys(storyboards).length,
    uiStates: allStates.length,
    risks: risks.length,
    workItems: workItems.length,
  };
  return {
    model: semantic.id,
    name: semantic.name,
    status,
    score: pyFloat(totalScore),
    humanReviewScore: pyFloat(audienceScore(humanIds)),
    codingAgentScore: pyFloat(audienceScore(agentIds)),
    criteria: criteria.map((item) => ({ ...item, score: pyFloat(item.score) })),
    gaps: criteria.flatMap((item) => item.gaps),
    complexity,
    usabilityEvidence: {
      status: observedUsability ? "verified" : "planned-not-observed",
      statement: observedUsability
        ? "Representative usability fitness has verified passing evidence."
        : "The score measures structural reviewability; generated usability studies remain plans until representative evidence is linked and verified.",
    },
  };
}

export function usefulnessAssessmentMarkdown(result: Dict): string {
  const lines = [
    `# Structural usefulness assessment: ${result.name}`,
    "",
    `- **Overall:** ${pyFloat1(result.score)} / 100 · ${result.status}`,
    `- **Human review:** ${pyFloat1(result.humanReviewScore)} / 100`,
    `- **Coding-agent handoff:** ${pyFloat1(result.codingAgentScore)} / 100`,
    `- **Usability evidence:** ${result.usabilityEvidence.status}`,
    "",
    result.usabilityEvidence.statement,
    "",
    "## Criteria",
    "",
    "| Criterion | Audience | Score | Remaining gaps |",
    "|---|---|---:|---|",
  ];
  for (const item of result.criteria) {
    const gaps = item.gaps.join("<br/>") || "None";
    lines.push(`| ${item.name} | ${item.audience} | ${pyFloat1(item.score)} / 10 | ${gaps} |`);
  }
  lines.push("", "## Check evidence", "");
  for (const item of result.criteria) {
    lines.push(`### ${item.name}`, "");
    for (const current of item.checks) {
      const marker = current.passed ? "PASS" : "GAP";
      const detail = current.passed ? current.evidence : current.gap;
      lines.push(`- **${marker} · ${current.label}:** ${detail}`);
    }
    lines.push("");
  }
  lines.push("## Complexity profile", "", "| Dimension | Count |", "|---|---:|");
  for (const [name, value] of Object.entries(result.complexity)) {
    lines.push(`| ${name} | ${value} |`);
  }
  return lines.join("\n") + "\n";
}

export function implementationPlan(document: Dict): Dict {
  const semantic = document.semanticModel;
  const { ordered: artifacts, cyclic: artifactCycles } = dependencyOrder(semantic.implementationArtifacts ?? []);
  const { ordered: workItems, cyclic: workItemCycles } = dependencyOrder(semantic.workItems ?? []);
  return {
    model: semantic.id,
    artifacts,
    workItems,
    contracts: semantic.contracts ?? [],
    accessRules: semantic.accessRules ?? [],
    stateModels: semantic.stateModels ?? [],
    deploymentSettings: semantic.deploymentSettings ?? [],
    dependencyCycles: { artifacts: artifactCycles, workItems: workItemCycles },
  };
}

export function implementationPlanMarkdown(result: Dict): string {
  const lines = [
    "# Coding-agent implementation handoff",
    "",
    "This is an ordered planning handoff, not permission to guess unresolved contracts or irreversible platform settings.",
    "",
    "## Ordered work",
    "",
  ];
  result.workItems.forEach((item: Dict, idx: number) => {
    lines.push(
      `### ${idx + 1}. ${item.name} (\`${item.id}\`)`,
      "",
      item.objective ?? "",
      "",
      `- **Owner:** \`${item.owner}\``,
      `- **Depends on:** ${(item.dependsOn ?? []).map((dependency: string) => `\`${dependency}\``).join(", ") || "None"}`,
      `- **Artifacts:** ${(item.artifacts ?? []).map((artifact: string) => `\`${artifact}\``).join(", ")}`,
      `- **Acceptance tests:** ${(item.acceptanceTests ?? []).map((test: string) => `\`${test}\``).join(", ") || "None"}`,
    );
    if (truthy(item.exitCriteria)) {
      lines.push("- **Exit criteria:** " + item.exitCriteria.join("; "));
    }
    lines.push("");
  });
  lines.push(
    "## Implementation artifacts",
    "",
    "| Artifact | Type | Component | Source root | Dependencies | Build / test |",
    "|---|---|---|---|---|---|",
  );
  for (const item of result.artifacts) {
    const commands = [item.buildCommand, item.testCommand].filter((command) => command).join("<br/>") || "To be established";
    lines.push(
      `| **${item.name}**<br/>\`${item.id}\` | ${item.artifactType} | \`${item.component ?? ""}\` | \`${item.sourceRoot}\` | ${(item.dependsOn ?? []).map((dependency: string) => `\`${dependency}\``).join("<br/>") || "None"} | \`${commands}\` |`,
    );
  }
  lines.push("", "## Contracts", "", "| Contract | Status | Provider | Consumers | Operations |", "|---|---|---|---|---|");
  for (const contract of result.contracts) {
    const operations = (contract.operations ?? [])
      .map((item: Dict) => `\`${item.id}\`: ${item.intent}`)
      .join("<br/>");
    lines.push(
      `| **${contract.name}**<br/>\`${contract.id}\` | ${contract.status} | \`${contract.provider}\` | ${(contract.consumers ?? []).map((item: string) => `\`${item}\``).join("<br/>")} | ${operations} |`,
    );
  }
  lines.push("", "## Access rules", "", "| Rule | Subject | Resource and operations | Scope | Enforcement |", "|---|---|---|---|---|");
  for (const rule of result.accessRules) {
    lines.push(
      `| **${rule.name}**<br/>\`${rule.id}\` | \`${rule.subject}\` | \`${rule.resource}\`<br/>${(rule.operations ?? []).join(", ")} | ${rule.scope} | ${rule.enforcement} |`,
    );
  }
  lines.push("", "## State transitions", "");
  for (const model of result.stateModels) {
    lines.push(
      `### ${model.name} (\`${model.id}\`)`,
      "",
      `- **Schema:** \`${model.schema}\``,
      `- **Initial state:** \`${model.initialState}\``,
      "",
      "| Transition | From | To | Authorized by | Preconditions |",
      "|---|---|---|---|---|",
    );
    for (const transition of model.transitions ?? []) {
      lines.push(
        `| \`${transition.id}\` | \`${transition.from}\` | \`${transition.to}\` | ${(transition.authorizedBy ?? []).map((item: string) => `\`${item}\``).join("<br/>")} | ${(transition.preconditions ?? []).join("<br/>")} |`,
      );
    }
    lines.push("");
  }
  lines.push("## Power Platform deployment settings", "");
  for (const settings of result.deploymentSettings) {
    lines.push(
      `### ${settings.name} (\`${settings.id}\`)`,
      "",
      `- **Solution:** \`${settings.solutionUniqueName}\``,
      `- **Publisher / prefix:** \`${settings.publisherUniqueName}\` / \`${settings.publisherPrefix}\``,
      `- **Versioning:** ${settings.versionStrategy}`,
      `- **Source root:** \`${settings.sourceRoot}\``,
      `- **Pipeline:** \`${settings.pipeline}\``,
      `- **Environments:** ${(settings.environments ?? []).map((item: string) => `\`${item}\``).join(", ")}`,
      `- **Import mode:** ${settings.importMode}`,
      `- **Migration:** ${settings.migrationStrategy ?? "None declared"}`,
      `- **Rollback:** ${settings.rollback}`,
      "",
      "**Environment variables**",
      "",
      "| Schema name | Type | Purpose | Value source |",
      "|---|---|---|---|",
    );
    for (const variable of settings.environmentVariables ?? []) {
      lines.push(`| \`${variable.schemaName}\` | ${variable.type} | ${variable.purpose} | ${variable.valueSource} |`);
    }
    lines.push("", "**Connection references**", "", "| Logical name | Connector | Owner identity |", "|---|---|---|");
    for (const connection of settings.connectionReferences ?? []) {
      lines.push(`| \`${connection.logicalName}\` | \`${connection.connector}\` | \`${connection.ownerIdentity}\` |`);
    }
    lines.push("", "**Quality gates**", "");
    lines.push(...(settings.qualityGates ?? []).map((gate: string) => `- ${gate}`));
    lines.push("");
  }
  return lines.join("\n") + "\n";
}
