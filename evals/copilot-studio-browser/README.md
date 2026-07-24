# Evals — testing the `copilot-studio-browser` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on live Copilot Studio portal work (build/test/publish/monitor), screenshot/visual verification, and classic-to-new migration prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on PCF field-control and Vite project-structure prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its approach is LLM-judged against the skill's documented operating contract (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/copilot-studio-browser/triggers-positive.eval.yaml -v
waza run evals/copilot-studio-browser/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/copilot-studio-browser/eval.yaml -v

# readiness + coverage
waza check copilot-studio-browser
```

## What the tasks cover

- **Positive triggers** — "build & test an agent live in the portal", "screenshot / visually verify", "migrate a classic agent to the new experience" → the skill *should* activate.
- **Negative triggers** — "PCF field control", "Vite project structure" → the skill should *not* activate.
- **Behavior + quality** ([behavior-copilot-studio-browser](./tasks/behavior-copilot-studio-browser.yaml)) — Build, test, and publish an agent live in the portal with evidence-based verification.

## Sibling skills

For **code-first (SDK-first)** authoring from source control, this skill hands off to
[`copilot-studio-sdk-agents`](../copilot-studio-sdk-agents) (agents + skills) and
[`copilot-studio-sdk-workflows`](../copilot-studio-sdk-workflows) (workflow graphs).
