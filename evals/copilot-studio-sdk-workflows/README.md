# Evals — testing the `copilot-studio-sdk-workflows` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on building event/email-triggered workflows, intent routing, Agent nodes, approval loops, and Adaptive Card posting prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on PCF field-control and Dataverse schema (Web API table/column) prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its approach is LLM-judged against the skill's documented workflow-authoring contract (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/copilot-studio-sdk-workflows/triggers-positive.eval.yaml -v
waza run evals/copilot-studio-sdk-workflows/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/copilot-studio-sdk-workflows/eval.yaml -v

# readiness + coverage
waza check copilot-studio-sdk-workflows
```

## What the tasks cover

- **Positive triggers** — "email-triggered workflow + intent routing", "approval loop", "call a published agent from an Agent node + Adaptive Card" → the skill *should* activate.
- **Negative triggers** — "PCF field control", "create Dataverse tables/columns via the Web API" → the skill should *not* activate.
- **Behavior + quality** ([behavior-copilot-studio-sdk-workflows](./tasks/behavior-copilot-studio-sdk-workflows.yaml)) — Build an email-triggered workflow that classifies, calls an agent, and adds an approval loop.

## Sibling skills

Author the **agent, its agent skills, or Dataverse business skills** with
[`copilot-studio-sdk-agents`](../copilot-studio-sdk-agents); do live **portal** work
(testing, publishing, monitoring, evaluation) with
[`copilot-studio-browser`](../copilot-studio-browser).
