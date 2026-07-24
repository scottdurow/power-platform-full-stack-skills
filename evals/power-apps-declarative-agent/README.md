# Evals — testing the `power-apps-declarative-agent` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on Power Apps declarative-agent / custom MCP App deployment and custom-tool prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on Vite project-structure and PCF field-control prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its output is LLM-judged against the authoritative example-solution patterns (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/power-apps-declarative-agent/triggers-positive.eval.yaml -v
waza run evals/power-apps-declarative-agent/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/power-apps-declarative-agent/eval.yaml -v

# readiness + coverage
waza check power-apps-declarative-agent
```

## What the tasks cover

- **Positive triggers** — "deploy a declarative agent", "add a custom tool + widget", "HITL write path" → the skill *should* activate.
- **Negative triggers** — "Vite project structure", "PCF field control" → the skill should *not* activate.
- **Behavior + quality** ([behavior-power-apps-declarative-agent](./tasks/behavior-power-apps-declarative-agent.yaml)) — Deploy and extend a declarative agent.
