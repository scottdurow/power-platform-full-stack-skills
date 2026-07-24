# Evals — testing the `browser-automation` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on interactive browser automation and visual-validation prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on Dataverse data-modelling and website-theming prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its output is LLM-judged against the authoritative example-solution patterns (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/browser-automation/triggers-positive.eval.yaml -v
waza run evals/browser-automation/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/browser-automation/eval.yaml -v

# readiness + coverage
waza check browser-automation
```

## What the tasks cover

- **Positive triggers** — "visual regression test", "Playwright smoke test", "interactive browser session" → the skill *should* activate.
- **Negative triggers** — "design a Dataverse data model", "website colour palette" → the skill should *not* activate.
- **Behavior + quality** ([behavior-browser-automation](./tasks/behavior-browser-automation.yaml)) — Validate a deployed app in the browser.
