# Agent evals — full-stack orchestration (Waza, LLM-judged)

These suites evaluate the **[Power Platform] agents** that build full-stack solutions with
multiple skills and sub-agents, using [**Waza**](https://github.com/microsoft/waza). Unlike the
per-skill suites, agents have no trigger evals — they are **behavior + quality** evals only, run
live with the `copilot-sdk` executor (needs `copilot login`).

Each eval targets one agent via `skill: "[Power Platform] <Agent>"` (waza resolves the matching
`agents/*.agent.md`), discovers the agent and the skills/sub-agents it routes to through
`config.skill_directories`, and grades the result with an **LLM-as-judge (`prompt`) grader**
grounded in an authoritative example solution under [`../_fixtures/`](../_fixtures).

| Suite | Agent | Grounded in | What it checks |
|-------|-------|-------------|----------------|
| [consultant-fullstack](./consultant-fullstack/) | Consultant | — (self-contained) | Plans a small solution (≤3 tables, one Code App + a server-side rule) and folds it into the canonical semantic model with a model-explorer link. **Long-runner — see note below.** |
| [developer-fullstack](./developer-fullstack/) | Developer | `_fixtures/jobsite` | Builds a real vertical slice from the plan (IoC in-memory + Dataverse, server-side integrity, complete — no scaffold). |
| [consultant-multilayer](./consultant-multilayer/) | Consultant | `_fixtures/zava-multilayer` | Plans one data core with MDA + generative page + PCF + declarative agent. |
| [developer-multilayer](./developer-multilayer/) | Developer | `_fixtures/zava-multilayer` | Builds a genpage/MDA surface + a PCF control over the shared core. |
| [data-modeler](./data-modeler/) | Data Modeler | `_fixtures/jobsite` · `_fixtures/dv-schema` | ERD, correct types/naming, File/Image columns, normalization. |
| [ux-designer](./ux-designer/) | UX Designer | `_fixtures/jobsite/docs/wireframes` | Personas, navigation, clickable wireframes, user flows. |
| [tester](./tester/) | Tester | `_fixtures/jobsite` | Layered coverage, edge/permission cases, quality gates, mocking. |
| [the-critic](./the-critic/) | The Critic | `_fixtures/jobsite/plan.md` | Real blind spots, challenges assumptions, actionable alternatives. |

## Run (from the repo root, after `copilot login`)

Each eval's LLM-judge is pinned to a fast judge model (`model: gpt-5-mini`) with
`continue_session: true`, so the agent runs on `claude-sonnet-5` and the judge settles within
the default timeout — no env var needed:

```bash
waza run evals/agents/consultant-fullstack/eval.yaml -v
waza run evals/agents/developer-fullstack/eval.yaml -v
# ...one per agent suite. Override the judge with --judge-model <model> (raise
# WAZA_PROMPT_GRADER_TIMEOUT=5m if you pick a slower judge such as claude-sonnet-5).
```

## Notes

- **No deploy / sign-in.** Every suite carries a `tool_constraint` that rejects `pac auth` /
  deploy / `azd up` shell commands — the builds run against in-memory data only. Declaring it also
  suppresses waza's brittle auto-injected agent-tools grader.
- **Headless sub-agents.** In the `copilot-sdk` runner, `runSubagent` is unavailable, so the
  Consultant performs specialist work itself and invokes **skills** (e.g. `team-planning`) rather
  than spawning sub-agents. The `skill_invocation` graders assert those skill hand-offs; the
  `prompt` judge assesses the multi-layer / multi-skill result.
- **Fixtures.** Build/critique suites copy the input slice they need (plan + schema) into their own
  `fixtures/` (waza forbids `..` in a task fixture path); the shared authoritative library lives in
  [`../_fixtures/`](../_fixtures) and grounds every rubric.
- **`consultant-fullstack` is a manual long-runner — not a routine gate.** Planning now also builds
  the canonical semantic model (`validate` / `lint` / `assess` / `compile`), which is an inherently
  turn-heavy agentic task: observed runs take **35–50 min** and ~130–290 premium requests, and waza
  marks the run failed if it hits the `session.idle` deadline **even when every grader passed**. Run
  it deliberately rather than as part of a sweep, and read the per-grader breakdown instead of the
  headline pass/fail. The deterministic `used_modelling` grader is the meaningful signal — it proves
  the Consultant invoked `solution-architecture-modelling` during planning.
