# Evals — testing the `dataverse-solution-web-api` skill with Waza

These suites use [**Waza**](https://github.com/microsoft/waza) (`microsoft/waza`), the CLI for
evaluating agent skills.

| Spec | Executor | Cost | Tests |
|------|----------|------|-------|
| [triggers-positive.eval.yaml](./triggers-positive.eval.yaml) | `mock` | free/offline | Skill **activates** on Dataverse Web API metadata / schema-as-code / MCP prompts. |
| [triggers-negative.eval.yaml](./triggers-negative.eval.yaml) | `mock` | free/offline | Skill **stays silent** on Azure SQL schema and front-end UI prompts. |
| [eval.yaml](./eval.yaml) | `copilot-sdk` | Copilot requests | **Authoring** — produces a valid Web API metadata script (`file` + `skill_invocation` graders). |

## Run (from the repo root)

```bash
# offline trigger precision — no Copilot requests
waza run evals/dataverse-solution-web-api/triggers-positive.eval.yaml -v
waza run evals/dataverse-solution-web-api/triggers-negative.eval.yaml -v

# authoring — needs `copilot login`
waza run evals/dataverse-solution-web-api/eval.yaml -v

# readiness + coverage
waza check dataverse-solution-web-api
```

## What the tasks cover

- **Positive triggers** — "create a Dataverse table via EntityDefinitions", "set up the Dataverse
  MCP server", "add a relationship via RelationshipDefinitions" → the skill *should* activate.
- **Negative triggers** — "design an Azure SQL schema", "build a Fluent UI data grid" → the skill
  should *not* activate.
- **Authoring** ([author-create-table-script](./tasks/author-create-table-script.yaml)) — the agent
  writes a metadata-as-code script that POSTs an `EntityDefinitions` payload and publishes.
