# Evals — testing the `power-pages` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on Power Pages code-site creation, permissions and server-logic prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on PCF grid-customizer and Power Automate flow prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its output is LLM-judged against the authoritative example-solution patterns (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/power-pages/triggers-positive.eval.yaml -v
waza run evals/power-pages/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/power-pages/eval.yaml -v

# readiness + coverage
waza check power-pages
```

## What the tasks cover

- **Positive triggers** — "create a code site", "web roles + table permissions", "server-side logic" → the skill *should* activate.
- **Negative triggers** — "PCF grid customizer", "Power Automate approval flow" → the skill should *not* activate.
- **Behavior + quality** ([behavior-power-pages](./tasks/behavior-power-pages.yaml)) — Build and secure a Power Pages code site.
