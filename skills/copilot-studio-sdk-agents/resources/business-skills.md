# Authoring Copilot Studio Business Skills (Dataverse Catalog)

A **business skill** is reusable process knowledge stored in the **Dataverse business skills catalog** and
**discovered at runtime by the Dataverse MCP server**. Unlike an agent skill (attached to one agent), a
business skill is authored once in an environment and any agent connected to the Dataverse MCP can **search**,
**describe**, and follow it. This is how you ground agents in your organization's processes.

> Prerequisite: the environment must be **enabled and configured for the Dataverse MCP server**. The MCP
> server URL is `https://<org>.crm.dynamics.com/api/mcp`.

## What a business skill is

- **Name** (auto-generated with the solution prefix), **Description** (what it does + when — include trigger
  phrases), **Instructions** (Markdown, step-by-step), **Resources** (attached files).
- **Resources limit:** ≤ 20 MB per file; with a Copilot Studio agent **only text-based files** are used and
  only the **first 20 KB** is read.
- Stored in the Dataverse **`skill`** table; **solution-aware** for ALM.

## Author + deploy SDK-first (browser only for gaps)

| Path | How | Use when |
|---|---|---|
| **Dataverse MCP `upsert_skill`** | Ask an MCP-connected agent (Copilot Studio, VS Code, Claude) to create/update a skill; it writes to the connected environment. | Conversational authoring / automation. |
| **Web API (`skill` table)** | PATCH the `body` (and name/description) on the `skill` row. The repo's `push-skill.ps1` pattern. | Scripted/repeatable deploys from source files. → [`deploy.md`](deploy.md) |
| **Upload** | Upload a `Skill.md` (Markdown) or `.zip` (≤ 30 MB) in **Power Apps → Business skills**. | One-off import of an existing skill. |
| **Power Apps portal** | make.powerapps.com → **More → Business skills → New**. **Press Save.** | First-time interactive authoring / the gap-filler. |

MCP tools for skill management: **`upsert_skill`** (create/update), **`delete_skill`**, **`search`** (finds
table schemas, business skills, and apps by keyword), **`describe`** (details from a search hit).

## Make agents discover and use them

1. Add the **Dataverse MCP server** as a tool to the agent (or connect from VS Code / another MCP client).
2. Add an agent **instruction**: *"First look for any relevant business skills using the Dataverse MCP
   server, and follow the process instructions accordingly."*
3. Users can nudge discovery with *"Using business skills, …"* before a request.
4. Attach any other tools/connectors the skill's steps require — the skill describes the process, the agent
   still needs the tools to execute it.

## Write a good business skill

Structure the instructions so discovery and execution are reliable (this is the same authoring craft as agent
skills — reuse those resources):

- **Description** = what it does + when + **specific trigger phrases** ("Use when the user asks about order
  status or mentions shipment tracking").
- **Step-by-step** numbered process; say how to validate before moving on.
- **Examples**, **Troubleshooting** (errors → causes → recovery), and **Input/output specs** (required vs
  optional, formats, success criteria, required tools).
- **Frontmatter/naming rules** (lowercase-hyphen name; quote/block-scalar values) apply to uploaded
  `Skill.md`. → [skill-contract.md](skill-contract.md)
- **Trust boundaries** and **structured output** craft carry over verbatim. → [trust-boundaries](trust-boundaries.md), [output-contract](output-contract.md)
- **Python** for deterministic computation is the same code-interpreter sandbox. → [code-interpreter.md](code-interpreter.md)
- Sample skills: `https://aka.ms/DVBusinessSkillRepo`.

## When the skill reads/writes Dataverse

Business skills routinely query and mutate Dataverse through the MCP tools (`read_query`, `create_record`,
`update_record`, `upsert_skill`). Those tools have their **own wire-format** (lookup-object form, logical
names, not OData) — get it right or every write fails. → [`dataverse-mcp-wire-format.md`](dataverse-mcp-wire-format.md)

## Governance / ALM

- **Solution-aware:** Solutions → **Add existing → Business skill** to move skills between environments.
- **Share** (Viewer / Co-owner), **Viewable by** (Individual / Organization), **Activate/Deactivate**
  (deactivated skills aren't discoverable), **Delete** (permanent).
- Deleting a skill breaks every agent that referenced it.

## Critical rules — punch-list

1. **Environment must have the Dataverse MCP server enabled** — no MCP, no discovery.
2. **Deploy via `upsert_skill` or the Web API `skill` table**; Power Apps upload/portal for gaps. → [`deploy.md`](deploy.md)
3. **Description carries trigger phrases** — it's how `search` finds the skill and the agent decides to use it.
4. **Resources are text-only, first 20 KB** with Copilot Studio agents — don't rely on large/binary files.
5. **Dataverse tool calls use the MCP wire-format**, not OData. → [`dataverse-mcp-wire-format.md`](dataverse-mcp-wire-format.md)
6. **Package into a solution** for ALM; mind Share/Visibility/Activate state.

## Where to look

| Task | Read |
|---|---|
| Push a skill body to the Dataverse `skill` table (Web API) | [`deploy.md`](deploy.md) |
| Read/write Dataverse from the skill (MCP wire-format + error decoder) | [`dataverse-mcp-wire-format.md`](dataverse-mcp-wire-format.md) |
| Skill structure, naming/YAML rules, trust boundaries, output contract, Python | [agent-skills.md](agent-skills.md) |
| Author/deploy the agent that discovers these skills | [copilot-studio-sdk-agents](../SKILL.md) |

## Persisting lessons

New MCP tool, a wire-format quirk, or a catalog governance detail → update the matching resource so the
catalog authoring guidance stays current.
