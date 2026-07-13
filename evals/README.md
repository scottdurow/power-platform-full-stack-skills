# Evals

[![CI](https://github.com/scottdurow/power-platform-full-stack-skills/actions/workflows/ci.yml/badge.svg)](https://github.com/scottdurow/power-platform-full-stack-skills/actions/workflows/ci.yml)

Tests for the Power Platform full-stack skills and the `Consultant` + `Developer`
agents, built on **[microsoft/waza](https://github.com/microsoft/waza)**.

They answer one question: **when the agents build a full-stack Power Platform
solution, did the Consultant plan it with the right skills and did the Developer
produce the right architecture?**

## How it works

The whole framework is four ideas:

1. **A scenario is one build job** — e.g. "a Code App over Dataverse" or "a Power
   Pages portal". Each is a folder under `scenarios/<id>/`.
2. **Each scenario ships a reference solution** in `scenarios/<id>/fixtures/` — the
   known-good answer for that job.
3. **Graders are rules that check a solution is correct** — did it plan first, use
   the right skills, use Fluent v9, avoid secrets, get the security model right, and
   so on. They live in `graders/lib/*.js` (73 rules today).
4. **You run a scenario in one of two modes:**
   - **static** — put the reference solution in the workspace and run the graders on
     it. Offline, no model, fast. This is the CI gate; it proves the reference and
     the rules are correct.
   - **live** — the real agents build the solution from scratch, then the **same
     graders** run on what they actually produced. Needs a model; it proves the
     agents get there on their own.

### Live is two turns: Consultant plans, Developer builds

The work is split across the two agents, exactly as it is in real life, and each is
graded on its own output:

- **plan turn → `Consultant`** — plans the solution (plans first with `team-planning`,
  writes an ERD, wireframes, a build routing). Graded on the **plan** it writes
  (`plan.md`, wireframes), never on code.
- **build turn → `Developer`** — is handed the approved `plan.md` and implements it
  into real, buildable artifacts. Graded on the **code** it produces (Fluent v9,
  connector-first, no secrets, the security model).

One human-readable `eval.live.yaml` per scenario declares both turns (a trailing
`turns:` block: which agent gets which task). Because waza binds one agent per eval
file, `run.js` **compiles** each turn into its own single-agent run under the hood —
so you never call `waza run` on `eval.live.yaml` directly; use `node run.js live`.

A third mode, **exam**, is a multi-turn (build → maintain) live run of the
`Consultant` graded by an LLM judge — a holistic senior-reviewer quality bar.

## The modes at a glance

| Mode | Command | Needs a model? | What it does |
|---|---|---|---|
| **static** | `npm run static` | No | Puts the reference solution in the workspace and runs the graders on it. Offline and fast — the CI gate. |
| **live** | `node run.js live <id> [plan\|build]` | Yes | The `Consultant` plans then the `Developer` builds; the **same** graders run on the plan and the code. Add `plan` or `build` to run just one turn. |
| **exam** | `npm run exam` | Yes | A multi-turn build → maintain `Consultant` run, graded by an LLM judge. The holistic quality bar. |

## Run it

Requirements: **Node ≥ 18** and the **waza** CLI (`waza update` installs it; if it
isn't on `PATH`, `run.js` also looks in `%LOCALAPPDATA%\Microsoft\Waza`). Live runs
also need the Copilot CLI signed in and a model.

```bash
# from the evals/ folder
npm run static                 # all 11 scenarios, offline — the CI gate
node run.js static tt-codeapp  # one scenario, static
npm run test:graders           # unit-test the grader rules (234 good/bad checks)

node run.js live tt-codeapp --model claude-sonnet-4.5         # one scenario, both turns
node run.js live tt-codeapp plan --model claude-sonnet-4.5    # just the Consultant plan turn
node run.js live tt-codeapp build --model claude-sonnet-4.5   # just the Developer build turn
npm run exam -- --model claude-sonnet-4.5                     # the exam, live

npm run dashboard              # web dashboard of everything you've run
```

Every run writes its output under `results/` automatically — structured JSON for the
dashboard, a session timeline, and a JUnit report. Useful flags forwarded to waza:
`--model X` (repeat for an A/B comparison), `-v` (show every grader), and
`--keep-workspace` (inspect what a live run produced).

## The scenarios

12 in total — 11 run static, and `tt-exam` is live-only:

| Scenario | Shape |
|---|---|
| `tt-codeapp` | Code App over a Dataverse data core (IoC, connector-first) |
| `fieldops-sql` | Code App over an **Azure SQL** data core |
| `zava-multilayer` | one data core + MDA + generative page + PCF + declarative agent |
| `pp-portal` | Power Pages site (web roles + table permissions) |
| `jobsite` | **full-stack** — one Dataverse core + **Custom API plugin** (server-side state machine) + internal Code App + public Power Pages portal with **server-side logic**, plus a **résumé File column** uploaded from the portal and downloaded by staff (block API) |
| `provision-e2e` | **provisioning only** — the infrastructure manifest/state for a full-stack env (environment settings, connection, Power Pages site, MCP governance out-of-band) |
| `dv-schema` | Dataverse **schema only** (no surface yet) |
| `zava-genpage` | a generative page added to an existing MDA |
| `zava-pcf` | a PCF grid customizer added to an existing grid |
| `tt-existing-solution` | **maintenance** — extend an existing solution/prefix |
| `workflow-state` | the **workflow-state skill itself** — its `.copilot/state` bookkeeping file |
| `tt-exam` | the **multi-turn vocational exam** — build → maintain, LLM-judged; live only |

## Folder layout

```
evals/
  scenarios/<id>/     one build job
    fixtures/         the reference (known-good) solution, auto-loaded as ./fixtures
    tasks/*.yaml      the prompts — build.yaml (static), plan.live.yaml + build.live.yaml (live turns)
    eval.yaml         STATIC config — grade the reference, offline (mock executor)
    eval.live.yaml    LIVE config   — the two agent-tagged turns; run.js compiles + runs each
  graders/            the rules that decide pass/fail
    check.js          waza entry point: check.js <rule-id> [--flag v]
    lib/*.js          73 rules — routing, artifacts, solution, security, provisioning, full-stack, workflow
    test/*.test.js    a good/bad pair per rule (npm run test:graders)
  run.js              compiles the live turns, runs a scenario through waza, writes results/
  results/            every run's output (git-ignored) — feeds the dashboard
  tools/              real-environment run launcher + teardown + lessons harvester
```

## Add a scenario

1. `mkdir scenarios/<id>/{tasks,fixtures}` and drop the reference solution in
   `fixtures/` (include `workflow-log.md`, `plan.md`, `state.json`,
   `solution-manifest.json`, and the source files).
2. Copy an existing `eval.yaml` + `tasks/build.yaml`; keep the common
   routing/artifact/solution rules and add the shape-specific ones you need (see
   `graders/lib/` for all 73 rule ids).
3. `node run.js static <id>` until green.
4. For a live suite, copy the two-turn `tt-codeapp` set — `eval.live.yaml` +
   `tasks/plan.live.yaml` + `tasks/build.live.yaml`:
   - **eval.live.yaml** — keep the shared `config`, the top-level `no-forbidden-ops`
     `tool_constraint`, and the trailing `turns:` block (plan → `Consultant`,
     build → `Developer`).
   - **plan.live.yaml** — the Consultant plan turn: keep the `plan-first`
     `skill_invocation` (required: `team-planning`) and the `routing-plan-*` graders
     that read the plan it writes.
   - **build.live.yaml** — the Developer build turn: seed the approved plan with
     `inputs.files: [{ path: plan.md }]` and pick the `artifact-*` / `security-*`
     `program` graders that fit the shape.
   Don't add an LLM judge — those are exam-only.
5. Adding a **new rule**? Add a good/bad pair to `graders/test/<lib>.test.js` so
   `npm run test:graders` proves it catches the defect it's meant to. A rule that
   never fails is worse than no rule.

## Other commands

| Command | What it does |
|---|---|
| `npm run dashboard` | Web dashboard of every run at <http://localhost:3000> — pass rate, cost, tokens, per-task scores. |
| `npm run coverage` | Grid of which of the 19 skills have evals (run from repo root). |
| `npm run harvest -- results/live` | Distil lessons and anti-patterns from the newest live run. |
| `npm run compare -- A.json B.json` | Side-by-side score deltas of two runs (e.g. two models). |
| `npm run gate -- --baseline b.json --current c.json` | CI regression gate with stable exit codes. |
| `npm run clean` | Delete `results/`. |

## Real-environment run (manual)

Occasionally you want proof an agent can build against a **real** Dataverse
environment, not just a graded fixture — create env → plan → build → deploy → test in
situ. This is manual and never part of CI.

```bash
npm run realrun            # opens a live Copilot CLI window; the agent creates a Sandbox and builds/deploys/tests
npm run realrun:teardown   # deletes that environment + local scratch when you're done
```

`realrun` is only a launcher plus a safe teardown — the agent does the building,
following [`tools/realrun-brief.md`](tools/realrun-brief.md) (edit that to change what
the run does). The environment is always named `zzskill-realrun-<timestamp>`, and
teardown will only ever delete an environment with that prefix, cross-checked against
the live tenant first. Prerequisites: the **Copilot CLI**, **`pac`**, and the **Azure
CLI** all signed in as the same environment admin.

## Continuous integration

`.github/workflows/ci.yml` runs on every push to `main` and every pull request. All
jobs are **offline** — no model, secrets, Copilot auth, or environment — so they're
fast and never flake:

| Job | Runs |
|---|---|
| **lint** | `markdownlint-cli2` + `scripts/validate-skills.ps1` |
| **grader-tests** | `npm run test:graders` — 234 good/bad checks prove each rule catches its defect |
| **static-gate** | `npm run static` — all 11 reference-fixture scenarios via the offline `mock` executor |

Live and exam need a model + Copilot auth, so they stay a manual, local step.

## Design notes

The few load-bearing decisions, kept short:

- **Static and live grade the same rules on purpose.** Static proves the reference
  answer and the rules are right; live proves the agents reach that bar on their own.
- **Live splits the work across two agents, graded separately.** The `Consultant`
  plans (graded on the `plan.md` + wireframes it writes) and the `Developer` builds
  (graded on the code it produces from the approved plan). waza binds one agent per
  eval file, so `run.js` compiles each `turns:` entry into its own single-agent run —
  which is why live goes through `node run.js live`, not `waza run`.
- **Live has no LLM judge.** One flaky judge session used to null an entire run (waza
  discards *all* validations if *any* grader errors), so live grades deterministically
  — a `plan-first` check plus the `program` rules over the plan/workspace the agents
  wrote. Only the **exam** keeps an LLM judge, because "is this schema actually good?"
  is subjective senior-reviewer work.
- **Every rule has a good/bad test** (`npm run test:graders`, 234 checks). A rule that
  can never fail is worse than no rule.
- **Turn a live run into lessons** with `npm run harvest -- results/live` — it flags
  anti-patterns (abbreviation/deferral, README-only layers, duplicate writes) to fold
  back into the skills as numbered rules, so the next run is graded against them.
- **One scenario grades a skill, not a product:** `workflow-state` checks the
  `.copilot/state` bookkeeping file the workflow-state skill must keep in step with its
  todos — that progress stays accurate, lessons are recorded, and reported failures are
  captured.
