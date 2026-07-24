# Evals — testing the `ui-fluentui-react` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on Fluent UI React v9 business-app component, theming and layout prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on public-website theming and Dataverse-relationship prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its output is LLM-judged against the authoritative example-solution patterns (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/ui-fluentui-react/triggers-positive.eval.yaml -v
waza run evals/ui-fluentui-react/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/ui-fluentui-react/eval.yaml -v

# readiness + coverage
waza check ui-fluentui-react
```

## What the tasks cover

- **Positive triggers** — "Fluent v9 business app UI", "FluentProvider theming + makeStyles", "Fluent data grid" → the skill *should* activate.
- **Negative triggers** — "public website theming", "Dataverse relationship" → the skill should *not* activate.
- **Behavior + quality** ([behavior-ui-fluentui-react](./tasks/behavior-ui-fluentui-react.yaml)) — Build a Fluent UI v9 business-app screen.
