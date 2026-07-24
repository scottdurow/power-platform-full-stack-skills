import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { EXAMPLE, ROOT, copyModel, loadYaml, run, saveYaml, tempDir } from "./common.mjs";
import { loadModel } from "../dist/model.js";
import { securityModel } from "../dist/security.js";

const flagshipDocument = loadModel(EXAMPLE).model;
const flagshipModel = securityModel(flagshipDocument);

test("counts", () => {
  const counts = flagshipModel.counts;
  assert.strictEqual(counts.businessUnits, 4);
  assert.strictEqual(counts.roles, 4);
  assert.strictEqual(counts.teams, 3);
  assert.strictEqual(counts.ownedTables, 12);
});

test("single root hierarchy", () => {
  const roots = flagshipModel.hierarchy.filter((unit) => unit.isRoot);
  assert.strictEqual(roots.length, 1);
  assert.strictEqual(roots[0].name, "Housing Provider");
  const children = flagshipModel.hierarchy.filter((unit) => !unit.isRoot);
  assert.ok(children.length);
  assert.ok(children.every((unit) => unit.parent === roots[0].id));
});

test("teams are entra group backed", () => {
  assert.ok(flagshipModel.teams.length);
  for (const team of flagshipModel.teams) {
    assert.strictEqual(team.membershipSource, "entraGroup");
    assert.ok(team.entraGroup);
  }
});

test("effective access uses highest depth across roles", () => {
  const officers = flagshipModel.accessMatrix.find((entry) => entry.teamName === "Safeguarding Officers");
  const byTable = Object.fromEntries(officers.tables.map((row) => [row.schemaName, row]));
  assert.strictEqual(byTable["Safeguarding Case"].write, "businessUnit");
  assert.strictEqual(byTable["Repair Request"].read, "businessUnit");
  assert.strictEqual(byTable["Repair Request"].write, "none");
});

test("record ownership types", () => {
  const byTable = Object.fromEntries(flagshipModel.ownership.map((entry) => [entry.schemaName, entry]));
  assert.strictEqual(byTable["Safeguarding Case"].ownershipType, "team");
  assert.strictEqual(byTable["Safeguarding Case"].owningTeamName, "Safeguarding Officers");
  assert.strictEqual(byTable["Tenant"].ownershipType, "user");
  assert.strictEqual(byTable["Tenant"].owningBusinessUnitName, "Repairs Operations");
});

test("flagship model has no findings", () => {
  assert.deepStrictEqual(flagshipModel.findings, []);
});

function makeDocument(overrides = {}) {
  const semantic = {
    id: "model",
    name: "model",
    businessUnits: [{ id: "bu-root", name: "Root", purpose: "root", isRoot: true }],
    securityRoles: [],
    teams: [],
    dataSchemas: [],
    ...overrides,
  };
  return { semanticModel: semantic };
}

test("empty model returns zero counts", () => {
  const result = securityModel({ semanticModel: { id: "m", name: "m" } });
  assert.deepStrictEqual(result.counts, { businessUnits: 0, roles: 0, teams: 0, ownedTables: 0 });
  assert.deepStrictEqual(result.findings, []);
});

test("non entra team is flagged as recommendation", () => {
  const document = makeDocument({
    securityRoles: [
      { id: "role-a", name: "A", purpose: "p", tablePrivileges: [{ schema: "schema-x", read: "businessUnit" }] },
    ],
    teams: [
      {
        id: "team-a",
        name: "Team A",
        purpose: "p",
        teamType: "owner",
        membership: { source: "manual" },
        roleAssignments: [{ role: "role-a", businessUnit: "bu-root" }],
      },
    ],
    dataSchemas: [
      { id: "schema-x", name: "X", kind: "entity", classification: "c", fields: [{ id: "f" }] },
    ],
  });
  const findings = securityModel(document).findings;
  assert.ok(findings.some((item) => item.severity === "recommendation" && item.subject === "team-a"));
});

test("owned table without reader is a gap", () => {
  const document = makeDocument({
    dataSchemas: [
      {
        id: "schema-x",
        name: "X",
        kind: "entity",
        classification: "c",
        fields: [{ id: "f" }],
        owningBusinessUnit: "bu-root",
      },
    ],
  });
  const findings = securityModel(document).findings;
  assert.ok(findings.some((item) => item.severity === "gap" && item.subject === "schema-x"));
});

function validateWith(t, mutate) {
  const { model, cleanup } = copyModel();
  t.after(cleanup);
  mutate(model);
  return run("validate", model);
}

test("access team with roles fails", (t) => {
  const result = validateWith(t, (model) => {
    const teamsPath = path.join(model, "security", "teams.yaml");
    const document = loadYaml(teamsPath);
    document.teams[0].teamType = "access";
    saveYaml(teamsPath, document);
  });
  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("must not carry security role assignments"));
});

test("role referencing unknown table fails", (t) => {
  const result = validateWith(t, (model) => {
    const rolesPath = path.join(model, "security", "security-roles.yaml");
    const document = loadYaml(rolesPath);
    document.securityRoles[0].tablePrivileges[0].schema = "schema-does-not-exist";
    saveYaml(rolesPath, document);
  });
  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("references unknown table schema-does-not-exist"));
});

test("multiple root business units fail", (t) => {
  const result = validateWith(t, (model) => {
    const buPath = path.join(model, "security", "business-units.yaml");
    const document = loadYaml(buPath);
    const child = document.businessUnits.find((unit) => unit.id === "bu-repairs-operations");
    delete child.parent;
    saveYaml(buPath, document);
  });
  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("business units require exactly one root"));
});

test("cyclic business units fail", (t) => {
  const result = validateWith(t, (model) => {
    const buPath = path.join(model, "security", "business-units.yaml");
    const document = loadYaml(buPath);
    const root = document.businessUnits.find((unit) => unit.id === "bu-housing-root");
    root.parent = "bu-repairs-operations";
    saveYaml(buPath, document);
  });
  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("cyclic parent chain"));
});

test("organization owned with owner fails", (t) => {
  const result = validateWith(t, (model) => {
    const schemasPath = path.join(model, "data", "schemas.yaml");
    const document = loadYaml(schemasPath);
    const schema = document.dataSchemas.find((item) => item.id === "schema-safeguarding-case");
    schema.ownershipType = "organization";
    saveYaml(schemasPath, document);
  });
  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("must not declare an owning business unit or team"));
});

test("team owned without owning team fails", (t) => {
  const result = validateWith(t, (model) => {
    const schemasPath = path.join(model, "data", "schemas.yaml");
    const document = loadYaml(schemasPath);
    const schema = document.dataSchemas.find((item) => item.id === "schema-tenant");
    schema.ownershipType = "team";
    saveYaml(schemasPath, document);
  });
  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("must declare an owning team"));
});

test("unknown owning business unit fails", (t) => {
  const result = validateWith(t, (model) => {
    const schemasPath = path.join(model, "data", "schemas.yaml");
    const document = loadYaml(schemasPath);
    const schema = document.dataSchemas.find((item) => item.id === "schema-tenant");
    schema.owningBusinessUnit = "bu-imaginary";
    saveYaml(schemasPath, document);
  });
  assert.notStrictEqual(result.returncode, 0);
  assert.ok(result.stdout.includes("unknown owning business unit bu-imaginary"));
});

test("security model emitted for flagship", (t) => {
  const { dir, cleanup } = tempDir();
  t.after(cleanup);
  const output = path.join(dir, "generated");
  const result = run("generate", EXAMPLE, "--out", output);
  assert.strictEqual(result.returncode, 0, result.stdout + result.stderr);
  assert.ok(fs.existsSync(path.join(output, "security-model.md")));
  assert.ok(fs.existsSync(path.join(output, "security-model.json")));
  const derived = JSON.parse(fs.readFileSync(path.join(output, "security-model.json"), "utf-8"));
  assert.strictEqual(derived.counts.businessUnits, 4);
  const markdown = fs.readFileSync(path.join(output, "security-model.md"), "utf-8");
  assert.ok(markdown.includes("## Business unit hierarchy"));
  assert.ok(markdown.includes("## Effective team access"));
});

test("security model absent without constructs", (t) => {
  const { dir, cleanup } = tempDir();
  t.after(cleanup);
  const modelDir = path.join(ROOT, "examples", "community-grants", "model");
  const output = path.join(dir, "generated");
  const result = run("generate", modelDir, "--out", output);
  assert.strictEqual(result.returncode, 0, result.stdout + result.stderr);
  assert.ok(!fs.existsSync(path.join(output, "security-model.md")));
  assert.ok(!fs.existsSync(path.join(output, "security-model.json")));
});
