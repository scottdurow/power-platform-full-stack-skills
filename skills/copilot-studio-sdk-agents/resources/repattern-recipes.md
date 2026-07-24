# Re-pattern Recipes — Porting a Classic Design to the New Designer

Use this as a checklist when translating a classic Copilot Studio (or Agent Academy) design into the new
mental model. **Don't translate 1:1** — the constructs re-home, they don't map one-to-one.

## Master lookup

| If the classic design uses… | …build it in the new designer as |
|---|---|
| A custom **topic** with trigger phrases + a deterministic node graph | A **Workflow** (triggered manually / by the agent), exposed back as a tool. The agent decides *when* to call it from its natural-language description. |
| A custom **topic** that's really just reusable narrative guidance (persona, rules, a task recipe) | A **Skill** (markdown). No tools/knowledge of its own; returns text. |
| A **child agent** organizing a subset of tools/knowledge under the parent | A **Connected agent** if it owns tools/knowledge/independent ALM; otherwise a **Skill**. |
| A **connected agent** | A **Connected agent** (unchanged) — publish it before the parent can call it. |
| **Event trigger** (SharePoint item created, email arrived, recurrence, Dataverse row created) | A **Workflow** with a **connector trigger** or **recurrence trigger** that then calls the agent via an **Agent node**. |
| An **Agent Flow** the agent called | Keep it — it appears under Tools → Workflows unchanged. Or rebuild as a new Workflow for tighter integration. |
| An **AI Builder Prompt** used as a tool | First ask: can a **Skill** (role + inputs + output contract) replace it? If yes, do that. If it's multi-modal / fine-tuned / must emit a card, wrap the prompt in a **classic Agent Flow**. |
| A node that returns an **Adaptive Card** | A **Workflow** using the Teams *Post adaptive card* action (skills can't render cards). → [Adaptive Cards](../../copilot-studio-sdk-workflows/resources/adaptive-cards.md) |
| **Topic/Global variables** & **Power Fx** logic | Move state + expressions **into a Workflow** (Workflow Expression Language). Pass values across the agent↔workflow boundary as parameters, or persist in Dataverse. |
| Reading/writing **Dataverse** from the agent | **Dataverse MCP server** tools (`read_query`/`create_record`/`update_record`) — not OData, not a Knowledge source. → [business-skills.md](business-skills.md) |
| **Dataverse as Knowledge** (grounding) | Not available as knowledge today — query it via the MCP tools inside a skill/workflow and feed results to the model. |

## Worked example: the Hiring Agent (Agent Academy Operative track)

Classic design: a Hiring Agent with topics for "answer a hiring question" and "process an application",
an event-triggered Power Automate flow reading the shared mailbox, an AI Builder prompt for resume
extraction, and adaptive-card replies.

New-designer rebuild:

1. **Inbound mailbox automation → Workflow.** A workflow with an *Office 365 Outlook* connector trigger
   (`When a new email arrives`), a **Classify** node routing General-Inquiry vs Application-Submission, and
   an **Agent node** per branch. → [copilot-studio-sdk-workflows](../../copilot-studio-sdk-workflows/SKILL.md)
2. **"Answer a hiring question" topic → Skill** (`general-hiring-inquiry`) with the persona, rules, reply
   templates, and a structured-output contract. → [agent-skills.md](agent-skills.md)
3. **"Process an application" topic → Skill** (`application-intake`) that reads resume rows via the Dataverse
   MCP tools, dedupes candidates, and creates applications idempotently. → [business-skills.md](business-skills.md)
4. **Resume-extraction Prompt → folded into the skill.** The skill describes the extraction directly; no
   separate AI Builder prompt needed (it returns text, and identity extraction is deterministic prose).
5. **Adaptive-card reply → Workflow + Teams card** (or plain HTML email reply from the workflow's Outlook
   node). The `show-job-posting-card` skill is kept only as a reference contract. → [Adaptive Cards](../../copilot-studio-sdk-workflows/resources/adaptive-cards.md)
6. **Human-in-the-loop escalation → Do-Until loop in the workflow** that re-invokes the agent with a
   `HiringManagerInstructions` recovery channel. → [copilot-studio-sdk-workflows](../../copilot-studio-sdk-workflows/resources/human-in-loop.md)

Key inversion to internalize: in classic, an Agent Flow *belonged to* its agent. In the new model, the
**workflow is the outer orchestrator** — it triggers on the email and *calls* the agent (via Agent nodes),
while the agent can *also* add the workflow as a tool. The relationship is peer-to-peer, not owner-owned.

## Sanity checks before you build

- [ ] Did you avoid recreating Topics? (There are none — use skill/workflow/connected-agent.)
- [ ] Is every piece of state/expression inside a **workflow**, not the agent?
- [ ] Does any skill try to own tools/knowledge or return a card? (It can't — re-home it.)
- [ ] Are connected agents **published**?
- [ ] Did you press **Save**?
