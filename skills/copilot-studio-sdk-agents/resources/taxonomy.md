# Classic ↔ New Copilot Studio — Full Taxonomy

The Rosetta Stone between the **classic** mental model (Agent → Topics → Triggers → Nodes → Variables →
Tools → Agent Flows) and the **new** designer. Distilled from the Agent Academy (Recruit + Operative)
curriculum and the GA-June-2026 rebuild.

## The classic Four Building Blocks

Every classic agent = **Knowledge, Tools, Topics, Instructions**, plus triggers, variables, Power Fx,
multi-agent constructs, settings, and ALM (solutions).

| Concept | Classic meaning |
|---|---|
| **Agent** | The published bot: own conversation surface, settings, channels, lifecycle. |
| **Instructions** | System prompt: role, persona, rules. Could `/`-mention topics/tools/variables. |
| **Knowledge** | RAG the orchestrator searches: SharePoint, OneDrive, Dataverse, public web, M365 Copilot connectors, uploaded files. |
| **Tools** | Anything the agent can *do*: connector actions, Agent Flows, Power Automate flows, AI Builder Prompts, custom/search query, skills, MCP servers, Computer Use (CUA). |
| **Topics** | Pre-authored conversation paths chosen by trigger phrases + description. System topics handle lifecycle. |
| **Conversation nodes** | The 10 canvas nodes: Send a message, Ask, Ask with adaptive card, Condition, Variable management, Topic management, Add a tool, Generative answers, HTTP request, Send an event. |
| **Variables** | Typed values, three scopes: Topic, Global, System (`User.DisplayName`, `System.Activity.Attachments`). |
| **Power Fx** | Excel-like formulas in nodes and tool inputs. |
| **Event triggers** | Autonomy via auto-generated Power Automate flows (SharePoint item created, email received, recurrence…). |
| **Agent Flows** | Deterministic workflows authored *inside* Copilot Studio, using Workflow Expression Language + 1400+ connectors. |
| **Child agents** | Specialists that live inside the parent, sharing its topics/tools/knowledge. Single ALM. |
| **Connected agents** | Fully independent agents, own lifecycle; parent calls them like a tool. |
| **Solution** | Dataverse ALM container packaging the agent + dependencies. |

## The new model

The new designer collapses the four-block model into a flatter AI-first surface and moves process
automation into the **Workflow Designer**. **Enhanced Task Completion** replaces orchestration modes.
**Topics are deliberately not part of it** — dynamic planning replaces fixed paths.

| New concept | Meaning |
|---|---|
| **Agent (single page)** | 9 tabs → 4 mode tabs (**Build, Preview, Evaluate, Monitor**). Instructions, Skills, Tools, Knowledge on one canvas in Build. **Manual Save required.** |
| **Enhanced Task Completion** | The orchestration model: reason → choose tools → delegate to connected agents → recover from failure. No Topics. |
| **Model** | First-class building block. Default **Claude Sonnet 4.6** (Anthropic now standard). |
| **Microsoft IQ** | First-class block bringing work context, business data, app signals. New — no classic equivalent. |
| **Instructions** | Markdown only. **No `/`-mentions, no Power Fx, no variable references.** |
| **Skills** | Reusable markdown loaded on demand. **Cannot own knowledge or tools; returns text only.** Import a `SKILL.md`, or package a Microsoft 365 Agents SDK agent as a skill. |
| **Knowledge** | Subset: SharePoint, OneDrive, public web, uploaded files. **Missing: Dataverse, M365 Copilot connector.** |
| **Tools** | Add-a-tool picker tabs: **Featured, MCP, Connectors, Workflows**. Agent Flows + Workflows added directly. **Not direct tools:** AI Builder Prompts, CUA, classic Bot-Framework skills. |
| **Connected agents** | The only multi-agent construct. Child agents are gone. Must be published to be callable. |
| **Memory** | First-class toggle: remembers interactions/workflows/context across turns. |
| **Workflows** | Standalone, versioned, node-by-node-testable orchestrator, external to any agent. Can call one/many agents (Agent nodes) and M365 Copilot; can be added back as a tool. |
| **Test pane** | Full-page, formatted output, inline chain-of-thought + tool-call traces. (Transcripts not retained after close.) |

## Side-by-side mappings

### Top-level building blocks

| Classic | New | Notes |
|---|---|---|
| Agent | Agent | 9 tabs → 4. |
| Knowledge | Knowledge | Subset; Dataverse & M365 Copilot connector are gaps. |
| Tools | Tools (Connectors, MCP, Workflows) | Prompts/CUA not first-class — wrap in a workflow. |
| Topics | Skills + Workflows + Connected Agents | No first-class topics. |
| Instructions | Instructions | Markdown-only, no `/`-mentions, no Power Fx. |

### Multi-agent

| Classic | New |
|---|---|
| Child agent | **Skill** (prompt-only) *or* **Connected agent** (owns tools/knowledge/ALM). |
| Connected agent | Connected agent (publish before calling). |
| (was Power Automate) | **Workflow with multiple Agent nodes** — many agents in sequence or parallel. |
| (cross-product) | **Workflow → M365 Copilot node** — pull Graph context/summaries/actions. |

### Conversation nodes → new homes

| Classic node | Where it lives now |
|---|---|
| Send a message | Agent/skill response; deterministic → workflow connector action. |
| Ask a question | Generative orchestration; deterministic → workflow form/approval/adaptive-card-via-Teams. |
| Ask with adaptive card | Workflow action (Teams/Outlook card). |
| Add a condition | Workflow **If/Else** node. |
| Variable management | Workflow variables / node parameters. |
| Topic management (Go to/Redirect/End) | Skill switching / workflow sub-flow / connected-agent hand-off. |
| Add a tool | Tool on the agent (connectors/MCP/workflows) or action inside a workflow. Prompts → wrap in Agent Flow. |
| Generative answers | Implicit with Knowledge; else an AI action in a workflow. |
| HTTP request | Workflow HTTP action / custom connector. |
| Send an event | Workflow connector action. |

### Triggers

| Classic | New |
|---|---|
| Topic trigger phrases/description | Skill descriptions + agent Instructions (orchestrator routes from natural language). |
| Event triggers (auto Power Automate) | **Workflow** with a connector or recurrence trigger, which then calls the agent(s). |
| Maker auth on event flow | Same — workflow runs as the maker. |

### Tools (detail)

| Classic tool | New mapping |
|---|---|
| Connector action | Tool on agent **or** action in a workflow. |
| Agent Flow | **Workflow** — appears in Add-a-tool → Workflows, unchanged. |
| Power Automate cloud flow | Still Power Automate, or rebuild as a Workflow. |
| AI Builder Prompt | **Not** a direct tool and **not** a workflow node. First consider a **Skill** replacement; else wrap in a classic Agent Flow. Multi-modal/fine-tuned or card output → Agent Flow / Teams-card workflow. |
| Computer Use (CUA) | Not a direct tool; wrap in an Agent Flow / CUA-capable workflow. |
| Custom Search / Search Query | Reframed under Knowledge or as a connector tool. |
| Classic Bot-Framework Skill | Different from the new markdown **Skill** — remains a connector-style integration. |
| MCP server | First-class Tool on the agent; also a workflow step (preview). |

### Variables, expressions, state

| Classic | New |
|---|---|
| Topic-scoped variable | Workflow variable / node parameter. |
| Global variable | Pass via shared store (Dataverse) or agent↔workflow parameters. No agent-level global surface. |
| System variable | Inside workflows via trigger outputs / dynamic content; not in agent instructions/skills. |
| Power Fx | Workflow Expression Language (`if`, `concat`, `empty`, `length`, `utcNow`, dynamic-content picker). |

### Lifecycle, settings, publishing

| Classic | New |
|---|---|
| Orchestration toggle | Enhanced Task Completion only. |
| Model (in settings) | **Model** = first-class block (default Claude Sonnet 4.6). |
| Deep Reasoning / moderation / web search / file uploads / "let other agents connect" | Still in settings. |
| Memory | First-class toggle. |
| Solution (ALM) | Same Dataverse model. Solutions link under the `…` menu by the user name (bottom-left). |
| Channels & publishing | Same targets (Teams, M365 Copilot, web, custom). |
| Save | **Explicit Save required (top-right).** |
