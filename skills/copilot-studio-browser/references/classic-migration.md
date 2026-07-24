# Migrating From Classic to the New Experience

Use this reference when a request involves an existing classic Copilot Studio agent, topics, or agent flows and the target is the new agent and workflow experience. New-experience artifacts cannot be converted from classic automatically. Migration is a rearchitecture you rebuild and validate in the new experience, not a component copy. This skill performs that rebuild through the portal.

## Migration Is a Rearchitecture

- Classic paradigms — deterministic topic trees, global and topic variables, fallback topics, and Power Fx used as agent logic — have no one-to-one control in the new adaptive-loop experience.
- Reproduce the behavior and outcomes, not the classic structure. Baseline the user journeys, expected outcomes, and business rules first, then choose a modern component for each.
- Keep deterministic guarantees outside the model: validate inputs, gate irreversible actions behind confirmation or human review, and use structured output before branching or writes.

## Concept Replacement Matrix

Map each classic construct to its modern target by the job it must perform:

| Classic construct | Modern target decision |
| --- | --- |
| Deterministic conversational topic | Instructions, knowledge, a tool, or a workflow depending on the required interaction |
| Searchable factual topic or document | Knowledge |
| Reusable conversational procedure | Skill |
| Live action or lookup | Tool (connector, prompt, MCP, or agent-called workflow) |
| Agent flow used as a topic | Workflow tool; it is deterministic execution, not conversation structure |
| AI Prompt action | Inline workflow Agent node or a manually authored AI tool after review |
| Child bot or skill agent | Connected agent when the domain boundary remains valid |
| Power Fx calculation used as agent logic | Workflow expression, deterministic function/tool, or packaged Python |
| Global or topic variable | Conversation context, Memory, Dataverse, workflow variable, tool output, or derived value chosen by required lifetime |
| Fallback topic | Instructions, knowledge boundaries, clarification, refusal, escalation, and evaluation cases |

Retain a classic implementation only when a required deterministic conversational UI, interception hook, or variable behavior has no acceptable modern replacement. Record that decision and its reason explicitly.

## Browser Migration Procedure

1. Inventory the classic source: topics, variables, actions, flows, knowledge, entities, child bots, and end-to-end behavior. Capture user journeys, expected outcomes, and unresolved design rationale.
2. Classify every classic action `rebuild`, `replace`, `manual`, or `retain-classic` using the matrix above.
3. Present one complete migration plan and obtain explicit approval before building.
4. In the new experience, rebuild approved components one at a time following [agent authoring](./agent-authoring.md), [workflows](./workflows.md), and [architecture and design](./architecture-and-design.md).
5. Rebind every connection to a dedicated connection identity for the new agent. Never reuse a connection shared with the classic source, and never invent an older-format connection ID from a current raw ID.
6. Validate each rebuilt component against the classic baseline for response, route, citation, authentication, forbidden-call, no-write, and external-effect assertions per [agent validation](./agent-validation.md) and [quantitative validation](./quantitative-validation.md).
7. Do not publish until every declared case passes and the user approves release. Follow [Microsoft 365 release](./m365-release.md) for channels.

## Migration Evidence

Record for each migrated capability:

- Classic source construct and its modern target decision.
- Rebuilt component identity and connection identity.
- Baseline case, expected outcome, and measured result.
- Any construct retained in classic and why.
- Open gaps, manual steps, and unsupported behavior.

Treat a passing individual component as necessary but not sufficient. Rerun the end-to-end user journeys in the new experience before declaring the migration complete.
