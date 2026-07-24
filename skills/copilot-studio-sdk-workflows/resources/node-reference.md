# Workflow Node Reference

The new workflow designer's **Add** panel exposes exactly these node types. If a node isn't listed, it does
not exist in this designer — reach for the mapped alternative instead.

## Available nodes

| Node | What it does | Notes |
|---|---|---|
| **Connector** | Triggers and actions from 1400+ connectors. | The trigger (e.g. Outlook `When a new email arrives (V3)` / `…in a shared mailbox (V2)`) and side-effect actions (`Reply to email V3`, Teams `Post adaptive card`). Runs as the **workflow author's** connection (the green-dot identity pill). |
| **Classify** | Built-in AI intent router. | Own model selector (default `GPT-4o mini`). Branches are drawn on the canvas — no Switch needed. → [`classify-router.md`](classify-router.md) |
| **Agent** | Invoke an agent with a concise task. | *Agent* dropdown + *Message to agent* only. The agent loads its **Dataverse-stored skills** on demand — don't inline the instruction body. → [`agent-nodes.md`](agent-nodes.md) |
| **M365 Copilot** | Call M365 Copilot directly. | For Graph context, summaries, or M365 actions inside a deterministic flow. |
| **Human review** | Hand off to a person. | Approval / escalation gate. |
| **Function** | Lightweight string/array transforms. | Use for things like filtering PDF attachments from a list. |
| **Variable** | Store a value. | **Replaces Compose** — there is no Compose node. Give it a name + type (String/Boolean/Array/…). |
| **If/Else** | Two-way branch. | **Replaces the classic Condition** node. |
| **Loop** | Iterate over a collection or until a condition. | Use for per-item processing or the Do-Until human-in-the-loop retry. |
| **Note** | Canvas annotation for reviewers. | No runtime effect. |

### Working with nodes (verified designer behaviour)

- **Rename** a Connector or Function node from the node-panel header control labelled **Click to rename**.
- A node's **Code view is read-only** — use it to inspect/copy the compiled action, not to edit the graph.
- **M365 Copilot node, when its connection is missing:** the visual action selector can render blank or report
  **No actions available**, and the **Message** and **Advanced → Agent** fields stay hidden until you create a
  new M365 Copilot connection. Don't assume those fields from a disconnected node — connect first.

## Does NOT exist — and the replacement

| You want… | It's not here — use instead |
|---|---|
| **Switch** | **Classify** node's on-canvas category branches (one branch per category + auto **Default**). For non-AI multi-way branching, chain **If/Else** nodes. |
| **Compose** | **Variable** (simplest) or **Function**. |
| **Condition** | **If/Else**. |
| **Topics** | Not a workflow concept — use a **Skill** or **Connected agent** on the agent. |
| **Adaptive Card** node | The Teams connector action **Post adaptive card in a chat or channel** (or **…and wait for a response**). → [Adaptive Cards](adaptive-cards.md) |
| **Apply to each** as a distinct node | **Loop**. |

## Trigger inputs you commonly read

For an Outlook email trigger, the payload exposes (via `triggerOutputs()?['body/...']`):

| Field | Path |
|---|---|
| From address | `body/from` |
| Subject | `body/subject` |
| Plain-text body | `body/bodyPreview` (prefer this — avoids a separate HTML-to-text step) |
| Full HTML body | `body/body` |
| Attachments | `body/attachments` |
| Message id (for reply/deeplink) | `body/id` |
| Importance | `body/importance` |
| Has attachments | `body/hasAttachments` |

Set **Include attachments = Yes** on the trigger when a downstream branch needs the files, and **Split on**
`@triggerOutputs()?['body/value']` for one run per email.
