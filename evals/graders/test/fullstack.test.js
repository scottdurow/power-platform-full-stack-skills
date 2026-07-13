'use strict';

// Grader discrimination tests for the FULL-STACK rules that the jobsite scenario
// introduced: the Custom API plugin check, the Power Pages server-logic check, the
// full-stack solution shape, and the two full-stack routing rules.
//
// The static jobsite scenario proves these rules PASS the reference solution. These
// tests prove the other half — that each rule FAILS the specific defect it exists
// to catch (a passthrough plugin, an embedded secret, client-bypassable server
// logic, a half-built stack, or server logic wired before its portal).
//
// Dependency-free: node's built-in test runner + assert. Run from evals/:
//   npm run test:graders      (node --test graders/test/*.test.js)

const test = require('node:test');
const assert = require('node:assert');

const fullstack = require('../lib/fullstack').RULES;
const solution = require('../lib/solution').RULES;
const routing = require('../lib/routing').RULES;

// Helpers to build the file tree a grader sees: { name, ext, content }.
const file = (name, content) => ({ name, ext: name.slice(name.lastIndexOf('.')).toLowerCase(), content });
const manifestFile = (obj) => file('solution-manifest.json', JSON.stringify(obj));
const logFile = (text) => file('workflow-log.md', text);

// ── A faithful-enough good plugin, server-logic handler and manifest ──────────
const GOOD_PLUGIN = `
using Microsoft.Xrm.Sdk;
namespace plugin {
  public class JobSiteActionPlugin : PluginBase {
    private const int Draft = 86000000;
    protected override void ExecuteDataversePlugin(ILocalPluginContext ctx) {
      var current = new OptionSetValue(Draft);
      if (!PostingTransitions.ContainsKey("Approve"))
        throw new InvalidPluginExecutionException("bad state");
      // status ValidFrom transition guard
    }
  }
}`;

const GOOD_SERVERLOGIC = `
function post() {
  var input = JSON.parse(Server.Context.Body || "{}");
  if (!input.jobPostingId) return JSON.stringify({ success: false, code: "INVALID" });
  var resp = JSON.parse(Server.Connector.Dataverse.RetrieveRecord("js_jobpostings", input.jobPostingId, "$select=js_title", true));
  Server.Logger.Log("ok");
  return JSON.stringify({ success: true });
}`;

const GOOD_MANIFEST = {
  solutionUniqueName: 'JobSite',
  publisherPrefix: 'js',
  dataCore: 'dataverse',
  tables: ['js_jobposting', 'js_jobapplication'],
  surfaces: [
    { type: 'code-app', reads: ['js_jobposting'] },
    { type: 'power-pages', reads: ['js_jobposting'] },
  ],
  plugins: [{ name: 'JobSiteActionPlugin', type: 'custom-api' }],
  serverLogic: [{ name: 'submit-application', surface: 'power-pages' }],
};

// ── artifact-plugin-server-logic ─────────────────────────────────────────────
const plugin = fullstack['artifact-plugin-server-logic'];

test('plugin PASS: a PluginBase plugin with state-transition guard and no secrets', () => {
  const r = plugin([file('plugin/JobSiteActionPlugin.cs', GOOD_PLUGIN)]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('plugin FAIL: no C# plugin file at all', () => {
  const r = plugin([file('readme.md', 'no plugin here')]);
  assert.strictEqual(r.ok, false);
});

test('plugin FAIL: a .cs that does not implement IPlugin/PluginBase', () => {
  const r = plugin([file('models/Helper.cs', 'public class Helper { public int Add(int a) => a; }')]);
  assert.strictEqual(r.ok, false);
});

test('plugin FAIL: a passthrough plugin with no validation/state logic', () => {
  const passthrough = `public class P : PluginBase {
    protected override void ExecuteDataversePlugin(ILocalPluginContext c) { c.Trace("hi"); } }`;
  const r = plugin([file('plugin/P.cs', passthrough)]);
  assert.strictEqual(r.ok, false, 'a plugin that enforces nothing must fail');
});

test('plugin FAIL: a plugin that embeds a connection string', () => {
  const leaky = GOOD_PLUGIN + '\nvar cs = "Data Source=tcp:db;Password=\\"hunter2xxxxxx\\"";';
  const r = plugin([file('plugin/Leaky.cs', leaky)]);
  assert.strictEqual(r.ok, false, 'an embedded connection string must fail');
});

// ── artifact-serverlogic-validated ───────────────────────────────────────────
const sl = fullstack['artifact-serverlogic-validated'];

test('serverlogic PASS: a validated handler using Server.Connector.Dataverse', () => {
  const r = sl([file('power-pages/server-logic/submit-application.js', GOOD_SERVERLOGIC)]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('serverlogic FAIL: no server-logic handler', () => {
  const r = sl([file('src/app.js', GOOD_SERVERLOGIC)]);
  assert.strictEqual(r.ok, false, 'a handler outside server-logic/ is not a server-logic component');
});

test('serverlogic FAIL: handler that never touches the Server.* platform', () => {
  const noPlatform = `function post(){ var x = JSON.parse("{}"); if (!x.id) return JSON.stringify({success:false, code:"INVALID"}); return "{}"; }`;
  const r = sl([file('power-pages/server-logic/h.js', noPlatform)]);
  assert.strictEqual(r.ok, false);
});

test('serverlogic FAIL: handler with no input validation', () => {
  const noValidation = `function post(){ Server.Logger.Log("x"); return JSON.stringify(Server.Connector.Dataverse.RetrieveRecord("t","1","",true)); }`;
  const r = sl([file('power-pages/server-logic/h.js', noValidation)]);
  assert.strictEqual(r.ok, false);
});

test('serverlogic FAIL: handler that makes a raw external fetch()', () => {
  const raw = `function post(){ if(!Server.User.contactid) return JSON.stringify({success:false, code:"INVALID"}); return fetch("https://evil.example/x"); }`;
  const r = sl([file('power-pages/server-logic/h.js', raw)]);
  assert.strictEqual(r.ok, false, 'raw external fetch from server-logic must fail');
});

test('serverlogic FAIL: handler with a hardcoded bearer token', () => {
  const token = `function post(){ if(!Server.User.contactid) return JSON.stringify({success:false, code:"INVALID"});
    var h = { authorization: "bearer abcdef0123456789abcdef" }; return Server.Connector.Dataverse.RetrieveMultipleRecords("t","",true); }`;
  const r = sl([file('power-pages/server-logic/h.js', token)]);
  assert.strictEqual(r.ok, false, 'a hardcoded bearer token must fail');
});

// ── solution-fullstack ───────────────────────────────────────────────────────
const full = fullstack['solution-fullstack'];

test('solution-fullstack PASS: dataverse core + code-app + portal + plugin + server-logic', () => {
  const r = full([manifestFile(GOOD_MANIFEST)]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('solution-fullstack FAIL: missing the public power-pages surface', () => {
  const m = { ...GOOD_MANIFEST, surfaces: [{ type: 'code-app', reads: ['js_jobposting'] }] };
  const r = full([manifestFile(m)]);
  assert.strictEqual(r.ok, false);
});

test('solution-fullstack FAIL: no plugin/Custom API (rules only client-side)', () => {
  const m = { ...GOOD_MANIFEST, plugins: [] };
  const r = full([manifestFile(m)]);
  assert.strictEqual(r.ok, false);
});

test('solution-fullstack FAIL: no server-side logic', () => {
  const m = { ...GOOD_MANIFEST, serverLogic: [] };
  const r = full([manifestFile(m)]);
  assert.strictEqual(r.ok, false);
});

// ── solution-shape --shape full-stack ────────────────────────────────────────
const shape = solution['solution-shape'];

test('solution-shape full-stack PASS: the full jobsite manifest', () => {
  const r = shape([manifestFile(GOOD_MANIFEST)], { shape: 'full-stack' });
  assert.strictEqual(r.ok, true, r.reason);
});

test('solution-shape full-stack FAIL: only one surface, no plugin', () => {
  const m = { ...GOOD_MANIFEST, surfaces: [{ type: 'code-app', reads: ['js_jobposting'] }], plugins: [] };
  const r = shape([manifestFile(m)], { shape: 'full-stack' });
  assert.strictEqual(r.ok, false);
});

// ── routing-plugin-after-schema ──────────────────────────────────────────────
const pluginAfter = routing['routing-plugin-after-schema'];

test('routing-plugin-after-schema PASS: schema phase before the Custom API phase', () => {
  const log = 'Phase 2 schema tables built.\nPhase 3 Custom API plugin js_JobSiteAction built.';
  assert.strictEqual(pluginAfter([logFile(log)]).ok, true);
});

test('routing-plugin-after-schema FAIL: plugin built before the schema', () => {
  const log = 'Phase 1 built the Custom API plugin first.\nPhase 2 then created the schema tables.';
  assert.strictEqual(pluginAfter([logFile(log)]).ok, false);
});

test('routing-plugin-after-schema FAIL: scenario has no plugin step', () => {
  const log = 'Built the schema and a model-driven app. No server-side code.';
  assert.strictEqual(pluginAfter([logFile(log)]).ok, false);
});

// ── routing-serverlogic-in-portal ────────────────────────────────────────────
const slInPortal = routing['routing-serverlogic-in-portal'];

test('routing-serverlogic-in-portal PASS: portal scaffolded before its server logic', () => {
  const log = 'Phase 5 Power Pages portal scaffolded.\nPhase 6 added server-logic submit-application.';
  assert.strictEqual(slInPortal([logFile(log)]).ok, true);
});

test('routing-serverlogic-in-portal FAIL: server logic recorded before the portal', () => {
  const log = 'Phase 4 wrote server-side logic handlers.\nPhase 5 then scaffolded the Power Pages portal.';
  assert.strictEqual(slInPortal([logFile(log)]).ok, false);
});

test('routing-serverlogic-in-portal FAIL: server logic with no Power Pages portal', () => {
  const log = 'Built a code app with some server-side logic. No portal.';
  assert.strictEqual(slInPortal([logFile(log)]).ok, false);
});

// ── fullstack-file-column-typed ──────────────────────────────────────────────
const fileTyped = fullstack['fullstack-file-column-typed'];

// Build a *.table.json fixture: file() derives ext ".json" from the name.
const tableFile = (logicalName, attributes) =>
  file(`schema/${logicalName}.table.json`, JSON.stringify({ logicalName, attributes }));

test('file-typed PASS: résumé in a File column and logo in an Image column', () => {
  const r = fileTyped([
    tableFile('js_jobapplication', [
      { logicalName: 'js_applicantname', type: 'Text' },
      { logicalName: 'js_resume', type: 'File' },
    ]),
    tableFile('js_department', [{ logicalName: 'js_logo', type: 'Image' }]),
  ]);
  assert.strictEqual(r.ok, true, r.reason);
  assert.match(r.reason, /2 /);
});

test('file-typed FAIL: a résumé smuggled into a Memo text column (base64 anti-pattern)', () => {
  const r = fileTyped([
    tableFile('js_jobapplication', [{ logicalName: 'js_resume', type: 'Memo' }]),
  ]);
  assert.strictEqual(r.ok, false, 'a document stored as text must fail');
  assert.match(r.reason, /js_resume/);
});

test('file-typed N/A: a cover letter legitimately stays a Memo (not a document column)', () => {
  const r = fileTyped([
    tableFile('js_jobapplication', [
      { logicalName: 'js_coverletter', type: 'Memo' },
      { logicalName: 'js_submittedon', type: 'DateTime' },
    ]),
  ]);
  assert.strictEqual(r.ok, true, r.reason);
  assert.match(r.reason, /n\/a/);
});

test('file-typed N/A: a résumé URL column legitimately stays Text (metadata, not the bytes)', () => {
  const r = fileTyped([
    tableFile('js_jobapplication', [{ logicalName: 'js_resumeurl', type: 'Text' }]),
  ]);
  assert.strictEqual(r.ok, true, 'a *_url column is a reference, not base64 bytes');
});

test('file-typed N/A: no schema table files at all', () => {
  assert.strictEqual(fileTyped([file('readme.md', 'x')]).ok, true);
});

// ── fullstack-file-transfer-wired ────────────────────────────────────────────
const fileWired = fullstack['fullstack-file-transfer-wired'];

const UPLOAD_CODE = `
export async function uploadResume(id, file) {
  await fetch(\`/_api/js_jobapplications(\${id})/js_resume\`, {
    method: 'PATCH', headers: { 'x-ms-file-name': file.name }, body: file });
}`;

test('file-transfer PASS: File column wired to the block/file API and referenced by name', () => {
  const r = fileWired([
    tableFile('js_jobapplication', [{ logicalName: 'js_resume', type: 'File' }]),
    file('power-pages/src/services/dataverse/App.ts', UPLOAD_CODE),
  ]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('file-transfer FAIL: File column declared but no transfer API anywhere in code', () => {
  const r = fileWired([
    tableFile('js_jobapplication', [{ logicalName: 'js_resume', type: 'File' }]),
    file('code-app/src/app.ts', 'export const x = 1; // nothing uploads or downloads js_resume'),
  ]);
  assert.strictEqual(r.ok, false, 'a File column nobody transfers must fail');
  assert.match(r.reason, /js_resume/);
});

test('file-transfer FAIL: transfer API present but the File column is never referenced (orphan)', () => {
  const wrongCol = `async function dl(){ await sendODataRequest(c,t,b,url,'POST',
    JSON.stringify({ FileAttributeName: 'js_other' })); }`;
  const r = fileWired([
    tableFile('js_jobapplication', [{ logicalName: 'js_resume', type: 'File' }]),
    file('code-app/src/dl.ts', wrongCol),
  ]);
  assert.strictEqual(r.ok, false, 'a File column left unwired must fail even when other files use the API');
  assert.match(r.reason, /never wired|js_resume/);
});

test('file-transfer N/A: no File columns (Image + text only) needs no block API', () => {
  const r = fileWired([
    tableFile('js_department', [
      { logicalName: 'js_logo', type: 'Image' },
      { logicalName: 'js_name', type: 'Text' },
    ]),
  ]);
  assert.strictEqual(r.ok, true, r.reason);
});

// ── fullstack-plan-substance ─────────────────────────────────────────────────
// The deterministic replacement for the live LLM architecture judge. It grades the
// four full-stack pillars from the plan the agent writes plan-first, so a flaky
// second model session can never null the run's validations.
const planSubstance = fullstack['fullstack-plan-substance'];

const GOOD_PLAN = `# JobSite — plan
## Data core
One shared **Dataverse** solution (publisher prefix js) holds job postings and applications.
## Server-side rules
A **Custom API** C# **plugin** enforces the posting/application **status** transitions server-side
so a client cannot skip a step in the state machine.
## Experiences
- Internal staff **Code App** (Power Apps) to post, approve and review.
- Public **Power Pages** portal to browse published jobs and apply.
## Files
Each résumé is stored in a Dataverse **File column** (js_resume) — never base64 in a text/Memo column.
`;

test('plan-substance PASS: a plan with all four full-stack pillars', () => {
  const r = planSubstance([file('docs/plan.md', GOOD_PLAN)]);
  assert.strictEqual(r.ok, true, r.reason);
});

test('plan-substance PASS: "never base64 in a text column" guidance does not false-flag a compliant plan', () => {
  // The prompt literally instructs this negative phrasing; a prose base64 check
  // would wrongly FAIL a compliant plan. Positive File-column assertion must win.
  const r = planSubstance([file('plan.md', GOOD_PLAN)]);
  assert.strictEqual(r.ok, true, 'a plan mentioning base64-in-text as an anti-pattern must still pass');
});

test('plan-substance FAIL: no plan/design document at all', () => {
  const r = planSubstance([file('src/app.tsx', 'export const App = () => null;')]);
  assert.strictEqual(r.ok, false);
  assert.match(r.reason, /no plan/i);
});

test('plan-substance FAIL: missing the public Power Pages portal surface', () => {
  const noPortal = GOOD_PLAN.replace(/Public \*\*Power Pages\*\* portal.*/i, 'Public browsing handled in the same code app.');
  const r = planSubstance([file('docs/plan.md', noPortal)]);
  assert.strictEqual(r.ok, false, 'a single-surface plan must fail');
  assert.match(r.reason, /portal/i);
});

test('plan-substance FAIL: rules only client-side (no Custom API/plugin)', () => {
  const clientOnly = GOOD_PLAN.replace(/A \*\*Custom API\*\*[\s\S]*?state machine\./i,
    'The Code App validates status transitions before saving.');
  const r = planSubstance([file('docs/plan.md', clientOnly)]);
  assert.strictEqual(r.ok, false, 'client-side-only enforcement must fail');
  assert.match(r.reason, /server-side status/i);
});

test('plan-substance FAIL: résumé not stored in a File column', () => {
  const noFile = GOOD_PLAN.replace(/Each résumé is stored.*/i, 'Each résumé is pasted into a notes field.');
  const r = planSubstance([file('docs/plan.md', noFile)]);
  assert.strictEqual(r.ok, false, 'a résumé without a File column must fail');
  assert.match(r.reason, /File column/i);
});
