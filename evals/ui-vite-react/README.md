# Evals — testing the `ui-vite-react` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on Vite + React + TypeScript project-structure and build-config prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on Dataverse data-review and declarative-agent prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its output is LLM-judged against the authoritative example-solution patterns (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/ui-vite-react/triggers-positive.eval.yaml -v
waza run evals/ui-vite-react/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/ui-vite-react/eval.yaml -v

# readiness + coverage
waza check ui-vite-react
```

## What the tasks cover

- **Positive triggers** — "Vite feature-first structure", "single-file Vite build", "fix vite config" → the skill *should* activate.
- **Negative triggers** — "Dataverse data review", "declarative agent" → the skill should *not* activate.
- **Behavior + quality** ([behavior-ui-vite-react](./tasks/behavior-ui-vite-react.yaml)) — Scaffold a Vite + React + TypeScript app.
