// Per-type node presentation: show a node either as a large type ICON (no box, small footprint so
// the auto-layout can pack the diagram tighter) or as a labelled BOX. The default keeps
// "systems" and deployment infrastructure as boxes and shows everything else as an icon; the choice
// is configurable per type and saved with the model.
import { categoryOf } from "./semantics";

export type NodeShape = "icon" | "box";
export type PresentationConfig = Record<string, NodeShape>;

// Kinds shown as a labelled BOX by default. Containers/bands are already boxes (a different node
// type), so this list is the flat "system / infrastructure / whole-app / person" component types
// that read better as a labelled box than a bare icon. Everything else (agents, connectors, code
// components, pages, tables, telemetry, policies, identities, …) defaults to a large type icon.
export const BOX_BY_DEFAULT: string[] = [
  // External systems and integration infrastructure.
  "externalSystem",
  "system",
  "apiManagement",
  "serviceBus",
  // Deployment topology (tenant / environments / pipelines / solution artefacts).
  "tenant",
  "environmentGroup",
  "environment",
  "deploymentPipeline",
  "solution",
  "solutionArtifact",
  "solutionDeployment",
  // Human actors read as boxes in the C4-style context views.
  "actor",
  // Whole applications and sites are container-like, so they stay boxes.
  "modelDrivenApp",
  "canvasApp",
  "powerPagesSpaSite",
  "powerPagesSite",
  "portal",
  // Architecture decisions (ADRs) read better as labelled boxes than a bare icon.
  "decision",
];
const BOX_SET = new Set(BOX_BY_DEFAULT);

export function defaultShape(kind: string | undefined): NodeShape {
  if (!kind) return "box";
  return BOX_SET.has(kind) ? "box" : "icon";
}

// Resolve the shape for a kind: an explicit per-type override wins, otherwise the sensible default.
export function shapeOf(kind: string | undefined, config?: PresentationConfig): NodeShape {
  if (!kind) return "box";
  return config?.[kind] ?? defaultShape(kind);
}
