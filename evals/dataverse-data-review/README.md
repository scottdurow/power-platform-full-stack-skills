# Evals — testing the `dataverse-data-review` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on Dataverse data-model review and schema-critique prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on React Query service-layer and Power Pages deployment prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its output is LLM-judged against the authoritative example-solution patterns (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/dataverse-data-review/triggers-positive.eval.yaml -v
waza run evals/dataverse-data-review/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/dataverse-data-review/eval.yaml -v

# readiness + coverage
waza check dataverse-data-review
```

## What the tasks cover

- **Positive triggers** — "review my data model", "normalization check", "evaluate my tables" → the skill *should* activate.
- **Negative triggers** — "write a React Query hook", "deploy a Power Pages site" → the skill should *not* activate.
- **Behavior + quality** ([behavior-dataverse-data-review](./tasks/behavior-dataverse-data-review.yaml)) — Critique a proposed Dataverse schema.
