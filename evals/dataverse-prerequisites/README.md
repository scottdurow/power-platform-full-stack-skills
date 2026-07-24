# Evals — testing the `dataverse-prerequisites` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on PAC CLI / Dataverse authentication and token-acquisition prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on wireframing and Vite build-config prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its output is LLM-judged against the authoritative example-solution patterns (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/dataverse-prerequisites/triggers-positive.eval.yaml -v
waza run evals/dataverse-prerequisites/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/dataverse-prerequisites/eval.yaml -v

# readiness + coverage
waza check dataverse-prerequisites
```

## What the tasks cover

- **Positive triggers** — "authenticate to Dataverse", "run WhoAmI", "token refresh pattern" → the skill *should* activate.
- **Negative triggers** — "wireframe the navigation", "Vite single-file build" → the skill should *not* activate.
- **Behavior + quality** ([behavior-dataverse-prerequisites](./tasks/behavior-dataverse-prerequisites.yaml)) — Set up Dataverse Web API access.
