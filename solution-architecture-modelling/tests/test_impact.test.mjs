import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

import { EXAMPLE, run } from "./common.mjs";

function impact(target) {
  const result = run("impact", EXAMPLE, target);
  assert.strictEqual(result.returncode, 0, result.stdout + result.stderr);
  return JSON.parse(result.stdout);
}

test("external system impact includes contract test and delivery work", () => {
  const result = impact("system-contractor-scheduling");

  assert.ok(result.impactByRecordType.contracts.includes("contract-contractor-scheduling"));
  assert.ok(result.impactByRecordType.testCases.includes("test-contract-contractor-idempotency"));
  assert.ok(result.impactByRecordType.implementationArtifacts.includes("artifact-dispatch-workflow"));
  assert.ok(result.impactByRecordType.workItems.includes("work-build-integrations"));
  assert.ok(!(result.impactByRecordType.testCases ?? []).includes("test-accessibility-intake"));
});

test("exact schema id does not match prefixed schema id", () => {
  const result = impact("schema-tenant");
  const directIds = new Set(result.directDependents.map((item) => item.id));

  assert.ok(!directIds.has("schema-tenant-notification"));
});

test("decision is a supported impact target", () => {
  const result = impact("ADR-004");

  assert.ok(result.impactByRecordType.realizations.includes("realize-book-contractor"));
  assert.ok(result.impactByRecordType.realizations.includes("realize-dispatch-emergency"));
});

test("unsafe impact output target is rejected", () => {
  const outside = path.join(path.dirname(EXAMPLE), "generated");
  const result = run("impact", EXAMPLE, "../escaped", "--out", outside);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stderr.includes("ERROR: Unknown impact target: ../escaped"));
  assert.ok(!result.stderr.includes("Traceback"));
});
