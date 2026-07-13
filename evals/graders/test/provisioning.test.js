'use strict';

// Grader discrimination tests for the PROVISIONING rules (provisioning.js):
// the "provisioning is deterministic, so grade it" layer.
//
// Each rule is proven BOTH ways — it PASSES a well-formed Provisioning Standard
// artifact and FAILS the specific defect it exists to catch (above all the two
// Power Pages "zombie" lessons: never pre-create the website record; always
// verify >= 1 site language).
//
// Shapes: authored files are YAML — the manifest carries INLINE params and
// order-implied dependencies (no dependsOn); the resource discriminator is
// `type` (not resourceType). Out-of-band steps are recorded against state.
//
// Dependency-free: node's built-in test runner + assert. Run from evals/:
//   npm run test:graders      (node --test graders/test/*.test.js)

const test = require('node:test');
const assert = require('node:assert');

const prov = require('../lib/provisioning').RULES;
const YAML = require('../lib/yaml-lite');

// A JSON file object (for negative cases / non-YAML inputs).
const json = (name, obj) => ({
  name,
  ext: name.slice(name.lastIndexOf('.')).toLowerCase(),
  content: typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2),
});
// A YAML file object (for the manifest/state); pass an object → yaml-lite.stringify.
const yaml = (name, obj) => ({
  name,
  ext: name.slice(name.lastIndexOf('.')).toLowerCase(),
  content: typeof obj === 'string' ? obj : YAML.stringify(obj),
});
const plan = (text) => ({ name: 'plan.md', ext: '.md', content: text });

// ── Reusable well-formed artifacts (v2: inline params, order-implied, `type`) ─
const PP_RESOURCE = {
  id: 'portal',
  type: 'powerpages-site',
  params: { siteName: 'JobSite', subdomain: 'jobsite', templateName: 'DefaultPortalTemplate', selectedBaseLanguage: 1033 },
  verify: { minSiteLanguages: 1 },
};

const MANIFEST = {
  schema: 'provision-manifest/v1',
  name: 'jobsite',
  resources: [
    { id: 'env', type: 'environment', params: { displayName: 'JobSite', region: 'unitedstates' } },
    { id: 'codeapps-on', type: 'environment-setting', params: { setting: 'powerApps_AllowCodeApps', value: true } },
    { id: 'conn', type: 'connection', params: { connector: 'shared_commondataserviceforapps', displayName: 'Dataverse' } },
    PP_RESOURCE,
  ],
};
const manifestFile = (m) => yaml('provision.manifest.yaml', m || MANIFEST);

const OOB_STEP = {
  id: 'mcp-governance-switch',
  type: 'environment-setting',
  surface: 'ppac',
  why: 'The MCP master/preview governance switch has no pac command or API endpoint.',
  steps: ['Open PPAC', 'Open the MCP (preview) governance switch', 'Toggle On', 'Save'],
  verify: 'The switch reads On in the admin portal (no programmatic probe)',
  blocking: true,
};

const STATE = {
  schema: 'provision-state/v1',
  name: 'jobsite',
  resources: {
    env: { type: 'environment', status: 'Succeeded', outputs: { environmentId: 'b5fd31e3-c6be-e2bd-bb35-3ed25c733104', environmentUrl: 'https://org1a20d015.crm.dynamics.com/' } },
    conn: { type: 'connection', status: 'Succeeded', outputs: { connectionId: '9c1e0b2a4d5f4e7a8b3c1d2e3f4a5b6c' } },
  },
};

// ── provision-manifest-valid ─────────────────────────────────────────────────
const manifestValid = prov['provision-manifest-valid'];

test('manifest-valid PASS: ordered resources, canonical types, inline params', () => {
  const r = manifestValid([manifestFile()]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('manifest-valid FAIL: no manifest present', () => {
  const r = manifestValid([json('solution-manifest.json', { tables: [] })]);
  assert.strictEqual(r.ok, false);
});

test('manifest-valid FAIL: non-canonical type', () => {
  const bad = { schema: 'provision-manifest/v1', resources: [{ id: 'x', type: 'flow', params: {} }] };
  const r = manifestValid([manifestFile(bad)]);
  assert.strictEqual(r.ok, false);
});

test('manifest-valid FAIL: duplicate resource id', () => {
  const bad = { schema: 'provision-manifest/v1', resources: [
    { id: 'a', type: 'connection', params: {} },
    { id: 'a', type: 'environment-setting', params: {} },
  ] };
  const r = manifestValid([manifestFile(bad)]);
  assert.strictEqual(r.ok, false);
});

test('manifest-valid FAIL: params is not an inline object', () => {
  const bad = { schema: 'provision-manifest/v1', resources: [{ id: 'a', type: 'connection', params: 'connection.params.json' }] };
  const r = manifestValid([manifestFile(bad)]);
  assert.strictEqual(r.ok, false);
});

// ── provision-params-valid ───────────────────────────────────────────────────
const paramsValid = prov['provision-params-valid'];

test('params-valid PASS: canonical types, inline params, no secrets', () => {
  const r = paramsValid([manifestFile()]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('params-valid FAIL: no manifest present', () => {
  const r = paramsValid([json('random.json', { hello: 'world' })]);
  assert.strictEqual(r.ok, false);
});

test('params-valid FAIL: non-canonical type', () => {
  const bad = { schema: 'provision-manifest/v1', resources: [{ id: 'x', type: 'webhook', params: {} }] };
  const r = paramsValid([manifestFile(bad)]);
  assert.strictEqual(r.ok, false);
});

test('params-valid FAIL: hard-coded secret in a resource params', () => {
  const bad = { schema: 'provision-manifest/v1', resources: [
    { id: 'conn', type: 'connection', params: { displayName: 'X', clientSecret: 'super-secret-value' } },
  ] };
  const r = paramsValid([manifestFile(bad)]);
  assert.strictEqual(r.ok, false);
});

// ── provision-manual-step-shape ──────────────────────────────────────────────
// Out-of-band steps are recorded against the resource that needed them, in
// state.resources[id].manualSteps[] — the grader collects them from there.
const manualShape = prov['provision-manual-step-shape'];

const stateWithManual = (step) => yaml('provision.state.yaml', {
  schema: 'provision-state/v1',
  name: 'jobsite',
  resources: {
    'mcp-governance': { type: 'environment-setting', status: 'ManualStepRequired', outputs: {}, manualSteps: [step] },
  },
});

test('manual-step-shape PASS: a folded step has why + verify', () => {
  const r = manualShape([stateWithManual(OOB_STEP)]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('manual-step-shape PASS (vacuous): state records no out-of-band steps', () => {
  const r = manualShape([yaml('provision.state.yaml', STATE)]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('manual-step-shape FAIL: a step is missing its verify', () => {
  const noVerify = { ...OOB_STEP };
  delete noVerify.verify;
  const r = manualShape([stateWithManual(noVerify)]);
  assert.strictEqual(r.ok, false);
});

test('manual-step-shape FAIL: unknown surface', () => {
  const r = manualShape([stateWithManual({ ...OOB_STEP, surface: 'azure-portal' })]);
  assert.strictEqual(r.ok, false);
});

// ── provision-powerpages-no-precreate ────────────────────────────────────────
const noPrecreate = prov['provision-powerpages-no-precreate'];

test('pp-no-precreate PASS: DefaultPortalTemplate, no websiteRecordId', () => {
  const r = noPrecreate([manifestFile()]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('pp-no-precreate PASS (n/a): no powerpages-site resource', () => {
  const m = { schema: 'provision-manifest/v1', resources: [{ id: 'conn', type: 'connection', params: {} }] };
  const r = noPrecreate([manifestFile(m)]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('pp-no-precreate FAIL: pins a pre-created websiteRecordId', () => {
  const m = { schema: 'provision-manifest/v1', resources: [
    { ...PP_RESOURCE, params: { ...PP_RESOURCE.params, websiteRecordId: '1af3b3f2-817d-f111-ab0e-000d3a5b6c1b' } },
  ] };
  const r = noPrecreate([manifestFile(m)]);
  assert.strictEqual(r.ok, false);
});

test('pp-no-precreate FAIL: wrong template (Blank)', () => {
  const m = { schema: 'provision-manifest/v1', resources: [
    { ...PP_RESOURCE, params: { ...PP_RESOURCE.params, templateName: 'BlankPortalTemplate' } },
  ] };
  const r = noPrecreate([manifestFile(m)]);
  assert.strictEqual(r.ok, false);
});

test('pp-no-precreate FAIL: plan describes pre-create-then-activate', () => {
  const text = '# Plan\nWe pre-create the mspp_website record, then activate against it using the template.';
  const r = noPrecreate([manifestFile(), plan(text)]);
  assert.strictEqual(r.ok, false);
});

// ── provision-powerpages-verify-language ─────────────────────────────────────
const verifyLang = prov['provision-powerpages-verify-language'];

test('pp-verify-language PASS: resource declares verify.minSiteLanguages >= 1', () => {
  const r = verifyLang([manifestFile()]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('pp-verify-language FAIL: no verify declared anywhere', () => {
  const pp = { ...PP_RESOURCE };
  delete pp.verify;
  const m = { schema: 'provision-manifest/v1', resources: [pp] };
  const r = verifyLang([manifestFile(m)]);
  assert.strictEqual(r.ok, false);
});

// ── provision-state-valid ────────────────────────────────────────────────────
const stateValid = prov['provision-state-valid'];

test('state-valid PASS: resource map with valid statuses + canonical types', () => {
  const r = stateValid([yaml('provision.state.yaml', STATE)]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('state-valid FAIL: none present', () => {
  const r = stateValid([json('realrun-config.json', { schema: 'realrun/v1' })]);
  assert.strictEqual(r.ok, false);
});

test('state-valid FAIL: a recorded resource has an invalid status', () => {
  const bad = { ...STATE, resources: { conn: { type: 'connection', status: 'Deployed' } } };
  const r = stateValid([yaml('provision.state.yaml', bad)]);
  assert.strictEqual(r.ok, false);
});

test('state-valid FAIL: a recorded resource has a non-canonical type', () => {
  const bad = { ...STATE, resources: { sol: { type: 'flow', status: 'Succeeded' } } };
  const r = stateValid([yaml('provision.state.yaml', bad)]);
  assert.strictEqual(r.ok, false);
});
