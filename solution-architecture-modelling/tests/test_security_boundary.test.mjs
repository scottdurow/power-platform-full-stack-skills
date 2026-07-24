import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

import { ROOT } from "./common.mjs";
import { crossingIdentityTransitions, renderMermaid, resolve } from "../dist/mermaid.js";
import { loadModel, readProfileDocument } from "../dist/model.js";
import { browserViewProjection } from "../dist/browser.js";

function securityView(name) {
  const modelDir = path.join(ROOT, "examples", name, "model");
  const { model: document } = loadModel(modelDir);
  const semantic = document.semanticModel;
  const view = semantic.views.find((item) => item.type === "securityBoundary");
  const resolved = resolve(view, semantic);
  const profile = readProfileDocument(modelDir, semantic).profile;
  return { semantic, view, resolved, profile };
}

test("classification is deterministic", () => {
  const relationships = {
    r1: { id: "r1", from: "a", to: "b" },
    r2: { id: "r2", from: "b", to: "c" },
    r3: { id: "r3", from: "c", to: "d" },
  };
  const crossings = [
    { id: "x1", edge: "r1", identity: { effectiveIdentity: "reporter" } },
    { id: "x2", edge: "r2", identity: { effectiveIdentity: "reporter" } },
    { id: "x3", edge: "r3", identity: { effectiveIdentity: "service" } },
  ];
  const transitions = crossingIdentityTransitions(crossings, relationships);
  assert.strictEqual(transitions.r1.kind, "establishes");
  assert.strictEqual(transitions.r2.kind, "carries");
  assert.strictEqual(transitions.r3.kind, "changes");
  assert.strictEqual(transitions.r3.from, "reporter");
  assert.strictEqual(transitions.r3.to, "service");
});

test("tenant repairs distribution", () => {
  const { resolved } = securityView("tenant-repairs");
  const relationships = Object.fromEntries(resolved.edges.map((edge) => [edge.id, edge]));
  const transitions = crossingIdentityTransitions(resolved.crossings, relationships);
  const kinds = new Map();
  for (const transition of Object.values(transitions)) {
    kinds.set(transition.kind, (kinds.get(transition.kind) ?? 0) + 1);
  }
  assert.strictEqual(kinds.get("establishes"), 6);
  assert.strictEqual(kinds.get("carries"), 2);
  assert.strictEqual(kinds.get("changes"), undefined);
});

test("pharmacovigilance has real identity changes", () => {
  const { resolved } = securityView("pharmacovigilance");
  const relationships = Object.fromEntries(resolved.edges.map((edge) => [edge.id, edge]));
  const transitions = crossingIdentityTransitions(resolved.crossings, relationships);
  const changes = Object.values(transitions).filter((transition) => transition.kind === "changes");
  assert.ok(changes.length >= 1);
  for (const transition of changes) {
    assert.ok(transition.from);
    assert.notStrictEqual(transition.from, transition.to);
  }
});

test("crossing edges carry identity change and boundary membership", () => {
  const { semantic, view, resolved } = securityView("tenant-repairs");
  const projection = browserViewProjection(view, semantic, resolved);
  const crossingEdges = projection.edges.filter((edge) => edge.crossingId);
  assert.strictEqual(crossingEdges.length, resolved.crossings.length);
  for (const edge of crossingEdges) {
    assert.ok(new Set(["establishes", "changes", "carries"]).has(edge.identityChange));
    assert.ok(edge.label);
  }
  assert.ok(projection.nodes.some((node) => node.boundaryId));
  assert.ok(projection.nodes.some((node) => String(node.subtitle ?? "").startsWith("in ")));
});

test("mermaid labels identity transitions", () => {
  const { resolved, profile } = securityView("tenant-repairs");
  const mermaid = renderMermaid(resolved, profile)[0][1];
  assert.ok(mermaid.includes("Identity established:"));
  assert.ok(mermaid.includes("Identity carried:"));
});

test("mermaid marks changes with linkstyle", () => {
  const { resolved, profile } = securityView("pharmacovigilance");
  const mermaid = renderMermaid(resolved, profile)[0][1];
  assert.ok(mermaid.includes("Identity change:"));
  assert.ok(mermaid.includes("linkStyle"));
});
