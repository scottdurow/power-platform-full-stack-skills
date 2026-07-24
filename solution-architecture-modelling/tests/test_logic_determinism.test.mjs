import { test } from "node:test";
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import fs from "node:fs";
import path from "node:path";

import { EXAMPLE, ROOT, copyModel, loadYaml, run, saveYaml, tempDir } from "./common.mjs";
import { loadModel } from "../dist/model.js";

test("probabilistic agent requires explicit logic metadata", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const componentPath = path.join(model, "architecture", "components", "tenant-repairs-solution.yaml");
  const document = loadYaml(componentPath);
  const agent = document.components[0].components.find((item) => item.id === "agent-repair-triage");
  delete agent.logic;
  saveYaml(componentPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(
    result.stdout.includes(
      "probabilistic-capable component agent-repair-triage must declare logic determinism explicitly",
    ),
  );
});

test("ai component cannot claim deterministic custom code", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const componentPath = path.join(model, "architecture", "components", "tenant-repairs-solution.yaml");
  const document = loadYaml(componentPath);
  const agent = document.components[0].components.find((item) => item.id === "agent-repair-triage");
  agent.logic.determinism = "deterministic";
  agent.logic.mechanism = "custom-code";
  saveYaml(componentPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("AI-capable component agent-repair-triage cannot declare deterministic logic"));
});

for (const [componentType, componentId] of [
  ["aiBuilderPrompt", "prompt-ai-builder-classification"],
  ["foundryAgent", "agent-foundry-specialist"],
]) {
  test(`ai builder and foundry components require logic metadata (${componentType})`, (t) => {
    const { model, cleanup } = copyModel();
    t.after(cleanup);
    const componentPath = path.join(model, "architecture", "components", "tenant-repairs-solution.yaml");
    const document = loadYaml(componentPath);
    document.components.push({
      id: componentId,
      type: componentType,
      name: `Test ${componentType}`,
      purpose: "Exercise explicit probabilistic logic validation.",
      technology: { platform: "Microsoft", product: componentType },
    });
    saveYaml(componentPath, document);

    const result = run("validate", model);

    assert.notStrictEqual(result.returncode, 0);
    assert.ok(
      result.stdout.includes(
        `probabilistic-capable component ${componentId} must declare logic determinism explicitly`,
      ),
    );
  });
}

test("probabilistic logic requires view and deterministic guard", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const componentPath = path.join(model, "architecture", "components", "tenant-repairs-solution.yaml");
  const document = loadYaml(componentPath);
  const agent = document.components[0].components.find((item) => item.id === "agent-repair-triage");
  agent.logic.guardComponents = ["workflow-build-triage-pack"];
  saveYaml(componentPath, document);
  const viewPath = path.join(model, "views", "view-logic-determinism.yaml");
  const view = loadYaml(viewPath);
  view.views[0].includeElements = view.views[0].includeElements.filter((item) => item !== "agent-repair-triage");
  saveYaml(viewPath, view);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("guard workflow-build-triage-pack must declare deterministic logic"));
  assert.ok(
    result.stdout.includes("logic determinism view missing declared logic components: agent-repair-triage"),
  );
});

test("probabilistic guard requires matching guard relationship", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const componentPath = path.join(model, "architecture", "components", "tenant-repairs-solution.yaml");
  const document = loadYaml(componentPath);
  const root = document.components[0];
  const agent = root.components.find((item) => item.id === "agent-repair-triage");
  const telemetry = root.components.find((item) => item.id === "telemetry-repair-service");
  telemetry.logic = {
    determinism: "deterministic",
    mechanism: "custom-code",
    description: "Collects telemetry but does not guard triage proposals.",
    humanReview: "not-required",
  };
  agent.logic.guardComponents = ["telemetry-repair-service"];
  saveYaml(componentPath, document);
  const viewPath = path.join(model, "views", "view-logic-determinism.yaml");
  const view = loadYaml(viewPath);
  view.views[0].includeElements.push("telemetry-repair-service");
  saveYaml(viewPath, view);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("guardComponents do not match guard relationships"));
});

test("unrelated existing test cannot satisfy ai evaluation", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const componentPath = path.join(model, "architecture", "components", "tenant-repairs-solution.yaml");
  const document = loadYaml(componentPath);
  const agent = document.components[0].components.find((item) => item.id === "agent-repair-triage");
  agent.logic.evaluationRefs = ["test-deployment-promotion"];
  saveYaml(componentPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(
    result.stdout.includes("evaluation test-deployment-promotion does not evaluate component agent-repair-triage"),
  );
});

test("guard relationship must match output contract", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const relPath = path.join(model, "architecture", "relationships.yaml");
  const document = loadYaml(relPath);
  const guard = document.relationships.find(
    (item) => item.type === "guards" && item.to === "agent-repair-triage",
  );
  guard.guard.outputContract = "schema-work-order";
  saveYaml(relPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("output contract does not match agent-repair-triage"));
});

test("guard must follow guarded component on enforcement path", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const flowsPath = path.join(model, "data", "flows.yaml");
  const document = loadYaml(flowsPath);
  const flow = document.dataFlows.find((item) => item.id === "dataflow-agent-triage-output");
  flow.via = ["workflow-request-review", "workflow-build-triage-pack"];
  saveYaml(flowsPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(
    result.stdout.includes(
      "guard relationship review-workflow-guards-triage-pack guard must follow guarded component workflow-build-triage-pack",
    ),
  );
});

test("reference evaluation evidence must be verified and target component", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const componentPath = path.join(model, "architecture", "components", "tenant-repairs-solution.yaml");
  const document = loadYaml(componentPath);
  const agent = document.components[0].components.find((item) => item.id === "agent-repair-triage");
  agent.logic.evaluationRefs = ["REF-005"];
  saveYaml(componentPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("evaluation reference REF-005 is not verified"));
  assert.ok(result.stdout.includes("evaluation reference REF-005 targets workflow-dispatch-contractor"));
});

test("generated logic view has glow flags and raci trace", (t) => {
  const { dir, cleanup } = tempDir();
  t.after(cleanup);
  const output = path.join(dir, "generated");
  const result = run("generate", EXAMPLE, "--out", output);

  assert.strictEqual(result.returncode, 0, result.stdout + result.stderr);
  const view = JSON.parse(
    fs.readFileSync(path.join(output, "views", "view-logic-determinism.view.json"), "utf-8"),
  );
  assert.strictEqual(view.kind, "logicDeterminism");
  const mermaid = fs.readFileSync(path.join(output, "mermaid", "view-logic-determinism.mmd"), "utf-8");
  assert.ok(mermaid.includes(":::probabilistic"));
  assert.ok(mermaid.includes("deterministically guarded by"));
  assert.ok(mermaid.includes("R:"));
  const payload = JSON.parse(fs.readFileSync(path.join(output, "model.json"), "utf-8"));
  const logicView = payload.views.find((item) => item.kind === "logicDeterminism");
  const agent = logicView.projection.nodes.find((item) => item.id === "agent-repair-triage");
  const stage = logicView.projection.nodes.find((item) => item.id === "stage-prepare-triage");
  assert.strictEqual(agent.logicDeterminism, "probabilistic");
  assert.ok(stage.traceIds.includes("actor-repairs-service-owner"));
  assert.ok(stage.traceIds.includes("actor-repair-coordinator"));
});

test("mcp widget can be explicitly deterministic", () => {
  const { model: document } = loadModel(path.join(ROOT, "examples", "trade-finance", "model"));
  const component = document.semanticModel.components.find((item) => item.id === "widget-transaction-brief");

  assert.strictEqual(component.logic.determinism, "deterministic");
  assert.strictEqual(component.logic.mechanism, "custom-code");
});
