# Evals — testing the `power-apps-pcf` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on Power Apps Component Framework (PCF) control and grid-customizer prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on Dataverse data-modelling and team-planning prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its output is LLM-judged against the authoritative example-solution patterns (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/power-apps-pcf/triggers-positive.eval.yaml -v
waza run evals/power-apps-pcf/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/power-apps-pcf/eval.yaml -v

# readiness + coverage
waza check power-apps-pcf
```

## What the tasks cover

- **Positive triggers** — "PCF grid customizer", "PCF field control", "PCF dataset control" → the skill *should* activate.
- **Negative triggers** — "Dataverse data model", "team planning" → the skill should *not* activate.
- **Behavior + quality** ([behavior-power-apps-pcf](./tasks/behavior-power-apps-pcf.yaml)) — Build a PCF grid customizer.
