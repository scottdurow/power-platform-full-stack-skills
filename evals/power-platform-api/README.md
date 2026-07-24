# Evals — testing the `power-platform-api` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on Power Platform API (api.powerplatform.com) environment-settings prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on Fluent UI command-bar and wireframe prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its output is LLM-judged against the authoritative example-solution patterns (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/power-platform-api/triggers-positive.eval.yaml -v
waza run evals/power-platform-api/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/power-platform-api/eval.yaml -v

# readiness + coverage
waza check power-platform-api
```

## What the tasks cover

- **Positive triggers** — "toggle powerApps_AllowCodeApps", "service-principal token", "enable code apps" → the skill *should* activate.
- **Negative triggers** — "Fluent UI command bar", "wireframe flow diagram" → the skill should *not* activate.
- **Behavior + quality** ([behavior-power-platform-api](./tasks/behavior-power-platform-api.yaml)) — Change an environment setting via the Power Platform API.
