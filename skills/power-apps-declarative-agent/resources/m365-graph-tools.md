# M365 / Graph tools — taking the agent beyond Dataverse

> **Reference for:** The [`power-apps-declarative-agent`](../SKILL.md) skill.
>
> **What this covers:** Wiring **non-Dataverse** Microsoft 365 capabilities into the declarative
> agent — sending a report email (**Outlook Mail**), resolving a person (**User Profile / People**),
> and organizational-knowledge tools (**Work IQ**) — plus the **"act, then report"** orchestration
> pattern where the agent runs a Dataverse skill and then delivers the outcome through M365.
>
> **Where this fits:** The rest of this skill authors **Dataverse-grounded** tools (prompt +
> knowledge source + widget) and their HITL writes. Those cover "read Dataverse, shape JSON, let the
> user confirm a write." This file covers the pieces that live **outside** Dataverse — the M365 side
> of an agent like a vendor-assignment assistant that assigns work *and emails a status report*.

## Two families of tool, one agent

| Family | Examples | Grounded on | Authored where |
|---|---|---|---|
| **Dataverse tools** (this skill's core) | custom prompt tools, built-in CRUD (`view_record`/`edit_record`/`_save_record`) | Dataverse tables (KS pills) | Power Apps Custom MCP App → `msdyn_aiconfigurations` (see [`phase-1-prompt.md`](phase-1-prompt.md)) |
| **M365 / Graph tools** (this file) | Outlook Mail, User Profile / People, Work IQ, Teams messages | Microsoft Graph / M365 substrate | The **declarative agent** surface (agent instructions + enabled capabilities), NOT the MCP App |

The declarative agent orchestrates **both**: it discovers each tool by `fullname` + description and
decides when to call it. A Dataverse tool returns data or performs a HITL write; an M365 tool sends
mail, looks up a person, or reads org knowledge. The agent's **instructions** are what stitch a
Dataverse result into an M365 action.

## Enabling M365 capabilities on the agent

M365 capabilities are declared on the **agent**, not on a Custom MCP App tool. In the agent
manifest (`declarativeAgent.json`, edited per [`phase-4-publish.md`](phase-4-publish.md)):

- `capabilities[]` turns on built-in M365 abilities the agent may use (mail, people, org knowledge,
  web/graphic where applicable). Only enable what the scenario needs — extra capabilities widen the
  agent's behaviour and can cause it to answer instead of calling your tool (see the GraphicArt note
  in [`phase-4-publish.md`](phase-4-publish.md)).
- For actions that need a connector (e.g. a specific mail or Teams action), those are added on the
  M365 / Copilot agent surface, not by hand-editing the manifest.

> The exact manifest schema for `capabilities`/`actions` evolves — confirm current field names and
> allowed values against Microsoft Learn (`microsoft_docs_search` for "declarative agent manifest
> capabilities") before authoring, rather than guessing.

**Common M365 tools for these agents:**

| Tool | Use it for | Notes |
|---|---|---|
| **Outlook Mail** | Compose + send the status/report email after a skill runs | The agent composes the body from the skill result; confirm the recipient first (below) |
| **User Profile / People** | Resolve "the project manager" / "the requester" to a real mailbox | Never let the agent invent an address — resolve, then read back the resolved name/address |
| **Work IQ** | Ground answers in organizational activity/knowledge | Read-only context; pair with Dataverse grounding, don't duplicate it |
| **Teams message** | Post a notification to a channel/chat instead of (or as well as) email | Same confirm-recipient discipline as mail |

## The "act, then report" orchestration pattern

This is the flow a vendor-assignment / triage assistant uses: run a Dataverse skill that **writes**,
then deliver the outcome through M365.

```text
User: "Assign vendors to the open issues on Fabricam Tower and email me a summary."
  │
  ├─ (1) Dataverse tool: read active, unassigned issues for the project
  ├─ (2) Dataverse tool / skill: classify each issue, pick the best-rated vendor,
  │        set the servicing vendor, record a project note   ── the WRITE
  ├─ (3) User Profile: resolve the recipient ("me" / named PM) → mailbox
  └─ (4) Outlook Mail: compose the report from step 2's result → send
```

The agent's **instructions** must spell out this sequence explicitly — the agent only sees each
tool's description, so tell it: *when* to run the assignment skill, that it MUST resolve the
recipient before mailing, and that the mail body comes from the skill result (not re-fetched).

### Autonomous vs human-in-the-loop (HITL)

There are two ways to do the write in step (2), and they are a deliberate design choice:

| Mode | How the write happens | Use when |
|---|---|---|
| **HITL** (default, safest) | The widget shows the proposed assignment; the user confirms each one via `edit_record` → `_save_record` (see [`phase-3-widget.md`](phase-3-widget.md)) | Individual, reversible-but-sensitive writes; the user wants to see/adjust before saving |
| **Autonomous** | The agent runs the skill and writes without per-record confirmation, then reports what it did | Bulk "assign all open issues" flows where per-record confirmation is impractical and the logic is trusted |

**Guardrails for autonomous writes:**

- Gate the whole batch behind **one** explicit user confirmation ("Assign all 8 and email the
  report?") rather than silently acting — mirror the confirm-before-destructive rule in
  [`SKILL.md`](../SKILL.md) (rule 18).
- Do the actual write through a **governed Custom API plugin** where possible (atomic, validated
  server-side) rather than a chain of raw client writes — see
  [`../../dataverse-solution-web-api/resources/logic-custom-api-plugins.md`](../../dataverse-solution-web-api/resources/logic-custom-api-plugins.md).
- Always **report back** exactly what changed (which issue → which vendor) so the user can audit and
  undo. The email IS the audit trail.
- Never let the model **invent** a recipient, a vendor GUID, or a record id — resolve every id from a
  tool result first (LLMs hallucinate GUIDs; see [`SKILL.md`](../SKILL.md) rule 6).

## Testing & verification

- **Recipient resolution:** run the flow with an ambiguous name and confirm the agent resolves to the
  right mailbox (and asks when ambiguous) — it must not fabricate an address.
- **Mail actually sent:** verify in the recipient's mailbox / Sent Items, not just the agent's "I've
  sent it" prose. The agent claiming success is not proof.
- **Writes landed:** verify the Dataverse side directly (`mcp_microsoft_dat_read_query`) as in
  [`phase-7-verify.md`](phase-7-verify.md) — a report email can be composed from stale/hallucinated
  data even when nothing was written.

## Gotchas

- **M365 tool traffic is server-side** — like MCP traffic it won't appear in the browser network
  trace. Verify via the delivered artefact (the email, the Dataverse row), not the network tab.
- **Capability creep changes behaviour** — enabling extra agent capabilities can make the agent
  respond conversationally (or draw) instead of calling your tool. Enable the minimum set.
- **Mail/People availability is tenant- and license-dependent** — confirm the capability is available
  in the target tenant before designing around it; degrade gracefully (e.g. show the report in a
  widget) if mail isn't available.
