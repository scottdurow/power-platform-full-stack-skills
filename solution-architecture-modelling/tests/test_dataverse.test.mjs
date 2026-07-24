import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

import { EXAMPLE, copyModel, loadYaml, run, saveYaml } from "./common.mjs";

test("incomplete required erd fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const viewPath = path.join(model, "views", "view-dataverse-erd.yaml");
  const document = loadYaml(viewPath);
  document.views[0].schemas.pop();
  saveYaml(viewPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("required Dataverse ERD missing entity schemas"));
});

test("bad join field fails", (t) => {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  const schemaPath = path.join(model, "data", "schemas.yaml");
  const document = loadYaml(schemaPath);
  const propertySchema = document.dataSchemas.find((item) => item.id === "schema-property");
  propertySchema.relationships[0].sourceField = "missingTenantId";
  saveYaml(schemaPath, document);

  const result = run("validate", model);

  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("source field schema-property.missingTenantId does not exist"));
});

test("sarif output is machine readable", () => {
  const result = run("lint", EXAMPLE, "--format", "sarif");
  assert.strictEqual(result.returncode, 0);
  const document = JSON.parse(result.stdout);
  assert.strictEqual(document.version, "2.1.0");
  assert.strictEqual(document.runs[0].tool.driver.name, "solution-architecture-lint");
});
