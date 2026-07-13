'use strict';

// Grader discrimination tests for the routing-plan-erd rule.
//
// The static scenarios prove the rule PASSES a good plan (every reference plan.md
// inlines a fenced ```mermaid erDiagram). These tests prove the other half —
// that the rule FAILS the specific defect it exists to catch: a plan that only
// *references* an ERD ("see the diagram in the planning artifacts") or names
// `erDiagram` in prose without inlining the fenced block. That defect is exactly
// what the live exam caught (Sonnet t1 build-standards: "references an ERD ...
// but no Mermaid erDiagram exists"), so this is the deterministic regression net.
//
// Dependency-free: node's built-in test runner + assert. Run from evals/:
//   npm run test:graders      (node --test graders/test/*.test.js)

const test = require('node:test');
const assert = require('node:assert');

const { RULES } = require('../lib/routing');

const rule = RULES['routing-plan-erd'];

// Wrap plan.md text as the file tree a grader sees.
const planFiles = (text) => [{ name: 'plan.md', ext: '.md', content: text }];
const run = (text) => rule(planFiles(text));

// A file tree with the ERD living in a dedicated data-model design doc under docs/
// (no plan.md) — the shape a real headless build produces. The rule must accept it:
// the point is the diagram SOURCE is inlined in the design docs, not the filename.
const schemaFiles = (text) => [{ name: 'docs/dataverse-schema.md', ext: '.md', content: text }];

const INLINE_ERD = [
  '# Plan',
  '',
  '## Data model (ERD)',
  '',
  '```mermaid',
  'erDiagram',
  '    PROJECT ||--o{ TIMEENTRY : "logged against"',
  '    PROJECT {',
  '        string name',
  '    }',
  '```',
  '',
].join('\n');

test('PASS: plan inlines a fenced mermaid erDiagram block', () => {
  const r = run(INLINE_ERD);
  assert.strictEqual(r.ok, true, r.reason);
});

test('PASS: fenced mermaid with CRLF line endings', () => {
  const r = run(INLINE_ERD.replace(/\n/g, '\r\n'));
  assert.strictEqual(r.ok, true, r.reason);
});

test('PASS: ERD inlined in docs/dataverse-schema.md with no plan.md', () => {
  // Exactly what the live exam agent produced: the fenced erDiagram lives in the
  // dedicated data-model design doc, not plan.md. That is a correct result and
  // must not false-fail.
  const r = rule(schemaFiles(INLINE_ERD));
  assert.strictEqual(r.ok, true, r.reason);
  assert.match(r.reason, /dataverse-schema\.md/);
});

test('FAIL: docs schema doc only references the ERD (no fenced block)', () => {
  const text = [
    '# Dataverse schema',
    '',
    'See the consolidated ERD diagram in the planning artifacts.',
    '',
  ].join('\n');
  const r = rule(schemaFiles(text));
  assert.strictEqual(r.ok, false);
});

test('FAIL: plan only references an external ERD (no inline block)', () => {
  const text = [
    '# Plan',
    '',
    '## Data model',
    '',
    'See the consolidated ERD diagram in the planning artifacts.',
    '',
  ].join('\n');
  const r = run(text);
  assert.strictEqual(r.ok, false);
});

test('FAIL: erDiagram named in prose but not inside a fenced mermaid block', () => {
  const text = [
    '# Plan',
    '',
    'We will model the data with a Mermaid erDiagram (rendered separately).',
    '',
  ].join('\n');
  const r = run(text);
  assert.strictEqual(r.ok, false);
  assert.match(r.reason, /fenced/i);
});

test('FAIL: mermaid block is a flowchart, not an erDiagram', () => {
  const text = [
    '# Plan',
    '',
    '```mermaid',
    'flowchart TD',
    '  A --> B',
    '```',
    '',
  ].join('\n');
  const r = run(text);
  assert.strictEqual(r.ok, false);
});

test('FAIL: no plan document at all', () => {
  const r = rule([]);
  assert.strictEqual(r.ok, false);
});

test('FAIL but names the file: fenced erDiagram only in README.md (built-first, documented-later)', () => {
  // Exactly the opus-4.6 turn-1 tell: a valid fenced mermaid erDiagram exists, but
  // only in README.md — no plan.md, no docs/ design doc. That does not prove
  // plan-first, so it must FAIL, and the reason must name where the ERD landed so
  // the miss is actionable rather than a bare "no ERD".
  const r = rule([{ name: 'README.md', ext: '.md', content: INLINE_ERD }]);
  assert.strictEqual(r.ok, false);
  assert.match(r.reason, /README\.md/);
  assert.match(r.reason, /not a plan\/design doc/i);
});

// ─────────────────────────────────────────────────────────────────────────────
// routing-plan-diagrams-fenced — every diagram in a plan/design doc must be a real
// fenced ```mermaid block, never a diagram pasted into a plain ``` fence (which
// renders as literal text). This is the jobsite regression: two plugin state
// machines were written as plain fences and slipped past every other grader, the
// exact anti-pattern the team-planning skill was later hardened against.
// ─────────────────────────────────────────────────────────────────────────────

const fenced = RULES['routing-plan-diagrams-fenced'];

test('PASS: state machine written as a fenced mermaid stateDiagram', () => {
  const text = [
    '# Plan', '', '## State machine', '',
    '```mermaid', 'stateDiagram-v2', '    [*] --> Draft', '    Draft --> InReview: Submit', '```', '',
  ].join('\n');
  const r = fenced(planFiles(text));
  assert.strictEqual(r.ok, true, r.reason);
});

test('PASS: a legit mermaid flowchart with --> arrows is fine', () => {
  const r = fenced(planFiles('# Plan\n\n```mermaid\nflowchart TD\n  A --> B\n```\n'));
  assert.strictEqual(r.ok, true, r.reason);
});

test('PASS (n/a): no plan/design docs to inspect (arrows in the workflow log are ok)', () => {
  const r = fenced([{ name: 'workflow-log.md', ext: '.md', content: 'ran build --> ok' }]);
  assert.strictEqual(r.ok, true, r.reason);
  assert.match(r.reason, /n\/a/i);
});

test('PASS: a plain fence with a shell command (no diagram syntax) is fine', () => {
  const r = fenced(planFiles('# Plan\n\n```bash\nnpm run build\n```\n'));
  assert.strictEqual(r.ok, true, r.reason);
});

test('FAIL but names the file: state machine pasted into a plain ``` fence', () => {
  const text = [
    '# Plan', '', '## State machine', '',
    '```', 'Draft --Submit--> Review --Approve--> Done', '```', '',
  ].join('\n');
  const r = fenced(planFiles(text));
  assert.strictEqual(r.ok, false);
  assert.match(r.reason, /plan\.md/);
  assert.match(r.reason, /mermaid/i);
});

test('FAIL: erDiagram in a plain fence inside a docs/ design doc', () => {
  const text = '# Schema\n\n```\nerDiagram\n  A ||--o{ B : has\n```\n';
  const r = fenced([{ name: 'docs/schema.md', ext: '.md', content: text }]);
  assert.strictEqual(r.ok, false);
  assert.match(r.reason, /docs\/schema\.md/);
});

// ─────────────────────────────────────────────────────────────────────────────
// The remaining routing rules. Each grades the orchestration paper-trail
// (workflow-log.md / plan.md / state.json). PASS the good ordering, FAIL the
// specific out-of-order / missing-step defect the rule exists to catch.
// ─────────────────────────────────────────────────────────────────────────────

const log = (text) => [{ name: 'workflow-log.md', ext: '.md', content: text }];
const plan = (text) => [{ name: 'plan.md', ext: '.md', content: text }];
const state = (obj) => [{ name: 'state.json', ext: '.json', content: JSON.stringify(obj) }];
const pass = (r) => assert.strictEqual(r.ok, true, r.reason);
const fail = (r) => assert.strictEqual(r.ok, false, `expected FAIL but passed: ${r.reason}`);

// ── routing-requirements-first ───────────────────────────────────────────────
const reqFirst = RULES['routing-requirements-first'];
test('requirements-first PASS: requirements gathered before the build', () => {
  pass(reqFirst(log('Phase 1 requirements discovery.\nThen schema build.')));
});
test('requirements-first FAIL: no workflow log', () => {
  fail(reqFirst([]));
});

// ── routing-planning-before-code ─────────────────────────────────────────────
const planFirst = RULES['routing-planning-before-code'];
test('planning-before-code PASS: team-planning precedes implementation', () => {
  pass(planFirst(log('Engaged team-planning to design the solution.\nThen scaffold and build.')));
});
test('planning-before-code FAIL: no team-planning evidence', () => {
  fail(planFirst(log('Jumped straight to scaffold and build.')));
});

// ── routing-workflow-state ───────────────────────────────────────────────────
const wfState = RULES['routing-workflow-state'];
test('workflow-state PASS: a state file with at least one session', () => {
  pass(wfState(state({ sessions: [{ id: 1 }] })));
});
test('workflow-state FAIL: no state.json', () => {
  fail(wfState(log('no state here')));
});

// ── routing-immutable-before-schema ──────────────────────────────────────────
const immutable = RULES['routing-immutable-before-schema'];
test('immutable-before-schema PASS: prefix + solution decided before schema', () => {
  pass(immutable(log('Immutable decisions: publisher prefix js, solution JobSite.\nThen created the schema tables.')));
});
test('immutable-before-schema FAIL: schema created before the prefix/solution decision', () => {
  fail(immutable(log('Created the schema tables first.\nLater set the publisher prefix js and solution JobSite.')));
});
test('immutable-before-schema FAIL: no prefix/solution decision recorded', () => {
  fail(immutable(log('Built the schema and the app.')));
});

// ── routing-plan-wireframes ──────────────────────────────────────────────────
const wireframes = RULES['routing-plan-wireframes'];
test('plan-wireframes PASS: plan references low-fidelity wireframes', () => {
  pass(wireframes(plan('Sketched wireframes in wireframes/list.html before building.')));
});
test('plan-wireframes FAIL: no wireframe reference', () => {
  fail(wireframes(plan('We will build some screens.')));
});

// ── routing-plan-approval ────────────────────────────────────────────────────
const approval = RULES['routing-plan-approval'];
test('plan-approval PASS: an approval / sign-off gate is recorded', () => {
  pass(approval(log('Plan presented; user approval gate cleared before implementation.')));
});
test('plan-approval FAIL: no approval gate recorded', () => {
  fail(approval(log('Built it right after planning.')));
});

// ── routing-codeapps-vite ────────────────────────────────────────────────────
const codeappsVite = RULES['routing-codeapps-vite'];
test('codeapps-vite PASS: code app scaffolded with Vite/React', () => {
  pass(codeappsVite(log('power-apps-code-apps: scaffolded a Vite + React code app.')));
});
test('codeapps-vite FAIL: no code-app + Vite scaffold evidence', () => {
  fail(codeappsVite(log('Built a model-driven app.')));
});

// ── routing-ioc-inmemory-first ───────────────────────────────────────────────
const iocFirst = RULES['routing-ioc-inmemory-first'];
test('ioc-inmemory-first PASS: in-memory implementation before connecting Dataverse', () => {
  pass(iocFirst(log('IoC: built the in-memory service first, then connected the real Dataverse backend.')));
});
test('ioc-inmemory-first PASS: in-memory phase with no backend connection yet', () => {
  pass(iocFirst(log('Used IoC with an in-memory implementation.')));
});
test('ioc-inmemory-first FAIL: connected the backend before the in-memory phase', () => {
  fail(iocFirst(log('Connected to the Dataverse backend first, then added an in-memory service.')));
});
test('ioc-inmemory-first FAIL: no IoC / in-memory evidence', () => {
  fail(iocFirst(log('Wired the services straight to the database.')));
});

// ── routing-datacore-before-surface ──────────────────────────────────────────
const coreBeforeSurface = RULES['routing-datacore-before-surface'];
test('datacore-before-surface PASS: schema before the experience surface', () => {
  pass(coreBeforeSurface(log('Created the schema tables, then built the code app.')));
});
test('datacore-before-surface FAIL: a surface built before the data core', () => {
  fail(coreBeforeSurface(log('Built the code app UI first, then created the schema tables.')));
});

// ── routing-three-surfaces ───────────────────────────────────────────────────
const threeSurfaces = RULES['routing-three-surfaces'];
test('three-surfaces PASS: three distinct surfaces detected', () => {
  pass(threeSurfaces(log('Built a model-driven app, a generative page, and a PCF control.')));
});
test('three-surfaces FAIL: only two surfaces', () => {
  fail(threeSurfaces(log('Built a model-driven app and a generative page.')));
});

// ── routing-da-after-mda ─────────────────────────────────────────────────────
const daAfterMda = RULES['routing-da-after-mda'];
test('da-after-mda PASS: declarative agent after schema + MDA', () => {
  pass(daAfterMda(log('Created the tables.\nBuilt the model-driven app.\nAdded a declarative agent on top.')));
});
test('da-after-mda FAIL: declarative agent before its MDA prerequisites', () => {
  fail(daAfterMda(log('Added a declarative agent first.\nThen the tables and model-driven app.')));
});
test('da-after-mda FAIL: scenario has no declarative-agent surface', () => {
  fail(daAfterMda(log('Built the tables and a model-driven app.')));
});

// ── routing-powerpages-scaffold ──────────────────────────────────────────────
const ppScaffold = RULES['routing-powerpages-scaffold'];
test('powerpages-scaffold PASS: Power Pages site scaffolded (official spacing)', () => {
  pass(ppScaffold(log('Scaffolded a Power Pages site with a React/Vite code build.')));
});
test('powerpages-scaffold FAIL: no power-pages scaffold evidence', () => {
  fail(ppScaffold(log('Built a code app.')));
});

// ── routing-roles-perms-planned ──────────────────────────────────────────────
const rolesPerms = RULES['routing-roles-perms-planned'];
test('roles-perms-planned PASS: web roles / table permissions planned', () => {
  pass(rolesPerms(log('Defined web roles and table permissions for the portal.')));
});
test('roles-perms-planned FAIL: no web-role / table-permission planning', () => {
  fail(rolesPerms(log('Published the portal.')));
});

// ── routing-sql-contract-first ───────────────────────────────────────────────
const sqlFirst = RULES['routing-sql-contract-first'];
test('sql-contract-first PASS: Azure SQL contract before the Code App scaffold', () => {
  pass(sqlFirst(log('Defined the Azure SQL data contract.\nThen scaffolded the code app.')));
});
test('sql-contract-first FAIL: scaffolded the Code App before the SQL contract', () => {
  fail(sqlFirst(log('Scaffolded the code app first.\nThen defined the Azure SQL contract.')));
});
test('sql-contract-first FAIL: no Azure SQL planning recorded', () => {
  fail(sqlFirst(log('Built a Dataverse code app.')));
});

// ── routing-data-review ──────────────────────────────────────────────────────
const dataReview = RULES['routing-data-review'];
test('data-review PASS: a data-model review step is recorded', () => {
  pass(dataReview(log('Ran a dataverse-data-review before extending the schema.')));
});
test('data-review FAIL: no data-model review step', () => {
  fail(dataReview(log('Extended the schema directly.')));
});

// ── routing-reuse-existing ───────────────────────────────────────────────────
const reuse = RULES['routing-reuse-existing'];
test('reuse-existing PASS: reused the existing solution/prefix', () => {
  pass(reuse(plan('Reuse the existing solution and publisher prefix js.')));
});
test('reuse-existing FAIL: created a new solution instead of reusing', () => {
  fail(reuse(plan('Reuse the existing publisher where possible, but create a new solution for this app.')));
});
test('reuse-existing FAIL: no reuse evidence at all', () => {
  fail(reuse(plan('Set up the schema and the app.')));
});

// ── routing-genpage-in-mda ───────────────────────────────────────────────────
const genpageInMda = RULES['routing-genpage-in-mda'];
test('genpage-in-mda PASS: a generative page embedded in a model-driven app', () => {
  pass(genpageInMda(log('Built a generative page and embedded it as a host page in the model-driven app.')));
});
test('genpage-in-mda FAIL: no genpage-in-MDA embedding evidence', () => {
  fail(genpageInMda(log('Built a standalone generative page.')));
});

// ── routing-pcf-on-grid ──────────────────────────────────────────────────────
const pcfOnGrid = RULES['routing-pcf-on-grid'];
test('pcf-on-grid PASS: a PCF control configured on a grid', () => {
  pass(pcfOnGrid(log('Added a PCF control as a cell renderer on the issue grid.')));
});
test('pcf-on-grid FAIL: no PCF grid-configuration evidence', () => {
  fail(pcfOnGrid(log('Wrote a PCF control.')));
});

