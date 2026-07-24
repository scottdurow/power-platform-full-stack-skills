// Types describing the compiled model payload produced by the engine (src/browser.ts
// architectureBrowserPayload) and consumed by the whole workbench. Kept intentionally loose
// where the engine emits open-ended `content`/`facts` maps.

export type Dict = Record<string, any>;

export type ViewKind =
  | "planTraceability"
  | "traceabilityMatrix"
  | "solutionContext"
  | "solutionOverview"
  | "focusedComponentDetail"
  | "uxMap"
  | "uiPrototype"
  | "deployment"
  | "securityBoundary"
  | "capabilityResponsibility"
  | "runtimeSequence"
  | "technologyTraceability"
  | "logicDeterminism"
  | "dataModel"
  | "dataverseErd"
  | "dataFlow"
  | "scenarioStoryboard";

export type LayoutHint = "graph" | "boundary" | "sequence" | "logic" | "timeline";

export interface ProjectionNode {
  id: string;
  recordId: string;
  label: string;
  kind: string;
  subtitle?: string;
  detail?: string;
  traceIds: string[];
  logicDeterminism?: string;
  boundaryId?: string;
  /** In a scoped ERD, a table shown only for relationship context (not part of the scope). */
  context?: boolean;
}

export interface ProjectionEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  traceIds?: string[];
  identityChange?: "establishes" | "changes" | "carries" | "undocumented";
  crossingId?: string;
  principalKind?: "principal" | "obo" | "service";
  authKind?: "user-code" | "user-password" | "obo" | "service-principal" | "service-account" | "user";
  identityLabel?: string;
  authMethod?: string;
  authProvider?: string;
  authzModel?: string;
  authzRole?: string;
  privileged?: boolean;
  boundaryCrossed?: string;
}

export interface BoundaryMeta {
  id: string;
  name: string;
}

export interface Projection {
  nodes: ProjectionNode[];
  edges: ProjectionEdge[];
  layout: LayoutHint;
  boundaries?: BoundaryMeta[];
}

export interface StoryboardFrame {
  sequence: number;
  stage: string;
  screen: string;
  action?: string;
  state?: string;
  narrative?: string;
  dataSchemas?: string[];
  expectedOutcome?: string;
  screenName?: string;
  route?: string;
  crossStage?: string;
  crossStageKind?: string;
  traceIds: string[];
}

export interface Storyboard {
  id: string;
  name: string;
  scenario: string;
  prototype?: string;
  frames: StoryboardFrame[];
}

export interface ViewEntry {
  id: string;
  name: string;
  kind: ViewKind;
  purpose?: string;
  category: "static" | "dynamic" | "ui";
  audiences: string[];
  concerns: string[];
  projection: Projection;
  storyboards?: Storyboard[];
  /** For a per-app UI prototype view: the app record this prototype belongs to. */
  appId?: string;
}

export interface RecordEntry {
  id: string;
  type: string; // plural collection name
  name: string;
  summary?: string;
  facts: Dict;
  content: Dict;
  source?: { file?: string; line?: number } | null;
}

export interface ReferenceLink {
  id: string;
  name: string;
  type: string;
  path?: string;
  kind?: string;
}

export interface ReferenceEntry {
  incoming: ReferenceLink[];
  outgoing: ReferenceLink[];
}

export interface ModelPayload {
  model: {
    id: string;
    name: string;
    reviewStatus?: string | null;
    canonicalSha256?: string;
    counts?: Dict;
    [k: string]: any;
  };
  presentation?: Record<string, "icon" | "box">;
  records: Record<string, RecordEntry>;
  references: Record<string, ReferenceEntry>;
  recordViews: Record<string, string[]>;
  preferredViews: Record<string, string>;
  viewRecordIds: Record<string, string[]>;
  homeViewId: string | null;
  views: ViewEntry[];
  review?: Dict;
  usefulness?: Dict;
  usability?: Dict;
  logic?: Dict;
  implementation?: Dict;
  prototypes?: Dict;
  tour?: { target: string; copy: string }[];
  layouts?: Record<string, Record<string, { x: number; y: number }>>;
}

export interface PresetMeta {
  key: string;
  label: string;
  default: boolean;
  name: string;
  views: number;
  records: number;
}
