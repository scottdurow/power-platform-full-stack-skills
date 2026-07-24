import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { copyModel, loadYaml, run, saveYaml } from "./common.mjs";

test("generator required name fails shape validation", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const capPath = path.join(model, "purpose", "capabilities.yaml");
  const document = loadYaml(capPath);
  delete document.capabilities[0].name;
  saveYaml(capPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("'name' is a required property"));
});

test("missing relationship target fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const relPath = path.join(model, "architecture", "relationships.yaml");
  const document = loadYaml(relPath);
  document.relationships[0].to = "component-does-not-exist";
  saveYaml(relPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("missing target component-does-not-exist"));
});

test("solution context flags an external system with no link to the solution", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const relPath = path.join(model, "architecture", "relationships.yaml");
  const document = loadYaml(relPath);
  // Remove the only relationship connecting Microsoft 365 to the solution in the context view.
  document.relationships = document.relationships.filter((r) => r.id !== "service-integrates-m365");
  saveYaml(relPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("system-m365 is not connected"));
});

test("deployment view flags a node with no connection or containment", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const viewPath = path.join(model, "views", "view-deployment.yaml");
  const document = loadYaml(viewPath);
  // Add a component that has no relationship or parent/child link to the deployment topology.
  document.views[0].nodes.push("identity-tenant-external");
  saveYaml(viewPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("identity-tenant-external is not connected"));
});

test("missing view schema fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const viewPath = path.join(model, "views", "view-dataverse-erd.yaml");
  const document = loadYaml(viewPath);
  document.views[0].schemas.push("schema-does-not-exist");
  saveYaml(viewPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("unknown dataSchemas reference schema-does-not-exist"));
});

test("required data flow view cannot be empty", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const viewPath = path.join(model, "views", "view-contractor-data-flow.yaml");
  const document = loadYaml(viewPath);
  document.views[0].dataFlows = [];
  saveYaml(viewPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("should be non-empty"));
});

test("invalid provenance date fails format validation", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const modelYamlPath = path.join(model, "model.yaml");
  const document = loadYaml(modelYamlPath);
  document.model.provenance.reviewedAt = "not-a-date";
  saveYaml(modelYamlPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("is not a 'date'"));
});

test("scenario journey must exist", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const scenarioPath = path.join(model, "purpose", "scenarios", "scenario-submit-repair.yaml");
  const document = loadYaml(scenarioPath);
  document.scenarios[0].journey = "journey-does-not-exist";
  saveYaml(scenarioPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("scenario scenario-submit-repair unknown journey journey-does-not-exist"));
});

test("trigger actor and source must exist", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const triggerPath = path.join(model, "purpose", "triggers.yaml");
  const document = loadYaml(triggerPath);
  document.triggers[0].actor = "actor-does-not-exist";
  document.triggers[1].source = "component-does-not-exist";
  saveYaml(triggerPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("references unknown actor actor-does-not-exist"));
  assert.ok(result.stdout.includes("references unknown source component component-does-not-exist"));
});

test("lifecycle state field and failure state must exist", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const statePath = path.join(model, "purpose", "state-models.yaml");
  const document = loadYaml(statePath);
  document.stateModels[0].stateField = "field-does-not-exist";
  document.stateModels[0].transitions[0].failureState = "state-does-not-exist";
  saveYaml(statePath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("references unknown state field"));
  assert.ok(result.stdout.includes("has unknown failure state state-does-not-exist"));
});

test("risk asset and controls must exist", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const riskPath = path.join(model, "governance", "quality-and-risks.yaml");
  const document = loadYaml(riskPath);
  document.risks[0].asset = "asset-does-not-exist";
  document.risks[0].controls = ["control-does-not-exist"];
  saveYaml(riskPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("has unknown asset asset-does-not-exist"));
  assert.ok(result.stdout.includes("has unknown control control-does-not-exist"));
});

test("external contract requires complete safety semantics", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const contractPath = path.join(model, "architecture", "contracts.yaml");
  const document = loadYaml(contractPath);
  const contract = document.contracts.find((item) => item.id === "contract-contractor-scheduling");
  for (const field of ["version", "authentication", "sourceReference", "assumptions"]) {
    delete contract[field];
  }
  const operation = contract.operations[0];
  for (const field of ["errors", "timeout", "retry", "idempotency"]) {
    delete operation[field];
  }
  saveYaml(contractPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("external contract contract-contractor-scheduling missing version"));
  assert.ok(result.stdout.includes("external contract contract-contractor-scheduling missing authentication"));
  assert.ok(result.stdout.includes("has no source evidence or explicit assumptions"));
  for (const field of ["errors", "timeout", "retry", "idempotency"]) {
    assert.ok(result.stdout.includes(`missing ${field} semantics`));
  }
});

test("validation rule requires known implementation", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const rulesPath = path.join(model, "governance", "validation-rules.yaml");
  const document = loadYaml(rulesPath);
  document.validationRules[0].implementation = "always-fail";
  saveYaml(rulesPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("has unknown implementation always-fail"));
});

test("screen route and selectors must match physical prototype", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const interfacesPath = path.join(model, "ui", "interfaces.yaml");
  const document = loadYaml(interfacesPath);
  const screen = document.uiScreens[0];
  screen.route = "#route-does-not-exist";
  screen.selector = '[data-screen-id="screen-does-not-exist"]';
  screen.states[0].selector = '[data-state-id="state-does-not-exist"]';
  saveYaml(interfacesPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("selector does not target its data-screen-id"));
  assert.ok(result.stdout.includes("does not match its physical prototype route"));
  assert.ok(result.stdout.includes("selector does not target its data-state-id"));
});

test("cross stage storyboard action requires explicit semantics", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const storyboardPath = path.join(model, "ui", "storyboards.yaml");
  const document = loadYaml(storyboardPath);
  const frame = document.storyboards[0].frames[0];
  frame.stage = "stage-prepare-triage";
  frame.action = "action-submit-repair";
  saveYaml(storyboardPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("without explicit attempt or handoff semantics"));
});

test("scenario without storyboard fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const storyboardPath = path.join(model, "ui", "storyboards.yaml");
  const document = loadYaml(storyboardPath);
  document.storyboards = document.storyboards.filter(
    (storyboard) => storyboard.scenario !== "scenario-submit-repair",
  );
  saveYaml(storyboardPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("scenario scenario-submit-repair has no storyboard"));
});

test("duplicate stage id fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const scenarioPath = path.join(model, "purpose", "scenarios", "scenario-submit-repair.yaml");
  const document = loadYaml(scenarioPath);
  document.scenarios[0].stages[1].id = "stage-capture-repair";
  saveYaml(scenarioPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("duplicate id stage-capture-repair"));
});

test("duplicate action id fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const interfacesPath = path.join(model, "ui", "interfaces.yaml");
  const document = loadYaml(interfacesPath);
  document.uiScreens[1].actions[0].id = "action-submit-repair";
  saveYaml(interfacesPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("duplicate id action-submit-repair"));
});

test("nested record id cannot collide with top level record", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const contractPath = path.join(model, "architecture", "contracts.yaml");
  const document = loadYaml(contractPath);
  document.contracts[0].operations[0].id = "cap-tenant-intake";
  saveYaml(contractPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("duplicate id cap-tenant-intake used by capabilities and contractOperations"));
});

test("lifecycle state ids are globally unique", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const statePath = path.join(model, "purpose", "state-models.yaml");
  const document = loadYaml(statePath);
  document.stateModels[0].states[0].id = "cap-tenant-intake";
  saveYaml(statePath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("duplicate id cap-tenant-intake"));
});

test("duplicate yaml key is rejected", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const capPath = path.join(model, "purpose", "capabilities.yaml");
  const source = fs.readFileSync(capPath, "utf-8");
  fs.writeFileSync(
    capPath,
    source.replace("  name: Tenant repair intake", "  name: First name\n  name: Tenant repair intake"),
    "utf-8",
  );

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stderr.includes("found duplicate key 'name'"));
});

test("mermaid node id collision fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const capPath = path.join(model, "purpose", "capabilities.yaml");
  const document = loadYaml(capPath);
  document.capabilities.push({
    id: "cap_tenant_intake",
    name: "Colliding capability",
    description: "Uses a distinct valid ID that would collapse to the same Mermaid identifier.",
  });
  saveYaml(capPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("Mermaid node ID collision between"));
  assert.ok(result.stdout.includes("cap-tenant-intake"));
  assert.ok(result.stdout.includes("cap_tenant_intake"));
});
