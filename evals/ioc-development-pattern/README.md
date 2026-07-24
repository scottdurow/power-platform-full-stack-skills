# Evals — testing the `ioc-development-pattern` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on Inversion-of-Control service-layer, in-memory-first and React Query prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on PCF grid-customizer and ALM pipeline prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its output is LLM-judged against the authoritative example-solution patterns (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/ioc-development-pattern/triggers-positive.eval.yaml -v
waza run evals/ioc-development-pattern/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/ioc-development-pattern/eval.yaml -v

# readiness + coverage
waza check ioc-development-pattern
```

## What the tasks cover

- **Positive triggers** — "in-memory data first", "service interfaces + DTOs", "React Query cache invalidation" → the skill *should* activate.
- **Negative triggers** — "PCF grid customizer", "ALM pipeline" → the skill should *not* activate.
- **Behavior + quality** ([behavior-ioc-development-pattern](./tasks/behavior-ioc-development-pattern.yaml)) — Design an IoC service layer.
