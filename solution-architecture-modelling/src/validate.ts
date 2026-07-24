// Model validation: legacy references, JSON shape checks, and full validation.
import fs from "node:fs";
import path from "node:path";
import * as ajv2020Module from "ajv/dist/2020.js";
import * as ajvFormatsModule from "ajv-formats";
import {
  ARRAYS, ID_PATTERN, SUPPORTED_VIEW_TYPES, BUILT_IN_VALIDATION_RULES,
  PROBABILISTIC_COMPONENT_TYPES, LEGACY_KEYS,
} from "./constants.js";
import { SCHEMA_PATH } from "./paths.js";
import {
  safe, criterionId, criterionStatement, dependencyOrder, selectorTargets, type Dict,
} from "./core.js";
import {
  indexModel, stageIndex, actionIndex, stateIndex, iterAddressableRecords,
  resolvePrototypePath, type LoadedDoc,
} from "./model.js";
import { validateDataverseSemantics } from "./dataverse.js";
import { prototypeContract, type PrototypeContract } from "./prototype.js";

export function legacyReferences(value: any, currentPath = ""): string[] {
  const findings: string[] = [];
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) {
      const childPath = currentPath ? `${currentPath}.${key}` : String(key);
      if (LEGACY_KEYS.has(key)) findings.push(childPath);
      if (key === "renderer" && String(child).toLowerCase() === "plantuml") findings.push(childPath);
      findings.push(...legacyReferences(child, childPath));
    }
  } else if (Array.isArray(value)) {
    value.forEach((child, index) => {
      findings.push(...legacyReferences(child, `${currentPath}[${index}]`));
    });
  } else if (typeof value === "string") {
    const lowered = value.toLowerCase();
    if (lowered.includes("plantuml") || lowered.includes(".puml")) findings.push(currentPath || "value");
  }
  return findings;
}

let cachedValidator: any = null;
function schemaValidator(): any {
  if (cachedValidator) return cachedValidator;
  const Ajv2020: any = (ajv2020Module as any).default ?? ajv2020Module;
  const addFormats: any = (ajvFormatsModule as any).default ?? ajvFormatsModule;
  const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, "utf8"));
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  cachedValidator = ajv.compile(schema);
  return cachedValidator;
}

function pointerToDotted(instancePath: string): string {
  if (!instancePath) return "semanticModel";
  const segments = instancePath.split("/").slice(1).map((segment) => segment.replace(/~1/g, "/").replace(/~0/g, "~"));
  return segments.join(".") || "semanticModel";
}

function resolvePointer(document: any, instancePath: string): any {
  if (!instancePath) return document;
  const segments = instancePath.split("/").slice(1).map((segment) => segment.replace(/~1/g, "/").replace(/~0/g, "~"));
  let current: any = document;
  for (const segment of segments) {
    if (current == null) return undefined;
    if (Array.isArray(current)) current = current[Number(segment)];
    else if (typeof current === "object") current = current[segment];
    else return undefined;
  }
  return current;
}

// Python repr(), used to mirror the jsonschema library's error-message wording.
function pyRepr(value: any): string {
  if (typeof value === "string") {
    const hasSingle = value.includes("'");
    const hasDouble = value.includes('"');
    const quote = hasSingle && !hasDouble ? '"' : "'";
    let body = value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/\t/g, "\\t");
    body = quote === "'" ? body.replace(/'/g, "\\'") : body.replace(/"/g, '\\"');
    return quote + body + quote;
  }
  if (value === null || value === undefined) return "None";
  if (value === true) return "True";
  if (value === false) return "False";
  if (Array.isArray(value)) return "[" + value.map(pyRepr).join(", ") + "]";
  if (typeof value === "object") {
    return "{" + Object.entries(value).map(([key, child]) => `${pyRepr(key)}: ${pyRepr(child)}`).join(", ") + "}";
  }
  return String(value);
}

// Translate an ajv error into the message text the Python jsonschema library emits,
// so validation output matches byte-for-byte for the keywords the tests assert on.
function jsonschemaMessage(error: any, document: Dict): string {
  const params = error.params ?? {};
  if (error.keyword === "required") {
    return `'${params.missingProperty}' is a required property`;
  }
  if (error.keyword === "format") {
    const value = resolvePointer(document, error.instancePath ?? "");
    return `${pyRepr(value)} is not a '${params.format}'`;
  }
  if ((error.keyword === "minItems" || error.keyword === "minLength" || error.keyword === "minProperties") && params.limit === 1) {
    const value = resolvePointer(document, error.instancePath ?? "");
    return `${pyRepr(value)} should be non-empty`;
  }
  return error.message ?? "";
}

export function validateJsonShape(document: Dict, errors: string[]): void {
  if (!fs.existsSync(SCHEMA_PATH)) {
    errors.push(`semantic model JSON Schema missing at ${SCHEMA_PATH}`);
    return;
  }
  const validate = schemaValidator();
  const valid = validate(document);
  if (valid) return;
  const findings = [...(validate.errors ?? [])].map((error: any) => ({
    dotted: pointerToDotted(error.instancePath ?? ""),
    message: jsonschemaMessage(error, document),
    sortKey: error.instancePath ?? "",
  }));
  findings.sort((a, b) => (a.sortKey < b.sortKey ? -1 : a.sortKey > b.sortKey ? 1 : 0));
  for (const finding of findings) {
    errors.push(`schema shape error at ${finding.dotted}: ${finding.message}`);
  }
}

function removePrefix(value: string, prefix: string): string {
  return value.startsWith(prefix) ? value.slice(prefix.length) : value;
}

function sortedDiff(a: Set<string>, b: Set<string>): string[] {
  return [...a].filter((value) => !b.has(value)).sort();
}

function setEquals(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const value of a) if (!b.has(value)) return false;
  return true;
}

export function validate(
  document: Dict,
  profileDocument: Dict,
  loadedDocs: LoadedDoc[],
  modelDir: string,
): { errors: string[]; warnings: string[] } {
  const semantic = document.semanticModel;
  const index = indexModel(semantic);
  const { stages, owner: stageOwner } = stageIndex(semantic);
  const actions = actionIndex(semantic);
  const states = stateIndex(semantic);
  const errors: string[] = [];
  const warnings: string[] = [];
  const seen: Record<string, string> = {};

  validateJsonShape(document, errors);

  const modelId = semantic.id;
  if (modelId) seen[String(modelId)] = "semantic model";
  for (const { id: itemId, type: recordType, owner } of iterAddressableRecords(semantic)) {
    const location = owner ? `${recordType} in ${owner}` : recordType;
    if (!itemId) {
      errors.push(`${location}: record missing id`);
    } else if (!ID_PATTERN.test(String(itemId))) {
      errors.push(`${location}: record has invalid id ${itemId}`);
    } else if (itemId in seen) {
      errors.push(`duplicate id ${itemId} used by ${seen[itemId]} and ${location}`);
    } else {
      seen[itemId] = location;
    }
  }
  const allIds = new Set<string>(Object.keys(seen));
  const mermaidIds: Record<string, string> = {};
  for (const itemId of allIds) {
    const encoded = safe(itemId);
    if (encoded in mermaidIds && mermaidIds[encoded] !== itemId) {
      errors.push(`Mermaid node ID collision between ${mermaidIds[encoded]} and ${itemId}`);
    } else {
      mermaidIds[encoded] = itemId;
    }
  }

  const components = index.components;
  const actors = new Set<string>(Object.entries(components).filter(([, item]) => item.type === "actor").map(([id]) => id));
  const relationships = index.relationships;
  const scenarios = index.scenarios;
  const triggers = index.triggers;
  const decisions = index.decisions;
  const requirements = index.requirements;
  const schemas = index.dataSchemas;
  const flows = index.dataFlows;
  const screens = index.uiScreens;
  const prototypes = index.prototypes;
  const storyboards = index.storyboards;
  const stakeholders = index.stakeholders;
  const concerns = index.concerns;
  const risks = index.risks;
  const qualityScenarios = index.qualityScenarios;
  const fitnessChecks = index.fitnessChecks;
  const contracts = index.contracts;
  const accessRules = index.accessRules;
  const testCases = index.testCases;
  const implementationArtifacts = index.implementationArtifacts;
  const workItems = index.workItems;
  const stateModels = index.stateModels;
  const deploymentSettings = index.deploymentSettings;
  const legacyExceptions = index.legacyExceptions;

  for (const rule of Object.values(index.validationRules)) {
    const implementation = rule.implementation;
    if (implementation === "human-review") {
      warnings.push(`validation rule ${rule.id} requires human review and is not enforced by the linter`);
    } else if (!BUILT_IN_VALIDATION_RULES.has(implementation)) {
      errors.push(`validation rule ${rule.id} has unknown implementation ${implementation}`);
    }
  }

  for (const component of Object.values(components)) {
    const parent = component.parent;
    if (parent && !(parent in components)) {
      errors.push(`component ${component.id} missing parent ${parent}`);
    }
    for (const step of component.pluginSteps ?? []) {
      const primaryTable = step.primaryTable;
      if (primaryTable && !(primaryTable in components)) {
        errors.push(`component ${component.id} plug-in step references unknown table ${primaryTable}`);
      }
    }
  }

  for (const relationship of Object.values(relationships)) {
    if (!allIds.has(relationship.from)) {
      errors.push(`relationship ${relationship.id} missing source ${relationship.from}`);
    }
    if (!allIds.has(relationship.to)) {
      errors.push(`relationship ${relationship.id} missing target ${relationship.to}`);
    }
  }

  const profile = profileDocument.profile ?? {};
  const rules = profile.validation ?? {};
  const planningRules = profile.planningReadiness ?? {};
  const technologyPolicy = profile.technologyPolicy ?? {};
  const forbiddenTerms = (profile.forbiddenScenarioTerms ?? []).map((term: string) => term.toLowerCase());
  const realizationByStage = new Map<string, Dict[]>();
  for (const realization of semantic.realizations ?? []) {
    const key = realization.stage;
    if (!realizationByStage.has(key)) realizationByStage.set(key, []);
    realizationByStage.get(key)!.push(realization);
  }

  for (const collection of planningRules.requiredCollections ?? []) {
    if (!ARRAYS.includes(collection)) {
      errors.push(`profile requires unknown planning collection ${collection}`);
    } else if (!(semantic[collection] && semantic[collection].length)) {
      errors.push(`planning profile requires at least one ${collection} record`);
    }
  }

  const legacyByComponent = new Map<string, Dict[]>();
  for (const exception of Object.values(legacyExceptions)) {
    for (const field of ["technology", "reason", "owner", "replacement", "retirementPlan", "targetDate", "status"]) {
      if (!exception[field]) errors.push(`legacy exception ${exception.id} missing ${field}`);
    }
    if (!allIds.has(exception.owner)) {
      errors.push(`legacy exception ${exception.id} has unknown owner ${exception.owner}`);
    }
    if (!(exception.affectedComponents && exception.affectedComponents.length)) {
      errors.push(`legacy exception ${exception.id} has no affected components`);
    }
    for (const componentId of exception.affectedComponents ?? []) {
      if (!(componentId in components)) {
        errors.push(`legacy exception ${exception.id} references unknown component ${componentId}`);
      }
      if (!legacyByComponent.has(componentId)) legacyByComponent.set(componentId, []);
      legacyByComponent.get(componentId)!.push(exception);
    }
  }

  const prohibitedTypes = new Set<string>(technologyPolicy.prohibitedComponentTypes ?? []);
  const prohibitedProducts = (technologyPolicy.prohibitedTechnologyTerms ?? []).map((item: string) => item.toLowerCase());
  for (const component of Object.values(components)) {
    const productText = Object.values(component.technology ?? {}).map((value) => String(value)).join(" ").toLowerCase();
    const violations: string[] = [];
    if (prohibitedTypes.has(component.type)) violations.push(`component type ${component.type}`);
    for (const term of prohibitedProducts) if (productText.includes(term)) violations.push(term);
    if (!violations.length) continue;
    const activeExceptions = (legacyByComponent.get(component.id) ?? []).filter(
      (exception) => exception.status === "approved" || exception.status === "temporary",
    );
    if (!activeExceptions.length) {
      errors.push(`component ${component.id} uses prohibited new-design technology ${violations.join(", ")} without an approved legacy exception`);
    }
  }

  if (planningRules.requireProvenance) {
    const provenance = semantic.provenance ?? {};
    for (const field of ["authorship", "humanOwner", "reviewStatus"]) {
      if (!provenance[field]) errors.push(`model provenance missing ${field}`);
    }
    if (provenance.humanOwner && !allIds.has(provenance.humanOwner)) {
      errors.push(`model provenance has unknown human owner ${provenance.humanOwner}`);
    }
  }

  for (const stakeholder of Object.values(stakeholders)) {
    if (!stakeholder.name || !stakeholder.role) {
      errors.push(`stakeholder ${stakeholder.id} missing name or role`);
    }
    if (!(stakeholder.concerns && stakeholder.concerns.length)) {
      errors.push(`stakeholder ${stakeholder.id} has no declared concerns`);
    }
    for (const concernId of stakeholder.concerns ?? []) {
      if (!(concernId in concerns)) {
        errors.push(`stakeholder ${stakeholder.id} references unknown concern ${concernId}`);
      }
    }
  }

  const concernStakeholders = new Map<string, Set<string>>();
  for (const stakeholder of Object.values(stakeholders)) {
    for (const concernId of stakeholder.concerns ?? []) {
      if (!concernStakeholders.has(concernId)) concernStakeholders.set(concernId, new Set());
      concernStakeholders.get(concernId)!.add(stakeholder.id);
    }
  }
  for (const concern of Object.values(concerns)) {
    if (!concern.statement || !concern.priority) {
      errors.push(`concern ${concern.id} missing statement or priority`);
    }
    if (!(concernStakeholders.get(concern.id)?.size)) {
      errors.push(`concern ${concern.id} is not assigned to a stakeholder`);
    }
    const addressed = concern.addressedBy ?? {};
    const referenceSets: Record<string, Record<string, Dict>> = {
      requirements,
      qualityScenarios,
      risks,
      views: index.views,
      decisions,
    };
    if (!Object.keys(referenceSets).some((field) => addressed[field] && addressed[field].length)) {
      errors.push(`concern ${concern.id} has no planning response`);
    }
    for (const [field, records] of Object.entries(referenceSets)) {
      for (const reference of addressed[field] ?? []) {
        if (!(reference in records)) {
          errors.push(`concern ${concern.id} references unknown ${field} record ${reference}`);
        }
      }
    }
  }

  for (const risk of Object.values(risks)) {
    if (!risk.statement || !risk.likelihood || !risk.impact) {
      errors.push(`risk ${risk.id} missing statement, likelihood, or impact`);
    }
    const riskOwner = risk.owner;
    if (!allIds.has(riskOwner)) {
      errors.push(`risk ${risk.id} has unknown owner ${riskOwner}`);
    }
    if (risk.asset && !(risk.asset in components)) {
      errors.push(`risk ${risk.id} has unknown asset ${risk.asset}`);
    }
    for (const controlId of risk.controls ?? []) {
      if (!allIds.has(controlId)) errors.push(`risk ${risk.id} has unknown control ${controlId}`);
    }
    if (!risk.response) errors.push(`risk ${risk.id} has no response`);
    for (const target of risk.affects ?? []) {
      if (!allIds.has(target)) errors.push(`risk ${risk.id} affects unknown target ${target}`);
    }
    for (const verification of risk.verification ?? []) {
      if (!(verification in testCases) && !(verification in fitnessChecks)) {
        errors.push(`risk ${risk.id} has unknown verification ${verification}`);
      }
    }
    if (risk.status === "open" && (risk.impact === "high" || risk.impact === "critical")) {
      warnings.push(`risk ${risk.id} remains open with ${risk.impact} impact`);
    }
  }

  for (const quality of Object.values(qualityScenarios)) {
    for (const field of ["source", "stimulus", "environment", "artifact", "response", "measure"]) {
      if (!quality[field]) errors.push(`quality scenario ${quality.id} missing ${field}`);
    }
    for (const requirementId of quality.requirements ?? []) {
      if (!(requirementId in requirements)) {
        errors.push(`quality scenario ${quality.id} references unknown requirement ${requirementId}`);
      }
    }
    for (const concernId of quality.concerns ?? []) {
      if (!(concernId in concerns)) {
        errors.push(`quality scenario ${quality.id} references unknown concern ${concernId}`);
      }
    }
    for (const stakeholderId of quality.stakeholders ?? []) {
      if (!(stakeholderId in stakeholders)) {
        errors.push(`quality scenario ${quality.id} references unknown stakeholder ${stakeholderId}`);
      }
    }
    if (planningRules.requireFitnessCoverage
      && !Object.values(fitnessChecks).some((check) => check.qualityScenario === quality.id)) {
      errors.push(`quality scenario ${quality.id} has no fitness check`);
    }
  }

  for (const stateModel of Object.values(stateModels)) {
    const schemaId = stateModel.schema;
    if (!(schemaId in schemas)) {
      errors.push(`state model ${stateModel.id} references unknown schema ${schemaId}`);
    } else {
      const fieldIds = new Set((schemas[schemaId].fields ?? []).map((field: Dict) => field.id));
      if (!fieldIds.has(stateModel.stateField)) {
        errors.push(`state model ${stateModel.id} references unknown state field ${schemaId}.${stateModel.stateField}`);
      }
    }
    const declaredStates = new Set((stateModel.states ?? []).map((state: Dict) => state.id));
    if (!declaredStates.has(stateModel.initialState)) {
      errors.push(`state model ${stateModel.id} has unknown initial state ${stateModel.initialState}`);
    }
    const transitionIds = new Set<string>();
    for (const transition of stateModel.transitions ?? []) {
      const transitionId = transition.id;
      if (!transitionId) {
        errors.push(`state model ${stateModel.id} has transition without id`);
      } else if (transitionIds.has(transitionId)) {
        errors.push(`state model ${stateModel.id} has duplicate transition ${transitionId}`);
      }
      transitionIds.add(transitionId);
      for (const endpoint of ["from", "to"]) {
        if (!declaredStates.has(transition[endpoint])) {
          errors.push(`state model ${stateModel.id} transition ${transitionId} has unknown ${endpoint} state ${transition[endpoint]}`);
        }
      }
      if (transition.failureState && !declaredStates.has(transition.failureState)) {
        errors.push(`state model ${stateModel.id} transition ${transitionId} has unknown failure state ${transition.failureState}`);
      }
      if (!allIds.has(transition.trigger)) {
        errors.push(`state model ${stateModel.id} transition ${transitionId} has unknown trigger ${transition.trigger}`);
      }
      if (!(transition.authorizedBy && transition.authorizedBy.length)) {
        errors.push(`state model ${stateModel.id} transition ${transitionId} has no authorizedBy`);
      }
      for (const subject of transition.authorizedBy ?? []) {
        if (!allIds.has(subject)) {
          errors.push(`state model ${stateModel.id} transition ${transitionId} has unknown authorized subject ${subject}`);
        }
      }
    }
  }
  if (planningRules.requireLifecycleStateModels) {
    for (const [schemaId, schema] of Object.entries(schemas)) {
      if (schema.lifecycleRequired && !Object.values(stateModels).some((model) => model.schema === schemaId)) {
        errors.push(`schema ${schemaId} has no required state model`);
      }
    }
  }

  for (const check of Object.values(fitnessChecks)) {
    if (!(check.qualityScenario in qualityScenarios)) {
      errors.push(`fitness check ${check.id} references unknown quality scenario ${check.qualityScenario}`);
    }
    if (!check.method || !check.threshold) {
      errors.push(`fitness check ${check.id} missing method or threshold`);
    }
    if (!allIds.has(check.owner)) {
      errors.push(`fitness check ${check.id} has unknown owner ${check.owner}`);
    }
    for (const evidenceId of check.evidence ?? []) {
      if (!(evidenceId in index.references)) {
        errors.push(`fitness check ${check.id} references unknown evidence ${evidenceId}`);
      }
    }
  }

  const externalComponents = new Set<string>(
    Object.entries(components).filter(([, item]) => item.type === "externalSystem").map(([id]) => id),
  );
  for (const contract of Object.values(contracts)) {
    if (!contract.provider || !contract.consumers || !contract.operations) {
      errors.push(`contract ${contract.id} missing provider, consumers, or operations`);
    }
    if (!(contract.provider in components)) {
      errors.push(`contract ${contract.id} has unknown provider ${contract.provider}`);
    }
    for (const consumer of contract.consumers ?? []) {
      if (!(consumer in components)) {
        errors.push(`contract ${contract.id} has unknown consumer ${consumer}`);
      }
    }
    for (const flowId of contract.dataFlows ?? []) {
      if (!(flowId in flows)) {
        errors.push(`contract ${contract.id} references unknown data flow ${flowId}`);
      }
    }
    if (contract.sourceReference && !(contract.sourceReference in index.references)) {
      errors.push(`contract ${contract.id} references unknown source evidence ${contract.sourceReference}`);
    }
    for (const assumptionId of contract.assumptions ?? []) {
      if (!(assumptionId in index.assumptions)) {
        errors.push(`contract ${contract.id} references unknown assumption ${assumptionId}`);
      }
    }
    const externalProvider = externalComponents.has(contract.provider);
    if (externalProvider && planningRules.requireExternalContracts) {
      for (const field of ["version", "authentication"]) {
        if (!contract[field]) errors.push(`external contract ${contract.id} missing ${field}`);
      }
      if (!contract.sourceReference && !(contract.assumptions && contract.assumptions.length)) {
        errors.push(`external contract ${contract.id} has no source evidence or explicit assumptions`);
      }
    }
    for (const operation of contract.operations ?? []) {
      if (!operation.id || !operation.intent) {
        errors.push(`contract ${contract.id} has operation without id or intent`);
      }
      for (const schemaId of [...(operation.requestSchemas ?? []), ...(operation.responseSchemas ?? [])]) {
        if (!(schemaId in schemas)) {
          errors.push(`contract ${contract.id} operation ${operation.id} references unknown schema ${schemaId}`);
        }
      }
      if (externalProvider && planningRules.requireExternalContracts) {
        for (const field of ["errors", "timeout", "retry", "idempotency"]) {
          if (!operation[field]) {
            errors.push(`external contract ${contract.id} operation ${operation.id} missing ${field} semantics`);
          }
        }
      }
    }
  }
  for (const flow of Object.values(flows)) {
    if ([flow.from, flow.to].some((endpoint) => externalComponents.has(endpoint))) {
      if (planningRules.requireExternalContracts
        && !Object.values(contracts).some((contract) => (contract.dataFlows ?? []).includes(flow.id))) {
        errors.push(`external data flow ${flow.id} has no contract`);
      }
    }
  }

  for (const rule of Object.values(accessRules)) {
    if (!allIds.has(rule.subject)) {
      errors.push(`access rule ${rule.id} has unknown subject ${rule.subject}`);
    }
    if (!allIds.has(rule.resource)) {
      errors.push(`access rule ${rule.id} has unknown resource ${rule.resource}`);
    }
    if (!rule.operations || !rule.scope || !rule.enforcement) {
      errors.push(`access rule ${rule.id} missing operations, scope, or enforcement`);
    }
    for (const testId of rule.testCases ?? []) {
      if (!(testId in testCases)) {
        errors.push(`access rule ${rule.id} references unknown test case ${testId}`);
      }
    }
  }

  const criterionIds: Record<string, string> = {};
  for (const requirement of Object.values(requirements)) {
    for (const criterion of requirement.acceptanceCriteria ?? []) {
      const currentId = criterionId(criterion);
      if (planningRules.requireStructuredAcceptanceCriteria && !currentId) {
        errors.push(`requirement ${requirement.id} has acceptance criterion without id`);
      }
      if (currentId) {
        if (currentId in criterionIds) {
          errors.push(`duplicate acceptance criterion id ${currentId}`);
        }
        criterionIds[currentId] = requirement.id;
      }
      if (!criterionStatement(criterion)) {
        errors.push(`requirement ${requirement.id} has empty acceptance criterion`);
      }
    }
  }

  const coveredCriteria = new Set<string>();
  const usabilityStoryboards = new Set<string>();
  for (const test of Object.values(testCases)) {
    if (!test.name || !test.type || !test.expectedResults) {
      errors.push(`test case ${test.id} missing name, type, or expected results`);
    }
    for (const requirementId of test.requirements ?? []) {
      if (!(requirementId in requirements)) {
        errors.push(`test case ${test.id} references unknown requirement ${requirementId}`);
      }
    }
    for (const currentId of test.acceptanceCriteria ?? []) {
      if (!(currentId in criterionIds)) {
        errors.push(`test case ${test.id} references unknown acceptance criterion ${currentId}`);
      }
      coveredCriteria.add(currentId);
    }
    for (const qualityId of test.qualityScenarios ?? []) {
      if (!(qualityId in qualityScenarios)) {
        errors.push(`test case ${test.id} references unknown quality scenario ${qualityId}`);
      }
    }
    for (const riskId of test.risks ?? []) {
      if (!(riskId in risks)) {
        errors.push(`test case ${test.id} references unknown risk ${riskId}`);
      }
    }
    if (test.scenario && !(test.scenario in scenarios)) {
      errors.push(`test case ${test.id} references unknown scenario ${test.scenario}`);
    }
    if (test.storyboard) {
      if (!(test.storyboard in storyboards)) {
        errors.push(`test case ${test.id} references unknown storyboard ${test.storyboard}`);
      } else if (test.type === "usability") {
        usabilityStoryboards.add(test.storyboard);
      }
    }
    if (test.actor && !actors.has(test.actor)) {
      errors.push(`test case ${test.id} references unknown actor ${test.actor}`);
    }
    for (const step of test.steps ?? []) {
      if (step.screen && !(step.screen in screens)) {
        errors.push(`test case ${test.id} references unknown screen ${step.screen}`);
      }
      if (step.action && !(step.action in actions)) {
        errors.push(`test case ${test.id} references unknown action ${step.action}`);
      }
      if (step.state && !(step.state in states)) {
        errors.push(`test case ${test.id} references unknown UI state ${step.state}`);
      }
    }
  }
  if (planningRules.requireAcceptanceTestCoverage) {
    for (const currentId of Object.keys(criterionIds)) {
      if (!coveredCriteria.has(currentId)) {
        errors.push(`acceptance criterion ${currentId} has no test case`);
      }
    }
  }
  if (planningRules.requireUsabilityCoverage) {
    for (const storyboardId of Object.keys(storyboards)) {
      if (!usabilityStoryboards.has(storyboardId)) {
        errors.push(`storyboard ${storyboardId} has no usability test case`);
      }
    }
  }

  for (const artifact of Object.values(implementationArtifacts)) {
    if (!artifact.name || !artifact.artifactType || !artifact.sourceRoot) {
      errors.push(`implementation artifact ${artifact.id} missing name, artifactType, or sourceRoot`);
    }
    if (artifact.component && !(artifact.component in components)) {
      errors.push(`implementation artifact ${artifact.id} references unknown component ${artifact.component}`);
    }
    for (const dependency of artifact.dependsOn ?? []) {
      if (!(dependency in implementationArtifacts)) {
        errors.push(`implementation artifact ${artifact.id} depends on unknown artifact ${dependency}`);
      }
    }
    for (const contractId of artifact.contracts ?? []) {
      if (!(contractId in contracts)) {
        errors.push(`implementation artifact ${artifact.id} references unknown contract ${contractId}`);
      }
    }
    for (const testId of artifact.testCases ?? []) {
      if (!(testId in testCases)) {
        errors.push(`implementation artifact ${artifact.id} references unknown test case ${testId}`);
      }
    }
  }
  const { cyclic: artifactCycles } = dependencyOrder(Object.values(implementationArtifacts));
  if (artifactCycles.length) {
    errors.push(`implementation artifact dependency cycle: ${artifactCycles.join(", ")}`);
  }

  const artifactWorkItems = new Map<string, string[]>();
  for (const workItem of Object.values(workItems)) {
    if (!workItem.name || !workItem.objective || !workItem.owner) {
      errors.push(`work item ${workItem.id} missing name, objective, or owner`);
    }
    if (!allIds.has(workItem.owner)) {
      errors.push(`work item ${workItem.id} has unknown owner ${workItem.owner}`);
    }
    for (const dependency of workItem.dependsOn ?? []) {
      if (!(dependency in workItems)) {
        errors.push(`work item ${workItem.id} depends on unknown work item ${dependency}`);
      }
    }
    for (const artifactId of workItem.artifacts ?? []) {
      if (!(artifactId in implementationArtifacts)) {
        errors.push(`work item ${workItem.id} references unknown artifact ${artifactId}`);
      }
      if (!artifactWorkItems.has(artifactId)) artifactWorkItems.set(artifactId, []);
      artifactWorkItems.get(artifactId)!.push(workItem.id);
    }
    for (const testId of workItem.acceptanceTests ?? []) {
      if (!(testId in testCases)) {
        errors.push(`work item ${workItem.id} references unknown acceptance test ${testId}`);
      }
    }
  }
  const { cyclic: workItemCycles } = dependencyOrder(Object.values(workItems));
  if (workItemCycles.length) {
    errors.push(`work item dependency cycle: ${workItemCycles.join(", ")}`);
  }
  if (planningRules.requireImplementationCoverage) {
    for (const artifactId of Object.keys(implementationArtifacts)) {
      if (!(artifactWorkItems.get(artifactId)?.length)) {
        errors.push(`implementation artifact ${artifactId} has no work item`);
      }
    }
  }

  if (planningRules.requireProvisionableDataverse) {
    for (const choiceSet of Object.values(index.choiceSets)) {
      if (!choiceSet.schemaName) {
        errors.push(`choice set ${choiceSet.id} missing schemaName`);
      }
      const values = choiceSet.values ?? [];
      if (values.some((value: any) => !(value && typeof value === "object") || value.value === undefined || value.value === null)) {
        errors.push(`choice set ${choiceSet.id} must use stable numeric values`);
      }
      const numericValues = values.filter((value: any) => value && typeof value === "object").map((value: any) => value.value);
      if (numericValues.length !== new Set(numericValues).size) {
        errors.push(`choice set ${choiceSet.id} has duplicate numeric values`);
      }
    }
    for (const [schemaId, schema] of Object.entries(schemas)) {
      if (schema.kind !== "entity") continue;
      const dataverse = schema.dataverse ?? {};
      for (const field of ["schemaName", "displayName", "displayCollectionName"]) {
        if (!dataverse[field]) errors.push(`Dataverse entity schema ${schemaId} missing dataverse.${field}`);
      }
      for (const field of schema.fields ?? []) {
        for (const metadataField of ["logicalName", "schemaName", "displayName"]) {
          if (!field[metadataField]) {
            errors.push(`Dataverse entity schema ${schemaId} field ${field.id} missing ${metadataField}`);
          }
        }
        if (["string", "multiline", "email"].includes(field.type) && !field.maxLength) {
          errors.push(`Dataverse entity schema ${schemaId} text field ${field.id} missing maxLength`);
        }
        if (["lookup", "customer", "owner"].includes(field.type) && !field.lookupTarget) {
          errors.push(`Dataverse entity schema ${schemaId} lookup field ${field.id} missing lookupTarget`);
        }
        if (field.type === "lookup" && field.key === "foreign" && !(field.lookupTarget in schemas)) {
          errors.push(`Dataverse entity schema ${schemaId} lookup field ${field.id} has unknown lookupTarget ${field.lookupTarget}`);
        }
        if (field.type === "file" && !field.fileMaxSizeMb) {
          errors.push(`Dataverse entity schema ${schemaId} file field ${field.id} missing fileMaxSizeMb`);
        }
        if (["date", "datetime"].includes(field.type) && !field.dateBehavior) {
          errors.push(`Dataverse entity schema ${schemaId} date field ${field.id} missing dateBehavior`);
        }
      }
      for (const relation of schema.relationships ?? []) {
        if (!relation.schemaName || !relation.cascade) {
          errors.push(`Dataverse relationship ${relation.id} missing schemaName or cascade behavior`);
        }
      }
    }
  }

  if (planningRules.requireDeploymentSettings) {
    if (!Object.keys(deploymentSettings).length) {
      errors.push("planning profile requires deployment settings");
    }
    for (const settings of Object.values(deploymentSettings)) {
      for (const field of ["solutionUniqueName", "publisherUniqueName", "publisherPrefix", "versionStrategy", "sourceRoot", "pipeline", "importMode", "rollback"]) {
        if (!settings[field]) errors.push(`deployment settings ${settings.id} missing ${field}`);
      }
      const prefix = String(settings.publisherPrefix ?? "");
      if (prefix && !/^[a-z]{2,8}$/.test(prefix)) {
        errors.push(`deployment settings ${settings.id} has invalid publisher prefix ${prefix}`);
      }
      if (!(settings.pipeline in components)) {
        errors.push(`deployment settings ${settings.id} has unknown pipeline ${settings.pipeline}`);
      }
      for (const environmentId of settings.environments ?? []) {
        if (!(environmentId in components) || components[environmentId].type !== "environment") {
          errors.push(`deployment settings ${settings.id} references unknown environment ${environmentId}`);
        }
      }
      for (const variable of settings.environmentVariables ?? []) {
        if (!variable.schemaName || !variable.purpose || !variable.valueSource) {
          errors.push(`deployment settings ${settings.id} has incomplete environment variable`);
        }
        if (variable.secret && variable.defaultValue) {
          errors.push(`deployment settings ${settings.id} secret variable ${variable.schemaName} must not have a default value`);
        }
      }
      for (const connection of settings.connectionReferences ?? []) {
        if (!connection.logicalName || !connection.connector || !connection.ownerIdentity) {
          errors.push(`deployment settings ${settings.id} has incomplete connection reference`);
        }
        if (!(connection.connector in components)) {
          errors.push(`deployment settings ${settings.id} connection references unknown connector ${connection.connector}`);
        }
        if (!(connection.ownerIdentity in components)) {
          errors.push(`deployment settings ${settings.id} connection references unknown identity ${connection.ownerIdentity}`);
        }
      }
      if (!(settings.qualityGates && settings.qualityGates.length)) {
        errors.push(`deployment settings ${settings.id} has no quality gates`);
      }
    }
  }

  const guardRelationshipsByTarget = new Map<string, Dict[]>();
  for (const relationship of Object.values(relationships)) {
    if (relationship.type !== "guards") continue;
    const sourceId = relationship.from;
    const targetId = relationship.to;
    const claim = relationship.guard ?? {};
    if (!guardRelationshipsByTarget.has(targetId)) guardRelationshipsByTarget.set(targetId, []);
    guardRelationshipsByTarget.get(targetId)!.push(relationship);
    const source = components[sourceId];
    const target = components[targetId];
    if (!source || !target) {
      errors.push(`guard relationship ${relationship.id} must connect two components`);
      continue;
    }
    if ((source.logic ?? {}).determinism !== "deterministic") {
      errors.push(`guard relationship ${relationship.id} source ${sourceId} must declare deterministic logic`);
    }
    const targetDeterminism = (target.logic ?? {}).determinism;
    if (targetDeterminism !== "probabilistic" && targetDeterminism !== "hybrid") {
      errors.push(`guard relationship ${relationship.id} target ${targetId} is not probabilistic or hybrid`);
    }
    const outputContract = claim.outputContract;
    if (!(outputContract in schemas)) {
      errors.push(`guard relationship ${relationship.id} has unknown output contract ${outputContract}`);
    } else if (outputContract !== (target.logic ?? {}).outputContract) {
      errors.push(`guard relationship ${relationship.id} output contract does not match ${targetId}`);
    }
    const enforcementId = claim.enforcementPoint;
    const enforcement = flows[enforcementId];
    if (!enforcement) {
      errors.push(`guard relationship ${relationship.id} has invalid enforcement point ${enforcementId}`);
    } else {
      const flowPath = [enforcement.from, ...(enforcement.via ?? []), enforcement.to];
      const participants = new Set(flowPath);
      for (const [participant, role] of [[sourceId, "guard"], [targetId, "guarded component"]] as [string, string][]) {
        if (!participants.has(participant)) {
          errors.push(`guard relationship ${relationship.id} enforcement flow ${enforcementId} does not contain ${role} ${participant}`);
        }
      }
      if (participants.has(sourceId) && participants.has(targetId)) {
        const guardPosition = flowPath.indexOf(sourceId);
        const guardedPosition = flowPath.indexOf(targetId);
        if (guardPosition <= guardedPosition) {
          errors.push(`guard relationship ${relationship.id} guard must follow guarded component ${targetId} on enforcement flow ${enforcementId}`);
        }
        if (guardPosition === flowPath.length - 1) {
          errors.push(`guard relationship ${relationship.id} guard must precede enforcement flow ${enforcementId} sink`);
        }
      }
      if (!(enforcement.schemas ?? []).includes(outputContract)) {
        errors.push(`guard relationship ${relationship.id} enforcement flow ${enforcementId} does not carry output contract ${outputContract}`);
      }
    }
  }

  const declaredComponentTypes = new Set<string>(Object.keys(profile.semanticLabels ?? {}));
  for (const component of Object.values(components)) {
    if (!declaredComponentTypes.has(component.type)) {
      errors.push(`component ${component.id} uses undeclared component type ${component.type}`);
    }
    if (component.type === "table") {
      const parent = components[component.parent] ?? {};
      if (parent.type !== "dataverse") {
        errors.push(`Dataverse table component ${component.id} must be a child of a dataverse component`);
      }
    }
    const logic = component.logic;
    if (PROBABILISTIC_COMPONENT_TYPES.has(component.type) && !logic) {
      errors.push(`probabilistic-capable component ${component.id} must declare logic determinism explicitly`);
    }
    if (!logic) continue;
    if (PROBABILISTIC_COMPONENT_TYPES.has(component.type) && logic.determinism === "deterministic") {
      errors.push(`AI-capable component ${component.id} cannot declare deterministic logic`);
    }
    if (logic.determinism === "deterministic" && [
      "prompt", "agent", "classification", "extraction", "generation",
      "ai-builder-prompt", "foundry-agent", "foundry-model", "foundry-prompt-flow",
    ].includes(logic.mechanism)) {
      errors.push(`component ${component.id} cannot declare deterministic ${logic.mechanism} logic`);
    }
    if (logic.determinism === "probabilistic" || logic.determinism === "hybrid") {
      const requiredClaims = new Set(["task-quality", "authority-boundary"]);
      const coveredClaims = new Set<string>();
      if (!(logic.evaluationRefs && logic.evaluationRefs.length)) {
        errors.push(`probabilistic component ${component.id} has no evaluation references`);
      }
      for (const reference of logic.evaluationRefs ?? []) {
        if (!(reference in testCases) && !(reference in fitnessChecks) && !(reference in index.references)) {
          errors.push(`probabilistic component ${component.id} has unknown evaluation reference ${reference}`);
        } else if (reference in index.references) {
          const evidence = index.references[reference];
          if (evidence.status !== "verified") {
            errors.push(`probabilistic component ${component.id} evaluation reference ${reference} is not verified`);
          }
          if (evidence.target !== component.id) {
            errors.push(`probabilistic component ${component.id} evaluation reference ${reference} targets ${evidence.target}`);
          }
          for (const claim of evidence.claims ?? []) coveredClaims.add(claim);
        } else if (reference in testCases || reference in fitnessChecks) {
          const evaluation = testCases[reference] ?? fitnessChecks[reference];
          if (!(evaluation.evaluatedComponents ?? []).includes(component.id)) {
            errors.push(`evaluation ${reference} does not evaluate component ${component.id}`);
          }
          const claims = new Set<string>(evaluation.evaluationClaims ?? []);
          if (!claims.size) {
            errors.push(`evaluation ${reference} has no evaluation claims`);
          }
          for (const claim of claims) coveredClaims.add(claim);
        }
      }
      const missingClaims = sortedDiff(requiredClaims, coveredClaims);
      if (missingClaims.length) {
        errors.push(`probabilistic component ${component.id} missing evaluation claims: ${missingClaims.join(", ")}`);
      }
      if (!(logic.guardComponents && logic.guardComponents.length)) {
        errors.push(`probabilistic component ${component.id} has no deterministic guard component`);
      }
      const declaredGuards = new Set<string>(logic.guardComponents ?? []);
      const relatedGuards = guardRelationshipsByTarget.get(component.id) ?? [];
      const relationshipGuards = new Set<string>(relatedGuards.map((item) => item.from));
      if (!setEquals(declaredGuards, relationshipGuards)) {
        errors.push(`probabilistic component ${component.id} guardComponents do not match guard relationships`);
      }
      const duplicateGuardSources = [...relationshipGuards].filter(
        (guardId) => relatedGuards.filter((item) => item.from === guardId).length !== 1,
      );
      if (duplicateGuardSources.length) {
        errors.push(`probabilistic component ${component.id} has duplicate guard relationships: ${[...duplicateGuardSources].sort().join(", ")}`);
      }
      for (const guardId of logic.guardComponents ?? []) {
        const guard = components[guardId];
        if (!guard) {
          errors.push(`probabilistic component ${component.id} has unknown guard component ${guardId}`);
        } else if ((guard.logic ?? {}).determinism !== "deterministic") {
          errors.push(`probabilistic component ${component.id} guard ${guardId} must declare deterministic logic`);
        }
      }
      if (!(logic.prohibitedUses && logic.prohibitedUses.length)) {
        errors.push(`probabilistic component ${component.id} has no prohibited consequential uses`);
      }
      if (!logic.outputContract) {
        errors.push(`probabilistic component ${component.id} has no output contract`);
      } else if (!(logic.outputContract in schemas)) {
        errors.push(`probabilistic component ${component.id} has unknown output contract ${logic.outputContract}`);
      }
    }
  }

  for (const [collectionName, evaluations] of [["test case", testCases], ["fitness check", fitnessChecks]] as [string, Record<string, Dict>][]) {
    for (const evaluation of Object.values(evaluations)) {
      for (const componentId of evaluation.evaluatedComponents ?? []) {
        if (!(componentId in components)) {
          errors.push(`${collectionName} ${evaluation.id} evaluates unknown component ${componentId}`);
        }
      }
    }
  }

  for (const requirement of Object.values(requirements)) {
    if (!requirement.statement) errors.push(`requirement ${requirement.id} missing statement`);
    if (!requirement.rationale) errors.push(`requirement ${requirement.id} missing rationale`);
    if (!(requirement.acceptanceCriteria && requirement.acceptanceCriteria.length)) {
      errors.push(`requirement ${requirement.id} missing acceptance criteria`);
    }
  }

  const journeys = index.journeys;
  for (const journey of Object.values(journeys)) {
    for (const capabilityId of journey.capabilities ?? []) {
      if (!(capabilityId in index.capabilities)) {
        errors.push(`journey ${journey.id} references unknown capability ${capabilityId}`);
      }
    }
    for (const scenarioId of journey.scenarios ?? []) {
      if (!(scenarioId in scenarios)) {
        errors.push(`journey ${journey.id} references unknown scenario ${scenarioId}`);
      } else if (scenarios[scenarioId].journey !== journey.id) {
        errors.push(`journey ${journey.id} includes scenario ${scenarioId}, which declares journey ${scenarios[scenarioId].journey}`);
      }
    }
  }

  for (const trigger of Object.values(triggers)) {
    const actorId = trigger.actor;
    const sourceId = trigger.source;
    if (actorId && !actors.has(actorId)) {
      errors.push(`trigger ${trigger.id} references unknown actor ${actorId}`);
    }
    if (sourceId && !(sourceId in components)) {
      errors.push(`trigger ${trigger.id} references unknown source component ${sourceId}`);
    }
  }

  for (const scenario of Object.values(scenarios)) {
    const count = (scenario.stages ?? []).length;
    const minimum = rules.scenarioStageMinimum ?? 3;
    const maximum = rules.scenarioStageMaximum ?? 7;
    if (!(minimum <= count && count <= maximum)) {
      errors.push(`scenario ${scenario.id} has ${count} stages`);
    }
    if (!(scenario.rootTrigger in triggers)) {
      errors.push(`scenario ${scenario.id} missing root trigger`);
    }
    if (!(scenario.capability in index.capabilities)) {
      errors.push(`scenario ${scenario.id} unknown capability ${scenario.capability}`);
    }
    const journeyId = scenario.journey;
    if (!(journeyId in journeys)) {
      errors.push(`scenario ${scenario.id} unknown journey ${journeyId}`);
    } else if (!(journeys[journeyId].scenarios ?? []).includes(scenario.id)) {
      errors.push(`scenario ${scenario.id} is not listed by journey ${journeyId}`);
    }
    for (const requirement of scenario.requirements ?? []) {
      if (!(requirement in requirements)) {
        errors.push(`scenario ${scenario.id} unknown requirement ${requirement}`);
      }
    }
    for (const stage of scenario.stages ?? []) {
      const stageId = stage.id ?? "<unknown>";
      const accountable = stage.accountable;
      if (!actors.has(accountable)) {
        errors.push(`stage ${stageId} accountable must reference an actor, found ${accountable}`);
      }
      const raciRoles: Record<string, string[]> = {
        responsible: stage.responsible ?? [],
        consulted: stage.consulted ?? [],
        informed: stage.informed ?? [],
      };
      if (planningRules.requireRaciPerStage) {
        for (const role of Object.keys(raciRoles)) {
          if (!(role in stage)) {
            errors.push(`stage ${stageId} missing explicit RACI role ${role}`);
          }
        }
        if (!raciRoles.responsible.length) {
          errors.push(`stage ${stageId} must name at least one responsible actor`);
        }
      }
      for (const [role, roleActors] of Object.entries(raciRoles)) {
        if (roleActors.length !== new Set(roleActors).size) {
          errors.push(`stage ${stageId} has duplicate ${role} actors`);
        }
        for (const actorId of roleActors) {
          if (!actors.has(actorId)) {
            errors.push(`stage ${stageId} ${role} must reference actors, found ${actorId}`);
          }
        }
      }
      const assignments = new Map<string, Set<string>>();
      if (accountable) {
        if (!assignments.has(accountable)) assignments.set(accountable, new Set());
        assignments.get(accountable)!.add("accountable");
      }
      for (const [role, roleActors] of Object.entries(raciRoles)) {
        for (const actorId of roleActors) {
          if (!assignments.has(actorId)) assignments.set(actorId, new Set());
          assignments.get(actorId)!.add(role);
        }
      }
      for (const [actorId, assignedRoles] of assignments) {
        if (assignedRoles.size > 1 && !setEquals(assignedRoles, new Set(["accountable", "responsible"]))) {
          errors.push(`stage ${stageId} actor ${actorId} has conflicting RACI roles ${[...assignedRoles].sort().join(", ")}`);
        }
      }
      const performers = stage.performedBy ?? [];
      if (!performers.length) {
        errors.push(`stage ${stageId} missing performedBy`);
      }
      for (const performer of performers) {
        if (!(performer in components)) {
          errors.push(`stage ${stageId} unknown performer ${performer}`);
        }
      }
      const text = `${stage.name ?? ""} ${stage.outcome ?? ""}`.toLowerCase();
      const hits = forbiddenTerms.filter((term: string) => text.includes(term));
      if (hits.length) {
        errors.push(`stage ${stageId} leaks technical terms: ${hits.join(", ")}`);
      }
      const stageRequirements = stage.requirements ?? [];
      if (!stageRequirements.length) {
        errors.push(`stage ${stageId} missing direct requirements`);
      }
      for (const requirementId of stageRequirements) {
        if (!(requirementId in requirements)) {
          errors.push(`stage ${stageId} unknown requirement ${requirementId}`);
        } else if (!(scenario.requirements ?? []).includes(requirementId)) {
          errors.push(`stage ${stageId} requirement ${requirementId} is not declared by scenario ${scenario.id}`);
        }
      }
      if (rules.requireRealizationPerStage ?? true) {
        const matches = realizationByStage.get(stageId) ?? [];
        if (matches.length !== 1) {
          errors.push(`stage ${stageId} must have exactly one realization, found ${matches.length}`);
        }
      }
    }
  }

  for (const requirement of Object.values(requirements)) {
    for (const capability of requirement.capabilities ?? []) {
      if (!(capability in index.capabilities)) {
        errors.push(`requirement ${requirement.id} unknown capability ${capability}`);
      }
    }
    for (const scenario of requirement.scenarios ?? []) {
      if (!(scenario in scenarios)) {
        errors.push(`requirement ${requirement.id} unknown scenario ${scenario}`);
      }
    }
  }

  for (const decision of Object.values(decisions)) {
    if (!decision.rationale) errors.push(`decision ${decision.id} missing rationale`);
    if (!decision.status) errors.push(`decision ${decision.id} missing status`);
    if (!(decision.requirements && decision.requirements.length)) {
      warnings.push(`decision ${decision.id} has no requirement trace`);
    }
    if (!(decision.targets && decision.targets.length)) {
      warnings.push(`decision ${decision.id} has no target trace`);
    }
    for (const requirementId of decision.requirements ?? []) {
      if (!(requirementId in requirements)) {
        errors.push(`decision ${decision.id} unknown requirement ${requirementId}`);
      }
    }
    for (const target of decision.targets ?? []) {
      if (!allIds.has(target)) {
        errors.push(`decision ${decision.id} unknown target ${target}`);
      }
    }
    if (planningRules.requireDecisionLifecycle) {
      for (const field of ["context", "alternatives", "consequences", "owner", "reviewTriggers"]) {
        if (!decision[field]) errors.push(`decision ${decision.id} missing lifecycle field ${field}`);
      }
      if (decision.owner && !allIds.has(decision.owner)) {
        errors.push(`decision ${decision.id} has unknown owner ${decision.owner}`);
      }
      if (decision.status === "accepted") {
        if (!decision.approver || !decision.decidedAt) {
          errors.push(`accepted decision ${decision.id} missing approver or decidedAt`);
        } else if (!allIds.has(decision.approver)) {
          errors.push(`decision ${decision.id} has unknown approver ${decision.approver}`);
        }
      }
      for (const evidenceId of decision.evidence ?? []) {
        if (!(evidenceId in index.references)) {
          errors.push(`decision ${decision.id} references unknown evidence ${evidenceId}`);
        }
      }
    }
  }
  if (planningRules.blockAcceptedDecisionsOnAssumptions) {
    const unresolvedAssumptionTargets = new Set<string>();
    for (const assumption of Object.values(index.assumptions)) {
      if (assumption.status === "unverified" || assumption.status === "to-validate") {
        for (const target of assumption.affects ?? []) unresolvedAssumptionTargets.add(target);
      }
    }
    for (const decision of Object.values(decisions)) {
      const blockedTargets = [...new Set(decision.targets ?? [])].filter((target) => unresolvedAssumptionTargets.has(target as string)).sort() as string[];
      if (decision.status === "accepted" && blockedTargets.length) {
        errors.push(`accepted decision ${decision.id} depends on unresolved assumptions affecting ${blockedTargets.join(", ")}`);
      }
    }
  }
  for (const reference of Object.values(index.references)) {
    if (!allIds.has(reference.target)) {
      errors.push(`reference ${reference.id} unknown target ${reference.target}`);
    }
    if (reference.verifiedBy && !allIds.has(reference.verifiedBy)) {
      errors.push(`reference ${reference.id} has unknown verifier ${reference.verifiedBy}`);
    }
    if (reference.status === "verified" && !["verifiedBy", "verifiedAt", "contentHash"].every((field) => reference[field])) {
      errors.push(`verified reference ${reference.id} missing verifier, date, or content hash`);
    }
  }
  for (const assumption of Object.values(index.assumptions)) {
    for (const target of assumption.affects ?? []) {
      if (!allIds.has(target)) {
        errors.push(`assumption ${assumption.id} unknown affected target ${target}`);
      }
    }
    if (planningRules.requireAssumptionLifecycle && (assumption.status === "unverified" || assumption.status === "to-validate")) {
      for (const field of ["owner", "validation", "fallback"]) {
        if (!assumption[field]) errors.push(`assumption ${assumption.id} missing lifecycle field ${field}`);
      }
      if (assumption.owner && !allIds.has(assumption.owner)) {
        errors.push(`assumption ${assumption.id} has unknown owner ${assumption.owner}`);
      }
    }
    for (const evidenceId of assumption.evidence ?? []) {
      if (!(evidenceId in index.references)) {
        errors.push(`assumption ${assumption.id} references unknown evidence ${evidenceId}`);
      }
    }
  }

  for (const realization of Object.values(index.realizations)) {
    const scenarioId = realization.scenario;
    const stageId = realization.stage;
    if (!(scenarioId in scenarios)) {
      errors.push(`realization ${realization.id} unknown scenario ${scenarioId}`);
    }
    if (!(stageId in stages)) {
      errors.push(`realization ${realization.id} unknown stage ${stageId}`);
    } else if (scenarioId && stageOwner[stageId] !== scenarioId) {
      errors.push(`realization ${realization.id} stage ${stageId} belongs to ${stageOwner[stageId]}`);
    }
    const implementations = realization.implementations ?? [];
    if (!implementations.length) {
      errors.push(`realization ${realization.id} has no implementations`);
    }
    for (const implementation of implementations) {
      const component = implementation.component;
      if (!(component in components)) {
        errors.push(`realization ${realization.id} unknown component ${component}`);
      }
      if (!implementation.role || !implementation.why) {
        errors.push(`realization ${realization.id} component ${component} missing role or why`);
      }
      if (!(implementation.decisions && implementation.decisions.length)) {
        errors.push(`realization ${realization.id} component ${component} missing decisions`);
      }
      for (const decision of implementation.decisions ?? []) {
        if (!(decision in decisions)) {
          errors.push(`realization ${realization.id} unknown decision ${decision}`);
        }
      }
    }
    for (const flow of realization.dataFlows ?? []) {
      if (!(flow in flows)) errors.push(`realization ${realization.id} unknown data flow ${flow}`);
    }
    for (const screen of realization.uiScreens ?? []) {
      if (!(screen in screens)) errors.push(`realization ${realization.id} unknown UI screen ${screen}`);
    }
  }

  for (const schema of Object.values(schemas)) {
    if (schema.component && !(schema.component in components)) {
      errors.push(`schema ${schema.id} unknown component ${schema.component}`);
    }
    const fieldIds = new Set<string>();
    for (const field of schema.fields ?? []) {
      const fieldId = field.id;
      if (!fieldId) {
        errors.push(`schema ${schema.id} has field without id`);
      } else if (fieldIds.has(fieldId)) {
        errors.push(`schema ${schema.id} duplicate field ${fieldId}`);
      }
      fieldIds.add(fieldId);
    }
    for (const relation of schema.relationships ?? []) {
      if (!(relation.to in schemas)) {
        errors.push(`schema ${schema.id} unknown related schema ${relation.to}`);
      }
    }
  }

  validateDataverseSemantics(semantic, index, errors, warnings);

  for (const flow of Object.values(flows)) {
    for (const endpoint of ["from", "to"]) {
      if (!(flow[endpoint] in components)) {
        errors.push(`data flow ${flow.id} unknown ${endpoint} ${flow[endpoint]}`);
      }
    }
    for (const via of flow.via ?? []) {
      if (!(via in components)) errors.push(`data flow ${flow.id} unknown via component ${via}`);
    }
    if (!(flow.schemas && flow.schemas.length)) {
      errors.push(`data flow ${flow.id} has no schemas`);
    }
    for (const schemaId of flow.schemas ?? []) {
      if (!(schemaId in schemas)) errors.push(`data flow ${flow.id} unknown schema ${schemaId}`);
    }
    if (flow.scenario && !(flow.scenario in scenarios)) {
      errors.push(`data flow ${flow.id} unknown scenario ${flow.scenario}`);
    }
    if (flow.trigger && !(flow.trigger in triggers)) {
      errors.push(`data flow ${flow.id} unknown trigger ${flow.trigger}`);
    }
    if (flow.stage && !(flow.stage in stages)) {
      errors.push(`data flow ${flow.id} unknown stage ${flow.stage}`);
    }
    if (flow.scenario && (flow.stage in stages) && stageOwner[flow.stage] !== flow.scenario) {
      errors.push(`data flow ${flow.id} stage ${flow.stage} does not belong to scenario ${flow.scenario}`);
    }
    for (const scenarioId of flow.usedByScenarios ?? []) {
      if (!(scenarioId in scenarios)) {
        errors.push(`data flow ${flow.id} unknown usedByScenarios reference ${scenarioId}`);
      }
    }
    for (const stageId of flow.usedByStages ?? []) {
      if (!(stageId in stages)) {
        errors.push(`data flow ${flow.id} unknown usedByStages reference ${stageId}`);
      } else if ((flow.usedByScenarios && flow.usedByScenarios.length) && !(flow.usedByScenarios ?? []).includes(stageOwner[stageId])) {
        errors.push(`data flow ${flow.id} stage ${stageId} belongs to scenario ${stageOwner[stageId]}, which is not in usedByScenarios`);
      }
    }
  }

  const referencedSchemas = new Set<string>();
  for (const flow of Object.values(flows)) {
    for (const schemaId of flow.schemas ?? []) referencedSchemas.add(schemaId);
  }
  for (const screen of Object.values(screens)) {
    for (const binding of screen.dataBindings ?? []) referencedSchemas.add(binding.schema);
  }
  for (const board of Object.values(storyboards)) {
    for (const frame of board.frames ?? []) {
      for (const schemaId of frame.dataSchemas ?? []) referencedSchemas.add(schemaId);
    }
  }
  for (const view of semantic.views ?? []) {
    for (const schemaId of view.schemas ?? []) referencedSchemas.add(schemaId);
  }
  for (const schemaId of Object.keys(schemas)) {
    if (!referencedSchemas.has(schemaId)) {
      warnings.push(`data schema ${schemaId} is not used by a flow, UI binding, storyboard, or data view`);
    }
  }
  const usedChoiceSets = new Set<string>();
  for (const schema of Object.values(schemas)) {
    for (const field of schema.fields ?? []) {
      if (field.choiceSet) usedChoiceSets.add(field.choiceSet);
    }
  }
  for (const choiceSetId of Object.keys(index.choiceSets)) {
    if (!usedChoiceSets.has(choiceSetId)) {
      warnings.push(`choice set ${choiceSetId} is declared but unused`);
    }
  }

  const decisionTargets = new Set<string>();
  for (const decision of Object.values(decisions)) {
    for (const target of decision.targets ?? []) decisionTargets.add(target);
  }
  const realizedComponents = new Set<string>();
  for (const realization of Object.values(index.realizations)) {
    for (const implementation of realization.implementations ?? []) realizedComponents.add(implementation.component);
  }
  const flowComponents = new Set<string>();
  for (const flow of Object.values(flows)) {
    for (const componentId of [flow.from, flow.to, ...(flow.via ?? [])]) flowComponents.add(componentId);
  }
  const uiComponents = new Set<string>();
  for (const screen of Object.values(screens)) uiComponents.add(screen.component);
  const legacyExceptionTargets = new Set<string>();
  for (const exception of Object.values(legacyExceptions)) {
    if (exception.status === "approved" || exception.status === "temporary") {
      for (const componentId of exception.affectedComponents ?? []) legacyExceptionTargets.add(componentId);
    }
  }
  for (const component of Object.values(components)) {
    if (!component.technology) continue;
    if (!component.purpose) {
      errors.push(`technology component ${component.id} missing purpose`);
    }
    const traced = decisionTargets.has(component.id) || realizedComponents.has(component.id)
      || flowComponents.has(component.id) || uiComponents.has(component.id) || legacyExceptionTargets.has(component.id);
    if (!traced) {
      errors.push(`technology component ${component.id} has no trace to a decision, realization, data flow, UI screen, or approved legacy exception`);
    }
  }

  const prototypeText: Record<string, string> = {};
  const prototypeContracts: Record<string, PrototypeContract> = {};
  for (const prototype of Object.values(prototypes)) {
    const uri = prototype.uri ?? "";
    if (uri && !["http://", "https://", "repo://", "docs://"].some((scheme) => uri.startsWith(scheme))) {
      let prototypePath: string;
      try {
        prototypePath = resolvePrototypePath(modelDir, uri);
      } catch (error: any) {
        errors.push(`prototype ${prototype.id} ${error.message}`);
        continue;
      }
      if (!fs.existsSync(prototypePath)) {
        errors.push(`prototype ${prototype.id} missing file ${prototypePath}`);
      } else if ([".html", ".htm"].includes(path.extname(prototypePath).toLowerCase())) {
        prototypeText[prototype.id] = fs.readFileSync(prototypePath, "utf8");
        prototypeContracts[prototype.id] = prototypeContract(prototypeText[prototype.id]);
      }
    }
  }

  for (const screen of Object.values(screens)) {
    if (!(screen.prototype in prototypes)) {
      errors.push(`screen ${screen.id} unknown prototype ${screen.prototype}`);
    }
    if (!(screen.component in components)) {
      errors.push(`screen ${screen.id} unknown component ${screen.component}`);
    }
    for (const actor of screen.actors ?? []) {
      if (!actors.has(actor)) errors.push(`screen ${screen.id} unknown actor ${actor}`);
    }
    for (const binding of screen.dataBindings ?? []) {
      const schemaId = binding.schema;
      if (!(schemaId in schemas)) {
        errors.push(`screen ${screen.id} unknown schema ${schemaId}`);
      } else if (!new Set((schemas[schemaId].fields ?? []).map((f: Dict) => f.id)).has(binding.field)) {
        errors.push(`screen ${screen.id} unknown field ${schemaId}.${binding.field}`);
      }
    }
    const source = prototypeText[screen.prototype] ?? "";
    const contract = prototypeContracts[screen.prototype];
    if (source && contract) {
      const screenElements = contract.elements["data-screen-id"][screen.id] ?? [];
      if (!screenElements.length) {
        errors.push(`prototype for screen ${screen.id} does not contain matching data-screen-id`);
      } else if (screenElements.length > 1) {
        errors.push(`prototype for screen ${screen.id} contains duplicate data-screen-id elements`);
      }
      if (!selectorTargets(screen.selector, "data-screen-id", screen.id)) {
        errors.push(`screen ${screen.id} selector does not target its data-screen-id`);
      }
      if (screenElements.length) {
        const physicalRoute = screenElements[0]["data-route"];
        const validRoutes = new Set([removePrefix(screen.id, "screen-")]);
        if (physicalRoute) validRoutes.add(removePrefix(physicalRoute, "#"));
        if (!validRoutes.has(removePrefix(String(screen.route ?? ""), "#"))) {
          errors.push(`screen ${screen.id} route ${screen.route} does not match its physical prototype route`);
        }
      }
    }
    for (const action of screen.actions ?? []) {
      if (action.stage && !(action.stage in stages)) {
        errors.push(`action ${action.id} unknown stage ${action.stage}`);
      }
      if (action.trigger && !(action.trigger in triggers)) {
        errors.push(`action ${action.id} unknown trigger ${action.trigger}`);
      }
      if (action.invokes && !(action.invokes in components)) {
        errors.push(`action ${action.id} unknown component ${action.invokes}`);
      }
      if (source && contract) {
        const actionElements = contract.elements["data-action-id"][action.id] ?? [];
        if (!actionElements.length) {
          errors.push(`prototype for action ${action.id} does not contain matching data-action-id`);
        } else if (actionElements.length > 1) {
          errors.push(`prototype for action ${action.id} contains duplicate data-action-id elements`);
        }
      }
    }
    if (planningRules.requireUiStates && !(screen.states && screen.states.length)) {
      errors.push(`screen ${screen.id} has no modeled UI states`);
    }
    for (const state of screen.states ?? []) {
      if (source && contract) {
        const stateElements = contract.elements["data-state-id"][state.id] ?? [];
        if (!stateElements.length) {
          errors.push(`prototype for UI state ${state.id} does not contain matching data-state-id`);
        } else if (stateElements.length > 1) {
          errors.push(`prototype for UI state ${state.id} contains duplicate data-state-id elements`);
        }
        if (!selectorTargets(state.selector, "data-state-id", state.id)) {
          errors.push(`UI state ${state.id} selector does not target its data-state-id`);
        }
      }
    }
  }

  for (const storyboard of Object.values(storyboards)) {
    if (!(storyboard.scenario in scenarios)) {
      errors.push(`storyboard ${storyboard.id} unknown scenario ${storyboard.scenario}`);
    }
    if (!(storyboard.prototype in prototypes)) {
      errors.push(`storyboard ${storyboard.id} unknown prototype ${storyboard.prototype}`);
    }
    if (!actors.has(storyboard.actor)) {
      errors.push(`storyboard ${storyboard.id} unknown actor ${storyboard.actor}`);
    }
    const sequences: number[] = [];
    for (const frame of storyboard.frames ?? []) {
      sequences.push(frame.sequence);
      if (!(frame.stage in stages)) {
        errors.push(`storyboard ${storyboard.id} unknown stage ${frame.stage}`);
      }
      if (!(frame.screen in screens)) {
        errors.push(`storyboard ${storyboard.id} unknown screen ${frame.screen}`);
      }
      if (frame.action && !(frame.action in actions)) {
        errors.push(`storyboard ${storyboard.id} unknown action ${frame.action}`);
      } else if (frame.action) {
        const validScreenActions = frame.screen in screens
          ? new Set((screens[frame.screen].actions ?? []).map((item: Dict) => item.id))
          : new Set();
        if (!validScreenActions.has(frame.action)) {
          errors.push(`storyboard ${storyboard.id} action ${frame.action} does not belong to screen ${frame.screen}`);
        }
        const actionStage = actions[frame.action].stage;
        if (actionStage && actionStage !== frame.stage) {
          if (!["attempt", "handoff"].includes(frame.stageAlignment) || !frame.stageAlignmentReason) {
            errors.push(`storyboard ${storyboard.id} action ${frame.action} belongs to stage ${actionStage}, not ${frame.stage}, without explicit attempt or handoff semantics`);
          }
        } else if (frame.stageAlignment) {
          errors.push(`storyboard ${storyboard.id} frame ${frame.sequence} declares unnecessary stageAlignment`);
        }
      }
      if (frame.state && !(frame.state in states)) {
        errors.push(`storyboard ${storyboard.id} unknown UI state ${frame.state}`);
      } else if (frame.state && states[frame.state].screen !== frame.screen) {
        errors.push(`storyboard ${storyboard.id} UI state ${frame.state} does not belong to screen ${frame.screen}`);
      }
      for (const schemaId of frame.dataSchemas ?? []) {
        if (!(schemaId in schemas)) {
          errors.push(`storyboard ${storyboard.id} unknown schema ${schemaId}`);
        }
      }
    }
    const sortedSequences = [...sequences].sort((a, b) => a - b);
    const isOrdered = sequences.every((value, i) => value === sortedSequences[i]);
    if (!isOrdered || sequences.length !== new Set(sequences).size) {
      errors.push(`storyboard ${storyboard.id} frame sequence is not unique and ordered`);
    }
    const scenarioId = storyboard.scenario;
    if (scenarioId in scenarios) {
      const expected = new Set<string>((scenarios[scenarioId].stages ?? []).map((stage: Dict) => stage.id));
      const actual = new Set<string>((storyboard.frames ?? []).map((frame: Dict) => frame.stage));
      const missing = sortedDiff(expected, actual);
      const extra = sortedDiff(actual, expected);
      if (missing.length) {
        errors.push(`storyboard ${storyboard.id} missing scenario stages: ${missing.join(", ")}`);
      }
      if (extra.length) {
        errors.push(`storyboard ${storyboard.id} contains stages from another scenario: ${extra.join(", ")}`);
      }
    }
  }

  const storyboardScenarios = new Set<string>();
  for (const storyboard of Object.values(storyboards)) storyboardScenarios.add(storyboard.scenario);
  for (const scenarioId of Object.keys(scenarios)) {
    if (!storyboardScenarios.has(scenarioId)) {
      errors.push(`scenario ${scenarioId} has no storyboard`);
    }
  }

  let requiredPlan = false;
  let requiredOverview = false;
  const logicViewElements = new Set<string>();
  // Completeness: flag any node placed in a "boxes and arrows" view that is not connected to the
  // rest of the diagram — it renders as a floating box, which almost always means an integrating or
  // containment relationship was never authored. A node counts as connected when it shares a
  // relationship edge with another node in the view, OR it contains / is contained by another node
  // in the view (parent-child nesting). (Built-in rule `view-connectivity`.)
  const allRelationships = semantic.relationships ?? [];
  const reportOrphans = (viewId: string, label: string, nodeIds: string[], explicit?: string[] | null): void => {
    const nodeSet = new Set<string>(nodeIds.filter(Boolean));
    if (nodeSet.size < 2) return;
    const connected = new Set<string>();
    const edges =
      explicit !== undefined && explicit !== null
        ? allRelationships.filter((rel: Dict) => explicit.includes(rel.id))
        : allRelationships.filter((rel: Dict) => nodeSet.has(rel.from) && nodeSet.has(rel.to));
    for (const edge of edges) {
      connected.add(edge.from);
      connected.add(edge.to);
    }
    for (const id of nodeSet) {
      const parent = components[id]?.parent;
      if (parent && nodeSet.has(parent)) {
        connected.add(id);
        connected.add(parent);
      }
    }
    for (const id of nodeSet) {
      if (!connected.has(id)) {
        errors.push(
          `view ${viewId} element ${id} is not connected to anything else in the ${label} — add a relationship or place it in a container`,
        );
      }
    }
  };
  for (const view of semantic.views ?? []) {
    const viewId = view.id ?? "<unknown>";
    const kind = view.type;
    if (!SUPPORTED_VIEW_TYPES.has(kind)) {
      errors.push(`view ${viewId} has unsupported Mermaid view type ${kind}`);
    }
    if (planningRules.requireViewAudiences) {
      if (!(view.audiences && view.audiences.length) || !(view.concerns && view.concerns.length)) {
        errors.push(`view ${viewId} missing audiences or concerns`);
      }
      for (const stakeholderId of view.audiences ?? []) {
        if (!(stakeholderId in stakeholders)) {
          errors.push(`view ${viewId} references unknown stakeholder ${stakeholderId}`);
        }
      }
      for (const concernId of view.concerns ?? []) {
        if (!(concernId in concerns)) {
          errors.push(`view ${viewId} references unknown concern ${concernId}`);
        }
      }
    }
    if (String(view.notation ?? "mermaid").toLowerCase() !== "mermaid"
      || String(view.renderer ?? "mermaid").toLowerCase() !== "mermaid") {
      errors.push(`view ${viewId} must use Mermaid`);
    }
    if (kind === "planTraceability" && view.required) requiredPlan = true;
    if (kind === "solutionOverview" && view.required) {
      requiredOverview = true;
      const primaryCount = (view.groups ?? []).reduce((sum: number, group: Dict) => sum + (group.elements ?? []).length, 0);
      const limit = view.presentation?.maximumPrimaryElements ?? (rules.overviewMaximumPrimaryElements ?? 16);
      if (primaryCount > limit) {
        errors.push(`overview ${viewId} has ${primaryCount} elements, maximum ${limit}`);
      }
    }
    // Completeness: no orphaned node in the "boxes and arrows" container views. Applies to the
    // solution context (actors + solution + external systems), the whole-solution overview (its
    // grouped elements), and the deployment view (tenant, environment group, environments,
    // artifacts, deployments, pipeline). See `reportOrphans` / built-in rule `view-connectivity`.
    if (kind === "solutionContext") {
      reportOrphans(viewId, "solution context", [...(view.actors ?? []), view.system, ...(view.externalSystems ?? [])]);
    }
    if (kind === "solutionOverview") {
      reportOrphans(
        viewId,
        "whole-solution overview",
        (view.groups ?? []).flatMap((group: Dict) => group.elements ?? []),
        view.includeRelationships,
      );
    }
    if (kind === "deployment") {
      reportOrphans(viewId, "deployment view", view.nodes ?? [], view.includeRelationships);
    }
    if (kind === "logicDeterminism") {
      for (const element of view.includeElements ?? []) logicViewElements.add(element);
      for (const componentId of view.includeElements ?? []) {
        if (componentId in components && !components[componentId].logic) {
          errors.push(`logic determinism view ${viewId} includes component without logic metadata ${componentId}`);
        }
      }
    }
    if (view.dynamic) {
      const lineage = view.triggerLineage ?? {};
      if (!lineage.required) {
        errors.push(`dynamic view ${viewId} missing trigger lineage`);
      }
      if (kind !== "capabilityResponsibility" && kind !== "scenarioStoryboard") {
        if (!(lineage.rootTrigger in triggers)) {
          errors.push(`dynamic view ${viewId} has unknown root trigger`);
        }
        if (!(lineage.path && lineage.path.length)) {
          errors.push(`dynamic view ${viewId} has empty lineage`);
        }
        for (const reference of lineage.path ?? []) {
          if (!allIds.has(reference)) {
            errors.push(`dynamic view ${viewId} has unknown lineage element ${reference}`);
          }
        }
      }
    }
    const refFields: [string, string][] = [
      ["actors", "components"], ["externalSystems", "components"], ["nodes", "components"],
      ["includeElements", "components"], ["includeRelationships", "relationships"],
      ["requirements", "requirements"], ["scenarios", "scenarios"], ["schemas", "dataSchemas"],
      ["dataFlows", "dataFlows"], ["storyboards", "storyboards"],
      ["boundaries", "boundaries"], ["crossings", "crossings"],
    ];
    for (const [field, collection] of refFields) {
      for (const reference of view[field] ?? []) {
        if (!(reference in index[collection])) {
          errors.push(`view ${viewId} unknown ${collection} reference ${reference}`);
        }
      }
    }
    if (view.system && !(view.system in components)) {
      errors.push(`view ${viewId} unknown system ${view.system}`);
    }
    if (view.scenario && !(view.scenario in scenarios)) {
      errors.push(`view ${viewId} unknown scenario ${view.scenario}`);
    }
    for (const group of view.groups ?? []) {
      for (const element of group.elements ?? []) {
        if (!(element in components)) {
          errors.push(`view ${viewId} unknown group element ${element}`);
        }
      }
    }
    if (kind === "runtimeSequence") {
      const participants = view.sequence?.participants ?? [];
      for (const participant of view.sequence?.participants ?? []) {
        if (!(participant in components)) {
          errors.push(`view ${viewId} unknown participant ${participant}`);
        }
      }
      for (const message of view.sequence?.messages ?? []) {
        for (const endpoint of ["from", "to"]) {
          if (!participants.includes(message[endpoint])) {
            errors.push(`view ${viewId} sequence message has unknown ${endpoint} participant ${message[endpoint]}`);
          }
        }
      }
    }
  }
  for (const requiredKind of planningRules.requiredViewTypes ?? []) {
    if (!(semantic.views ?? []).some((view: Dict) => view.type === requiredKind)) {
      errors.push(`planning profile requires a ${requiredKind} view`);
    }
  }
  if (!requiredPlan) errors.push("required plan traceability view missing");
  if (!requiredOverview) errors.push("required whole-solution overview missing");
  const declaredLogicComponents = new Set<string>(
    Object.entries(components).filter(([, component]) => component.logic).map(([id]) => id),
  );
  const probabilisticComponents = new Set<string>(
    [...declaredLogicComponents].filter((componentId) => {
      const determinism = (components[componentId].logic ?? {}).determinism;
      return determinism === "probabilistic" || determinism === "hybrid";
    }),
  );
  if (declaredLogicComponents.size) {
    const missingLogicView = sortedDiff(declaredLogicComponents, logicViewElements);
    if (missingLogicView.length) {
      errors.push(`logic determinism view missing declared logic components: ${missingLogicView.join(", ")}`);
    }
  }
  if (probabilisticComponents.size) {
    const realizedComponentsByStage = new Map<string, string[]>();
    for (const realization of semantic.realizations ?? []) {
      for (const implementation of realization.implementations ?? []) {
        const key = implementation.component;
        if (!realizedComponentsByStage.has(key)) realizedComponentsByStage.set(key, []);
        realizedComponentsByStage.get(key)!.push(realization.stage);
      }
    }
    for (const componentId of [...probabilisticComponents].sort()) {
      if (!(realizedComponentsByStage.get(componentId)?.length)) {
        errors.push(`probabilistic component ${componentId} has no realized stage for RACI traceability`);
      }
      const guards = new Set<string>((components[componentId].logic ?? {}).guardComponents ?? []);
      const missingGuards = sortedDiff(guards, logicViewElements);
      if (missingGuards.length) {
        errors.push(`logic determinism view missing guards for ${componentId}: ${missingGuards.join(", ")}`);
      }
    }
  }

  for (const boundary of Object.values(index.boundaries)) {
    for (const reference of boundary.contains ?? []) {
      if (!(reference in components)) {
        errors.push(`boundary ${boundary.id} unknown component ${reference}`);
      }
    }
  }
  for (const crossing of Object.values(index.crossings)) {
    if (!(crossing.edge in relationships)) {
      errors.push(`crossing ${crossing.id} unknown edge`);
    }
    if (!(crossing.boundary in index.boundaries)) {
      errors.push(`crossing ${crossing.id} unknown boundary`);
    }
    if (!(crossing.authentication ?? {}).method) {
      errors.push(`crossing ${crossing.id} missing authentication`);
    }
    if (!(crossing.authorization ?? {}).model) {
      errors.push(`crossing ${crossing.id} missing authorization`);
    }
    if (!(crossing.identity ?? {}).effectiveIdentity) {
      errors.push(`crossing ${crossing.id} missing effective identity`);
    }
    for (const flow of crossing.dataFlows ?? []) {
      if (!(flow in flows)) errors.push(`crossing ${crossing.id} unknown data flow ${flow}`);
    }
  }
  const businessUnits = index.businessUnits;
  const securityRoles = index.securityRoles;
  const teams = index.teams;
  if (Object.keys(businessUnits).length) {
    const roots = Object.values(businessUnits).filter((unit) => !unit.parent);
    if (roots.length !== 1) {
      errors.push(`business units require exactly one root, found ${roots.length}`);
    }
    for (const unit of Object.values(businessUnits)) {
      const parent = unit.parent;
      if (parent && !(parent in businessUnits)) {
        errors.push(`business unit ${unit.id} unknown parent ${parent}`);
      }
      const chain = new Set<string>();
      let cursor = parent;
      while (cursor) {
        if (cursor === unit.id || chain.has(cursor)) {
          errors.push(`business unit ${unit.id} has a cyclic parent chain`);
          break;
        }
        chain.add(cursor);
        cursor = (businessUnits[cursor] ?? {}).parent;
      }
    }
  }
  for (const role of Object.values(securityRoles)) {
    for (const privilege of role.tablePrivileges ?? []) {
      if (!(privilege.schema in schemas)) {
        errors.push(`security role ${role.id} references unknown table ${privilege.schema}`);
      }
    }
  }
  for (const team of Object.values(teams)) {
    const membership = team.membership ?? {};
    if (membership.source === "entraGroup" && !membership.entraGroup) {
      errors.push(`team ${team.id} declares an Entra group source without naming the group`);
    } else if (membership.source !== "entraGroup") {
      warnings.push(`team ${team.id} is not backed by a Microsoft Entra ID group; prefer Entra group teams that carry roles`);
    }
    if (team.teamType === "access" && (team.roleAssignments && team.roleAssignments.length)) {
      errors.push(`access team ${team.id} must not carry security role assignments`);
    }
    for (const assignment of team.roleAssignments ?? []) {
      if (!(assignment.role in securityRoles)) {
        errors.push(`team ${team.id} references unknown security role ${assignment.role}`);
      }
      if (!(assignment.businessUnit in businessUnits)) {
        errors.push(`team ${team.id} references unknown business unit ${assignment.businessUnit}`);
      }
    }
  }
  for (const [schemaId, schema] of Object.entries(schemas)) {
    const ownershipType = schema.ownershipType;
    const owningUnit = schema.owningBusinessUnit;
    const owningTeam = schema.owningTeam;
    if (owningUnit && !(owningUnit in businessUnits)) {
      errors.push(`data schema ${schemaId} references unknown owning business unit ${owningUnit}`);
    }
    if (owningTeam && !(owningTeam in teams)) {
      errors.push(`data schema ${schemaId} references unknown owning team ${owningTeam}`);
    }
    if (ownershipType === "organization" && (owningUnit || owningTeam)) {
      errors.push(`organization-owned data schema ${schemaId} must not declare an owning business unit or team`);
    }
    if (ownershipType === "team" && !owningTeam) {
      errors.push(`team-owned data schema ${schemaId} must declare an owning team`);
    }
  }
  if (planningRules.requireExternalCrossingCoverage) {
    const crossingFlows = new Set<string>();
    for (const crossing of Object.values(index.crossings)) {
      for (const flowId of crossing.dataFlows ?? []) crossingFlows.add(flowId);
    }
    for (const flow of Object.values(flows)) {
      if ([flow.from, flow.to].some((endpoint) => externalComponents.has(endpoint)) && !crossingFlows.has(flow.id)) {
        errors.push(`external data flow ${flow.id} has no security crossing`);
      }
    }
  }

  if (rules.forbidSingleItemLeafFolders ?? true) {
    const directories: string[] = [];
    const walkDirs = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          const full = path.join(dir, entry.name);
          directories.push(full);
          walkDirs(full);
        }
      }
    };
    walkDirs(modelDir);
    directories.sort((a, b) => {
      const ka = process.platform === "win32" ? a.replace(/\\/g, "/").toLowerCase() : a;
      const kb = process.platform === "win32" ? b.replace(/\\/g, "/").toLowerCase() : b;
      return ka < kb ? -1 : ka > kb ? 1 : 0;
    });
    for (const directory of directories) {
      const entries = fs.readdirSync(directory, { withFileTypes: true });
      const directYaml = entries.filter((entry) => entry.isFile() && entry.name.endsWith(".yaml"));
      const directDirs = entries.filter((entry) => entry.isDirectory());
      if (directYaml.length === 1 && !directDirs.length) {
        errors.push(`single-item leaf folder is redundant: ${path.relative(modelDir, directory)}`);
      }
    }
  }

  for (const { path: docPath, document: rawDocument } of loadedDocs) {
    for (const finding of [...new Set(legacyReferences(rawDocument))].sort()) {
      errors.push(`legacy PlantUML or UML setting in ${docPath}: ${finding}`);
    }
  }
  for (const finding of [...new Set(legacyReferences(profileDocument))].sort()) {
    errors.push(`legacy PlantUML or UML setting in profile: ${finding}`);
  }

  for (const assumption of semantic.assumptions ?? []) {
    if (assumption.status === "unverified" || assumption.status === "to-validate") {
      warnings.push(`assumption ${assumption.id} remains ${assumption.status}`);
    }
  }
  return { errors, warnings };
}
