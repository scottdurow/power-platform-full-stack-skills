#!/usr/bin/env node
'use strict';

// harvest-lessons.js — distil behavioural lessons from a LIVE / EXAM run result JSON.
//
// Live scenarios are graded deterministically (see README → "Live reliability"), but the
// run TRANSCRIPT still holds the signal: what the agent actually planned and built, and — the
// most useful signal — what it DEFERRED. This tool turns one run's result JSON into:
//   (a) a behavioural summary (skills invoked, files written, shell commands, turns, duration), and
//   (b) heuristically-flagged ANTI-PATTERNS to feed back into the skills/agents.
//
//   node tools/harvest-lessons.js results/live/2026-…/claude-sonnet-4.5.json   # one result
//   node tools/harvest-lessons.js results/live                                 # newest result under a dir
//   node tools/harvest-lessons.js                                              # newest under results/live
//
// It is a REPORT, not a gate — it always exits 0. Read the "LESSONS TO APPLY" section:
// each fired detector is a concrete, evidence-backed candidate improvement for a skill or agent.
//
// NOTE: reads with fs.readFileSync, never require() — a Windows drive-letter colon breaks require().

const fs = require('fs');
const path = require('path');

// ── locate a result file ─────────────────────────────────────────────────────
function newestJsonUnder(dir) {
  const out = [];
  (function walk(d) {
    let ents;
    try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        if (/sessions|transcripts|junit/.test(e.name)) continue; // not run-result JSON
        walk(p);
      } else if (e.name.endsWith('.json')) {
        out.push({ p, m: fs.statSync(p).mtimeMs });
      }
    }
  })(dir);
  out.sort((a, b) => b.m - a.m);
  return out.length ? out[0].p : null;
}

function resolveTarget(arg) {
  const raw = arg || 'results/live';
  if (!fs.existsSync(raw)) return raw; // let the caller error clearly
  return fs.statSync(raw).isDirectory() ? newestJsonUnder(raw) : raw;
}

// ── pull the first task's first run out of a waza result JSON ─────────────────
function loadRun(file) {
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  const task = (j.tasks && j.tasks[0]) || {};
  const run = (task.runs && task.runs[0]) || {};
  return {
    name: j.name || j.benchmark || path.basename(path.dirname(file)),
    status: run.status || task.status || j.status || 'unknown',
    turns: run.turns ?? run.turn_count ?? null,
    durMs: run.dur_ms ?? run.duration_ms ?? null,
    skills: run.skill_invocations || run.skills || [],
    events: run.tool_events || [],
    finalOutput: run.final_output || run.output || '',
  };
}

// waza workspace paths are absolute temp dirs; keep only the workspace-relative tail.
const relOf = (p) => String(p || '').replace(/^.*waza-\d+[\\/]/i, '').replace(/\\/g, '/');
const topFolder = (rel) => {
  if (!rel.includes('/')) return '(root)';
  const first = rel.slice(0, rel.indexOf('/'));
  // group one level deeper under src/ so e.g. src/power-pages is its own "layer"
  return first === 'src' ? rel.split('/').slice(0, 2).join('/') : first;
};

function summarise(run) {
  const byTool = {};
  const creates = [];
  const shells = [];
  for (const e of run.events) {
    const name = e.tool_name || e.name || e.type || 'unknown';
    byTool[name] = (byTool[name] || 0) + 1;
    const args = e.args || e.arguments || e.input || {};
    if (/create|write|edit/i.test(name)) {
      const f = args.path || args.file || args.filename;
      if (f) creates.push(relOf(f));
    }
    if (/powershell|bash|shell/i.test(name)) {
      const c = args.command || args.cmd || args.script;
      if (c) shells.push(String(c).replace(/\s+/g, ' ').trim().slice(0, 140));
    }
  }
  return { byTool, creates, shells };
}

// ── anti-pattern detectors (each returns a lesson string or null) ─────────────
function detectAbbreviation(run) {
  const re = /(due to (the )?length|length constraints?|for brevity|to save space|key structural files|i'?ll (just )?create the (key|core|main|essential))/i;
  const m = run.finalOutput.match(re);
  if (!m) return null;
  const i = run.finalOutput.indexOf(m[0]);
  const ctx = run.finalOutput.slice(Math.max(0, i - 30), i + 90).replace(/\s+/g, ' ').trim();
  return `ABBREVIATION/DEFERRAL — the agent narrated cutting the build short ("…${ctx}…"). It likely shipped a scaffold and pushed real work aside. Reinforce the Consultant "Definition of done (headless)" + build-skill "deliver every layer" rules.`;
}

function detectNextStepsDeferral(run) {
  const re = /next steps?\b[\s\S]{0,500}?\b(implement|complete|build|wire|create|add)\b/i;
  if (!re.test(run.finalOutput)) return null;
  return `NEXT-STEPS DEFERRAL — the final output pushes implementation work into a "Next Steps" list. Real layers must be BUILT, not listed as future work. Check the workspace for stubbed/omitted layers.`;
}

function detectReadmeOnlyLayers(creates) {
  const byFolder = {};
  for (const rel of creates) {
    const f = topFolder(rel);
    (byFolder[f] = byFolder[f] || []).push(rel);
  }
  const bad = [];
  for (const [folder, files] of Object.entries(byFolder)) {
    if (folder === '(root)') continue;
    const nonReadme = files.filter((f) => !/(^|\/)readme\.md$/i.test(f));
    const hasReadme = files.some((f) => /(^|\/)readme\.md$/i.test(f));
    if (hasReadme && nonReadme.length === 0) bad.push(folder);
  }
  if (!bad.length) return null;
  return `LAYER-AS-JUST-A-README — these folders contain ONLY a README, no real artifacts: ${bad.join(', ')}. A layer delivered as a description of itself is incomplete. Reinforce power-pages Rule 22 / code-app Rule 21.`;
}

function detectDuplicateWrites(creates) {
  // Two genuine confusion signals, separated from benign cases:
  //  1. the SAME exact path written more than once (wasted rewrite), and
  //  2. the same *code* class/file written at MORE THAN ONE path (path confusion).
  // Benign and excluded: one README.md / index.html / package.json per folder,
  // and same-named UI pages that legitimately live in different sub-apps.
  const GENERIC = /^(readme\.md|index\.html|index\.ts|index\.tsx|package\.json|tsconfig\.json)$/i;
  const CODE = /\.(ts|tsx|cs|js|jsx)$/i;

  const byPath = {};
  for (const rel of creates) byPath[rel] = (byPath[rel] || 0) + 1;
  const exactDupes = Object.entries(byPath).filter(([, n]) => n > 1);

  const paths = {};
  for (const rel of creates) {
    const base = rel.split('/').pop();
    if (!CODE.test(base) || GENERIC.test(base)) continue;
    (paths[base] = paths[base] || new Set()).add(rel);
  }
  const crossDupes = Object.entries(paths).filter(([, set]) => set.size > 1);

  if (!exactDupes.length && !crossDupes.length) return null;
  const parts = [];
  if (exactDupes.length) parts.push(`rewrote the same path — ${exactDupes.map(([p, n]) => `${p} ×${n}`).join(', ')}`);
  if (crossDupes.length) parts.push(`same class at multiple paths — ${crossDupes.map(([b, set]) => `${b} (${set.size} paths)`).join(', ')}`);
  return `DUPLICATE/CONFUSED-PATH WRITES — ${parts.join('; ')} — a sign of path confusion or wasted turns. Reinforce the Consultant "decide the folder structure once, write each file exactly once" guidance.`;
}

function detectShallowRouting(run) {
  const n = Array.isArray(run.skills) ? run.skills.length : 0;
  if (n > 1) return null;
  return `SHALLOW ROUTING (informational) — only ${n} skill invocation(s) recorded. Head-less agents reliably invoke team-planning but tend to do the rest with raw file tools; this is expected, and is WHY the live graders are plan-first + deterministic (not a full skill chain).`;
}

// ── main ─────────────────────────────────────────────────────────────────────
function main() {
  const target = resolveTarget(process.argv[2]);
  if (!target || !fs.existsSync(target)) {
    console.error(`harvest-lessons: no result JSON found at "${process.argv[2] || 'results/live'}".`);
    console.error('Usage: node tools/harvest-lessons.js [results/live/<ts>/<model>.json | results/live]');
    process.exit(0);
  }

  const run = loadRun(target);
  const { byTool, creates, shells } = summarise(run);

  console.log(`\n=== harvest-lessons · ${path.relative(process.cwd(), target)} ===`);
  console.log(`run: ${run.name}   status: ${run.status}   turns: ${run.turns ?? '?'}   dur: ${run.durMs != null ? Math.round(run.durMs / 1000) + 's' : '?'}`);

  console.log(`\nskills invoked (${run.skills.length}):`);
  for (const s of run.skills) console.log(`  • ${typeof s === 'string' ? s : s.name || JSON.stringify(s)}`);

  console.log(`\ntool events: ${Object.entries(byTool).map(([k, v]) => `${k}=${v}`).join('  ') || '(none)'}`);

  console.log(`\nfiles written (${creates.length}):`);
  for (const f of [...new Set(creates)].sort()) console.log(`  ${f}`);

  if (shells.length) {
    console.log(`\nshell commands (${shells.length}):`);
    for (const c of shells) console.log(`  $ ${c}`);
  }

  const lessons = [
    detectAbbreviation(run),
    detectNextStepsDeferral(run),
    detectReadmeOnlyLayers(creates),
    detectDuplicateWrites(creates),
    detectShallowRouting(run),
  ].filter(Boolean);

  console.log(`\n=== LESSONS TO APPLY (${lessons.length}) ===`);
  if (!lessons.length) console.log('  none — no known anti-patterns detected in this run. 🎉');
  for (const l of lessons) console.log(`  ⚑ ${l}`);
  console.log('');
}

main();
