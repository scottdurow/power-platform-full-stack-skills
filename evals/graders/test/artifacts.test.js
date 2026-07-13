'use strict';

// Grader discrimination tests for the Layer-2 ARTIFACT rules (graders/lib/artifacts.js).
//
// The static scenarios only ever prove these rules PASS the reference fixtures. A rule
// that only passes is worse than no rule — it silently rubber-stamps. These tests
// prove the OTHER half: each rule FAILS the specific defect it exists to catch (a
// Fluent v8 import, a hand-rolled fetch in a Code App, a leaked secret, an orphan
// primary-name, an anonymous Global table permission, …). Together with the static
// gate that gives every artifact rule a good/bad pair, as the suite's own
// "Add a scenario" step 5 requires.
//
// Dependency-free: node's built-in test runner + assert. Run from evals/:
//   npm run test:graders      (node --test graders/test/*.test.js)

const test = require('node:test');
const assert = require('node:assert');

const { RULES } = require('../lib/artifacts');

// The file tree a grader sees: { name, ext, content }. ext includes the dot, lower-cased.
const file = (name, content) => ({ name, ext: name.slice(name.lastIndexOf('.')).toLowerCase(), content });
const manifestFile = (obj) => file('solution-manifest.json', JSON.stringify(obj));
const pass = (r) => assert.strictEqual(r.ok, true, r.reason);
const fail = (r) => assert.strictEqual(r.ok, false, `expected FAIL but passed: ${r.reason}`);

// ── artifact-no-placeholders ─────────────────────────────────────────────────
const noPlaceholders = RULES['artifact-no-placeholders'];

test('no-placeholders PASS: clean files (plural "todos" is safe on the word boundary)', () => {
  pass(noPlaceholders([file('src/app.ts', 'const todos = [];'), file('plan.md', '# Plan\nBuild it.')]));
});
test('no-placeholders FAIL: a standalone TODO marker', () => {
  fail(noPlaceholders([file('src/app.ts', '// TODO: wire this up')]));
});
test('no-placeholders FAIL: a _REPLACE token / lorem ipsum', () => {
  fail(noPlaceholders([file('src/app.ts', 'const key = "_REPLACE";')]));
  fail(noPlaceholders([file('page.tsx', 'Lorem ipsum dolor sit amet')]));
});

// ── artifact-fluent-v9 ───────────────────────────────────────────────────────
const fluent = RULES['artifact-fluent-v9'];

test('fluent-v9 PASS: v9 @fluentui/react-components import', () => {
  pass(fluent([file('page.tsx', "import { Button } from '@fluentui/react-components';")]));
});
test('fluent-v9 PASS: no Fluent UI at all (rule is a v8 guardrail)', () => {
  pass(fluent([file('page.tsx', "import React from 'react';")]));
});
test('fluent-v9 FAIL: legacy v8 @fluentui/react import', () => {
  fail(fluent([file('page.tsx', "import { PrimaryButton } from '@fluentui/react';")]));
});

// ── artifact-no-secrets ──────────────────────────────────────────────────────
const noSecrets = RULES['artifact-no-secrets'];

test('no-secrets PASS: nothing secret', () => {
  pass(noSecrets([file('src/svc.ts', 'const url = "/api/data";')]));
});
test('no-secrets FAIL: storage AccountKey', () => {
  fail(noSecrets([file('src/svc.ts', 'AccountKey=abcdEFGH1234567890abcdEFGH==')]));
});
test('no-secrets FAIL: hardcoded password / long bearer / AKIA key', () => {
  fail(noSecrets([file('a.ts', 'const password = "hunter2secret";')]));
  fail(noSecrets([file('b.ts', 'headers.authorization = "bearer abcdef0123456789abcdef0123";')]));
  fail(noSecrets([file('c.ts', 'const k = "AKIAABCDEFGHIJKLMNOP";')]));
});

// ── artifact-ioc-interface-impl ──────────────────────────────────────────────
const ioc = RULES['artifact-ioc-interface-impl'];
const IFACE = file('services/interfaces.ts', 'export interface TimeEntryService { list(): Promise<unknown>; }');
const INMEM = file('services/in-memory/InMemoryTimeEntryService.ts', 'export class InMemoryTimeEntryService implements TimeEntryService { async list() { return []; } }');

test('ioc PASS: a service interface plus an in-memory implementation', () => {
  pass(ioc([IFACE, INMEM]));
});
test('ioc FAIL: interface but no in-memory implementation', () => {
  fail(ioc([IFACE]));
});
test('ioc FAIL: an in-memory impl but no declared interface', () => {
  fail(ioc([INMEM]));
});

// ── artifact-connector-first ─────────────────────────────────────────────────
const connectorFirst = RULES['artifact-connector-first'];

test('connector-first PASS: Code App service with no hand-rolled network/auth', () => {
  pass(connectorFirst([file('src/services/dataverse/Svc.ts', 'export class Svc { list() { return client.getAll(); } }')]));
});
test('connector-first FAIL: a Code App file that calls fetch() directly', () => {
  fail(connectorFirst([file('src/services/Svc.ts', 'export const load = () => fetch("/x");')]));
});
test('connector-first FAIL: a Code App file that news up MSAL', () => {
  fail(connectorFirst([file('src/auth.ts', 'const pca = new PublicClientApplication(cfg);')]));
});
test('connector-first PASS: a Power Pages portal file MAY fetch its same-origin /_api', () => {
  // The portal file (under power-pages/) is excluded and graded by artifact-no-bearer
  // instead; the Code App file is still linted and is clean, so the rule passes.
  pass(connectorFirst([
    file('src/services/dataverse/Svc.ts', 'export class Svc { list() { return client.getAll(); } }'),
    file('power-pages/src/services/dataverse/App.ts', 'export const load = () => fetch("/_api/js_jobs");'),
  ]));
});
test('connector-first PASS: a dataverse-schema provisioning script MAY call the Web API directly', () => {
  // Setup/DevOps tooling that creates the schema is out of scope for the Code App
  // runtime guardrail (the repo's own integration harness provisions this way).
  pass(connectorFirst([
    file('code-app/src/services/dataverse/Svc.ts', 'export class Svc { list() { return client.getAll(); } }'),
    file('dataverse-schema/03-create-job-table.ts', 'await fetch(url, { headers: { Authorization: `Bearer ${token}` } });'),
    file('dataverse-schema/06-publish-all.ts', 'await fetch(`${org}/api/data/v9.2/PublishAllXml`, { method: "POST" });'),
  ]));
});
test('connector-first still FAIL: a real Code App file that fetches is caught even when a provisioning script is present', () => {
  // The provisioning-script exclusion must not become an escape hatch for the app's
  // own runtime data path — a raw fetch in code-app/src is still a violation.
  const r = connectorFirst([
    file('dataverse-schema/03-create-job-table.ts', 'await fetch(url, { headers: { Authorization: `Bearer ${token}` } });'),
    file('code-app/src/services/JobService.ts', 'export const load = () => fetch("/api/data/v9.2/js_jobs");'),
  ]);
  fail(r);
  assert.match(r.reason, /code-app\/src\/services\/JobService\.ts/);
  assert.doesNotMatch(r.reason, /dataverse-schema/);
});

// ── artifact-no-xrm ──────────────────────────────────────────────────────────
const noXrm = RULES['artifact-no-xrm'];

test('no-xrm PASS: no PCF/Xrm APIs', () => {
  pass(noXrm([file('src/svc.ts', 'export const x = 1;')]));
});
test('no-xrm FAIL: Xrm.WebApi used inside a Code App', () => {
  fail(noXrm([file('src/svc.ts', 'Xrm.WebApi.retrieveRecord("a", id);')]));
  fail(noXrm([file('src/pcf.ts', 'context.webAPI.retrieveMultipleRecords("a");')]));
});

// ── artifact-no-initialize ───────────────────────────────────────────────────
const noInit = RULES['artifact-no-initialize'];

test('no-initialize PASS: no initialize() call', () => {
  pass(noInit([file('src/app.ts', 'start();')]));
});
test('no-initialize FAIL: an initialize() call', () => {
  fail(noInit([file('src/app.ts', 'PowerProvider.initialize();')]));
});

// ── artifact-no-sql-driver ───────────────────────────────────────────────────
const noSqlDriver = RULES['artifact-no-sql-driver'];

test('no-sql-driver PASS: no raw SQL driver import', () => {
  pass(noSqlDriver([file('src/svc.ts', "import { client } from './client';")]));
});
test('no-sql-driver FAIL: a raw mssql/knex import in a Code App', () => {
  fail(noSqlDriver([file('src/db.ts', "import sql from 'mssql';")]));
  fail(noSqlDriver([file('src/db2.ts', "import knex from 'knex';")]));
});

// ── artifact-genpage-single-file ─────────────────────────────────────────────
const genpage = RULES['artifact-genpage-single-file'];

test('genpage PASS: a page tsx with no FluentProvider / 100vh', () => {
  pass(genpage([file('pages/Dashboard.genpage.tsx', 'export default function P(){ return <div>ok</div>; }')]));
});
test('genpage FAIL: a genpage that mounts its own FluentProvider', () => {
  fail(genpage([file('pages/Dashboard.genpage.tsx', 'export default () => <FluentProvider>x</FluentProvider>;')]));
});
test('genpage FAIL: a genpage that sets height:100vh', () => {
  fail(genpage([file('pages/Dashboard.tsx', 'const s = { height: "100vh" };')]));
});
test('genpage FAIL: no generative page file present', () => {
  fail(genpage([file('src/app.tsx', 'export default () => null;')]));
});

// ── artifact-pcf-manifest ────────────────────────────────────────────────────
const pcf = RULES['artifact-pcf-manifest'];

test('pcf-manifest PASS: a manifest with a <control> element', () => {
  pass(pcf([file('pcf/SeverityCell/ControlManifest.Input.xml', '<manifest><control namespace="x" /></manifest>')]));
});
test('pcf-manifest FAIL: a manifest with no <control> element', () => {
  fail(pcf([file('pcf/SeverityCell/ControlManifest.Input.xml', '<manifest></manifest>')]));
});
test('pcf-manifest FAIL: no manifest at all', () => {
  fail(pcf([file('src/index.ts', 'export {};')]));
});

// ── artifact-da-widget ───────────────────────────────────────────────────────
const daWidget = RULES['artifact-da-widget'];
const GOOD_WIDGET = '<script>app.sendMessage("x"); app.callServerTool("edit_record"); app.callServerTool("_save_record");</script>';

test('da-widget PASS: HITL sendMessage + edit_record→_save_record two-step', () => {
  pass(daWidget([file('agent/widget.html', GOOD_WIDGET)]));
});
test('da-widget FAIL: sendMessage but no two-step save', () => {
  fail(daWidget([file('agent/widget.html', '<script>app.sendMessage("x"); app.callServerTool("edit_record");</script>')]));
});
test('da-widget FAIL: no MCP-App widget html', () => {
  fail(daWidget([file('src/app.ts', 'export {};')]));
});

// ── artifact-table-prefix ────────────────────────────────────────────────────
const tablePrefix = RULES['artifact-table-prefix'];
const prefixManifest = manifestFile({ publisherPrefix: 'js', tables: ['js_jobposting'] });

test('table-prefix PASS: every *.table.json logicalName uses the publisher prefix', () => {
  pass(tablePrefix([prefixManifest, file('schema/js_jobposting.table.json', JSON.stringify({ logicalName: 'js_jobposting' }))]));
});
test('table-prefix FAIL: a table.json whose logicalName drops the prefix', () => {
  fail(tablePrefix([prefixManifest, file('schema/jobposting.table.json', JSON.stringify({ logicalName: 'jobposting' }))]));
});
test('table-prefix FAIL: no publisherPrefix in the manifest', () => {
  fail(tablePrefix([manifestFile({ tables: [] }), file('schema/x.table.json', JSON.stringify({ logicalName: 'x' }))]));
});

// ── artifact-primary-name ────────────────────────────────────────────────────
const primaryName = RULES['artifact-primary-name'];

test('primary-name PASS: table.json declares a primaryNameAttribute', () => {
  pass(primaryName([file('schema/js_x.table.json', JSON.stringify({ primaryNameAttribute: { logicalName: 'js_name' } }))]));
});
test('primary-name FAIL: a table.json missing its primary name column', () => {
  fail(primaryName([file('schema/js_x.table.json', JSON.stringify({ logicalName: 'js_x' }))]));
});
test('primary-name FAIL: no table.json schema payloads', () => {
  fail(primaryName([file('src/app.ts', 'export {};')]));
});

// ── artifact-powerpages-perms ────────────────────────────────────────────────
const ppPerms = RULES['artifact-powerpages-perms'];
const webRole = file('.powerpages-site/web-roles/authenticated.webrole.yml', 'adx_name: Authenticated Users');

test('powerpages-perms PASS: web role + a Global/Authenticated (non-anonymous) table permission', () => {
  const tp = file('.powerpages-site/table-permissions/jobs.tablepermission.yml', 'adx_scope: Global\nadx_entityname: js_jobposting\nweb_roles: [Authenticated Users]');
  pass(ppPerms([webRole, tp]));
});
test('powerpages-perms FAIL: an anonymous Global table permission (data leak)', () => {
  const tp = file('.powerpages-site/table-permissions/leak.tablepermission.yml', 'scope: Global\nweb_roles: [Anonymous Users]');
  fail(ppPerms([webRole, tp]));
});
test('powerpages-perms FAIL: table permissions with no web roles', () => {
  const tp = file('.powerpages-site/table-permissions/jobs.tablepermission.yml', 'scope: Contact');
  fail(ppPerms([tp]));
});

// ── artifact-no-bearer ───────────────────────────────────────────────────────
const noBearer = RULES['artifact-no-bearer'];

test('no-bearer PASS: portal source with no hardcoded bearer token', () => {
  pass(noBearer([file('power-pages/src/lib/webapi.ts', 'const res = await fetch("/_api/js_jobs");')]));
});
test('no-bearer FAIL: a hardcoded Authorization: Bearer token', () => {
  fail(noBearer([file('power-pages/src/lib/webapi.ts', 'headers: { authorization: "bearer abcdef0123456789" }')]));
});
