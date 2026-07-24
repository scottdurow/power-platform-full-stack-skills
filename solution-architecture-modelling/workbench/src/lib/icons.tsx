import type { CSSProperties } from "react";

// Compact Lucide-style icon set. Each entry is the inner markup of a 24x24 stroked SVG.
// Keeps the workbench dependency-free while giving every element type a recognisable glyph.
const PATHS: Record<string, JSX.Element> = {
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 3.5-6 8-6s8 2 8 6" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="M11 12l9-9M17 3l3 3M15 5l3 3" />
    </>
  ),
  building: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="1" />
      <path d="M9 8h.01M15 8h.01M9 12h.01M15 12h.01M10 21v-4h4v4" />
    </>
  ),
  server: (
    <>
      <rect x="3" y="4" width="18" height="7" rx="1.5" />
      <rect x="3" y="13" width="18" height="7" rx="1.5" />
      <path d="M7 7.5h.01M7 16.5h.01" />
    </>
  ),
  package: (
    <>
      <path d="M12 2l9 5v10l-9 5-9-5V7z" />
      <path d="M3.3 7L12 12l8.7-5M12 12v10" />
    </>
  ),
  gitPull: (
    <>
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="M6 8.5v7M18 15.5V12a4 4 0 00-4-4h-3" />
      <path d="M13 5l-2 3 2 3" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18" />
    </>
  ),
  appWindow: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18M6.5 6.5h.01M9 6.5h.01" />
    </>
  ),
  file: (
    <>
      <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z" />
      <path d="M14 3v5h5M8 13h8M8 17h6" />
    </>
  ),
  bot: (
    <>
      <rect x="4" y="8" width="16" height="12" rx="3" />
      <path d="M12 4v4M8.5 14h.01M15.5 14h.01M9 18h6" />
      <circle cx="12" cy="4" r="1" />
    </>
  ),
  workflow: (
    <>
      <rect x="3" y="4" width="7" height="6" rx="1.5" />
      <rect x="14" y="14" width="7" height="6" rx="1.5" />
      <path d="M6.5 10v4a3 3 0 003 3h4.5" />
    </>
  ),
  puzzle: (
    <>
      <path d="M14 4a2 2 0 10-4 0H6a1 1 0 00-1 1v4a2 2 0 100 4v4a1 1 0 001 1h4a2 2 0 104 0h4a1 1 0 001-1v-4a2 2 0 100-4V5a1 1 0 00-1-1z" />
    </>
  ),
  code: (
    <>
      <path d="M8 6l-5 6 5 6M16 6l5 6-5 6" />
    </>
  ),
  cloud: (
    <>
      <path d="M7 18a4 4 0 01-.5-8 5.5 5.5 0 0110.5-1.5A3.5 3.5 0 0117 18z" />
    </>
  ),
  plug: (
    <>
      <path d="M9 2v5M15 2v5M6 7h12v3a6 6 0 01-12 0zM12 16v6" />
    </>
  ),
  database: (
    <>
      <ellipse cx="12" cy="5" rx="8" ry="3" />
      <path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
    </>
  ),
  table: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 10h18M3 15h18M12 4v16" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M4 7l8 6 8-6" />
    </>
  ),
  shield: (
    <>
      <path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z" />
    </>
  ),
  activity: (
    <>
      <path d="M3 12h4l3 8 4-16 3 8h4" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.4" />
    </>
  ),
  layers: (
    <>
      <path d="M12 3l9 5-9 5-9-5z" />
      <path d="M3 13l9 5 9-5" />
    </>
  ),
  branch: (
    <>
      <circle cx="7" cy="6" r="2.5" />
      <circle cx="7" cy="18" r="2.5" />
      <circle cx="17" cy="8" r="2.5" />
      <path d="M7 8.5v7M17 10.5c0 4-4 3.5-6 5.5" />
    </>
  ),
  steps: (
    <>
      <path d="M4 7h13M4 12h9M4 17h13" />
      <circle cx="20" cy="7" r="1.3" />
      <circle cx="16" cy="12" r="1.3" />
      <circle cx="20" cy="17" r="1.3" />
    </>
  ),
  zap: (
    <>
      <path d="M13 2L4 13h6l-1 9 9-11h-6z" />
    </>
  ),
  flask: (
    <>
      <path d="M9 2h6M10 2v6l-5.2 9.4A2 2 0 006.5 20h11a2 2 0 001.7-2.6L14 8V2" />
      <path d="M8 15h8" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3l9.5 17H2.5z" />
      <path d="M12 9v5M12 17.5h.01" />
    </>
  ),
  box: (
    <>
      <path d="M21 8l-9-5-9 5v8l9 5 9-5z" />
      <path d="M3 8l9 5 9-5M12 13v8" />
    </>
  ),
  gauge: (
    <>
      <path d="M12 13l4-4M4.5 18a9 9 0 1115 0z" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5M16 5.5a3 3 0 010 5.8M17 15c2.5.4 4 2 4 5" />
    </>
  ),
  blocks: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1" />
      <rect x="13" y="4" width="7" height="7" rx="1" />
      <rect x="4" y="13" width="7" height="7" rx="1" />
      <rect x="13" y="13" width="7" height="7" rx="1" strokeDasharray="2.2 2" />
    </>
  ),
  form: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M7 9h6M7 13h10M7 17h4" />
      <path d="M14.5 8.6l1.4 1.4L19 6.9" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16M15 4v16" />
    </>
  ),
  pin: (
    <>
      <path d="M12 17v5" />
      <path d="M9 3.5h6l-1.2 2.2v3.4l2.7 3H7.5l2.7-3V5.7z" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 018 0v3" />
    </>
  ),
  unlock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 017.7-1.3" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 9h18M8 3v4M16 3v4" />
    </>
  ),
  chevronDown: (
    <>
      <path d="M6 9l6 6 6-6" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14M5 12h14" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 11a8 8 0 10-1.7 5M20 4v5h-5" />
    </>
  ),
  filter: (
    <>
      <path d="M3 5h18l-7 8v6l-4-2v-4z" />
    </>
  ),
  home: (
    <>
      <path d="M4 11l8-7 8 7" />
      <path d="M6 10v9h12v-9" />
    </>
  ),
  list: (
    <>
      <path d="M8 6h13M8 12h13M8 18h13" />
      <path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" />
    </>
  ),
  save: (
    <>
      <path d="M5 3h11l3 3v15H5z" />
      <path d="M8 3v5h7M8 21v-6h8v6" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="1.4" />
      <circle cx="12" cy="12" r="1.4" />
      <circle cx="19" cy="12" r="1.4" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 013.9-2c1.1.7 1.1 2 0 2.8-.7.5-1.4.9-1.4 1.9M12 17h.01" />
    </>
  ),
  edit: (
    <>
      <path d="M4 20h4L20 8l-4-4L4 16z" />
      <path d="M14 6l4 4" />
    </>
  ),
  columns: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16M15 4v16" />
    </>
  ),
  chevronRight: (
    <>
      <path d="M9 6l6 6-6 6" />
    </>
  ),
};

// Map a record/component kind to an icon key.
const KIND_ICON: Record<string, string> = {
  actor: "user",
  persona: "user",
  stakeholder: "users",
  identity: "key",
  tenant: "building",
  environmentGroup: "layers",
  environment: "server",
  deploymentPipeline: "gitPull",
  solutionArtifact: "package",
  solutionDeployment: "package",
  externalSystem: "server",
  system: "server",
  solution: "box",
  powerPagesSpaSite: "globe",
  powerPagesSite: "globe",
  powerPagesSpaClient: "globe",
  powerPagesServerLogicApi: "code",
  portal: "globe",
  modelDrivenApp: "appWindow",
  canvasApp: "appWindow",
  app: "appWindow",
  generativePage: "file",
  pcfControl: "blocks",
  form: "form",
  dataverseView: "grid",
  page: "file",
  screen: "file",
  uiScreen: "file",
  "storyboard frame": "file",
  copilotStudioAgent: "bot",
  agent: "bot",
  copilotStudioWorkflow: "workflow",
  workflow: "workflow",
  powerAutomateFlow: "workflow",
  logicApp: "workflow",
  plugin: "puzzle",
  pluginStep: "puzzle",
  customApi: "code",
  azureFunction: "code",
  mcpServer: "cloud",
  apiManagement: "cloud",
  serviceBus: "cloud",
  customConnector: "plug",
  standardConnector: "plug",
  connector: "plug",
  dataverse: "database",
  dataStore: "database",
  table: "table",
  entity: "table",
  schema: "table",
  message: "mail",
  policy: "shield",
  telemetry: "activity",
  requirement: "target",
  objective: "target",
  capability: "layers",
  journey: "compass",
  concern: "alert",
  decision: "branch",
  risk: "alert",
  scenario: "branch",
  "scenario stage": "steps",
  stage: "steps",
  trigger: "zap",
  evaluation: "flask",
  test: "flask",
  qualityScenario: "gauge",
  boundary: "shield",
  crossing: "shield",
  accessRule: "shield",
  businessUnit: "building",
  team: "users",
  securityRole: "key",
  action: "zap",
  state: "gauge",
  storyboard: "file",
  prototype: "appWindow",
  relationship: "workflow",
  dataFlow: "activity",
  schemaRelationship: "table",
  choiceSet: "layers",
  stateModel: "activity",
  stateTransition: "activity",
};

export function iconKeyForKind(kind: string | undefined): string {
  if (!kind) return "box";
  return KIND_ICON[kind] ?? KIND_ICON[kind.toLowerCase()] ?? "box";
}

export interface IconProps {
  kind?: string;
  name?: string;
  size?: number;
  color?: string;
  style?: CSSProperties;
  strokeWidth?: number;
}

export function KindIcon({ kind, name, size = 15, color = "currentColor", style, strokeWidth = 1.9 }: IconProps) {
  const key = name ?? iconKeyForKind(kind);
  const inner = PATHS[key] ?? PATHS.box;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0, ...style }}
      aria-hidden
    >
      {inner}
    </svg>
  );
}
