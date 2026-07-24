# Evals — testing the `code-review` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on deep code-audit, security-audit, refactoring-plan and architecture-decision prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on Dataverse metadata authoring and Fluent UI component prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Behavior + quality** — the skill is invoked, stays on-topic, and its review is judged by an LLM against the fixture's planted defects (`skill_invocation` + `text` + `prompt` graders). |

## Run (from the repo root)

```
# offline trigger precision — no Copilot requests
waza run evals/code-review/triggers-positive.eval.yaml -v
waza run evals/code-review/triggers-negative.eval.yaml -v

# behavior — needs 'copilot login'
waza run evals/code-review/eval.yaml -v

# readiness + coverage
waza check code-review
```

## What the tasks cover

- **Positive triggers** — "audit the code", "security audit + refactoring plan", "architecture decision" → the skill *should* activate.
- **Negative triggers** — "create a Dataverse table", "build a Fluent UI form" → the skill should *not* activate.
- **Behavior + quality** ([behavior-code-review](./tasks/behavior-code-review.yaml)) — the agent reviews [fixtures/sample/payment.js](./fixtures/sample/payment.js), which has three planted defects (a silently-swallowed error, an unimplemented stub, and dead code after a return). The `prompt` LLM-judge grader scores whether the review caught them and grouped findings by severity (one pass/fail call per criterion → partial credit). Override the judge model with `waza run evals/code-review/eval.yaml --judge-model <model>`.
