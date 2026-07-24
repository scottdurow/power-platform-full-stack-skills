# Evals — testing the `team-planning` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on collaborative multi-specialist app-planning prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on generic coding-help prompts (regex, JavaScript concepts). |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its output is LLM-judged against the authoritative example-solution patterns (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/team-planning/triggers-positive.eval.yaml -v
waza run evals/team-planning/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/team-planning/eval.yaml -v

# readiness + coverage
waza check team-planning
```

## What the tasks cover

- **Positive triggers** — "plan my app with the team", "plan a multi-layer solution", "design data model + navigation" → the skill *should* activate.
- **Negative triggers** — "generic regex request", "explain a JavaScript concept" → the skill should *not* activate.
- **Behavior + quality** ([behavior-team-planning](./tasks/behavior-team-planning.yaml)) — Plan a Power Platform solution with the team.
