import { test } from "node:test";
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import fs from "node:fs";
import path from "node:path";

import { EXAMPLE, copyModel, loadYaml, run, saveYaml, tempDir } from "./common.mjs";
import { loadModel, readProfileDocument } from "../dist/model.js";
import { generate } from "../dist/generate.js";

function decodeDataB64(html) {
  const match = html.match(/const DATA_B64="([A-Za-z0-9+/=]+)";/);
  assert.ok(match, "expected embedded DATA_B64 payload");
  return JSON.parse(Buffer.from(match[1], "base64").toString("utf-8"));
}

test("validate rejects unsupported output option", () => {
  const result = run("validate", EXAMPLE, "--out", "ignored.json");

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stderr.includes("unrecognized arguments: --out"));
});

test("unknown impact target has controlled error", () => {
  const result = run("impact", EXAMPLE, "does-not-exist");

  assert.notStrictEqual(result.returncode, 0);
  assert.strictEqual(result.stdout, "");
  assert.ok(result.stderr.includes("ERROR: Unknown impact target: does-not-exist"));
  assert.ok(!result.stderr.includes("Traceback"));
});

test("generation rejects output that overlaps model source", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const sentinel = path.join(model, "views", "source-sentinel.txt");
  fs.writeFileSync(sentinel, "canonical source must survive", "utf-8");
  const modelYaml = fs.readFileSync(path.join(model, "model.yaml"));

  const result = run("generate", model, "--out", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stderr.includes("must not overlap canonical model source"));
  assert.strictEqual(fs.readFileSync(sentinel, "utf-8"), "canonical source must survive");
  assert.deepStrictEqual(fs.readFileSync(path.join(model, "model.yaml")), modelYaml);
});

test("prototype URI cannot escape example package", (t) => {
  const { dir, model, cleanup } = copyModel();
  t.after(cleanup);
  const outside = path.join(path.dirname(dir), "outside-prototype.html");
  fs.writeFileSync(outside, "<p>outside secret marker</p>", "utf-8");
  t.after(() => fs.rmSync(outside, { force: true }));
  const interfaces = path.join(model, "ui", "interfaces.yaml");
  const document = loadYaml(interfaces);
  document.prototypes[0].uri = `../../${path.basename(outside)}`;
  saveYaml(interfaces, document);

  const generated = path.join(dir, "generated");
  const result = run("generate", model, "--out", generated);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("prototype URI escapes trusted root"));
  assert.ok(!fs.existsSync(path.join(generated, "model.json")));
});

test("profile path cannot escape model directory", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const modelYamlPath = path.join(model, "model.yaml");
  const document = loadYaml(modelYamlPath);
  document.model.profile.path = "../outside-profile.yaml";
  saveYaml(modelYamlPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stderr.includes("profile path escapes trusted root"));
});

test("generation emits the compiled model payload", (t) => {
  const { dir, cleanup } = tempDir();
  t.after(cleanup);
  const output = path.join(dir, "generated");
  const result = run("generate", EXAMPLE, "--out", output);

  assert.strictEqual(result.returncode, 0, result.stdout + result.stderr);
  const modelJsonPath = path.join(output, "model.json");
  assert.ok(fs.existsSync(modelJsonPath));
  const payload = JSON.parse(fs.readFileSync(modelJsonPath, "utf-8"));
  assert.match(payload.model.browserRevisionSha256, /^[0-9a-f]{64}$/);
  assert.strictEqual(payload.model.id, "tenant-repairs-solution-architecture");
  assert.strictEqual(payload.homeViewId, "view-solution-context");
  assert.strictEqual(payload.preferredViews["screen-report-repair"], "view-scenario-storyboards");
  assert.strictEqual(payload.preferredViews["agent-repair-triage"], "view-logic-determinism");
  assert.ok("content" in payload.records["risk-contractor-contract"]);
  assert.strictEqual(payload.model.counts.scenarios, 6);
  assert.ok("schema-work-order" in payload.records);
  assert.ok("schema-safeguarding-case" in payload.records);
  assert.ok("schema-data-rights-request" in payload.records);
  assert.ok(payload.references["schema-work-order"].incoming.length > 0);
  assert.deepStrictEqual(
    new Set(payload.views.map((view) => view.category)),
    new Set(["static", "dynamic", "ui"]),
  );
  const storyboardView = payload.views.find((view) => view.category === "ui");
  assert.ok(storyboardView.storyboards.length > 0);
  assert.strictEqual(storyboardView.storyboards.length, 6);
  assert.ok("prototype-tenant-repairs" in payload.prototypes);
  assert.ok(payload.tour.length >= 5);
  const responsibilityView = payload.views.find((view) => view.kind === "capabilityResponsibility");
  const captureNode = responsibilityView.projection.nodes.find((node) => node.id === "stage-capture-repair");
  assert.ok(captureNode.subtitle.includes("R: Tenant"));
  assert.ok(captureNode.subtitle.includes("A: Tenant"));
  assert.strictEqual(captureNode.detail, "C: None · I: None");
  assert.ok(fs.readFileSync(path.join(output, "index.md"), "utf-8").includes("review-dashboard.md"));

  const plan = JSON.parse(fs.readFileSync(path.join(output, "plan-summary.json"), "utf-8"));
  assert.strictEqual(plan.provenance.humanOwner, "actor-repairs-service-owner");
  assert.ok(fs.readFileSync(path.join(output, "plan-summary.md"), "utf-8").includes("**Authorship:**"));
});

test("generation emits review verification usability and handoff reports", (t) => {
  const { dir, cleanup } = tempDir();
  t.after(cleanup);
  const output = path.join(dir, "generated");
  const result = run("generate", EXAMPLE, "--out", output);

  assert.strictEqual(result.returncode, 0, result.stdout + result.stderr);
  for (const name of [
    "review-dashboard.md",
    "usefulness-assessment.md",
    "raci-matrix.md",
    "verification-plan.md",
    "usability-test-plan.md",
    "implementation-plan.md",
  ]) {
    assert.ok(fs.existsSync(path.join(output, name)), name);
  }
  const coverage = JSON.parse(fs.readFileSync(path.join(output, "verification-plan.json"), "utf-8")).coverage;
  assert.strictEqual(coverage.total, coverage.covered);
  assert.deepStrictEqual(coverage.uncovered, []);
  const implementation = fs.readFileSync(path.join(output, "implementation-plan.md"), "utf-8");
  assert.ok(implementation.includes("Power Platform deployment settings"));
  assert.ok(implementation.includes("nsh_ContractorApiBaseUrl"));
  const dataDictionary = fs.readFileSync(path.join(output, "data-dictionary.md"), "utf-8");
  assert.ok(dataDictionary.includes("nsh_RepairRequest"));
  assert.ok(dataDictionary.includes("100000000"));
  const raci = JSON.parse(fs.readFileSync(path.join(output, "raci-matrix.json"), "utf-8"));
  assert.strictEqual(raci.rows.length, 24);
  const capture = raci.rows.find((row) => row.stage === "stage-capture-repair");
  assert.deepStrictEqual(capture.responsible, ["actor-tenant"]);
  assert.strictEqual(capture.accountable, "actor-tenant");
  assert.deepStrictEqual(capture.consulted, []);
  const usefulness = JSON.parse(fs.readFileSync(path.join(output, "usefulness-assessment.json"), "utf-8"));
  assert.strictEqual(usefulness.criteria.length, 10);
  assert.ok(["strong-structural-baseline", "usable-with-gaps", "insufficient"].includes(usefulness.status));
  assert.strictEqual(usefulness.usabilityEvidence.status, "planned-not-observed");
});

test("manifest uses portable paths and hashes", (t) => {
  const { dir, cleanup } = tempDir();
  t.after(cleanup);
  const output = path.join(dir, "generated");
  const result = run("generate", EXAMPLE, "--out", output);
  assert.strictEqual(result.returncode, 0, result.stdout + result.stderr);
  const manifest = JSON.parse(fs.readFileSync(path.join(output, "diagram-manifest.json"), "utf-8"));

  assert.strictEqual(manifest.formatVersion, 2);
  assert.match(manifest.source.canonicalSha256, /^[0-9a-f]{64}$/);
  assert.match(manifest.source.profileSha256, /^[0-9a-f]{64}$/);
  assert.match(manifest.source.prototypeSha256, /^[0-9a-f]{64}$/);
  assert.match(manifest.source.generationInputSha256, /^[0-9a-f]{64}$/);
  assert.ok(manifest.files.length > 0);
  assert.ok(new Set(manifest.files.map((item) => item.path)).has("model.json"));
  for (const item of manifest.files) {
    assert.ok(!item.path.includes("\\"));
    assert.match(item.sha256, /^[0-9a-f]{64}$/);
  }
});

test("generation does not manifest or preserve unknown root files", (t) => {
  const { dir, cleanup } = tempDir();
  t.after(cleanup);
  const output = path.join(dir, "generated");
  fs.mkdirSync(output);
  const stale = path.join(output, "stale-audit.json");
  fs.writeFileSync(stale, '{"model":"old"}', "utf-8");

  const result = run("generate", EXAMPLE, "--out", output);

  assert.strictEqual(result.returncode, 0, result.stdout + result.stderr);
  const manifest = JSON.parse(fs.readFileSync(path.join(output, "diagram-manifest.json"), "utf-8"));
  assert.ok(!new Set(manifest.files.map((item) => item.path)).has("stale-audit.json"));
  assert.ok(!fs.existsSync(stale));
});

test("generation preserves supplemental reports without manifesting them", (t) => {
  const { dir, cleanup } = tempDir();
  t.after(cleanup);
  const output = path.join(dir, "generated");
  fs.mkdirSync(output);
  const supplemental = path.join(output, "impact-example.json");
  fs.writeFileSync(supplemental, '{"target":"example"}', "utf-8");

  const result = run("generate", EXAMPLE, "--out", output);

  assert.strictEqual(result.returncode, 0, result.stdout + result.stderr);
  const manifest = JSON.parse(fs.readFileSync(path.join(output, "diagram-manifest.json"), "utf-8"));
  assert.strictEqual(fs.readFileSync(supplemental, "utf-8"), '{"target":"example"}');
  assert.ok(!new Set(manifest.files.map((item) => item.path)).has("impact-example.json"));
});

test("failed generation leaves previous pack untouched", (t) => {
  const { model: document, loadedDocs } = loadModel(EXAMPLE);
  const profile = readProfileDocument(EXAMPLE, document.semanticModel);
  const { dir, cleanup } = tempDir();
  t.after(cleanup);
  const output = path.join(dir, "generated");
  fs.mkdirSync(output);
  const sentinel = path.join(output, "previous-pack.txt");
  fs.writeFileSync(sentinel, "keep this pack", "utf-8");
  const throwingRenderer = () => {
    throw new Error("renderer failed");
  };

  assert.throws(
    () => generate(document, profile, loadedDocs, EXAMPLE, output, false, { renderMermaid: throwingRenderer }),
    /renderer failed/,
  );

  assert.strictEqual(fs.readFileSync(sentinel, "utf-8"), "keep this pack");
  assert.deepStrictEqual(new Set(fs.readdirSync(output)), new Set(["previous-pack.txt"]));
});

test("regeneration removes stale view artifacts", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const { dir, cleanup: cleanupOut } = tempDir();
  t.after(cleanupOut);
  const output = path.join(dir, "generated");
  const first = run("generate", model, "--out", output);
  assert.strictEqual(first.returncode, 0, first.stdout + first.stderr);
  const stale = path.join(output, "markdown", "view-deployment.md");
  assert.ok(fs.existsSync(stale));

  const viewPath = path.join(model, "views", "view-deployment.yaml");
  const document = loadYaml(viewPath);
  document.views = [];
  saveYaml(viewPath, document);
  const profilePath = path.join(model, "profile.yaml");
  const profile = loadYaml(profilePath);
  profile.profile.planningReadiness.requiredViewTypes =
    profile.profile.planningReadiness.requiredViewTypes.filter((item) => item !== "deployment");
  saveYaml(profilePath, profile);
  const stakeholderPath = path.join(model, "governance", "stakeholders.yaml");
  const stakeholderDocument = loadYaml(stakeholderPath);
  for (const concern of stakeholderDocument.concerns) {
    const views = concern.addressedBy?.views ?? [];
    concern.addressedBy.views = views.filter((item) => item !== "view-deployment");
  }
  saveYaml(stakeholderPath, stakeholderDocument);

  const second = run("generate", model, "--out", output);
  assert.strictEqual(second.returncode, 0, second.stdout + second.stderr);
  assert.ok(!fs.existsSync(stale));
});
