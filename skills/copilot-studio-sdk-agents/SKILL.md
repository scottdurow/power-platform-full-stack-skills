---
name: copilot-studio-sdk-agents
description: >-
  Code-first (SDK-first) authoring of AGENTS and their SKILLS in the new Copilot Studio experience,
  source-controlled via the Power Platform CLI (pac copilot init/clone/pull/push/pack/publish) writing the
  Dataverse bot and botcomponent tables. Covers the agent building blocks (Model, Instructions, Knowledge,
  Tools, Skills, Connected agents, Memory, Microsoft IQ) and the Enhanced Task Completion orchestrator;
  authoring AGENT SKILLS (SKILL.md + ZIP, routing, code interpreter, trust boundaries, output contract);
  and publishing BUSINESS SKILLS to the Dataverse catalog via the Dataverse MCP. USE WHEN creating/deploying
  an agent, choosing model/knowledge/tools/connected-agents/memory, authoring an agent or business skill,
  enabling code interpreter, deciding skill vs workflow vs connected-agent, or translating a classic design.
  DO NOT USE FOR building workflows (use copilot-studio-sdk-workflows) or live portal automation, testing,
  publishing, or monitoring (use copilot-studio-browser).
user-invocable: true
---

# Authoring Copilot Studio Agents (New Experience)

The new agent experience is AI-first and flat: the classic 9 tabs collapse to **Build, Preview, Evaluate,
Monitor**, and the orchestration model is **Enhanced Task Completion** — the agent reasons through a task,
picks tools, delegates to connected agents, and recovers from failures instead of following fixed Topic
paths. Author it **SDK-first** and drop to the portal only for what the CLI/Web API can't do.

> **Scope.** This skill covers **code-first authoring of the agent and its skills** — the agent itself, its
> **agent skills** ([resources/agent-skills.md](resources/agent-skills.md)), and **business skills** published
> to the Dataverse catalog ([resources/business-skills.md](resources/business-skills.md)). Build **workflows**
> with [copilot-studio-sdk-workflows](../copilot-studio-sdk-workflows/SKILL.md). For live **portal** work —
> testing, publishing, monitoring, evaluation — use `copilot-studio-browser`. **Two kinds of "skill":** an
> **agent skill** is attached to one agent and invoked by its `description`; a **business skill** lives in the
> shared Dataverse catalog and is discovered at runtime via the Dataverse MCP.

## Author SDK-first (pac copilot), browser only for gaps

The **Power Platform CLI** is the primary authoring surface — agents live as workspace files in source
control and deploy repeatably:

| Step | Command |
|---|---|
| New agent workspace from a template | `pac copilot init --name "<n>" --publisher-prefix <pp> [--instructions "…"] [--template default\|minimal]` |
| Clone an existing agent locally | `pac copilot clone` |
| Pull remote changes / push local changes | `pac copilot pull` / `pac copilot push` |
| Package into a solution zip (ALM) | `pac copilot pack` |
| Publish | `pac copilot publish` |
| List / poll status | `pac copilot list` / `pac copilot status` |

- Under the hood an agent is the Dataverse **`bot`** row; its parts (topics, **skills**, knowledge sources,
  settings) are **`botcomponent`** rows (`componenttype` includes `1=Skill`, `13=Skill (V2)`,
  `16=Knowledge Source`). Authoring needs the **Environment Maker** role (User CRUD on `bot`/`botcomponent`).
- The **portal** (copilotstudio.microsoft.com) is the fallback for first-time interactive wiring, connection
  auth, and anything not exposed to the CLI/Web API. **No autosave — press Save.**
- To *call* a published agent from code, use the **Agent Framework** `agent-framework-copilotstudio` package
  (not for authoring). → [`resources/pac-and-webapi.md`](resources/pac-and-webapi.md)

## The agent building blocks (new experience)

| Block | Notes |
|---|---|
| **Model** | First-class; default **Claude Sonnet 4.6**. `pac copilot` / portal. |
| **Instructions** | Markdown only (up to 8,000 chars). **No `/`-mentions, no Power Fx, no variables.** |
| **Knowledge** | SharePoint, OneDrive, public web, uploaded files. **Dataverse & M365-Copilot-connector knowledge are gaps** — read Dataverse via the MCP tools instead. |
| **Tools** | Connectors, MCP servers, **Workflows** (incl. legacy Agent Flows). Prompts/CUA aren't direct tools. |
| **Skills** | Reusable Markdown capabilities added to the agent. → [agent skills](resources/agent-skills.md) |
| **Connected agents** | The only multi-agent construct (child agents are gone). Publish before calling. |
| **Memory** | First-class toggle — persistent per-user context across turns. |
| **Microsoft IQ** | Brings work context (mail, calendar, files, Teams, people) into answers. |

## The decision that matters most: skill vs workflow vs connected agent

```
Deterministic sequence of steps (email, approval, branch, loop)?
   └─ YES → WORKFLOW                                   → copilot-studio-sdk-workflows
   └─ NO  → Reusable instructions the orchestrator loads on demand, no own tools/knowledge?
             └─ YES → SKILL on the agent               → resources/agent-skills.md
             └─ Reusable across the org, discovered via Dataverse MCP? → BUSINESS SKILL
                                                        → resources/business-skills.md
             └─ Needs its own tools/knowledge/ALM?     → CONNECTED AGENT
```

## Critical rules — punch-list

1. **Author with `pac copilot`** (`init`/`clone`/`pull`/`push`/`pack`/`publish`); browser only for gaps. → [`resources/pac-and-webapi.md`](resources/pac-and-webapi.md)
2. **No autosave** in the portal; **no Topics / agent-level variables / Power Fx** — that logic lives in workflows. → [`resources/gaps.md`](resources/gaps.md)
3. **Model is first-class** (default Claude Sonnet 4.6); Memory and Microsoft IQ are first-class toggles. → [`resources/taxonomy.md`](resources/taxonomy.md)
4. **Connected agents are the only multi-agent construct** — publish before they're callable.
5. **Dataverse isn't a knowledge source today** — read it via the MCP tools from a skill/workflow. → [business skills](resources/business-skills.md)
6. **Porting a classic design?** Use the recipes, don't translate 1:1. → [`resources/repattern-recipes.md`](resources/repattern-recipes.md)

## Where to look

| Your question | Read |
|---|---|
| `pac copilot` commands + Dataverse `bot`/`botcomponent` Web API | [`resources/pac-and-webapi.md`](resources/pac-and-webapi.md) |
| Full classic↔new mapping (blocks, nodes, triggers, tools, variables) | [`resources/taxonomy.md`](resources/taxonomy.md) |
| What's missing/quirky vs classic + workarounds | [`resources/gaps.md`](resources/gaps.md) |
| "I have a classic agent/topic/child-agent — how do I rebuild it?" | [`resources/repattern-recipes.md`](resources/repattern-recipes.md) |
| Author an **agent skill** (SKILL.md + package, description routing) | [`resources/agent-skills.md`](resources/agent-skills.md) |
| Skill structure + `description` + YAML/frontmatter rules | [`resources/skill-contract.md`](resources/skill-contract.md) |
| Python in a skill (code interpreter sandbox) | [`resources/code-interpreter.md`](resources/code-interpreter.md) |
| Prompt-injection trust boundaries | [`resources/trust-boundaries.md`](resources/trust-boundaries.md) |
| Deterministic JSON output + reply templates + idempotency | [`resources/output-contract.md`](resources/output-contract.md) |
| Publish a **business skill** to the Dataverse catalog | [`resources/business-skills.md`](resources/business-skills.md) |
| Deploy a business skill (Web API `skill` table) | [`resources/deploy.md`](resources/deploy.md) |
| Read/write Dataverse via the MCP wire-format | [`resources/dataverse-mcp-wire-format.md`](resources/dataverse-mcp-wire-format.md) |
| Build a workflow (and call the agent from it) | [copilot-studio-sdk-workflows](../copilot-studio-sdk-workflows/SKILL.md) |

## Persisting lessons

New `pac copilot` behaviour, a Web API quirk, or a re-homed concept → update the matching resource so this
skill stays the single source of truth for authoring agents.
