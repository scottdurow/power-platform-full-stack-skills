# Evals — testing the `ui-wireframes` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on low-fidelity clickable wireframe and Mermaid user-journey prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on Dataverse Web API authoring and React Query prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its output is LLM-judged against the authoritative example-solution patterns (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/ui-wireframes/triggers-positive.eval.yaml -v
waza run evals/ui-wireframes/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/ui-wireframes/eval.yaml -v

# readiness + coverage
waza check ui-wireframes
```

## What the tasks cover

- **Positive triggers** — "clickable HTML wireframes", "Mermaid user-journey flow", "wireframe screens + flow" → the skill *should* activate.
- **Negative triggers** — "create a Dataverse table", "React Query cache" → the skill should *not* activate.
- **Behavior + quality** ([behavior-ui-wireframes](./tasks/behavior-ui-wireframes.yaml)) — Wireframe an app before build.
