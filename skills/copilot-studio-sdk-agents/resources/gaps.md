# New Copilot Studio Designer — Known Gaps & Quirks

Gaps and authoring quirks in the new designer vs the classic experience, each with the current workaround.
Update this file when a gap is fixed or a new one is found.

## Authoring quirks that bite immediately

| Quirk | Impact / workaround |
|---|---|
| **No autosave** | Press **Save** (top-right) after every change — instructions, skills, tools, knowledge. |
| **No YAML code view** | Only a **Download agent.yaml** button; **no upload-back**. You cannot round-trip edits through YAML. To script edits, write directly to the Dataverse row (see [deploy.md](deploy.md)). |
| **Test transcripts not retained** | Debug/Test session transcripts vanish after the Test tab is closed. Capture what you need before closing. To inspect a real run, use [workflow-debug-visualizer](../../copilot-studio-sdk-workflows/resources/debugging.md). |
| **Legacy flow Overview crashes** | Selecting the Overview tab of a legacy flow can drop you into the new workflow designer. |

## Missing constructs (vs classic)

| Area | What's missing | Workaround |
|---|---|---|
| **Topics** | No create/manage topics. | Reusable guidance → **Skill**; deterministic path → **Workflow**; specialist → **Connected agent**. |
| **Variables** | No agent-level variables. | Keep state in **Workflows** (Workflow Expression Language) or a Dataverse row. |
| **Power Fx** | Not available in agent instructions or as workflow inputs. | Use Workflow Expression Language inside workflows. |
| **Instructions `/`-mentions** | No `/`-mentioning of tools/topics/variables. | Describe tools by name in prose; the orchestrator routes from natural language. |
| **Child agents** | Only **connected agents** supported. | Child agent → **Skill** (prompt-only) or **Connected agent** (owns tools/knowledge). |
| **Dataverse knowledge** | Can't add Dataverse as a **Knowledge** source. | Read Dataverse via the **Dataverse MCP server** tools ([business-skills.md](business-skills.md)). |
| **M365 Copilot (Graph) connector knowledge** | Not addable under Knowledge. | Raised with product; use a workflow **M365 Copilot node** for Graph context. |
| **AI Builder Prompts as tools** | Not a direct tool, and **not** a node in the new Workflow designer. | Prefer replacing with a **Skill**; if genuinely needed (multi-modal, fine-tuned), wrap in a **classic Agent Flow** and add from Tools → Workflows. |
| **Computer Use (CUA) as a tool** | Not a direct tool. | Wrap in an Agent Flow / CUA-capable workflow. |
| **File inputs to Flows** | File inputs to a called Flow can fail (the agent tries to write Python and gives up). | Pass identifiers (message/attachment IDs) and fetch bytes inside the flow/skill instead. |

## The Adaptive Card gap (#18 — verified 2026-06-09)

A `SKILL.md` **cannot render an Adaptive Card**. Even with a strict contract emitting valid Adaptive Card
JSON, Preview shows the raw JSON as a code block — skill output is treated as **text only**.

**Workaround:** render cards from a **Workflow** using the Microsoft Teams connector's *"Post adaptive card
in a chat or channel"* action (or *"Post adaptive card and wait for a response"* for interactive cards); the
agent calls the workflow as a tool. Equivalent in a **classic Agent Flow** for non-Teams targets.
→ [Adaptive Cards](../../copilot-studio-sdk-workflows/resources/adaptive-cards.md)

## Debugging gap (#13)

There is **no built-in activity map** showing which tools / connected agents were called with which
parameters — only the reasoning is visible in the Test tab with JSON in/out. Fill this gap with
[workflow-debug-visualizer](../../copilot-studio-sdk-workflows/resources/debugging.md), which
downloads the run's full action graph plus every AI-agent step's thought/tool-call timeline.

## Fixed / resolved

| Gap | Resolution |
|---|---|
| No link to Solutions in the new nav | A **Solutions** link now appears in the `…` menu next to your user name (bottom-left). |
