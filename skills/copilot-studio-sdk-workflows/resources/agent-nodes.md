# Agent Nodes — Calling an Agent From a Workflow

An **Agent node** lets a deterministic workflow hand an open-ended task to an agent, then read a structured
result back. A workflow can have **many Agent nodes** — different agents, in sequence or in parallel — which
makes the workflow itself a multi-agent orchestrator sitting *outside* any single agent.

## Prefer Dataverse-stored skills over inlining

An Agent node embedded in a workflow exposes only:

- an **Agent** dropdown (pick the target agent), and
- a single **Message to agent** textbox.

**Do not paste the full task body into *Message to agent*.** Keep the instructions in a **skill stored in
Dataverse**, attach that skill to the target agent, and put only a **concise task + the inputs** in *Message
to agent*. When the node runs, the target agent's orchestrator selects and loads its attached skill on demand
from the skill's `description` — exactly as it would in a normal chat turn.

Why this beats inlining the instruction body:

- **Single source of truth** — the body lives once in Dataverse (`skill.body`); there's no inline copy to
  drift out of sync with the `.skill.md`.
- **Update once, everywhere** — edit the `.skill.md` and push it to Dataverse; every Agent node that targets
  the agent picks up the change with no workflow edits. → [deploy.md](../../copilot-studio-sdk-agents/resources/deploy.md)
- **Smaller, readable workflows** — the Agent node message stays a short task + data, not a wall of prose.
- **Routing still works** — a crisp skill `description` (Use when / Do NOT use for) is what makes the agent
  choose the right skill. → [agent-skills.md](../../copilot-studio-sdk-agents/resources/agent-skills.md)

> The Agent node uses the target agent's wired **tools, knowledge, AND skills**. Attach everything the task
> needs to the agent itself (Dataverse MCP server, SharePoint knowledge, the relevant skill), then point the
> Agent node at that agent.

> **Legacy note.** Early builds of the workflow designer could not reference an attached skill, which forced
> the whole instruction body to be pasted into *Message to agent*. Use Dataverse-stored skills now; only fall
> back to pasting a rendered skill body inline if a specific target agent genuinely can't carry the skill.

## What the Agent node message should contain

A concise task line plus the inputs — **not** the algorithm (that lives in the attached Dataverse skill).
Interpolate trigger/variable data with Workflow Expression Language:

```text
Process this job application, then return your structured output.
HiringManagerInstructions: @{variables('HiringManagerAdvice')}
Sender: @{triggerOutputs()?['body/from']}
CoverLetter: @{triggerOutputs()?['body/bodyPreview']}
ResumeIds: @{variables('ResumeIds')}
```

Prefer passing **identifiers** (message id, attachment id, Dataverse row GUIDs) and letting the agent's tools
fetch bytes — file inputs passed directly can fail. → [gaps.md](../../copilot-studio-sdk-agents/resources/gaps.md)

## Reading the structured output

If the skill returns a structured output (recommended), bind each field from the node's body:

```text
@{body('<AgentNodeName>')?['structuredOutput/escalateToRecruiter']}
@{body('<AgentNodeName>')?['structuredOutput/summary']}
@{body('<AgentNodeName>')?['structuredOutput/replySubject']}
@{body('<AgentNodeName>')?['structuredOutput/replyHtml']}
```

Copy each into a **Variable** (Set variable) right after the Agent node so downstream branches (reply,
escalation) read stable values. Design the skill's output as a fixed JSON shape so these bindings never
break. → [output-contract.md](../../copilot-studio-sdk-agents/resources/output-contract.md)

## Human Approvals (HITL) on the Agent node

Toggle **Human Approvals** on the Agent node to give the agent a human-in-the-loop capability. Unlike the
standalone Human review node (a fixed form), this lets the **agent dynamically generate the fields a person
must answer** — it decides what it's missing, pauses the run, collects the answers, and resumes in the same
run.

- **The agent's instructions must state exactly *when* to invoke the HITL tool and *what* to ask** — otherwise
  it over-asks (interrupts needlessly) or under-asks (proceeds on a guess). Put precise triggers in the
  attached skill. → [skill-contract.md](../../copilot-studio-sdk-agents/resources/skill-contract.md)
- The human's answers return to the agent as **trusted** input (same boundary as the envelope, not untrusted
  content). → [trust-boundaries.md](../../copilot-studio-sdk-agents/resources/trust-boundaries.md)
- Prefer this over a Do-Until loop when the person only needs to **supply data or approve** mid-task; use the
  loop when recovery must be workflow-orchestrated. → [`human-in-loop.md`](human-in-loop.md)

## Sequence vs parallel

- **Sequence (chain):** Agent A node → use its output to build Agent B's message → Agent B node. Good for
  "extract, then act on the extraction".
- **Parallel (fan-out):** branch to multiple Agent nodes and join their outputs. Good for independent
  sub-tasks (e.g. classify + enrich simultaneously).

## Debugging an Agent node

The workflow Test tab shows reasoning but not a full tool-call map. To see exactly which tools the agent
called with which parameters (and each thought), download the run's agent timeline. →
[debugging](debugging.md)
