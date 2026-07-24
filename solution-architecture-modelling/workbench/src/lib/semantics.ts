// Central visual + semantic mapping shared by the diagram, sidebar, legend and info pane.
// Keeps colour and label decisions in one place so every surface stays consistent.
import type { ViewKind } from "../types";

export interface Category {
  id: string;
  label: string;
  color: string; // base hue used for node accents / legend swatches
  soft: string; // translucent fill for node bodies
}

// Broad semantic categories. Node/record kinds map onto these for colour + grouping.
export const CATEGORIES: Record<string, Category> = {
  person: { id: "person", label: "People & actors", color: "#f2b45e", soft: "rgba(242,180,94,0.14)" },
  experience: { id: "experience", label: "Experiences (UI)", color: "#5fa8ff", soft: "rgba(95,168,255,0.14)" },
  automation: { id: "automation", label: "Automation & logic", color: "#b989f0", soft: "rgba(185,137,240,0.15)" },
  data: { id: "data", label: "Data & storage", color: "#4fd3a5", soft: "rgba(79,211,165,0.14)" },
  integration: { id: "integration", label: "Integration & external", color: "#ef8f6b", soft: "rgba(239,143,107,0.14)" },
  governance: { id: "governance", label: "Intent & governance", color: "#d98fb8", soft: "rgba(217,143,184,0.13)" },
  scenario: { id: "scenario", label: "Scenarios & flow", color: "#67c7d6", soft: "rgba(103,199,214,0.14)" },
  evaluation: { id: "evaluation", label: "Evidence & evaluation", color: "#c7d24f", soft: "rgba(199,210,79,0.14)" },
  security: { id: "security", label: "Security & boundary", color: "#ff6f91", soft: "rgba(255,111,145,0.13)" },
  neutral: { id: "neutral", label: "Other", color: "#8b98a8", soft: "rgba(139,152,168,0.12)" },
};

// Map a record/node kind (component `type` or a projection pseudo-kind) to a category id.
const KIND_TO_CATEGORY: Record<string, string> = {
  // people
  actor: "person",
  persona: "person",
  identity: "person",
  trigger: "scenario",
  // experiences
  powerPagesSpaSite: "experience",
  powerPagesSite: "experience",
  powerPagesSpaClient: "experience",
  powerPagesServerLogicApi: "experience",
  modelDrivenApp: "experience",
  canvasApp: "experience",
  generativePage: "experience",
  pcfControl: "experience",
  form: "experience",
  dataverseView: "experience",
  page: "experience",
  screen: "experience",
  uiScreen: "experience",
  "storyboard frame": "experience",
  // automation / logic
  copilotStudioAgent: "automation",
  copilotStudioWorkflow: "automation",
  agent: "automation",
  workflow: "automation",
  plugin: "automation",
  pluginStep: "automation",
  powerAutomateFlow: "automation",
  azureFunction: "automation",
  logicApp: "automation",
  // data
  dataverse: "data",
  table: "data",
  dataverseTable: "data",
  schema: "data",
  entity: "data",
  message: "data",
  dataStore: "data",
  // integration
  connector: "integration",
  customConnector: "integration",
  externalSystem: "integration",
  system: "integration",
  apiManagement: "integration",
  serviceBus: "integration",
  // governance / intent
  requirement: "governance",
  capability: "governance",
  decision: "governance",
  risk: "governance",
  concern: "governance",
  objective: "governance",
  // scenarios
  scenario: "scenario",
  "scenario stage": "scenario",
  stage: "scenario",
  // evaluation
  evaluation: "evaluation",
  test: "evaluation",
  qualityScenario: "evaluation",
  // security
  boundary: "security",
  crossing: "security",
  accessRule: "security",
  businessUnit: "security",
  team: "security",
  securityRole: "security",
  // scenarios / journey / ui
  journey: "scenario",
  storyboard: "experience",
  prototype: "experience",
  action: "experience",
  state: "experience",
  stakeholder: "person",
  // data / structural
  dataFlow: "data",
  schemaRelationship: "data",
  choiceSet: "data",
  stateModel: "data",
  stateTransition: "data",
  relationship: "neutral",
  solution: "neutral",
};

export function categoryOf(kind: string | undefined): Category {
  if (!kind) return CATEGORIES.neutral;
  const id = KIND_TO_CATEGORY[kind] ?? KIND_TO_CATEGORY[kind.toLowerCase()] ?? "neutral";
  return CATEGORIES[id] ?? CATEGORIES.neutral;
}

export const DETERMINISM_COLOR: Record<string, string> = {
  deterministic: "#4fd3a5",
  probabilistic: "#ff6f91",
  hybrid: "#f2b45e",
};

export function determinismColor(value?: string): string {
  return (value && DETERMINISM_COLOR[value]) || "#8b98a8";
}

export interface ViewMeta {
  label: string;
  short: string;
  group: string;
  blurb: string;
}

// Human labels + grouping for the view switcher. Order within a group is preserved by GROUP_ORDER.
export const VIEW_META: Record<ViewKind, ViewMeta> = {
  solutionContext: { label: "Solution context", short: "Context", group: "Overview", blurb: "People, the solution boundary, and the external systems around it." },
  solutionOverview: { label: "Whole-solution overview", short: "Overview", group: "Overview", blurb: "Principal experiences, supervised automation, data and integration responsibilities." },
  focusedComponentDetail: { label: "Component detail", short: "Detail", group: "Overview", blurb: "A focused hierarchical view of one component and its collaborators." },
  deployment: { label: "Deployment", short: "Deploy", group: "Overview", blurb: "How components are hosted and deployed." },
  uxMap: { label: "UX map", short: "UX", group: "Overview", blurb: "How each app surfaces its pages, forms, views and code components, and the tables they read and write." },
  uiPrototype: { label: "UI prototype", short: "Prototype", group: "Overview", blurb: "The interactive prototype for each app, with every screen traced to its component, data and actions." },
  capabilityResponsibility: { label: "Capability & RACI", short: "RACI", group: "Scenarios", blurb: "Business accountability per scenario stage, separate from execution." },
  scenarioStoryboard: { label: "Scenario journeys", short: "Journeys", group: "Scenarios", blurb: "Scenarios in chronological order with their stages and branching follow-on outcomes." },
  runtimeSequence: { label: "Runtime sequence", short: "Sequence", group: "Scenarios", blurb: "Message-by-message runtime behaviour of a scenario." },
  technologyTraceability: { label: "Technology traceability", short: "Trace", group: "Scenarios", blurb: "Scenario stages traced to realizing components and decisions." },
  planTraceability: { label: "Traceability map", short: "Trace map", group: "Traceability", blurb: "On-demand: select an element to centre a map of everything it traces to." },
  traceabilityMatrix: { label: "Traceability matrix", short: "Matrix", group: "Traceability", blurb: "A filterable grid: pick an element type, then read across to every kind of thing it traces to." },
  logicDeterminism: { label: "Deterministic & AI logic", short: "Logic", group: "Assurance", blurb: "Probabilistic logic, deterministic guards, evaluations and the human RACI that owns it." },
  securityBoundary: { label: "Security boundaries", short: "Security", group: "Assurance", blurb: "Trust boundaries, crossings, identities and the data that leaves each boundary." },
  dataverseErd: { label: "Dataverse ERD", short: "ERD", group: "Data", blurb: "Physical tables, keys, lookups, cardinality and ownership." },
  dataModel: { label: "Data model", short: "Data", group: "Data", blurb: "Persistent entities, messages, fields and relationships." },
  dataFlow: { label: "Data flow", short: "Flow", group: "Data", blurb: "How data moves between components across a scenario." },
};

export const GROUP_ORDER = ["Overview", "Scenarios", "Traceability", "Assurance", "Data"];

export function viewMeta(kind: ViewKind): ViewMeta {
  return VIEW_META[kind] ?? { label: kind, short: kind, group: "Other", blurb: "" };
}

// Facets the user can filter by. "Theme" folds capabilities + concerns together.
export interface FacetDef {
  id: string;
  label: string;
  types: string[]; // record.type values that belong to this facet
}

export const FACETS: FacetDef[] = [
  { id: "component", label: "Components", types: ["components"] },
  { id: "scenario", label: "Scenarios", types: ["scenarios"] },
  { id: "requirement", label: "Requirements", types: ["requirements"] },
  { id: "theme", label: "Themes", types: ["capabilities", "concerns"] },
];

// A concise, human label for a record type (plural collection name).
export function typeLabel(type: string): string {
  const map: Record<string, string> = {
    components: "Component",
    relationships: "Relationship",
    dataFlows: "Data flow",
    dataSchemas: "Data schema",
    schemaRelationships: "Schema relationship",
    choiceSets: "Choice set",
    scenarios: "Scenario",
    stages: "Scenario stage",
    requirements: "Requirement",
    capabilities: "Capability",
    concerns: "Concern",
    decisions: "Decision",
    risks: "Risk",
    actors: "Actor",
    triggers: "Trigger",
    boundaries: "Trust boundary",
    crossings: "Boundary crossing",
    accessRules: "Access rule",
    businessUnits: "Business unit",
    teams: "Security team",
    securityRoles: "Security role",
    uiScreens: "Screen",
    actions: "Action",
    uiStates: "UI state",
    storyboards: "Storyboard",
    prototypes: "Prototype",
    evaluations: "Evaluation",
    testCases: "Test case",
    stateModels: "State model",
    stateTransitions: "State transition",
    qualityScenarios: "Quality scenario",
    objectives: "Objective",
    stakeholders: "Stakeholder",
    journeys: "Journey",
  };
  return map[type] ?? type;
}

// Friendly, specific label for a component/element kind (the component `type` value or a
// projection pseudo-kind), e.g. `powerPagesSpaSite` -> "Power Pages site". Falls back to a
// title-cased split of the raw kind so unknown kinds still read reasonably.
const KIND_LABEL: Record<string, string> = {
  actor: "Actor",
  persona: "Persona",
  identity: "Identity",
  tenant: "Tenant",
  environmentGroup: "Environment group",
  environment: "Environment",
  deploymentPipeline: "Deployment pipeline",
  solutionArtifact: "Solution artifact",
  solutionDeployment: "Solution deployment",
  externalSystem: "External system",
  system: "External system",
  solution: "Solution",
  powerPagesSpaSite: "Power Pages site",
  powerPagesSite: "Power Pages site",
  powerPagesSpaClient: "Power Pages client",
  powerPagesServerLogicApi: "Power Pages server API",
  portal: "Portal",
  modelDrivenApp: "Model-driven app",
  canvasApp: "Canvas app",
  generativePage: "Generative page",
  pcfControl: "PCF code component",
  form: "Form",
  dataverseView: "Dataverse view",
  page: "Page",
  screen: "Screen",
  copilotStudioAgent: "Copilot Studio agent",
  agent: "Agent",
  copilotStudioWorkflow: "Copilot Studio workflow",
  workflow: "Workflow",
  powerAutomateFlow: "Power Automate flow",
  logicApp: "Logic app",
  plugin: "Plug-in",
  pluginStep: "Plug-in step",
  customApi: "Custom API",
  azureFunction: "Azure Function",
  mcpServer: "MCP server",
  apiManagement: "API management",
  customConnector: "Custom connector",
  standardConnector: "Standard connector",
  connector: "Connector",
  dataverse: "Dataverse",
  dataStore: "Data store",
  table: "Table",
  entity: "Table",
  schema: "Data schema",
  message: "Message",
  policy: "Policy",
  telemetry: "Telemetry",
  requirement: "Requirement",
  objective: "Objective",
  capability: "Capability",
  journey: "Journey",
  concern: "Concern",
  decision: "Decision",
  risk: "Risk",
  scenario: "Scenario",
  "scenario stage": "Scenario stage",
  stage: "Scenario stage",
  "storyboard frame": "Screen",
  trigger: "Trigger",
  evaluation: "Evaluation",
  test: "Test case",
  qualityScenario: "Quality scenario",
  boundary: "Trust boundary",
  crossing: "Boundary crossing",
  accessRule: "Access rule",
  businessUnit: "Business unit",
  team: "Security team",
  securityRole: "Security role",
};

export function kindLabel(kind: string | undefined): string {
  if (!kind) return "Element";
  return (
    KIND_LABEL[kind] ??
    KIND_LABEL[kind.toLowerCase()] ??
    kind.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/^\w/, (c) => c.toUpperCase())
  );
}

// Best display label for a record: specific kind for components, else the collection type label.
export function recordKindLabel(record: { type: string; content?: { type?: string } }): string {
  if (record.type === "components" && record.content?.type) return kindLabel(record.content.type);
  return typeLabel(record.type);
}

// The singular kind for a plural collection type, so icon/category/label lookups (keyed by singular
// kinds) resolve for non-component records (a `requirements` record has kind `requirement`).
const TYPE_TO_KIND: Record<string, string> = {
  requirements: "requirement",
  capabilities: "capability",
  scenarios: "scenario",
  stages: "scenario stage",
  concerns: "concern",
  decisions: "decision",
  risks: "risk",
  triggers: "trigger",
  actors: "actor",
  dataSchemas: "schema",
  choiceSets: "choiceSet",
  evaluations: "evaluation",
  testCases: "test",
  qualityScenarios: "qualityScenario",
  boundaries: "boundary",
  crossings: "crossing",
  accessRules: "accessRule",
  businessUnits: "businessUnit",
  teams: "team",
  securityRoles: "securityRole",
  uiScreens: "screen",
  actions: "action",
  uiStates: "state",
  storyboards: "storyboard",
  prototypes: "prototype",
  objectives: "objective",
  stakeholders: "stakeholder",
  journeys: "journey",
  relationships: "relationship",
  dataFlows: "dataFlow",
  schemaRelationships: "schemaRelationship",
  stateModels: "stateModel",
  stateTransitions: "stateTransition",
};

// The underlying kind string for a record (component type, or singular of the collection).
export function recordKind(record: { type: string; content?: { type?: string; kind?: string } }): string {
  if (record.type === "components" && record.content?.type) return record.content.type;
  if (record.content?.kind) return record.content.kind;
  return TYPE_TO_KIND[record.type] ?? record.type;
}
