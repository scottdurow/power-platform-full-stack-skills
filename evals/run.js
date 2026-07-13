#!/usr/bin/env node
'use strict';
// ─────────────────────────────────────────────────────────────────────────────
// Convenience wrapper around the waza CLI for this repo's evals. It exists to:
//   (a) always run waza from THIS folder so program-grader paths like
//       "graders/check.js" resolve no matter where you invoke it from,
//   (b) loop the static gate over every scenario,
//   (c) locate the waza binary even when it isn't on PATH, and
//   (d) wire every run to emit the "nice" artifacts — structured results, a
//       session timeline and a JUnit report — under results/, so the dashboard
//       and the review commands just work.
//
//   node run.js static [id]      # static gate(s), offline   (mock + program graders)
//   node run.js live  <id> [plan|build]   # one scenario, live (copilot-sdk); both turns,
//                                          #   or just the Consultant plan / Developer build
//   node run.js exam  [args]     # the multi-turn vocational exam (live)
//   node run.js dashboard [args] # open the waza web dashboard on results/
//   node run.js coverage [args]  # skill → eval coverage grid (runs from repo root)
//   node run.js compare a b …    # side-by-side diff of two result JSON files
//   node run.js gate  [args]     # CI regression gate vs a baseline
//   node run.js session [args]   # list / view session timelines
//   node run.js clean            # delete results/
//
// Anything after the subcommand/id is forwarded to waza untouched (e.g. --model,
// --judge-model, -v, --keep-workspace, --port, --no-browser).
// ─────────────────────────────────────────────────────────────────────────────
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const ROOT = path.join(HERE, '..'); // repo root — where the skills/ live
const RESULTS = path.join(HERE, 'results');

// Resolve the waza executable: PATH first, then the default Windows install dir.
function wazaBin() {
  const finder = process.platform === 'win32' ? 'where' : 'which';
  const onPath = spawnSync(finder, ['waza'], { encoding: 'utf8' });
  if (onPath.status === 0 && onPath.stdout.trim()) return 'waza';
  if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
    const p = path.join(process.env.LOCALAPPDATA, 'Microsoft', 'Waza', 'waza.exe');
    if (fs.existsSync(p)) return p;
  }
  return 'waza'; // let it fail loudly with a clear "command not found"
}
const WAZA = wazaBin();

function waza(args, cwd = HERE) {
  const res = spawnSync(WAZA, [...args, '--no-update-check'], { cwd, stdio: 'inherit' });
  return res.status === null ? 1 : res.status;
}

const has = (args, ...names) =>
  args.some((a) => names.some((n) => a === n || a.startsWith(n + '=')));

// The "nice options": structured run output (feeds the dashboard) + a session
// timeline (waza session view) + a JUnit report (CI) + transcripts for live runs.
// Paths are relative because waza always runs with cwd = evals/; that keeps the
// junit:PATH value free of a Windows drive-letter colon. Any of these is skipped
// if the caller already passed the corresponding flag.
function reporting(mode, pass, { live = false, id } = {}) {
  const rel = `results/${mode}`;
  const dirs = [rel, `${rel}/sessions`, `${rel}/junit`, ...(live ? [`${rel}/transcripts`] : [])];
  for (const d of dirs) fs.mkdirSync(path.join(HERE, d), { recursive: true });

  const opts = [];
  if (!has(pass, '--output', '-o', '--output-dir')) opts.push('--output-dir', rel);
  if (!has(pass, '--session-log')) opts.push('--session-log');
  if (!has(pass, '--session-dir')) opts.push('--session-dir', `${rel}/sessions`);
  if (!has(pass, '--reporter')) opts.push('--reporter', `junit:${rel}/junit/${id || mode}.xml`);
  if (live && !has(pass, '--transcript-dir')) opts.push('--transcript-dir', `${rel}/transcripts`);
  return opts;
}

function viewHint(mode) {
  console.log(`\nArtifacts written to evals/results/${mode}/  ·  review them with:`);
  console.log('  npm run dashboard                       # web UI (http://localhost:3000)');
  console.log(`  waza session list --dir results/${mode}/sessions`);
}

function scenarioIds() {
  const dir = path.join(HERE, 'scenarios');
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(dir, e.name, 'eval.yaml')))
    .map((e) => e.name)
    .sort();
}

// A live scenario names WHICH AGENT gets the task via a trailing `turns:` block —
// a plan turn (Consultant) then a build turn (Developer). waza binds the agent per
// EVAL FILE (top-level `skill:`), so run.js compiles each turn into its own single-
// agent eval (see the `live` command). Parsing is deliberately tiny + dependency-free
// (the repo ships no YAML lib): the block is a fixed shape — a list of {id, agent,
// task} — so a scoped split + per-field match is enough (tolerates comments/blanks).
function parseTurns(src) {
  const m = src.match(/^turns:[ \t]*$([\s\S]*)/m);
  if (!m) return [];
  return m[1].split(/^[ \t]*-[ \t]+(?=id:)/m).slice(1).map((seg) => {
    const field = (k) => (seg.match(new RegExp('^\\s*' + k + ':\\s*([^\\n#]+)', 'm')) || [])[1];
    const get = (k) => (field(k) || '').trim().replace(/^['"]|['"]$/g, '');
    return { id: get('id'), agent: get('agent'), task: get('task') };
  }).filter((t) => t.id && t.agent && t.task);
}

const [cmd, ...rest] = process.argv.slice(2);

if (cmd === 'static') {
  // First token is a scenario id only if it isn't a flag.
  const single = rest[0] && !rest[0].startsWith('-') ? rest[0] : null;
  const pass = single ? rest.slice(1) : rest;
  const ids = single ? [single] : scenarioIds();
  const failed = [];
  for (const id of ids) {
    console.log(`\n── static · ${id} ──────────────────────────────────────────────`);
    const opts = reporting('static', pass, { id });
    if (waza(['run', `scenarios/${id}/eval.yaml`, ...opts, ...pass]) !== 0) failed.push(id);
  }
  console.log('\n════════════════════════════════════════════════════════════════');
  console.log(`static gate: ${ids.length - failed.length}/${ids.length} scenarios passed`);
  viewHint('static');
  if (failed.length) { console.log(`FAILED: ${failed.join(', ')}`); process.exit(1); }
  process.exit(0);
}

if (cmd === 'live') {
  const id = rest[0];
  if (!id || id.startsWith('-')) { console.error('usage: node run.js live <scenario-id> [plan|build] [waza args…]'); process.exit(2); }
  const spec = path.join(HERE, 'scenarios', id, 'eval.live.yaml');
  if (!fs.existsSync(spec)) { console.error(`no such live scenario: scenarios/${id}/eval.live.yaml`); process.exit(2); }
  const src = fs.readFileSync(spec, 'utf8');
  const turns = parseTurns(src);

  // No `turns:` block → a plain single-agent eval (e.g. the exam capstone). Run it as-is.
  if (turns.length === 0) {
    const pass = rest.slice(1);
    const opts = reporting('live', pass, { live: true, id });
    const code = waza(['run', `scenarios/${id}/eval.live.yaml`, ...opts, ...pass]);
    viewHint('live');
    process.exit(code);
  }

  // Two-role spec: compile each turn into its own single-agent eval and run in order
  // (plan → build). An optional second token filters to one turn (plan|build); the
  // remainder is forwarded to waza. Each temp eval is written INTO the scenario dir so
  // its relative paths (tasks/…, ../../../skills, ./fixtures) resolve, then cleaned up.
  const role = rest[1] && !rest[1].startsWith('-') ? rest[1] : null;
  const pass = rest.slice(role ? 2 : 1);
  const runList = role ? turns.filter((t) => t.id === role) : turns;
  if (runList.length === 0) { console.error(`unknown turn '${role}' — expected one of: ${turns.map((t) => t.id).join(', ')}`); process.exit(2); }
  const preamble = src.slice(0, src.search(/^turns:[ \t]*$/m)).replace(/\s+$/, '');
  const scenarioDir = path.join(HERE, 'scenarios', id);
  let failed = false;
  for (const t of runList) {
    const tmp = `.live-${t.id}.eval.yaml`;
    fs.writeFileSync(path.join(scenarioDir, tmp), `${preamble}\nskill: ${t.agent}\ntasks:\n  - "${t.task}"\n`);
    try {
      console.log(`\n── live · ${id} · ${t.id} turn → ${t.agent} agent ───────────────────────`);
      const opts = reporting('live', pass, { live: true, id: `${id}-${t.id}` });
      if (waza(['run', `scenarios/${id}/${tmp}`, ...opts, ...pass]) !== 0) failed = true;
    } finally {
      fs.rmSync(path.join(scenarioDir, tmp), { force: true });
    }
  }
  viewHint('live');
  process.exit(failed ? 1 : 0);
}

if (cmd === 'exam') {
  const opts = reporting('exam', rest, { live: true, id: 'tt-exam' });
  const code = waza(['run', 'scenarios/tt-exam/eval.live.yaml', ...opts, ...rest]);
  viewHint('exam');
  process.exit(code);
}

if (cmd === 'dashboard') {
  if (!fs.existsSync(RESULTS)) {
    console.error('No evals/results/ yet — run `npm run static` (or live/exam) first to populate it.');
  }
  const args = ['serve'];
  if (!has(rest, '--results-dir')) args.push('--results-dir', 'results');
  console.log('Starting the waza dashboard on evals/results/ …  (Ctrl+C to stop)');
  process.exit(waza([...args, ...rest]));
}

// coverage is skill-keyed (needs the SKILL.md files), so it runs from the repo root.
if (cmd === 'coverage') process.exit(waza(['coverage', ...rest], ROOT));

if (cmd === 'compare') process.exit(waza(['compare', ...rest]));
if (cmd === 'gate') process.exit(waza(['gate', ...rest]));
if (cmd === 'session') process.exit(waza(['session', ...rest]));

if (cmd === 'clean') {
  if (fs.existsSync(RESULTS)) { fs.rmSync(RESULTS, { recursive: true, force: true }); console.log('removed evals/results/'); }
  else console.log('nothing to clean');
  process.exit(0);
}

console.error('usage: node run.js <static [id] | live <id> | exam | dashboard | coverage | compare | gate | session | clean> [waza args…]');
process.exit(2);
