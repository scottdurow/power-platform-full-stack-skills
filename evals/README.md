# Evals

Per-skill evaluation suites for the Power Platform full-stack skills, built on
**[microsoft/waza](https://github.com/microsoft/waza)** — the CLI for evaluating agent skills.

Every skill under [`../skills/`](../skills) has a matching suite here, at
`evals/<skill>/`. Each suite answers two questions with **waza's native graders** (no
custom rule engine):

1. **Does the skill trigger on the right prompts, and stay silent on the wrong ones?**
   (offline trigger precision — the fast offline gate)
2. **When invoked, does the skill do its job?** (a live behavior / authoring check)

## Anatomy of a suite

```
evals/<skill>/
  README.md                     what this suite covers + how to run it
  triggers-positive.eval.yaml   mock       · the skill ACTIVATES on in-scope prompts
  triggers-negative.eval.yaml   mock       · the skill STAYS SILENT on out-of-scope prompts
  eval.yaml                     copilot-sdk· the skill is invoked and does its job
  tasks/
    trigger-positive-*.yaml     one prompt per in-scope example
    trigger-negative-*.yaml     one prompt per out-of-scope example
    behavior-<skill>.yaml       (or author-*.yaml) the live task
```

### The graders (all native waza)

| Grader | Used by | Checks |
|---|---|---|
| `trigger` | `triggers-positive` / `triggers-negative` | Semantic precision of the SKILL.md against a prompt — pass = score ≥ 0.6 (positive) or < 0.6 (negative). |
| `skill_invocation` | `eval.yaml` | The agent actually invoked the target skill. |
| `file` | `eval.yaml` (authoring) | The expected artifact exists and matches content patterns. |
| `text` | `eval.yaml` (behavior) | The response is on-topic (`regex_match`) and not a refusal (`regex_not_match`). |
| `prompt` | `eval.yaml` (behavior) | **LLM-as-judge.** A rubric grounded in the authoritative example solution; the judge calls `set_waza_grade_pass` / `set_waza_grade_fail` once per criterion, so score = passes / N (partial credit). |

Every skill's `eval.yaml` pairs `skill_invocation` + `text` with a **`prompt` LLM-judge**
grounded in the mapped example solution (the authoring exemplar,
[dataverse-solution-web-api](./dataverse-solution-web-api/eval.yaml), also keeps a `file`
grader). Each judge uses **`continue_session: true`** (so it sees the agent's full session,
not just a truncated output) and a fast, tool-reliable judge model, **`model: gpt-5-mini`**
(the agent/skill itself still runs on `config.model` = `claude-sonnet-5`). Override the judge
with `waza run … --judge-model <model>`.

> **Why a separate judge model.** `claude-sonnet-5` is a great *agent* model but a poor
> *judge*: it over-reasons and its grading session doesn't settle within the **120s** budget
> on heavy agent runs (`waiting for session.idle: context deadline exceeded`). A fast small
> model (`gpt-5-mini`) settles in ~40s and reliably follows the pass/fail tool protocol, so
> the evals pass **out of the box** with the default timeout. Only if you override the judge
> to a slower model do you need to raise `WAZA_PROMPT_GRADER_TIMEOUT` (a Go duration like
> `5m`; an env var, **not** a spec field).

## The two modes

| Mode | Executor | Needs a model? | What it does |
|---|---|---|---|
| **triggers** | `mock` | No | Offline heuristic trigger precision. Fast, no auth, no Copilot requests — run it before you commit. |
| **behavior** | `copilot-sdk` | Yes (`copilot login`) | A real agent runs the task; graded on invocation + output. Run locally. |

## Run it

Requirements: the **waza** CLI. `waza update` installs it; if it isn't on `PATH` it
lives at `%LOCALAPPDATA%\Microsoft\Waza\waza.exe` (Windows). **Run every command from
the repo root** — the `trigger` grader resolves `skill_path` relative to the working
directory.

```bash
# one skill — offline trigger precision (no auth)
waza run evals/dataverse-solution-web-api/triggers-positive.eval.yaml -v
waza run evals/dataverse-solution-web-api/triggers-negative.eval.yaml -v

# one skill — behavior / authoring (needs `copilot login`; judged out of the box by gpt-5-mini)
waza run evals/dataverse-solution-web-api/eval.yaml -v

# every skill's evals, discovered and run
waza run --discover

# skill readiness (compliance + token budget + eval presence) and coverage grid
waza check
waza coverage
```

### Run all trigger evals offline

```powershell
$waza = "$env:LOCALAPPDATA\Microsoft\Waza\waza.exe"
Get-ChildItem evals -Directory | ForEach-Object {
  foreach ($m in 'positive','negative') {
    & $waza run "evals/$($_.Name)/triggers-$m.eval.yaml" --no-update-check
  }
}
```

## The skills covered

All 23 skills have a suite: `browser-automation`, `code-review`, `copilot-studio-browser`,
`copilot-studio-sdk-agents`, `copilot-studio-sdk-workflows`, `dataverse-data-review`,
`dataverse-prerequisites`, `dataverse-solution-web-api`, `ioc-development-pattern`,
`power-apps-code-apps`, `power-apps-declarative-agent`, `power-apps-genpage`,
`power-apps-pcf`, `power-pages`, `power-platform-api`, `powerplatform-alm`,
`solution-architecture-modelling`, `team-planning`, `ui-fluentui-react`, `ui-vite-react`,
`ui-website`, `ui-wireframes`, `workflow-state`.

The three `copilot-studio-*` suites also exercise the **routing split** — browser (live
portal) vs. code-first agents vs. code-first workflows — via each suite's positive tasks; the
`DO NOT USE FOR` handoffs are documented in each skill's `description`.

## The agents ([`agents/`](./agents))

Beyond the per-skill suites, [`evals/agents/`](./agents) evaluates the **orchestration
agents** that build full-stack solutions with multiple skills and sub-agents — Consultant
(plan), Developer (build), and the Data Modeler / UX Designer / Tester / The Critic
specialists — against the flagship example solutions (jobsite full-stack, zava-multilayer).
These are **behavior + LLM-judge only** (no triggers), run live with `copilot-sdk`. See
[agents/README.md](./agents/README.md).

## Fixtures ([`_fixtures/`](./_fixtures))

[`evals/_fixtures/`](./_fixtures) holds the **authoritative example solutions** (the
known-good reference builds: `jobsite`, `zava-multilayer`, `tt-codeapp`, `pp-portal`,
`dv-schema`, …). Every LLM-judge rubric is grounded in them. Because waza forbids `..` in a
task's `inputs.context.fixture` path, the few suites that load a fixture as **input**
(code-review, dataverse-data-review, the Developer/Critic agents) keep a copy under their own
`fixtures/`; the rest reference `_fixtures/` only as the rubric's authoritative bar.

## Adding a suite for a new skill

```bash
waza new eval <skill-name>          # scaffolds evals/<skill-name>/eval.yaml + tasks/
```

Then split it into the shape above: a `triggers-positive.eval.yaml` and
`triggers-negative.eval.yaml` (both `mock`, `type: trigger`, `skill_path:
skills/<skill>/SKILL.md`), 2–3 positive tasks and 2 clearly out-of-scope negative tasks,
and a behavior/authoring `eval.yaml`. Copy an existing skill's suite as a template, then
verify offline:

```bash
waza run evals/<skill>/triggers-positive.eval.yaml -v
waza run evals/<skill>/triggers-negative.eval.yaml -v
```

Root config lives in [`../.waza.yaml`](../.waza.yaml) (`paths.skills: skills`,
`paths.evals: evals`).
