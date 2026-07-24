# End-to-End Example — Inbound Email Router

A complete, working workflow that triages every email in a shared mailbox, classifies intent, routes to the
right agent (same agent, different Dataverse-stored skills), and replies. Use it as a template.

## Architecture

```mermaid
flowchart TB
    Start([Connector trigger<br>When a new email arrives V3])
    Filter{If/Else<br>auto-reply or noise?}
    PlainBody[Variable<br>Classify Input · String]
    Classify[Classify node<br>2 categories + Default]
    GenAgent[Agent node<br>skill: General Hiring Inquiry]
    IntakeAgent[Agent node<br>skill: Application Intake]
    Default[Function node<br>fallback HTML]
    Reply[Connector<br>Reply to email V3]

    Start --> Filter
    Filter -->|Yes – noise| EndA([end])
    Filter -->|No| PlainBody --> Classify
    Classify -->|GeneralHiringInquiry| GenAgent --> Reply
    Classify -->|ApplicationSubmission| IntakeAgent --> Reply
    Classify -->|Default · Other| Default --> Reply
    Reply --> EndB([end])
```

## Node-by-node

| # | Node | Key config |
|---|---|---|
| 1 | **Connector trigger** — Office 365 Outlook `When a new email arrives (V3)` (or `…in a shared mailbox (V2)`) | Folder `Inbox`; **Include attachments = Yes**; **Split on** `@triggerOutputs()?['body/value']`; leave subject filter wide/blank and let Classify decide. Runs as the author's connection. |
| 2 | **If/Else** — noise filter | If expression = the `@or(...)` noise check ([`expressions.md`](expressions.md)); true → no-op End; false → continue. |
| 3 | **Variable** — `Classify Input` (String) | The focused `concat(...)` of subject + capped body ([`classify-router.md`](classify-router.md)). |
| 4 | **Classify** | 2 categories (`GeneralHiringInquiry`, `ApplicationSubmission`) + auto **Default**; model `GPT-4o mini`; ~15 global examples; test each before wiring. |
| 5A | **Agent** on the `GeneralHiringInquiry` pill | Target = Hiring Agent (must have the **general-hiring-inquiry skill**, handbook/company knowledge, and Dataverse MCP attached). *Message to agent* = a concise task + inputs; the agent loads the skill from Dataverse. |
| 5B | **Agent** on the `ApplicationSubmission` pill | Same agent (**application-intake skill** also attached). *Message to agent* = a concise task; pass `ResumeIds`/sender/cover-letter via expressions. |
| 5C | **Function** on the `Other` pill | Build a neutral fallback HTML acknowledgement. |
| 6 | **Set variable** ×4 after each Agent | Bind `structuredOutput/{escalateToRecruiter,summary,replySubject,replyHtml}`. |
| 7 | **Connector** — `Reply to email (V3)` | To the sender, using `ReplySubject` / `ReplyHtml`, keyed on `body/id`. |

## Variations

- **Human-in-the-loop:** wrap nodes 4–6 in a Do-Until `AgentLoop` with a Human review branch that fills
  `HiringManagerAdvice` and re-runs. → [`human-in-loop.md`](human-in-loop.md)
- **Card reply instead of HTML:** swap node 7 for a Teams *Post adaptive card* action. →
  [Adaptive Cards](adaptive-cards.md)
- **Attach to the agent:** after publishing, add this workflow to the Hiring Agent under Tools → Workflows so
  the agent can also run it on demand (not just on email arrival).

## Why one agent, two skills

The same Hiring Agent is invoked from both branches. Both the `general-hiring-inquiry` and `application-intake`
skills are attached to it (stored in Dataverse); each Agent node sends a **different concise task** so the
agent's orchestrator loads the right skill from its `description`. The agent's wired tools/knowledge
(Dataverse MCP, handbook) serve both — no instruction body is pasted into the node. → [`agent-nodes.md`](agent-nodes.md)
