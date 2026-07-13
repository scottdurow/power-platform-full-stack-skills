#!/usr/bin/env node
'use strict';

// Waza `program` grader entry point. One invocation grades ONE rule against the
// workspace waza handed us (WAZA_WORKSPACE_DIR):
//
//   node graders/check.js <rule-id> [--flag value ...]
//
// It prints a single human-readable line (which becomes the grader's feedback in
// waza's report) and exits 0 (pass) or 1 (fail). The same rule engine is reused
// by BOTH modes: the static gate (executor: mock, reference fixtures in the
// workspace) and the live suite (executor: copilot-sdk, agent output in the
// workspace). All domain logic lives in ./lib/{routing,artifacts,solution,
// workflow}.js — faithful ports of the original lib/assertions-*.js registries,
// plus workflow.js which grades the workflow-state skill's own bookkeeping.

const { loadWorkspace } = require('./lib/files');

const REGISTRY = {
  ...require('./lib/routing').RULES,
  ...require('./lib/artifacts').RULES,
  ...require('./lib/solution').RULES,
  ...require('./lib/workflow').RULES,
  ...require('./lib/fullstack').RULES,
  ...require('./lib/security').RULES,
  ...require('./lib/provisioning').RULES,
};

// Parse "<rule> --shape code-app --min-surfaces 3" into { rule, args:{ shape, minSurfaces } }.
function parseArgs(argv) {
  const out = { rule: null, args: {} };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) {
        out.args[key] = true;
      } else {
        out.args[key] = next;
        i += 1;
      }
    } else if (!out.rule) {
      out.rule = a;
    }
  }
  return out;
}

function main() {
  const { rule, args } = parseArgs(process.argv.slice(2));
  if (!rule) {
    console.log('FAIL: no rule id supplied (usage: check.js <rule-id> [--flag value])');
    process.exit(1);
  }
  const fn = REGISTRY[rule];
  if (!fn) {
    console.log(`FAIL ${rule}: unknown rule id (not registered in graders/lib)`);
    process.exit(1);
  }

  const files = loadWorkspace();
  let result;
  try {
    result = fn(files, args);
  } catch (err) {
    console.log(`FAIL ${rule}: check threw — ${err.message}`);
    process.exit(1);
  }

  console.log(`${result.ok ? 'PASS' : 'FAIL'} ${rule}: ${result.reason}`);
  process.exit(result.ok ? 0 : 1);
}

main();
