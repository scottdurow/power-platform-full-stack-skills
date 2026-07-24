# Evals — testing the `power-apps-genpage` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on Power Apps generative-page (genux) create/update/deploy prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on Power Pages portal and code-audit prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its output is LLM-judged against the authoritative example-solution patterns (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/power-apps-genpage/triggers-positive.eval.yaml -v
waza run evals/power-apps-genpage/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/power-apps-genpage/eval.yaml -v

# readiness + coverage
waza check power-apps-genpage
```

## What the tasks cover

- **Positive triggers** — "create a generative page", "update and deploy a genux page", "genpage over Dataverse" → the skill *should* activate.
- **Negative triggers** — "Power Pages portal", "code audit" → the skill should *not* activate.
- **Behavior + quality** ([behavior-power-apps-genpage](./tasks/behavior-power-apps-genpage.yaml)) — Create a generative page for a model-driven app.
