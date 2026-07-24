# Evals — testing the `powerplatform-alm` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on Power Platform ALM strategy, CI/CD pipeline and managed-solution prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on Fluent UI data-grid and public-website theming prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its output is LLM-judged against the authoritative example-solution patterns (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/powerplatform-alm/triggers-positive.eval.yaml -v
waza run evals/powerplatform-alm/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/powerplatform-alm/eval.yaml -v

# readiness + coverage
waza check powerplatform-alm
```

## What the tasks cover

- **Positive triggers** — "environment strategy", "CI/CD pipeline", "solution layering" → the skill *should* activate.
- **Negative triggers** — "Fluent UI data grid", "public website theming" → the skill should *not* activate.
- **Behavior + quality** ([behavior-powerplatform-alm](./tasks/behavior-powerplatform-alm.yaml)) — Design a Power Platform ALM strategy.
