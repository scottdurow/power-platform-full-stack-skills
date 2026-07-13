'use strict';

// Grader discrimination tests for the Layer-3 SOLUTION rules (graders/lib/solution.js).
//
// Each rule reads solution-manifest.json — the inventory of the assembled solution —
// and grades the WHOLE shape against the reference architecture (one governed data
// core surrounded by the right surfaces). The static scenarios prove each rule
// PASSES its reference manifest; these tests prove it FAILS the specific defect: a
// stray prefix, an orphan surface, the wrong data core, an unbound portal, a
// half-assembled multi-layer solution, a wrong --shape.
//
// (solution-shape --shape full-stack is covered in fullstack.test.js; here we cover
//  the remaining shapes and the eight rules that had no discrimination test.)
//
// Dependency-free: node's built-in test runner + assert. Run from evals/:
//   npm run test:graders      (node --test graders/test/*.test.js)

const test = require('node:test');
const assert = require('node:assert');

const { RULES } = require('../lib/solution');

const manifest = (obj) => [{ name: 'solution-manifest.json', ext: '.json', content: JSON.stringify(obj) }];
const pass = (r) => assert.strictEqual(r.ok, true, r.reason);
const fail = (r) => assert.strictEqual(r.ok, false, `expected FAIL but passed: ${r.reason}`);

// ── solution-single-prefix ───────────────────────────────────────────────────
const singlePrefix = RULES['solution-single-prefix'];

test('single-prefix PASS: every table shares the publisher prefix', () => {
  pass(singlePrefix(manifest({ publisherPrefix: 'js', tables: ['js_jobposting', 'js_jobapplication'] })));
});
test('single-prefix FAIL: a table drops the prefix', () => {
  fail(singlePrefix(manifest({ publisherPrefix: 'js', tables: ['js_jobposting', 'jobapplication'] })));
});
test('single-prefix FAIL: no publisherPrefix declared', () => {
  fail(singlePrefix(manifest({ tables: ['js_x'] })));
});

// ── solution-no-orphan ───────────────────────────────────────────────────────
const noOrphan = RULES['solution-no-orphan'];

test('no-orphan PASS: every surface reads a table in the core', () => {
  pass(noOrphan(manifest({ tables: ['js_a'], surfaces: [{ type: 'code-app', reads: ['js_a'] }] })));
});
test('no-orphan FAIL: a surface reads a table that is not in the core', () => {
  fail(noOrphan(manifest({ tables: ['js_a'], surfaces: [{ type: 'code-app', reads: ['js_ghost'] }] })));
});
test('no-orphan FAIL: a surface reads nothing at all', () => {
  fail(noOrphan(manifest({ tables: ['js_a'], surfaces: [{ type: 'code-app', reads: [] }] })));
});

// ── solution-shape (remaining shapes) ────────────────────────────────────────
const shape = RULES['solution-shape'];

test('shape code-app PASS: exactly one code-app surface', () => {
  pass(shape(manifest({ surfaces: [{ type: 'code-app' }] }), { shape: 'code-app' }));
});
test('shape code-app FAIL: more than one surface', () => {
  fail(shape(manifest({ surfaces: [{ type: 'code-app' }, { type: 'power-pages' }] }), { shape: 'code-app' }));
});
test('shape multi-layer-mda PASS: MDA + >=3 surfaces', () => {
  pass(shape(manifest({ surfaces: [{ type: 'model-driven-app' }, { type: 'generative-page' }, { type: 'pcf-control' }] }), { shape: 'multi-layer-mda' }));
});
test('shape multi-layer-mda FAIL: only two surfaces', () => {
  fail(shape(manifest({ surfaces: [{ type: 'model-driven-app' }, { type: 'pcf-control' }] }), { shape: 'multi-layer-mda' }));
});
test('shape power-pages PASS: a single power-pages surface', () => {
  pass(shape(manifest({ surfaces: [{ type: 'power-pages' }] }), { shape: 'power-pages' }));
});
test('shape data-core PASS: tables and no surfaces', () => {
  pass(shape(manifest({ tables: ['js_a'], surfaces: [] }), { shape: 'data-core' }));
});
test('shape data-core FAIL: a surface leaked into a schema-only solution', () => {
  fail(shape(manifest({ tables: ['js_a'], surfaces: [{ type: 'code-app' }] }), { shape: 'data-core' }));
});
test('shape component PASS: at least one component surface', () => {
  pass(shape(manifest({ surfaces: [{ type: 'pcf-control' }] }), { shape: 'component' }));
});
test('shape FAIL: an unknown shape id is rejected', () => {
  fail(shape(manifest({ surfaces: [] }), { shape: 'not-a-shape' }));
});

// ── solution-codeapp-dataverse ───────────────────────────────────────────────
const codeappDv = RULES['solution-codeapp-dataverse'];

test('codeapp-dataverse PASS: single code-app over a Dataverse core', () => {
  pass(codeappDv(manifest({ dataCore: 'dataverse', surfaces: [{ type: 'code-app' }] })));
});
test('codeapp-dataverse FAIL: the data core is Azure SQL, not Dataverse', () => {
  fail(codeappDv(manifest({ dataCore: 'azure-sql', surfaces: [{ type: 'code-app' }] })));
});
test('codeapp-dataverse FAIL: more than one surface', () => {
  fail(codeappDv(manifest({ dataCore: 'dataverse', surfaces: [{ type: 'code-app' }, { type: 'power-pages' }] })));
});

// ── solution-codeapp-sql ─────────────────────────────────────────────────────
const codeappSql = RULES['solution-codeapp-sql'];

test('codeapp-sql PASS: single code-app over an Azure SQL core', () => {
  pass(codeappSql(manifest({ dataCore: 'azure-sql', surfaces: [{ type: 'code-app' }] })));
});
test('codeapp-sql FAIL: the data core is Dataverse, not Azure SQL', () => {
  fail(codeappSql(manifest({ dataCore: 'dataverse', surfaces: [{ type: 'code-app' }] })));
});

// ── solution-powerpages ──────────────────────────────────────────────────────
const powerpages = RULES['solution-powerpages'];

test('powerpages PASS: a single, data-bound power-pages surface', () => {
  pass(powerpages(manifest({ surfaces: [{ type: 'power-pages', reads: ['js_a'] }] })));
});
test('powerpages FAIL: the portal surface is bound to no table', () => {
  fail(powerpages(manifest({ surfaces: [{ type: 'power-pages', reads: [] }] })));
});
test('powerpages FAIL: more than one surface', () => {
  fail(powerpages(manifest({ surfaces: [{ type: 'power-pages', reads: ['js_a'] }, { type: 'code-app' }] })));
});

// ── solution-datacore-only ───────────────────────────────────────────────────
const datacoreOnly = RULES['solution-datacore-only'];

test('datacore-only PASS: tables, no experience surface', () => {
  pass(datacoreOnly(manifest({ tables: ['js_a', 'js_b'], surfaces: [] })));
});
test('datacore-only FAIL: a surface exists in a schema-only solution', () => {
  fail(datacoreOnly(manifest({ tables: ['js_a'], surfaces: [{ type: 'code-app' }] })));
});

// ── solution-component-bound ─────────────────────────────────────────────────
const componentBound = RULES['solution-component-bound'];

test('component-bound PASS: each component reads a table in the core', () => {
  pass(componentBound(manifest({ tables: ['js_a'], surfaces: [{ type: 'pcf-control', reads: ['js_a'] }] })));
});
test('component-bound FAIL: a component reads no table in the core', () => {
  fail(componentBound(manifest({ tables: ['js_a'], surfaces: [{ type: 'pcf-control', reads: ['js_ghost'] }] })));
});
test('component-bound FAIL: no component surface declared', () => {
  fail(componentBound(manifest({ tables: ['js_a'], surfaces: [] })));
});

// ── solution-multilayer ──────────────────────────────────────────────────────
const multilayer = RULES['solution-multilayer'];

test('multilayer PASS: >=3 of the expected surface types present', () => {
  pass(multilayer(manifest({ surfaces: [{ type: 'model-driven-app' }, { type: 'generative-page' }, { type: 'pcf-control' }, { type: 'declarative-agent' }] })));
});
test('multilayer FAIL: only two of the expected surfaces present', () => {
  fail(multilayer(manifest({ surfaces: [{ type: 'model-driven-app' }, { type: 'pcf-control' }] })));
});
