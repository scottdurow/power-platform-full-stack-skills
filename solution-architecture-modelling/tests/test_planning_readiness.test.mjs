import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

import { EXAMPLE, copyModel, globYaml, loadYaml, run, saveYaml } from "./common.mjs";

const isSubset = (subset, superset) => [...subset].every((item) => superset.has(item));

test("example has complete raci for every scenario stage", () => {
  const actors = new Set(
    loadYaml(path.join(EXAMPLE, "architecture", "components", "actors.yaml")).components.map((item) => item.id),
  );
  const stages = [];
  for (const file of globYaml(path.join(EXAMPLE, "purpose", "scenarios"))) {
    for (const scenario of loadYaml(file).scenarios ?? []) {
      for (const stage of scenario.stages ?? []) {
        stages.push(stage);
      }
    }
  }

  assert.strictEqual(stages.length, 24);
  for (const stage of stages) {
    assert.ok(stage.responsible && stage.responsible.length, stage.id);
    assert.ok(actors.has(stage.accountable), stage.id);
    assert.ok("consulted" in stage, stage.id);
    assert.ok("informed" in stage, stage.id);
    for (const role of ["responsible", "consulted", "informed"]) {
      assert.ok(stage[role].every((item) => actors.has(item)), `${stage.id} ${role}`);
    }
  }
});

test("missing explicit raci role fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const scenarioPath = path.join(model, "purpose", "scenarios", "scenario-submit-repair.yaml");
  const document = loadYaml(scenarioPath);
  delete document.scenarios[0].stages[0].consulted;
  saveYaml(scenarioPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("stage stage-capture-repair missing explicit RACI role consulted"));
});

test("non actor or conflicting raci assignment fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const scenarioPath = path.join(model, "purpose", "scenarios", "scenario-submit-repair.yaml");
  const document = loadYaml(scenarioPath);
  const stage = document.scenarios[0].stages[0];
  stage.responsible = ["portal-spa-client"];
  stage.informed = ["actor-tenant"];
  saveYaml(scenarioPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("responsible must reference actors, found portal-spa-client"));
  assert.ok(result.stdout.includes("actor actor-tenant has conflicting RACI roles accountable, informed"));
});

test("example uses only modern power platform surfaces", () => {
  const components = [];
  for (const file of globYaml(path.join(EXAMPLE, "architecture", "components"))) {
    components.push(...(loadYaml(file).components ?? []));
  }

  function* flatten(items) {
    for (const item of items) {
      yield item;
      yield* flatten(item.components ?? []);
    }
  }

  const flattened = [...flatten(components)];
  const prohibitedTypes = new Set(["canvasApp", "customPage", "agentFlow", "cloudFlow"]);
  const prohibitedTerms = ["power fx", "canvas app", "custom page", "agent flow", "power automate"];

  for (const item of flattened) {
    assert.ok(!prohibitedTypes.has(item.type));
  }
  for (const component of flattened) {
    const technology = Object.values(component.technology ?? {})
      .map(String)
      .join(" ")
      .toLowerCase();
    assert.ok(!prohibitedTerms.some((term) => technology.includes(term)), component.id);
  }
  const workflowIds = new Set(
    flattened.filter((item) => item.type === "copilotStudioWorkflow").map((item) => item.id),
  );
  assert.deepStrictEqual(
    workflowIds,
    new Set([
      "workflow-build-triage-pack",
      "workflow-request-review",
      "workflow-dispatch-contractor",
      "workflow-notify-tenant",
      "workflow-safeguarding-escalation",
      "workflow-data-rights",
      "workflow-service-recovery",
    ]),
  );
});

test("example contains complex review scenarios", () => {
  const scenarioIds = new Set();
  for (const file of globYaml(path.join(EXAMPLE, "purpose", "scenarios"))) {
    for (const scenario of loadYaml(file).scenarios ?? []) {
      scenarioIds.add(scenario.id);
    }
  }
  const storyboards = loadYaml(path.join(EXAMPLE, "ui", "storyboards.yaml")).storyboards;
  const storyboardScenarios = new Set(storyboards.map((item) => item.scenario));
  const tests = loadYaml(path.join(EXAMPLE, "governance", "test-cases.yaml")).testCases;
  const usabilityScenarios = new Set(
    tests.filter((item) => item.type === "usability").map((item) => item.scenario),
  );
  const expected = new Set([
    "scenario-safeguarding-escalation",
    "scenario-contractor-outage",
    "scenario-tenant-data-request",
  ]);

  assert.ok(isSubset(expected, scenarioIds));
  assert.ok(isSubset(expected, storyboardScenarios));
  assert.ok(isSubset(expected, usabilityScenarios));
});

test("prohibited new design component requires legacy exception", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const componentPath = path.join(model, "architecture", "components", "tenant-repairs-solution.yaml");
  const document = loadYaml(componentPath);
  document.components.push({
    id: "legacy-canvas-intake",
    type: "canvasApp",
    name: "Legacy Intake",
    purpose: "Exercise the technology policy.",
    technology: { platform: "Microsoft Power Platform", product: "Canvas App", pattern: "Power Fx" },
  });
  saveYaml(componentPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("uses prohibited new-design technology"));
  assert.ok(result.stdout.includes("without an approved legacy exception"));
});

test("approved legacy exception requires retirement contract and passes", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const componentPath = path.join(model, "architecture", "components", "tenant-repairs-solution.yaml");
  const document = loadYaml(componentPath);
  document.components.push({
    id: "legacy-canvas-intake",
    type: "canvasApp",
    name: "Legacy Intake",
    purpose: "Retain an existing production dependency until migration.",
    technology: { platform: "Microsoft Power Platform", product: "Canvas App", pattern: "Power Fx" },
  });
  saveYaml(componentPath, document);
  const exceptionPath = path.join(model, "governance", "legacy-exceptions.yaml");
  saveYaml(exceptionPath, {
    legacyExceptions: [
      {
        id: "legacy-exception-canvas-intake",
        technology: "Canvas App with Power Fx",
        affectedComponents: ["legacy-canvas-intake"],
        reason: "An existing production application cannot be replaced within the current release window.",
        owner: "stakeholder-service-owner",
        replacement: "Power Pages code-first SPA",
        retirementPlan:
          "Run both surfaces during migration, reconcile records, then remove the Canvas App from the managed solution.",
        targetDate: "2027-03-31",
        status: "approved",
      },
    ],
  });

  const result = run("validate", model);

  assert.strictEqual(result.returncode, 0, result.stdout + result.stderr);
});

test("example models domain lifecycle prerequisites", () => {
  const flows = loadYaml(path.join(EXAMPLE, "data", "flows.yaml")).dataFlows;
  const flowById = Object.fromEntries(flows.map((item) => [item.id, item]));
  const realizations = loadYaml(path.join(EXAMPLE, "realizations.yaml")).realizations;
  const realizationById = Object.fromEntries(realizations.map((item) => [item.id, item]));
  const stateModels = loadYaml(path.join(EXAMPLE, "purpose", "state-models.yaml")).stateModels;
  const transitionById = {};
  for (const stateModel of stateModels) {
    for (const transition of stateModel.transitions) {
      transitionById[transition.id] = transition;
    }
  }

  assert.strictEqual(flowById["dataflow-human-triage-decision"].operation, "create");
  assert.strictEqual(flowById["dataflow-tenant-sync"].to, "table-tenant");
  assert.ok(realizationById["realize-assess-emergency"].dataFlows.includes("dataflow-emergency-work-order-draft"));
  assert.ok(realizationById["realize-book-contractor"].dataFlows.includes("dataflow-dispatch-attempt-audit"));
  assert.strictEqual(
    transitionById["transition-record-work-order-failure"].trigger,
    "trigger-contractor-dispatch-failed",
  );
  assert.strictEqual(
    transitionById["transition-retry-work-order-dispatch"].trigger,
    "trigger-coordinator-retries-dispatch",
  );
});

test("uncovered acceptance criterion fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const testsPath = path.join(model, "governance", "test-cases.yaml");
  const document = loadYaml(testsPath);
  for (const testCase of document.testCases) {
    testCase.acceptanceCriteria = (testCase.acceptanceCriteria ?? []).filter((item) => item !== "AC-INTAKE-001");
  }
  saveYaml(testsPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("acceptance criterion AC-INTAKE-001 has no test case"));
});

test("storyboard without usability test fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const testsPath = path.join(model, "governance", "test-cases.yaml");
  const document = loadYaml(testsPath);
  document.testCases = document.testCases.filter((item) => item.id !== "test-usability-standard-dispatch");
  saveYaml(testsPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("storyboard storyboard-dispatch-standard has no usability test case"));
});

test("quality scenario without fitness check fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const qualityPath = path.join(model, "governance", "quality-and-risks.yaml");
  const document = loadYaml(qualityPath);
  document.fitnessChecks = document.fitnessChecks.filter(
    (item) => item.qualityScenario !== "quality-intake-usability",
  );
  saveYaml(qualityPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("quality scenario quality-intake-usability has no fitness check"));
});

test("external flow without crossing fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const crossingsPath = path.join(model, "security", "crossings.yaml");
  const document = loadYaml(crossingsPath);
  document.crossings = document.crossings.filter((item) => item.id !== "crossing-property-sync");
  saveYaml(crossingsPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("external data flow dataflow-property-sync has no security crossing"));
});

test("accepted decision blocked by assumption fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const decisionsPath = path.join(model, "governance", "decisions.yaml");
  const document = loadYaml(decisionsPath);
  const decision = document.decisions.find((item) => item.id === "ADR-004");
  decision.status = "accepted";
  decision.approver = "actor-repairs-service-owner";
  decision.decidedAt = "2026-07-13";
  saveYaml(decisionsPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("accepted decision ADR-004 depends on unresolved assumptions"));
});

test("artifact dependency cycle fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const implementationPath = path.join(model, "architecture", "implementation.yaml");
  const document = loadYaml(implementationPath);
  const artifact = document.implementationArtifacts.find((item) => item.id === "artifact-prototype");
  artifact.dependsOn = ["artifact-portal-client"];
  saveYaml(implementationPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("implementation artifact dependency cycle"));
});

test("choice without stable numeric values fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const choicesPath = path.join(model, "data", "choices.yaml");
  const document = loadYaml(choicesPath);
  document.choiceSets[0].values[0] = "Draft";
  saveYaml(choicesPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("choice set choice-repair-status must use stable numeric values"));
});

test("dataverse field without physical name fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const schemasPath = path.join(model, "data", "schemas.yaml");
  const document = loadYaml(schemasPath);
  const tenant = document.dataSchemas.find((item) => item.id === "schema-tenant");
  delete tenant.fields[1].logicalName;
  saveYaml(schemasPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("field externalIdentitySubject missing logicalName"));
});

test("secret environment variable with default fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const settingsPath = path.join(model, "architecture", "deployment-settings.yaml");
  const document = loadYaml(settingsPath);
  const secret = document.deploymentSettings[0].environmentVariables.find(
    (item) => item.schemaName === "nsh_ApplicationInsightsConnectionString",
  );
  secret.defaultValue = "not-a-real-secret";
  saveYaml(settingsPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(
    result.stdout.includes(
      "secret variable nsh_ApplicationInsightsConnectionString must not have a default value",
    ),
  );
});

test("sarif warning has source location", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const result = run("lint", model, "--format", "sarif");
  const document = JSON.parse(result.stdout);
  const first = document.runs[0].results[0];

  assert.ok("locations" in first);
  const location = first.locations[0].physicalLocation;
  assert.ok(location.region.startLine > 0);
  assert.ok(location.artifactLocation.uri.endsWith("quality-and-risks.yaml"));
});
