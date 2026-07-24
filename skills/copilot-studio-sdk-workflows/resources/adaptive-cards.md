# Teams Workflow Pattern — Posting a Card From a Workflow

Because a skill can't render a card, the card is produced by a **workflow connector action**. The agent calls
the workflow as a tool; the workflow posts the card.

## Display-only card (no response needed)

```
[Trigger: agent calls the workflow, or a connector/recurrence event]
  ├─ read_query / connector — fetch the Dataverse row(s) that feed the card
  ├─ Variable — build the card JSON by substituting tokens (see card-schema-contract.md)
  └─ Connector — Microsoft Teams: "Post adaptive card in a chat or channel"
        Recipient : the target chat/channel (or the user)
        Adaptive Card : @{variables('CardJson')}
```

## Interactive card (capture a button/selection)

```
  └─ Connector — Microsoft Teams: "Post adaptive card and wait for a response"
        Adaptive Card : @{variables('CardJson')}   (include an actions[] with Action.Submit)
        → the action's output carries the user's submitted values; branch on them downstream
```

Use *wait for a response* only when you need the reply; it holds the run open until the user acts (or it
times out). For pure display, use *Post adaptive card in a chat or channel* so the run completes immediately.

## Non-Teams targets

There is no adaptive-card node in the new workflow designer. For channels other than Teams, use a **classic
Agent Flow** with the appropriate card/HTML action and add that flow from Tools → Workflows. For email, a
plain restricted-HTML body from the Outlook *Reply* action is usually simpler than a card.

## Wiring it to the agent

1. Build and **publish** the workflow.
2. On the agent: **Tools → Add a tool → Workflows** → pick the workflow.
3. In the agent instructions/skill, describe *when* to call it ("to show a job posting card, call the Show
   Job Posting Card workflow with the role number"). The agent passes inputs; the workflow renders.

## Feeding the card with good data

Query Dataverse via the MCP tools first, map columns to card tokens, substitute, then post. Never let the
model invent card values — render `Unknown` for gaps. →
[business-skills.md](../../copilot-studio-sdk-agents/resources/business-skills.md),
[`card-schema-contract.md`](card-schema-contract.md)
