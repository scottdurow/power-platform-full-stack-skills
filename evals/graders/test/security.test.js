'use strict';

// Grader discrimination tests for the SECURITY & AUTHORIZATION rules (security.js):
// the "privileged operations are not raw client CRUD" thesis.
//
// The static jobsite scenario proves these rules PASS the secure reference solution
// (server-logic that authenticates + enforces ownership, Contact-scoped table
// permissions, a Custom API gate, an auth-model plan, and auth-gated wireframes).
// These tests prove the OTHER half — that each rule FAILS the specific insecure
// pattern it exists to catch (the realrun defects: anonymous/Global create on
// applications, no server gate, missing auth, no auth-gated wireframes).
//
// Dependency-free: node's built-in test runner + assert. Run from evals/:
//   npm run test:graders      (node --test graders/test/*.test.js)

const test = require('node:test');
const assert = require('node:assert');

const security = require('../lib/security').RULES;

const file = (name, content) => ({ name, ext: name.slice(name.lastIndexOf('.')).toLowerCase(), content });

// ── Secure reference-like building blocks ───────────────────────────────────────
const AUTHED_SUBMIT = `
function post() {
  var input = JSON.parse(Server.Context.Body || "{}");
  var contactId = Server.User.contactid;
  if (!contactId) return JSON.stringify({ success: false, error: "You must be signed in to apply.", code: "INVALID" });
  var payload = { "js_ApplicantContact@odata.bind": "/contacts(" + contactId + ")" };
  Server.Connector.Dataverse.CreateRecord("js_jobapplications", JSON.stringify(payload));
  return JSON.stringify({ success: true });
}`;

const OWNED_WITHDRAW = `
function post() {
  var input = JSON.parse(Server.Context.Body || "{}");
  var contactId = Server.User.contactid;
  if (!contactId) return JSON.stringify({ success: false, code: "INVALID" });
  var app = JSON.parse(JSON.parse(Server.Connector.Dataverse.RetrieveRecord("js_jobapplications", input.applicationId, "$select=_js_applicantcontact_value", true)).Body);
  if (String(app["_js_applicantcontact_value"]) !== String(contactId)) {
    return JSON.stringify({ success: false, error: "You can only withdraw your own application.", code: "FORBIDDEN" });
  }
  Server.Connector.Dataverse.ExecuteAction("js_JobSiteAction", JSON.stringify({ Action: "UpdateApplicationStatus" }));
  return JSON.stringify({ success: true });
}`;

const GATE_PLUGIN = `
using Microsoft.Xrm.Sdk;
public class JobSiteActionPlugin : PluginBase {
  protected override void ExecuteDataversePlugin(ILocalPluginContext ctx) {
    // js_JobSiteAction Custom API — WithdrawApplication / UpdateApplicationStatus / Approve / Publish
    if (action == "WithdrawApplication") { /* validate transition */ }
  }
}`;

const PERM_OWNED = `adx_entityname: js_jobapplication
scope: Contact
adx_contactrelationship: js_jobapplication_applicantcontact
privileges:
  - Read
  - Create
  - Write
webRoles:
  - Authenticated Applicant
`;

const PERM_PUBLIC_READ = `adx_entityname: js_jobposting
scope: Global
privileges:
  - Read
webRoles:
  - Authenticated Applicant
`;

const GOOD_PLAN = `# Plan
## Security (Power Pages)
- Applicants must be signed in to apply, withdraw, or track their applications.
- Global Read of published postings; Contact-scoped create/write of the applicant's own
  applications — never a blanket anonymous Global permission.
- Submit/withdraw/status changes run through server logic and the js_JobSiteAction Custom API;
  clients never write the status column directly (enforced server-side).
`;

const SIGN_IN_WF = '<html><body><h1>Sign in</h1><p>Register to apply. Authentication required.</p></body></html>';
const MY_APPS_WF = '<html><body><h1>My Applications</h1><table><tr><td>Under review</td><td>Withdraw</td></tr></table></body></html>';
const PUBLIC_WF = '<html><body><h1>Job Listings</h1></body></html>';

// ── security-auth-required ───────────────────────────────────────────────────
const authReq = security['security-auth-required'];

test('auth-required PASS: server logic gates on Server.User.contactid', () => {
  const r = authReq([file('power-pages/server-logic/submit-application.js', AUTHED_SUBMIT)]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('auth-required FAIL: no server-logic handler at all (anonymous CRUD)', () => {
  const r = authReq([file('power-pages/src/services/dataverse/DataverseApplicationService.ts', 'export const create = () => {};')]);
  assert.strictEqual(r.ok, false);
});

test('auth-required FAIL: server logic exists but never checks the caller identity', () => {
  const noAuth = 'function post() { Server.Connector.Dataverse.CreateRecord("js_jobapplications", "{}"); return "{}"; }';
  const r = authReq([file('power-pages/server-logic/submit-application.js', noAuth)]);
  assert.strictEqual(r.ok, false);
});

// ── security-ownership-enforced ──────────────────────────────────────────────
const owns = security['security-ownership-enforced'];

test('ownership-enforced PASS: withdraw compares record owner to current contact', () => {
  const r = owns([file('power-pages/server-logic/withdraw-application.js', OWNED_WITHDRAW)]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('ownership-enforced FAIL: authenticates but never checks record ownership', () => {
  const r = owns([file('power-pages/server-logic/submit-application.js', AUTHED_SUBMIT)]);
  assert.strictEqual(r.ok, false);
});

// ── security-perms-least-privilege ───────────────────────────────────────────
const perms = security['security-perms-least-privilege'];

test('least-privilege PASS: owned data Contact-scoped, public data Global read-only', () => {
  const r = perms([
    file('power-pages/.powerpages-site/table-permissions/my-applications.tablepermission.yml', PERM_OWNED),
    file('power-pages/.powerpages-site/table-permissions/published-jobs.tablepermission.yml', PERM_PUBLIC_READ),
  ]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('least-privilege FAIL: anonymous Create on the application table', () => {
  const anon = `adx_entityname: js_jobapplication
scope: Global
privileges:
  - Read
  - Create
  - Write
webRoles:
  - Anonymous Users
`;
  const r = perms([file('power-pages/.powerpages-site/table-permissions/anon-apply.tablepermission.yml', anon)]);
  assert.strictEqual(r.ok, false);
});

test('least-privilege FAIL: Global-scope Write on a sensitive table', () => {
  const glob = `adx_entityname: js_jobapplication
scope: Global
privileges:
  - Read
  - Write
webRoles:
  - Authenticated Applicant
`;
  const r = perms([file('power-pages/.powerpages-site/table-permissions/global-apply.tablepermission.yml', glob)]);
  assert.strictEqual(r.ok, false);
});

// ── security-privileged-ops-gated ────────────────────────────────────────────
const gated = security['security-privileged-ops-gated'];

test('privileged-ops-gated PASS: a Custom API plugin handles the privileged verbs', () => {
  const r = gated([file('plugin/JobSiteActionPlugin.cs', GATE_PLUGIN)]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('privileged-ops-gated PASS: server logic handles submit/withdraw', () => {
  const r = gated([file('power-pages/server-logic/withdraw-application.js', OWNED_WITHDRAW)]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('privileged-ops-gated FAIL: no server-side gate — privileged writes would be client CRUD', () => {
  const r = gated([
    file('power-pages/.powerpages-site/table-permissions/my-applications.tablepermission.yml', PERM_OWNED),
    file('power-pages/src/services/dataverse/DataverseApplicationService.ts', 'export const submit = () => {};'),
  ]);
  assert.strictEqual(r.ok, false);
});

// ── security-plan-auth-model ─────────────────────────────────────────────────
const planModel = security['security-plan-auth-model'];

test('plan-auth-model PASS: plan documents auth + least-privilege + server-gating', () => {
  const r = planModel([file('plan.md', GOOD_PLAN)]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('plan-auth-model FAIL: plan exposes anonymous applications with no server gate', () => {
  const bad = `# Plan
## Security
- Anonymous Applicants get Global Create on jssite_application so they can submit without sign-in.
- "My Applications" status tracking is Optional.
`;
  const r = planModel([file('plan.md', bad)]);
  assert.strictEqual(r.ok, false);
});

// ── security-wireframes-present ──────────────────────────────────────────────
const wf = security['security-wireframes-present'];

test('wireframes-present PASS: html wireframes incl. sign-in and my-applications', () => {
  const r = wf([
    file('docs/wireframes/portal/sign-in.html', SIGN_IN_WF),
    file('docs/wireframes/portal/my-applications.html', MY_APPS_WF),
    file('docs/wireframes/portal/job-listings.html', PUBLIC_WF),
  ]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('wireframes-present FAIL: wireframes only referenced in the plan, no html files', () => {
  const r = wf([file('plan.md', '- docs/wireframes/portal/sign-in.html\n- docs/wireframes/portal/my-applications.html')]);
  assert.strictEqual(r.ok, false);
});

test('wireframes-present FAIL: public wireframes only, no auth-gated screens', () => {
  const r = wf([
    file('docs/wireframes/portal/job-listings.html', PUBLIC_WF),
    file('docs/wireframes/portal/apply.html', '<html><body><h1>Apply</h1></body></html>'),
  ]);
  assert.strictEqual(r.ok, false);
});
