# Evals — testing the `power-apps-code-apps` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on Power Apps Code App (standalone React) build, SDK and Azure SQL connector prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on Power Automate flows and public marketing-website theming prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its output is LLM-judged against the authoritative example-solution patterns (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/power-apps-code-apps/triggers-positive.eval.yaml -v
waza run evals/power-apps-code-apps/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/power-apps-code-apps/eval.yaml -v

# readiness + coverage
waza check power-apps-code-apps
```

## What the tasks cover

- **Positive triggers** — "build a Code App over Dataverse", "scaffold with the SDK", "Azure SQL connector" → the skill *should* activate.
- **Negative triggers** — "Power Automate cloud flow", "marketing website theme" → the skill should *not* activate.
- **Behavior + quality** ([behavior-power-apps-code-apps](./tasks/behavior-power-apps-code-apps.yaml)) — Plan and build a Power Apps Code App.
