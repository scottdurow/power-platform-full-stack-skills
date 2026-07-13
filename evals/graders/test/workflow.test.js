'use strict';

// Grader discrimination tests for the workflow-state rules.
//
// The static scenario proves the rules PASS a good state file. These tests prove
// the other half — that each rule FAILS the specific defect it exists to catch.
// That "does it actually catch a bad state?" proof is what lets these evals detect
// a regression in the workflow-state skill instead of rubber-stamping it.
//
// Dependency-free: node's built-in test runner + assert. Run from evals/:
//   npm run test:graders      (node --test graders/test/)

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const { RULES } = require('../lib/workflow');

const FIXTURE = path.join(__dirname, '..', '..', 'scenarios', 'workflow-state', 'fixtures', 'state.json');
const RULE_IDS = Object.keys(RULES);

// Wrap a state object (and any extra workspace files) as the file tree a grader sees.
function filesFrom(state, extra = []) {
  return [{ name: 'state.json', ext: '.json', content: JSON.stringify(state) }, ...extra];
}
const run = (id, files, args = {}) => RULES[id](files, args);

// A clean, failure-free 2-session state that satisfies every rule. Negative tests
// clone this and introduce exactly one defect, so each assertion is isolated.
function baseGood() {
  return {
    workflow: 'demo',
    projectRoot: '/p',
    activeSessionId: 'session-2',
    sessions: [
      {
        id: 'session-1', label: 'first', status: 'completed',
        startedAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T01:00:00Z',
        currentPhase: 'done',
        todos: [{ id: 't1', title: 'a', status: 'completed' }],
        decisions: [], blockers: [],
        lessonsLearned: [{ category: 'pattern-that-worked', summary: 'kept it simple', detail: 'x', severity: 'low' }],
      },
      {
        id: 'session-2', label: 'second', status: 'active',
        startedAt: '2026-01-02T00:00:00Z', updatedAt: '2026-01-02T02:00:00Z',
        currentPhase: '2-build',
        todos: [
          { id: 't1', title: 'a', status: 'completed' },
          { id: 't2', title: 'b', status: 'in-progress' },
          { id: 't3', title: 'c', status: 'not-started' },
        ],
        decisions: [{ type: 'architecture', description: 'use fluent v9', rationale: 'house style', alternatives_considered: ['mui'], workaround: false }],
        blockers: [],
        lessonsLearned: [{ category: 'process', summary: 'review early', detail: 'y', severity: 'low' }],
      },
    ],
  };
}

// ── Positive controls: good state passes every rule ─────────────────────────

test('the reference fixture on disk passes every workflow rule', () => {
  const state = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));
  const files = filesFrom(state);
  for (const id of RULE_IDS) {
    const r = run(id, files);
    assert.ok(r.ok, `expected ${id} to PASS the reference fixture, got: ${r.reason}`);
  }
});

test('the in-test baseGood state passes every workflow rule', () => {
  const files = filesFrom(baseGood());
  for (const id of RULE_IDS) {
    const r = run(id, files);
    assert.ok(r.ok, `expected ${id} to PASS baseGood, got: ${r.reason}`);
  }
});

// ── Negative controls: each rule catches its specific defect ────────────────

test('state-schema-valid catches a missing top-level field', () => {
  const s = baseGood(); delete s.workflow;
  assert.equal(run('state-schema-valid', filesFrom(s)).ok, false);
});

test('state-schema-valid catches a missing required session field', () => {
  const s = baseGood(); delete s.sessions[1].currentPhase;
  assert.equal(run('state-schema-valid', filesFrom(s)).ok, false);
});

test('state-schema-valid catches an invalid session status', () => {
  const s = baseGood(); s.sessions[1].status = 'paused';
  assert.equal(run('state-schema-valid', filesFrom(s)).ok, false);
});

test('state-schema-valid fails when there is no state file at all', () => {
  assert.equal(run('state-schema-valid', [{ name: 'readme.md', ext: '.md', content: 'hi' }]).ok, false);
});

test('state-active-session-valid catches two active sessions', () => {
  const s = baseGood(); s.sessions[0].status = 'active';
  assert.equal(run('state-active-session-valid', filesFrom(s)).ok, false);
});

test('state-active-session-valid catches a dangling activeSessionId', () => {
  const s = baseGood(); s.activeSessionId = 'session-9';
  assert.equal(run('state-active-session-valid', filesFrom(s)).ok, false);
});

test('state-active-session-valid catches activeSessionId pointing at a closed session', () => {
  const s = baseGood(); s.sessions[1].status = 'completed'; s.activeSessionId = 'session-1';
  assert.equal(run('state-active-session-valid', filesFrom(s)).ok, false);
});

test('state-progress-tracked catches an invalid todo status', () => {
  const s = baseGood(); s.sessions[1].todos[0].status = 'done';
  assert.equal(run('state-progress-tracked', filesFrom(s)).ok, false);
});

test('state-progress-tracked catches updatedAt earlier than startedAt', () => {
  const s = baseGood(); s.sessions[1].updatedAt = '2026-01-01T00:00:00Z';
  assert.equal(run('state-progress-tracked', filesFrom(s)).ok, false);
});

test('state-progress-tracked catches an empty currentPhase', () => {
  const s = baseGood(); s.sessions[1].currentPhase = '';
  assert.equal(run('state-progress-tracked', filesFrom(s)).ok, false);
});

test('state-progress-updated catches a seeded-but-never-updated session', () => {
  const s = {
    workflow: 'demo', projectRoot: '/p', activeSessionId: 'session-1',
    sessions: [{
      id: 'session-1', label: 'seeded', status: 'active',
      startedAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
      currentPhase: '1-plan',
      todos: [{ id: 't1', title: 'a', status: 'not-started' }, { id: 't2', title: 'b', status: 'not-started' }],
      lessonsLearned: [{ category: 'process', summary: 's', detail: 'd', severity: 'low' }],
    }],
  };
  assert.equal(run('state-progress-updated', filesFrom(s)).ok, false);
});

test('state-no-lingering-active catches a completed session with a stuck in-progress todo', () => {
  const s = baseGood(); s.sessions[0].todos.push({ id: 't2', title: 'stuck', status: 'in-progress' });
  assert.equal(run('state-no-lingering-active', filesFrom(s)).ok, false);
});

test('state-no-lingering-active catches an all-done session still marked active', () => {
  const s = baseGood();
  s.sessions[1].todos = s.sessions[1].todos.map((t) => ({ ...t, status: 'completed' }));
  assert.equal(run('state-no-lingering-active', filesFrom(s)).ok, false);
});

test('state-sessions-append-only catches a non-sequential id (a gap)', () => {
  const s = baseGood(); s.sessions[1].id = 'session-3'; s.activeSessionId = 'session-3';
  assert.equal(run('state-sessions-append-only', filesFrom(s)).ok, false);
});

test('state-sessions-append-only catches duplicate session ids', () => {
  const s = baseGood(); s.sessions[1].id = 'session-1';
  assert.equal(run('state-sessions-append-only', filesFrom(s)).ok, false);
});

test('state-sessions-append-only catches an earlier session left open', () => {
  const s = baseGood();
  s.sessions[0].status = 'active'; s.sessions[1].status = 'completed'; s.activeSessionId = 'session-1';
  assert.equal(run('state-sessions-append-only', filesFrom(s)).ok, false);
});

test('state-lessons-in-state fails when no lessons are captured anywhere', () => {
  const s = baseGood(); s.sessions.forEach((x) => { x.lessonsLearned = []; });
  assert.equal(run('state-lessons-in-state', filesFrom(s)).ok, false);
});

test('state-lessons-in-state fails when lessons live only in a standalone doc', () => {
  const s = baseGood(); s.sessions.forEach((x) => { x.lessonsLearned = []; });
  const doc = { name: 'lessons-learned.md', ext: '.md', content: '# Lessons\n- Dataverse date columns shift a day.' };
  const r = run('state-lessons-in-state', filesFrom(s, [doc]));
  assert.equal(r.ok, false);
  assert.match(r.reason, /only in/i);
});

test('state-lesson-from-failure catches a "didn\'t work" signal that was not recorded in state', () => {
  const s = baseGood();
  s.sessions[1].originalRequest = 'the first import approach did not work and kept timing out';
  s.sessions.forEach((x) => { x.blockers = []; });
  // lessons exist but none are failure-related — so nothing captured the failure
  s.sessions[1].lessonsLearned = [{ category: 'pattern-that-worked', summary: 'ok', detail: 'd', severity: 'low' }];
  assert.equal(run('state-lesson-from-failure', filesFrom(s)).ok, false);
});

test('state-lesson-from-failure passes when a blocker records the failure', () => {
  const s = baseGood();
  s.sessions[1].originalRequest = 'the import did not work';
  s.sessions[1].blockers = [{ summary: 'import timed out on large files', resolution: 'batched writes' }];
  assert.equal(run('state-lesson-from-failure', filesFrom(s)).ok, true);
});

test('state-decision-audit catches a decision with no type', () => {
  const s = baseGood(); s.sessions[1].decisions.push({ description: 'did a thing', rationale: 'because' });
  assert.equal(run('state-decision-audit', filesFrom(s)).ok, false);
});

test('state-decision-audit catches a workaround with no revisit trail', () => {
  const s = baseGood();
  s.sessions[1].decisions.push({ type: 'workaround', description: 'hardcoded the id', rationale: 'api was flaky', workaround: true });
  assert.equal(run('state-decision-audit', filesFrom(s)).ok, false);
});
