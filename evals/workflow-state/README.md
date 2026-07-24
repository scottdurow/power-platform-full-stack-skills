# Evals — testing the `workflow-state` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on agent workflow-state persistence and resume prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on PCF dataset-control and website-palette prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its output is LLM-judged against the authoritative example-solution patterns (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/workflow-state/triggers-positive.eval.yaml -v
waza run evals/workflow-state/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/workflow-state/eval.yaml -v

# readiness + coverage
waza check workflow-state
```

## What the tasks cover

- **Positive triggers** — "persist workflow state", "resume from state file", "sync todos with state" → the skill *should* activate.
- **Negative triggers** — "PCF dataset control", "website palette" → the skill should *not* activate.
- **Behavior + quality** ([behavior-workflow-state](./tasks/behavior-workflow-state.yaml)) — Persist and resume workflow state.
