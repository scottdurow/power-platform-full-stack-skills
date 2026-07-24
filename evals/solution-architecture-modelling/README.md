# Evals — testing the `solution-architecture-modelling` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on solution-architecture modelling, review, RACI, security-boundary, and AI-governance prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on hands-on build (PCF) and Dataverse auth/ops prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its model is LLM-judged against the skill's non-negotiable outcomes and the example portfolio (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/solution-architecture-modelling/triggers-positive.eval.yaml -v
waza run evals/solution-architecture-modelling/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/solution-architecture-modelling/eval.yaml -v

# readiness + coverage
waza check solution-architecture-modelling
```

## What the tasks cover

- **Positive triggers** — "model the solution architecture before we build it", "review my solution
  architecture / critique the design", "RACI + security boundaries + AI governance" → the skill
  *should* activate.
- **Negative triggers** — "build and deploy a PCF grid customizer", "authenticate the pac CLI and run
  WhoAmI" → the skill should *not* activate (those belong to `power-apps-pcf` and
  `dataverse-prerequisites`).
- **Behavior + quality** ([behavior-solution-architecture-modelling](./tasks/behavior-solution-architecture-modelling.yaml)) —
  Model a new tenant-repairs solution architecture. The LLM-judge scores three criteria (score =
  passes / 3):
  1. **Canonical model + review boundary** — intent (problem, objectives, scope, success measures,
     assumptions/open questions) plus a canonical model rooted at `model.yaml`, not prose or a lone
     diagram.
  2. **Accountability + security** — stage-level RACI (responsible actors, exactly one accountable
     *actor*, consulted/informed) plus a business-domain Dataverse security model (business units,
     roles, teams, privilege depths, ownership).
  3. **AI governance + handoff/policy discipline** — deterministic vs probabilistic logic with
     fail-closed guards and prohibited uses, a coding-agent boundary that stops rather than invents,
     and modern Power Platform preference (no Canvas Apps / Power Fx / classic flows without a legacy
     exception).
