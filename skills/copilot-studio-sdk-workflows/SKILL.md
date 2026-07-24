---
name: copilot-studio-sdk-workflows
description: >-
  Code-first (SDK-first) authoring of WORKFLOWS in the new Copilot Studio experience — the standalone
  versioned orchestrator replacing classic Agent Flows and event-triggered Power Automate. Covers the node
  inventory (Agent, Classify, M365 Copilot, Human review, Connector, Function, Variable, If/Else, Loop, Note)
  and what does NOT exist (no Switch/Compose/Condition/Topics), the Classify intent-router pattern, Agent
  nodes referencing a published agent's Dataverse-stored skills, the human-in-the-loop retry loop, Workflow
  Expression Language, the add-workflow-as-a-tool contract, and debugging with the bundled
  workflow-debug-visualizer. USE WHEN building an email/event-triggered workflow, routing by intent, calling
  agents, adding an approval loop, posting an Adaptive Card, or debugging a run. DO NOT USE FOR authoring the
  agent, its agent skills, or Dataverse business skills (use copilot-studio-sdk-agents), or live portal
  automation, testing, publishing, or monitoring (use copilot-studio-browser).
user-invocable: true
---

# Authoring Copilot Studio Workflows (New Experience)

A **workflow** is a standalone, versioned, node-by-node-testable orchestrator. It is **not owned by any
agent**: it can be triggered by a connector event, a recurrence, an agent, or manually; from inside it can
call **one or many agents** (Agent nodes) and **M365 Copilot** directly; and any agent can add it back as a
**tool**. It replaces classic **Agent Flows** and **event-trigger-via-Power-Automate**.

> Authoring surface: the workflow **designer** (portal) is where you build the node graph — the CLI doesn't
> author nodes. Use **solutions / `pac copilot pack`** for ALM and versioning. Prefer the designer for the
> graph, source-control the solution for deployment.

## Mental-model check first

Is the behaviour deterministic (email/branch/loop/approval)? Then it's a workflow. Reusable instructions →
skill; needs its own tools/knowledge → connected agent. → [copilot-studio-sdk-agents](../copilot-studio-sdk-agents/SKILL.md)

## The node inventory (and what's missing)

The left **Add** panel exposes **exactly** these nodes — anything not here does not exist as a node:

| Node | Use it for |
|---|---|
| **Connector** | Triggers + actions from 1400+ connectors (Outlook `When a new email arrives`, `Reply to email V3`, Teams `Post adaptive card`). |
| **Classify** | Built-in AI intent router (its own model selector). Branches drawn on the canvas. |
| **Agent** | Invoke a **published agent** (which runs with its attached instructions/tools/knowledge/**skills**), or an inline agent scoped to the node. |
| **M365 Copilot** | Call M365 Copilot directly for Graph context/summaries/actions. |
| **Human review** | Escalation / approval hand-off. |
| **Function** | Lightweight string/array transforms. |
| **Variable** | Store a value (**no Compose** node — use Variable). |
| **If/Else** | Branch (**replaces the classic Condition**). |
| **Loop** | Iterate. |
| **Note** | Canvas annotation. |

**Does NOT exist:** ❌ Switch (Classify branches replace it), ❌ Compose (Variable/Function), ❌ Condition
(If/Else), ❌ Topics, ❌ an Adaptive Card node (use the Teams *Post adaptive card* connector action).
→ [`resources/node-reference.md`](resources/node-reference.md)

## The patterns you'll reach for constantly

1. **Classify → branch-per-intent.** Classify routes input to one named category branch on the canvas + an
   auto **Default (`Other`)** branch. You wire the `+` under each pill. → [`resources/classify-router.md`](resources/classify-router.md)
2. **Agent node → published agent (its Dataverse-stored skills).** Prefer **"An existing agent"** and send a
   **concise task + inputs**; the agent loads its attached skill on demand from the skill's `description`.
   Don't paste the whole instruction body inline. Bind results via
   `body('<Node>')?['structuredOutput/<key>']`. → [`resources/agent-nodes.md`](resources/agent-nodes.md)
3. **Human-in-the-loop** — toggle **Human Approvals** on the Agent node so the agent dynamically asks a person
   for the exact fields it's missing (its instructions must say *when*); or use a bounded Do-Until loop when
   recovery must be workflow-orchestrated. → [`resources/human-in-loop.md`](resources/human-in-loop.md)

## Add the workflow to an agent as a tool

For an agent to call the workflow, the workflow needs a **"When an agent calls the workflow"** trigger (older
docs/action labels may read *"When an agent calls the flow"* — match the visible label) and a **"Respond to the
agent"** action, and it must be **published**. Then on the agent: **Tools → Add a tool → Workflows**. Write a
clear workflow description so the orchestrator knows when to call it. **This call is synchronous** — the
workflow must respond within the documented **~100 s** action limit, so any human-review or long-running step
inside it must return *pending* rather than block the caller. → [`resources/human-in-loop.md`](resources/human-in-loop.md)

## Adaptive Cards (skills can't render them — a workflow does)

A skill can only return text; to show an **Adaptive Card**, post it from a workflow using the Teams
connector's **Post adaptive card in a chat or channel** (or **… and wait for a response** for interactive
cards). Build the card JSON from Dataverse data (render `Unknown` for gaps). → [`resources/adaptive-cards.md`](resources/adaptive-cards.md), [`resources/card-schema-contract.md`](resources/card-schema-contract.md)

## Debugging a run

The Test tab shows reasoning but not a full tool-call map. To see exactly which tools/agents fired with which
parameters — plus every agent thought/tool-call and structured output — use the bundled
**workflow-debug-visualizer**: it downloads a Power Automate run's action graph + agent timelines and renders
them locally (finished and in-progress runs; `-Watch` for live). → [`resources/debugging.md`](resources/debugging.md), tool in [`tool/README.md`](tool/README.md)

## Critical rules — punch-list

1. **No Switch/Compose/Condition.** Use Classify branches / Variable / If/Else. → [`resources/node-reference.md`](resources/node-reference.md)
2. **Agent nodes reference a published agent's Dataverse-stored skills** — send a concise task + inputs, don't inline the body. → [`resources/agent-nodes.md`](resources/agent-nodes.md)
3. **Classify has its own model** (default `GPT-4o mini`); 2+ categories + a global examples list; Default is auto. → [`resources/classify-router.md`](resources/classify-router.md)
4. **Filter noise before Classify** (If/Else dropping out-of-office/auto-reply/low-importance).
5. **HITL two ways:** native **Human Approvals** toggle on the Agent node (dynamic, agent-decided fields) or a bounded Do-Until loop — the agent's instructions must specify *when* to ask. → [`resources/human-in-loop.md`](resources/human-in-loop.md)
6. **Expressions are Workflow Expression Language**, not Power Fx. → [`resources/expressions.md`](resources/expressions.md)
7. **Add-as-tool needs** "When an agent calls the workflow" (older labels: "…the flow") + "Respond to the agent" + publish.
8. **Adaptive Cards come from a workflow**, not a skill. → [`resources/adaptive-cards.md`](resources/adaptive-cards.md)
9. **Agent-called workflows are synchronous** — respond within the documented ~100 s action limit (120 s → HTTP 504 observed); return *pending* for human/long-running steps, don't block the caller. → [`resources/human-in-loop.md`](resources/human-in-loop.md)

## Where to look

| Task | Read |
|---|---|
| Which node does X (and what doesn't exist) | [`resources/node-reference.md`](resources/node-reference.md) |
| Route inbound messages by intent | [`resources/classify-router.md`](resources/classify-router.md) |
| Call an agent + read its structured output | [`resources/agent-nodes.md`](resources/agent-nodes.md) |
| Add an approval / retry-with-advice loop | [`resources/human-in-loop.md`](resources/human-in-loop.md) |
| Write an expression | [`resources/expressions.md`](resources/expressions.md) |
| End-to-end reference (inbound email router) | [`resources/email-router-example.md`](resources/email-router-example.md) |
| Render an Adaptive Card | [`resources/adaptive-cards.md`](resources/adaptive-cards.md), [`resources/card-schema-contract.md`](resources/card-schema-contract.md) |
| Debug a run (run API + the bundled tool) | [`resources/debugging.md`](resources/debugging.md), [`tool/README.md`](tool/README.md) |

## Persisting lessons

New node behaviour, a Classify tuning trick, an expression gotcha, or a debug-API change → update the matching
resource (and the bundled `tool/`) so the workflow patterns stay current.
