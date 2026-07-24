import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { ROOT, run, tempDir } from "./common.mjs";
import { loadModel } from "../dist/model.js";
import { usefulnessAssessment } from "../dist/reports.js";
import { PyFloat } from "../dist/core.js";

const ALL_EXAMPLES = ["tenant-repairs", "community-grants", "pharmacovigilance", "trade-finance"];
const COMPLEXITY_LADDER = ["community-grants", "pharmacovigilance", "trade-finance"];
const PROHIBITED_TYPES = new Set(["canvasApp", "customPage", "agentFlow", "cloudFlow"]);
const PROHIBITED_TERMS = ["power fx", "canvas app", "custom page", "agent flow", "power automate"];

const num = (value) => (value instanceof PyFloat ? value.value : value);

const documents = Object.fromEntries(
  ALL_EXAMPLES.map((name) => [name, loadModel(path.join(ROOT, "examples", name, "model")).model]),
);
const assessments = Object.fromEntries(
  Object.entries(documents).map(([name, document]) => [name, usefulnessAssessment(document)]),
);

test("examples form a strict complexity ladder", () => {
  const dimensions = [
    "actors",
    "scenarios",
    "stages",
    "components",
    "externalSystems",
    "schemas",
    "dataFlows",
    "uiStates",
    "risks",
  ];
  for (const dimension of dimensions) {
    const values = COMPLEXITY_LADDER.map((name) => assessments[name].complexity[dimension]);
    const sorted = [...values].sort((a, b) => a - b);
    assert.deepStrictEqual(values, sorted, dimension);
    assert.strictEqual(new Set(values).size, values.length, `${dimension}: ${values}`);
  }
});

test("every example meets the structural usefulness bar", () => {
  for (const [name, result] of Object.entries(assessments)) {
    assert.strictEqual(result.status, "strong-structural-baseline", name);
    assert.ok(num(result.score) >= 90, name);
    assert.ok(num(result.humanReviewScore) >= 90, name);
    assert.ok(num(result.codingAgentScore) >= 90, name);
    assert.strictEqual(result.gaps.length, 0, name);
    assert.strictEqual(result.usabilityEvidence.status, "planned-not-observed", name);
  }
});

test("every storyboard has a persona valid usability study", () => {
  for (const [name, document] of Object.entries(documents)) {
    const semantic = document.semanticModel;
    const boards = Object.fromEntries(semantic.storyboards.map((item) => [item.id, item]));
    const tests = semantic.testCases.filter((item) => item.type === "usability");
    const byBoard = Object.fromEntries(tests.map((item) => [item.storyboard, item]));
    assert.deepStrictEqual(new Set(Object.keys(boards)), new Set(Object.keys(byBoard)), name);
    for (const [boardId, board] of Object.entries(boards)) {
      const testCase = byBoard[boardId];
      assert.strictEqual(testCase.actor, board.actor, boardId);
      assert.ok(testCase.startingContext, boardId);
      assert.ok(testCase.task, boardId);
      assert.ok(testCase.observations && testCase.observations.length, boardId);
      if ((testCase.actor ?? "").includes("facilitator")) {
        const setup = (testCase.setup ?? []).join(" ").toLowerCase();
        assert.ok(["separate", "distinct", "isolated"].some((term) => setup.includes(term)), boardId);
        assert.ok(["session", "context", "subject"].some((term) => setup.includes(term)), boardId);
      }
    }
  }
});

test("prototypes physically cover modeled screens actions and states", () => {
  for (const [name, document] of Object.entries(documents)) {
    const semantic = document.semanticModel;
    const prototype = fs.readFileSync(path.join(ROOT, "examples", name, "prototype.html"), "utf-8");
    for (const screen of semantic.uiScreens) {
      assert.ok(prototype.includes(`data-screen-id="${screen.id}"`), name);
      for (const action of screen.actions ?? []) {
        assert.ok(prototype.includes(`data-action-id="${action.id}"`), name);
      }
      for (const state of screen.states ?? []) {
        assert.ok(prototype.includes(`data-state-id="${state.id}"`), name);
      }
    }
  }
});

test("examples use only modern power platform surfaces", () => {
  for (const [name, document] of Object.entries(documents)) {
    const components = document.semanticModel.components;
    for (const item of components) {
      assert.ok(!PROHIBITED_TYPES.has(item.type), name);
    }
    for (const component of components) {
      const technology = Object.values(component.technology ?? {})
        .map(String)
        .join(" ")
        .toLowerCase();
      assert.ok(!PROHIBITED_TERMS.some((term) => technology.includes(term)), component.id);
    }
  }
});

test("every example has a required logic determinism view", () => {
  for (const [name, document] of Object.entries(documents)) {
    const semantic = document.semanticModel;
    const views = semantic.views.filter((item) => item.type === "logicDeterminism");
    const logicComponents = new Set(semantic.components.filter((item) => item.logic).map((item) => item.id));
    assert.strictEqual(views.length, 1, name);
    assert.ok(views[0].required, name);
    assert.deepStrictEqual(new Set(views[0].includeElements), logicComponents, name);
  }
});

test("each example validates and generates a hash clean pack", (t) => {
  for (const name of ALL_EXAMPLES) {
    const { dir, cleanup } = tempDir();
    t.after(cleanup);
    const model = path.join(ROOT, "examples", name, "model");
    const output = path.join(dir, "generated");

    const validation = run("validate", model);
    const generation = run("generate", model, "--out", output);

    assert.strictEqual(validation.returncode, 0, validation.stdout + validation.stderr);
    assert.strictEqual(generation.returncode, 0, generation.stdout + generation.stderr);
    const usefulness = JSON.parse(fs.readFileSync(path.join(output, "usefulness-assessment.json"), "utf-8"));
    assert.strictEqual(usefulness.status, "strong-structural-baseline");
    assert.strictEqual(usefulness.score, 100);
    const manifest = JSON.parse(fs.readFileSync(path.join(output, "diagram-manifest.json"), "utf-8"));
    assert.match(manifest.source.canonicalSha256, /^[0-9a-f]{64}$/);
    assert.match(manifest.source.browserRevisionSha256, /^[0-9a-f]{64}$/);
    for (const item of manifest.files) {
      const artifact = path.join(output, item.path);
      assert.ok(fs.existsSync(artifact), item.path);
      assert.strictEqual(crypto.createHash("sha256").update(fs.readFileSync(artifact)).digest("hex"), item.sha256);
    }
  }
});
