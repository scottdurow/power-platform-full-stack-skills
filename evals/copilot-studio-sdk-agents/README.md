# Evals — testing the `copilot-studio-sdk-agents` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on code-first (pac copilot) agent authoring, agent-skill packaging, and Dataverse business-skill publishing prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on PCF dataset-control and website design/theming prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its approach is LLM-judged against the skill's documented code-first authoring contract (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/copilot-studio-sdk-agents/triggers-positive.eval.yaml -v
waza run evals/copilot-studio-sdk-agents/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/copilot-studio-sdk-agents/eval.yaml -v

# readiness + coverage
waza check copilot-studio-sdk-agents
```

## What the tasks cover

- **Positive triggers** — "create/deploy an agent with pac copilot", "author an agent skill + code interpreter", "publish a Dataverse business skill" → the skill *should* activate.
- **Negative triggers** — "PCF dataset control", "website color palette / CSS theme" → the skill should *not* activate.
- **Behavior + quality** ([behavior-copilot-studio-sdk-agents](./tasks/behavior-copilot-studio-sdk-agents.yaml)) — Author a Copilot Studio agent from source with pac copilot and add an agent skill.

## Sibling skills

Build **workflow graphs** with [`copilot-studio-sdk-workflows`](../copilot-studio-sdk-workflows);
do live **portal** work (testing, publishing, monitoring, evaluation) with
[`copilot-studio-browser`](../copilot-studio-browser).
