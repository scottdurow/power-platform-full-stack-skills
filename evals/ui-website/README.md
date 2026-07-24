# Evals — testing the `ui-website` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on public-facing React website design, CSS-variable theming and dark-mode prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on Fluent UI business-app and ALM pipeline prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its output is LLM-judged against the authoritative example-solution patterns (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/ui-website/triggers-positive.eval.yaml -v
waza run evals/ui-website/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/ui-website/eval.yaml -v

# readiness + coverage
waza check ui-website
```

## What the tasks cover

- **Positive triggers** — "public website design", "CSS-variable theme toggle", "website aesthetics" → the skill *should* activate.
- **Negative triggers** — "Fluent UI business app", "ALM pipeline" → the skill should *not* activate.
- **Behavior + quality** ([behavior-ui-website](./tasks/behavior-ui-website.yaml)) — Design a themed public website.
