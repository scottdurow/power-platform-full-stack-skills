// Module-level constants for the solution architecture modelling engine.

export const ARRAYS: string[] = [
  "stakeholders", "concerns", "requirements", "capabilities", "journeys", "triggers", "scenarios", "stateModels",
  "components", "relationships", "realizations", "dataSchemas", "choiceSets", "dataFlows",
  "prototypes", "uiScreens", "storyboards", "boundaries", "crossings",
  "businessUnits", "securityRoles", "teams",
  "views", "decisions", "references", "assumptions", "risks", "qualityScenarios", "fitnessChecks", "deploymentSettings",
  "contracts", "accessRules", "testCases", "implementationArtifacts", "workItems", "legacyExceptions", "validationRules",
];

export const SUPPORTED_VIEW_TYPES: Set<string> = new Set([
  "planTraceability", "solutionContext", "solutionOverview",
  "capabilityResponsibility", "runtimeSequence", "technologyTraceability",
  "logicDeterminism",
  "dataModel", "dataverseErd", "dataFlow", "scenarioStoryboard", "focusedComponentDetail",
  "deployment", "securityBoundary",
]);

export const PROBABILISTIC_COMPONENT_TYPES: Set<string> = new Set([
  "copilotStudioAgent", "aiBuilderPrompt", "aiClassifier",
  "foundryAgent", "foundryModel", "foundryPromptFlow",
]);

export const BUILT_IN_VALIDATION_RULES: Set<string> = new Set([
  "actor-only-raci", "choice-set-integrity", "complete-stage-realization",
  "data-flow-schema", "dataverse-erd-completeness", "dataverse-key-integrity",
  "dataverse-table-schema-bijection", "dynamic-trigger-lineage", "external-contract-safety",
  "mermaid-view-mapping", "no-prohibited-platforms", "no-single-item-folders",
  "overview-readable", "prototype-storyboard-trace", "relationship-field-integrity",
  "scenario-accountability", "security-crossing-completeness", "stage-requirement-trace",
  "storyboard-stage-completeness", "technology-policy", "technology-purpose-trace",
  "technology-rationale", "view-connectivity", "view-reference-integrity",
]);

export const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

export const LEGACY_KEYS: Set<string> = new Set([
  "uml", "umlAlignment", "umlMapping", "umlMappings", "plantuml", "puml",
]);

export const DATAVERSE_FIELD_TYPES: Set<string> = new Set([
  "guid", "string", "multiline", "email", "boolean", "integer", "decimal",
  "money", "date", "datetime", "choice", "choices", "lookup", "customer",
  "owner", "file", "image", "json",
]);

export const GENERATED_TABLE_MARKDOWN_HEADER = "<!-- markdownlint-disable MD033 MD060 -->\n\n";

export const PLUGIN_STAGE_LABELS: Record<string, string> = {
  PreValidation: "Pre-validation",
  PreOperation: "Pre-operation",
  MainOperation: "Main operation",
  PostOperation: "Post-operation",
};

export const PLUGIN_MODE_LABELS: Record<string, string> = {
  Synchronous: "Sync",
  Asynchronous: "Async",
};

export const SECURITY_PRIVILEGES: string[] = [
  "create", "read", "write", "delete", "append", "appendTo", "assign", "share",
];

export const SECURITY_DEPTH_RANK: Record<string, number> = {
  none: 0,
  user: 1,
  businessUnit: 2,
  parentChildBusinessUnit: 3,
  organization: 4,
};
